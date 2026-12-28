"""O desenho do Toby no folheto do vale: seis filas de pontinhos de giz de cera, uma por fila de gente na parada de Larkin.
São 47 e um lugar vazio, o quinto da terceira fila (a primeira é a do sul e se conta desde o leste), apagado com o dedo.
LUGARES são os centros em pixels de uma folha de 200 x 124: as marcas dos atos 7 e 8 caem sobre eles, então não mudam.
    python scripts/gen_mapa_fila.py [saída.png]"""
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

LUGARES = [
    (16.0, 12.1), (43.1, 12.7), (65.9, 11.0), (85.9, 11.8), (111.9, 13.2), (137.6, 12.0), (160.2, 11.6), (183.5, 12.5),
    (14.4, 31.1), (40.1, 31.8), (63.8, 29.7), (86.7, 31.8), (113.0, 31.3), (136.2, 31.0), (161.4, 31.0), (183.9, 29.8),
    (14.6, 52.0), (40.8, 51.9), (61.9, 51.1), (86.7, 51.0), (112.2, 52.8), (136.9, 52.9), (159.2, 52.0), (185.2, 51.1),
    (17.6, 70.8), (41.1, 71.6), (65.5, 70.0), (89.4, 71.8), (111.6, 71.3), (137.6, 71.6), (159.6, 72.0), (184.0, 71.5),
    (15.9, 91.0), (39.3, 91.1), (64.6, 91.3), (89.3, 92.5), (110.4, 92.8), (135.1, 91.0), (159.5, 90.1), (184.6, 90.5),
    (17.2, 110.6), (39.9, 112.3), (63.5, 111.6), (87.3, 111.0), (111.8, 111.0), (133.7, 111.3), (160.4, 111.3), (183.3, 111.7),
]
VAZIO = (3, 3)                       # fila de cima para baixo, coluna da esquerda para a direita
VERMELHO, AZUL = (196, 62, 34), (46, 78, 150)
W, H, F, S = 200, 124, 2, 6          # folha, pixels da textura por unidade, e quantas vezes maior se desenha antes de reduzir


def cor(f, k):
    """dois gizes: o vermelho gasta no meio da terceira linha e ele segue com o azul"""
    return VERMELHO if f * 8 + k < 20 else AZUL


def grao(r, w, h):
    """a cera só pega no alto do papel: ruído fino, o mesmo para a folha inteira"""
    n = lambda e: np.asarray(Image.fromarray((r.random((h // e + 2, w // e + 2)) * 255).astype('uint8')).resize((w, h), Image.BICUBIC), np.float32) / 255
    return .6 * n(5) + .4 * n(11)


def rabisco(d, r, x, y, e):
    """um pontinho: o giz dá voltas apertadas sem levantar e às vezes escapa"""
    R, g, n = r.uniform(3.0, 4.2), r.uniform(0, 6.28), r.randint(14, 20)
    ax, incl = r.uniform(.78, 1.0), r.uniform(0, 3.14)
    pts = []
    for i in range(n):
        t = i / (n - 1); a = g + t * r.uniform(11, 13); q = R * (.25 + .75 * t) * r.uniform(.8, 1.12)
        u, v = q * math.cos(a), q * math.sin(a) * ax
        pts.append((x + u * math.cos(incl) - v * math.sin(incl), y + u * math.sin(incl) + v * math.cos(incl)))
    if r.random() < .3:              # escapou
        u, v = pts[-1]; b = math.atan2(v - y, u - x) + r.uniform(.3, .9); pts.append((u + 2.4 * math.cos(b), v + 2.4 * math.sin(b)))
    for (a, b), (c, f) in zip(pts, pts[1:]):
        w = r.uniform(1.5, 2.3) * e
        d.line([a * e, b * e, c * e, f * e], fill=255, width=round(w)); d.ellipse([c * e - w / 2, f * e - w / 2, c * e + w / 2, f * e + w / 2], fill=255)


def desenha():
    e, r = F * S, random.Random(17); w, h = W * e, H * e
    g = grao(np.random.default_rng(17), w, h); rgb = np.zeros((h, w, 3), np.float32); al = np.zeros((h, w), np.float32)
    for c in (VERMELHO, AZUL):
        m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
        for i, (x, y) in enumerate(LUGARES):
            if (i // 8, i % 8) != VAZIO and cor(i // 8, i % 8) == c: rabisco(d, r, x, y, e)
        a = np.asarray(m.filter(ImageFilter.GaussianBlur(S * .5)), np.float32) / 255 * np.clip((g - .30) * 6, .28, .94)
        rgb[a > al] = c; al = np.maximum(al, a)
    # o lugar vazio: a cera arrastrada com o dedo, com o resto do ponto por baixo
    x, y = LUGARES[VAZIO[0] * 8 + VAZIO[1]]; m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m); rabisco(d, r, x - 1, y, e); resto = np.asarray(m.filter(ImageFilter.GaussianBlur(S * 1.6)), np.float32) / 255 * .34
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    for j in range(7): b = (j - 3) * 1.15; d.line([(x - 4 + abs(b) * .5) * e, (y + b) * e, (x + r.uniform(7, 10) - abs(b) * .6) * e, (y + b - 2.2) * e], fill=255 - 22 * abs(j - 3), width=round(1.3 * e))
    a = np.maximum(resto, np.asarray(m.filter(ImageFilter.GaussianBlur(S * 2.6)), np.float32) / 255 * .26)
    rgb[a > al] = cor(*VAZIO); al = np.maximum(al, a)
    # reduz com a cor já multiplicada; depois a cor da cera vai também para o transparente, para a borda suave não escurecer
    q = lambda v: np.asarray(Image.fromarray(v.astype(np.float32), 'F').resize((W * F, H * F), Image.BOX))
    A = q(al); C = np.dstack([q(rgb[..., i] * al) for i in range(3)]) / np.maximum(A, 1e-4)[..., None]
    perto = np.zeros_like(C)
    for v in range(H * F):
        for u in range(W * F): perto[v, u] = cor(min(5, v // (20 * F)), min(7, max(0, (u // F - 4) // 24)))
    C = np.where(A[..., None] > .02, C, perto)
    return Image.fromarray(np.dstack([C, A * 255]).round().clip(0, 255).astype('uint8'), 'RGBA')


if __name__ == '__main__':
    p = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../pack/kubejs/assets/apocalypse/textures/mapa/filas.png')
    desenha().save(p, optimize=True)
