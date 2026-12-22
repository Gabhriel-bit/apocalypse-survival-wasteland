# Texturas do Ammo Refill Card (26.12.5.0). Uso: python scripts/gen_ammo_refill_art.py   (precisa de Pillow)
# Reaproveita as peças de scripts/preview_ammo_refill.py (fonte do vanilla, painel do AE2, slot do baú) e grava em
# pack/kubejs/assets/kubejs/:
#   textures/item/ammo_refill_card.png   card 16x16 (Advanced Card do AE2 + cartucho e seta)
#   textures/font/ammo_refill_gui.png    fundo 176x222 da tela de configuração (glifo da fonte kubejs:ammo_refill)
#   textures/item/ar_*.png               itens só de interface: botão invisível, os valores (3x5 px) da tela e o botão
#                                        liga/desliga do AE2 (ar_ligado/ar_desligado: fundo e ícones VALID/INVALID de
#                                        ae2:textures/guis/states.png, texturas do AE2 sob CC BY-NC-SA 3.0)
# A tela é um baú do KubeJS de 6 linhas; o glifo cobre o fundo do baú e os itens ficam por cima (server_scripts/ammo_refill.js).
import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import preview_ammo_refill as P  # noqa: E402

ROOT = P.ROOT
ASSETS = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs')
TEX_ITEM = os.path.join(ASSETS, 'textures', 'item')
TEX_FONT = os.path.join(ASSETS, 'textures', 'font')
DARK = (64, 64, 64)

# Linhas da tela (mesma ordem de server_scripts/ammo_refill.js). Item do slot (c, r): x = 8 + 18c, y = 18 + 18r.
ROWS = ['Estado', 'Recarga', 'Encher', 'Reserva', 'Calibres', 'Sem bala']
HINT = {1: 'da box', 2: 'da box', 3: 'na rede'}

# fonte 3x5 dos valores
F35 = {
    '0': ['###', '#.#', '#.#', '#.#', '###'],
    '1': ['.#.', '##.', '.#.', '.#.', '###'],
    '2': ['##.', '..#', '.#.', '#..', '###'],
    '4': ['#.#', '#.#', '###', '..#', '..#'],
    '5': ['###', '#..', '##.', '..#', '##.'],
    '6': ['.##', '#..', '###', '#.#', '###'],
    '7': ['###', '..#', '.#.', '.#.', '.#.'],
    '%': ['#.#', '..#', '.#.', '#..', '#.#'],
    '<': ['..#', '.#.', '#..', '.#.', '..#'],
    'O': ['###', '#.#', '#.#', '#.#', '###'],
    'K': ['#.#', '#.#', '##.', '#.#', '#.#'],
    'F': ['###', '#..', '##.', '#..', '#..'],
    'R': ['##.', '#.#', '##.', '#.#', '#.#'],
    'A': ['.#.', '#.#', '###', '#.#', '#.#'],
    '-': ['...', '...', '###', '...', '...'],
}

# id do item -> (texto, cor)
VALORES = {
    'ar_v_t10': ('<10%', DARK), 'ar_v_t25': ('<25%', DARK), 'ar_v_t50': ('<50%', DARK), 'ar_v_t75': ('<75%', DARK),
    'ar_v_f50': ('50%', DARK), 'ar_v_f75': ('75%', DARK), 'ar_v_f100': ('100%', DARK),
    'ar_v_r0': ('0', DARK), 'ar_v_r64': ('64', DARK), 'ar_v_r256': ('256', DARK), 'ar_v_r1024': ('1024', DARK),
    'ar_s_ok': ('OK', (30, 120, 30)), 'ar_s_fora': ('FORA', (170, 30, 30)), 'ar_s_sem': ('--', (170, 30, 30)),
}


def glyph_item(text, color):
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    px = im.load()
    w = len(text) * 4 - 1
    x0 = (16 - w + 1) // 2
    for k, ch in enumerate(text):
        for r, row in enumerate(F35[ch]):
            for c, v in enumerate(row):
                if v == '#':
                    px[x0 + k * 4 + c, 6 + r] = color + (255,)
    return im


def slot_xy(c, r):
    return 8 + 18 * c - 1, 18 + 18 * r - 1


def gui_background():
    P.gui_textures()
    W, H = 176, 222
    gui = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    gui.alpha_composite(P.panel(W, H), (0, 0))
    d = ImageDraw.Draw(gui)
    slot = P.slot_img()
    wid = P.vtex('gui/widgets.png').crop((0, 66, 200, 86))
    btn = P.nine(wid, (0, 0, 200, 20), 16, 16, 3)

    def frame(c, r):
        gui.alpha_composite(slot, slot_xy(c, r))

    def botao(c, r, sinal):
        x, y = slot_xy(c, r)
        gui.alpha_composite(btn, (x + 1, y + 1))
        cx, cy = x + 9, y + 9
        d.rectangle([cx - 3, cy - 1, cx + 2, cy], fill=(255, 255, 255, 255))
        if sinal == '+':
            d.rectangle([cx - 1, cy - 3, cx, cy + 2], fill=(255, 255, 255, 255))

    P.mc_text(gui, 8, 6, 'Ammo Refill Card', DARK, shadow=False, s=1)
    d.rectangle([7, 15, 168, 15], fill=(139, 139, 139, 255))
    for r, lab in enumerate(ROWS):
        P.mc_text(gui, 8, 18 + 18 * r + 4, lab, DARK, shadow=False, s=1)
    # Estado: liga/desliga, modo
    frame(4, 0)  # (3, 0) é o botão liga/desliga do AE2 (item ar_ligado/ar_desligado), sem moldura de slot
    P.mc_text(gui, 116 + 2, 18 + 4, 'Rede', DARK, shadow=False, s=1)  # estado da rede = item em (8, 0)
    # Recarga, Encher, Reserva: [-] valor [+] dica
    for r in (1, 2, 3):
        botao(3, r, '-')
        botao(5, r, '+')
        P.mc_text(gui, 116 + 2, 18 + 18 * r + 4, HINT[r], DARK, shadow=False, s=1)
    # Calibres: 6 slots
    for c in range(3, 9):
        frame(c, 4)
    # Sem bala: aviso, autocraft
    frame(3, 5)
    frame(4, 5)
    P.mc_text(gui, 98 + 2, 18 + 18 * 5 + 4, 'aviso, craft', DARK, shadow=False, s=1)
    # inventário do jogador (cópia só para escolher calibres): 3 linhas + hotbar, como no baú de 6 linhas
    for r in range(3):
        for c in range(9):
            gui.alpha_composite(slot, (7 + 18 * c, 139 - 1 + 18 * r))
    for c in range(9):
        gui.alpha_composite(slot, (7 + 18 * c, 197 - 1))
    return gui


def main():
    os.makedirs(TEX_ITEM, exist_ok=True)
    os.makedirs(TEX_FONT, exist_ok=True)
    P.card_icon().save(os.path.join(TEX_ITEM, 'ammo_refill_card.png'))
    Image.new('RGBA', (16, 16), (0, 0, 0, 0)).save(os.path.join(TEX_ITEM, 'ar_botao.png'))
    P.ae2_toggle(True).save(os.path.join(TEX_ITEM, 'ar_ligado.png'))
    P.ae2_toggle(False).save(os.path.join(TEX_ITEM, 'ar_desligado.png'))
    for k, (t, col) in VALORES.items():
        glyph_item(t, col).save(os.path.join(TEX_ITEM, k + '.png'))
    gui_background().save(os.path.join(TEX_FONT, 'ammo_refill_gui.png'))
    print('ok')


if __name__ == '__main__':
    main()
