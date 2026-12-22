# Prévias da HUD moderna do Ammo Refill Card (antes x depois). Só para revisão; não entra no pack.
# Uso: python scripts/preview_hud_moderna.py [pasta-de-saida]     (precisa de Pillow e do git)
# Simula a composição do cliente (AbstractContainerScreen do 1.20.1): fundo do baú do vanilla -> itens (escrevem
# profundidade) -> realce do mouse -> título (glifo do fundo, só onde não há item) -> rótulo "Inventário" -> tooltip.
# "Antes" usa as texturas do commit BEFORE (PR #9); "Depois" usa scripts/gen_ammo_refill_art.py.
import io
import os
import subprocess
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
OUT = sys.argv[1] if len(sys.argv) > 1 else None
sys.argv = sys.argv[:1]
import preview_ammo_refill as P  # noqa: E402
import gen_ammo_refill_art as G  # noqa: E402

OUT = OUT or os.path.join(P.ROOT, 'dist', 'preview-ammo-refill', 'hud-moderna')
os.makedirs(OUT, exist_ok=True)
BEFORE = 'b1e5507'
OLD = 'pack/kubejs/assets/kubejs/textures/'


def git_png(path):
    raw = subprocess.check_output(['git', '-C', P.ROOT, 'show', BEFORE + ':' + OLD + path])
    return Image.open(io.BytesIO(raw)).convert('RGBA')


def icon16(im):
    if im.size == (16, 16):
        return im
    return im.resize((16, 16), Image.LANCZOS if im.width > 16 else Image.NEAREST)


# ---------------------------------------------------------------- composição
def count_layer(layer, x, y, n):
    t = str(n)
    P.mc_text(layer, x + 17 - P.mc_width(t), y + 9, t, (255, 255, 255), shadow=True, s=1)


def compose(glyph, top, inv, hover=None):
    """top: {(c, r): img}; inv: {i: (img, n)}; hover: ('top', c, r) | ('inv', i). Devolve 176x222."""
    base = G.vanilla_chest()
    items = Image.new('RGBA', (G.W, G.H), (0, 0, 0, 0))
    for (c, r), im in top.items():
        items.alpha_composite(icon16(im), G.slot_xy(c, r))
    for i, (im, n) in inv.items():
        x, y = G.inv_xy(i)
        items.alpha_composite(icon16(im), (x, y))
        if n and n > 1:
            count_layer(items, x, y, n)
    base.alpha_composite(items)
    if hover:
        x, y = G.slot_xy(hover[1], hover[2]) if hover[0] == 'top' else G.inv_xy(hover[1])
        base.alpha_composite(Image.new('RGBA', (16, 16), (255, 255, 255, 128)), (x, y))
    # título: o shader do texto descarta alfa < 0.1; o teste de profundidade some com ele onde há item
    g = glyph.copy()
    ga = g.split()[3].load()
    ia = items.split()[3].load()
    for yy in range(G.H):
        for xx in range(G.W):
            if ia[xx, yy] >= 26 or ga[xx, yy] < 26:
                ga[xx, yy] = 0
    g.putalpha(Image.frombytes('L', g.size, bytes(ga[x, y] for y in range(G.H) for x in range(G.W))))
    base.alpha_composite(g)
    P.mc_text(base, 8, 128, 'Inventário', (64, 64, 64), shadow=False, s=1)
    return base


def tooltip(img, x, y, lines, s):
    pad = 3 * s
    w = max(P.mc_width(t) for t, _ in lines) * s + 2 * pad + 2 * s
    h = (len(lines) * 10 + 2) * s + 2 * pad - 2 * s
    d = ImageDraw.Draw(img)
    bg = (16, 0, 16, 240)
    d.rectangle([x + s, y, x + w - s - 1, y + h - 1], fill=bg)
    d.rectangle([x, y + s, x + w - 1, y + h - s - 1], fill=bg)
    d.rectangle([x + s, y + s, x + w - s - 1, y + h - s - 1], outline=(80, 0, 255, 255), width=s)
    d.rectangle([x + 2 * s, y + 2 * s, x + w - 2 * s - 1, y + h - 2 * s - 1], outline=(40, 0, 127, 255), width=s)
    cy = y + pad
    for i, (t, col) in enumerate(lines):
        P.mc_text(img, x + pad, cy, t, col, shadow=True, s=s)
        cy += (12 if i == 0 else 10) * s


# ---------------------------------------------------------------- cenas
def amostras():
    P.gui_textures()
    a = lambda n: P.tex(P.TACZ, P.GP + 'textures/ammo/slot/%s.png' % n)  # noqa: E731
    gun = lambda n: P.tex(P.TACZ, P.GP + 'textures/gun/slot/%s.png' % n)  # noqa: E731
    return {
        '9mm': a('9mm'), '12g': a('12g'), '556': a('556x45'),
        'm4': gun('m4a1'), 'glock': gun('glock_17'),
        'box_d': P.ammo_box_icon('diamond', True, 16), 'box_g': P.ammo_box_icon('gold', True, 16),
        'box_i': P.ammo_box_icon('iron', False, 16),
        'bread': P.vtex('item/bread.png'), 'torch': P.vtex('block/torch.png'), 'apple': P.vtex('item/apple.png'),
        'iron': P.vtex('item/iron_ingot.png'), 'stick': P.vtex('item/stick.png'), 'bandage': P.vtex('item/paper.png'),
    }


def inventario(A):
    return {0: (A['m4'], 1), 1: (A['glock'], 1), 2: (A['box_d'], 1), 3: (A['box_g'], 1), 4: (A['9mm'], 64),
            5: (A['bread'], 12), 6: (A['torch'], 48), 8: (A['apple'], 5),
            9: (A['iron'], 23), 10: (A['556'], 40), 12: (A['box_i'], 1), 15: (A['stick'], 30), 20: (A['12g'], 18),
            27: (A['bandage'], 7)}


CFG = {'on': True, 'modo': 1, 'disparo': 25, 'encher': 100, 'reserva': 64, 'calibres': ['9mm', '12g'],
       'aviso': True, 'craft': False}


def tela_antes(A, cfg, estado='ok'):
    it = {(3, 0): git_png('item/ar_ligado.png' if cfg['on'] else 'item/ar_desligado.png'),
          (4, 0): P.vtex('item/item_frame.png'),
          (8, 0): git_png('item/ar_s_%s.png' % ('sem' if estado == 'mao' else estado))}
    vals = {1: ('t', cfg['disparo']), 2: ('f', cfg['encher']), 3: ('r', cfg['reserva'])}
    vazio = git_png('item/ar_botao.png')
    for r, (p, v) in vals.items():
        it[(3, r)] = vazio
        it[(4, r)] = git_png('item/ar_v_%s%d.png' % (p, v))
        it[(5, r)] = vazio
    for k in range(6):
        it[(3 + k, 4)] = A[cfg['calibres'][k]] if k < len(cfg['calibres']) else vazio
    it[(3, 5)] = P.vtex('item/bell.png') if cfg['aviso'] else P.vtex('item/gray_dye.png')
    it[(4, 5)] = P.tex(P.AE2, 'assets/ae2/textures/item/card_crafting.png') if cfg['craft'] else P.vtex('item/gray_dye.png')
    return compose(git_png('font/ammo_refill_gui.png'), it, inventario(A))


ITENS = None


def tela_depois(A, cfg, estado='ok', hover=None):
    global ITENS
    if ITENS is None:
        ITENS = G.ui_items()
    I = ITENS
    it = {(0, 0): I['ar_power_on' if cfg['on'] else 'ar_power_off'],
          (1, 0): I['ar_aviso_on' if cfg['aviso'] else 'ar_aviso_off'],
          (2, 0): I['ar_craft_on' if cfg['craft'] else 'ar_craft_off']}
    for c in range(3, 9):
        it[(c, 0)] = I['ar_vazio']
    for k, m in enumerate(G.MODOS):
        it[(3 + k, 1)] = I['ar_modo_' + m] if cfg['modo'] == k else I['ar_vazio']
    campo = {'t': 'disparo', 'f': 'encher', 'r': 'reserva'}
    for (r, _, p, vals, _, _) in G.SLIDERS:
        sel = vals.index(cfg[campo[p]])
        for k, v in enumerate(vals):
            it[(3 + k, r)] = I['ar_sel_%s%d' % (p, v)] if k == sel else (I['ar_nivel'] if k < sel else I['ar_vazio'])
    for k in range(6):
        it[(3 + k, 5)] = A[cfg['calibres'][k]] if k < len(cfg['calibres']) else I['ar_livre']
    return compose(G.background(estado), it, inventario(A), hover)


# ---------------------------------------------------------------- páginas
def label(d, x, y, t, font=None, fill=P.TXT):
    d.text((x, y), t, font=font or P.SANS_BS, fill=fill)


def antes_depois(A, s, nome):
    antes = tela_antes(A, CFG)
    depois = tela_depois(A, CFG, hover=('top', 5, 2))
    gw, gh = G.W * s, G.H * s
    pad = 40
    tip_w = 240 * s + 40
    W_ = pad * 3 + gw * 2 + tip_w
    H_ = gh + 150
    im = P.page(W_, H_, 'Ammo Refill Card — HUD moderna, GUI Scale %d' % s,
                'Antes (PR #9) à esquerda, depois à direita. Mesma configuração; no depois o mouse está sobre a parada 50 da Recarga (tooltip afastado para não cobrir a tela).')
    d = ImageDraw.Draw(im)
    y0 = 120
    label(d, pad, y0 - 34, 'Antes')
    label(d, pad * 2 + gw, y0 - 34, 'Depois', fill=P.ACC)
    im.alpha_composite(P.up(antes, s), (pad, y0))
    im.alpha_composite(P.up(depois, s), (pad * 2 + gw, y0))
    hx, hy = G.slot_xy(5, 2)
    tx, ty = pad * 2 + gw * 2 + 30, y0 + (hy - 12) * s
    d.line([pad * 2 + gw + (hx + 16) * s, y0 + (hy + 8) * s, tx, ty + 8 * s], fill=P.ACC, width=2)
    tooltip(im, tx, ty, [
        ('Recarregar abaixo de 50%', (255, 255, 85)),
        ('A box é recarregada quando cai abaixo', (170, 170, 170)),
        ('desta porcentagem da capacidade.', (170, 170, 170)),
        ('Clique: escolher', (85, 85, 85))], s)
    im.save(os.path.join(OUT, nome))
    return im


def estados(A, s=2):
    cenas = [
        ('Rede OK · tudo ligado', 'ok', dict(CFG, craft=True)),
        ('Fora de alcance · modo tudo', 'fora', dict(CFG, modo=0, disparo=10, encher=75, reserva=0)),
        ('Sem rede · desligado', 'sem', dict(CFG, on=False, aviso=False, modo=2, disparo=75, encher=50, reserva=1024,
                                              calibres=['9mm', '12g', '556'])),
        ('Card na mão (sem terminal)', 'mao', dict(CFG, calibres=[], reserva=256)),
    ]
    gw, gh = G.W * s, G.H * s
    pad = 30
    W_ = pad + (gw + pad) * 4
    im = P.page(W_, gh + 170, 'Ammo Refill Card — estados da HUD (GUI Scale %d)' % s,
                'Selo da rede no fundo (um glifo por estado), botões do AE2 ligados/desligados, barras e chips dos calibres.')
    d = ImageDraw.Draw(im)
    for k, (t, est, cfg) in enumerate(cenas):
        x = pad + k * (gw + pad)
        label(d, x, 92, t, font=P.SANS_S)
        hov = ('inv', 4) if k == 1 else (('top', 1, 0) if k == 2 else None)
        im.alpha_composite(P.up(tela_depois(A, cfg, est, hov), s), (x, 130))
    im.save(os.path.join(OUT, '03_estados.png'))


def itens_sheet():
    I = G.ui_items()
    Z = 6
    cols = 8
    rows = (len(G.UI_ITENS) + cols - 1) // cols
    im = P.page(cols * 170 + 40, rows * 150 + 120, 'Itens de interface (16x16, ampliados 6x)', 'Fundo cinza = interior do slot do vanilla.')
    d = ImageDraw.Draw(im)
    for i, k in enumerate(G.UI_ITENS):
        x, y = 30 + (i % cols) * 170, 100 + (i // cols) * 150
        bg = Image.new('RGBA', (16, 16), (139, 139, 139, 255))
        bg.alpha_composite(I[k])
        im.alpha_composite(bg.resize((16 * Z, 16 * Z), Image.NEAREST), (x + 30, y))
        d.text((x + 78, y + 104), k, font=P.SANS_S, fill=P.TXT2, anchor='ma')
    im.save(os.path.join(OUT, '04_itens.png'))


def main():
    A = amostras()
    antes_depois(A, 2, '01_antes_depois_gui2.png')
    antes_depois(A, 3, '02_antes_depois_gui3.png')
    estados(A, 2)
    itens_sheet()
    print('ok', OUT)


if __name__ == '__main__':
    main()
