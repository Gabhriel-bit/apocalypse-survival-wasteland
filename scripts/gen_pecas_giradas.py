"""Moldes de estrutura já girados: nome_g1 (90° horário), _g2 (180°) e _g3 (90° anti-horário).

  python scripts/gen_pecas_giradas.py           grava os que faltam ou mudaram e tira os que sobram
  python scripts/gen_pecas_giradas.py --confere  só diz o que está errado; sai com 1

Um bloco 'cardinal' do KubeJS não gira o facing quando `place template` gira o molde: cada pedaço vai para o lugar certo olhando para o lado errado, e um
vagão vira uma fileira de chapas de perfil. Dá para ensinar o bloco (rotateState), mas as peças que o terreno gira passariam a chamar o Rhino nas threads
do mundo, e isso já travou a criação dele. Então o molde girado leva o facing pronto: o jogo gira as posições e os blocos dos mods, e deixa os nossos como estão."""
import glob
import gzip
import os
import re
import struct
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PASTAS = ('freight', 'route')
LADOS = [b'north', b'east', b'south', b'west']


def facings(b):
    """[(posição do texto, lado)] do facing de cada bloco apocalypse: da paleta"""
    i, r = 0, []

    def texto():
        nonlocal i
        n = struct.unpack_from('>H', b, i)[0]
        i += 2 + n
        return i - n - 2, b[i - n:i]

    def anda(t, dono):
        nonlocal i
        if t in (1, 2, 3, 4, 5, 6):
            i += (1, 2, 4, 8, 4, 8)[t - 1]
        elif t == 8:
            return texto()
        elif t in (7, 11, 12):
            i += 4 + struct.unpack_from('>i', b, i)[0] * {7: 1, 11: 4, 12: 8}[t]
        elif t == 9:
            k, n = struct.unpack_from('>bi', b, i)
            i += 5
            for _ in range(n):
                anda(k, dono)
        elif t == 10:
            c = {}
            while True:
                k = b[i]
                i += 1
                if not k:
                    break
                nome = texto()[1]
                c[nome] = anda(k, nome)
            if b'Name' in c and c['Name'.encode()][1].startswith(b'apocalypse:') and isinstance(c.get(b'Properties'), dict) and c[b'Properties'].get(b'facing'):
                r.append(c[b'Properties'][b'facing'])
            return c

    i = 1
    texto()
    anda(b[0], None)
    assert i == len(b), 'sobrou NBT'
    return r


def gira(b, g):
    for p, v in sorted(facings(b), reverse=True):
        n = LADOS[(LADOS.index(v) + g) % 4]
        b = b[:p] + struct.pack('>H', len(n)) + n + b[p + 2 + len(v):]
    return b


def moldes(raiz=RAIZ):
    """{caminho: bytes sem compressão} de tudo o que tem de existir girado"""
    r = {}
    for d in PASTAS:
        lidos, tipo = {}, lambda f: re.sub(r'_\d+$', '', f[:-4])
        for f in sorted(glob.glob(os.path.join(raiz, 'pack/kubejs/data/apocalypse/structures', d, '*.nbt'))):
            if not re.search(r'_g[123]\.nbt$', f):
                lidos[f] = gzip.decompress(open(f, 'rb').read())
        # o tipo inteiro (car, army_stop...), mesmo que um dos números não tenha bloco nosso: vrMolde, em valle_ruta.js, escolhe pelo tipo
        com = {tipo(f) for f, b in lidos.items() if facings(b)}
        r.update({f[:-4] + '_g%d.nbt' % g: gira(b, g) for f, b in lidos.items() if tipo(f) in com for g in (1, 2, 3)})
    return r


def main(confere):
    quer, erros = moldes(), []
    tem = {f for d in PASTAS for f in glob.glob(os.path.join(RAIZ, 'pack/kubejs/data/apocalypse/structures', d, '*_g[123].nbt'))}
    for f in sorted(tem - set(quer)):
        erros.append('sobra ' + os.path.basename(f))
        confere or os.remove(f)
    for f, b in quer.items():
        if f not in tem or gzip.decompress(open(f, 'rb').read()) != b:
            erros.append('falta ou mudou ' + os.path.basename(f))
            if not confere:
                with open(f, 'wb') as s:
                    s.write(gzip.compress(b, 9, mtime=0))
    print('%d moldes girados, %d %s' % (len(quer), len(erros), 'errados' if confere else 'gravados'))
    if confere:
        print('\n'.join(erros))
    return 1 if confere and erros else 0


if __name__ == '__main__':
    sys.exit(main('--confere' in sys.argv))
