"""Troca os textos das quests por chaves de idioma e grava o inglês em kubejs/assets/apocalypse/lang/en_us.json.

Uso:  python -I scripts/gen_idiomas.py <pasta quests já gerada> [--capitulos dia_zero,catadores | --todos] [--so-ingles]

Roda DEPOIS do gen_quests.py e não muda nada nele: as tabelas de lá continuam a ser a única fonte do inglês. O FTB Quests
2001.4.22 resolve "{chave}" no cliente (ClientTextComponentUtils -> I18n), então cada jogador lê no idioma dele, também em
servidor. O texto passa por String.format: "%" vira "%%" no arquivo de idioma, senão a quest mostra "Format error".

Chaves: apocalypse.quest.<capítulo>.<chave da quest>.title | .desc (e .desc2, .desc3 dos outros parágrafos) | .task<n>, e apocalypse.quest.<capítulo>.title | .subtitle.
Com --todos, também as caixas de recompensa (apocalypse.quest.reward.<tabela>.title) e os grupos de capítulos (apocalypse.quest.group.<grupo>.title).
As chaves não dependem do ID da quest. --so-ingles não mexe nos SNBT (para o conferidor saber o que falta traduzir).
"""
import json, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LANG = os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'apocalypse', 'lang')
STR = r'"((?:\\.|[^"\\])*)"'


def capitulos():
    p = os.path.join(RAIZ, 'scripts', 'gen_quests.py')
    s = open(p, encoding='utf-8').read()
    s = s[:s.index('# ------------------------------------------------------------------ validação dos IDs')]
    g, velho = {'__file__': p, '__name__': 'q'}, sys.argv
    sys.argv = ['gen_quests.py', 'x']
    try:
        exec(compile(s, 'gen_quests', 'exec'), g)
    finally:
        sys.argv = velho
    return g['CAPITULOS']


def solta(s):
    return s.replace('\\"', '"').replace('\\\\', '\\').replace('%', '%%')


def troca(snbt, cap, chaves):
    """devolve (snbt com chaves, {chave: inglês}); chaves = quests do capítulo na ordem em que o gerador as escreve"""
    base, en = 'apocalypse.quest.' + cap, {}

    def poe(k, s):
        if s.startswith('{'):
            return s                                   # já convertido
        en[k] = solta(s)
        return '{%s}' % k

    def paragrafos(k, s):
        """.desc, .desc2, .desc3...; a linha em branco entre dois parágrafos não é texto e fica como está"""
        r, n = [], 0
        for q in re.findall(STR, s):
            n += 1 if q else 0
            r.append('"%s"' % (poe(k + '.desc' + (str(n) if n > 1 else ''), q) if q else ''))
        return ', '.join(r)
    cabeca, *blocos = re.split(r'(?m)(?=^\t\t\{\n\t\t\t)', snbt)
    if len(blocos) != len(chaves):
        sys.exit('gen_idiomas: %s tem %d quests no SNBT e %d no gerador' % (cap, len(blocos), len(chaves)))
    fim = blocos[-1].index('\n\t]')
    blocos[-1], cauda = blocos[-1][:fim], blocos[-1][fim:]
    for i, q in enumerate(chaves):
        k, b = '%s.%s' % (base, q), blocos[i]
        b = re.sub(r'(?m)^(\t\t\tdescription: \[)(' + STR + '(?:, ' + STR + r')*)\]$', lambda m: '%s%s]' % (m[1], paragrafos(k, m[2])), b)
        b = re.sub(r'(?m)^(\t\t\ttitle: )' + STR + '$', lambda m: '%s"%s"' % (m[1], poe(k + '.title', m[2])), b)
        n = [0]

        def tarefa(m):
            n[0] += 1
            return '%s"%s"' % (m[1], poe('%s.task%d' % (k, n[0]), m[2]))
        blocos[i] = re.sub(r'(?m)^(\t\t\t\ttitle: )' + STR + '$', tarefa, b)
    cauda = re.sub(r'(?m)^(\tsubtitle: \[)' + STR + r'\]$', lambda m: '%s"%s"]' % (m[1], poe(base + '.subtitle', m[2])), cauda)
    cauda = re.sub(r'(?m)^(\ttitle: )' + STR + '$', lambda m: '%s"%s"' % (m[1], poe(base + '.title', m[2])), cauda)
    return cabeca + ''.join(blocos) + cauda, en


GRUPOS = {'Story': 'story', 'Campaign: Project Lazarus': 'campaign', 'Reference': 'reference'}


def soltos(nome, snbt):
    """caixas de recompensa e grupos de capítulos: (snbt com chaves, {chave: inglês})"""
    en = {}

    def poe(m):
        if m[2].startswith('{'):
            return m[0]
        k = 'apocalypse.quest.group.%s.title' % GRUPOS[solta(m[2])] if nome == 'chapter_groups' else 'apocalypse.quest.reward.%s.title' % nome
        en[k] = solta(m[2])
        return '%s"{%s}"' % (m[1], k)
    return re.sub(r'(\{ id: "[0-9A-F]+", title: )' + STR if nome == 'chapter_groups' else r'(?m)^(\ttitle: )' + STR + '$', poe, snbt), en


def main(a):
    sys.stdout.reconfigure(encoding='utf-8')
    pasta = a[0]
    quais = a[a.index('--capitulos') + 1].split(',') if '--capitulos' in a else None
    if quais is None and '--todos' not in a:
        sys.exit(__doc__)
    tudo = {}
    for c in capitulos():
        if quais and c[0] not in quais:
            continue
        p = os.path.join(pasta, 'chapters', c[0] + '.snbt')
        novo, en = troca(open(p, encoding='utf-8').read(), c[0], [q[0] for _, t in c[-1] for q in t])
        if '--so-ingles' not in a:
            open(p, 'w', encoding='utf-8', newline='\n').write(novo)
        tudo.update(en)
        print('%-20s %3d textos' % (c[0], len(en)))
    if '--todos' in a:
        dr = os.path.join(pasta, 'reward_tables')
        for p in [os.path.join(dr, n) for n in sorted(os.listdir(dr))] + [os.path.join(pasta, 'chapter_groups.snbt')]:
            novo, en = soltos(os.path.basename(p)[:-5], open(p, encoding='utf-8').read())
            if '--so-ingles' not in a:
                open(p, 'w', encoding='utf-8', newline='\n').write(novo)
            tudo.update(en)
    p = os.path.join(LANG, 'en_us.json')
    atual = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
    feitos = {'apocalypse.quest.%s.' % c for c in ({k.split('.')[2] for k in tudo})}
    atual = {k: v for k, v in atual.items() if not any(k.startswith(f) for f in feitos)}
    atual.update(tudo)
    open(p, 'w', encoding='utf-8', newline='\n').write(json.dumps(atual, ensure_ascii=False, indent=2) + '\n')


if __name__ == '__main__':
    main(sys.argv[1:])
