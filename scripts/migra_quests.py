"""Leva o progresso das quests de um mundo para o livro com os ids corrigidos.

  python -I scripts/migra_quests.py --livro-velho CONFIG --livro-novo pack/config/ftbquests/quests --mundo MUNDO [--grava]

CONFIG é a pasta config/ftbquests/quests DAQUELA instalação, copiada antes de atualizar o pack: os ids que o FTB Quests
não conseguia ler foram sorteados e só existem ali. Sem ela não dá para saber de que quest era cada id do mundo.
Com o jogo fechado. Sem --grava só mostra a conta; com --grava guarda o original em <mundo>/ftbquests-antes.
As quests são casadas por capítulo + título e as tarefas e recompensas pela posição dentro da quest.
"""
import argparse
import glob
import os
import re
import shutil
import sys


def snbt(t):
    """SNBT do FTB (vírgula opcional) -> dict/list/str; os números ficam como texto."""
    toks = re.findall(r'"(?:\\.|[^"\\])*"|[{}\[\]:,]|[^\s{}\[\]:,"]+', t)
    i = 0

    def valor():
        nonlocal i
        k = toks[i]
        i += 1
        if k == '{':
            d = {}
            while toks[i] != '}':
                if toks[i] == ',':
                    i += 1
                    continue
                c = toks[i].strip('"')
                i += 2
                d[c] = valor()
            i += 1
            return d
        if k == '[':
            l = []
            while toks[i] != ']':
                if toks[i] in (',', ';'):
                    i += 1
                    continue
                l.append(valor())
            i += 1
            return l
        return k[1:-1] if k[0] == '"' else k
    return valor()


def indice(livro):
    """chave estável -> id"""
    r = {}

    def poe(k, o):
        if k in r:
            sys.exit('título repetido no livro %s: %s' % (livro, k))
        r[k] = o['id']
    for f in sorted(glob.glob(os.path.join(livro, 'chapters', '*.snbt'))):
        c = os.path.basename(f)[:-5]
        cap = snbt(open(f, encoding='utf-8').read())
        poe(c, cap)
        for q in cap['quests']:
            k = c + '/' + q['title']
            poe(k, q)
            for n in ('tasks', 'rewards'):
                for j, o in enumerate(q.get(n, [])):
                    poe('%s/%s/%d' % (k, n, j), o)
    if not r:
        sys.exit('sem capítulos em ' + livro)
    return r


def mapa(velho, novo):
    v, n = indice(velho), indice(novo)
    return {i: n[k] for k, i in v.items() if k in n and n[k] != i}, sorted(k for k in v if k not in n)


def troca(texto, m):
    """troca os ids nas chaves dos mapas do progresso; devolve o texto e quantas entradas mudaram"""
    vistas, saida, mudou, secao = set(), [], 0, ''
    for l in texto.split('\n'):
        s = re.match(r'\t(\w+): \{', l)
        secao = s.group(1) if s else secao
        k = re.match(r'(\t\t"?(?:[0-9a-f]{32}:)?)([0-9A-F]{16})("?: .*)$', l)
        if k and k.group(2) in m:
            l = k.group(1) + m[k.group(2)] + k.group(3)
            mudou += 1
        if k:
            chave = (secao, re.match(r'\t\t"?([^" ]+)"?: ', l).group(1))
            if chave in vistas:      # o mundo já tinha sido aberto com o livro novo: vale a primeira
                continue
            vistas.add(chave)
        saida.append(l)
    return '\n'.join(saida), mudou


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--livro-velho', required=True)
    ap.add_argument('--livro-novo', required=True)
    ap.add_argument('--mundo', required=True)
    ap.add_argument('--grava', action='store_true')
    a = ap.parse_args()
    m, sumiram = mapa(a.livro_velho, a.livro_novo)
    print('ids que mudam entre os dois livros: %d' % len(m))
    if sumiram:
        print('não existem mais no livro novo: ' + ', '.join(sumiram))
    pasta = os.path.join(a.mundo, 'ftbquests')
    arqs = sorted(glob.glob(os.path.join(pasta, '*.snbt')))
    if not arqs:
        sys.exit('sem progresso de quests em ' + pasta)
    if a.grava:
        antes = os.path.join(a.mundo, 'ftbquests-antes')
        if os.path.exists(antes):
            sys.exit('já existe %s: este mundo já foi migrado' % antes)
        shutil.copytree(pasta, antes)
    for f in arqs:
        t, n = troca(open(f, encoding='utf-8', newline='').read(), m)
        print('%s: %d entradas %s' % (os.path.basename(f), n, 'trocadas' if a.grava else 'a trocar'))
        if a.grava:
            with open(f, 'w', encoding='utf-8', newline='') as g:
                g.write(t)


if __name__ == '__main__':
    main()
