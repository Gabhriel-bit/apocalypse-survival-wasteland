"""Modo debug da instância local do Apocalypse Survival e análise dos logs depois de jogar.

Uso (da raiz do repo; só biblioteca padrão do Python):

  python -I scripts/debug_instancia.py                  # = analisar: relatório da última sessão de jogo
  python -I scripts/debug_instancia.py analisar --saida relatorio.md
  python -I scripts/debug_instancia.py analisar --log "<instância>/logs/2026-12-24-1.log.gz"   # sessão antiga
  python -I scripts/debug_instancia.py status           # o que está ligado
  python -I scripts/debug_instancia.py ligar            # liga o modo debug (vale a partir da próxima vez que abrir o jogo)
  python -I scripts/debug_instancia.py desligar         # volta tudo como estava antes do "ligar"

  --instancia "C:/Users/<você>/curseforge/minecraft/Instances/Apocalypse Survival"  (padrão: acha sozinho)

O que o "ligar" muda (tudo local, nada vai para o pack publicado; detalhes em docs/DEBUG.md):
  1. Argumento da JVM da instância no CurseForge (campo javaArgsOverride, o mesmo de "Opções do perfil" ->
     "Argumentos Java"): -Dlog4j.configurationFile=<curseforge>/minecraft/apocalypse-debug/log4j2-debug.xml.
     O arquivo é o log4j2.xml do próprio Forge (tirado do fmlloader da instância): o latest.log passa a ter o nome
     do logger (mostra qual mod escreveu cada linha) e aparece o logs/debug.log (nível DEBUG, até 200 MB, 5 cópias).
     O CurseForge põe os argumentos da instância depois do -Dlog4j.configurationFile dele, então este vence.
  2. KubeJS (local/kubejs/dev.properties): debugInfo, alwaysCaptureErrors, logSkippedRecipes e logSkippedTags = true.
  O estado anterior fica em <instância>/apocalypse-debug-estado.json e o "desligar" restaura a partir dele.
"""
import argparse
import gzip
import json
import os
import re
import subprocess
import sys
import time
import zipfile
from collections import OrderedDict
from pathlib import Path

PROJECT_ID = 1893414
ESTADO = "apocalypse-debug-estado.json"
LOG4J_NOME = "log4j2-debug.xml"
DEV_PROPS = OrderedDict([
    ("debugInfo", "true"),
    ("alwaysCaptureErrors", "true"),
    ("logSkippedRecipes", "true"),
    ("logSkippedTags", "true"),
    ("logErroringRecipes", "true"),
    ("logInvalidRecipeHandlers", "true"),
])

# ---------------------------------------------------------------------------------------------------------------
# Erros e avisos já conhecidos. gravidade: crash | quebra (funcionalidade do pack não funciona) | desempenho |
# ruído (não afeta o jogo). Tudo o que não casar aqui aparece como NOVO no relatório.
# Cada padrão é testado na mensagem + primeira linha da exceção.
CONHECIDOS = [
    (r"Error rendering overlay 'create:goggle_info'",
     "desempenho", "TFMG 1.0.2f (mixin no overlay dos óculos do Create)",
     "Com a mira numa entidade o mixin do TFMG converte o alvo para bloco e estoura a cada quadro (dezenas de "
     "milhares de exceções por sessão). Contornado na 26.12.5.1 por kubejs/startup_scripts/overlay_oculos_create.js; "
     "se ainda aparecer, o contorno não carregou (ver erros do KubeJS)."),
    (r"Mob Senses em escala .* falhou",
     "quebra", "kubejs/startup_scripts/mob_senses_hud.js",
     "O painel do Mob Senses a 60% caiu e o mod voltou ao tamanho original. 'redeclaration of var' = const dentro "
     "de try no Rhino; corrigido na 26.12.5.1."),
    (r"Overlay dos óculos do Create", "quebra", "kubejs/startup_scripts/overlay_oculos_create.js",
     "O contorno do erro do TFMG parou; o spam de 'create:goggle_info' volta."),
    (r"Failed to load script daffas_arsenal:", "quebra", "Daffa's Arsenal (script Lua do gun pack)",
     "Animação/estado de uma arma do Daffa's Arsenal não carrega (bug do gun pack); testar a arma citada."),
    (r"Can't keep up!", "desempenho", "servidor integrado", "Tick atrasado (picos de lag). Normal ao gerar mundo."),
    (r"MTSERROR|\bmts:|\[mts[,\]]|mts_entity", "ruído", "Immersive Vehicles (MTS)", "Sai do pack na 26.12.5.1 (PR #18)."),
    (r"Unknown method id|Unknown custom packet identifier: kuroutils", "ruído", "KuroUtils 2 (RPC na entrada do mundo)",
     "Pacote de RPC sem método registrado ao entrar no mundo; só olhar se algo de arma/HUD do TaCZ falhar junto."),
    (r"Found a broken recipe[\s\S]*apotheosis:socketing", "ruído", "Apotheosis + JEI",
     "O JEI não mostra a receita de socket do Apotheosis; o socket na mesa de ferraria funciona."),
    (r"ETF\]: Ignoring properties file with problem: minecraft:optifine/random/entity/zombie/zombie\.properties",
     "ruído", "resource pack Ashen 16x (zombie.properties com sufixo 0)",
     "O ETF ignora o .properties do Ashen; as texturas aleatórias de zumbi seguem pelos arquivos zombieN.png."),
    (r"Your custom .* recipe .* (specified a duration|specified a heat condition|has more item outputs)", "ruído",
     "receitas do TFMG/Create Addition/Create TaCZ Auto", ""),
    (r"The following tags are invalid and will be ignored|^Recipe count( afterwards)?:", "ruído",
     "Almost Unified (tags da config padrão que não existem no pack)", ""),
    (r"Failed to parse recipe 'mekanismtools:.*Falling back to vanilla", "ruído", "KubeJS (receita lida pelo vanilla)", ""),
    (r"Unknown recipe category:", "ruído", "livro de receitas (tipos de receita de mod)", ""),
    (r"Failed to resolve uniform|won't work, either because they are broken|block ID map entry|has no property with "
     r"the name|^Found flag |Shader .* could not find (sampler|uniform)|Flywheel backend fell back", "ruído",
     "shaderpack/Oculus", ""),
    (r"Online mod data expired|Mod mixin into Embeddium internals|are modifying Embeddium class|"
     r"Embeddium has applied|This is not necessarily an issue|workaround|NVIDIA", "ruído", "Embeddium/verificação de versão", ""),
    (r"FileNotFoundException: .*models/|Missing textures in model|Unused frames in sprite|Invalid frame index on sprite|"
     r"limits mip level|File .*\.ogg does not exist|Missing sound for event|Unable to play empty soundEvent", "ruído",
     "assets de mods/resource packs", ""),
    (r"is missing mods\.toml file|Attempted to select a dependency jar for JarJar|invalid 'accessTransformers'|"
     r"@Mixin target .* was not found|Force-disabling mixin|Static binding violation|@Final field .* should be final|"
     r"Modified mixin|Unable to find class .*PonderJS|^Assets URL|does not have required mod .* skipping|"
     r"defineId called for|BufferBuilders have been leaked|Multiblocked2 mod detected|"
     r"Unable to parse the boolean system property|PerfOS counters|sidebar_buttons\.json|Picking on: .* gave null item",
     "ruído", "carregamento de mods (avisos de rotina)", ""),
    (r"^(Game took|Time from main menu|Total time to load|Initial datapack load took|Recipe registry plugin is slow)",
     "ruído", "tempos de carga", ""),
    (r"Tried to load a (DUMMY )?block entity", "ruído", "chunk salvo com block entity órfã", ""),
    (r"Detected setBlock in a far chunk .*tfmg:oil_deposit", "ruído", "TFMG (worldgen dos poços de petróleo)",
     "Feature de petróleo passa da borda do chunk; o bloco é colocado mesmo assim."),
    (r"Hanging entity at invalid position", "ruído", "worldgen (quadro/pintura em estrutura)", ""),
    (r"Failed to create block entity minecraft:banner|Skipping BlockEntity with id minecraft:banner|"
     r"Tried to load a block entity for block Block\{minecraft:air\}",
     "ruído", "worldgen (estandarte de estrutura sem o bloco)", "O chunk carrega sem o estandarte."),
    (r"Failed to load model tfmg:|sprite tfmg:|forge:buckets/sulfuric_acid|tags/items/buckets/sulfuric_acid|"
     r"^Not a JSON object: null", "ruído", "TFMG 1.0.2f (assets/dados do próprio mod)", ""),
    (r"twilightforest:", "ruído", "modelo de compat com Twilight Forest (mod que não está no pack)", ""),
    (r"ex_emc_interface", "ruído", "ExtendedAE (bloco de compat com ProjectE, que não está no pack)", ""),
    (r"createtaczauto:large_gunpowder_recipe_2", "ruído", "Create TaCZ Auto 1.5.1",
     "Receita duplicada com JSON quebrado no jar; a receita normal (large_gunpowder_pile_recipe) funciona."),
    (r"apotheosis_modern_ragnarok:(ammo_capacity|damage_bonus|clip_expansion|magnum)|"
     r"Codec failure for type affixes", "ruído", "Apotheosis Modern Ragnarok 8.0.1",
     "Dois afixos antigos que ficaram no jar com tipos que o mod não registra mais; os outros 110 carregam."),
    (r"Insufficient number of affixes", "ruído", "Apotheosis (regras de raridade)", ""),
    (r"Incorrect key .* was corrected from|Configuration file .* is not correct\. Correcting|"
     r"Incorrect key \[", "ruído", "configs (chaves novas preenchidas com o padrão)",
     "Normal na primeira execução e depois de atualizar mods."),
    (r"Missing sound for event: extraspecialcore:|moreZsounds/|Missing textures in model doomsday_decoration:|"
     r"sprite immersiveengineering:item/metal_ingot_uranium", "ruído", "assets de mods/resource packs", ""),
    (r"loot table element validation problem .*minecraft:entities/zombie", "ruído", "loot table do zumbi (mod)", ""),
    (r"Error loading class: com/simibubi/create/content/contraptions/fluids/FluidReactions", "ruído",
     "mixin opcional de compat (classe do Create 0.5)", ""),
    (r"@Inject\(@At\(\"INVOKE\"\)\) Shift\.BY=|Reference map '.*' for .* could not be read|"
     r"Error loading class: .*ClassNotFoundException", "ruído", "mixins opcionais", ""),
    (r"Due to the way Minecraft resource loading works|You can still see the full log", "ruído", "KubeJS", ""),
]
CONHECIDOS = [(re.compile(p, re.M), g, o, n) for p, g, o, n in CONHECIDOS]
ORDEM_GRAV = {"crash": 0, "NOVO": 1, "quebra": 2, "desempenho": 3, "ruído": 4}

JARS_BASE = re.compile(r"^(client-|server-|forge-|fmlloader|fmlcore|javafmllanguage|lowcodelanguage|mclanguage|"
                       r"modlauncher|securejarhandler|bootstraplauncher|datafixerupper|guava|gson|netty|log4j|"
                       r"mixin|sponge|jopt|eventbus|authlib|brigadier|lwjgl|blaze3d|jar|java)", re.I)


# --------------------------------------------------------------------------------------------------- instância
def achar_instancia(arg):
    if arg:
        p = Path(arg)
        if not (p / "minecraftinstance.json").exists() and not (p / "logs").exists():
            sys.exit(f"Não parece uma instância: {p}")
        return p
    base = Path(os.environ.get("USERPROFILE", "~")).expanduser() / "curseforge" / "minecraft" / "Instances"
    achadas = []
    for d in base.glob("*"):
        mi = d / "minecraftinstance.json"
        if not mi.is_file():
            continue
        try:
            info = json.loads(mi.read_text(encoding="utf-8-sig"))
        except (OSError, ValueError):
            continue
        if info.get("projectID") == PROJECT_ID or "apocalypse survival" in str(info.get("name", "")).lower():
            achadas.append((str(info.get("lastPlayed") or ""), d))
    if not achadas:
        sys.exit(f"Nenhuma instância do Apocalypse Survival em {base}. Use --instancia.")
    achadas.sort(reverse=True)
    return achadas[0][1]


def ler_instancia_json(inst):
    mi = inst / "minecraftinstance.json"
    return json.loads(mi.read_text(encoding="utf-8-sig")) if mi.is_file() else {}


def cache_curseforge():
    p = Path(os.environ.get("LOCALAPPDATA", "")) / "Overwolf" / "Curse" / "GameInstances" / "MinecraftGameInstance.json"
    return p if p.is_file() else None


def curseforge_aberto():
    try:
        out = subprocess.run(["tasklist", "/fo", "csv", "/nh"], capture_output=True, text=True, timeout=30).stdout
    except (OSError, subprocess.SubprocessError):
        return False, False
    nomes = {l.split('","')[0].strip('"').lower() for l in out.splitlines() if l}
    return ("overwolf.exe" in nomes or "curseforge.exe" in nomes), ("javaw.exe" in nomes)


def _valor_json(texto, ini):
    """Devolve (valor, fim) do valor JSON que começa em ini."""
    v, fim = json.JSONDecoder().raw_decode(texto, ini)
    return v, fim


def trocar_java_args(texto, novo, guid=None):
    """Troca o valor de "javaArgsOverride" (sem reformatar o resto do arquivo). Com guid, só no objeto da
    instância com esse guid (arquivo do CurseForge com a lista de todas as instâncias). Devolve (texto, anterior)."""
    chave = re.compile(r'"javaArgsOverride"\s*:\s*')
    ini, fim = 0, len(texto)
    if guid:
        g = texto.find(f'"guid":"{guid}"')
        if g < 0:
            g = texto.find(f'"guid": "{guid}"')
        if g < 0:
            return texto, None
        # objeto de primeiro nível que contém o guid
        dec = json.JSONDecoder()
        i = texto.index("[") + 1
        while True:
            while texto[i] in " \r\n\t,":
                i += 1
            if texto[i] == "]":
                return texto, None
            _, j = dec.raw_decode(texto, i)
            if i <= g < j:
                ini, fim = i, j
                break
            i = j
    m = chave.search(texto, ini, fim)
    if not m:
        return texto, None
    anterior, vfim = _valor_json(texto, m.end())
    return texto[:m.end()] + json.dumps(novo, ensure_ascii=False) + texto[vfim:], anterior


def gravar(p, texto):
    tmp = p.with_name(p.name + ".tmp-debug")
    tmp.write_text(texto, encoding="utf-8", newline="")
    os.replace(tmp, p)


def ler_props(p):
    return p.read_text(encoding="latin-1").splitlines() if p.is_file() else []


def gravar_props(p, linhas):
    nl = "\r\n" if p.is_file() and b"\r\n" in p.read_bytes() else "\n"
    with open(p, "w", encoding="latin-1", newline="") as f:
        f.write(nl.join(linhas) + nl)


def props_valor(linhas, k):
    for l in linhas:
        if l.split("=", 1)[0].strip() == k and "=" in l:
            return l.split("=", 1)[1].strip()
    return None


def props_trocar(linhas, valores):
    feitas, out = set(), []
    for l in linhas:
        k = l.split("=", 1)[0].strip()
        if "=" in l and not l.lstrip().startswith("#") and k in valores:
            if valores[k] is not None:
                out.append(f"{k}={valores[k]}")
            feitas.add(k)
        else:
            out.append(l)
    out += [f"{k}={v}" for k, v in valores.items() if k not in feitas and v is not None]
    return out


def caminhos(inst):
    raiz_cf = inst.parent.parent                       # .../curseforge/minecraft
    log4j = raiz_cf / "apocalypse-debug" / LOG4J_NOME
    return raiz_cf, log4j, inst / "local" / "kubejs" / "dev.properties", inst / ESTADO


def arg_log4j(log4j):
    return f"-Dlog4j.configurationFile={log4j}"


# --------------------------------------------------------------------------------------------- ligar/desligar
def ligar(inst):
    raiz_cf, log4j, dev, estado_p = caminhos(inst)
    if " " in str(log4j):
        sys.exit(f"O caminho do log4j tem espaço ({log4j}); o CurseForge quebra argumentos com espaço.")
    info = ler_instancia_json(inst)
    fv = (info.get("baseModLoader") or {}).get("forgeVersion")
    mc = info.get("gameVersion") or "1.20.1"
    jar = raiz_cf / "Install" / "libraries" / "net" / "minecraftforge" / "fmlloader" / f"{mc}-{fv}" / f"fmlloader-{mc}-{fv}.jar"
    if not jar.is_file():
        sys.exit(f"Não achei o fmlloader do Forge {fv}: {jar}")
    with zipfile.ZipFile(jar) as z:
        xml = z.read("log4j2.xml").decode("utf-8")
    cab = (f"<!-- Apocalypse Survival: modo debug (scripts/debug_instancia.py). Copia do log4j2.xml do Forge {fv} "
           f"({jar.name}); some com 'desligar'. -->\n")
    xml = xml.replace("?>", "?>\n" + cab, 1) if xml.startswith("<?xml") else cab + xml
    log4j.parent.mkdir(parents=True, exist_ok=True)
    log4j.write_text(xml, encoding="utf-8")

    estado = json.loads(estado_p.read_text(encoding="utf-8")) if estado_p.is_file() else {}
    arg = arg_log4j(log4j)

    # 1. argumento da JVM (instância + cache do CurseForge)
    mi = inst / "minecraftinstance.json"
    txt = mi.read_text(encoding="utf-8-sig")
    atual = info.get("javaArgsOverride")
    if "javaArgsOverride_anterior" not in estado:
        estado["javaArgsOverride_anterior"] = atual
    base_args = estado["javaArgsOverride_anterior"] or ""
    base_args = re.sub(r"\s*-Dlog4j2?\.configurationFile=\S+", "", base_args).strip()
    novo = (base_args + " " + arg).strip()
    txt, _ = trocar_java_args(txt, novo)
    gravar(mi, txt)
    cache = cache_curseforge()
    if cache and info.get("guid"):
        ctxt = cache.read_text(encoding="utf-8-sig")
        ctxt2, _ = trocar_java_args(ctxt, novo, info["guid"])
        if ctxt2 != ctxt:
            gravar(cache, ctxt2)

    # 2. KubeJS
    linhas = ler_props(dev)
    if "dev_properties_anterior" not in estado:
        estado["dev_properties_anterior"] = {k: props_valor(linhas, k) for k in DEV_PROPS}
    if dev.parent.is_dir():
        gravar_props(dev, props_trocar(linhas, DEV_PROPS))

    estado.update({"ligado_em": time.strftime("%Y-%m-%d %H:%M:%S"), "log4j": str(log4j), "javaArgsOverride": novo})
    estado_p.write_text(json.dumps(estado, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Modo debug ligado em {inst}")
    print(f"  JVM: {novo}")
    print(f"  KubeJS dev.properties: {', '.join(k + '=' + v for k, v in DEV_PROPS.items())}")
    aviso_curseforge(novo)


def aviso_curseforge(novo, ligando=True):
    cf, jogo = curseforge_aberto()
    if jogo:
        print("  O jogo está aberto: vale a partir da próxima vez que abrir.")
    if cf and not ligando:
        print("  O CurseForge está aberto: confira com 'status' depois de fechar o jogo; se o argumento voltar, apague-o em\n"
              "  CurseForge -> perfil -> ... -> Opções do perfil -> Argumentos Java.")
    elif cf:
        print("  O CurseForge está aberto e pode regravar o perfil com o valor antigo (ao fechar o jogo). Confira com\n"
              "  'status' depois; se o argumento sumir, cole em CurseForge -> perfil -> ... -> Opções do perfil ->\n"
              f"  Argumentos Java:  {novo}\n  ou rode 'ligar' de novo com o CurseForge fechado.")


def desligar(inst):
    _, log4j, dev, estado_p = caminhos(inst)
    if not estado_p.is_file():
        sys.exit(f"Nada a desligar: {estado_p} não existe.")
    estado = json.loads(estado_p.read_text(encoding="utf-8"))
    anterior = estado.get("javaArgsOverride_anterior")
    info = ler_instancia_json(inst)
    mi = inst / "minecraftinstance.json"
    txt, _ = trocar_java_args(mi.read_text(encoding="utf-8-sig"), anterior)
    gravar(mi, txt)
    cache = cache_curseforge()
    if cache and info.get("guid"):
        ctxt = cache.read_text(encoding="utf-8-sig")
        ctxt2, _ = trocar_java_args(ctxt, anterior, info["guid"])
        if ctxt2 != ctxt:
            gravar(cache, ctxt2)
    linhas = ler_props(dev)
    if linhas:
        gravar_props(dev, props_trocar(linhas, estado.get("dev_properties_anterior") or {}))
    if log4j.is_file():
        log4j.unlink()
    estado_p.unlink()
    print(f"Modo debug desligado em {inst} (javaArgsOverride = {anterior!r}; dev.properties restaurado).")
    aviso_curseforge(anterior, ligando=False)


def status(inst):
    _, log4j, dev, estado_p = caminhos(inst)
    info = ler_instancia_json(inst)
    print(f"Instância: {inst}")
    print(f"  Forge {(info.get('baseModLoader') or {}).get('forgeVersion')} · última vez jogado {info.get('lastPlayed')}")
    print(f"  javaArgsOverride (instância): {info.get('javaArgsOverride')!r}")
    cache = cache_curseforge()
    if cache and info.get("guid"):
        try:
            for it in json.loads(cache.read_text(encoding="utf-8-sig")):
                if it.get("guid") == info["guid"]:
                    print(f"  javaArgsOverride (CurseForge): {it.get('javaArgsOverride')!r}")
        except ValueError:
            pass
    print(f"  log4j de debug: {'existe' if log4j.is_file() else 'não existe'} ({log4j})")
    linhas = ler_props(dev)
    print("  KubeJS: " + ", ".join(f"{k}={props_valor(linhas, k)}" for k in DEV_PROPS))
    dbg = inst / "logs" / "debug.log"
    if dbg.is_file():
        print(f"  logs/debug.log: {dbg.stat().st_size / 1e6:.1f} MB, {time.strftime('%d/%m %H:%M', time.localtime(dbg.stat().st_mtime))}")
    else:
        print("  logs/debug.log: não existe (o debug ainda não rodou numa sessão)")
    print(f"  estado salvo: {'sim, ligado em ' + json.loads(estado_p.read_text(encoding='utf-8')).get('ligado_em', '?') if estado_p.is_file() else 'não (debug desligado)'}")
    cf, jogo = curseforge_aberto()
    print(f"  CurseForge aberto: {'sim' if cf else 'não'} · jogo aberto: {'sim' if jogo else 'não'}")


# --------------------------------------------------------------------------------------------------- análise
LINHA = re.compile(r"^\[(?:\d{2}[A-Za-z]{3}\d{4} )?(\d{2}:\d{2}:\d{2})(?:\.\d{3})?\] \[([^\]]+)/([A-Z]+)\]"
                   r"(?: \[([^\]]*)\])?: ?(.*)$")
LINHA_KJS = re.compile(r"^\[(\d{2}:\d{2}:\d{2})\] \[([A-Z]+)\] ?(.*)$")
JAR_FRAME = re.compile(r"~\[([^\]\s]+?\.jar)")


def ler_texto(p):
    dados = gzip.open(p).read() if str(p).endswith(".gz") else Path(p).read_bytes()
    try:
        return dados.decode("utf-8")
    except UnicodeDecodeError:
        return dados.decode("cp1252", errors="replace")


def registros(texto, rx=LINHA):
    atual = None
    for l in texto.splitlines():
        m = rx.match(l)
        if m:
            if atual:
                yield atual
            if rx is LINHA:
                hora, thread, nivel, logger, msg = m.groups()
            else:
                hora, nivel, msg = m.groups()
                thread = logger = None
            atual = {"hora": hora, "thread": thread, "nivel": nivel, "logger": logger, "msg": msg, "extra": []}
        elif atual is not None:
            atual["extra"].append(l)
    if atual:
        yield atual


def excecao(r):
    for l in r["extra"]:
        s = l.strip()
        if s and not s.startswith("at ") and not s.startswith("..."):
            return s
    return ""


def jar_culpado(r):
    mixin = any("handler$" in l for l in r["extra"])
    for l in r["extra"]:
        for j in JAR_FRAME.findall(l):
            nome = j.split("%23")[0].split("!")[0]
            if not JARS_BASE.match(nome):
                return nome + (" (via mixin de outro mod)" if mixin else "")
    return ""


def normalizar(s):
    s = re.sub(r"BlockPos\{[^}]*\}", "BlockPos{…}", s)
    s = re.sub(r"@[0-9a-f]{6,}", "@…", s)
    s = re.sub(r"-?\d+(\.\d+)?", "N", s)
    return s[:240]


def classificar(texto):
    for rx, grav, origem, nota in CONHECIDOS:
        if rx.search(texto):
            return grav, origem, nota
    return "NOVO", "", ""


def agrupar(regs, niveis):
    grupos = OrderedDict()
    for r in regs:
        if r["nivel"] not in niveis:
            continue
        exc = excecao(r) if r["nivel"] in ("ERROR", "FATAL") or r["extra"] else ""
        chave = (r["nivel"], normalizar(r["msg"]), normalizar(exc))
        g = grupos.get(chave)
        if not g:
            grav, origem, nota = classificar(r["msg"] + "\n" + "\n".join(r["extra"][:8]))
            g = grupos[chave] = {"nivel": r["nivel"], "msg": r["msg"], "exc": exc, "n": 0, "hora": r["hora"],
                                 "jar": jar_culpado(r), "logger": r.get("logger") or r.get("thread") or "",
                                 "grav": grav, "origem": origem, "nota": nota}
        g["n"] += 1
    return list(grupos.values())


def cortar(s, n=200):
    s = s.replace("|", "\\|").replace("\n", " ")
    return s if len(s) <= n else s[:n - 1] + "…"


def analisar(inst, log_arg, saida, todos):
    out = []
    p = out.append
    logs = inst / "logs"
    log = Path(log_arg) if log_arg else logs / "latest.log"
    if not log.is_file():
        sys.exit(f"Log não encontrado: {log}")
    texto = ler_texto(log)
    regs = list(registros(texto))
    forge_fmt = any(r["logger"] for r in regs[:50])
    info = ler_instancia_json(inst)
    mtime = time.strftime("%d/%m/%Y %H:%M", time.localtime(log.stat().st_mtime))
    p(f"# Logs do Apocalypse Survival — {inst.name}")
    p("")
    p(f"- Log: `{log}` (última escrita {mtime}; {regs[0]['hora'] if regs else '?'} → {regs[-1]['hora'] if regs else '?'}; "
      f"{len(regs)} linhas de log)")
    p(f"- Forge {(info.get('baseModLoader') or {}).get('forgeVersion')} · mods na pasta: "
      f"{len(list((inst / 'mods').glob('*.jar')))}")
    dbg = logs / "debug.log"
    p(f"- Modo debug: {'ligado' if (inst / ESTADO).is_file() else 'desligado'}; formato do log "
      f"{'Forge (com logger)' if forge_fmt else 'vanilla/CurseForge (sem logger)'}; debug.log "
      + (f"{dbg.stat().st_size / 1e6:.1f} MB" if dbg.is_file() else "não existe"))

    # crashes
    crashes = sorted((inst / "crash-reports").glob("crash-*.txt"), key=lambda x: x.stat().st_mtime, reverse=True)
    hs = sorted(inst.glob("hs_err_pid*.log"), key=lambda x: x.stat().st_mtime, reverse=True)
    p("")
    p("## Crashes")
    if not crashes and not hs:
        p("Nenhum crash report (crash-reports/ vazio, sem hs_err_pid*.log).")
    for c in crashes[:5]:
        t = ler_texto(c).splitlines()
        desc = next((l.split(":", 1)[1].strip() for l in t if l.startswith("Description:")), "?")
        i = next((k for k, l in enumerate(t) if l.startswith("Description:")), 0)
        exc = next((l.strip() for l in t[i + 1:i + 6] if l.strip()), "")
        mods = sorted({l.split(":", 1)[1].strip() for l in t[:200] if l.strip().startswith("Mod File:")})
        p(f"- **{c.name}** ({time.strftime('%d/%m %H:%M', time.localtime(c.stat().st_mtime))}): {desc} — `{cortar(exc, 160)}`"
          + (f" — jars no topo: {', '.join(Path(m).name for m in mods[:4])}" if mods else ""))
    for h in hs[:3]:
        t = ler_texto(h).splitlines()
        fr = next((t[k + 1].strip("# ").strip() for k, l in enumerate(t) if "Problematic frame" in l and k + 1 < len(t)), "?")
        p(f"- **{h.name}** (crash da JVM): `{cortar(fr, 160)}`")

    grupos = agrupar(regs, {"ERROR", "FATAL", "WARN"})
    erros = [g for g in grupos if g["nivel"] in ("ERROR", "FATAL")]
    avisos = [g for g in grupos if g["nivel"] == "WARN"]
    chave = lambda g: (ORDEM_GRAV.get(g["grav"], 9), -g["n"])

    def tabela(gs, titulo, limite):
        p("")
        p(f"## {titulo}")
        if not gs:
            p("Nenhum.")
            return
        p("| Qtd | Gravidade | Origem | Mensagem | Exceção / nota |")
        p("|---:|---|---|---|---|")
        for g in sorted(gs, key=chave)[:limite]:
            origem = g["origem"] or g["jar"] or (g["logger"] if forge_fmt else "")
            p(f"| {g['n']} | {g['grav']} | {cortar(origem, 70)} | {cortar(g['msg'], 160)} | "
              f"{cortar(g['nota'] or g['exc'], 220)} |")
        if len(gs) > limite:
            p(f"| … | | | mais {len(gs) - limite} grupos (use --todos) | |")

    novos_e = [g for g in erros if g["grav"] == "NOVO"]
    novos_w = [g for g in avisos if g["grav"] == "NOVO"]
    tabela(novos_e, f"Erros NOVOS (não catalogados) — {sum(g['n'] for g in novos_e)} linhas", 10 ** 6)
    tabela([g for g in erros if g["grav"] != "NOVO"],
           f"Erros conhecidos — {sum(g['n'] for g in erros if g['grav'] != 'NOVO')} linhas", 10 ** 6 if todos else 40)
    tabela(novos_w, f"Avisos não catalogados — {sum(g['n'] for g in novos_w)} linhas", 10 ** 6 if todos else 40)
    conh_w = [g for g in avisos if g["grav"] != "NOVO"]
    p("")
    p(f"Avisos conhecidos (ruído): {sum(g['n'] for g in conh_w)} linhas em {len(conh_w)} grupos"
      + ("" if todos else " (use --todos para listar)") + ".")
    if todos:
        tabela(conh_w, "Avisos conhecidos", 10 ** 6)

    # KubeJS
    p("")
    p("## KubeJS")
    for nome in ("startup", "server", "client"):
        f = logs / "kubejs" / f"{nome}.log"
        if not f.is_file():
            p(f"- {nome}.log: não existe")
            continue
        t = ler_texto(f)
        resumo = [l.split("] ", 2)[-1] for l in t.splitlines() if re.search(r"Loaded \d+/\d+ KubeJS", l)]
        rk = [r for r in registros(t, LINHA_KJS) if r["nivel"] in ("ERROR", "WARN")]
        p(f"- **{nome}.log** ({time.strftime('%d/%m %H:%M', time.localtime(f.stat().st_mtime))}): "
          + ("; ".join(resumo) if resumo else "sem resumo de carga"))
        for r in rk:
            grav, origem, _ = classificar(r["msg"])
            if grav == "ruído":
                continue
            p(f"  - `{r['hora']}` {r['nivel']} [{grav}] {cortar(r['msg'], 300)}")
            for l in r["extra"][:3]:
                p(f"    `{cortar(l.strip(), 200)}`")

    relatorio = "\n".join(out) + "\n"
    if saida:
        Path(saida).write_text(relatorio, encoding="utf-8")
        print(f"Relatório em {saida}")
    else:
        print(relatorio)


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("comando", nargs="?", default="analisar", choices=["analisar", "status", "ligar", "desligar"])
    ap.add_argument("--instancia")
    ap.add_argument("--log", help="analisa outro arquivo de log (ex.: logs/2026-12-24-1.log.gz)")
    ap.add_argument("--saida", help="grava o relatório (markdown) neste arquivo")
    ap.add_argument("--todos", action="store_true", help="lista todos os grupos, inclusive o ruído conhecido")
    a = ap.parse_args()
    inst = achar_instancia(a.instancia)
    {"analisar": lambda: analisar(inst, a.log, a.saida, a.todos), "status": lambda: status(inst),
     "ligar": lambda: ligar(inst), "desligar": lambda: desligar(inst)}[a.comando]()


if __name__ == "__main__":
    main()
