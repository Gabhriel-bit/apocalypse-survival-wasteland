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
                               menu (85° de FOV, olhando 25° para baixo); em volta, a mesma cidade em anel,
                               mais escura, com céu de fuligem e chão de entulho
  gui/title/background/panorama_overlay.png
                               escurece o alto (atrás do logo) e o pé da tela
  texts/splashes.txt           frases do tema, em laranja (§6)

O pack fica no topo da ordem (options.txt do defaultoptions), então vence o LAST DAYS e qualquer outro.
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
PITCH = 25.0           # PanoramaRenderer do 1.20.1: sin(spin * 0.001) * 5 + 25 (parado: 25)
FOV = 85.0             # CubeMap: perspectiva de 1.4835298 rad
TOPO_CAPA = 248        # primeira linha da capa abaixo do título
POSTER_LARG = 2.7      # largura da capa no plano da câmera (tan); a tela 16:9 tem 3.26
SPLASHES = [
    'Não beba a água da chuva!',
    'Wasteland!',
    'A lua vermelha está chegando...',
    'Fique longe da cidade à noite!',
    'Munição é moeda!',
    'Eles ouvem os seus passos!',
    'Barricada primeiro, perguntas depois!',
    'Um tiro, cem zumbis!',
    'O rádio ainda chia...',
    'Ferrugem por todo lado!',
    'Sobreviva mais um dia!',
    'Ninguém vem te salvar!',
    'A horda não dorme!',
    'Cuidado com a radiação!',
    'Guarde as balas para os grandes!',
    'Lanterna sempre carregada!',
    'O céu não é mais azul!',
    'Cada bala conta!',
    'A cidade morta guarda segredos!',
    'Mordida não tem cura!',
    'Óculos de visão noturna salvam vidas!',
    'Faça barulho só se puder correr!',
    'Último sinal: Torre de rádio!',
    'Comida enlatada nunca estraga!',
    'Bem-vindo ao fim do mundo!',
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


def espelha(v, n):
    """Coordenada refletida (sem repetir a borda) em [0, n)."""
    p = np.mod(v, 2 * n)
    return np.where(p < n, p, 2 * n - 1 - p)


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


class Ambiente:
    def __init__(self, capa):
        c = np.asarray(capa).astype(float) / 255.0
        self.c = c
        # anel: [capa | espelho | capa | espelho] com o título trocado por céu; 90° por cópia
        ceu = c[TOPO_CAPA:TOPO_CAPA + 24].mean(0, keepdims=True)
        anel = c.copy()
        anel[:TOPO_CAPA] = ceu
        img = Image.fromarray((anel * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.2))
        self.anel = np.asarray(img).astype(float) / 255.0 * 0.62
        self.horiz = 640     # linha da capa no horizonte do anel
        self.R = 4096 / (2 * math.pi)
        self.fumaca = np.array([0.075, 0.025, 0.02])
        self.entulho = np.array([0.06, 0.035, 0.03])
        rnd = np.random.default_rng(231)
        self.ruido = rnd.random((256, 256))

    def anel_cor(self, th, fi):
        col = np.mod((th + 45.0) / 90.0, 4.0) * 1024
        k = np.floor(col / 1024).astype(int)
        x = col - k * 1024
        x = np.where(k % 2 == 1, 1023 - x, x)
        y = self.horiz - np.tan(np.radians(np.clip(fi, -80, 80))) * self.R
        base = amostra(self.anel, x, y)
        # acima do céu da capa: fumaça cada vez mais escura; abaixo: entulho
        topo = np.degrees(np.arctan((self.horiz - TOPO_CAPA) / self.R))
        pe = -np.degrees(np.arctan((1023 - self.horiz) / self.R))
        t_c = smooth(topo - 12, topo + 30, fi)[..., None]
        t_p = smooth(pe + 6, pe - 22, fi)[..., None]
        n = self.ruido[(np.floor(x / 6).astype(int)) % 256, (np.floor(np.abs(fi) * 3).astype(int)) % 256][..., None]
        chao = self.entulho * (0.7 + 0.6 * n)
        cor = base * (1 - t_c) + self.fumaca * t_c
        cor = cor * (1 - t_p) + chao * t_p
        return cor

    def poster(self, d):
        f, r, u = base_camera(PITCH)
        t = d @ f
        ok = t > 0.08
        ts = np.where(ok, t, 1.0)
        px = (d @ r) / ts
        py = (d @ u) / ts
        th = math.tan(math.radians(FOV / 2))
        linhas = 1024 * (2 * th) / POSTER_LARG
        cx = (px / POSTER_LARG + 0.5) * 1024
        cy = TOPO_CAPA + (th - py) / (2 * th) * linhas
        # fora da capa: reflexo dela, sumindo aos poucos
        fora_x = np.maximum(np.maximum(-cx, cx - 1024), 0)
        fora_y = np.maximum(np.maximum(TOPO_CAPA - cy, cy - 1024), 0)
        a = smooth(260, 0, fora_x) * smooth(90, 0, fora_y) * ok
        x = espelha(cx, 1024)
        yy = TOPO_CAPA + espelha(cy - TOPO_CAPA, 1024 - TOPO_CAPA)
        return amostra(self.c, x, yy), a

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
                 '    "description": "Apocalypse Survival: menu principal (logo, panorama e frases)"\n  }\n}\n')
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
