"""Gera o logo do menu principal no resource pack "Apocalypse Survival - Ambiente" (item 231, fase A).

Uso:  python scripts/gen_logo.py            (precisa do Pillow; sem -I se o Pillow estiver no site do usuário)
      python scripts/gen_logo.py --preview  (também grava test/logo-preview.png com o logo sobre fundo escuro)

Saídas:
  .../assets/minecraft/textures/gui/title/minecraft.png   1024x256 (layout 256x64 do 1.20.1; só as 44 linhas de
                                                           cima aparecem, ou seja, 176 px nesta escala)
  .../assets/minecraft/textures/gui/title/minceraft.png   o mesmo (easter egg do vanilla)
  .../assets/minecraft/textures/gui/title/edition.png     512x64 transparente (tira o "Java Edition")

O Ambiente fica acima do LAST DAYS na ordem dos packs, então este logo vence o dele (que sai achatado no 1.20.1,
porque segue o layout da 1.19). Fonte de pixel própria, 5x7, desenhada aqui: nada copiado de outro pack.
"""
import os
import random
import sys

from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RP = os.path.join(ROOT, 'pack', 'resourcepacks', 'Apocalypse Survival - Ambiente')
DEST = os.path.join(RP, 'assets', 'minecraft', 'textures', 'gui', 'title')

W, H = 1024, 256
VISIVEL = 176  # 44 linhas do layout x 4

FONTE = {
    'A': ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
    'P': ['####.', '#...#', '#...#', '####.', '#....', '#....', '#....'],
    'O': ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'C': ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
    'L': ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
    'Y': ['#...#', '#...#', '.#.#.', '..#..', '..#..', '..#..', '..#..'],
    'S': ['.####', '#....', '#....', '.###.', '....#', '....#', '####.'],
    'E': ['#####', '#....', '#....', '####.', '#....', '#....', '#####'],
    'U': ['#...#', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'],
    'R': ['####.', '#...#', '#...#', '####.', '#.#..', '#..#.', '#...#'],
    'V': ['#...#', '#...#', '#...#', '#...#', '.#.#.', '.#.#.', '..#..'],
    'I': ['#####', '..#..', '..#..', '..#..', '..#..', '..#..', '#####'],
}


def celulas(texto):
    """Lista de (coluna, linha) cheias do texto na fonte 5x7, com 1 coluna entre letras."""
    out = []
    x = 0
    for ch in texto:
        g = FONTE[ch]
        for r, linha in enumerate(g):
            for c, v in enumerate(linha):
                if v == '#':
                    out.append((x + c, r))
        x += 6
    return out, x - 1


def mistura(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def desenha_linha(img, texto, y0, cel, topo, base, rnd, sangue=False):
    d = ImageDraw.Draw(img)
    cels, largura = celulas(texto)
    x0 = (W - largura * cel) // 2
    cheias = set(cels)
    # sombra deslocada e contorno
    for (c, r) in cels:
        x, y = x0 + c * cel, y0 + r * cel
        d.rectangle([x + cel // 3, y + cel // 3, x + cel - 1 + cel // 3, y + cel - 1 + cel // 3], fill=(0, 0, 0, 200))
    for (c, r) in cels:
        x, y = x0 + c * cel, y0 + r * cel
        d.rectangle([x - 3, y - 3, x + cel + 2, y + cel + 2], fill=(12, 8, 8, 255))
    for (c, r) in cels:
        x, y = x0 + c * cel, y0 + r * cel
        cor = mistura(topo, base, r / 6.0)
        ruido = rnd.randint(-14, 14)
        cor = tuple(max(0, min(255, v + ruido)) for v in cor)
        d.rectangle([x, y, x + cel - 1, y + cel - 1], fill=cor + (255,))
        # chanfro: claro em cima/esquerda, escuro embaixo/direita (só nas bordas expostas)
        claro = tuple(min(255, v + 45) for v in cor) + (255,)
        escuro = tuple(max(0, v - 55) for v in cor) + (255,)
        b = max(2, cel // 6)
        if (c, r - 1) not in cheias:
            d.rectangle([x, y, x + cel - 1, y + b - 1], fill=claro)
        if (c - 1, r) not in cheias:
            d.rectangle([x, y, x + b - 1, y + cel - 1], fill=claro)
        if (c, r + 1) not in cheias:
            d.rectangle([x, y + cel - b, x + cel - 1, y + cel - 1], fill=escuro)
        if (c + 1, r) not in cheias:
            d.rectangle([x + cel - b, y, x + cel - 1, y + cel - 1], fill=escuro)
        # desgaste: lascas e riscos
        for _ in range(rnd.randint(0, 3)):
            px, py = x + rnd.randint(b, cel - b - 2), y + rnd.randint(b, cel - b - 2)
            d.rectangle([px, py, px + rnd.randint(1, 3), py + 1], fill=escuro)
        if rnd.random() < 0.12:
            canto = rnd.choice([(x, y), (x + cel - b * 2, y), (x, y + cel - b * 2), (x + cel - b * 2, y + cel - b * 2)])
            d.rectangle([canto[0], canto[1], canto[0] + b * 2 - 1, canto[1] + b * 2 - 1], fill=(12, 8, 8, 255))
    if sangue:
        # escorridos de sangue embaixo de algumas colunas da última linha da fonte
        fundo = [(c, r) for (c, r) in cels if (c, r + 1) not in cheias and r == 6]
        rnd.shuffle(fundo)
        for (c, r) in fundo[:7]:
            x = x0 + c * cel + rnd.randint(2, cel - 6)
            y = y0 + (r + 1) * cel
            comp = rnd.randint(cel // 2, int(cel * 1.6))
            larg = rnd.randint(3, 5)
            d.rectangle([x - 1, y - 2, x + larg, y + comp], fill=(12, 8, 8, 255))
            d.rectangle([x, y - 2, x + larg - 1, y + comp - 1], fill=(120, 8, 8, 255))
            d.rectangle([x - 1, y + comp - 2, x + larg, y + comp + 2], fill=(90, 4, 4, 255))
    return largura * cel


def main():
    rnd = random.Random(231)
    img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cel1, cel2 = 12, 9
    h1, h2, gap = 7 * cel1, 7 * cel2, 14
    total = h1 + gap + h2
    y1 = (VISIVEL - total) // 2 - 4
    desenha_linha(img, 'APOCALYPSE', y1, cel1, (196, 38, 28), (92, 14, 10), rnd, sangue=True)
    desenha_linha(img, 'SURVIVAL', y1 + h1 + gap, cel2, (178, 176, 160), (92, 90, 82), rnd)
    # nada abaixo da área visível (o vanilla corta em 44/64)
    ImageDraw.Draw(img).rectangle([0, VISIVEL, W - 1, H - 1], fill=(0, 0, 0, 0))
    os.makedirs(DEST, exist_ok=True)
    img.save(os.path.join(DEST, 'minecraft.png'), optimize=True)
    img.save(os.path.join(DEST, 'minceraft.png'), optimize=True)
    Image.new('RGBA', (512, 64), (0, 0, 0, 0)).save(os.path.join(DEST, 'edition.png'), optimize=True)
    if '--preview' in sys.argv:
        prev = Image.new('RGBA', (W, VISIVEL + 40), (40, 44, 48, 255))
        prev.alpha_composite(img.crop((0, 0, W, VISIVEL)), (0, 20))
        p = os.path.join(ROOT, 'test', 'logo-preview.png')
        os.makedirs(os.path.dirname(p), exist_ok=True)
        prev.save(p)
        print('preview:', p)
    print('ok:', DEST)


if __name__ == '__main__':
    main()
