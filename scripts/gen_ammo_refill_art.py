# Texturas do Ammo Refill Card (26.12.5.0, HUD moderna). Uso: python scripts/gen_ammo_refill_art.py   (precisa de Pillow)
# Reaproveita as peças de scripts/preview_ammo_refill.py (fonte do vanilla, texturas do AE2) e grava em
# pack/kubejs/assets/kubejs/:
#   textures/item/ammo_refill_card.png        card 16x16 (Advanced Card do AE2 + cartucho e seta)
#   textures/font/ammo_refill_gui_<st>.png     fundo 176x222 da tela, um por estado da rede (ok, fora, sem, mao):
#                                              glifos ..  da fonte kubejs:ammo_refill (font/ammo_refill.json)
#   textures/item/ar_*.png                     itens só de interface (UI_ITENS): botões do AE2, opções escolhidas
# Tema escuro com o amarelo da Ammo Matrix. A tela é um baú do KubeJS de 6 linhas: o glifo cobre o fundo do baú
# (o texto do título é desenhado depois dos itens, com teste de profundidade, então os itens ficam por cima).
# Os "poços" (TILE) são semitransparentes sobre o cinza do slot do vanilla: o realce do mouse continua visível.
# Botões do AE2 (fundo, VALID, INVALID, martelo) de ae2:textures/guis/states.png, texturas do AE2 sob CC BY-NC-SA 3.0.
import json
import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview_ammo_refill as P  # noqa: E402

ROOT = P.ROOT
ASSETS = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs')
TEX_ITEM = os.path.join(ASSETS, 'textures', 'item')
TEX_FONT = os.path.join(ASSETS, 'textures', 'font')
FONT_JSON = os.path.join(ASSETS, 'font', 'ammo_refill.json')
W, H = 176, 222

# ---------------------------------------------------------------- paleta
PANEL = (22, 25, 30)
EDGE = (8, 10, 13)
RIM = (44, 49, 58)          # luz da borda de cima/esquerda
LINE = (42, 47, 55)         # separadores finos
CARD = (31, 35, 42)
CARD_B = (46, 52, 61)
TXT = (230, 233, 238)
TXT2 = (160, 166, 174)       # unidades, cabeçalho
NUM = (200, 204, 210)        # números e ícones das opções não escolhidas
LAB = (205, 210, 218)
Y = (245, 197, 24)          # amarelo da Ammo Matrix
YD = (201, 162, 15)         # nível da barra (paradas abaixo da escolhida)
INK = (20, 22, 26)          # texto sobre o amarelo
GREEN = (88, 214, 110)
AMBER = (246, 168, 40)
RED = (242, 88, 84)
SLOT_VANILLA = 139          # cinza do interior do slot do generic_54 (#8B8B8B)
TILE_A = 166                # opacidade do poço (0.65)
TILE_T = (74, 79, 88)       # cor final do poço sobre o cinza do vanilla (opções)
TILE_INV = (124, 129, 138)  # poço do inventário, mais claro (itens escuros continuam legíveis)
TILE_SOMBRA = (23, 25, 29)  # bisel rebaixado: sombra em cima/esquerda
TILE_LUZ = (106, 112, 122)  # luz embaixo/direita
TRACK = (44, 48, 54)        # trilho vazio da barra
TRAY = (17, 20, 24)         # bandeja dos botões do AE2
TAB = (198, 198, 198)       # aba do inventário (cinza do AE2/vanilla)

# Estados da rede: glifo da fonte, texto do selo, cor, texto do cabeçalho
ESTADOS = {
    'ok': ('', 'Rede OK', GREEN, 'TERMINAL'),
    'fora': ('', 'Fora de alcance', AMBER, 'TERMINAL'),
    'sem': ('', 'Sem rede', RED, 'TERMINAL'),
    'mao': ('', 'Sem terminal', RED, 'CARD NA MÃO'),
}

# ---------------------------------------------------------------- layout (o mesmo de server_scripts/ammo_refill.js)
# Item do slot (c, r): x = 8 + 18c, y = 18 + 18r.
#   r0: c0 liga/desliga, c1 aviso, c2 autocraft (botões do AE2); c3..c8 selo do estado da rede
#   r1: Boxes (c3..c5: tudo, hotbar, arma)
#   r2: Recarga (c3..c6), r3: Encher (c3..c5), r4: Reserva (c3..c6); unidade em c7..c8
#   r5: Calibres (c3..c8)
#   embaixo: cópia do inventário (3 linhas + hotbar)
MODOS = ['tudo', 'hotbar', 'arma']
SLIDERS = [  # (linha, rótulo, prefixo do item, valores, rótulos das paradas, unidade)
    (2, 'Recarga', 't', [10, 25, 50, 75], ['10', '25', '50', '75'], '% box'),
    (3, 'Encher', 'f', [50, 75, 100], ['50', '75', '100'], '% box'),
    (4, 'Reserva', 'r', [0, 64, 256, 1024], ['0', '64', '256', '1k'], 'balas'),
]
LINHAS = {1: 'Boxes', 2: 'Recarga', 3: 'Encher', 4: 'Reserva', 5: 'Calibres'}

# Itens só de interface (startup_scripts/ammo_refill.js registra a mesma lista)
UI_ITENS = (['ar_vazio', 'ar_power_on', 'ar_power_off', 'ar_aviso_on', 'ar_aviso_off', 'ar_craft_on', 'ar_craft_off']
            + ['ar_modo_' + m for m in MODOS]
            + ['ar_sel_%s%d' % (p, v) for (_, _, p, vals, _, _) in SLIDERS for v in vals]
            + ['ar_nivel', 'ar_livre'])

# ---------------------------------------------------------------- fonte condensada dos números das paradas (4x7)
DIG = {
    '0': ['.##.', '#..#', '#..#', '#..#', '#..#', '#..#', '.##.'],
    '1': ['.#.', '##.', '.#.', '.#.', '.#.', '.#.', '###'],
    '2': ['.##.', '#..#', '...#', '..#.', '.#..', '#...', '####'],
    '4': ['..#.', '.##.', '#.#.', '#..#', '####', '...#', '...#'],
    '5': ['####', '#...', '###.', '...#', '...#', '#..#', '.##.'],
    '6': ['.##.', '#...', '#...', '###.', '#..#', '#..#', '.##.'],
    '7': ['####', '...#', '...#', '..#.', '.#..', '.#..', '.#..'],
    'k': ['#...', '#...', '#..#', '#.#.', '##..', '#.#.', '#..#'],
}


def dig_width(t):
    return sum(len(DIG[ch][0]) for ch in t) + len(t) - 1


def dig_text(px, x, y, t, col):
    for ch in t:
        g = DIG[ch]
        for r, row in enumerate(g):
            for c, v in enumerate(row):
                if v == '#':
                    px[x + c, y + r] = col + (255,)
        x += len(g[0]) + 1


# ---------------------------------------------------------------- ícones (pixel art)
MODO_ICONES = {  # 11x11, modos das Ammo Boxes
    'tudo': ['###.###.###', '#.#.#.#.#.#', '###.###.###', '...........', '###.###.###', '#.#.#.#.#.#', '###.###.###',
             '...........', '###.###.###', '###.###.###', '###.###.###'],
    'hotbar': ['###.###.###', '#.#.#.#.#.#', '###.###.###', '...........', '###.###.###', '#.#.#.#.#.#', '###.###.###',
               '...........', '###########', '###########', '###########'],
    'arma': ['...........', '...........', '#.........#', '###########', '###########', '###########', '.....######',
             '.....#..###', '......####.', '.......###.', '.......###.'],
}
SINO = ['....#....', '...###...', '..#####..', '..#####..', '..#####..', '.#######.', '.#######.', '#########', '....#....']


def put(px, x, y, rows, col, dim=None):
    for r, row in enumerate(rows):
        for c, v in enumerate(row):
            if v == '#':
                px[x + c, y + r] = (dim if (dim and r < len(rows) - 3) else col) + (255,)


def blend(a, b, t):
    return tuple(int(round(a[i] * t + b[i] * (1 - t))) for i in range(3))


def tile_rgba(alvo=TILE_T):
    a = TILE_A / 255
    return tuple(max(0, min(255, int(round((alvo[i] - (1 - a) * SLOT_VANILLA) / a)))) for i in range(3)) + (TILE_A,)


def slot_xy(c, r):
    return 8 + 18 * c, 18 + 18 * r


def inv_xy(i):
    """i: 0..35 como o inventário do jogador (0..8 hotbar)."""
    if i < 9:
        return 8 + 18 * i, 197
    return 8 + 18 * ((i - 9) % 9), 139 + 18 * ((i - 9) // 9)


# ---------------------------------------------------------------- fundo vanilla (o que o ChestScreen desenha embaixo)
def vanilla_chest():
    P.gui_textures()
    v = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    v.alpha_composite(P.GEN54.crop((0, 0, W, 125)), (0, 0))
    v.alpha_composite(P.GEN54.crop((0, 126, W, 222)), (0, 125))
    return v


def rrect(d, box, fill, r=1):
    x0, y0, x1, y1 = box
    d.rectangle([x0 + r, y0, x1 - r, y1], fill=fill)
    d.rectangle([x0, y0 + r, x1, y1 - r], fill=fill)


def tile(gui, x, y, alvo=TILE_T):
    """Poço 16x16 semitransparente em (x, y), com bisel rebaixado de 1px na moldura opaca em volta."""
    gui.paste(Image.new('RGBA', (16, 16), tile_rgba(alvo)), (x, y))
    d = ImageDraw.Draw(gui)
    d.line([x - 1, y - 1, x + 15, y - 1], fill=TILE_SOMBRA + (255,))
    d.line([x - 1, y - 1, x - 1, y + 15], fill=TILE_SOMBRA + (255,))
    d.line([x, y + 16, x + 16, y + 16], fill=TILE_LUZ + (255,))
    d.line([x + 16, y, x + 16, y + 16], fill=TILE_LUZ + (255,))


def background(estado):
    glyph, selo, cor, cab = ESTADOS[estado]
    van = vanilla_chest()
    gui = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(gui)
    # painel: cantos arredondados, mas cobrindo tudo o que o vanilla desenha
    rrect(d, (0, 0, W - 1, H - 2), EDGE + (255,), 2)
    rrect(d, (1, 1, W - 2, H - 3), PANEL + (255,), 1)
    d.line([2, 1, W - 3, 1], fill=RIM + (255,))
    d.line([1, 2, 1, H - 4], fill=RIM + (255,))
    va = van.split()[3]
    ga = gui.split()[3]
    for yy in range(H):
        for xx in range(W):
            if va.getpixel((xx, yy)) > 0 and ga.getpixel((xx, yy)) == 0:
                gui.putpixel((xx, yy), EDGE + (255,))
    px = gui.load()

    # cabeçalho
    d.rectangle([7, 4, 8, 12], fill=Y + (255,))
    P.mc_text(gui, 12, 5, 'AMMO REFILL', TXT, shadow=False, s=1)
    P.mc_text(gui, W - 8 - (P.mc_width(cab) - 1), 5, cab, TXT2, shadow=False, s=1)
    d.line([4, 15, W - 5, 15], fill=LINE + (255,))

    # r0: moldura escura dos botões do AE2 e selo do estado
    d.rectangle([5, 16, 60, 34], fill=TRAY + (255,), outline=EDGE + (255,))
    bx0, by0, bx1, by1 = 62, 19, W - 8, 32
    rrect(d, (bx0, by0, bx1, by1), blend(cor, CARD, 0.55) + (255,), 2)
    rrect(d, (bx0 + 1, by0 + 1, bx1 - 1, by1 - 1), blend(cor, CARD, 0.13) + (255,), 1)
    tw = P.mc_width(selo) - 1
    dx = (bx0 + bx1 + 1) // 2 - (tw + 8) // 2
    rrect(d, (dx, 23, dx + 4, 27), cor + (255,), 1)
    P.mc_text(gui, dx + 8, 22, selo, cor, shadow=False, s=1)

    # cartão das opções (r1..r5)
    cx0, cy0, cx1, cy1 = 4, 35, W - 5, 124
    rrect(d, (cx0, cy0, cx1, cy1), CARD_B + (255,), 2)
    rrect(d, (cx0 + 1, cy0 + 1, cx1 - 1, cy1 - 1), CARD + (255,), 1)
    for r in range(2, 6):
        yy = 17 + 18 * r
        d.line([cx0 + 4, yy, cx1 - 4, yy], fill=LINE + (255,))
    for r, nome in LINHAS.items():
        x, y = 9, 18 + 18 * r
        P.mc_text(gui, x + 1, y + 4, nome, LAB, shadow=False, s=1)
    # Boxes: 3 poços com o ícone apagado (o escolhido é o item ar_modo_*, amarelo)
    for k, m in enumerate(MODOS):
        x, y = slot_xy(3 + k, 1)
        tile(gui, x, y)
        put(px, x + 2, y + 2, MODO_ICONES[m], NUM, dim=(110, 116, 126) if m == 'hotbar' else None)
    # barras: poço com o número da parada em cima e o trilho embaixo
    for (r, _, _, vals, tags, uni) in SLIDERS:
        for k, t in enumerate(tags):
            x, y = slot_xy(3 + k, r)
            tile(gui, x, y)
            dig_text(px, x + (16 - dig_width(t) + 1) // 2, y + 2, t, NUM)
            d.rectangle([x + 2, y + 12, x + 13, y + 13], fill=TRACK + (255,))
        for k in range(len(tags), 4):  # linha com menos paradas: só o trilho, sem poço (fim da escala)
            x, y = slot_xy(3 + k, r)
            d.rectangle([x + 2, y + 12, x + 13, y + 13], fill=TRACK + (255,))
        P.mc_text(gui, slot_xy(7, r)[0] + 1, slot_xy(7, r)[1] + 4, uni, TXT2, shadow=False, s=1)
    # calibres: 6 poços
    for k in range(6):
        x, y = slot_xy(3 + k, 5)
        tile(gui, x, y)

    # inventário: aba amarela atrás do rótulo do vanilla ("Inventário" em 0x404040 em (8, 128)) e a dica
    tab = max(P.mc_width('Inventário'), P.mc_width('Inventory')) + 8
    rrect(d, (4, 126, 4 + tab, 137), TAB + (255,), 1)
    d.rectangle([4, 126, 5, 137], fill=Y + (255,))
    d.line([4 + tab, 137, W - 5, 137], fill=LINE + (255,))
    P.mc_text(gui, 4 + tab + 5, 128, 'clique: + calibre', TXT2, shadow=False, s=1)
    for i in range(36):
        x, y = inv_xy(i)
        tile(gui, x, y, TILE_INV)
    return gui


# ---------------------------------------------------------------- itens da interface (16x16)
def ae2_states():
    return P.tex(P.AE2, 'assets/ae2/textures/guis/states.png')


def ae2_button(icon=None, off=False):
    """Botão de toolbar do AE2. Desligado = ícone apagado (50% para o cinza do botão) + anel "proibido" 9x9 no canto."""
    st = ae2_states()
    b = st.crop((240, 240, 256, 256)).copy()
    if icon is not None:
        ic = icon.copy()
        if off:
            px = ic.load()
            for yy in range(16):
                for xx in range(16):
                    r, g, bb, a = px[xx, yy]
                    if a:
                        px[xx, yy] = ((r + 139) // 2, (g + 139) // 2, (bb + 139) // 2, a)
        b.alpha_composite(ic)
    if off:
        px = b.load()
        ring = ['..#####..', '.##...##.', '###....##', '#.##....#', '#..##...#', '#...##..#', '##....###', '.##...##.', '..#####..']
        for r, row in enumerate(ring):
            for c, v in enumerate(row):
                if v == '#':
                    px[7 + c, 7 + r] = (230, 46, 36, 255)
    return b


def contorno(icon, cor=(42, 42, 42, 255)):
    """Contorno de 1px em volta do ícone (destaca do fundo cinza do botão)."""
    out = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    src = icon.load()
    px = out.load()
    for yy in range(16):
        for xx in range(16):
            if src[xx, yy][3] == 0 and any(0 <= xx + ox < 16 and 0 <= yy + oy < 16 and src[xx + ox, yy + oy][3] > 0
                                           for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1))):
                px[xx, yy] = cor
    out.alpha_composite(icon)
    return out


def sino():
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    px = im.load()
    # contorno escuro como os ícones do AE2
    for r, row in enumerate(SINO):
        for c, v in enumerate(row):
            if v == '#':
                for ox, oy in ((-1, 0), (1, 0), (0, -1), (0, 1)):
                    xx, yy = 3 + c + ox, 3 + r + oy
                    if px[xx, yy][3] == 0:
                        px[xx, yy] = (40, 32, 12, 255)
    for r, row in enumerate(SINO):
        for c, v in enumerate(row):
            if v == '#':
                px[3 + c, 3 + r] = ((250, 214, 90, 255) if c < 4 and r < 7 else (214, 160, 30, 255))
    return im


def chip(fill):
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    rrect(ImageDraw.Draw(im), (0, 0, 15, 15), fill + (255,), 1)
    return im


def ui_items():
    st = ae2_states()
    it = {'ar_vazio': Image.new('RGBA', (16, 16), (0, 0, 0, 0))}
    it['ar_power_on'] = P.ae2_toggle(True)
    it['ar_power_off'] = P.ae2_toggle(False)
    it['ar_aviso_on'] = ae2_button(sino())
    it['ar_aviso_off'] = ae2_button(sino(), off=True)
    hammer = contorno(st.crop((48, 16, 64, 32)))
    it['ar_craft_on'] = ae2_button(hammer)
    it['ar_craft_off'] = ae2_button(hammer, off=True)
    for m in MODOS:
        im = chip(Y)
        put(im.load(), 2, 2, MODO_ICONES[m], INK, dim=(150, 118, 14) if m == 'hotbar' else None)
        it['ar_modo_' + m] = im
    for (_, _, p, vals, tags, _) in SLIDERS:
        for v, t in zip(vals, tags):
            im = chip(Y)
            dig_text(im.load(), (16 - dig_width(t) + 1) // 2, 4, t, INK)
            it['ar_sel_%s%d' % (p, v)] = im
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    ImageDraw.Draw(im).rectangle([2, 12, 13, 13], fill=YD + (255,))
    it['ar_nivel'] = im
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    dd = ImageDraw.Draw(im)
    dd.rectangle([1, 1, 14, 14], outline=(106, 112, 122, 255))
    dd.line([7, 5, 7, 9], fill=(138, 144, 154, 255))
    dd.line([5, 7, 9, 7], fill=(138, 144, 154, 255))
    it['ar_livre'] = im
    assert sorted(it) == sorted(UI_ITENS), set(it) ^ set(UI_ITENS)
    return it


def font_json():
    prov = [{'type': 'space', 'advances': {'': -8}}]
    for est, (ch, _, _, _) in ESTADOS.items():
        prov.append({'type': 'bitmap', 'file': 'kubejs:font/ammo_refill_gui_%s.png' % est, 'height': H, 'ascent': 13, 'chars': [ch]})
    return {'providers': prov}


def main():
    os.makedirs(TEX_ITEM, exist_ok=True)
    os.makedirs(TEX_FONT, exist_ok=True)
    P.card_icon().save(os.path.join(TEX_ITEM, 'ammo_refill_card.png'))
    for f in os.listdir(TEX_ITEM):  # itens de interface antigos
        if f.startswith('ar_') and f.endswith('.png'):
            os.remove(os.path.join(TEX_ITEM, f))
    for k, im in ui_items().items():
        im.save(os.path.join(TEX_ITEM, k + '.png'))
    old = os.path.join(TEX_FONT, 'ammo_refill_gui.png')
    if os.path.exists(old):
        os.remove(old)
    for est in ESTADOS:
        background(est).save(os.path.join(TEX_FONT, 'ammo_refill_gui_%s.png' % est))
    with open(FONT_JSON, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(font_json(), f, indent=2)
        f.write('\n')
    print('ok', len(UI_ITENS), 'itens')


if __name__ == '__main__':
    main()
