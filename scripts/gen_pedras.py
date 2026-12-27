"""Pedras de cor do Create e do TFMG em tons de pedra: asurine, crimsite, ochrum, veridium e galena, com todas as variantes.

  python scripts/gen_pedras.py            escreve as texturas em pack/kubejs/assets/{create,tfmg}/textures/block/palettes/stone_types
  python scripts/gen_pedras.py --confere  gera de novo na memória e compara com o que está guardado

Desenho próprio, feito só com contas: nenhuma textura do Create, do TFMG ou do Minecraft é lida. O arte do Create não permite cópia nem recoloração.
Cada pedra tem o seu tom e o seu desenho, porque algumas entram em receitas e o jogador precisa reconhecê-las.
"""
import math
import os
import random
import sys

from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# seis tons, do escuro ao claro
PEDRAS = {
    'asurine': ('create', '3b434c 48515b 58626d 68727d 7a848e 8f98a1'),     # ardósia azulada, em lâminas
    'crimsite': ('create', '46322d 573f39 694d45 7a5b52 8b6b61 9f8074'),    # pedra de ferro, em manchas
    'ochrum': ('create', '75664e 897960 9c8b70 ad9d81 beaf94 d0c3aa'),      # arenito, com poros
    'veridium': ('create', '2d3731 3a463f 495750 58685f 6d7e74 8c9b90'),    # serpentina, com veios claros
    'galena': ('tfmg', '2c2931 39353f 494550 5a5661 7b7782 b1aeb8'),        # minério de chumbo, com cristais quadrados
}
N = 16


def tons(p):
    return [tuple(int(h[i:i + 2], 16) for i in (0, 2, 4)) for h in PEDRAS[p][1].split()]


class Tela:
    """alturas de 0 a 5 que viram tons; fração vira o tom mais perto, para não sair da paleta"""
    def __init__(self, w=N, h=N, v=2.5):
        self.w, self.h, self.a = w, h, [[v] * w for _ in range(h)]

    def soma(self, x, y, v):
        self.a[y % self.h][x % self.w] += v

    def poe(self, x, y, v):
        self.a[y % self.h][x % self.w] = v

    def cola(self, o, x0, y0):
        for y in range(o.h):
            for x in range(o.w):
                self.a[y0 + y][x0 + x] = o.a[y][x]

    def imagem(self, p):
        t = tons(p)
        m = Image.new('RGB', (self.w, self.h))
        m.putdata([t[max(0, min(5, int(math.floor(v + 0.5))))] for l in self.a for v in l])
        return m


def ruido(r, n, forca, alonga=1, borda=None, k=None):
    """ruído que emenda nas quatro bordas; alonga (ou k colunas) estica na horizontal. Com borda, sorteio comum às variantes: elas emendam também entre si"""
    k = k or max(1, n // alonga)
    g = [[r.uniform(-1, 1) for _ in range(k)] for _ in range(n)]
    if borda:
        for j in range(n):
            for i in range(k):
                if not i or not j:
                    g[j][i] = borda.uniform(-0.8, 0.8)
        # a mesma luz em todas, mexendo só no miolo
        sobra = sum(map(sum, g)) / ((n - 1) * (k - 1))
        for j in range(1, n):
            for i in range(1, k):
                g[j][i] -= sobra

    def em(x, y):
        fx, fy = x * k / N, y * n / N
        x0, y0 = int(fx), int(fy)
        a, b = fx - x0, fy - y0
        q = lambda i, j: g[(y0 + j) % n][(x0 + i) % k]
        return forca * ((q(0, 0) * (1 - a) + q(1, 0) * a) * (1 - b) + (q(0, 1) * (1 - a) + q(1, 1) * a) * b)
    return em


def grao(p, r, t, forca=1.0, borda=None):
    """o desenho próprio de cada pedra, em cima de uma tela lisa"""
    fino = [[r.uniform(-0.45, 0.45) for _ in range(t.w)] for _ in range(t.h)]
    largo = {'asurine': ruido(r, 8, 1.3, 4), 'crimsite': ruido(r, 5, 1.7), 'ochrum': ruido(r, 4, 0.7), 'veridium': ruido(r, 4, 0.9), 'galena': ruido(r, 4, 0.6)}[p]
    if borda:
        largo = ruido(r, 8, 1.5, borda=borda, k=3)
    meio = 0 if borda else sum(largo(x, y) for x in range(N) for y in range(N)) / (N * N)      # as quatro variantes naturais têm a mesma luz: no terreno não formam xadrez
    for y in range(t.h):
        for x in range(t.w):
            t.soma(x, y, forca * (largo(x % N, y % N) - meio + fino[y][x]))
    area = t.w * t.h / 256
    vezes = lambda n: range(max(1, int(round(n * area * forca))))
    if p == 'asurine':
        for _ in vezes(5):                       # fendas entre lâminas
            x, y, n = r.randrange(t.w), r.randrange(t.h), r.randint(4, 8)
            if borda:
                x, y = 1 + x % (t.w - n - 1), y % (t.h - 1)
            for i in range(n):
                t.soma(x + i, y, -1.3 * forca)
                t.soma(x + i, y + 1, 0.6 * forca)
    elif p == 'crimsite':
        for _ in vezes(6):                       # manchas de ferrugem
            x, y = r.randrange(t.w), r.randrange(t.h)
            for i, j in ((0, 0), (1, 0), (0, 1), (1, 1), (2, 1), (1, 2))[:r.randint(3, 6)]:
                t.soma(x + i, y + j, -1.1 * forca)
    elif p == 'ochrum':
        for _ in vezes(9):                       # poros, com luz embaixo
            x, y = r.randrange(t.w), r.randrange(t.h)
            t.soma(x, y, -1.7 * forca)
            t.soma(x, y + 1, 0.9 * forca)
    elif p == 'veridium':
        for _ in vezes(3):                       # veios claros em diagonal
            x, y, d = r.randrange(t.w), r.randrange(t.h), r.choice((-1, 1))
            for i in range(r.randint(6, 11)):
                t.soma(x, y, 1.7 * forca)
                x += 1 if r.random() < 0.8 else 0
                y += d if r.random() < 0.55 else 0
    else:
        for _ in vezes(6):                       # cristais: luz em cima e à esquerda, sombra embaixo
            x, y = r.randrange(t.w), r.randrange(t.h)
            for i, j, v in ((0, 0, 2.6), (1, 0, 1.6), (0, 1, 1.3), (1, 1, 0.5), (2, 1, -1.2), (1, 2, -1.2), (2, 2, -1.2)):
                t.soma(x + i, y + j, v * forca)
    return t


def lados(t, x0, y0, w, h, cima=True, baixo=True, esq=True, dir=True, luz=0.9, sombra=-1.3):
    for x in range(x0, x0 + w):
        if cima:
            t.soma(x, y0, luz)
        if baixo:
            t.soma(x, y0 + h - 1, sombra)
    for y in range(y0, y0 + h):
        if esq:
            t.soma(x0, y, luz * 0.6)
        if dir:
            t.soma(x0 + w - 1, y, sombra * 0.7)


def natural(p, r):
    # o jogo mistura as quatro naturais: nesta, de bandas largas, a emenda entre blocos aparecia numa parede
    return grao(p, r, Tela(), borda=sorte(p, 'borda') if p == 'asurine' else None)


def cortada(p, r):
    t = grao(p, r, Tela(v=2.7), 0.55)
    lados(t, 0, 0, N, N, luz=0.7, sombra=-1.0)
    return t


def polida(p, r, y0=0, h=N, t=None):
    t = t or grao(p, r, Tela(v=3.0), 0.3)
    lados(t, 0, y0, N, h, luz=-1.1, sombra=-1.6)
    lados(t, 1, y0 + 1, N - 2, h - 2, luz=1.1, sombra=-0.6)
    return t


def laje(p, r):
    t = grao(p, r, Tela(v=3.0), 0.3)
    polida(p, r, 0, 8, t)
    return polida(p, r, 8, 8, t)


def tijolos(p, r, larg, alt):
    t = grao(p, r, Tela(v=2.8), 0.45)
    for f in range(N // alt):
        for c in range(N // larg + 1):
            x0, dv = c * larg - (larg // 2 if f % 2 else 0), r.uniform(-0.5, 0.5)
            for y in range(alt - 1):
                for x in range(larg - 1):
                    if 0 <= x0 + x < N:
                        t.soma(x0 + x, f * alt + y, dv + (0.7 if y == 0 else -0.5 if y == alt - 2 else 0))
            for y in range(alt):
                if 0 <= x0 + larg - 1 < N:
                    t.poe(x0 + larg - 1, f * alt + y, 0.4)
        for x in range(N):
            t.poe(x, f * alt + alt - 1, 0.2)
    return t


# ---------- peças que se juntam com o vizinho. c = lados e cantos com vizinho igual
def tampa(p, r, c):
    """topo do pilar e da pedra em camadas: moldura só onde acaba o conjunto"""
    t = grao(p, r, Tela(v=2.9), 0.3)
    fora = lambda x, y: ((y < 4 and not c['u'], y), (y > 11 and not c['d'], 15 - y), (x < 4 and not c['l'], x), (x > 11 and not c['r'], 15 - x))
    canto = {'tl': (0, 0), 'tr': (15, 0), 'bl': (0, 15), 'br': (15, 15)}
    for y in range(N):
        for x in range(N):
            d = min([k for v, k in fora(x, y) if v] + [max(abs(x - a), abs(y - b)) for q, (a, b) in canto.items() if not c[q] and c[{'t': 'u', 'b': 'd'}[q[0]]] and c[q[1]]] + [9])
            if d < 4:
                t.soma(x, y, (-1.4, 0.8, 0.5, -1.5)[d])
    return t


def camadas(p, r, c):
    t = grao(p, r, Tela(v=2.6), 0.35)
    for y in range(N):
        for x in range(N):
            t.soma(x, y, (0.9, 0.5, 0.2, -1.7, 0.4, -0.2, -0.5, -1.8, 1.1, 0.7, 0.4, 0.1, -1.7, 0.3, -0.4, -1.9)[y])
    for y in range(N):
        if not c['l']:
            t.soma(0, y, 0.7)
        if not c['r']:
            t.soma(15, y, -1.0)
    return t


def pilar(p, r, c):
    t = grao(p, r, Tela(v=2.7), 0.3)
    for y in range(N):
        for x in range(N):
            t.soma(x, y, (0.7, 0.3, 0, -1.5)[x % 4])                  # canaletas
    for f, y0, passo in ((not c['u'], 0, 1), (not c['d'], 15, -1)):   # base e capitel
        if f:
            for k, v in enumerate((3.6, 3.1, 0.7)):
                for x in range(N):
                    t.poe(x, y0 + k * passo, v + (r.uniform(-0.4, 0.4) if k < 2 else 0))
    for y in range(N):
        if not c['l']:
            t.soma(0, y, 0.5)
            t.soma(1, y, 0.5)
        if not c['r']:
            t.soma(14, y, 0.4)
            t.soma(15, y, -0.6)
    return t


NADA = dict.fromkeys(('u', 'd', 'l', 'r', 'tl', 'tr', 'bl', 'br'), 0)
LADO = ('u', 'd', 'l', 'r', 'tl', 'tr', 'bl', 'br')
# casa da folha 8 x 8 -> vizinhos, na ordem de LADO. É a regra AllCTTypes.OMNIDIRECTIONAL do código do Create (licença MIT)
OITO = {0: '00000000', 1: '10000000', 2: '01000000', 3: '11000000', 8: '00100000', 9: '10100000', 10: '01100000', 11: '11100000', 12: '10101000', 13: '01100010', 16: '00010000',
        17: '10010000', 18: '01010000', 19: '11010000', 20: '10010100', 21: '01010001', 24: '00110000', 25: '10110000', 26: '01110000', 27: '11110000', 28: '11110100', 29: '11111000',
        30: '11111100', 32: '11100010', 33: '11101000', 34: '11101010', 35: '11110010', 36: '11110110', 37: '11111010', 38: '11111110', 40: '11010001', 41: '11010100', 42: '11010101',
        43: '11110001', 44: '11110101', 45: '11111001', 46: '11111101', 48: '10111000', 49: '10110100', 50: '10111100', 51: '11110011', 52: '11110111', 53: '11111011', 54: '11111111',
        56: '01110010', 57: '01110001', 58: '01110011'}


def folha(faz, p, n, vizinhos):
    """n x n casas; o grão é o mesmo em todas, só muda a moldura"""
    s = Tela(n * N, n * N)
    for i in range(n * n):
        s.cola(faz(p, sorte(p, faz.__name__), {**NADA, **vizinhos(i)}), i % n * N, i // n * N)
    return s


def sorte(p, que):
    return random.Random(p + '/' + que)


def oito(i):
    return dict(zip(LADO, map(int, OITO.get(i, OITO[0]))))


def quatro(i):      # AllCTTypes.RECTANGLE
    x, y = i % 4, i // 4
    return {'r': x in (1, 2), 'l': x in (2, 3), 'd': y in (0, 1), 'u': y in (1, 2)}


def dois(i):        # AllCTTypes.HORIZONTAL_KRYPPERS
    return {'r': i in (1, 2), 'l': i in (1, 3)}


def tudo():
    """caminho dentro de pack/ -> imagem"""
    s = {}
    for p, (mod, _) in PEDRAS.items():
        d = 'kubejs/assets/%s/textures/block/palettes/stone_types/' % mod
        for i in range(4):
            s[d + 'natural/%s_%d.png' % (p, i)] = natural(p, sorte(p, 'natural%d' % i)).imagem(p)
        s[d + 'cut/%s_cut.png' % p] = cortada(p, sorte(p, 'cortada')).imagem(p)
        s[d + 'polished/%s_cut_polished.png' % p] = polida(p, sorte(p, 'polida')).imagem(p)
        s[d + 'slab/%s_cut_slab.png' % p] = laje(p, sorte(p, 'laje')).imagem(p)
        s[d + 'brick/%s_cut_brick.png' % p] = tijolos(p, sorte(p, 'tijolo'), 16, 8).imagem(p)
        s[d + 'small_brick/%s_cut_small_brick.png' % p] = tijolos(p, sorte(p, 'tijolinho'), 8, 4).imagem(p)
        for nome, faz, n, viz in (('cap', tampa, 8, oito), ('layered', camadas, 2, dois), ('pillar', pilar, 4, quatro)):
            s[d + '%s/%s_cut_%s.png' % (nome, p, nome)] = faz(p, sorte(p, faz.__name__), NADA).imagem(p)
            s[d + '%s/%s_cut_%s_connected.png' % (nome, p, nome)] = folha(faz, p, n, viz).imagem(p)
    return s


def main():
    ruins = []
    for c, m in tudo().items():
        c = os.path.join(RAIZ, 'pack', c)
        if '--confere' in sys.argv:
            if not os.path.exists(c) or Image.open(c).convert('RGB').tobytes() != m.tobytes():
                ruins.append(c)
        else:
            os.makedirs(os.path.dirname(c), exist_ok=True)
            m.save(c, optimize=True)
    print('%d texturas%s' % (len(tudo()), ', %d diferentes' % len(ruins) if '--confere' in sys.argv else ''))
    return 1 if ruins else 0


if __name__ == '__main__':
    sys.exit(main())
