"""Confere as traduções do pack (kubejs/assets/<espaço>/lang). Sai com código 1 se achar problema.

Uso:  python -I scripts/confere_idiomas.py                      confere tudo
      python -I scripts/confere_idiomas.py --aceita es_es [chave ...]   marca as traduções como feitas sobre o inglês de agora
      python -I scripts/confere_idiomas.py --autoteste          prova que cada aviso dispara

O que avisa, por idioma:
  FALTA      existe em en_us e não na tradução            SOBRA      existe na tradução e não em en_us
  VELHA      o inglês mudou depois da tradução            SEM BASE   nunca foi aceita com --aceita
  PARÂMETRO  %s, %1$s ou %% diferentes do inglês          COR        códigos § diferentes      NÚMERO  números diferentes
  PORCENTO   "%" solto num texto de quest (o jogo mostra "Format error")
  IGUAL      idêntico ao inglês: só informa, não reprova (nomes próprios)
O inglês em que cada tradução se baseou fica em scripts/idiomas_base.json (8 letras do sha1 por chave).
"""
import hashlib, json, os, re, sys
from collections import Counter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(RAIZ, 'pack', 'kubejs', 'assets')
BASE = os.path.join(RAIZ, 'scripts', 'idiomas_base.json')
IDIOMAS = ('es_es', 'pt_br')
ESPACOS = ('apocalypse',)          # espaços que têm de estar completos; acrescentar 'kubejs' quando a parte 2 do plano sair
PARAM = re.compile(r'%(?:\d+\$)?[sdf]|%%')
SOLTO = re.compile(r'%(?!%|(?:\d+\$)?[sdf])')


def marca(s):
    return hashlib.sha1(s.encode()).hexdigest()[:8]


def numeros(s):
    s = re.sub(r'§.|%\d+\$[sdf]', ' ', s)
    return Counter(re.sub(r'[.,]', '', n) for n in re.findall(r'\d+(?:[.,]\d+)*', s))


def confere(en, tr, base):
    """[(tipo, chave, detalhe)] de um idioma; en e tr = {chave: texto}, base = {chave: marca}"""
    r = [('FALTA', k, en[k]) for k in en if k not in tr] + [('SOBRA', k, tr[k]) for k in tr if k not in en]
    for k, t in tr.items():
        if k not in en:
            continue
        e = en[k]
        if k not in base:
            r.append(('SEM BASE', k, t))
        elif base[k] != marca(e):
            r.append(('VELHA', k, 'inglês de agora: ' + e))
        if Counter(PARAM.findall(e)) != Counter(PARAM.findall(t)):
            r.append(('PARÂMETRO', k, t))
        if Counter(re.findall('§.', e)) != Counter(re.findall('§.', t)):
            r.append(('COR', k, t))
        if numeros(e) != numeros(t):
            r.append(('NÚMERO', k, t))
        if e == t:
            r.append(('IGUAL', k, t))
    for k, t in list(en.items()) + list(tr.items()):
        if '.quest.' in k and SOLTO.search(PARAM.sub('', t)):
            r.append(('PORCENTO', k, t))
    return r


def le(p):
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}


def autoteste():
    en = {'a.quest.x': 'Kill 3 of %s', 'b': '§7Iron', 'c': 'Up to 25%%', 'd': 'The LSO purifier'}
    ok = {'a.quest.x': 'Mata 3 de %s', 'b': '§7Hierro', 'c': 'Hasta 25%%', 'd': 'El purificador'}
    base = {k: marca(v) for k, v in en.items()}
    falhas = 0

    def caso(nome, quero, **m):
        nonlocal falhas
        e, t, b = dict(en), dict(ok), dict(base)
        for k, v in m.get('en', {}).items(): e[k] = v
        for k, v in m.get('tr', {}).items(): t[k] = v
        for k in m.get('sem', ()): t.pop(k)
        for k in m.get('sembase', ()): b.pop(k)
        achou = {x[0] for x in confere(e, t, b)}
        bom = achou == quero
        falhas += not bom
        print('%s %-34s %s' % ('OK   ' if bom else 'FALHA', nome, sorted(achou)))
    caso('tudo certo', set())
    caso('falta uma chave', {'FALTA'}, sem=['b'])
    caso('sobra uma chave', {'SOBRA'}, tr={'z': 'nada'})
    caso('o inglês mudou', {'VELHA'}, en={'b': '§7Steel'})
    caso('tradução nunca aceita', {'SEM BASE'}, sembase=['b'])
    caso('parâmetro perdido', {'PARÂMETRO'}, tr={'a.quest.x': 'Mata 3'})
    caso('cor perdida', {'COR'}, tr={'b': 'Hierro'})
    caso('número trocado', {'NÚMERO'}, tr={'a.quest.x': 'Mata 5 de %s'})
    caso('porcento solto em quest', {'PORCENTO', 'NÚMERO'}, tr={'a.quest.x': 'Mata 3 de %s, 60% más'})
    caso('igual ao inglês só informa', {'IGUAL'}, tr={'d': 'The LSO purifier'})
    en['e'], ok['e'] = '3,500 blocks', '3.500 bloques'
    base['e'] = marca(en['e'])
    caso('milhar com ponto ou vírgula', set())
    return falhas


def main(a):
    sys.stdout.reconfigure(encoding='utf-8')
    if '--autoteste' in a:
        return 1 if autoteste() else 0
    base = le(BASE)
    if '--aceita' in a:
        i = a.index('--aceita')
        idioma, chaves = a[i + 1], set(a[i + 2:])
        for ns in ESPACOS:
            en, tr = (le(os.path.join(ASSETS, ns, 'lang', x + '.json')) for x in ('en_us', idioma))
            b = base.setdefault(idioma, {})
            for k in list(b):
                if k not in en:
                    del b[k]
            for k in tr:
                if k in en and (not chaves or k in chaves):
                    b[k] = marca(en[k])
        open(BASE, 'w', encoding='utf-8', newline='\n').write(json.dumps(base, indent=1, sort_keys=True) + '\n')
        print('aceitas em %s: %d' % (idioma, len(chaves) or len(base[idioma])))
        return 0
    ruins = 0
    for ns in ESPACOS:
        en = le(os.path.join(ASSETS, ns, 'lang', 'en_us.json'))
        for idioma in IDIOMAS:
            if not os.path.exists(os.path.join(ASSETS, ns, 'lang', idioma + '.json')):
                print('%s/%s: sem arquivo de tradução; o jogo mostra o inglês' % (ns, idioma))
                continue
            r = confere(en, le(os.path.join(ASSETS, ns, 'lang', idioma + '.json')), base.get(idioma, {}))
            for t, k, d in r:
                if t != 'IGUAL':
                    print('%s/%s  %-9s %s: %s' % (ns, idioma, t, k, d[:120]))
            n = sum(x[0] != 'IGUAL' for x in r)
            ruins += n
            print('%s/%s: %d textos, %d problemas, %d iguais ao inglês' % (ns, idioma, len(en), n, len(r) - n))
    return 1 if ruins else 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
