"""Gera o resource pack "Apocalypse Survival - Menu": menu principal no estilo da capa do modpack.

Uso:  python scripts/gen_menu.py                    (precisa de Pillow e numpy)
      python scripts/gen_menu.py --preview SAIDA.png [--botoes PRINT.png]
            também grava uma prévia da tela de título (1920x1009, GUI 3). Com --botoes, recorta os
            botões de um print real do menu (mesma janela e escala) e cola na prévia.

Tudo sai de art/apocalypse-survival-cover.png (arte do próprio pack):
  gui/title/minecraft.png      logo 1024x256 (layout 256x64 do 1.20.1, aparecem só as 44 linhas de cima):
                               o título "APOCALYPSE / SURVIVAL" recortado da capa, com contorno e sombra
  gui/title/minceraft.png      o mesmo (easter egg do vanilla)
  gui/title/edition.png        512x64 (no lugar do "Java Edition"): "WASTELAND" em ferrugem
  gui/title/background/panorama_0..5.png
                               cubo do panorama. A face da frente mostra a capa sem distorção na câmera do
                               menu (85° de FOV, olhando 10° para baixo); em volta, a cidade continua em anel:
                               céu, ruínas, fumaça e entulho desenhados aqui na paleta da capa, sem espelhar nada
  gui/title/background/panorama_overlay.png
                               escurece o alto (atrás do logo) e o pé da tela
  texts/splashes.txt           frases do tema, em laranja (§6)

O pack fica no topo da ordem (options.txt do defaultoptions), então vence qualquer outro.
"""
import math
import os
import random
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CAPA = os.path.join(ROOT, 'art', 'apocalypse-survival-cover.png')
RP = os.path.join(ROOT, 'pack', 'resourcepacks', 'Apocalypse Survival - Menu')
TITLE = os.path.join(RP, 'assets', 'minecraft', 'textures', 'gui', 'title')
BG = os.path.join(TITLE, 'background')
TEXTS = os.path.join(RP, 'assets', 'minecraft', 'texts')

FACE = 1024
PITCH = 10.0           # PanoramaRenderer do 1.20.1: inclinação fixa de 10° (só o giro muda)
FOV = 85.0             # CubeMap: perspectiva de 1.4835298 rad
TOPO_CAPA = 248        # primeira linha da capa abaixo do título
POSTER_LARG = 2.7      # largura da capa no plano da câmera (tan); a tela 16:9 tem 3.26
SPLASHES = [
    "Don't drink the rainwater!",
    'Wasteland!',
    'The red moon is coming...',
    'Stay out of the city at night!',
    'Ammo is currency!',
    'They can hear your footsteps!',
    'Barricade first, ask questions later!',
    'One shot, a hundred zombies!',
    'The radio still crackles...',
    'Rust everywhere!',
    'Survive one more day!',
    'Nobody is coming to save you!',
    'The horde never sleeps!',
    'Watch out for radiation!',
    'Save your bullets for the big ones!',
    'Keep your flashlight charged!',
    "The sky isn't blue anymore!",
    'Every bullet counts!',
    'The dead city keeps its secrets!',
    'There is no cure for a bite!',
    'Night vision goggles save lives!',
    'Only make noise if you can run!',
    'Last signal: the radio tower!',
    'Canned food never goes bad!',
    'Welcome to the end of the world!',
]


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def amostra(img, x, y):
    """Bilinear com bordas presas. img: HxWxC float; x, y: arrays."""
    h, w = img.shape[:2]
    x = np.clip(x, 0, w - 1.001)
    y = np.clip(y, 0, h - 1.001)
    x0 = np.floor(x).astype(int)
    y0 = np.floor(y).astype(int)
    fx = (x - x0)[..., None]
    fy = (y - y0)[..., None]
    a = img[y0, x0]
    b = img[y0, x0 + 1]
    c = img[y0 + 1, x0]
    d = img[y0 + 1, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


# ---------------------------------------------------------------- logo

def mascara_titulo(capa):
    a = np.asarray(capa).astype(float)
    mx = a.max(-1)
    mn = a.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1)
    alfa = smooth(120, 170, mx) * smooth(0.45, 0.30, sat)
    alfa[TOPO_CAPA - 8:] = 0
    return alfa


def logo(capa):
    alfa = mascara_titulo(capa)
    ys, xs = np.where(alfa[:TOPO_CAPA] > 0.5)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    cor = Image.fromarray(np.asarray(capa)[y0:y1, x0:x1])
    a = Image.fromarray((alfa[y0:y1, x0:x1] * 255).astype('uint8'))
    # silhueta das letras (fecha os buracos do desgaste) para o fundo escuro e o contorno
    dura = a.point(lambda v: 255 if v > 110 else 0)
    silh = dura.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))
    m = 10
    W, H = (x1 - x0) + 2 * m, (y1 - y0) + 2 * m
    def pad(im):
        out = Image.new('L', (W, H), 0)
        out.paste(im, (m, m))
        return out
    silh, a = pad(silh), pad(a)
    contorno = silh.filter(ImageFilter.MaxFilter(7))
    sombra = silh.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(3))
    bloco = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    bloco.paste((0, 0, 0, 255), (7, 8), sombra.point(lambda v: v * 0.75))
    bloco.paste((14, 5, 4, 255), (0, 0), contorno)
    bloco.paste((70, 12, 8, 255), (0, 0), silh)     # buracos do desgaste: vermelho queimado
    letras = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    letras.paste(cor, (m, m))
    letras.putalpha(a)
    bloco.alpha_composite(letras)
    # cabe nas linhas 0..147 do logo (a partir da 148 entra o edition.png)
    esc = 146 / H
    bloco = bloco.resize((round(W * esc), round(H * esc)), Image.LANCZOS)
    out = Image.new('RGBA', (1024, 256), (0, 0, 0, 0))
    out.alpha_composite(bloco, ((1024 - bloco.width) // 2, 1))
    return out


def fonte(tam):
    for f in ('impact.ttf', 'Impact.ttf'):
        for d in (os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts'), '/usr/share/fonts/truetype/msttcorefonts'):
            p = os.path.join(d, f)
            if os.path.exists(p):
                return ImageFont.truetype(p, tam)
    raise SystemExit('fonte Impact não encontrada')


def edition():
    """512x64 (128x16 na GUI, desenhado 37 px abaixo do topo do logo)."""
    W, H = 512, 64
    rnd = random.Random(1893414)
    f = fonte(56)
    texto = 'WASTELAND'
    esp = 10
    larg = [f.getbbox(c)[2] - f.getbbox(c)[0] for c in texto]
    total = sum(larg) + esp * (len(texto) - 1)
    barra = 46
    x = (W - total) // 2
    letras = Image.new('L', (W, H), 0)
    d = ImageDraw.Draw(letras)
    for c, l in zip(texto, larg):
        bb = f.getbbox(c)
        d.text((x - bb[0], 4 - bb[1] + 2), c, font=f, fill=255)
        x += l + esp
    # tracinhos dos lados, como em "— WASTELAND —"
    xe, xd = (W - total) // 2 - 14, (W + total) // 2 + 14
    d.rectangle([xe - barra, 30, xe, 36], fill=255)
    d.rectangle([xd, 30, xd + barra, 36], fill=255)
    letras = letras.crop((0, 0, W, H))
    # desgaste: buracos aleatórios
    furos = Image.new('L', (W, H), 255)
    df = ImageDraw.Draw(furos)
    for _ in range(420):
        px, py = rnd.randrange(W), rnd.randrange(H)
        r = rnd.choice([1, 1, 1, 2, 2, 3])
        df.ellipse([px - r, py - r, px + r, py + r], fill=0)
    for _ in range(14):
        px, py = rnd.randrange(W), rnd.randrange(H)
        df.line([px, py, px + rnd.randint(-30, 30), py + rnd.randint(-8, 8)], fill=0, width=1)
    gasto = Image.fromarray(np.minimum(np.asarray(letras), np.asarray(furos)))
    grad = np.zeros((H, W, 3), np.uint8)
    for yy in range(H):
        t = yy / (H - 1)
        grad[yy] = (int(236 - 90 * t), int(122 - 80 * t), int(38 - 26 * t))
    grad = Image.fromarray(grad)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sombra = letras.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(2))
    out.paste((0, 0, 0, 255), (4, 4), sombra.point(lambda v: v * 0.8))
    out.paste((14, 5, 4, 255), (0, 0), letras.filter(ImageFilter.MaxFilter(5)))
    out.paste((60, 16, 8, 255), (0, 0), letras)
    cor = grad.convert('RGBA')
    cor.putalpha(gasto)
    out.alpha_composite(cor)
    return out


# ---------------------------------------------------------------- panorama

def base_camera(pitch):
    p = math.radians(pitch)
    f = np.array([0.0, -math.sin(p), math.cos(p)])
    u = np.array([0.0, math.cos(p), math.sin(p)])
    r = np.array([1.0, 0.0, 0.0])
    return f, r, u


def direcoes_face(k, n):
    """Direções (X direita, Y cima, Z frente) da face k do CubeMap do 1.20.1, pixel a pixel."""
    s = (np.arange(n) + 0.5) / n
    u, v = np.meshgrid(s, s)
    a, b = 2 * u - 1, 1 - 2 * v
    one = np.ones_like(u)
    d = {
        0: (a, b, one),
        1: (one, b, -a),
        2: (-a, b, -one),
        3: (-one, b, a),
        4: (a, one, 2 * v - 1),
        5: (a, -one, 1 - 2 * v),
    }[k]
    d = np.stack(d, -1)
    return d / np.linalg.norm(d, axis=-1, keepdims=True)


CEU = [(0, (34, 10, 12)), (150, (58, 14, 15)), (250, (104, 24, 20)), (350, (172, 46, 26)), (440, (222, 88, 32)),
       (520, (238, 128, 44)), (600, (170, 82, 52)), (700, (92, 48, 42)), (1500, (40, 24, 22))]
BLOCO = 3               # o anel é pintado em blocos de 3 px, o tamanho dos cubos mais finos da capa


def ruido(h, w, cel, r):
    """Ruído suave, contínuo na horizontal (o anel fecha sem emenda)."""
    gy, gx = max(2, round(h / cel)), max(2, round(w / cel))
    g = r.random((gy + 1, gx))
    y, x = np.arange(h) / h * gy, np.arange(w) / w * gx
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = (y - y0)[:, None], (x - x0)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b = g[y0][:, x0], g[y0][:, (x0 + 1) % gx]
    c, d = g[y0 + 1][:, x0], g[y0 + 1][:, (x0 + 1) % gx]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


class Ambiente:
    """A capa na frente e, em volta, a continuação da cidade num cilindro que casa com as bordas dela."""

    def __init__(self, capa):
        self.c = np.asarray(capa).astype(float) / 255.0
        self.th = math.tan(math.radians(FOV / 2))
        self.px = 1024 / POSTER_LARG                                   # pixels da capa por unidade do plano da câmera
        self.horiz = TOPO_CAPA + (self.th - math.tan(math.radians(PITCH))) * self.px
        self.raio = math.hypot(POSTER_LARG / 2, 1.14) * self.px        # distância da borda da capa: mesma escala ali
        self.larg = int(2 * math.pi * self.raio / BLOCO / 8) * 8
        self.anel = self.pinta()

    def pinta(self):
        r = np.random.default_rng(243)
        W, H = self.larg, 1500 // BLOCO
        lin = np.arange(H) * BLOCO
        ceu = np.stack([np.interp(lin, [a for a, _ in CEU], [c[i] for _, c in CEU]) for i in range(3)], -1)
        # nuvens em faixas: manchas de fuligem com a barriga em brasa
        n = ruido(H, W, 60, r) * .5 + ruido(H * 3, W, 22, r)[::3] * .3 + ruido(H * 3, W, 8, r)[::3] * .2
        desloca = np.clip((np.arange(H)[:, None] + (n - .5) * 95).astype(int), 0, H - 1)
        im = ceu[desloca[:, :]] * (0.62 + 0.75 * n)[..., None]
        im *= np.where((smooth(.50, .62, n) > .5) & (lin[:, None] < 520), .72, 1.0)[..., None]
        y = lin[:, None]

        def predios(qtd, larg, topo, base, cor, janela, furo):
            for _ in range(qtd):
                w = int(r.integers(*larg))
                x0 = int(r.integers(0, W))
                t = int(r.integers(*topo)) // BLOCO
                b = base // BLOCO
                xs = np.arange(x0, x0 + w) % W
                alt = t + np.repeat(r.integers(0, 14, w // 3 + 1), 3)[:w] * (r.random(w) < .8)
                alt = np.where(np.arange(w) > w * r.uniform(.5, .9), alt + int(r.integers(4, 26)), alt)
                yy = np.arange(t, b)[:, None]
                m = yy >= alt[None]
                jx, jy = np.arange(w) % 5, (yy - t) % 6
                jan = (jx[None] >= 2) & (jx[None] < 4) & (jy >= 2) & (jy < 5)
                g = np.repeat(np.repeat(r.random(((b - t) // 6 + 1, w // 5 + 1)), 6, 0), 5, 1)[:b - t, :w]
                buraco = jan & (g < furo) | (g > .985) & (yy < t + (b - t) // 2)
                tom = (.80 + .35 * r.random((b - t, w)))[..., None] * np.linspace(.85, 1.2, w)[None, :, None]
                sub = im[t:b][:, xs]
                p = np.array(cor, float) * tom
                p = np.where((jan & ~buraco)[..., None], p * janela, p)
                p = np.where((jan & (g > .955))[..., None], np.array([250, 140, 40.]), p)
                nevoa = smooth(base - 230, base + 10, yy * BLOCO)[..., None] * .75
                p = p * (1 - nevoa) + np.array([150, 74, 52.]) * nevoa
                bloco = im[t:b]
                bloco[:, xs] = np.where((m & ~buraco)[..., None], p, sub)

        def fumaca(x0, base, alt, larg):
            g = ruido(H, W, 9, r)
            t = np.clip((base - y) / alt, 0, 1)
            xs = (np.arange(W)[None] - x0 - 26 * t ** 1.4 - 4 * np.sin(t * 9) + W // 2) % W - W // 2
            a = np.clip(1 - np.abs(xs) / (larg * (.25 + 1.3 * t)), 0, 1) * (t > 0) * (1 - t) ** .5
            a = np.clip(a * 2.2 * (.35 + g), 0, .82)[..., None]
            im[:] = im * (1 - a) + np.array([34, 17, 17.]) * a

        predios(60, (8, 26), (455, 590), 690, (128, 58, 42), .82, .15)
        for i in range(7):
            fumaca(int((i + r.random()) * W / 7), 600, int(r.integers(320, 480)), int(r.integers(9, 17)))
        predios(34, (18, 46), (330, 540), 720, (74, 42, 40), .55, .40)
        predios(8, (34, 62), (215, 330), 745, (54, 32, 33), .50, .45)
        # névoa rente ao chão e, dela para baixo, entulho cada vez mais escuro
        nv = (smooth(560, 690, lin) * smooth(860, 720, lin))[:, None] * (.35 + .5 * ruido(H, W, 30, r))
        im = im * (1 - nv[..., None]) + np.array([146, 74, 56.]) * nv[..., None]
        for topo, cor, cel in ((742, (66, 38, 33), 26), (806, (44, 27, 24), 34), (890, (30, 19, 17), 44)):
            borda = topo + 60 * (ruido(2, W, cel, r)[0] - .5) + 22 * np.repeat(r.random(W // 4), 4)
            g = np.repeat(np.repeat(r.random((H // 2, W // 4)), 2, 0), 4, 1)
            chao = np.array(cor, float) * (.65 + .6 * g + .5 * (g > .93))[..., None]
            chao *= (1 - .75 * smooth(topo, 1500, lin))[:, None, None]
            im = np.where((y > borda[None])[..., None], chao, im)
            self.mortos(im, r, topo, W)
        im = np.clip(im, 0, 255) / 255.0
        im = np.kron(im, np.ones((BLOCO, BLOCO, 1)))
        return im

    @staticmethod
    def mortos(im, r, topo, W):
        """Horda ao longe: silhuetas de blocos com olhos de brasa."""
        esc = {742: 1, 806: 2, 890: 3}[topo]
        for _ in range({742: 60, 806: 26, 890: 9}[topo]):
            x, y = int(r.integers(0, W)), (topo + int(r.integers(-6, 40))) // BLOCO
            cor = np.array([46, 27, 25.]) * (1.25 - .25 * esc)
            braco = int(r.integers(2, 5))
            for dx, dy, w, h in ((-2, -9, 4, 4), (-2, -5, 4, 6), (-4, -5, 2, braco), (2, -5, 2, 6), (-2, 1, 2, 5), (1, 1, 2, 4)):
                ys = slice(max(0, y + dy * esc), y + (dy + h) * esc)
                xs = np.arange(x + dx * esc, x + (dx + w) * esc) % W
                bl = im[ys]
                bl[:, xs] = cor * (.8 + .4 * r.random((bl.shape[0], len(xs), 1)))
            for dx in (-1, 1):
                im[y - 7 * esc:y - 7 * esc + max(1, esc - 1), (x + dx * esc - (dx > 0)) % W] = (255, 60, 24)

    def anel_cor(self, th, fi):
        x = np.mod(th / 360.0, 1.0) * (self.anel.shape[1] - 1.01)
        y = self.horiz - np.tan(np.radians(np.clip(fi, -80, 80))) * self.raio
        return amostra(self.anel, x, y)

    def poster(self, d):
        f, r, u = base_camera(PITCH)
        t = d @ f
        ok = t > 0.08
        ts = np.where(ok, t, 1.0)
        cx = 512 + (d @ r) / ts * self.px
        cy = TOPO_CAPA + (self.th - (d @ u) / ts) * self.px
        # as bordas da capa se desfazem na paisagem, com um contorno irregular (sem reflexo)
        ond = 34 * np.sin(cy / 37) + 22 * np.sin(cy / 13 + 1.7)
        a = smooth(4, 118 , cx + ond * smooth(0, 60, cx)) * smooth(1020, 906, cx + ond * smooth(1024, 964, cx))
        a = a * smooth(1022, 930, cy) * smooth(TOPO_CAPA - 60, TOPO_CAPA + 10, cy) * ok
        return amostra(self.c, cx, np.maximum(cy, TOPO_CAPA)), a

    def cor(self, d):
        th = np.degrees(np.arctan2(d[..., 0], d[..., 2]))
        fi = np.degrees(np.arctan2(d[..., 1], np.hypot(d[..., 0], d[..., 2])))
        fundo = self.anel_cor(th, fi)
        p, a = self.poster(d)
        return p * a[..., None] + fundo * (1 - a[..., None])


def faces(amb):
    out = []
    for k in range(6):
        d = direcoes_face(k, FACE)
        rgb = amb.cor(d)
        out.append(Image.fromarray((np.clip(rgb, 0, 1) * 255 + 0.5).astype('uint8')))
    return out


def overlay():
    a = np.zeros((128, 16, 4), np.uint8)
    for y in range(128):
        t = y / 127
        alfa = 0.62 * smooth(0.36, 0.0, t) + 0.55 * smooth(0.70, 1.0, t)
        a[y] = (10, 3, 2, int(alfa * 255))
    return Image.fromarray(a, 'RGBA')


# ---------------------------------------------------------------- prévia

def amostra_cubo(fs, d):
    ax = np.abs(d)
    out = np.zeros(d.shape[:-1] + (3,))
    X, Y, Z = d[..., 0], d[..., 1], d[..., 2]
    casos = [
        (0, (ax[..., 2] >= ax[..., 0]) & (ax[..., 2] >= ax[..., 1]) & (Z > 0), X / Z, -Y / Z),
        (2, (ax[..., 2] >= ax[..., 0]) & (ax[..., 2] >= ax[..., 1]) & (Z <= 0), X / Z, Y / Z),
        (1, (ax[..., 0] > ax[..., 2]) & (ax[..., 0] >= ax[..., 1]) & (X > 0), -Z / X, -Y / X),
        (3, (ax[..., 0] > ax[..., 2]) & (ax[..., 0] >= ax[..., 1]) & (X <= 0), -Z / X, Y / X),
        (4, (ax[..., 1] > ax[..., 0]) & (ax[..., 1] > ax[..., 2]) & (Y > 0), X / Y, Z / Y),
        (5, (ax[..., 1] > ax[..., 0]) & (ax[..., 1] > ax[..., 2]) & (Y <= 0), -X / Y, Z / Y),
    ]
    for k, m, a, b in casos:
        if not m.any():
            continue
        img = np.asarray(fs[k]).astype(float) / 255.0
        uu = (a[m] + 1) / 2 * FACE - 0.5
        vv = (b[m] + 1) / 2 * FACE - 0.5
        out[m] = amostra(img, uu, vv)
    return out


def previa(fs, logo_img, ed, ov, destino, botoes=None, yaw=0.0, W=1920, H=1009, gui=3):
    f, r, u = base_camera(PITCH)
    cy, sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    rot = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    f, r, u = rot @ f, rot @ r, rot @ u
    th = math.tan(math.radians(FOV / 2))
    xs = ((np.arange(W) + 0.5) / W * 2 - 1) * th * W / H
    ys = (1 - (np.arange(H) + 0.5) / H * 2) * th
    gx, gy = np.meshgrid(xs, ys)
    d = f + gx[..., None] * r + gy[..., None] * u
    d /= np.linalg.norm(d, axis=-1, keepdims=True)
    tela = Image.fromarray((np.clip(amostra_cubo(fs, d), 0, 1) * 255).astype('uint8')).convert('RGBA')
    tela.alpha_composite(ov.resize((W, H), Image.BILINEAR))
    gw = W // gui
    # logo: 256x44 em (w/2 - 128, 30); edition 128x16 em (w/2 - 64, 67)
    lg = logo_img.crop((0, 0, 1024, 176)).resize((256 * gui, 44 * gui), Image.LANCZOS)
    tela.alpha_composite(lg, ((gw // 2 - 128) * gui, 30 * gui))
    e = ed.resize((128 * gui, 16 * gui), Image.LANCZOS)
    tela.alpha_composite(e, ((gw // 2 - 64) * gui, 67 * gui))
    # splash: em (w/2 + 90, 70), girado -20°, cor laranja (§6)
    texto = SPLASHES[0]
    fs_ = ImageFont.truetype(os.path.join(os.environ.get('WINDIR', 'C:/Windows'), 'Fonts', 'arialbd.ttf'), 9 * gui)
    bb = fs_.getbbox(texto)
    sp = Image.new('RGBA', (bb[2] + 20, bb[3] + 20), (0, 0, 0, 0))
    ds = ImageDraw.Draw(sp)
    ds.text((10 + gui, 10 + gui), texto, font=fs_, fill=(63, 42, 0, 255))
    ds.text((10, 10), texto, font=fs_, fill=(255, 170, 0, 255))
    sp = sp.rotate(20, expand=True, resample=Image.BICUBIC)
    tela.alpha_composite(sp, ((gw // 2 + 90) * gui - sp.width // 2, 70 * gui - sp.height // 2))
    if botoes:
        b = Image.open(botoes).convert('RGBA')
        topo = b.height - H          # barra de título do Windows no print
        for (x0, y0, x1, y1) in [(586, 395, 1334, 709)]:   # área dos botões na tela (sem a barra)
            reg = b.crop((x0, y0 + topo, x1, y1 + topo))
            # só os botões (opacos); o fundo verde do print fica de fora
            arr = np.asarray(reg).astype(int)
            fundo = (arr[..., 1] > arr[..., 0] + 18) & (arr[..., 1] > arr[..., 2] + 8)
            alfa = np.where(fundo, 0, 255).astype('uint8')
            reg.putalpha(Image.fromarray(alfa).filter(ImageFilter.MinFilter(3)))
            tela.alpha_composite(reg, (x0, y0))
    tela.convert('RGB').save(destino)
    print('prévia:', destino)


def main():
    capa = Image.open(CAPA).convert('RGB')
    os.makedirs(BG, exist_ok=True)
    os.makedirs(TEXTS, exist_ok=True)
    lg = logo(capa)
    lg.save(os.path.join(TITLE, 'minecraft.png'), optimize=True)
    lg.save(os.path.join(TITLE, 'minceraft.png'), optimize=True)
    ed = edition()
    ed.save(os.path.join(TITLE, 'edition.png'), optimize=True)
    fs = faces(Ambiente(capa))
    for k, im in enumerate(fs):
        im.save(os.path.join(BG, f'panorama_{k}.png'), optimize=True)
    ov = overlay()
    ov.save(os.path.join(BG, 'panorama_overlay.png'), optimize=True)
    with open(os.path.join(TEXTS, 'splashes.txt'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(''.join('§6' + s + '\n' for s in SPLASHES))
    with open(os.path.join(RP, 'pack.mcmeta'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('{\n  "pack": {\n    "pack_format": 15,\n'
                 '    "description": "Apocalypse Survival: main menu logo, panorama and splashes"\n  }\n}\n')
    capa.resize((128, 128), Image.LANCZOS).save(os.path.join(RP, 'pack.png'), optimize=True)
    print('ok:', RP)
    if '--preview' in sys.argv:
        dest = sys.argv[sys.argv.index('--preview') + 1]
        bt = sys.argv[sys.argv.index('--botoes') + 1] if '--botoes' in sys.argv else None
        previa(fs, lg, ed, ov, dest, bt)
        if '--yaw' in sys.argv:
            yw = float(sys.argv[sys.argv.index('--yaw') + 1])
            previa(fs, lg, ed, ov, dest.replace('.png', f'-yaw{int(yw)}.png'), bt, yaw=yw)


if __name__ == '__main__':
    main()
