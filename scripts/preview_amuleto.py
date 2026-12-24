# Prévia do Amuleto de Alerta (26.12.6.0): painel Caution / Noise / Light do Mob Senses antes x depois, e o item.
# Uso: python scripts/preview_amuleto.py <print.png> [pasta-de-saida]      (precisa de Pillow; print 1920x1009, GUI Scale 3)
# Gera em dist/preview-caution-charm/:
#   antes.png               o print do dono (26.12.5.0: o painel aparecia sempre)
#   depois_sem_amuleto.png  26.12.6.0 sem o amuleto: painel escondido (área remendada com o próprio print logo abaixo)
#   depois_com_amuleto.png  26.12.6.0 com o amuleto num slot de Amuleto do Curios: o mesmo painel em escala 0,6
#   antes_depois.png        os três lado a lado (50%)
#   amuleto.png             textura (16x16 ampliada), receita, os 2 slots de Amuleto e tooltip de um amuleto épico
# É uma projeção (o jogo não foi aberto): o painel é o mesmo desenho do preview_hud_ajustes.py (código do mod).
import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else None
sys.argv = sys.argv[:1]
import preview_ammo_refill as P  # noqa: E402

OUT = OUT or os.path.join(P.ROOT, 'dist', 'preview-caution-charm')
os.makedirs(OUT, exist_ok=True)
TEX = os.path.join(P.ROOT, 'pack', 'kubejs', 'assets', 'kubejs', 'textures', 'item', 'amuleto_alerta.png')
PAINEL = (24, 28, 414, 164)  # caixa do painel do Mob Senses no print (escala 0,6, GUI Scale 3)


def remenda(img, box, dy):
    x0, y0, x1, y1 = box
    img.paste(img.crop((x0, y0 + dy, x1, y1 + dy)), (x0, y0))


def rotulo(im, texto, cor):
    d = ImageDraw.Draw(im)
    w = d.textlength(texto, font=P.SANS_BS)
    d.rectangle([im.width // 2 - w // 2 - 14, im.height - 70, im.width // 2 + w // 2 + 14, im.height - 30], fill=(20, 20, 24, 215))
    d.text((im.width // 2, im.height - 50), texto, font=P.SANS_BS, fill=cor, anchor='mm')


def telas():
    antes = Image.open(SRC).convert('RGBA')
    sem = antes.copy()
    remenda(sem, PAINEL, 175)
    com = antes.copy()
    antes.save(os.path.join(OUT, 'antes.png'))
    sem.save(os.path.join(OUT, 'depois_sem_amuleto.png'))
    com.save(os.path.join(OUT, 'depois_com_amuleto.png'))
    W, H = antes.size
    w, h = W // 2, H // 2
    lado = Image.new('RGBA', (3 * w + 40, h + 70), P.BG_PAGE)
    d = ImageDraw.Draw(lado)
    for k, (titulo, im, cor) in enumerate([('26.12.5.0: painel sempre ligado', antes, P.TXT),
                                           ('26.12.6.0 sem o Amuleto de Alerta', sem, P.ACC),
                                           ('26.12.6.0 com o Amuleto equipado', com, P.ACC)]):
        d.text((10 + k * (w + 10), 14), titulo, font=P.SANS_BS, fill=cor)
        lado.alpha_composite(im.resize((w, h), Image.LANCZOS), (10 + k * (w + 10), 56))
    lado.save(os.path.join(OUT, 'antes_depois.png'))


def item():
    P.gui_textures()
    S = P.S
    tex = Image.open(TEX).convert('RGBA')
    ic = tex.resize((16 * S, 16 * S), Image.NEAREST)
    im = P.page(2060, 620, 'Amuleto de Alerta (kubejs:amuleto_alerta)',
                'Slot de Amuleto do Curios · liga o painel Caution / Noise / Light · afixos, sockets e gemas do Apotheosis')
    d = ImageDraw.Draw(im)
    # textura grande
    d.text((40, 110), 'Textura 16x16', font=P.SANS_BS, fill=P.TXT)
    im.alpha_composite(tex.resize((256, 256), Image.NEAREST), (40, 150))
    # receita (grade 3x3)
    d.text((340, 110), 'Receita (bancada)', font=P.SANS_BS, fill=P.TXT)
    grade = [None, 'linha', None, 'chapa', 'válvula', 'chapa', None, 'redstone', None]
    cores = {'linha': (220, 220, 220), 'chapa': (220, 130, 80), 'válvula': (255, 120, 100), 'redstone': (220, 40, 40)}
    for i, g in enumerate(grade):
        x, y = 340 + (i % 3) * 18 * S, 150 + (i // 3) * 18 * S
        P.draw_slot(im, x, y)
        if g:
            d.rectangle([x + 4 * S, y + 4 * S, x + 14 * S, y + 14 * S], fill=cores[g] + (255,))
    d.text((340 + 54 * S + 20, 150 + 22 * S), '→', font=P.SANS_B, fill=P.TXT)
    P.draw_slot(im, 340 + 54 * S + 70, 150 + 18 * S, ic)
    d.text((340, 150 + 54 * S + 14), '1 linha · 2 chapas de cobre (Create) · 1 válvula eletrônica · 1 redstone', font=P.SANS_S, fill=P.TXT2)
    d.text((340, 150 + 54 * S + 42), 'Capítulo 2 (Engrenagens), depois da quest "Válvula eletrônica"', font=P.SANS_S, fill=P.TXT2)
    # slots de amuleto
    d.text((40, 450), 'Curios: 2 slots de Amuleto (só 1 Amuleto de Alerta por jogador)', font=P.SANS_BS, fill=P.TXT)
    P.draw_slot(im, 40, 490, ic)
    P.draw_slot(im, 40 + 18 * S + 6, 490)
    d.text((40 + 36 * S + 30, 490 + 12), 'o 2º fica para o Potion Charm do Apotheosis ou o kit de primeiros socorros do LSO', font=P.SANS_S, fill=P.TXT2)
    # tooltip de um amuleto épico (maquete com os textos do jogo)
    roxo = (170, 0, 170)
    linhas = [('Amuleto de Alerta Abençoado do Ferro', roxo),
              ('Épico', roxo),
              ('Microfone, fotocélula e uma válvula: sente o que os zumbis sentem.', (170, 170, 170)),
              ('No slot de Amuleto (Curios): mostra o painel Caution / Noise / Light.', (85, 255, 255)),
              ('Encaixe vazio', (170, 170, 170)),
              ('', (0, 0, 0)),
              ('Quando usado como Amuleto:', (170, 170, 170)),
              ('+3 Vida Máxima', (85, 85, 255)),
              ('+2 Armadura', (85, 85, 255))]
    P.tooltip(im, 1000, 110, linhas)
    d.text((1000, 110 + 102 * S + 20), 'Maquete do tooltip (valores de exemplo de um épico da Mesa de Reforja).', font=P.SANS_S, fill=P.TXT2)
    im.save(os.path.join(OUT, 'amuleto.png'))


def main():
    telas()
    item()
    print('ok', OUT)


if __name__ == '__main__':
    main()
