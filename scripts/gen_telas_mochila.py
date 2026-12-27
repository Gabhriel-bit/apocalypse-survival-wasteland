"""Telas que usam a mochila, em lona e pixels: barra rápida, botões, deslizador, baús e móveis revistados, Curios e a mochila aberta
do Sophisticated Backpacks. Um pixel de textura = um pixel de interface.
Desenho próprio, sem abrir nenhuma imagem do jogo nem de mod: os números são os lugares que o código usa.

  python scripts/gen_telas_mochila.py      o gen_interface.py também chama este no fim
"""
import os

import numpy as np
from PIL import Image

import gen_interface as G

SAI = os.path.join(G.RP, 'assets')
C = G.C
CONTORNO, FERRO, COSTURA, AMBAR = C(18, 18, 14), C(40, 40, 38), C(208, 200, 166), C(232, 148, 48)
LONA, CINTA, FORRO, RANHURA = C(94, 92, 63), C(74, 72, 50), C(62, 60, 45), C(196, 186, 152)
LATAO, COURO, TINTA = C(196, 150, 72), C(124, 78, 46), C(232, 218, 190)


def tecido(h, w, r, cor, mancha=.16, trama=.035):
    """lona em poucos tons: manchas largas em degraus e fio de um pixel, sem degradê"""
    n = G.fbm(h, w, 22, r, 3)
    d = np.digitize(n, np.quantile(n, (.12, .3, .72, .92))) - 2      # cinco tons, de -2 a 2
    fio = np.where((np.arange(h)[:, None] * 3 + np.arange(w)) % 7 == 0, -trama, 0) * (G.noise(h, w, 9, r) > .45)
    return np.array(cor)[None, None] * (1 + d * mancha / 2 + fio)[..., None]


class Lona(G.Tela):
    """A mesma folha por coordenadas do gen_interface.py, com pano, costura e ranhura clara no lugar da chapa."""

    def __init__(self, lado, seed, k=1):
        super().__init__(lado, 'lona/' + seed, 1)
        self.m = tecido(lado, lado, self.r, LONA)

    def painel(self, rects, rebites=True):
        n = self.a.shape[0]
        m = np.zeros((n + 4, n + 4), bool)
        for x, y, w, h in rects:
            m[y + 2:y + h + 2, x + 2:x + w + 2] = True
        for x, y, w, h in rects:
            for cy, cx, vy, vx in ((y, x, -1, -1), (y, x + w - 1, -1, 1), (y + h - 1, x, 1, -1), (y + h - 1, x + w - 1, 1, 1)):
                if not m[cy + 2 + vy, cx + 2] and not m[cy + 2, cx + 2 + vx]:
                    m[cy + 2, cx + 2] = False

        def come(b):
            return b & np.roll(b, 1, 0) & np.roll(b, -1, 0) & np.roll(b, 1, 1) & np.roll(b, -1, 1)
        d = [m]
        for _ in range(4):
            d.append(come(d[-1]))
        P, t = self.a, lambda b: b[2:-2, 2:-2]
        P[t(m)] = (*CONTORNO, 255)
        P[t(d[1]), :3] = self.m[t(d[1])]
        luz = d[1] & ~(np.roll(d[1], 1, 0) & np.roll(d[1], 1, 1))
        som = d[1] & ~(np.roll(d[1], -1, 0) & np.roll(d[1], -1, 1)) & ~luz
        P[t(luz), :3] = LONA * 1.28
        P[t(som), :3] = LONA * .58
        if rebites:      # costura a três pixels da beira: três sim, dois não
            y, x = np.mgrid[:P.shape[0], :P.shape[1]]
            anel = t(d[3] & ~d[4])
            deitada = anel & (np.roll(anel, 1, 1) | np.roll(anel, -1, 1))
            P[anel & (np.where(deitada, x, y) % 5 < 3), :3] = COSTURA
            P[anel & (np.where(deitada, x, y) % 5 >= 3), :3] = LONA * .66

    def poco(self, x, y, w, h, c=None, borda=None):
        """sem cor: ranhura clara de forro, como na mochila; com cor: caixa funda e escura"""
        q = self.reg(x, y, w, h)
        q[..., 3] = 255
        if c is None:
            b = RANHURA
            q[:, :, :3] = b * .27
            q[1:, 1:, :3] = b * 1.1
            q[1:-1, 1:-1, :3] = b * .74
            q[2:-1, 2:-1, :3] = b * .93
            q[0, -1, :3] = q[-1, 0, :3] = b * .74
            return
        q[..., :3] = FORRO * (.45 + .55 * G.lum(np.array(c, float)) / 90)
        q[-1:, :, :3] = q[:, -1:, :3] = LONA * 1.1
        q[:1, :-1, :3] = q[:-1, :1, :3] = CONTORNO

    def saliente(self, x, y, w, h, c, luz=None, som=None, contorno=None):
        q = self.reg(x, y, w, h)
        i = 1 if contorno is not None else 0
        q[..., :3], q[..., 3] = c, 255
        q[h - i - 1, i:w - i, :3] = q[i:h - i, w - i - 1, :3] = c * .62
        q[i, i:w - i - 1, :3] = q[i:h - i - 1, i, :3] = c * 1.3
        if contorno is not None:
            q[:1, :, :3] = q[-1:, :, :3] = q[:, :1, :3] = q[:, -1:, :3] = contorno


def grava(a, rel):
    p = os.path.join(SAI, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'), 'RGBA').save(p, optimize=True)


def tira(w, h, estado, r, costura=True):
    """Botão: tira de cinta costurada. estado: 0 desligado, 1 normal, 2 mouse em cima, 3 ranhura do deslizador"""
    b = [CINTA * .62, CINTA * 1.12, LONA * 1.18, FORRO * .72][estado]
    a = np.dstack([tecido(h, w, r, b, .12 if estado in (1, 2) else .07), np.full((h, w), 255.)])
    for y in range(2, h - 2, 3):      # nervura da cinta
        a[y, 1:-1, :3] *= .93
    a[1, 1:-1, :3] = a[1:-1, 1, :3] = b * (1.34 if estado in (1, 2) else 1.12)
    a[-2, 1:-1, :3] = a[1:-1, -2, :3] = b * .6
    a[0, :, :3] = a[-1, :, :3] = a[:, 0, :3] = a[:, -1, :3] = AMBAR if estado == 2 else CONTORNO
    if costura and estado in (1, 2) and h >= 14:      # o passo de 4 emenda quando o jogo repete o meio do botão
        for y in (3, h - 4):
            for x in range(4, w - 5, 4):
                a[y, x:x + 2, :3] = COSTURA * (.86 if estado == 1 else 1)
    return a


def risca(a, x, y, linhas, cores):
    for j, l in enumerate(linhas):
        for i, ch in enumerate(l):
            if ch in cores:
                a[y + j, x + i] = (*cores[ch], 255)


FECHADO = ['..####..', '.#....#.', '.#....#.', '########', '########', '###..###', '###..###', '########', '########']
ABERTO = ['....####', '...#....', '...#....', '########', '########', '###..###', '###..###', '########', '########']
FALA = ['.########.', '#+..##..+#', '#.+#..#+.#', '#.#.##.#.#', '#.+#..#+.#', '#+..##..+#', '.########.', '..##......', '..#.......']      # balão com globo
ENVELOPE = ['###########', '##.......##', '#.##...##.#', '#...###...#', '#....#....#', '#.........#', '###########']
NUM = {'1': ['.#.', '##.', '.#.', '###'], '2': ['##.', '..#', '.#.', '###'], '3': ['###', '.##', '..#', '##.'], '4': ['#.#', '###', '..#', '..#'], '5': ['###', '##.', '..#', '##.'], '!': ['#.#', '#.#', '...', '#.#']}


def barra(w, h, furos, r):
    """bolsos da barra rápida, costurados na cinta"""
    a = np.dstack([tecido(h, w, r, CINTA, .1), np.full((h, w), 255.)])
    a[0, :, :3] = a[-1, :, :3] = a[:, 0, :3] = a[:, -1, :3] = CONTORNO
    t = Lona(256, 'bolsos')
    for x, y in furos:
        t.poco(x, y, 18, 18)
        a[y:y + 18, x:x + 18] = t.a[y:y + 18, x:x + 18]
    return a


def widgets():
    a, r = np.zeros((256, 256, 4)), G.semente('lona/widgets')
    a[:22, :182] = barra(182, 22, [(2 + 20 * i, 2) for i in range(9)], r)
    s = a[22:46, :24]      # escolhido
    s[:] = (*CONTORNO, 255)
    s[1:-1, 1:-1, :3] = AMBAR
    s[2:-2, 2:-2, :3] = CONTORNO
    s[3:21, 3:21] = 0
    for x in (24, 60):      # mão esquerda
        a[23:45, x:x + 22] = barra(22, 22, [(2, 2)], r)
    for e, y in ((0, 46), (1, 66), (2, 86)):
        a[y:y + 20, :200] = tira(200, 20, e, r)
    for y, e in ((106, 1), (126, 2)):
        a[y:y + 20, :20] = tira(20, 20, e, r, False)
        risca(a, 5, y + 5, FALA, {'#': TINTA, '+': TINTA * .7})
    for i, d in enumerate((FECHADO, ABERTO)):
        for y, e in ((146, 1), (166, 2), (186, 0)):
            a[y:y + 20, 20 * i:20 * i + 20] = tira(20, 20, e, r, False)
            risca(a, 20 * i + 6, y + 5, d, {'#': TINTA * (.45 if e == 0 else 1)})
    # avisos do Realms, à direita da folha
    yy, xx = np.mgrid[:13, :13] - 6
    for x, c in ((193, C(158, 40, 28)), (209, C(92, 122, 62)), (225, C(74, 74, 68))):
        q, d = a[1:14, x:x + 13], np.hypot(yy, xx)
        q[d < 6.4] = (*CONTORNO, 255)
        q[d < 5.4] = (*c, 255)
    a[7, 243:252], a[3:12, 247] = (*TINTA, 255), (*TINTA, 255)
    for x in (167, 183):
        risca(a, x, 26, ENVELOPE, {'#': COURO, '.': TINTA})
    for i, n in enumerate('12345!'):
        a[22:29, 198 + 8 * i:205 + 8 * i] = (*C(140, 34, 24), 255)
        risca(a, 200 + 8 * i, 23, NUM[n], {'#': TINTA})
    grava(a, 'minecraft/textures/gui/widgets.png')


def deslizador():
    a, r = np.zeros((256, 256, 4)), G.semente('lona/slider')
    for i, e in enumerate((3, 3, 1, 2)):
        a[20 * i:20 * i + 20, :200] = tira(200, 20, e, r)
    a[[20, 39], :200, :3] = a[20:40, [0, 199], :3] = AMBAR
    grava(a, 'minecraft/textures/gui/slider.png')


def bau():
    """generic_54: baús, barris, móveis revistados, porta-malas e caixa de munição do TaCZ. O jogo corta a folha na linha 17 + 18 x fileiras."""
    t = Lona(256, 'bau')
    t.painel([(0, 0, 176, 222)])
    for y in [17 + 18 * i for i in range(6)] + [139, 157, 175, 197]:
        for x in range(9):
            t.poco(7 + 18 * x, y, 18, 18)
    grava(t.a, 'minecraft/textures/gui/container/generic_54.png')


FIVELA = ['.############.', '##..........##', '#.##########.#', '#.#........#.#', '#.#.######.#.#', '#.#.#++++#.#.#', '#.#.#+..+#.#.#',
          '#.#.#+..+#.#.#', '#.#.#++++#.#.#', '#.#.######.#.#', '#.#........#.#', '#.##########.#', '##..........##', '.############.']
FIVELA_P = ['.########.', '##......##', '#.######.#', '#.#++++#.#', '#.#+..+#.#', '#.#+..+#.#', '#.#++++#.#', '#.######.#', '##......##', '.########.']
CAMISA = ['..##....##..', '.####..####.', '############', '############', '##.######.##', '#..######..#', '...######...', '...######...', '...######...', '...######...']


def curios():
    """a lista de lugares do Curios vira um bolso lateral da mochila. 18 x 18 cada lugar; a direita fica aberta, encostada na janela"""
    def lista(t, x, w, xs):
        t.painel([(x, 0, w + 6, 158)], rebites=False)
        t.reg(x + w, 0, 6, 158)[:] = 0
        for i in range(8):
            for sx in xs:
                t.poco(sx, 7 + 18 * i, 18, 18)

    def bolinhas(t, x):
        for i, c in enumerate((C(178, 196, 120), C(70, 66, 54))):      # à vista no corpo ou escondido
            q = t.reg(x + 8 * i, 0, 8, 8)
            q[1:7, 1:7] = (*CONTORNO, 255)
            q[2:6, 2:6, :3] = c
    t = Lona(256, 'curios')
    lista(t, 92, 46, (118,))
    lista(t, 27, 23, ())
    t.poco(34, 7, 14, 144, FORRO)
    lista(t, 0, 27, (7,))
    t.poco(138, 0, 18, 18)
    t.reg(139, 1, 16, 16)[..., :3] *= C(.84, .92, .8)      # lugar só de aparência
    for y, c in ((0, COSTURA), (14, AMBAR)):
        risca(t.a, 50, y, FIVELA, {'#': CONTORNO, '.': c, '+': COURO})
    for y, c in ((0, COSTURA), (10, AMBAR)):
        risca(t.a, 64, y, FIVELA_P, {'#': CONTORNO, '.': c, '+': COURO})
    bolinhas(t, 75)
    grava(t.a, 'curios/textures/gui/inventory.png')

    t = Lona(256, 'curios2')
    t.painel([(91, 0, 31, 166)], rebites=False)
    t.painel([(0, 0, 31, 158)], rebites=False)
    for i in range(8):
        t.poco(7, 7 + 18 * i, 18, 18)
    t.painel([(32, 0, 28, 30)], rebites=False)
    t.reg(32, 24, 28, 6)[:] = 0
    r = G.semente('lona/paginas')
    for i, l in enumerate((['..#', '.##', '###', '###', '.##', '..#'], ['#..', '##.', '###', '###', '##.', '#..'])):
        for x, y, e in ((32, 25, 1), (54, 25, 2), (32, 37, 0)):
            t.reg(x + 11 * i, y, 11, 12)[:] = tira(11, 12, e, r)
            risca(t.a, x + 11 * i + 4, y + 3, l, {'#': TINTA * (.45 if e == 0 else 1)})
    t.poco(32, 50, 18, 18)
    t.reg(33, 51, 16, 16)[..., :3] *= C(.84, .92, .8)
    bolinhas(t, 75)
    for x, c in ((123, TINTA), (143, C(178, 196, 120))):
        for y, e in ((0, 1), (17, 2)):
            t.reg(x, y, 20, 17)[:] = tira(20, 17, e, r, False)
            risca(t.a, x + 4, y + 4, CAMISA, {'#': c})
    grava(t.a, 'curios/textures/gui/inventory_revamp.png')


def sophisticated():
    """a mochila aberta: as medidas da janela são as do Sophisticated Core; o fundo dos lugares dela vem de slots_background"""
    for n, larg, x0, janela in (('9', 176, 7, None), ('9_wider', 182, 10, None), ('12', 230, 34, (27, 176)), ('12_wider', 236, 37, (30, 176))):
        t = Lona(256, 'storage' + n)
        t.painel([(0, 0, larg, 256)] if janela is None else [(0, 0, larg, 173), (janela[0], 160, janela[1], 96)])
        for i, y in enumerate((173, 191, 209, 231)):
            for x in range(9):
                t.poco(x0 + 18 * x, y, 18, 18)
        grava(t.a, 'sophisticatedcore/textures/gui/storage_background_' + n + '.png')
    t = Lona(256, 'slots')
    for y in range(12):
        for x in range(12):
            t.poco(18 * x, 18 * y, 18, 18)
    grava(t.a, 'sophisticatedcore/textures/gui/slots_background.png')
    # a folha de controles do gen_interface.py é toda por coordenadas: a mesma função, com esta tela e estas cores
    guarda = {n: getattr(G, n) for n in ('Tela', 'CINZA_BOTAO', 'SOOT', 'EMBER', 'APAGADO')}
    png = G.Saida.png
    try:
        G.Tela, G.CINZA_BOTAO, G.SOOT, G.EMBER, G.APAGADO = Lona, C(128, 122, 88), CONTORNO, AMBAR, C(176, 168, 134)
        G.Saida.png = lambda a, *rel: grava(a, os.path.join(*rel))
        G.controles_sophisticated()
    finally:
        for n, v in guarda.items():
            setattr(G, n, v)
        G.Saida.png = png


def tudo():
    widgets(), deslizador(), bau(), curios(), sophisticated()


if __name__ == '__main__':
    tudo()
