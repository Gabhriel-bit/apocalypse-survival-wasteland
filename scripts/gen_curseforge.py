# Gera o que a página do projeto no CurseForge precisa saber dos mods, a partir de pack/**/*.pw.toml.
# Uso (na raiz do repositório):
#   python -I scripts/gen_curseforge.py                     # atualiza a descrição e a lista de projetos relacionados
#   python -I scripts/gen_curseforge.py --confere           # só compara com o que está gravado; sai com 1 se faltar algo
#   python -I scripts/gen_curseforge.py --compara URLS.txt  # compara a lista gravada com os links do formulário (sem rede)
# Atualiza:
#   docs/curseforge/descricao.md                a contagem de mods e a tabela de créditos
#   docs/curseforge/projetos-relacionados.md    os projetos que o arquivo da versão deve ter como "Include"
# O CurseForge refaz a lista de projetos relacionados sozinho, pelo manifest.json, quando aprova o arquivo. Enquanto ele
# está em processamento, o formulário mostra a lista copiada da versão anterior: é só esperar e conferir com --compara
# (o comando que tira os links do formulário está em docs/curseforge/passo-a-passo.md).
# Nome, autores e slug vêm da API pública do CurseForge (espelho curse.tools, sem chave), só pelo ID do projeto.
import argparse, concurrent.futures, glob, json, re, sys, time, tomllib, urllib.request

sys.stdout.reconfigure(encoding="utf-8")
DESCRICAO = "docs/curseforge/descricao.md"
RELACIONADOS = "docs/curseforge/projetos-relacionados.md"
API = "https://api.curse.tools/v1/cf/mods/%d"
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
TIPOS = {"mods": "Mods", "resourcepacks": "Resource packs", "shaderpacks": "Shaders"}


def busca(pid):
    req = urllib.request.Request(API % pid, headers={"User-Agent": UA, "Accept": "application/json"})
    for tentativa in range(5):
        try:
            return json.load(urllib.request.urlopen(req, timeout=30))["data"]
        except OSError as e:
            erro = e  # 429 = pedidos demais em pouco tempo: espera e tenta de novo
            time.sleep(4 * (tentativa + 1))
    sys.exit("não consegui ler o projeto %d: %s" % (pid, erro))


def projetos():
    lidos = []
    for tipo in TIPOS:
        for arq in sorted(glob.glob("pack/%s/*.pw.toml" % tipo)):
            with open(arq, "rb") as f:
                t = tomllib.load(f)
            lidos.append((tipo, t["side"], t["update"]["curseforge"]["project-id"]))
    with concurrent.futures.ThreadPoolExecutor(8) as ex:
        dados = list(ex.map(busca, [p[2] for p in lidos]))
    saida = [dict(tipo=t, lado=s, id=i, nome=" ".join(d["name"].split()), slug=d["slug"], url=d["links"]["websiteUrl"],
                  autores=", ".join(a["name"] for a in d["authors"])) for (t, s, i), d in zip(lidos, dados)]
    return sorted(saida, key=lambda p: p["nome"].lower())


def md(texto):
    return texto.replace("[", "\\[").replace("]", "\\]").replace("|", "\\|")


def descricao(texto, ps):
    mods = [p for p in ps if p["tipo"] == "mods"]
    texto, n = re.subn(r"· \d+ mods\*\*", "· %d mods**" % len(mods), texto)
    assert n == 2, "a contagem de mods deve aparecer 2 vezes (inglês e português), achei %d" % n
    tabela = "| Mod | Author(s) | Side |\n|---|---|---|\n" + "".join(
        "| [%s](%s) | %s | %s |\n" % (md(p["nome"]), p["url"], md(p["autores"]), p["lado"]) for p in mods)
    texto, n = re.subn(r"\| Mod \| Author\(s\) \| Side \|\n(?:\|.*\n)+", lambda m: tabela, texto)
    assert n == 1, "tabela de mods não encontrada"
    outros = "".join("- [%s](%s), by %s\n" % (md(p["nome"]), p["url"], p["autores"]) for p in ps if p["tipo"] != "mods")
    texto, n = re.subn(r"(### Resource packs and shaders\n)(?:- .*\n)+", lambda m: m.group(1) + outros, texto)
    assert n == 1, "lista de resource packs não encontrada"
    return texto


def relacionados(ps):
    versao = tomllib.load(open("pack/pack.toml", "rb"))["version"]
    linhas = ["# Projetos relacionados da %s" % versao, "",
              "Gerado por `scripts/gen_curseforge.py`. São os %d projetos que o arquivo desta versão deve ter no CurseForge, "
              "todos como **Include**." % len(ps)]
    for tipo, nome in TIPOS.items():
        do_tipo = [p for p in ps if p["tipo"] == tipo]
        linhas += ["", "## %s (%d)" % (nome, len(do_tipo)), "", "| Projeto | ID | Slug |", "|---|---|---|"]
        linhas += ["| [%s](%s) | %d | `%s` |" % (md(p["nome"]), p["url"], p["id"], p["slug"]) for p in do_tipo]
    return "\n".join(linhas) + "\n"


def compara(arquivo):
    with open(arquivo, encoding="utf-8") as f:
        no_site = set(re.findall(r"curseforge\.com/minecraft/[\w-]+/([\w-]+)", f.read()))
    with open(RELACIONADOS, encoding="utf-8") as f:
        no_pack = set(re.findall(r"\| `([\w-]+)` \|", f.read()))
    print("no formulário: %d, no pack: %d" % (len(no_site), len(no_pack)))
    print("tirar:", ", ".join(sorted(no_site - no_pack)) or "nada")
    print("pôr:", ", ".join(sorted(no_pack - no_site)) or "nada")
    return no_site == no_pack


ap = argparse.ArgumentParser()
ap.add_argument("--confere", action="store_true")
ap.add_argument("--compara", metavar="URLS.txt")
a = ap.parse_args()
if a.compara:
    sys.exit(0 if compara(a.compara) else 1)
ps = projetos()
with open(DESCRICAO, encoding="utf-8") as f:
    antes = f.read()
novos = {DESCRICAO: (antes, descricao(antes, ps)), RELACIONADOS: (None, relacionados(ps))}
try:
    with open(RELACIONADOS, encoding="utf-8") as f:
        novos[RELACIONADOS] = (f.read(), novos[RELACIONADOS][1])
except FileNotFoundError:
    pass
velhos = [arq for arq, (x, y) in novos.items() if x != y]
if a.confere:
    print("desatualizado: " + ", ".join(velhos) if velhos else "tudo em dia (%d projetos)" % len(ps))
    sys.exit(1 if velhos else 0)
for arq in velhos:
    with open(arq, "w", encoding="utf-8", newline="\n") as f:
        f.write(novos[arq][1])
print("%d projetos; gravados: %s" % (len(ps), ", ".join(velhos) or "nenhum (já em dia)"))
