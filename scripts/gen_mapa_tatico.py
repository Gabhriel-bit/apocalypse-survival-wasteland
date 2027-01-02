"""Desenha a Terminal tática: a folha da interface, a letra e o ícone do item.

Uso:  python scripts/gen_mapa_tatico.py                   # grava no pack
      python scripts/gen_mapa_tatico.py --previa PASTA    # também grava ampliações, para olhar

Só precisa do Pillow. Tudo é desenhado aqui, pixel por pixel, sem arte de terceiros.

Saídas em pack/kubejs/assets/apocalypse:
  textures/tatico/hoja.png     molduras, botões, ícones, seta e bateria (lida por mods-propios/infectados, mapa/Pluma.java)
  textures/tatico/letras.png   letra de 5 x 7, com acentos; font/tatico.json
  textures/item/tactical_terminal.png
"""
import argparse
import json
import os
import random

from PIL import Image, ImageDraw

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(RAIZ, 'pack', 'kubejs', 'assets', 'apocalypse')
NEGRO, FONDO, OSCURO, METAL, CLARO, FILO = (11, 13, 9), (16, 20, 14), (34, 38, 27), (56, 61, 42), (78, 84, 58), (104, 110, 78)
OXIDO, OXIDO2, HUESO, AMBAR, ROJO, VERDE = (112, 66, 36), (84, 50, 30), (217, 214, 190), (240, 172, 66), (224, 82, 58), (143, 199, 90)


def cor(c, a=255):
    return (*c, a)


# ---------- letra ----------
LETRAS = {
    'A': '.###.|#...#|#...#|#####|#...#|#...#|#...#', 'B': '####.|#...#|#...#|####.|#...#|#...#|####.', 'C': '.###.|#...#|#....|#....|#....|#...#|.###.',
    'D': '####.|#...#|#...#|#...#|#...#|#...#|####.', 'E': '#####|#....|#....|####.|#....|#....|#####', 'F': '#####|#....|#....|####.|#....|#....|#....',
    'G': '.###.|#...#|#....|#.###|#...#|#...#|.###.', 'H': '#...#|#...#|#...#|#####|#...#|#...#|#...#', 'I': '###|.#.|.#.|.#.|.#.|.#.|###',
    'J': '..###|...#.|...#.|...#.|...#.|#..#.|.##..', 'K': '#...#|#..#.|#.#..|##...|#.#..|#..#.|#...#', 'L': '#....|#....|#....|#....|#....|#....|#####',
    'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#', 'N': '#...#|##..#|#.#.#|#.#.#|#..##|#...#|#...#', 'O': '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
    'P': '####.|#...#|#...#|####.|#....|#....|#....', 'Q': '.###.|#...#|#...#|#...#|#.#.#|#..#.|.##.#', 'R': '####.|#...#|#...#|####.|#.#..|#..#.|#...#',
    'S': '.####|#....|#....|.###.|....#|....#|####.', 'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..', 'U': '#...#|#...#|#...#|#...#|#...#|#...#|.###.',
    'V': '#...#|#...#|#...#|#...#|#...#|.#.#.|..#..', 'W': '#...#|#...#|#...#|#.#.#|#.#.#|#.#.#|.#.#.', 'X': '#...#|#...#|.#.#.|..#..|.#.#.|#...#|#...#',
    'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..', 'Z': '#####|....#|...#.|..#..|.#...|#....|#####',
    '0': '.###.|#...#|#..##|#.#.#|##..#|#...#|.###.', '1': '..#..|.##..|..#..|..#..|..#..|..#..|.###.', '2': '.###.|#...#|....#|...#.|..#..|.#...|#####',
    '3': '#####|...#.|..#..|...#.|....#|#...#|.###.', '4': '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.', '5': '#####|#....|####.|....#|....#|#...#|.###.',
    '6': '..##.|.#...|#....|####.|#...#|#...#|.###.', '7': '#####|....#|...#.|..#..|.#...|.#...|.#...', '8': '.###.|#...#|#...#|.###.|#...#|#...#|.###.',
    '9': '.###.|#...#|#...#|.####|....#|...#.|.##..',
    '.': '.|.|.|.|.|.|#', ',': '..|..|..|..|..|.#|.#|#.', ':': '.|.|#|.|.|#|.', ';': '..|..|.#|..|..|.#|#.', '-': '....|....|....|####|....|....|....', '+': '.....|..#..|..#..|#####|..#..|..#..|.....',
    '/': '....#|....#|...#.|..#..|.#...|#....|#....', '(': '.#|#.|#.|#.|#.|#.|.#', ')': '#.|.#|.#|.#|.#|.#|#.', '%': '##..#|##..#|...#.|..#..|.#...|#..##|#..##', "'": '#|#|.|.|.|.|.',
    '"': '#.#|#.#|...|...|...|...|...', '!': '#|#|#|#|#|.|#', '?': '.###.|#...#|....#|...#.|..#..|.....|..#..', '#': '.#.#.|.#.#.|#####|.#.#.|#####|.#.#.|.#.#.', '&': '.##..|#..#.|#..#.|.##..|#.#.#|#..#.|.##.#',
    '*': '.....|#.#.#|.###.|#####|.###.|#.#.#|.....', '=': '....|....|####|....|####|....|....', '_': '.....|.....|.....|.....|.....|.....|#####', '<': '...#|..#.|.#..|#...|.#..|..#.|...#', '>': '#...|.#..|..#.|...#|..#.|.#..|#...',
    '[': '##|#.|#.|#.|#.|#.|##', ']': '##|.#|.#|.#|.#|.#|##', '·': '.|.|.|#|.|.|.', '°': '.#.|#.#|.#.|...|...|...|...', '¿': '..#..|.....|..#..|.#...|#....|#...#|.###.', '¡': '#|.|#|#|#|#|#', '@': '.###.|#...#|#.###|#.#.#|#.###|#....|.###.',
}
ACENTOS = {'´': '..#|.#.', '`': '#..|.#.', '^': '.#.|#.#', '~': '.#.#|#.#.', '¨': '#.#|...'}
COMPOSTAS = {'Á': 'A´', 'À': 'A`', 'Â': 'A^', 'Ã': 'A~', 'Ä': 'A¨', 'É': 'E´', 'È': 'E`', 'Ê': 'E^', 'Ë': 'E¨', 'Í': 'I´', 'Ì': 'I`', 'Î': 'I^', 'Ï': 'I¨', 'Ó': 'O´', 'Ò': 'O`', 'Ô': 'O^', 'Õ': 'O~', 'Ö': 'O¨',
             'Ú': 'U´', 'Ù': 'U`', 'Û': 'U^', 'Ü': 'U¨', 'Ñ': 'N~', 'Ç': 'C,'}
CELA, ALTO, POR = 6, 11, 16                                          # 2 linhas de acento, 7 de letra e 2 de rabinho


def pinta(im, x, y, m, c):
    for j, l in enumerate(m.split('|')):
        for i, q in enumerate(l):
            if q == '#':
                im.putpixel((x + i, y + j), c)


def letras():
    todas = list(LETRAS) + list(COMPOSTAS)
    linhas = [todas[i:i + POR] for i in range(0, len(todas), POR)]
    im = Image.new('RGBA', (CELA * POR, ALTO * len(linhas)), (0, 0, 0, 0))
    for j, l in enumerate(linhas):
        for i, ch in enumerate(l):
            x, y = i * CELA, j * ALTO + 2
            base, ac = (COMPOSTAS[ch][0], COMPOSTAS[ch][1]) if ch in COMPOSTAS else (ch, None)
            m = LETRAS[base]
            pinta(im, x, y, m, (255,) * 4)
            if ac == ',':
                pinta(im, x + 2, y + 7, '#|#', (255,) * 4)
            elif ac:
                a, larg = ACENTOS[ac], len(m.split('|')[0])
                pinta(im, x + max(0, (larg - len(a.split('|')[0]) + 1) // 2), y - 2, a, (255,) * 4)
    chars = [''.join(l).ljust(POR, '\0') for l in linhas]
    fonte = {'providers': [{'type': 'space', 'advances': {' ': 4}},
                           {'type': 'bitmap', 'file': 'apocalypse:tatico/letras.png', 'ascent': 9, 'height': ALTO, 'chars': chars},
                           {'type': 'reference', 'id': 'minecraft:include/unifont'}]}
    return im, fonte


# ---------- interface ----------
def ruido(im, caixa, semente, forca=5):
    r = random.Random(semente)
    for y in range(caixa[1], caixa[3]):
        for x in range(caixa[0], caixa[2]):
            p = im.getpixel((x, y))
            if p[3]:
                d = r.randint(-forca, forca)
                im.putpixel((x, y), tuple(max(0, min(255, v + d)) for v in p[:3]) + (p[3],))


def moldura(im, x, y, grosso, parafuso, ferrugem):
    d, w = ImageDraw.Draw(im), 47
    d.rectangle((x, y, x + w, y + w), cor(NEGRO)); d.rectangle((x + 1, y + 1, x + w - 1, y + w - 1), cor(METAL))
    d.line((x + 1, y + 1, x + w - 1, y + 1), cor(FILO)); d.line((x + 1, y + 1, x + 1, y + w - 1), cor(CLARO)); d.line((x + 1, y + w - 1, x + w - 1, y + w - 1), cor(OSCURO)); d.line((x + w - 1, y + 1, x + w - 1, y + w - 1), cor(OSCURO))
    ruido(im, (x + 1, y + 1, x + w, y + w), x + 1)
    for px, py in ferrugem:                                          # só nos cantos, onde a tinta salta
        im.putpixel((x + px, y + py), cor(OXIDO if (px + py) % 3 else OXIDO2))
    g = grosso
    d.rectangle((x + g - 1, y + g - 1, x + w - g + 1, y + w - g + 1), cor(NEGRO)); d.rectangle((x + g, y + g, x + w - g, y + w - g), cor(FONDO))
    if parafuso:
        for a in (3, w - 6):
            for b in (3, w - 6):
                d.rectangle((x + a, y + b, x + a + 3, y + b + 3), cor(OSCURO)); d.rectangle((x + a, y + b, x + a + 2, y + b + 2), cor(CLARO)); d.line((x + a, y + b + 1, x + a + 2, y + b + 1), cor(NEGRO))


MARCAS = [                                                           # 9 x 9: # toma a cor da marca, o resto fica de fora
    '.#.......|.######..|.#######.|.########|.#######.|.######..|.#.......|.#.......|.#.......',      # bandeira
    '...###...|..#...#..|.#..#..#.|#...#...#|#.#####.#|#...#...#|.#..#..#.|..#...#..|...###...',      # objetivo
    '....#....|...###...|...#.#...|..##.##..|..##.##..|.###.###.|.#######.|####.####|#########',      # perigo
    '#########|#.#...#.#|#########|#...#...#|#...#...#|#..###..#|#...#...#|#...#...#|#########',      # caixa de suprimentos
    '....#....|....#....|...###...|..#####..|..#####..|.#######.|.#.#####.|.##.####.|..#####..',      # água
    '....#....|...###...|..#####..|.#######.|#########|.##...##.|.##.#.##.|.##.#.##.|.##.#.##.',      # base
    '.........|.#####...|.#...##..|.#...###.|#########|#########|#########|.##...##.|.##...##.',      # veículo
    '#...#...#|.#.....#.|#.#.#.#.#|#.#.#.#.#|...###...|....#....|...###...|...#.#...|..#...#..',      # rádio
]
FERRAMENTAS = [                                                      # 12 x 12
    '.....##.....|.....##.....|...######...|..##....##..|..#......#..|###..##..###|###..##..###|..#......#..|..##....##..|...######...|.....##.....|.....##.....',
    '............|.....##.....|.....##.....|.....##.....|.....##.....|.##########.|.##########.|.....##.....|.....##.....|.....##.....|.....##.....|............',
    '............|............|............|............|............|.##########.|.##########.|............|............|............|............|............',
    '...######...|..########..|.###....###.|.##......##.|.##......##.|.###....###.|..########..|...######...|....####....|....####....|.....##.....|.....##.....',
    '..#...#...#.|..#...#...#.|############|..#...#...#.|..#...#...#.|..#...#...#.|############|..#...#...#.|..#...#...#.|..#...#...#.|############|..#...#...#.',
    '####....####|#..........#|#..........#|#..........#|.....##.....|....####....|....####....|.....##.....|#..........#|#..........#|#..........#|####....####',
    '.....##.....|.....##.....|..##.##.##..|.##..##..##.|.#...##...#.|##...##...##|##........##|##........##|.#........#.|.##......##.|..########..|....####....',
    '............|.##......##.|.###....###.|..###..###..|...######...|....####....|....####....|...######...|..###..###..|.###....###.|.##......##.|............',
]


def contorno(im, x, y, m, c):
    lin = m.split('|')
    for j, l in enumerate(lin):
        for i, q in enumerate(l):
            if q == '#':
                for a, b in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1), (-1, 1), (1, -1)):
                    if im.getpixel((x + i + a, y + j + b))[3] == 0:
                        im.putpixel((x + i + a, y + j + b), cor(NEGRO, 235))
    pinta(im, x, y, m, c)


def folha():
    im = Image.new('RGBA', (256, 256), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    canto = [(1, 8), (1, 9), (2, 9), (1, 10), (2, 1), (3, 1), (2, 2), (46, 38), (46, 39), (45, 39), (46, 40), (40, 46), (41, 46), (41, 45), (42, 46), (44, 1), (45, 2)]
    moldura(im, 0, 0, 9, True, canto)
    moldura(im, 48, 0, 5, False, [(1, 1), (2, 1), (1, 2), (46, 45), (46, 46), (45, 46), (46, 44), (1, 45)])
    moldura(im, 96, 0, 5, False, [(46, 1), (45, 1), (46, 2), (1, 46), (2, 46)])
    for n, (corpo, alto, baixo) in enumerate(((OSCURO, CLARO, NEGRO), (METAL, HUESO, OSCURO), (OXIDO2, AMBAR, NEGRO))):   # botão: solto, com o cursor em cima, ligado
        x = 144 + 18 * n
        d.rectangle((x, 0, x + 17, 17), cor(NEGRO)); d.rectangle((x + 1, 1, x + 16, 16), cor(corpo)); d.line((x + 1, 1, x + 16, 1), cor(alto)); d.line((x + 1, 16, x + 16, 16), cor(baixo))
        if n != 1:
            d.line((x + 1, 1, x + 1, 16), cor(tuple((a + b) // 2 for a, b in zip(corpo, alto))))
        ruido(im, (x + 2, 2, x + 16, 16), 90 + n, 3)
    for i, m in enumerate(MARCAS):
        contorno(im, i * 12 + 1, 65, m, (255,) * 4)
    for i, m in enumerate(FERRAMENTAS):
        pinta(im, i * 12, 80, m, cor((224, 112, 84) if i == 6 else HUESO))
    seta = Image.new('RGBA', (128, 128), (0, 0, 0, 0))                # a seta aponta para cima; desenhada grande e reduzida, para girar sem degraus
    e = ImageDraw.Draw(seta)
    e.polygon([(64, 2), (118, 122), (64, 92), (10, 122)], cor(NEGRO)); e.polygon([(64, 20), (102, 106), (64, 82), (26, 106)], cor(AMBAR)); e.polygon([(64, 20), (64, 82), (26, 106)], cor((255, 214, 138)))
    im.paste(seta.resize((32, 32), Image.LANCZOS), (0, 96))
    d.rectangle((32, 96, 44, 103), cor(HUESO)); d.rectangle((33, 97, 43, 102), cor(NEGRO)); d.rectangle((45, 98, 46, 101), cor(HUESO))
    return im


# ---------- ícone do item ----------
def item():
    im = Image.new('RGBA', (32, 32), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle((24, 1, 26, 8), cor((22, 23, 20))); d.line((25, 1, 25, 7), cor((52, 54, 46)))      # antena
    d.rectangle((2, 7, 29, 28), cor(NEGRO)); d.rectangle((3, 8, 28, 27), cor((74, 80, 54))); d.line((3, 8, 28, 8), cor((112, 119, 84))); d.line((3, 8, 3, 27), cor((94, 101, 70))); d.line((3, 27, 28, 27), cor((44, 48, 33))); d.line((28, 8, 28, 27), cor((50, 55, 38)))
    for x, y in ((1, 6), (28, 6), (1, 26), (28, 26)):                # cantoneiras de borracha
        d.rectangle((x, y, x + 2, y + 3), cor((26, 28, 23))); im.putpixel((x + 1, y + 1), cor((58, 61, 50)))
    d.rectangle((6, 10, 22, 24), cor((12, 14, 10))); d.rectangle((7, 11, 21, 23), cor((60, 77, 43)))                    # tela
    r = random.Random(4)
    for y in range(11, 24):
        for x in range(7, 22):
            v = r.random()
            im.putpixel((x, y), cor((102, 114, 63) if (x - 7) + (y - 11) * .6 > 11 else (60, 77, 43) if v > .25 else (50, 66, 36)))
    for x, y in ((7, 19), (8, 19), (9, 18), (10, 18), (11, 17), (12, 17), (13, 16), (14, 15), (15, 15), (16, 14), (17, 13), (18, 12), (19, 11)):       # estrada
        im.putpixel((x, y), cor((179, 174, 152)))
    for x, y in ((17, 18), (18, 18), (19, 18), (17, 19), (18, 19), (19, 19), (17, 21), (18, 21), (10, 13), (11, 13), (10, 14), (11, 14)):              # prédios
        im.putpixel((x, y), cor((142, 107, 69) if y in (18, 13, 21) else (48, 47, 41)))
    for k in (12, 17):                                               # quadrícula
        for y in range(11, 24):
            p = im.getpixel((k, y)); im.putpixel((k, y), cor(tuple(min(255, int(v * .8 + 44)) for v in p[:3])))
    for k in (15, 20):
        for x in range(7, 22):
            p = im.getpixel((x, k)); im.putpixel((x, k), cor(tuple(min(255, int(v * .8 + 44)) for v in p[:3])))
    for x, y in ((14, 16), (13, 17), (14, 17), (15, 17), (13, 18), (15, 18)):
        im.putpixel((x, y), cor(AMBAR))
    im.putpixel((14, 16), cor((255, 228, 170)))
    d.line((7, 11, 11, 11), cor((150, 164, 104)))                      # reflexo
    d.rectangle((24, 11, 26, 13), cor((22, 23, 20))); im.putpixel((25, 12), cor(VERDE))
    for y in (16, 19, 22):
        d.rectangle((24, y, 26, y + 1), cor((30, 32, 25))); im.putpixel((24, y), cor((96, 100, 78)))
    for x, y in ((3, 24), (3, 25), (4, 26), (5, 26), (3, 23), (27, 9), (26, 9), (27, 10), (13, 26), (14, 26)):                                        # pouca ferrugem, onde a tinta gastou
        im.putpixel((x, y), cor(OXIDO if (x + y) % 2 else OXIDO2))
    return im


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('--previa')
    a = ap.parse_args()
    letra, fonte = letras()
    saidas = {'textures/tatico/hoja.png': folha(), 'textures/tatico/letras.png': letra, 'textures/item/tactical_terminal.png': item()}
    for n, im in saidas.items():
        f = os.path.join(ASSETS, *n.split('/')); os.makedirs(os.path.dirname(f), exist_ok=True); im.save(f, optimize=True)
        if a.previa:
            k = 8 if im.width <= 96 else 4
            g = Image.new('RGBA', (im.width * k, im.height * k), (96, 104, 88, 255)); p = im.resize(g.size, Image.NEAREST); g.paste(p, (0, 0), p); g.crop((0, 0, g.width, min(g.height, 560))).save(os.path.join(a.previa, os.path.basename(n)))
    with open(os.path.join(ASSETS, 'font', 'tatico.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(fonte, f, ensure_ascii=True, indent=1); f.write('\n')
    with open(os.path.join(ASSETS, 'models', 'item', 'tactical_terminal.json'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('{"parent": "minecraft:item/generated", "textures": {"layer0": "apocalypse:item/tactical_terminal"}}\n')
    print('pronto:', ', '.join(saidas))
