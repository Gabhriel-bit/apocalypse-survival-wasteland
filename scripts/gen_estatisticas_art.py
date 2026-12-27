"""Texturas da tela de estatísticas do jogador (26.12.6.0). Uso: python scripts/gen_estatisticas_art.py  (Pillow e numpy)

Grava em pack/kubejs/assets/kubejs/textures/gui/, em 2 pixels de textura por pixel de GUI:
  estatisticas_fundo.png    painel de 290x212 px de GUI: lona de mochila com costura e o forro escuro da lista
  estatisticas_icones.png   128x64 px de GUI: botão do inventário (0,0 e 0,18: 20x18), ícone "!" (20,0 e 20,10: 10x10),
                            voltar (30,0 e 30,11: 11x11) e botões de categoria (48,0 / 48,14 / 48,28: 72x14:
                            normal, mouse em cima, escolhida)
Mesma lona do inventário em forma de mochila, mas o desenho é todo daqui: nenhuma imagem é aberta, e a tela fica igual
com ou sem o resource pack de interface. Um pixel de desenho = um pixel de GUI. As medidas são as de global.ESTATISTICAS.GUI (startup_scripts/estatisticas.js).
"""
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DEST = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs', 'textures', 'gui')
K = 2
W, H = 290, 212
LISTA = (86, 21, 194, 182)
FOLHA = (128, 64)


def C(*a):
    return np.array(a, float)


SOOT, LONA, CINTA, FORRO = C(18, 18, 14), C(94, 92, 63), C(74, 72, 50), C(62, 60, 45)
COSTURA, LATAO = C(208, 200, 166), C(196, 150, 72)
FIRE, EMBER, BONE = C(232, 148, 48), C(255, 196, 84), C(232, 218, 190)
POCO, BORDA = C(29, 28, 21), C(122, 118, 82)
R = np.random.default_rng(26126)


def ruido(h, w, cel):
    gy, gx = max(2, h // cel + 2), max(2, w // cel + 2)
    g = R.random((gy, gx))
    y, x = np.arange(h) / cel, np.arange(w) / cel
    y0, x0 = y.astype(int) % (gy - 1), x.astype(int) % (gx - 1)
    fy, fx = (y % 1)[:, None], (x % 1)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b, c, d = g[y0][:, x0], g[y0][:, x0 + 1], g[y0 + 1][:, x0], g[y0 + 1][:, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def amplia(a):
    """Um pixel de desenho = um pixel de GUI."""
    return np.repeat(np.repeat(a, K, 0), K, 1)


def tecido(w, h, cor, mancha=.13):
    """Lona gasta em cinco tons, com o fio da trama. w x h em pixels de GUI."""
    n = ruido(h, w, 26) * .55 + ruido(h, w, 11) * .3 + ruido(h, w, 4) * .15
    d = np.digitize(n, np.quantile(n, (.12, .3, .72, .92))) - 2
    fio = np.where((np.arange(h)[:, None] * 3 + np.arange(w)) % 7 == 0, -.035, 0) * (ruido(h, w, 9) > .45)
    return amplia(cor * (1 + d * mancha / 2 + fio)[..., None])


def fundo_poco(w, h):
    """Forro escuro da lista: o texto claro fica por cima, por isso quase liso."""
    return tecido(w, h, POCO, .1)


def caixa(a, x, y, w, h, cor, lados='tblr'):
    x, y, w, h = x * K, y * K, w * K, h * K
    if 't' in lados:
        a[y:y + K, x:x + w] = cor
    if 'b' in lados:
        a[y + h - K:y + h, x:x + w] = cor
    if 'l' in lados:
        a[y:y + h, x:x + K] = cor
    if 'r' in lados:
        a[y:y + h, x + w - K:x + w] = cor


def costura(a, x, y, w, h):
    """Linha cosida em volta: três pontos sim, dois não."""
    for cx in range(x, x + w):
        for cy in (y, y + h - 1):
            a[cy * K:(cy + 1) * K, cx * K:(cx + 1) * K] = COSTURA * .9 if (cx - x) % 5 < 3 else LONA * .62
    for cy in range(y + 1, y + h - 1):
        for cx in (x, x + w - 1):
            a[cy * K:(cy + 1) * K, cx * K:(cx + 1) * K] = COSTURA * .9 if (cy - y) % 5 < 3 else LONA * .62


def moldura(w, h):
    """Pano de mochila com contorno, luz em cima e costura."""
    a = tecido(w, h, LONA)
    caixa(a, 1, 1, w - 2, h - 2, LONA * .58, 'br')
    caixa(a, 1, 1, w - 2, h - 2, LONA * 1.3, 'tl')
    caixa(a, 0, 0, w, h, SOOT)
    costura(a, 3, 3, w - 6, h - 6)
    return a


def etiqueta(a, x, y, w, h):
    """Pano escuro costurado debaixo de um texto que fica fora da lista."""
    a[y * K:(y + h) * K, x * K:(x + w) * K] = tecido(w, h, FORRO * .72, .08)
    caixa(a, x, y, w, h, LONA * .58)


def opaco(a):
    return np.dstack([a, np.full(a.shape[:2], 255.)])


def fundo():
    a = moldura(W, H)
    etiqueta(a, 5, 5, W - 10, 13)       # título
    etiqueta(a, 6, H - 53, 76, 39)      # ajuda embaixo das categorias
    x, y, w, h = LISTA
    a[y * K:(y + h) * K, x * K:(x + w) * K] = fundo_poco(w, h)
    caixa(a, x - 1, y - 1, w + 2, h + 2, SOOT, 'tl')
    caixa(a, x - 1, y - 1, w + 2, h + 2, BORDA, 'br')
    a = opaco(a)
    for cy in (slice(0, K), slice(-K, None)):       # cantos chanfrados
        for cx in (slice(0, K), slice(-K, None)):
            a[cy, cx, 3] = 0
    return a


def placa(w, h, estado):
    """estado: 0 normal, 1 mouse em cima, 2 escolhida."""
    b = [CINTA * 1.12, LONA * .92, CINTA * .66][estado]
    a = tecido(w, h, b, .1)
    for cy in range(2, h - 2, 3):       # nervura da cinta
        a[cy * K:(cy + 1) * K, K:-K] *= .93
    caixa(a, 1, 1, w - 2, h - 2, b * .6, 'br')
    caixa(a, 1, 1, w - 2, h - 2, b * 1.34, 'tl')
    caixa(a, 0, 0, w, h, [SOOT, FIRE, FIRE][estado])
    if h >= 16 and w >= 34 and estado < 2:       # nos mais baixos passaria por cima do texto
        for cy in (2, h - 3):
            for cx in range(4, w - 5, 4):
                a[cy * K:(cy + 1) * K, cx * K:(cx + 2) * K] = COSTURA * [.8, 1][estado]
    return a


def emblema(a, estado):
    """Botão do inventário: chapa escura com moldura de latão, para não se confundir com o pano das três mochilas."""
    h, w = a.shape[0] // K, a.shape[1] // K
    m = EMBER if estado else LATAO
    a[..., :3] = [POCO, FORRO][estado]
    caixa(a, 1, 1, w - 2, h - 2, m * .66, 'br')
    caixa(a, 1, 1, w - 2, h - 2, m, 'tl')
    caixa(a, 0, 0, w, h, SOOT)
    caixa(a, 2, 2, w - 4, h - 4, SOOT, 'tl')


def desenho(a, x, y, linhas, cor, sombra=True):
    """Pixels '#' (1 px de GUI cada) por cima de uma placa."""
    pts = [(x + j, y + i) for i, l in enumerate(linhas) for j, c in enumerate(l) if c == '#']
    if sombra:
        for px, py in pts:
            a[(py + 1) * K:(py + 2) * K, (px + 1) * K:(px + 2) * K] = SOOT
    for px, py in pts:
        a[py * K:(py + 1) * K, px * K:(px + 1) * K] = cor


# prancheta com linhas e barras: "lista de números"
BARRAS = ['..........##',
          '..........##',
          '.....##...##',
          '.....##...##',
          '##...##...##',
          '##...##...##',
          '##...##...##',
          '##...##...##',
          '............',
          '############']
SETA = ['..#..', '.#...', '#####', '.#...', '..#..']


DISCO = ['..kkkkkk..',
         '.kllllllk.',
         'klllwwlllk',
         'klllwwlllk',
         'klllwwlllk',
         'klllwwlllk',
         'kllllllllk',
         'kdddwwdddk',
         '.kddddddk.',
         '..kkkkkk..']


def info(hover):
    """Botão de latão com '!' (10x10 px de GUI)."""
    m = EMBER if hover else LATAO * .8
    cores = {'k': SOOT, 'l': m, 'd': m * .72, 'w': SOOT if hover else BONE}
    a = np.zeros((10, 10, 4))
    for y, l in enumerate(DISCO):
        for x, c in enumerate(l):
            if c != '.':
                a[y, x] = (*cores[c], 255)
    return amplia(a)


def icones():
    f = np.zeros((FOLHA[1] * K, FOLHA[0] * K, 4))

    def poe(a, x, y):
        a = a if a.shape[2] == 4 else opaco(a)
        f[y * K:y * K + a.shape[0], x * K:x * K + a.shape[1]] = a
    for e in (0, 1):
        b = placa(20, 18, e)
        emblema(b, e)
        desenho(b, 4, 4, BARRAS, EMBER if e else BONE)
        poe(b, 0, 18 * e)
        poe(info(bool(e)), 20, 10 * e)
        v = placa(11, 11, e)
        desenho(v, 3, 3, SETA, EMBER if e else BONE)
        poe(v, 30, 11 * e)
    for e in (0, 1, 2):
        poe(placa(72, 14, e), 48, 14 * e)
    return f


def grava(a, nome):
    os.makedirs(DEST, exist_ok=True)
    p = os.path.join(DEST, nome)
    Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'), 'RGBA').save(p, optimize=True)
    print(nome, a.shape[1], 'x', a.shape[0], os.path.getsize(p), 'bytes')


if __name__ == '__main__':
    grava(fundo(), 'estatisticas_fundo.png')
    grava(icones(), 'estatisticas_icones.png')
