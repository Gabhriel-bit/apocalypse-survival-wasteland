# Prévias da animação de prensa da Ammo Matrix (só para revisão; usa Pillow, não entra no pack).
# Uso: python scripts/preview_prensa.py <pasta-de-saida>
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs', 'textures', 'block')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'preview-ammo-matrix-animacao')
os.makedirs(OUT, exist_ok=True)
BG = (110, 140, 90, 255)     # grama, como no jogo


def load(name):
    return Image.open(os.path.join(TEX, name)).convert('RGBA')


press = load('ammo_matrix_press.png')
strip = load('ammo_matrix_press_on.png')
top, top_on = load('ammo_matrix_top.png'), load('ammo_matrix_top_on.png')
frames = [strip.crop((0, 16 * k, 16, 16 * k + 16)) for k in range(strip.height // 16)]
frametime = 2
mc = open(os.path.join(TEX, 'ammo_matrix_press_on.png.mcmeta')).read()
if '"frametime": ' in mc:
    frametime = int(mc.split('"frametime": ')[1].split(',')[0].split('\n')[0])


def big(img, s):
    return img.resize((img.width * s, img.height * s), Image.NEAREST)


def iso(front, side, topf, s=12):
    """Bloco em isométrico: frente à esquerda (80% de luz), lateral à direita (60%), topo (100%)."""
    w = 32 * s
    img = Image.new('RGBA', (w + 2 * s, w + 2 * s), BG)
    d = ImageDraw.Draw(img)
    ox, oy = w // 2 + s, s
    ux, uy = s, s // 2   # passo de 1 texel nas direções isométricas

    def face(tex, p0, du, dv, k):
        for v in range(16):
            for u in range(16):
                c = tex.getpixel((u, v))
                c = tuple(int(x * k) for x in c[:3]) + (255,)
                a = (p0[0] + du[0] * u + dv[0] * v, p0[1] + du[1] * u + dv[1] * v)
                pts = [a, (a[0] + du[0], a[1] + du[1]), (a[0] + du[0] + dv[0], a[1] + du[1] + dv[1]),
                       (a[0] + dv[0], a[1] + dv[1])]
                d.polygon(pts, fill=c)
    # topo: de cima-meio para a direita (u) e para a esquerda-baixo (v)
    face(topf, (ox, oy), (ux, uy), (-ux, uy), 1.0)
    # frente (esquerda): começa na borda esquerda do topo
    face(front, (ox - 16 * ux, oy + 16 * uy), (ux, uy), (0, s), 0.8)
    # lateral (direita)
    face(side, (ox, oy + 32 * uy), (ux, -uy), (0, s), 0.6)
    return img


# 1) folha com os quadros (parada + 12 quadros), 12x, com número do quadro
S = 12
cols = len(frames) + 1
sheet = Image.new('RGBA', (cols * (16 * S + 8) + 8, 16 * S + 40), (40, 40, 44, 255))
d = ImageDraw.Draw(sheet)
for k, img in enumerate([press] + frames):
    x = 8 + k * (16 * S + 8)
    sheet.paste(big(img, S), (x, 8))
    d.text((x + 4, 16 * S + 14), 'parada' if k == 0 else 'quadro %d' % (k - 1), fill=(240, 220, 120, 255))
sheet.save(os.path.join(OUT, 'prensa_quadros.png'))

# 2) bloco parado e trabalhando (quadro da batida e quadro da esteira), em isométrico
iso(press, press, top).save(os.path.join(OUT, 'bloco_parado.png'))
iso(frames[2], frames[2], top_on).save(os.path.join(OUT, 'bloco_trabalhando_batida.png'))
iso(frames[7], frames[7], top_on).save(os.path.join(OUT, 'bloco_trabalhando_esteira.png'))
lado = Image.new('RGBA', (3 * (32 * 12 + 24) + 16, 32 * 12 + 24), BG)
for k, n in enumerate(['bloco_parado.png', 'bloco_trabalhando_batida.png', 'bloco_trabalhando_esteira.png']):
    lado.paste(Image.open(os.path.join(OUT, n)), (8 + k * (32 * 12 + 24 + 4), 0))
lado.save(os.path.join(OUT, 'bloco_parado_x_trabalhando.png'))

# 3) GIFs no ritmo do jogo (frametime ticks de 50 ms por quadro): a face e o bloco
ms = frametime * 50
gif = [big(f, 16).convert('RGB') for f in frames]
gif[0].save(os.path.join(OUT, 'prensa_face.gif'), save_all=True, append_images=gif[1:], duration=ms, loop=0)
gif = [iso(f, f, top_on, 8).convert('RGB') for f in frames]
gif[0].save(os.path.join(OUT, 'bloco_trabalhando.gif'), save_all=True, append_images=gif[1:], duration=ms, loop=0)

# 4) quatro máquinas lado a lado no mesmo quadro (o atlas anima igual em todas)
fila = Image.new('RGBA', (4 * 16 * 8 + 5 * 8, 16 * 8 + 16), BG)
for k in range(4):
    fila.paste(big(frames[2], 8), (8 + k * (16 * 8 + 8), 8))
fila.save(os.path.join(OUT, 'fila_de_maquinas.png'))
print('prévias em', OUT)
