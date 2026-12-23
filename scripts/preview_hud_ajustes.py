# Projeção dos ajustes de HUD (26.12.5.0): antes x depois na resolução do print do dono (1920x1009, GUI Scale 3).
# Uso: python scripts/preview_hud_ajustes.py <print.png> [pasta-de-saida]      (precisa de Pillow)
# Gera em dist/preview-hud/:
#   antes.png, depois.png        tela inteira (o "depois" é o print com os HUDs antigos cobertos e os novos desenhados)
#   antes_depois.png             os dois lado a lado (50%)
#   detalhe.png                  recortes ampliados 2x dos dois cantos
# É uma projeção: o fundo onde ficavam os HUDs antigos é remendado com um pedaço do próprio print logo abaixo.
#   - HUD "Apocalypse Survival": Painter do KubeJS em escala 0,7 (server_scripts/hud_dias.js), mesmas linhas e cores,
#     + "Dificuldade" do Improved Mobs; sem os números vermelhos do scoreboard.
#   - Mob Senses: o painel do próprio mod (desenho refeito aqui a partir do código do mod) em escala 0,6
#     (startup_scripts/mob_senses_hud.js); o contador "Difficulty" do Improved Mobs desligado.
import os
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SRC = sys.argv[1]
OUT = sys.argv[2] if len(sys.argv) > 2 else None
sys.argv = sys.argv[:1]
import preview_ammo_refill as P  # noqa: E402

OUT = OUT or os.path.join(P.ROOT, 'dist', 'preview-hud')
os.makedirs(OUT, exist_ok=True)
GS = 3            # GUI Scale do print
HUD_ESCALA = 0.7  # hud_dias.js
MS_ESCALA = 0.6   # mob_senses_hud.js

MC = {'0': 0x000000, '1': 0x0000AA, '2': 0x00AA00, '3': 0x00AAAA, '4': 0xAA0000, '5': 0xAA00AA, '6': 0xFFAA00, '7': 0xAAAAAA,
      '8': 0x555555, '9': 0x5555FF, 'a': 0x55FF55, 'b': 0x55FFFF, 'c': 0xFF5555, 'd': 0xFF55FF, 'e': 0xFFFF55, 'f': 0xFFFFFF}


def argb(v):
    v &= 0xFFFFFFFF
    return ((v >> 16) & 255, (v >> 8) & 255, v & 255, (v >> 24) & 255)


def rgb(h):
    return ((h >> 16) & 255, (h >> 8) & 255, h & 255)


def fmt_text(img, x, y, s, shadow=False):
    """Texto com códigos § (cor e negrito), 1 px de GUI = 1 px da imagem. Devolve a largura."""
    cor, bold, cx = (255, 255, 255), False, x
    i = 0
    while i < len(s):
        c = s[i]
        if c == '§' and i + 1 < len(s):
            f = s[i + 1].lower()
            if f in MC:
                cor, bold = rgb(MC[f]), False
            elif f == 'l':
                bold = True
            i += 2
            continue
        if c == '☣':  # fora da fonte ascii: desenho simples 8x8 no lugar do glifo do unifont
            d = ImageDraw.Draw(img)
            d.ellipse([cx, y, cx + 7, y + 7], outline=cor + (255,))
            d.point([(cx + 3, y + 3), (cx + 4, y + 3), (cx + 3, y + 4), (cx + 4, y + 4)], fill=cor + (255,))
            w = 9
        else:
            P.mc_text(img, cx, y, c, cor, shadow=shadow, s=1)
            if bold:
                P.mc_text(img, cx + 1, y, c, cor, shadow=False, s=1)
            w = 4 if c == ' ' else P.mc_width(c)
        cx += w + (1 if bold else 0)
        i += 1
    return cx - x


def escala(im, f):
    """Desenho em pixels de GUI -> pixels da tela com escala f (GUI Scale x escala do pose), vizinho mais próximo."""
    return im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.NEAREST)


# ---------------------------------------------------------------- HUD "Apocalypse Survival" (Painter)
LINHAS = ['§c§l☣ Apocalypse Survival', '§eDia §f0', '§cPróxima horda: §fdia 7', '§7Zumbis: §f+0% vida +0% dano',
          '§6Dificuldade: §f0.0', '§dTier 1 Refúgio §7(sorte +0)']


def hud_painel():
    """Camada em pixels de texto (antes da escala 0,7): fundo + linhas, como hud_dias.js."""
    larg = max(fmt_text(Image.new('RGBA', (400, 12)), 0, 0, l) for l in LINHAS)
    w_txt, lh = larg, 10
    im = Image.new('RGBA', (w_txt + 6, len(LINHAS) * lh + 5), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, im.width - 1, im.height - 1], fill=(0, 0, 0, 0x4C))
    d.rectangle([0, 0, im.width - 1, lh + 1], fill=(0, 0, 0, 0x4C + 0x33 * (255 - 0x4C) // 255))
    for k, l in enumerate(LINHAS):
        fmt_text(im, 3, 3 + k * lh, l)
    return im


# ---------------------------------------------------------------- painel do Mob Senses (StealthHudOverlay.drawTacticalHud)
EYE_CAUTION = ['.........', '..#####..', '.#.....#.', '#..o*o..#', '.#.....#.', '..#####..', '.........']


def ms_painel(noise=0, light=60):
    w, h = 126, 43
    im = Image.new('RGBA', (w + 2, h + 2), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ox, oy = 1, 1

    def fill(x0, y0, x1, y1, c):
        lay = Image.new('RGBA', im.size, (0, 0, 0, 0))
        ImageDraw.Draw(lay).rectangle([ox + x0, oy + y0, ox + x1 - 1, oy + y1 - 1], fill=argb(c))
        im.alpha_composite(lay)

    caution = -278748
    fill(0, -1, w, 0, -869912510)
    fill(0, h, w, h + 1, -869912510)
    fill(-1, 0, 0, h, -869912510)
    fill(w, 0, w + 1, h, -869912510)
    fill(0, 0, w, h, -871558887)
    fill(2, 0, w, 1, 587202559)
    fill(0, 0, 2, h, caution)
    for r, line in enumerate(EYE_CAUTION):
        for c, ch in enumerate(line):
            if ch != '.':
                fill(6 + c, 5 + r, 7 + c, 6 + r, -278748 if ch in '#*' else -2525434)
    P.mc_text(im, ox + 18, oy + 5, 'Caution', argb(caution)[:3], shadow=True, s=1)
    fill(6, 16, w - 5, 17, 1143616840)
    for k, (nome, pct, top, bot) in enumerate([('Noise', noise, -13315175, -15681151), ('Light', light, -340971, -3503612)]):
        y = 19 + k * 11
        P.mc_text(im, ox + 7, oy + y, nome, argb(-5194031)[:3], shadow=True, s=1)
        bx, by, bw, bh = 7 + 32, y + 2, max(28, (w - 13) - 32), 5
        fill(bx - 1, by - 1, bx + bw + 1, by + bh + 1, 1711868946)
        fill(bx, by, bx + bw, by + bh, -15262165)
        for t in (0.3, 0.65):
            tx = bx + round(bw * t)
            fill(tx, by, tx + 1, by + bh, 1716938110)
        fw = round(pct / 100 * bw)
        if fw > 0:
            fill(bx, by, bx + fw, by + bh - 2, top)
            fill(bx, by + bh - 2, bx + fw, by + bh, bot)
    return im


def remenda(img, box, dy):
    """Cobre box com o pedaço do próprio print dy pixels abaixo (projeção)."""
    x0, y0, x1, y1 = box
    img.paste(img.crop((x0, y0 + dy, x1, y1 + dy)), (x0, y0))


def main():
    antes = Image.open(SRC).convert('RGBA')
    W, H = antes.size
    gw, gh = W // GS, H // GS
    depois = antes.copy()
    remenda(depois, (1474, 398, W, 545), 150)     # sidebar do scoreboard
    remenda(depois, (14, 18, 418, 168), 160)      # Difficulty + painel do Mob Senses
    # Mob Senses: posição (10, 10) em GUI, escala 0,6 -> (6, 6)
    ms = escala(ms_painel(), GS * MS_ESCALA)
    depois.alpha_composite(ms, (round((10 - 1) * MS_ESCALA * GS), round((10 - 1) * MS_ESCALA * GS)))
    # HUD Apocalypse Survival: alinhado à direita (x = -1 do fundo), y = 0,40 x altura da GUI
    hud = escala(hud_painel(), GS * HUD_ESCALA)
    depois.alpha_composite(hud, (W - GS - hud.width, round(gh * 0.40) * GS))
    antes.save(os.path.join(OUT, 'antes.png'))
    depois.save(os.path.join(OUT, 'depois.png'))
    # lado a lado
    lado = Image.new('RGBA', (W + 30, H // 2 + 60), (30, 31, 34, 255))
    d = ImageDraw.Draw(lado)
    d.text((10, 12), 'Antes (print do dono, GUI Scale 3)', font=P.SANS_BS, fill=P.TXT)
    d.text((W // 2 + 20, 12), 'Depois (projeção)', font=P.SANS_BS, fill=P.ACC)
    lado.alpha_composite(antes.resize((W // 2, H // 2), Image.LANCZOS), (10, 50))
    lado.alpha_composite(depois.resize((W // 2, H // 2), Image.LANCZOS), (W // 2 + 20, 50))
    lado.save(os.path.join(OUT, 'antes_depois.png'))
    # detalhe 2x dos cantos
    cantos = [(0, 0, 440, 175), (1440, 330, W, 560)]
    det = Image.new('RGBA', (2 * 480 * 2 + 60, 2 * 230 * 2 + 90), (30, 31, 34, 255))
    d = ImageDraw.Draw(det)
    for k, (nome, im) in enumerate([('Antes', antes), ('Depois', depois)]):
        d.text((20 + k * (960 + 20), 10), nome, font=P.SANS_BS, fill=P.ACC if k else P.TXT)
        y = 50
        for c in cantos:
            cr = im.crop(c)
            cr = cr.resize((cr.width * 2, cr.height * 2), Image.NEAREST)
            det.alpha_composite(cr, (20 + k * (960 + 20), y))
            y += cr.height + 20
    det.save(os.path.join(OUT, 'detalhe.png'))
    print('ok', OUT)


if __name__ == '__main__':
    main()
