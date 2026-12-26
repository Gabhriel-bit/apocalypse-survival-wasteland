"""Texturas da tela de estatísticas do jogador (26.12.6.0). Uso: python scripts/gen_estatisticas_art.py  (Pillow e numpy)

Grava em pack/kubejs/assets/kubejs/textures/gui/, em 2 pixels de textura por pixel de GUI:
  estatisticas_fundo.png    painel de 290x212 px de GUI: chapa escura com ferrugem, rebites e o poço da lista
  estatisticas_icones.png   128x64 px de GUI: botão do inventário (0,0 e 0,18: 20x18), ícone "!" (20,0 e 20,10: 10x10),
                            voltar (30,0 e 30,11: 11x11) e botões de categoria (48,0 / 48,14 / 48,28: 72x14:
                            normal, mouse em cima, escolhida)
Mesma paleta do resource pack "Apocalypse Survival - Interface" (item 243), mas o desenho é todo daqui: a tela fica
igual com ou sem aquele pack. As medidas são as de global.ESTATISTICAS.GUI (startup_scripts/estatisticas.js).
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


SOOT, DARK, STEEL = C(12, 7, 5), C(38, 28, 24), C(66, 53, 47)
RUST0, RUST1, RUST2 = C(74, 30, 15), C(134, 60, 24), C(192, 96, 36)
FIRE, EMBER, BONE = C(240, 130, 34), C(255, 196, 84), C(232, 218, 190)
POCO, BORDA = C(27, 18, 15), C(146, 88, 48)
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


def suave(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a * (1 - t[..., None]) + b * t[..., None]


def metal(w, h, ferrugem):
    """Chapa escura com manchas de ferrugem, w x h em pixels de GUI."""
    w, h = w * K, h * K
    fino, medio, grande = ruido(h, w, 2), ruido(h, w, 8), ruido(h, w, 34)
    grao = R.random((h, w))
    base = mix(np.broadcast_to(DARK, (h, w, 3)), STEEL, medio * .35 + grao * .18)
    manchas = suave(.74 - ferrugem * .3, .86 - ferrugem * .3, grande * .6 + medio * .3 + fino * .1)
    cor = mix(np.broadcast_to(RUST0, (h, w, 3)), RUST1, fino * .6 + grao * .4)
    cor = mix(cor, RUST2, suave(.8, .98, grao))
    return mix(base, cor, manchas * .85)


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


def rebite(a, x, y):
    x, y = x * K, y * K
    a[y + K:y + 3 * K, x:x + 2 * K] = SOOT
    a[y:y + 2 * K, x:x + 2 * K] = C(104, 84, 70)
    a[y:y + K, x:x + K] = C(176, 138, 104)


def opaco(a):
    return np.dstack([a, np.full(a.shape[:2], 255.)])


def fundo():
    a = metal(W, H, .62)
    caixa(a, 1, 1, W - 2, H - 2, C(40, 22, 14), 'br')
    caixa(a, 1, 1, W - 2, H - 2, C(178, 104, 52), 'tl')
    caixa(a, 0, 0, W, H, SOOT)
    x, y, w, h = LISTA
    p = np.broadcast_to(POCO, (h * K, w * K, 3)) * (.86 + .26 * ruido(h * K, w * K, 3))[..., None]
    a[y * K:(y + h) * K, x * K:(x + w) * K] = p
    caixa(a, x - 1, y - 1, w + 2, h + 2, SOOT, 'tl')
    caixa(a, x - 1, y - 1, w + 2, h + 2, BORDA, 'br')
    for px, py in ((4, 4), (W - 6, 4), (4, H - 7), (W - 6, H - 7)):
        rebite(a, px, py)
    a = opaco(a)
    for cy in (slice(0, K), slice(-K, None)):       # cantos chanfrados
        for cx in (slice(0, K), slice(-K, None)):
            a[cy, cx, 3] = 0
    return a


def placa(w, h, estado):
    """estado: 0 normal, 1 mouse em cima, 2 escolhida."""
    a = metal(w, h, [.45, .6, .3][estado]) * (1.22 - .42 * np.linspace(0, 1, h * K))[:, None, None]
    if estado == 1:
        a = a * 1.2 + np.linspace(0, 1, h * K)[:, None, None] ** 3 * C(90, 36, 4)
    if estado == 2:
        a = a * .62
    caixa(a, 1, 1, w - 2, h - 2, [C(52, 24, 13), FIRE, RUST0][estado], 'br')
    caixa(a, 1, 1, w - 2, h - 2, [C(150, 84, 44), EMBER, SOOT][estado], 'tl')
    caixa(a, 0, 0, w, h, [SOOT, C(90, 34, 6), FIRE][estado])
    return a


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


def info(hover):
    """Disco com '!' (10x10 px de GUI, desenhado com 4x mais pixels e reduzido)."""
    n = 10 * K * 4
    y, x = (np.mgrid[:n, :n] + .5) / n * 10 - 5
    r = np.hypot(x, y)
    cor = np.zeros((n, n, 3)) + (EMBER if hover else RUST1)
    cor[r > 3.9] = SOOT if not hover else RUST0
    luz = suave(-4, 4, -(x + y))[..., None]
    cor = np.where((r <= 3.9)[..., None], cor * (.8 + .4 * luz), cor)
    excl = (np.abs(x) < .75) & (((y > -3) & (y < .7)) | ((y > 1.5) & (y < 2.9)))
    cor[excl] = SOOT if hover else BONE
    al = (r <= 4.8) * 255.
    im = np.dstack([cor, al]).reshape(10 * K, 4, 10 * K, 4, 4)
    peso = im[..., 3:4]
    rgb = (im[..., :3] * peso).sum((1, 3)) / np.maximum(peso.sum((1, 3)), 1)
    return np.dstack([rgb, peso.mean((1, 3))])


def icones():
    f = np.zeros((FOLHA[1] * K, FOLHA[0] * K, 4))

    def poe(a, x, y):
        a = a if a.shape[2] == 4 else opaco(a)
        f[y * K:y * K + a.shape[0], x * K:x * K + a.shape[1]] = a
    for e in (0, 1):
        b = placa(20, 18, e)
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
