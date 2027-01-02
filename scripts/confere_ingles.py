"""Procura texto em português no que o jogador vê (26.12.6.1). Sai com código 1 se achar.

Uso:  python -I scripts/confere_ingles.py [--listar] [--palavras-de <ref do git>]

O que é lido em pack/:
- kubejs/*_scripts/*.js: textos entre aspas (comentários, linhas de console.* e IDs ficam de fora);
- config/ftbquests: títulos, subtítulos e descrições; tabelas de recompensa;
- kubejs/assets/*/lang/en_us.json e os en_us.json dos resource packs (o pt_br.json é a tradução e não é conferido);
- kubejs/data: "name", "text", "description", set_name e set_lore;
- config/ e defaultconfigs/: valores entre aspas dos .toml e .json (comentários e traduções em lang/ ficam de fora);
- textos do menu (splashes), pack.mcmeta e os projetos de máquina do MBD2.

Português = letra acentuada do português ou uma palavra de scripts/palavras_pt.txt (vocabulário tirado dos textos da
26.12.6.0, sem as palavras que também existem em inglês; --palavras-de imprime candidatas a partir de uma versão antiga).
EXCECOES guarda o que é interno e não aparece no jogo. --listar mostra todos os textos lidos.
"""
import glob
import json
import os
import re
import subprocess
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PACK = os.path.join(RAIZ, 'pack')
PALAVRAS = os.path.join(RAIZ, 'scripts', 'palavras_pt.txt')
ACENTO = re.compile('[áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ]')

# (arquivo termina em, texto casa com): interno, não aparece no jogo
EXCECOES = [
    ('hud_dias.js', r"^`lí$|^ \"\(\)\*I\[\]t\{\}Í$"),                # tabela de largura das letras da fonte
    ('cobblegen.js', r'.*'),                                       # tabela gerada: IDs e nomes para a documentação
    ('registro_datos.js', r'.*'),                                  # tabela gerada: móvel, lugar e grupo de saque, tudo ID
    ('dificuldade.js', r'^Z\d |^fora das zonas$'),                 # nome da zona guardado no NBT do mob (autoteste)
    ('ambientacao.js', r'^§[ea](O prédio|Este prédio|Metade)'),    # textos antigos, procurados para trocar
    ('estatisticas.js', r'^(botão do inventário|posição do botão|o jogador não tem o atributo |resistência )$'),  # log de erro
    ('torre_monitoramento.js', r'^(disparo (cancelado|recusado)|erro no tick da torre)'),  # log de erro
    ('historia_sec_libro.js', r'^[0-9A-F]{16}$'),
    ('.js', r'^(Modo|Mundo|Papel|Vida)$'),                              # nomes dos uniforms dos shaders das cinemáticas
    ('cine_motor.js', r'^\(net\.minecraft\.'),                     # assinatura de um construtor
    ('historia_libro.js', r'^[0-9A-F]{16}$'),                      # IDs das quests
    ('a_mapa_ref.js', r'.*'),                                      # rótulos do mapa de papel, gerados em inglês, espanhol e português
    ('valle_datos.js', r'^( de |plano de Larkin|perfil de los caminos|comparación: ciudad igual en |en un mundo ya empezado|al nacer el mundo)$'),  # log
    ('personas_mente.js', r'.*'),                                       # diário de depuração das pessoas: só um operador lê, com /apoc_diario
    ('personas_cuerpo.js', r'.*'),                                      # idem; testes/unit/vida_mente.test.js garante que nada dali chega ao jogador
    ('personas_quince.js', r'.*'),                                      # idem; testes/unit/vida_mente.test.js garante que nada dali chega ao jogador
    ('personas_vidas.js', r'.*'),                                       # idem; testes/unit/vida_mente.test.js garante que nada dali chega ao jogador
    ('personas_vidas_muestra.js', r'.*'),                               # idem; testes/unit/vida_mente.test.js garante que nada dali chega ao jogador
    ('personas_vidas_resto.js', r'.*'),                                 # idem; testes/unit/vida_mente.test.js garante que nada dali chega ao jogador
    ('mapa_jugador.js', r'^\(net\.minecraft\.'),                   # assinatura de método
    ('veiculos_moto.js', r'^\{cor:"$'),                            # chave do NBT que guarda a cor do quadro da moto
]

TOKEN = re.compile(r"""//[^\n]*|/\*.*?\*/|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`"""
                   r"""|/(?![/*\s])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n\[])+/[gimsuy]*(?=[\s.,;)\]])""", re.S)
ID = re.compile(r"[a-z0-9_.\-/#^*]*:[a-zA-Z0-9_.\-/*=]*|[a-z0-9_./#$@\-]+|[A-Za-z0-9_$]+(\.[A-Za-z0-9_$]+)+(\(.*\))?|[^A-Za-zÀ-ÿ]*")


def le(p):
    with open(p, encoding='utf-8-sig') as f:
        return f.read()


LOG = re.compile(r'console\.\w+\(|\b(?:cls|cc)\w*Erro\(')              # clsErro, clsStErro, clsBotaoErro e ccErro (classes*.js) só escrevem no log


def do_js(t):
    # linha, até onde já se contou e se a linha atual já chamou o log: cada letra se olha uma vez só, e um arquivo de dados numa linha enorme não custa minutos
    n, visto, log = 1, 0, False
    for m in TOKEN.finditer(t):
        novas = t.count('\n', visto, m.start())
        ini = t.rfind('\n', visto, m.start()) + 1 if novas else visto
        n, log, visto = n + novas, bool(LOG.search(t, ini, m.start())) or log and not novas, m.start()
        s = m.group(0)
        if s[0] == '/':
            continue
        if log or ID.fullmatch(s[1:-1]):
            continue
        if re.fullmatch(r'\w+\([\w.$,]*\)', s[1:-1]):
            continue  # método Java com assinatura: obj['metodo(tipo,tipo)'](...)
        if re.match(r'\s*:(?!:)', t[m.end():m.end() + 3]) and re.fullmatch(r'\w+', s[1:-1]):
            continue  # chave de objeto
        yield n, s[1:-1]


def do_snbt(t):
    for n, l in enumerate(t.split('\n'), 1):
        for m in re.finditer(r'\b(?:title|subtitle|description|name): \[?((?:"(?:\\.|[^"\\])*"(?:, ?)?)+)', l):
            for s in re.findall(r'"((?:\\.|[^"\\])*)"', m.group(1)):
                if not re.fullmatch(r'\{[\w.]+\}', s):  # chave de idioma: o texto está no en_us.json, lido à parte
                    yield n, s


def do_json(t, chaves=None):
    def anda(v, k):
        if isinstance(v, dict):
            for a, b in v.items():
                yield from anda(b, a)
        elif isinstance(v, list):
            for b in v:
                yield from anda(b, k)
        elif isinstance(v, str) and (chaves is None or k in chaves) and not ID.fullmatch(v):
            yield 0, v
    try:
        yield from anda(json.loads(t), None)
    except ValueError:  # json5 ou com comentários: vai pelo texto
        yield from do_toml(re.sub(r'(?m)^\s*//.*$', '', t))


def do_toml(t):
    for n, l in enumerate(t.split('\n'), 1):
        if l.lstrip().startswith(('#', '//')):
            continue
        for s in re.findall(r'"((?:\\.|[^"\\])*)"', l):
            if not ID.fullmatch(s):
                yield n, s


def textos():
    def acha(*pads):
        return sorted(p for pad in pads for p in glob.glob(os.path.join(PACK, pad), recursive=True) if os.path.isfile(p))
    for p in acha('kubejs/*_scripts/**/*.js'):
        yield p, do_js(le(p))
    for p in acha('config/ftbquests/**/*.snbt'):
        yield p, do_snbt(le(p))
    for p in acha('kubejs/assets/*/lang/en_us.json', 'resourcepacks/*/assets/*/lang/en_us.json', 'resourcepacks/*/pack.mcmeta'):
        yield p, do_json(le(p))
    for p in acha('kubejs/data/**/*.json'):
        yield p, do_json(le(p), {'name', 'text', 'description', 'title', 'lore'})
    for p in acha('config/**/*.toml', 'defaultconfigs/**/*.toml', 'config/**/*.properties'):
        yield p, do_toml(le(p))
    for p in acha('config/**/*.json', 'config/**/*.json5', 'config/**/pack.mcmeta'):
        if not re.search(r'[\\/]lang[\\/](?!en_us)\w+\.json$', p):      # traduções
            yield p, do_json(le(p))
    for p in acha('resourcepacks/*/assets/*/texts/*.txt'):
        yield p, enumerate(le(p).split('\n'), 1)
    for p in acha('ldlib/assets/mbd2/machine/*.sm'):
        d = open(p, 'rb').read()
        if d[:2] == b'\x1f\x8b':
            import gzip
            d = gzip.decompress(d)
        yield p, ((0, s.decode('utf-8', 'ignore')) for s in re.findall(rb'"text": ?"((?:[^"\\]|\\.)*)"', d))


NOMES = re.compile(r'\b(Rosa|ROSA|Valparaíso|soufflé)\b|^MINA(?=:)')     # nomes próprios da história (Mina só como quem fala) e uma palavra que o inglês escreve com acento


def palavras_do(texto):
    texto = NOMES.sub(' ', texto)
    texto = re.sub(r'§.|\\u[0-9a-fA-F]{4}|\\.|%\d*\$?[a-z]|[\w.\-]+:[\w./\-]+|\w*_\w*', ' ', texto)
    return [w.lower() for w in re.findall(r"[A-Za-zÀ-ÿ]+(?:'[a-z]+)?", texto)]


def grava_palavras(ref):
    """Vocabulário dos textos portugueses da versão <ref> menos o que aparece nos textos de agora (que têm de estar em inglês)."""
    global PACK
    import tempfile, tarfile, io
    tar = subprocess.run(['git', '-C', RAIZ, 'archive', ref, 'pack/kubejs', 'pack/config', 'pack/defaultconfigs'],
                         capture_output=True, check=True).stdout
    agora = {w for _, it in textos() for _, s in it for w in palavras_do(s)}
    ptbr = [v for p in glob.glob(os.path.join(PACK, 'kubejs/assets/*/lang/pt_br.json')) for v in json.loads(le(p)).values()]
    with tempfile.TemporaryDirectory() as tmp:
        tarfile.open(fileobj=io.BytesIO(tar)).extractall(tmp, filter='data')
        certo, PACK = PACK, os.path.join(tmp, 'pack')
        antes = {w for _, it in textos() for _, s in it for w in palavras_do(s)}
        PACK = certo
    antes |= {w for v in ptbr for w in palavras_do(v)}
    lista = sorted(w for w in antes - agora if len(w) >= 3 and not ACENTO.search(w))
    return lista


def main(argv):
    sys.stdout.reconfigure(encoding='utf-8')
    if '--palavras-de' in argv:
        lista = grava_palavras(argv[argv.index('--palavras-de') + 1])
        print('\n'.join(lista))
        return 0
    lista = {l.strip() for l in le(PALAVRAS).split('\n') if l.strip() and not l.startswith('#')}
    total, ruins = 0, []
    for p, itens in textos():
        rel = os.path.relpath(p, RAIZ).replace(os.sep, '/')
        for n, s in itens:
            total += 1
            if '--listar' in argv:
                print('%s:%d: %s' % (rel, n, s))
            if any(rel.endswith(a) and re.search(r, s) for a, r in EXCECOES):
                continue
            pt = [w for w in palavras_do(s) if w in lista or ACENTO.search(w)]
            if pt:
                ruins.append('%s:%d: %s   [%s]' % (rel, n, s[:160], ', '.join(dict.fromkeys(pt))))
    for r in ruins:
        print(r)
    print('%d textos lidos, %d em português' % (total, len(ruins)))
    return 1 if ruins else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
