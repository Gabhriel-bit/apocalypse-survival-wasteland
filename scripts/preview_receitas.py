# Prévias dos jogos de estojos do Round Assembler (só para revisão; usa Pillow, não entra no pack).
# Uso: python scripts/preview_receitas.py <pasta-de-saida>
# Gera: niveis_lado_a_lado.png (ícone grande dos 4 níveis), inventario.png (slots 16x16 em escala de GUI 1-4, fundo
# claro do inventário e fundo escuro da máquina), na_mao.png (item extrudado como o item/generated do vanilla, visto
# em 3D) e contexto.png (slot do jogo de estojos da máquina e hotbar).
import math
import os
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs', 'textures', 'item')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'preview-recipes')
os.makedirs(OUT, exist_ok=True)
NOMES = ['Nível 1 (ferro)', 'Nível 2 (bronze)', 'Nível 3 (latão)', 'Nível 4 (chapa pesada)']
items = [Image.open(os.path.join(TEX, 'ammo_matrix_recipe_%d.png' % i)).convert('RGBA') for i in range(1, 5)]

MC_BG = (198, 198, 198, 255)
SLOT_BG = (139, 139, 139, 255)


def mc_slot(img, x, y, s, bg=SLOT_BG, dark=(55, 55, 55, 255), light=(255, 255, 255, 255)):
    d = ImageDraw.Draw(img)
    d.rectangle([x, y, x + 18 * s - 1, y + 18 * s - 1], fill=bg)
    d.rectangle([x, y, x + 17 * s - 1, y + s - 1], fill=dark)
    d.rectangle([x, y, x + s - 1, y + 17 * s - 1], fill=dark)
    d.rectangle([x + s, y + 17 * s, x + 18 * s - 1, y + 18 * s - 1], fill=light)
    d.rectangle([x + 17 * s, y + s, x + 18 * s - 1, y + 18 * s - 1], fill=light)


def paste(img, it, x, y, s):
    img.alpha_composite(it.resize((16 * s, 16 * s), Image.NEAREST), (x, y))


# 1) ícones grandes lado a lado (sobre cinza do inventário e sobre o painel escuro da máquina)
S = 16
W = Image.new('RGBA', (4 * (16 * S + 24) + 24, 2 * (16 * S + 24) + 24), MC_BG)
for row, bg in enumerate((MC_BG, (36, 36, 39, 255))):
    ImageDraw.Draw(W).rectangle([0, 12 + row * (16 * S + 24) - 12, W.width, 12 + row * (16 * S + 24) + 16 * S + 12], fill=bg)
    for i, it in enumerate(items):
        paste(W, it, 24 + i * (16 * S + 24), 12 + row * (16 * S + 24), S)
W.save(os.path.join(OUT, 'niveis_lado_a_lado.png'))

# 2) inventário: os 4 itens em slots, em escala de GUI 1, 2, 3 e 4 (o que o jogador vê)
rows = []
for s in (1, 2, 3, 4):
    r = Image.new('RGBA', (4 * 18 * s + 2 * s + 4 * 18 * s + 8 * s, 18 * s + 8 * s), MC_BG)
    for i, it in enumerate(items):
        mc_slot(r, 4 * s + i * 18 * s, 4 * s, s)
        paste(r, it, 4 * s + i * 18 * s + s, 5 * s, s)
    # mesmos itens no slot escuro com moldura amarela da Ammo Matrix
    ox = 4 * s + 4 * 18 * s + 6 * s
    for i, it in enumerate(items):
        mc_slot(r, ox + i * 18 * s, 4 * s, s, bg=(36, 36, 39, 255), dark=(196, 148, 18, 255), light=(120, 88, 8, 255))
        paste(r, it, ox + i * 18 * s + s, 5 * s, s)
    rows.append(r)
inv = Image.new('RGBA', (max(r.width for r in rows) * 2, sum(r.height for r in rows) * 2 + 30), MC_BG)
y = 0
for r in rows:
    inv.alpha_composite(r.resize((r.width * 2, r.height * 2), Image.NEAREST), (0, y))
    y += r.height * 2 + 10
inv.save(os.path.join(OUT, 'inventario.png'))


# 3) na mão: extrusão de 1 px como o item/generated, projetada em 3D (rotação parecida com a 3ª pessoa / chão)
def extruded(it, scale=22, yaw=-25, pitch=40, depth=1.0):
    W, H = 16 * scale + 300, 16 * scale + 300
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cy, sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
    cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))

    def proj(x, y, z):
        x, y, z = x - 8, y - 8, z
        x1, z1 = x * cy - z * sy, x * sy + z * cy
        y1, z2 = y * cp - z1 * sp, y * sp + z1 * cp
        return (W / 2 + x1 * scale, H / 2 + y1 * scale, z2)

    px = it.load()
    quads = []
    for y in range(16):
        for x in range(16):
            c = px[x, y]
            if c[3] < 128:
                continue
            top = [(x, y, depth), (x + 1, y, depth), (x + 1, y + 1, depth), (x, y + 1, depth)]
            quads.append((top, c, 1.0))
            # lados só onde o vizinho é transparente (como a extrusão do vanilla)
            for dx, dy, face, k in ((1, 0, [(x + 1, y, 0), (x + 1, y + 1, 0), (x + 1, y + 1, depth), (x + 1, y, depth)], 0.62),
                                    (0, 1, [(x, y + 1, 0), (x + 1, y + 1, 0), (x + 1, y + 1, depth), (x, y + 1, depth)], 0.5),
                                    (-1, 0, [(x, y, 0), (x, y + 1, 0), (x, y + 1, depth), (x, y, depth)], 0.8),
                                    (0, -1, [(x, y, 0), (x + 1, y, 0), (x + 1, y, depth), (x, y, depth)], 0.9)):
                nx, ny = x + dx, y + dy
                if not (0 <= nx < 16 and 0 <= ny < 16) or px[nx, ny][3] < 128:
                    quads.append((face, c, k))
    pq = []
    for q, c, k in quads:
        pts = [proj(*p) for p in q]
        zc = sum(p[2] for p in pts) / 4
        pq.append((zc, [(p[0], p[1]) for p in pts], tuple(int(v * k) for v in c[:3]) + (255,)))
    pq.sort(key=lambda t: -t[0])
    for _, pts, c in pq:
        d.polygon(pts, fill=c)
    return img.crop(img.getbbox())


hand = Image.new('RGBA', (4 * 420 + 40, 420), (110, 140, 90, 255))   # grama atrás, como no mundo
for i, it in enumerate(items):
    e = extruded(it)
    e = e.resize((min(380, e.width), int(e.height * min(380, e.width) / e.width)), Image.NEAREST)
    hand.alpha_composite(e, (20 + i * 420 + (400 - e.width) // 2, (420 - e.height) // 2))
hand.save(os.path.join(OUT, 'na_mao.png'))

# 4) folha de contato com tudo
sheet = Image.new('RGBA', (max(W.width, inv.width, hand.width), W.height + inv.height + hand.height + 40), (60, 60, 60, 255))
sheet.alpha_composite(W, (0, 0))
sheet.alpha_composite(inv, (0, W.height + 20))
sheet.alpha_composite(hand, (0, W.height + inv.height + 40))
sheet.save(os.path.join(OUT, 'tudo.png'))
print('prévias em', OUT)
