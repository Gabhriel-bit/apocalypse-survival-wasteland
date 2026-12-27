"""Mesa de armas e tela de acessórios do TaCZ, desenhadas do zero com a chapa do pack.
A arte do TaCZ é CC BY-NC-ND 4.0: aqui não há nenhum pixel dela, só as posições que o código usa para textos, espaços e botões.
O mod escreve os rótulos em cinza 0x555555, e isso não muda por textura: por isso ficam sobre fita de papel clara, em qualquer idioma.
Quem chama é scripts/gen_telas_mods.py."""
import numpy as np
from gen_telas_mods import G, salva
C = G.C; PAPEL = C(204, 191, 160); HUESO = C(206, 194, 168); AMBAR = C(206, 142, 44); GOLPE = (C(122, 80, 34), C(214, 158, 78), C(62, 38, 18)); BASE = (G.POCO * 2.2, G.BORDA, G.SOMBRA)
MAS, MENOS, VUELVE = ['...oo...'] * 3 + ['oooooooo'] * 2 + ['...oo...'] * 3, ['........'] * 3 + ['oooooooo'] * 2, ['..o.....', '.ooooo..', 'ooooooo.', '.o...oo.', '......o.', '.....oo.', '.ooooo..']
INFO = ['....oo....', '....oo....', '..........', '...ooo....', '....oo....', '....oo....', '....oo....', '...oooo...']


def boton(t, x, y, w, h, sobre=False): t.saliente(x, y, w, h, *(GOLPE if sobre else BASE), contorno=C(9, 5, 4))


def cinta(t, x, y, w, h):
    """tira de papel colada: borda rasgada dos lados, sombra embaixo e um pouco de sujeira"""
    q = t.reg(x, y, w, h); k = t.k; n = G.fbm(h * k, w * k, 14, t.r); q[..., :3] = (PAPEL * (.86 + .24 * n)[..., None]); q[..., 3] = 255
    t.cor(x, y + h - 1, w, 1, PAPEL * .62)
    for j in range(h):
        for i in (x, x + w - 1):
            if t.r.random() < (.45 if h < 20 else .12): t.cor(i, y + j, 1, 1, PAPEL * .55)
    for _ in range(w * h // (90 if h < 20 else 260)): t.cor(x + 1 + int(t.r.random() * (w - 2)), y + 1 + int(t.r.random() * (h - 3)), 1, 1, PAPEL * (.74 + .12 * t.r.random()))


def pano(t, x, y, w, h, corte=0):
    """manta de corte do armeiro: verde muito escuro, quadriculada"""
    t.poco(x, y, w, h, C(24, 29, 25))
    for i in range(8, w - 1, 8): t.cor(x + i, y + 1, 1, h - 2, C(31, 38, 32) if i % 32 else C(40, 49, 40))
    for j in range(8, h - 1, 8): t.cor(x + 1, y + j, w - 2, 1, C(31, 38, 32) if j % 32 else C(40, 49, 40))


def tabla():
    t = G.Tela(256, 'tacz/mesa')
    t.painel([[0, 0, 208, 17]], rebites=False); cinta(t, 9, 3, 96, 11)      # nome do grupo escolhido
    t.painel([[0, 19, 110, 141]]); t.poco(6, 28, 98, 8, G.POCO * .6); t.poco(6, 37, 98, 105, G.POCO * .8); t.poco(6, 143, 98, 8, G.POCO * .6)
    t.painel([[112, 19, 96, 107]]); t.poco(115, 33, 90, 77, G.POCO * .8); cinta(t, 115, 21, 76, 11); cinta(t, 115, 111, 76, 11)      # ingredientes e quantidade
    t.painel([[112, 128, 96, 32]]); t.poco(152, 134, 50, 20, G.POCO * .6)
    for s in (0, 1):
        for x, d in ((0, 1), (20, -1)):
            y = 162 + 20 * s; boton(t, x, y, 18, 20, s); c = C(9, 5, 4) if s else HUESO
            for i in range(6): t.cor(x + (5 + i if d > 0 else 12 - i), y + 10 - i, 1, 2 * i, c) if i else None
            t.cor(x + (12 if d > 0 else 5), y + 5, 1, 10, c)
        for y, d in ((166, 1), (186, -1)):
            Y = y + 6 * s; t.saliente(40, Y, 96, 6, *(GOLPE if s else BASE)); c = C(9, 5, 4) if s else HUESO
            for i in range(3): t.cor(88 - i - 1, Y + (1 + i if d > 0 else 3 - i), 2 * i + 2, 1, c)
        boton(t, 138, 164 + 18 * s, 48, 18, s)
        t.poco(188 + 9 * s, 164, 6, 6); t.cor(189 + 9 * s, 165, 4, 4, AMBAR if s else G.POCO * .7)
        for x, g in ((188, MAS), (200, MENOS), (212, VUELVE)): t.saliente(x, 173 + 10 * s, 10, 10, *(GOLPE if s else BASE)); t.desenho(x + 1, 174 + 10 * s, g, {'o': C(9, 5, 4) if s else HUESO})
        boton(t, 149, 211 + 18 * s, 18, 18, s); t.desenho(153, 216 + 18 * s, INFO, {'o': C(9, 5, 4) if s else HUESO})
        boton(t, 52, 211 + 18 * s, 96, 18, s)
        for x in (0, 26):      # abas de grupo: apagada e escolhida, com e sem o mouse em cima
            y = 204 + 25 * s; e = x == 0; t.saliente(x, y, 24, 25, *((G.POCO * 2.6, AMBAR if s else G.BORDA, G.SOMBRA) if e else (G.POCO * 1.3, AMBAR if s else G.BORDA * .7, G.SOMBRA)), contorno=C(9, 5, 4)); t.poco(x + 3, y + 3, 18, 18, G.POCO * (1.2 if e else .7))
    return t.a


def lado():
    t = G.Tela(256, 'tacz/lado'); t.painel([[0, 0, 134, 187]], rebites=False); pano(t, 3, 3, 128, 113); cinta(t, 70, 3, 61, 12); cinta(t, 3, 118, 128, 65); t.cor(3, 182, 128, 1, PAPEL * .55)
    return t.a


def grande(w, h, k):
    """folha com vários pixels por pixel de interface, como o mod pede"""
    t = G.Tela(max(w, h), 'tacz/accesorios', 1); return t, lambda o: np.kron(o[:h, :w], np.ones((k, k, 1)))


def paginas():
    t, f = grande(18, 16, 10)
    for y, d in ((0, 1), (8, -1)): t.saliente(0, y, 18, 8, *BASE, contorno=C(9, 5, 4)); [t.cor(8 - i, y + (2 + i if d > 0 else 5 - i), 2 * i + 2, 1, HUESO) for i in range(4)]
    return f(t.a)


def quita():
    """tirar acessório: X vermelho gasto, normal e com o mouse em cima"""
    t, f = grande(16, 8, 10)
    for x, c in ((0, C(118, 38, 26)), (8, C(176, 58, 34))): t.saliente(x, 0, 8, 8, c, c * 1.45, c * .5, contorno=C(9, 5, 4)); [(t.cor(x + 2 + i, 2 + i, 1, 1, HUESO), t.cor(x + 5 - i, 2 + i, 1, 1, HUESO)) for i in range(4)]
    return f(t.a)


def casilla(): t = G.Tela(18, 'tacz/casilla'); t.poco(0, 0, 18, 18); return t.a


def gera():
    for n, a in (('gun_smith_table', tabla()), ('gun_smith_table_side', lado()), ('refit_turn_page', paginas()), ('refit_unload', quita()), ('refit_slot', casilla())): salva(a, 'tacz/textures/gui/' + n + '.png')
