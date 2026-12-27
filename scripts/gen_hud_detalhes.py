"""Detalhes do HUD: etiqueta do que se olha (Jade), barras de chefe, avisos, moldura dos efeitos e botões do FTB no inventário.
Desenho próprio, sem nenhum pixel de mod; um pixel de textura = um pixel de interface.

  python scripts/gen_hud_detalhes.py      precisa das telas do gen_interface.py já geradas (que também chama este no fim)
"""
import json
import os

import numpy as np
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KJS = os.path.join(RAIZ, 'pack', 'kubejs', 'assets')
TELAS = os.path.join(RAIZ, 'pack', 'resourcepacks', 'Apocalypse Survival - Interface', 'assets')
O = (16, 14, 12)      # contorno
ACO = [(30, 31, 28), (46, 47, 42), (64, 65, 57), (88, 88, 77), (118, 116, 100)]
LATAO, FERRUGEM = (128, 88, 34), (134, 60, 24)
CLARO, SOMBRA = (176, 168, 134), (104, 98, 74)
# rosa, azul, vermelho, verde, amarelo, violeta e branco, sem neon
CHEFE = [(122, 58, 74), (74, 98, 112), (158, 30, 24), (92, 112, 52), (206, 152, 36), (96, 72, 104), (196, 188, 172)]
# estêncil 12x12: # claro, + sombra
ESTENCIL = {
    'gente': ['............', '.....##.....', '....####....', '.##..##..##.', '.##.####.##.', '...######...', '####.##.####', '####.##.####', '.##.####.##.', '.##.#..#.##.', '.++.#..#.++.', '....+..+....'],
    'modo': ['##..........', '###.......##', '.###.....###', '..###...###.', '...##..###..', '......###...', '.....###....', '..#.###.##..', '..####..###.', '...##....###', '..#.##....##', '.++.........'],
    'chuva': ['............', '....####....', '..#######...', '.##########.', '############', '############', '.++++++++++.', '............', '..#..#..#...', '..#..#..#...', '.#..#..#....', '.+..+..+....'],
    'dia': ['.....##.....', '.#...##...#.', '..#......#..', '....####....', '...######...', '##.######.##', '##.######.##', '...######...', '....++++....', '..#......#..', '.#...##...#.', '.....++.....'],
    'noite': ['....####....', '..#####.....', '.####.......', '.###......#.', '####........', '####...#....', '####........', '#####.......', '.#####....#.', '.##########.', '..+######+..', '....++++....']}
MESA = 'gui.tacz.gun_smith_table.'
# o TaCZ corta a cor em cada %s, por isso ela se repete; o aviso da mesa vinha quase preto e sem tradução
TEXTOS = {
    'en_us': {'gui.tacz.interact_key.text.desc': '§7[%s§7] Interact', MESA + 'filter.hand.empty': '§fNo matching recipes\n§7Held item filter is on', MESA + 'filter.hand.clear': 'Clear held filter'},
    'es_es': {'gui.tacz.interact_key.text.desc': '§7[%s§7] Interactuar', MESA + 'filter.hand.empty': '§fNo hay recetas\n§7Filtrado por el objeto en la mano', MESA + 'filter.hand.clear': 'Quitar el filtro'},
    'pt_br': {'gui.tacz.interact_key.text.desc': '§7[%s§7] Interagir', MESA + 'filter.hand.empty': '§fNenhuma receita\n§7Filtrado pelo item na mão', MESA + 'filter.hand.clear': 'Limpar o filtro', MESA + 'preview': 'Prévia'}}
JADE = {'autoEnable': True, 'opacity': 1.0, 'backgroundImage': ['apocalypse:textures/gui/cartel.png', 7, 7, 7, 7, 48, 32, 0, 0], 'padding': [6, 7, 5, 7], 'titleColor': '#E2DCCE', 'normalColor': '#BCB6A4', 'infoColor': '#D6CEB0',
        'successColor': '#9CC47A', 'warningColor': '#FFBE5A', 'dangerColor': '#E2603E', 'failureColor': '#C44632', 'boxBorderColor': '#706A52', 'itemAmountColor': '#E2DCCE', 'bottomProgressNormalColor': '#FFBE5A',
        'bottomProgressFailureColor': '#C44632', 'textShadow': True}
az = np.random.default_rng(7)


def novo(w, h):
    return np.zeros((h, w, 4), 'uint8')


def r(a, x0, y0, x1, y1, c, al=255):
    a[y0:y1, x0:x1] = (*c, al)


def lona(w, h, base, var, passo=2):
    g = az.integers(-var, var + 1, (h // passo + 1, w // passo + 1))
    g = np.kron(g, np.ones((passo, passo), int))[:h, :w]
    t = (np.add.outer(np.arange(h), np.arange(w)) % 2) * 3 - 1
    return np.clip(np.array(base)[None, None] + (g + t)[..., None], 0, 255).astype('uint8')


def cartel():
    """etiqueta de lona escura com costura e cantos de chapa: 48x32, cantos de 7"""
    a = novo(48, 32)
    r(a, 0, 0, 48, 32, O, 235)
    a[1:31, 1:47, :3], a[1:31, 1:47, 3] = lona(46, 30, (40, 41, 33), 3), 226
    r(a, 1, 1, 47, 2, (70, 71, 57), 235)
    r(a, 1, 30, 47, 31, (25, 25, 20), 235)
    for x in range(8, 40, 4):
        r(a, x, 3, x + 2, 4, (112, 106, 82), 235)
    for x, y in ((1, 1), (42, 1), (1, 26), (42, 26)):
        r(a, x, y, x + 5, y + 5, ACO[1])
        r(a, x, y, x + 5, y + 1, ACO[3])
        r(a, x, y + 4, x + 5, y + 5, ACO[0])
        r(a, x + 2, y + 2, x + 3, y + 3, ACO[4])
    b = novo(256, 256)
    b[:32, :48] = a
    return b


def barras():
    a = novo(256, 256)
    for i, c in enumerate(CHEFE):
        for cheio in (0, 1):
            y = i * 10 + cheio * 5
            r(a, 0, y, 182, y + 5, O)
            q = np.array(c) if cheio else np.array(c) * .22 + 14
            for k, f in enumerate((1.28, 1., .72)):
                a[y + 1 + k, 1:181, :3] = lona(180, 1, np.clip(q * f, 0, 255), 6 if cheio else 2, 3 if k else 2)[0]
                a[y + 1 + k, 1:181, 3] = 255
            for _ in range(16 if cheio else 0):      # tinta lascada
                x, z = int(az.integers(3, 176)), y + 1 + int(az.integers(0, 3))
                r(a, x, z, x + int(az.integers(1, 5)), min(z + 1, y + 4), tuple(v // 2 for v in c))
    for j, n in enumerate((6, 10, 12, 20)):
        for k in range(1, n):
            x = round(182 * k / n)
            r(a, x, 80 + j * 10, x + 1, 90 + j * 10, O, 200)
    return a


def avisos():
    """conquista e sistema em lona escura; receita e tutorial em lona clara, porque o jogo escreve em preto neles"""
    a = novo(160, 128)
    for i, (c, f) in enumerate((((38, 39, 32), LATAO), ((164, 154, 120), LATAO), ((48, 34, 26), FERRUGEM), ((164, 154, 120), ACO[3]))):
        y, clara = i * 32, c[0] > 100
        r(a, 0, y, 160, y + 32, O)
        a[y + 1:y + 31, 1:159, :3], a[y + 1:y + 31, 1:159, 3] = lona(158, 30, c, 3), 255
        r(a, 1, y + 1, 159, y + 2, (192, 182, 146) if clara else (72, 73, 58))
        r(a, 1, y + 30, 159, y + 31, (112, 104, 78) if clara else (24, 24, 20))
        r(a, 1, y + 1, 4, y + 31, f)
        for x in range(8, 152, 4):
            r(a, x, y + 3, x + 2, y + 4, (116, 106, 76) if clara else (104, 99, 78))
            r(a, x, y + 28, x + 2, y + 29, (116, 106, 76) if clara else (84, 80, 62))
    return a


def marco():
    """moldura dos efeitos na tela do jogo: o azul do sinalizador vira latão"""
    a = novo(48, 24)
    for x, c in ((0, ACO[2]), (24, LATAO)):
        r(a, x + 1, 0, x + 23, 24, O)
        r(a, x, 1, x + 24, 23, O)
        r(a, x + 1, 1, x + 23, 23, c)
        a[2:22, x + 2:x + 22, :3], a[2:22, x + 2:x + 22, 3] = lona(20, 20, (34, 34, 28), 2), 235
    return a


def efeitos():
    """fundo dos efeitos ao lado do inventário, largo (120x32) e estreito (32x32)"""
    a = novo(120, 64)
    for w, y in ((120, 0), (32, 32)):
        r(a, 0, y, w, y + 32, O, 235)
        a[y + 1:y + 31, 1:w - 1, :3], a[y + 1:y + 31, 1:w - 1, 3] = lona(w - 2, 30, (38, 39, 32), 3), 240
        r(a, 1, y + 1, w - 1, y + 2, (70, 71, 57), 240)
        r(a, 1, y + 30, w - 1, y + 31, (25, 25, 20), 240)
        for x, z in ((1, y + 1), (w - 4, y + 1), (1, y + 28), (w - 4, y + 28)):
            r(a, x, z, x + 3, z + 3, ACO[1])
            r(a, x + 1, z + 1, x + 2, z + 2, ACO[4])
    return a


def desenho(a, n):
    for y, f in enumerate(ESTENCIL[n]):
        for x, c in enumerate(f):
            if c != '.':
                r(a, x + 2, y + 2, x + 3, y + 3, CLARO if c == '#' else SOMBRA)
    return a


def botao():
    """16x16 de chapa escura"""
    a = novo(16, 16)
    r(a, 1, 0, 15, 16, O)
    r(a, 0, 1, 16, 15, O)
    a[1:15, 1:15, :3], a[1:15, 1:15, 3] = lona(14, 14, (42, 43, 36), 3), 255
    r(a, 1, 1, 15, 2, ACO[2])
    r(a, 1, 14, 15, 15, ACO[0])
    return a


def salva(a, base, rel, liso=False):
    p = os.path.join(base, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    Image.fromarray(a).save(p, optimize=True)
    if liso:      # o FTB borra o ícone sem isto
        texto({'texture': {'blur': False, 'clamp': True}}, base, rel + '.mcmeta')


def texto(d, base, rel):
    p = os.path.join(base, rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(d, f, ensure_ascii=False, indent=1)
        f.write('\n')


def cola(a, rel, u, v):
    """troca um pedaço da textura que o pack já tem e deixa o resto igual"""
    p = os.path.join(TELAS, rel)
    t = Image.open(p).convert('RGBA')
    k = t.width // 256
    t.paste(Image.fromarray(a).resize((a.shape[1] * k, a.shape[0] * k), 0), (u * k, v * k))
    t.save(p, optimize=True)


def tudo():
    salva(cartel(), KJS, 'apocalypse/textures/gui/cartel.png')
    texto(JADE, KJS, 'jade/jade_themes/apocalypse.json')
    salva(barras(), TELAS, 'minecraft/textures/gui/bars.png')
    cola(avisos(), 'minecraft/textures/gui/toasts.png', 0, 0)
    cola(marco(), 'minecraft/textures/gui/container/inventory.png', 141, 166)
    cola(efeitos(), 'minecraft/textures/gui/container/inventory.png', 0, 166)
    salva(desenho(botao(), 'gente'), TELAS, 'ftbteams/textures/teams.png', True)
    salva(botao(), TELAS, 'ftblibrary/textures/icons/blue_button.png', True)
    for f, n in (('toggle_gamemode', 'modo'), ('toggle_rain', 'chuva'), ('toggle_day', 'dia'), ('toggle_night', 'noite')):
        salva(desenho(novo(16, 16), n), TELAS, 'ftblibrary/textures/icons/' + f + '.png', True)
    for l, d in TEXTOS.items():
        texto(d, TELAS, 'tacz/lang/' + l + '.json')


if __name__ == '__main__':
    tudo()
