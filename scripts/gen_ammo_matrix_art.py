"""Desenha as texturas da Ammo Matrix (bloco, GUI e itens Ammo Matrix Recipe) em PNG, sem dependências.

Uso:  python -I scripts/gen_ammo_matrix_art.py

Saídas em pack/kubejs/assets/kubejs/textures/:
  block/ammo_matrix_{top,top_on,bottom,press}.png         bloco 16x16 no estilo do Inscriber do AE2, em preto e amarelo
  block/ammo_matrix_press_on.png(.mcmeta)                  prensa trabalhando: textura animada (PRESS_FRAMES abaixo)
  gui/ammo_matrix.png                                      GUI 256x256 (painel, aba de upgrades, barras, símbolos)
  gui/ammo_matrix_jei.png                                  fundo da categoria Ammo Matrix no JEI (JEI abaixo)
  item/ammo_matrix_recipe_{1..4}.png                       papel (nível 1) e 3 lixas (níveis 2-4) com ponto vermelho

A posição de cada elemento da GUI (GUI abaixo) é a mesma usada por scripts/gen_ammo_matrix_sm.py; a do JEI (JEI
abaixo) é a mesma de pack/kubejs/startup_scripts/ammo_matrix.js.
"""
import os
import random
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEX = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs', 'textures')

# ---------------------------------------------------------------- layout da GUI (compartilhado com o .sm)
GUI = {
    'size': (200, 166),          # raiz: aba de upgrades à esquerda (24) + painel (176)
    'panel_x': 24,               # painel principal começa em x=24
    'tab_y': 16, 'tab_h': 56,    # aba de upgrades (esquerda)
    'speed_slot': (4, 22),       # slot do Speed Upgrade (símbolo ">>" no fundo quando vazio)
    'energy_slot': (4, 42),      # slot do Energy Upgrade (símbolo de raio no fundo quando vazio)
    'energy_bar': (32, 17, 10, 54),   # x, y, w, h (barra vertical de FE)
    'pattern_slot': (50, 35),    # slot da Ammo Matrix Recipe
    'grid': (72, 17),            # canto do grid 3x3 (slots de 18)
    'arrow': (132, 36, 24, 17),  # seta de progresso
    'output_slot': (166, 35),    # slot de saída (moldura grande em volta)
    'inv': (32, 84),             # inventário do jogador
    'hotbar': (32, 142),
    'title': (32, 6),
    'inv_title': (32, 73),
    # regiões de textura (fora da área visível) usadas pelas barras
    'tex_energy_full': (230, 0, 10, 54),
    'tex_arrow_full': (0, 176, 24, 17),
    'tex_ph_speed': (64, 176, 16, 16),    # símbolos dos slots de upgrade vazios (como os de armadura do vanilla)
    'tex_ph_energy': (80, 176, 16, 16),
}

# layout da categoria do JEI (imita a máquina produzindo); fundo em gui/ammo_matrix_jei.png
JEI = {
    'size': (174, 86),           # margem de 5 px em volta de tudo
    'energy_bar': (8, 8, 10, 54),
    'pattern_slot': (26, 26),
    'grid': (52, 8),
    'arrow': (113, 27, 24, 17),  # seta inteira (24x17), centrada na linha dos slots receita/saída
    'output_slot': (147, 26),
    'count': (143, 51, 26, 9),   # quantidade da saída ("x50"), abaixo da moldura (fora do ícone da munição)
    'text': (5, 67, 164, 9),     # linha de tempo/energia, centrada
    'hazard_y': 79,
    'tex_energy_full': (176, 0, 10, 54),
    'tex_arrow_full': (176, 64, 24, 17),
}


# ---------------------------------------------------------------- PNG
def write_png(path, w, h, px):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        for x in range(w):
            raw.extend(px[y * w + x])

    def chunk(t, d):
        c = struct.pack('>I', len(d)) + t + d
        return c + struct.pack('>I', zlib.crc32(t + d) & 0xffffffff)
    data = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0))
    data += chunk(b'IDAT', zlib.compress(bytes(raw), 9)) + chunk(b'IEND', b'')
    open(path, 'wb').write(data)


class Canvas:
    def __init__(self, w, h, fill=(0, 0, 0, 0)):
        self.w, self.h = w, h
        self.px = [tuple(fill)] * (w * h)

    def set(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            if len(c) == 3:
                c = (c[0], c[1], c[2], 255)
            self.px[y * self.w + x] = c

    def get(self, x, y):
        return self.px[y * self.w + x]

    def rect(self, x, y, w, h, c):
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.set(i, j, c)

    def frame(self, x, y, w, h, c):
        for i in range(x, x + w):
            self.set(i, y, c)
            self.set(i, y + h - 1, c)
        for j in range(y, y + h):
            self.set(x, j, c)
            self.set(x + w - 1, j, c)

    def save(self, path):
        write_png(path, self.w, self.h, self.px)


def shade(c, k):
    return tuple(max(0, min(255, int(v * k))) for v in c[:3]) + ((c[3],) if len(c) == 4 else (255,))


# paleta preto/amarelo
K0 = (12, 12, 13)        # preto da moldura
K1 = (24, 24, 26)
K2 = (36, 36, 39)        # painel escuro
K3 = (50, 50, 54)
K4 = (66, 66, 71)
Y0 = (120, 88, 8)        # amarelo escuro
Y1 = (196, 148, 18)
Y2 = (242, 194, 27)      # amarelo principal
Y3 = (255, 226, 96)      # brilho
RED = (200, 28, 28)
RED_D = (120, 12, 12)
RED_L = (255, 90, 80)


def noisy(c, rnd, amp=0.06):
    return shade(c, 1 + rnd.uniform(-amp, amp))


# ---------------------------------------------------------------- bloco
def block_base(rnd):
    """Moldura preta + painel cinza-escuro com leve ruído (como o Inscriber)."""
    cv = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            cv.set(x, y, noisy(K3, rnd, 0.08))
    cv.frame(0, 0, 16, 16, K0)
    cv.frame(1, 1, 14, 14, K1)
    # bisel: claro em cima/esquerda, escuro em baixo/direita
    for i in range(2, 14):
        cv.set(i, 2, noisy(K4, rnd))
        cv.set(2, i, noisy(K4, rnd))
        cv.set(i, 13, noisy(K2, rnd))
        cv.set(13, i, noisy(K2, rnd))
    return cv


def rings(cv, on=False):
    """Quadrados concêntricos do Inscriber em amarelo/preto, centro vermelho."""
    hi, mid, lo = (Y3, Y2, Y1) if on else (Y1, Y1, Y0)   # parada: um tom mais escuro
    cv.frame(3, 3, 10, 10, K0)
    # anel amarelo com listras de alerta (diagonais pretas)
    for y in range(4, 12):
        for x in range(4, 12):
            if 4 < x < 11 and 4 < y < 11:
                continue
            stripe = ((x + y) // 2) % 2 == 0
            cv.set(x, y, mid if stripe else K1)
    for i in range(4, 12):   # brilho do anel no topo/esquerda
        if ((i + 4) // 2) % 2 == 0:
            cv.set(i, 4, hi)
            cv.set(4, i, hi)
    cv.frame(5, 5, 6, 6, K0)
    cv.rect(6, 6, 4, 4, K2)
    cv.rect(7, 7, 2, 2, RED_L if on else RED)
    cv.set(8, 8, RED_D if not on else RED)


# ---------------------------------------------------------------- prensa (faces laterais, animada quando trabalha)
# ferramental de aço (cinza), latão e cobre com rampas próprias: o amarelo de alerta fica só nas listras
S0 = (60, 60, 66)
S1 = (90, 90, 98)
S2 = (122, 122, 130)
P1 = (74, 74, 80)          # colunas e cabeçote da prensa
P0 = (46, 46, 51)
BACK = (18, 18, 20)        # fundo da câmara
B0 = (138, 98, 32)         # latão (sombra clara o bastante para a face a 60% de luz)
B1 = (184, 134, 43)
B2 = (232, 197, 106)
CU_L = (224, 122, 58)      # cobre (ponta da bala)
CU = (214, 120, 58)
CU_D = (168, 80, 30)
SPARK = (255, 246, 214)
SPARK_D = (196, 176, 128)
LAMP_OFF = (74, 20, 20)

# Quadros da prensa (textura animada: PRESS_FRAMETIME ticks por quadro, 14 quadros = 1,4 s por batida).
#   r = linha da placa do martelo (4 = em cima, 7 = batendo; a face de aço fica em r + 1),
#   centro = peça no molde ('blank' = disco de latão, 'estampado' = disco achatado na batida,
#   'casco' = cartucho crescendo, 'bala' = cartucho pronto com ponta de cobre),
#   passo = avanço da esteira (1-6: a bala sai pela direita e o próximo disco entra pela esquerda),
#   flash = faíscas da batida (2 = fortes, 1 = restando). Desce acelerando (1 px, depois 2 px na batida),
#   segura 2 quadros, sobe devagar (3 quadros); com o martelo em cima fica 1 px de ar acima da bala.
PRESS_FRAMETIME = 2
PRESS_FRAMES = (
    [dict(r=4, centro='blank', passo=0, flash=0),
     dict(r=5, centro='blank', passo=0, flash=0),
     dict(r=7, centro='estampado', passo=0, flash=2),   # batida
     dict(r=7, centro='estampado', passo=0, flash=1),
     dict(r=6, centro='casco', passo=0, flash=0),
     dict(r=5, centro='bala', passo=0, flash=0),
     dict(r=4, centro='bala', passo=0, flash=0)]
    + [dict(r=4, centro='bala', passo=k, flash=0) for k in range(1, 7)]
    + [dict(r=4, centro='blank', passo=0, flash=0)])
WIN = (3, 12)              # interior da janela (x e y de 3 a 12)


def press_face(f=None):
    """Face com a janela da prensa. f=None: parada (ociosa, sem peças, lâmpada apagada)."""
    cv = block_base(random.Random(3))      # mesmo ruído em todos os quadros (só a prensa se mexe)
    lo, hi = WIN
    cv.frame(lo - 1, lo - 1, hi - lo + 3, hi - lo + 3, K0)
    cv.rect(lo, lo, hi - lo + 1, hi - lo + 1, BACK)
    # cabeçote com rebites e lâmpada à esquerda; colunas curtas (acima da esteira, as peças passam por baixo)
    for x in range(lo, hi + 1):
        cv.set(x, lo, P1)
    cv.set(lo, lo, P0)
    cv.set(hi, lo, P0)
    lamp = LAMP_OFF if f is None else (RED_L if f['r'] == 7 else RED)
    cv.set(lo + 1, lo, lamp)
    cv.set(lo + 2, lo, lamp)
    for y in (lo + 1, lo + 2):
        cv.set(lo + 1, y, P1)
        cv.set(hi - 1, y, P0)

    def disco(x, achatado=False):
        for i, c in ((x, B2), (x + 1, B2 if achatado else B1)):
            if lo <= i <= hi:
                cv.set(i, 9, c)

    def bala(x, ponta=True):
        # 2x3: ponta de cobre (linha 7), latão (8) e aro escuro (9), luz da esquerda
        for i, col in ((x, (CU_L, B2, B1)), (x + 1, (CU_D, B1, B0))):
            if lo <= i <= hi:
                for y, c in zip((7, 8, 9), col):
                    if ponta or y > 7:
                        cv.set(i, y, c)

    # esteira (linha 10) com faixas que andam e molde de aço no meio; roletes; listra de alerta simétrica
    passo = 0 if f is None else f['passo']
    for x in range(lo, hi + 1):
        cv.set(x, 10, P1 if ((x - passo) // 3) % 2 == 0 else K3)   # período 6 = 6 passos por ciclo
        cv.set(x, 11, K0 if (x - passo) % 3 == 0 else K2)          # roletes andam junto
        cv.set(x, 12, Y1 if ((x - lo) // 2) % 2 == 0 else K0)
    for x in range(6, 10):
        cv.set(x, 10, S2 if x == 6 else (S0 if x == 9 else S1))
    if f is not None:
        if passo == 0:
            c = f['centro']
            if c in ('blank', 'estampado'):
                disco(7, achatado=(c == 'estampado'))
            else:
                bala(7, ponta=(c == 'bala'))
        else:
            bala(7 + passo)                # sai pela direita (cortada pela moldura)
            disco(1 + passo)               # o próximo entra pela esquerda e para no molde
    # martelo: placa amarela + face de aço (a punção), haste de aço em cima
    r = 4 if f is None else f['r']
    for y in range(lo + 1, r):
        cv.set(7, y, S1)
        cv.set(8, y, S0)
    for x in range(5, 11):
        cv.set(x, r, Y3 if x == 5 else (Y1 if x == 10 else Y2))
    for x in range(6, 10):
        cv.set(x, r + 1, S2 if x == 6 else (S0 if x == 9 else S1))
    if f is not None and f['flash']:
        # faíscas saindo do ponto de contato: coladas no disco na batida, mais longe e apagando depois
        x0, x1, c = (6, 9, SPARK) if f['flash'] == 2 else (5, 10, SPARK_D)
        cv.set(x0, 9, c)
        cv.set(x1, 9, c)
    return cv


def block_textures():
    out = {}
    rnd = random.Random(2)
    top = block_base(rnd)
    rings(top)
    out['top'] = top
    rnd = random.Random(2)
    top_on = block_base(rnd)               # trabalhando: anéis acesos e centro vermelho claro
    rings(top_on, on=True)
    out['top_on'] = top_on
    out['press'] = press_face()            # frente e laterais: a prensa
    rnd = random.Random(4)
    bottom = block_base(rnd)
    bottom.frame(4, 4, 8, 8, K1)
    out['bottom'] = bottom
    for k, cv in out.items():
        cv.save(os.path.join(TEX, 'block', 'ammo_matrix_%s.png' % k))
    # prensa trabalhando: textura animada (quadros empilhados na vertical + .mcmeta)
    n = len(PRESS_FRAMES)
    anim = Canvas(16, 16 * n)
    for k, f in enumerate(PRESS_FRAMES):
        q = press_face(f)
        for y in range(16):
            for x in range(16):
                anim.set(x, 16 * k + y, q.get(x, y))
    anim.save(os.path.join(TEX, 'block', 'ammo_matrix_press_on.png'))
    with open(os.path.join(TEX, 'block', 'ammo_matrix_press_on.png.mcmeta'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('{\n  "animation": {\n    "frametime": %d,\n    "interpolate": false\n  }\n}\n' % PRESS_FRAMETIME)


# ---------------------------------------------------------------- itens (Ammo Matrix Recipe)
# folha dobrada vista de cima, inclinada (silhueta 14x10 com a ponta direita curvada)
SHEET = [
    '................',
    '................',
    '................',
    '.........###....',
    '......########..',
    '...###########..',
    '..############..',
    '.#############..',
    '.##############.',
    '..#############.',
    '..############..',
    '...##########...',
    '....#######.....',
    '.....###........',
    '................',
    '................',
]
CURL = {(13, 4), (14, 8), (14, 9), (13, 3), (12, 3)}


def recipe_item(level):
    rnd = random.Random(10 + level)
    base = {1: (238, 236, 226), 2: (232, 214, 160), 3: (222, 128, 70), 4: (70, 206, 200)}[level]
    grit = level > 1
    cv = Canvas(16, 16)
    for y, row in enumerate(SHEET):
        for x, ch in enumerate(row):
            if ch != '#':
                continue
            c = base
            # luz vinda de cima-esquerda; borda inferior mais escura
            if y >= 11 or SHEET[y + 1][x] != '#':
                c = shade(c, 0.72)
            elif y <= 4 or SHEET[y - 1][x] != '#':
                c = shade(c, 1.12)
            if (x, y) in CURL:
                c = shade(base, 0.85)
            if grit and rnd.random() < 0.35:   # grão da lixa
                c = shade(c, rnd.choice((0.82, 0.9, 1.08)))
            elif not grit and rnd.random() < 0.12:
                c = shade(c, 0.94)
            cv.set(x, y, c)
    # contorno escuro
    out = Canvas(16, 16)
    out.px = list(cv.px)
    edge = shade(base, 0.45)
    for y in range(16):
        for x in range(16):
            if cv.get(x, y)[3]:
                continue
            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                nx, ny = x + dx, y + dy
                if 0 <= nx < 16 and 0 <= ny < 16 and cv.get(nx, ny)[3]:
                    out.set(x, y, edge)
                    break
    # ponto vermelho no centro (2x2 com brilho)
    out.rect(7, 6, 2, 4, RED)
    out.rect(6, 7, 4, 2, RED)
    out.set(7, 7, RED_L)
    for x, y in ((9, 8), (8, 9), (6, 8), (8, 6)):
        out.set(x, y, RED_D if (x, y) in ((9, 8), (8, 9)) else RED)
    out.save(os.path.join(TEX, 'item', 'ammo_matrix_recipe_%d.png' % level))


# ---------------------------------------------------------------- GUI
def slot(cv, x, y, big=False):
    """Slot 18x18 (ou moldura 26x26 em volta de um slot): escuro com bisel."""
    if big:
        cv.rect(x - 4, y - 4, 26, 26, K0)
        cv.frame(x - 4, y - 4, 26, 26, Y1)
        cv.frame(x - 3, y - 3, 24, 24, K1)
    cv.rect(x, y, 18, 18, K1)
    for i in range(18):
        cv.set(x + i, y, K0)
        cv.set(x, y + i, K0)
        cv.set(x + i, y + 17, K4)
        cv.set(x + 17, y + i, K4)


def panel(cv, x, y, w, h, rnd):
    cv.rect(x, y, w, h, K0)
    for j in range(y + 2, y + h - 2):
        for i in range(x + 2, x + w - 2):
            cv.set(i, j, noisy(K2, rnd, 0.04))
    for i in range(x + 1, x + w - 1):
        cv.set(i, y + 1, K4)
        cv.set(i, y + h - 2, K1)
    for j in range(y + 1, y + h - 1):
        cv.set(x + 1, j, K4)
        cv.set(x + w - 2, j, K1)


def hazard(cv, x, y, w, h):
    for j in range(y, y + h):
        for i in range(x, x + w):
            cv.set(i, j, Y2 if ((i + j) // 3) % 2 == 0 else K0)


# símbolos 16x16 do fundo dos slots de upgrade vazios: amarelo apagado, como os placeholders de armadura
PH_SPEED = [
    '................',
    '................',
    '................',
    '..##.....##.....',
    '..###....###....',
    '...###....###...',
    '....###....###..',
    '.....###....###.',
    '.....###....###.',
    '....###....###..',
    '...###....###...',
    '..###....###....',
    '..##.....##.....',
    '................',
    '................',
    '................',
]
PH_ENERGY = [
    '................',
    '.........###....',
    '........###.....',
    '.......###......',
    '......###.......',
    '.....###........',
    '....#########...',
    '...#########....',
    '.......###......',
    '......###.......',
    '.....###........',
    '....###.........',
    '...##...........',
    '..##............',
    '.#..............',
    '................',
]


def placeholder(cv, x, y, rows):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '#':
                cv.set(x + i, y + j, (Y0[0], Y0[1], Y0[2], 200))


def gui_texture():
    rnd = random.Random(7)
    g = GUI
    cv = Canvas(256, 256)
    W, H = g['size']
    px = g['panel_x']
    # aba de upgrades à esquerda (atrás do painel)
    panel(cv, 0, g['tab_y'], 28, g['tab_h'], rnd)
    hazard(cv, 3, g['tab_y'] + g['tab_h'] - 6, 22, 3)
    # painel principal
    panel(cv, px, 0, 176, H, rnd)
    hazard(cv, px + 4, 3, 168, 2)                       # faixa de alerta no topo
    hazard(cv, px + 4, H - 5, 168, 2)                   # e embaixo
    # reabrir a passagem painel <-> abas para parecerem encaixadas
    for j in range(g['tab_y'] + 2, g['tab_y'] + g['tab_h'] - 8):
        cv.set(px, j, K2)
        cv.set(px + 1, j, K2)
    # slots de upgrade (o símbolo é desenhado pelo widget só quando o slot está vazio)
    slot(cv, *g['speed_slot'])
    slot(cv, *g['energy_slot'])
    # barra de energia (vazia)
    ex, ey, ew, eh = g['energy_bar']
    cv.rect(ex - 1, ey - 1, ew + 2, eh + 2, K0)
    cv.rect(ex, ey, ew, eh, K1)
    for j in range(ey + 3, ey + eh, 6):
        cv.set(ex + ew - 2, j, K3)
    # slot da receita com moldura amarela
    sx, sy = g['pattern_slot']
    cv.frame(sx - 2, sy - 2, 22, 22, Y1)
    cv.frame(sx - 1, sy - 1, 20, 20, K0)
    slot(cv, sx, sy)
    # grid 3x3
    gx, gy = g['grid']
    cv.frame(gx - 2, gy - 2, 58, 58, Y0)
    for r in range(3):
        for c in range(3):
            slot(cv, gx + 18 * c, gy + 18 * r)
    # seta vazia
    ax, ay, aw, ah = g['arrow']
    arrow(cv, ax, ay, K3, K1)
    # saída
    slot(cv, *g['output_slot'], big=True)
    # inventário
    ix, iy = g['inv']
    for r in range(3):
        for c in range(9):
            slot(cv, ix - 1 + 18 * c, iy - 1 + 18 * r)
    hx, hy = g['hotbar']
    for c in range(9):
        slot(cv, hx - 1 + 18 * c, hy - 1)
    # ---- regiões auxiliares (texturas das barras)
    energy_full(cv, *g['tex_energy_full'])
    tx, ty, tw, th = g['tex_arrow_full']
    arrow(cv, tx, ty, Y2, Y0)
    placeholder(cv, *g['tex_ph_speed'][:2], PH_SPEED)
    placeholder(cv, *g['tex_ph_energy'][:2], PH_ENERGY)
    cv.save(os.path.join(TEX, 'gui', 'ammo_matrix.png'))


def energy_full(cv, fx, fy, fw, fh):
    for j in range(fh):
        t = j / (fh - 1)
        base = Y3 if t < 0.15 else (Y2 if t < 0.7 else Y1)
        for i in range(fw):
            c = base if 0 < i < fw - 1 else shade(base, 0.7)
            if (j % 6) == 3 and i == fw - 2:
                c = Y0
            cv.set(fx + i, fy + j, c)


def jei_texture():
    """Fundo da categoria do JEI: o mesmo visual da máquina produzindo (barra, receita, grid, seta, saída)."""
    rnd = random.Random(8)
    j = JEI
    W, H = j['size']
    cv = Canvas(256, 128)
    panel(cv, 0, 0, W, H, rnd)
    hazard(cv, 5, j['hazard_y'], W - 10, 2)
    ex, ey, ew, eh = j['energy_bar']
    cv.rect(ex - 1, ey - 1, ew + 2, eh + 2, K0)
    cv.rect(ex, ey, ew, eh, K1)
    sx, sy = j['pattern_slot']
    cv.frame(sx - 2, sy - 2, 22, 22, Y1)
    cv.frame(sx - 1, sy - 1, 20, 20, K0)
    slot(cv, sx, sy)
    gx, gy = j['grid']
    cv.frame(gx - 2, gy - 2, 58, 58, Y0)
    for r in range(3):
        for c in range(3):
            slot(cv, gx + 18 * c, gy + 18 * r)
    ax, ay, aw, ah = j['arrow']
    arrow(cv, ax, ay, K3, K1)
    slot(cv, *j['output_slot'], big=True)
    cx, cy, cw, ch = j['count']   # plaquinha da quantidade, abaixo da saída
    cv.rect(cx, cy - 1, cw, ch + 2, K0)
    cv.rect(cx + 1, cy, cw - 2, ch, K1)
    energy_full(cv, *j['tex_energy_full'])
    arrow(cv, *j['tex_arrow_full'][:2], Y2, Y0)
    cv.save(os.path.join(TEX, 'gui', 'ammo_matrix_jei.png'))


ARROW = [
    '..............##........',
    '..............###.......',
    '..............####......',
    '..............#####.....',
    '..............######....',
    '#####################...',
    '######################..',
    '#######################.',
    '########################',
    '#######################.',
    '######################..',
    '#####################...',
    '..............######....',
    '..............#####.....',
    '..............####......',
    '..............###.......',
    '..............##........',
]


def arrow(cv, x, y, fill, edge):
    for j, row in enumerate(ARROW):
        for i, ch in enumerate(row):
            if ch == '#':
                border = (j == 0 or j == len(ARROW) - 1 or i == 0 or i == len(row) - 1
                          or ARROW[j - 1][i] != '#' or ARROW[j + 1][i] != '#'
                          or row[i - 1] != '#' or (i + 1 < len(row) and row[i + 1] != '#'))
                cv.set(x + i, y + j, edge if border else fill)


def main():
    block_textures()
    for lv in (1, 2, 3, 4):
        recipe_item(lv)
    gui_texture()
    jei_texture()
    print('texturas em', TEX)


if __name__ == '__main__':
    main()
