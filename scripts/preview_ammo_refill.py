# Prévias (mockups) da proposta "Ammo Refill Card" e do "Carregador de Ammo Box" (só para revisão; não entra no pack).
# Uso: python scripts/preview_ammo_refill.py [pasta-de-saida]      (precisa de Pillow)
# Lê as texturas direto dos jars (tools/jarcache) e do client do Minecraft 1.20.1 (fonte e GUIs do vanilla):
#   MC_CLIENT_JAR=<caminho do 1.20.1.jar> (padrão: a instalação do CurseForge do usuário).
# Gera em dist/preview-ammo-refill/:
#   01_card_icone.png               ícone 16x16 do card ampliado + tamanhos reais em slot + tooltip
#   02_card_tela_configuracao.png   tela de configuração (baú do KubeJS com fundo no estilo AE2) com anotações
#   03_inventario_antes_depois.png  inventário antes/depois do refil (barra e contador das Ammo Boxes)
#   04_carregador_ammo_box.png      Carregador de Ammo Box (máquina MBD2 no estilo da Ammo Matrix)
import io
import json
import math
import os
import sys
import zipfile

from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
JC = os.path.join(ROOT, 'tools', 'jarcache')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'preview-ammo-refill')
MC_JAR = os.environ.get('MC_CLIENT_JAR', os.path.expanduser('~/curseforge/minecraft/Install/versions/1.20.1/1.20.1.jar'))
os.makedirs(OUT, exist_ok=True)

TACZ = os.path.join(JC, 'tacz-forge-1.20.1-1.2.0-hotfix2.jar')
AE2 = os.path.join(JC, 'appliedenergistics2-forge-15.4.12.jar')
GP = 'assets/tacz/custom/tacz_default_gun/assets/tacz/'
_zips = {}


def zread(jar, path):
    if jar not in _zips:
        _zips[jar] = zipfile.ZipFile(jar)
    return _zips[jar].read(path)


def tex(jar, path):
    return Image.open(io.BytesIO(zread(jar, path))).convert('RGBA')


def vtex(path):
    return tex(MC_JAR, 'assets/minecraft/textures/' + path)


S = 3  # GUI Scale 3 (padrão do pack)
SANS = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 22)
SANS_S = ImageFont.truetype('C:/Windows/Fonts/segoeui.ttf', 19)
SANS_B = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 30)
SANS_BS = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 22)

# ---------------------------------------------------------------- fonte do Minecraft (ascii + acentos do vanilla)
_glyphs = {}


def _load_font():
    d = json.loads(zread(MC_JAR, 'assets/minecraft/font/include/default.json'))
    for p in reversed(d['providers']):  # ascii por último no json: tem prioridade
        if p.get('type') != 'bitmap':
            continue
        img = vtex(p['file'].split(':')[1])
        rows = p['chars']
        cw, ch = img.width // len(rows[0]), img.height // len(rows)
        height = p.get('height', 8)
        sc = height / ch
        for r, row in enumerate(rows):
            for c, chr_ in enumerate(row):
                if chr_ in ('\u0000', ' ') or chr_ in _glyphs:
                    continue
                cell = img.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch))
                w = 0
                for x in range(cw - 1, -1, -1):
                    if any(cell.getpixel((x, y))[3] > 0 for y in range(ch)):
                        w = x + 1
                        break
                if sc != 1:
                    cell = cell.resize((max(1, round(cw * sc)), height), Image.NEAREST)
                    w = round(w * sc)
                _glyphs[chr_] = (cell, w + 1, 7 - p['ascent'])


def mc_width(text):
    if not _glyphs:
        _load_font()
    return sum(4 if c == ' ' else (_glyphs[c][1] if c in _glyphs else 6) for c in text)


def mc_text(img, x, y, text, color=(255, 255, 255), shadow=True, s=S):
    """x, y em pixels da imagem; 1 pixel da fonte = s pixels."""
    if not _glyphs:
        _load_font()
    passes = ([((color[0] // 4, color[1] // 4, color[2] // 4), s)] if shadow else []) + [(color, 0)]
    for col, off in passes:
        cx = x
        for c in text:
            if c == ' ':
                cx += 4 * s
                continue
            g = _glyphs.get(c)
            if not g:
                cx += 6 * s
                continue
            cell, adv, dy = g
            a = cell.split()[3].resize((cell.width * s, cell.height * s), Image.NEAREST)
            solid = Image.new('RGBA', a.size, col + (255,))
            img.paste(solid, (cx + off, y + dy * s + off), a)
            cx += adv * s
    return x + mc_width(text) * s


# ---------------------------------------------------------------- peças de GUI do vanilla / AE2
GEN54 = None
INV = None


def gui_textures():
    global GEN54, INV
    GEN54 = vtex('gui/container/generic_54.png')
    INV = vtex('gui/container/inventory.png')


def up(im, s=S):
    return im.resize((im.width * s, im.height * s), Image.NEAREST)


def nine(src, box, w, h, c=4):
    """9-slice de src[box] para w x h (pixels de GUI)."""
    x0, y0, x1, y1 = box
    part = src.crop(box)
    pw, ph = part.size
    out = Image.new('RGBA', (w, h))
    for (sx0, sx1, dx0, dx1) in ((0, c, 0, c), (c, pw - c, c, w - c), (pw - c, pw, w - c, w)):
        for (sy0, sy1, dy0, dy1) in ((0, c, 0, c), (c, ph - c, c, h - c), (ph - c, ph, h - c, h)):
            if dx1 > dx0 and dy1 > dy0:
                out.paste(part.crop((sx0, sy0, sx1, sy1)).resize((dx1 - dx0, dy1 - dy0), Image.NEAREST), (dx0, dy0))
    return out


def panel(w, h):
    return nine(tex(AE2, 'assets/ae2/textures/guis/background.png'), (0, 0, 256, 256), w, h, 4)


def slot_img():
    return GEN54.crop((7, 17, 25, 35))


def item_icon(im, size=16 * S):
    if im.width == size:
        return im
    if im.width < size:
        return im.resize((size, size), Image.NEAREST)
    return im.resize((size, size), Image.LANCZOS)


def draw_slot(img, x, y, item=None, count=None, bar=None, ghost=False):
    """x, y: canto do slot de 18x18 (pixels da imagem). bar = fração 0..1 (barra da box)."""
    img.alpha_composite(up(slot_img()), (x, y))
    ix, iy = x + S, y + S
    if item is not None:
        ic = item_icon(item)
        if ghost:
            ic = ic.copy()
            ic.putalpha(ic.split()[3].point(lambda a: a * 90 // 255))
        img.alpha_composite(ic, (ix, iy))
    if bar is not None:
        d = ImageDraw.Draw(img)
        bw = int(min(1 + 12 * bar, 13))
        d.rectangle([ix + 2 * S, iy + 13 * S, ix + 15 * S - 1, iy + 15 * S - 1], fill=(0, 0, 0, 255))
        d.rectangle([ix + 2 * S, iy + 13 * S, ix + (2 + bw) * S - 1, iy + 14 * S - 1], fill=(0, 255, 0, 255) if bar > 0.2 else (255, 170, 0, 255))
    if count is not None:
        t = str(count)
        mc_text(img, ix + 17 * S - mc_width(t) * S - S, iy + 9 * S, t)


def button(img, x, y, w, h, label=None, icon=None, pressed=False):
    """botão do vanilla (widgets.png) em pixels de GUI w x h, desenhado em x, y da imagem."""
    wid = vtex('gui/widgets.png')
    src = wid.crop((0, 86, 200, 106) if pressed else (0, 66, 200, 86))
    b = nine(src, (0, 0, 200, 20), w, h, 3)
    img.alpha_composite(up(b), (x, y))
    if label:
        mc_text(img, x + (w * S - mc_width(label) * S) // 2, y + (h * S - 8 * S) // 2 + S, label, (255, 255, 255))
    if icon is not None:
        ic = icon.resize(((w - 2) * S, (h - 2) * S), Image.NEAREST)
        img.alpha_composite(ic, (x + S, y + S))


def tooltip(img, x, y, lines):
    """lines: lista de (texto, cor) ou ('__icon__', imagem, texto). Estilo do tooltip do vanilla."""
    pad = 3 * S
    w = max((mc_width(l[2]) + 20 if l[0] == '__icon__' else mc_width(l[0])) for l in lines) * S + 2 * pad + 2 * S
    h = (len(lines) * 10 + 2 + sum(8 for l in lines if l[0] == '__icon__')) * S + 2 * pad - 2 * S
    d = ImageDraw.Draw(img)
    bg = (16, 0, 16, 240)
    d.rectangle([x + S, y, x + w - S - 1, y + h - 1], fill=bg)
    d.rectangle([x, y + S, x + w - 1, y + h - S - 1], fill=bg)
    d.rectangle([x + S, y + S, x + w - S - 1, y + h - S - 1], outline=(80, 0, 255, 255), width=S)
    d.rectangle([x + 2 * S, y + 2 * S, x + w - 2 * S - 1, y + h - 2 * S - 1], outline=(40, 0, 127, 255), width=S)
    cy = y + pad
    for i, l in enumerate(lines):
        if l[0] == '__icon__':
            img.alpha_composite(item_icon(l[1]), (x + pad, cy))
            mc_text(img, x + pad + 18 * S, cy + 5 * S, l[2], (255, 255, 255))
            cy += 18 * S
        else:
            mc_text(img, x + pad, cy, l[0], l[1])
            cy += (12 if i == 0 else 10) * S
    return w, h


# ---------------------------------------------------------------- render 3D do modelo da Ammo Box (como o item no GUI)
def _rot(v, axis, ang, origin):
    a = math.radians(ang)
    c, s_ = math.cos(a), math.sin(a)
    x, y, z = v[0] - origin[0], v[1] - origin[1], v[2] - origin[2]
    if axis == 'x':
        y, z = y * c - z * s_, y * s_ + z * c
    elif axis == 'y':
        x, z = x * c + z * s_, -x * s_ + z * c
    else:
        x, y = x * c - y * s_, x * s_ + y * c
    return [x + origin[0], y + origin[1], z + origin[2]]


def _mat_xyz(rx, ry, rz):
    def rxm(a):
        c, s_ = math.cos(a), math.sin(a)
        return [[1, 0, 0], [0, c, -s_], [0, s_, c]]

    def rym(a):
        c, s_ = math.cos(a), math.sin(a)
        return [[c, 0, s_], [0, 1, 0], [-s_, 0, c]]

    def rzm(a):
        c, s_ = math.cos(a), math.sin(a)
        return [[c, -s_, 0], [s_, c, 0], [0, 0, 1]]

    def mul(a, b):
        return [[sum(a[i][k] * b[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
    return mul(mul(rxm(math.radians(rx)), rym(math.radians(ry))), rzm(math.radians(rz)))


def _mv(m, v):
    return [sum(m[i][k] * v[k] for k in range(3)) for i in range(3)]


FACE_VERTS = {  # (x?, y?, z?) 0 = from, 1 = to; ordem uv: (u0,v0) (u1,v0) (u1,v1) (u0,v1)
    'north': [(1, 1, 0), (0, 1, 0), (0, 0, 0), (1, 0, 0)],
    'south': [(0, 1, 1), (1, 1, 1), (1, 0, 1), (0, 0, 1)],
    'east': [(1, 1, 1), (1, 1, 0), (1, 0, 0), (1, 0, 1)],
    'west': [(0, 1, 0), (0, 1, 1), (0, 0, 1), (0, 0, 0)],
    'up': [(0, 1, 0), (1, 1, 0), (1, 1, 1), (0, 1, 1)],
    'down': [(0, 0, 1), (1, 0, 1), (1, 0, 0), (0, 0, 0)],
}


def render_model(model, textures, tint, px=16 * S, ss=4):
    W = px * ss
    img = Image.new('RGBA', (W, W), (0, 0, 0, 0))
    zbuf = [[-1e9] * W for _ in range(W)]
    pix = img.load()
    disp = model['display']['gui']
    R = _mat_xyz(*disp.get('rotation', [0, 0, 0]))
    T = [t / 16 for t in disp.get('translation', [0, 0, 0])]
    sc = disp.get('scale', [1, 1, 1])
    l0 = [0.2, 1.0, -0.7]
    l1 = [-0.2, 1.0, 0.7]
    l0 = [c / math.sqrt(sum(q * q for q in l0)) for c in l0]
    l1 = [c / math.sqrt(sum(q * q for q in l1)) for c in l1]
    tex_px = {k: (v.load(), v.width, v.height) for k, v in textures.items()}

    def xf(p):
        q = [(p[i] / 16 - 0.5) * sc[i] for i in range(3)]
        q = _mv(R, q)
        q = [q[i] + T[i] for i in range(3)]
        return ((0.5 + q[0]) * W, (0.5 - q[1]) * W, q[2])

    for el in model['elements']:
        f, t = el['from'], el['to']
        rot = el.get('rotation')
        for fname, face in el['faces'].items():
            vs = []
            for (ix, iy, iz) in FACE_VERTS[fname]:
                v = [t[0] if ix else f[0], t[1] if iy else f[1], t[2] if iz else f[2]]
                if rot and rot.get('angle'):
                    v = _rot(v, rot['axis'], rot['angle'], rot['origin'])
                vs.append(v)
            # normal (espaço do modelo -> display)
            e1 = [vs[1][i] - vs[0][i] for i in range(3)]
            e2 = [vs[3][i] - vs[0][i] for i in range(3)]
            n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]
            ln = math.sqrt(sum(c * c for c in n)) or 1
            n = _mv(R, [c / ln for c in n])
            # a ordem dos vértices aponta a normal para dentro em algumas faces: usa a direção nominal
            nom = {'north': [0, 0, -1], 'south': [0, 0, 1], 'east': [1, 0, 0], 'west': [-1, 0, 0], 'up': [0, 1, 0], 'down': [0, -1, 0]}[fname]
            if rot and rot.get('angle'):
                nom = _rot(nom, rot['axis'], rot['angle'], [0, 0, 0])
            n = _mv(R, nom)
            if n[2] <= 0.001:  # de costas para a câmera
                continue
            shade = min(1.0, 0.4 + 0.6 * (max(0, sum(n[i] * l0[i] for i in range(3))) + max(0, sum(n[i] * l1[i] for i in range(3)))))
            uv = face['uv']
            u0, v0, u1, v1 = uv
            cuv = [(u0, v0), (u1, v0), (u1, v1), (u0, v1)]
            k = (face.get('rotation', 0) // 90) % 4
            cuv = cuv[k:] + cuv[:k]
            texk = face['texture'].lstrip('#')
            tp, tw, th = tex_px[texk]
            tinted = face.get('tintindex') is not None
            P = [xf(v) for v in vs]
            for tri in ((0, 1, 2), (0, 2, 3)):
                (ax, ay, az), (bx, by, bz), (cx, cy, cz) = P[tri[0]], P[tri[1]], P[tri[2]]
                ua, ub, uc = cuv[tri[0]], cuv[tri[1]], cuv[tri[2]]
                den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
                if abs(den) < 1e-9:
                    continue
                minx, maxx = max(0, int(min(ax, bx, cx))), min(W - 1, int(max(ax, bx, cx)) + 1)
                miny, maxy = max(0, int(min(ay, by, cy))), min(W - 1, int(max(ay, by, cy)) + 1)
                for yy in range(miny, maxy + 1):
                    for xx in range(minx, maxx + 1):
                        sx, sy = xx + 0.5, yy + 0.5
                        w1 = ((by - cy) * (sx - cx) + (cx - bx) * (sy - cy)) / den
                        w2 = ((cy - ay) * (sx - cx) + (ax - cx) * (sy - cy)) / den
                        w3 = 1 - w1 - w2
                        if w1 < -1e-6 or w2 < -1e-6 or w3 < -1e-6:
                            continue
                        z = w1 * az + w2 * bz + w3 * cz
                        if z <= zbuf[yy][xx]:
                            continue
                        u = w1 * ua[0] + w2 * ub[0] + w3 * uc[0]
                        v = w1 * ua[1] + w2 * ub[1] + w3 * uc[1]
                        tx = min(tw - 1, max(0, int(u / 16 * tw)))
                        ty = min(th - 1, max(0, int(v / 16 * th)))
                        c = tp[tx, ty]
                        if c[3] < 10:
                            continue
                        r, g, b = c[0], c[1], c[2]
                        if tinted:
                            r, g, b = r * tint[0] // 255, g * tint[1] // 255, b * tint[2] // 255
                        zbuf[yy][xx] = z
                        pix[xx, yy] = (int(r * shade), int(g * shade), int(b * shade), 255)
    return img.resize((px, px), Image.LANCZOS)


def ammo_box_icon(level='diamond', open_=True, px=16 * S):
    m = json.loads(zread(TACZ, 'assets/tacz/models/item/ammo_box/%s_ammo_box_%s.json' % (level, 'open' if open_ else 'close')))
    texs = {'1': tex(TACZ, 'assets/tacz/textures/item/ammo_box.png'),
            '2': tex(TACZ, 'assets/tacz/textures/item/ammo_box/upgrade_ring_%s.png' % level)}
    return render_model(m, texs, (0x72, 0x7D, 0x6B), px)


# ---------------------------------------------------------------- ícone do card (pixel art 16x16 sobre a base do AE2)
def ae2_toggle(on):
    """Botão de configuração do AE2 (16x16): fundo TOOLBAR_BUTTON_BACKGROUND + ícone VALID (ligado) ou INVALID
    (desligado), os dois de assets/ae2/textures/guis/states.png (appeng.client.gui.Icon)."""
    st = tex(AE2, 'assets/ae2/textures/guis/states.png')
    b = st.crop((240, 240, 256, 256)).copy()
    b.alpha_composite(st.crop((16, 128, 32, 144) if on else (0, 128, 16, 144)))
    return b


def card_icon():
    base = tex(AE2, 'assets/ae2/textures/item/advanced_card.png')
    p = base.load()
    # símbolo (área 7x7 em x 2..8, y 3..9), no traço escuro dos símbolos dos cards do AE2
    c = (184, 115, 51, 255)     # ponta de cobre
    C = (236, 160, 92, 255)     # brilho da ponta
    y_ = (201, 160, 40, 255)    # estojo de latão
    Y = (252, 214, 96, 255)     # brilho do latão
    d = (124, 90, 22, 255)      # aro do estojo
    a = (55, 49, 39, 255)       # seta (mesma cor dos símbolos do AE2)
    A = (83, 74, 62, 255)
    # seta (escura, como os símbolos do AE2) entrando no cartucho de latão
    sym = [
        '.....c.',
        '.A..cCc',
        '..A.yYy',
        'aaaAyYy',
        '..A.yYy',
        '.A..yYy',
        '....ddd',
    ]
    cmap = {'c': c, 'C': C, 'y': y_, 'Y': Y, 'd': d, 'a': a, 'A': A}
    for r, row in enumerate(sym):
        for k, ch in enumerate(row):
            if ch != '.':
                p[2 + k, 3 + r] = cmap[ch]
    # faixa de baixo (como a faixa vermelha do Energy Card), em laranja de munição
    G, H, Rr = (122, 62, 0, 255), (196, 112, 12, 255), (255, 170, 30, 255)
    band = ['GGGGGG', 'HGHGHG', 'RHRHRH']
    bm = {'G': G, 'H': H, 'R': Rr}
    for r, row in enumerate(band):
        for k, ch in enumerate(row):
            p[3 + k, 10 + r] = bm[ch]
    # contatos: ficam os ciano do Advanced Card (o card é feito a partir dele; o Crafting Card tem contatos dourados)
    return base


# ---------------------------------------------------------------- utilitários de página
BG_PAGE = (30, 31, 34, 255)
TXT = (232, 232, 236)
TXT2 = (170, 172, 180)
ACC = (255, 190, 70)


def page(w, h, title, subtitle=None):
    im = Image.new('RGBA', (w, h), BG_PAGE)
    d = ImageDraw.Draw(im)
    d.text((32, 18), title, font=SANS_B, fill=TXT)
    if subtitle:
        d.text((32, 58), subtitle, font=SANS_S, fill=TXT2)
    return im


def note(d, x, y, n, text, width=560):
    d.ellipse([x, y, x + 30, y + 30], fill=ACC)
    d.text((x + 15, y + 15), str(n), font=SANS_BS, fill=(30, 30, 30), anchor='mm')
    words = text.split(' ')
    lines, cur = [], ''
    for w_ in words:
        t = (cur + ' ' + w_).strip()
        if d.textlength(t, font=SANS) > width:
            lines.append(cur)
            cur = w_
        else:
            cur = t
    lines.append(cur)
    for i, l in enumerate(lines):
        d.text((x + 42, y + 2 + i * 28), l, font=SANS, fill=TXT)
    return y + max(34, len(lines) * 28 + 8)


def marker(d, x, y, n):
    d.ellipse([x, y, x + 26, y + 26], fill=ACC, outline=(30, 30, 30), width=2)
    d.text((x + 13, y + 13), str(n), font=SANS_S, fill=(30, 30, 30), anchor='mm')


# ---------------------------------------------------------------- 01: ícone do card
def img_card(card):
    im = page(1500, 700, 'Ammo Refill Card — ícone 16x16',
              'Base do Advanced Card do AE2 (contatos ciano, é feito a partir dele); símbolo: seta entrando num cartucho de latão; faixa laranja de munição.')
    d = ImageDraw.Draw(im)
    # ampliado 24x com grade
    Z = 24
    ox, oy = 40, 110
    d.rectangle([ox - 8, oy - 8, ox + 16 * Z + 8, oy + 16 * Z + 8], fill=(46, 47, 52))
    for yy in range(16):
        for xx in range(16):
            if (xx + yy) % 2 == 0:
                d.rectangle([ox + xx * Z, oy + yy * Z, ox + xx * Z + Z - 1, oy + yy * Z + Z - 1], fill=(56, 57, 62))
    im.alpha_composite(card.resize((16 * Z, 16 * Z), Image.NEAREST), (ox, oy))
    for i in range(17):
        d.line([ox + i * Z, oy, ox + i * Z, oy + 16 * Z], fill=(0, 0, 0, 60))
        d.line([ox, oy + i * Z, ox + 16 * Z, oy + i * Z], fill=(0, 0, 0, 60))
    d.text((ox, oy + 16 * Z + 18), '16x16 ampliado 24x', font=SANS_S, fill=TXT2)
    # tamanhos reais em slots do vanilla (GUI Scale 1, 2, 3)
    x0 = 500
    d.text((x0, 110), 'Tamanho real no slot (GUI Scale 1, 2 e 3)', font=SANS_BS, fill=TXT)
    bx = x0
    for gs in (1, 2, 3):
        sl = slot_img().resize((18 * gs, 18 * gs), Image.NEAREST)
        im.alpha_composite(sl, (bx, 150))
        im.alpha_composite(card.resize((16 * gs, 16 * gs), Image.NEAREST), (bx + gs, 150 + gs))
        bx += 18 * gs + 24
    # comparação com os cards do AE2 (GUI Scale 3)
    d.text((x0, 250), 'Ao lado dos cards do AE2 (GUI Scale 3)', font=SANS_BS, fill=TXT)
    cards = [('Advanced Card', tex(AE2, 'assets/ae2/textures/item/advanced_card.png')),
             ('Energy Card', tex(AE2, 'assets/ae2/textures/item/card_energy.png')),
             ('Crafting Card', tex(AE2, 'assets/ae2/textures/item/card_crafting.png')),
             ('Ammo Refill Card', card)]
    for i, (nm, c_) in enumerate(cards):
        x = x0 + i * 150
        draw_slot(im, x + 30, 290, c_)
        d.text((x + 57, 356), nm, font=SANS_S, fill=ACC if i == 3 else TXT2, anchor='ma')
    # tooltip
    d.text((x0, 410), 'Tooltip', font=SANS_BS, fill=TXT)
    tooltip(im, x0, 450, [
        ('Ammo Refill Card', (85, 255, 255)),
        ('Upgrade do Wireless Terminal (máx. 1)', (170, 170, 170)),
        ('Mantém as Ammo Boxes do inventário cheias', (170, 170, 170)),
        ('com munição da rede ME (alcance do WAP).', (170, 170, 170)),
        ('Shift + clique direito no terminal: configurar', (255, 255, 85)),
    ])
    im.save(os.path.join(OUT, '01_card_icone.png'))


# ---------------------------------------------------------------- 02: tela de configuração
def img_config(card, box_d, box_g):
    W_, H_ = 176, 222
    gui = Image.new('RGBA', (W_ * S, H_ * S), (0, 0, 0, 0))
    gui.alpha_composite(up(panel(W_, H_)), (0, 0))
    d = ImageDraw.Draw(gui)
    a9 = tex(TACZ, GP + 'textures/ammo/slot/9mm.png')
    a12 = tex(TACZ, GP + 'textures/ammo/slot/12g.png')
    a556 = tex(TACZ, GP + 'textures/ammo/slot/556x45.png')
    comp = vtex('item/comparator.png')
    fluix = tex(AE2, 'assets/ae2/textures/item/fluix_pearl.png')
    lime = vtex('item/lime_dye.png')
    bell = vtex('item/bell.png')
    craft = tex(AE2, 'assets/ae2/textures/item/card_crafting.png')
    dark = (64, 64, 64)

    def cell(c, r):
        return (8 + 18 * c - 1) * S, (18 + 18 * r - 1) * S

    # cabeçalho
    mc_text(gui, 8 * S, 6 * S, 'Ammo Refill Card', dark, shadow=False)
    st = 'Rede OK'
    mc_text(gui, (168 - mc_width(st)) * S, 6 * S, st, (40, 130, 40), shadow=False)
    # faixa de separação do cabeçalho (estilo AE2)
    d.rectangle([7 * S, 15 * S, 168 * S, 15 * S + S - 1], fill=(139, 139, 139))
    rows = [
        ('Estado', 'estado'),
        ('Recarga', 'disparo'),
        ('Encher', 'encher'),
        ('Reserva', 'reserva'),
        ('Calibres', 'calibres'),
        ('Sem bala', 'sem'),
    ]
    for r, (lab, key) in enumerate(rows):
        x, y = cell(0, r)
        mc_text(gui, 8 * S, y + 6 * S, lab, dark, shadow=False)
        if key == 'estado':
            cx, cy = cell(3, r)
            gui.alpha_composite(up(ae2_toggle(True)), (cx + S, cy + S))  # botão liga/desliga do AE2, sem moldura de slot
            draw_slot(gui, *cell(4, r), box_d)
            mc_text(gui, cell(5, r)[0] + 3 * S, y + 6 * S, 'Inv.+hotbar', dark, shadow=False)
        elif key in ('disparo', 'encher', 'reserva'):
            ico = {'disparo': comp, 'encher': box_g, 'reserva': fluix}[key]
            txt = {'disparo': '< 25%', 'encher': 'até 100%', 'reserva': 'mín. 256'}[key]
            button(gui, cell(3, r)[0] + S, y + S, 16, 16, '-')
            draw_slot(gui, *cell(4, r), ico)
            button(gui, cell(5, r)[0] + S, y + S, 16, 16, '+')
            mc_text(gui, cell(6, r)[0] + 3 * S, y + 6 * S, txt, dark, shadow=False)
        elif key == 'calibres':
            for k, it in enumerate([a9, a12, a556, None, None, None]):
                draw_slot(gui, *cell(3 + k, r), it)
                if it is None:
                    cx, cy = cell(3 + k, r)
                    mc_text(gui, cx + 7 * S, cy + 5 * S, '+', (110, 110, 110), shadow=False)
        elif key == 'sem':
            draw_slot(gui, *cell(3, r), bell)
            draw_slot(gui, *cell(4, r), craft)
            mc_text(gui, cell(5, r)[0] + 3 * S, y + 6 * S, 'aviso, craft', dark, shadow=False)
    # inventário do jogador
    mc_text(gui, 8 * S, 128 * S, 'Inventário', dark, shadow=False)
    inv_items = {(0, 3): box_g, (1, 3): None}
    hot = [tex(TACZ, GP + 'textures/gun/slot/m4a1.png'), tex(TACZ, GP + 'textures/gun/slot/glock_17.png'), box_d, box_g,
           tex(AE2, 'assets/ae2/textures/item/wireless_terminal.png'), vtex('item/cooked_beef.png'), None, None, None]
    for r in range(3):
        for c in range(9):
            draw_slot(gui, (8 + 18 * c - 1) * S, (140 + 18 * r - 1) * S)
    draw_slot(gui, (8 + 18 * 0 - 1) * S, (140 - 1) * S, a556, count=60)
    draw_slot(gui, (8 + 18 * 1 - 1) * S, (140 - 1) * S, a9, count=32)
    for c, it in enumerate(hot):
        bar = {2: 0.07, 3: 0.03}.get(c)
        draw_slot(gui, (8 + 18 * c - 1) * S, (198 - 1) * S, it, bar=bar)

    # página com anotações
    im = page(1500, 900, 'Ammo Refill Card — tela de configuração',
              'Abre com Shift + clique direito no Wireless Terminal que tem o card (ou clique direito com o card na mão). GUI Scale 3.')
    gx, gy = 76, 110
    im.alpha_composite(gui, (gx, gy))
    d = ImageDraw.Draw(im)
    for r in range(6):
        marker(d, gx - 36, gy + cell(0, r)[1] + 14, r + 1)
    nx, ny = gx + 176 * S + 50, 120
    notes = [
        'Estado: botão liga/desliga no padrão do AE2 (visto verde = ligado, sinal de proibido = desligado; tooltip "Ligado"/"Desligado") e escolhe quais boxes ele cuida: inventário + hotbar, só a hotbar ou só as boxes da arma na mão.',
        'Recarga: a box é recarregada quando cai abaixo desta porcentagem (10, 25, 50 ou 75%). Evita puxar da rede a cada tiro.',
        'Encher: até quanto encher (50, 75 ou 100% da capacidade da box: ferro 3, ouro 6, diamante 9 pilhas do calibre).',
        'Reserva: o card nunca deixa a rede com menos que isto de cada calibre (mín. 0, 64, 256 ou 1.024), para sobrar munição para torres e para os outros jogadores.',
        'Calibres: lista de calibres permitidos (clique numa bala, box ou arma do inventário aqui embaixo para pôr; vazio = todos). Box vazia recebe o calibre da arma na mão.',
        'Sem bala: aviso na barra de ação (com som, no máximo a cada 30\u00a0s) e, se ligado (Crafting Card no botão) e houver padrão, pede o craft na rede.',
    ]
    for i, t in enumerate(notes):
        ny = note(d, nx, ny, i + 1, t, width=640) + 6
    d.text((nx, ny + 6), 'Tooltip ao passar o mouse num calibre:', font=SANS_S, fill=TXT2)
    tooltip(im, nx, ny + 38, [
        ('9 mm', (255, 255, 255)),
        ('1 box no inventário', (170, 170, 170)),
        ('Na rede ME: 4.212', (170, 170, 170)),
        ('Clique: tirar da lista', (85, 85, 255)),
    ])
    # botão liga/desliga do AE2, os dois estados lado a lado
    bx0, by = nx + 380, ny + 6
    d.text((bx0, by), 'Botão liga/desliga (padrão do AE2):', font=SANS_S, fill=TXT2)
    for k, (on, lab) in enumerate(((True, 'Ligado'), (False, 'Desligado'))):
        yy = by + 38 + k * 92
        im.alpha_composite(up(panel(24, 24)), (bx0, yy))
        im.alpha_composite(up(ae2_toggle(on)), (bx0 + 4 * S, yy + 4 * S))
        tooltip(im, bx0 + 24 * S + 10, yy, [(lab, (255, 255, 255)), ('Clique: ' + ('desligar' if on else 'ligar'), (85, 85, 85))])
    for i, l in enumerate(['Como é feito: menu de baú do KubeJS (9x6, cada ícone é um botão;',
                           'os slots sem uso ficam escondidos) com este fundo desenhado por cima',
                           'via fonte do resource pack, só nesta tela.']):
        d.text((gx - 36, gy + H_ * S + 20 + 26 * i), l, font=SANS_S, fill=TXT2)
    im.save(os.path.join(OUT, '02_card_tela_configuracao.png'))


# ---------------------------------------------------------------- 03: inventário antes/depois
def img_inventory(card, box_d, box_g, box_d_closed):
    a9 = tex(TACZ, GP + 'textures/ammo/slot/9mm.png')
    a556 = tex(TACZ, GP + 'textures/ammo/slot/556x45.png')
    m4 = tex(TACZ, GP + 'textures/gun/slot/m4a1.png')
    glock = tex(TACZ, GP + 'textures/gun/slot/glock_17.png')
    term = tex(AE2, 'assets/ae2/textures/item/wireless_terminal.png')
    beef = vtex('item/cooked_beef.png')
    bread = vtex('item/bread.png')
    PW, PH = 176, 100

    def inv_panel(c556, c9, hover=2):
        p = Image.new('RGBA', (PW * S, PH * S))
        p.alpha_composite(up(panel(PW, PH)), (0, 0))
        mc_text(p, 8 * S, 6 * S, 'Inventário', (64, 64, 64), shadow=False)
        for r in range(3):
            for c in range(9):
                draw_slot(p, (8 + 18 * c - 1) * S, (18 + 18 * r - 1) * S)
        draw_slot(p, (8 - 1) * S, (18 - 1) * S, bread, count=12)
        hot = [(m4, None), (glock, None), (box_d if c556 > 0 else box_d_closed, c556 / 540), (box_g, c9 / 360), (term, None),
               (beef, None), (None, None), (None, None), (None, None)]
        for c, (it, frac) in enumerate(hot):
            draw_slot(p, (8 + 18 * c - 1) * S, (76 - 1) * S, it, bar=frac if frac else None)
        # slot com o mouse em cima (realce branco do vanilla)
        hl = Image.new('RGBA', (16 * S, 16 * S), (255, 255, 255, 128))
        p.alpha_composite(hl, ((8 + 18 * hover) * S, 76 * S))
        return p

    im = page(1500, 960, 'Ammo Refill Card — a box sendo recarregada no inventário',
              'Mesma hotbar antes e depois de um ciclo do card (a cada 2 s, com o Wireless Terminal no inventário e dentro do alcance do WAP).')
    d = ImageDraw.Draw(im)
    L = (40, 150)
    Rr = (40 + PW * S + 170, 150)
    d.text((L[0], 110), 'ANTES', font=SANS_BS, fill=(255, 120, 100))
    d.text((Rr[0], 110), 'DEPOIS', font=SANS_BS, fill=(120, 230, 120))
    im.alpha_composite(inv_panel(37, 12), L)
    im.alpha_composite(inv_panel(540, 360), Rr)
    # seta
    ax = L[0] + PW * S + 22
    ay = L[1] + PH * S // 2
    d.polygon([(ax, ay - 14), (ax + 90, ay - 14), (ax + 90, ay - 34), (ax + 124, ay), (ax + 90, ay + 34), (ax + 90, ay + 14), (ax, ay + 14)], fill=ACC)
    d.text((ax + 62, ay + 46), '2 s', font=SANS_S, fill=TXT2, anchor='ma')
    # tooltips da box (como o TaCZ mostra: nome, as duas linhas de uso e a munição com a quantidade)
    ty = L[1] + (PH + 4) * S
    for base, n in ((L, 'x37'), (Rr, 'x540')):
        tooltip(im, base[0] + 10 * S, ty, [
            ('Diamond Ammo Box', (85, 255, 255)),
            ('Deposit Ammo: pick up the box in ammo', (170, 170, 170)),
            ('Remove Ammo: pick up the box in empty slot', (170, 170, 170)),
            ('__icon__', a556, n),
        ])
    # barra de ação (mensagem do card)
    msg = 'Ammo Refill: +503 5.56x45 e +348 9mm (rede ME)'
    mw = mc_width(msg) * S
    mx = Rr[0] + (PW * S - mw) // 2
    my = 650
    d.rectangle([mx - 12, my - 8, mx + mw + 12, my + 8 * S + 8], fill=(0, 0, 0, 150))
    mc_text(im, mx, my, msg, (85, 255, 85))
    d.text((mx - 12, my + 44), 'Barra de ação (some em 3 s); som de depositar munição na box.', font=SANS_S, fill=TXT2)
    d.text((L[0], my - 4), 'Outro caso (rede sem 9 mm):', font=SANS_S, fill=TXT2)
    msg2 = 'Ammo Refill: sem 9mm na rede ME'
    mc_text(im, L[0], my + 26, msg2, (255, 85, 85))
    # contadores grandes
    cy = 800
    d.line([(40, cy - 22), (1460, cy - 22)], fill=(60, 62, 68), width=2)
    d.text((L[0], cy), 'Diamond Ammo Box (5.56x45)', font=SANS_BS, fill=TXT)
    d.text((L[0], cy + 34), '37 / 540  →  540 / 540', font=SANS_B, fill=ACC)
    d.text((L[0] + 520, cy), 'Gold Ammo Box (9 mm)', font=SANS_BS, fill=TXT)
    d.text((L[0] + 520, cy + 34), '12 / 360  →  360 / 360', font=SANS_B, fill=ACC)
    d.text((L[0] + 1000, cy), 'Rede ME (9 mm)', font=SANS_BS, fill=TXT)
    d.text((L[0] + 1000, cy + 34), '4.560  →  4.212', font=SANS_B, fill=ACC)
    d.text((L[0], cy + 90), 'Capacidade = pilha do calibre × 3 × nível (ferro 1, ouro 2, diamante 3): 9 mm 180/360/540, 5.56x45 180/360/540, 12g 108/216/324, .50 BMG 90/180/270.', font=SANS_S, fill=TXT2)
    im.save(os.path.join(OUT, '03_inventario_antes_depois.png'))


# ---------------------------------------------------------------- 04: Carregador de Ammo Box (MBD2, estilo Ammo Matrix)
def img_loader(box_d, box_d_closed):
    am = Image.open(os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs', 'textures', 'gui', 'ammo_matrix.png')).convert('RGBA')
    a556 = tex(TACZ, GP + 'textures/ammo/slot/556x45.png')
    gui = up(am.crop((0, 0, 200, 166)))
    # barra de FE cheia pela metade
    fe = am.crop((230, 0, 240, 54))
    half = fe.crop((0, 27, 10, 54))
    gui.alpha_composite(up(half), ((32 + 0) * S, (16 + 1 + 27) * S))
    # seta de progresso pela metade
    arrow = am.crop((0, 175, 24, 193))
    gui.alpha_composite(up(arrow.crop((0, 0, 13, 18))), (132 * S, 36 * S))
    # slot de entrada da box (moldura amarela da esquerda), buffer de munição 3x3, saída
    gui.alpha_composite(item_icon(box_d), ((49 + 1) * S, (34 + 1) * S))
    counts = [60, 60, 60, 60, 60, 60, 60, 40, None]
    for i, cnt in enumerate(counts):
        c, r = i % 3, i // 3
        x, y = (72 + 18 * c) * S, (17 + 18 * r) * S
        if cnt:
            gui.alpha_composite(item_icon(a556), (x, y))
            mc_text(gui, x + 17 * S - mc_width(str(cnt)) * S - S, y + 9 * S, str(cnt))
    gui.alpha_composite(item_icon(box_d), ((163 + 3) * S, (32 + 3) * S))
    dd = ImageDraw.Draw(gui)
    for (x, y, frac) in (((49 + 1) * S, (34 + 1) * S, 0.45), ((163 + 3) * S, (32 + 3) * S, 1.0)):
        bw = int(min(1 + 12 * frac, 13))
        dd.rectangle([x + 2 * S, y + 13 * S, x + 15 * S - 1, y + 15 * S - 1], fill=(0, 0, 0, 255))
        dd.rectangle([x + 2 * S, y + 13 * S, x + (2 + bw) * S - 1, y + 14 * S - 1], fill=(0, 255, 0, 255))
    mc_text(gui, 49 * S, 58 * S, 'Box', (230, 190, 60))
    mc_text(gui, (175 - mc_width('540/540') // 2) * S, 60 * S, '540/540', (230, 190, 60))
    im = page(1500, 680, 'Carregador de Ammo Box (fora do AE2) — máquina no estilo da Ammo Matrix',
              'Box entra por funil, cano ou esteira; munição no buffer 3x3; box cheia sai à direita. FE do IE, Mekanism ou Create Crafts & Additions.')
    im.alpha_composite(gui, (40, 110))
    d = ImageDraw.Draw(im)
    for n, (mx_, my_) in enumerate(((52, 30), (92, 13), (135, 34), (170, 24), (6, 12)), 1):
        marker(d, 40 + mx_ * S, 110 + my_ * S - 26, n)
    nx, ny = 40 + 200 * S + 50, 120
    notes = [
        'Entrada da box: aceita Ammo Box de ferro, ouro ou diamante (não aceita as criativas). Por funil, cano ou esteira, de qualquer lado.',
        'Buffer de munição (9 pilhas): recebe as balas por cima (ex.: direto da saída da Ammo Matrix ou de um Ammo Storage do TaCZ).',
        'A cada 10 ticks passa até 60 balas (uma pilha) do calibre da box para dentro dela (2 FE por bala). Box vazia pega o calibre da 1ª bala do buffer.',
        'Box cheia, ou cujo calibre falta no buffer há 5 s, vai para a saída; um funil embaixo a devolve ao baú, sem travar a máquina.',
        'Aba da esquerda: Speed Upgrade e Energy Upgrade do Mekanism (até 8 de cada), como na Ammo Matrix.',
    ]
    for i, t in enumerate(notes):
        ny = note(d, nx, ny, i + 1, t, width=470) + 10
    im.save(os.path.join(OUT, '04_carregador_ammo_box.png'))


def main():
    if not os.path.isfile(MC_JAR):
        sys.exit('client 1.20.1 não encontrado: defina MC_CLIENT_JAR')
    gui_textures()
    card = card_icon()
    card.save(os.path.join(OUT, 'ammo_refill_card.png'))  # textura 16x16 real
    box_d = ammo_box_icon('diamond', True)
    box_d_closed = ammo_box_icon('diamond', False)
    box_g = ammo_box_icon('gold', True)
    img_card(card)
    img_config(card, box_d, box_g)
    img_inventory(card, box_d, box_g, box_d_closed)
    img_loader(box_d, box_d_closed)
    print('ok:', OUT)


if __name__ == '__main__':
    main()
