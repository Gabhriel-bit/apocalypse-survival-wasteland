"""Desenha as texturas do Round Assembler (bloco, GUI e itens Round Assembler Recipe) em PNG, sem dependências.

Uso:  python -I scripts/gen_ammo_matrix_art.py

Saídas em pack/kubejs/assets/kubejs/textures/:
  block/ammo_matrix_{top,top_on,bottom,press}.png         bloco 16x16 no estilo do Inscriber do AE2, em preto e amarelo
  block/ammo_matrix_press_on.png(.mcmeta)                  prensa trabalhando: textura animada (PRESS_FRAMES abaixo)
  gui/ammo_matrix.png                                      GUI 256x256 (painel, aba de upgrades, barras, símbolos)
  gui/ammo_matrix_jei.png                                  fundo da categoria Round Assembler no JEI (JEI abaixo)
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
    'pattern_slot': (50, 35),    # slot da Round Assembler Recipe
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


# ---------------------------------------------------------------- itens (Round Assembler Recipe)
# Folha vista de cima com volume: luz de cima/esquerda (borda clara), sombra e espessura embaixo/direita, o canto de
# cima à direita dobrado para dentro mostrando o verso (com sombra na folha), contorno escuro e um selo vermelho com
# brilho no meio. Nível 1 = papel com linhas de texto; 2-4 = lixas com grão crescente (2 e 3 nas cores das lixas do
# Create, 4 azul) e verso de papel kraft claro na dobra.
SHEET_X0, SHEET_X1, SHEET_Y0, SHEET_Y1 = 2, 14, 3, 12   # face (inclusive); espessura na linha SHEET_Y1 + 1
DOG = 4                                                # tamanho do canto dobrado
SEAL = {  # selo vermelho (R vermelho, H brilho, W reflexo, D sombra)
    (7, 6): 'R', (8, 6): 'R',
    (6, 7): 'R', (7, 7): 'W', (8, 7): 'H', (9, 7): 'R',
    (6, 8): 'R', (7, 8): 'H', (8, 8): 'R', (9, 8): 'D',
    (7, 9): 'D', (8, 9): 'D',
}
SEAL_SHADOW = ((9, 9),)   # só a quina: mais que isso emendava com a sombra da dobra num vinco até o selo
RECIPE_PAL = {
    # face, verso da dobra, contorno
    1: ((236, 233, 222), (253, 252, 248), (70, 64, 56)),   # verso mais claro que a face: a aba parece levantada
    2: ((224, 202, 150), (251, 246, 234), (84, 66, 36)),
    3: ((212, 110, 64), (238, 224, 198), (80, 34, 18)),
    4: ((56, 146, 204), (234, 228, 212), (14, 38, 70)),
}
GRIT = {1: 0.0, 2: 0.30, 3: 0.40, 4: 0.55}
GRIT_CLARO = {2: 0.5, 3: 0.4, 4: 0.6}
GRIT_SEM = {4: ((9, 5), (9, 10))}   # sem grão aqui: alinhava com as sombras da dobra e do selo numa "rachadura"   # fração de pontos claros no grão (o resto é escuro)
FOLD_SHADOW = {1: 0.74, 2: 0.66, 3: 0.68, 4: 0.56}   # sombra da aba: mais escura que o grão escuro
FLAP_EDGE = {1: (222, 219, 208)}   # borda da aba junto ao vinco (nível 1; nos outros: verso escurecido)
INK = (138, 142, 154)              # tinta das linhas de texto do nível 1
SEAL_HALO = {3: ((7, 5), (8, 5), (6, 6), (5, 7))}   # aro claro no lado iluminado do selo: separa o vermelho da folha laranja


def recipe_mask():
    """Classifica cada pixel: face, borda clara, sombra, espessura, dobra (verso), vinco, contorno."""
    x0, x1, y0, y1 = SHEET_X0, SHEET_X1, SHEET_Y0, SHEET_Y1
    cx, cy = x1 - DOG + 1, y0           # canto da dobra: diagonal de (cx, cy) a (x1, y0 + DOG - 1)
    m = {}
    for y in range(y0, y1 + 2):
        for x in range(x0, x1 + 1):
            if y == y1 + 1:
                m[(x, y)] = 't'
                continue
            dx, dy = x - cx, y - cy
            if 0 <= dx < DOG and 0 <= dy < DOG and dx > dy:
                continue                    # canto cortado (foi dobrado)
            if 0 <= dx < DOG and 0 <= dy < DOG and dx == dy:
                m[(x, y)] = 'v'             # vinco
            elif x == x0 or y == y0:
                m[(x, y)] = 'L'
            elif x == x1 or y == y1:
                m[(x, y)] = 'd'
            else:
                m[(x, y)] = '#'
    # aba dobrada = canto cortado espelhado na diagonal
    for dy in range(DOG):
        for dx in range(DOG):
            if dx > dy:
                fx, fy = cx + dy, cy + dx
                m[(fx, fy)] = 'f' if dx - dy > 1 else 'F'
    # sombra da aba na folha (à esquerda e embaixo da aba)
    for (x, y), ch in list(m.items()):
        if ch in 'fF':
            for sx, sy in ((x - 1, y), (x, y + 1)):
                if m.get((sx, sy)) in ('#', 'L', 'd'):
                    m[(sx, sy)] = 's'
    # contorno em volta de tudo
    for (x, y) in [(x, y) for y in range(16) for x in range(16)]:
        if (x, y) in m:
            continue
        if any((x + ax, y + ay) in m and m[(x + ax, y + ay)] != 'o' for ax, ay in ((1, 0), (-1, 0), (0, 1), (0, -1))):
            m[(x, y)] = 'o'
    return m


def recipe_item(level):
    rnd = random.Random(20 + level)
    face, back, edge = RECIPE_PAL[level]
    col = {
        'o': edge, 'L': shade(face, 1.13), '#': face, 'd': shade(face, 0.86), 't': shade(face, 0.6),
        'f': back, 'F': FLAP_EDGE.get(level, shade(back, 0.8)), 's': shade(face, FOLD_SHADOW[level]), 'v': shade(back, 0.62),
    }
    m = recipe_mask()
    cv = Canvas(16, 16)
    for (x, y), ch in m.items():
        cv.set(x, y, col[ch])
    if level == 1:
        for y, xa, xb in ((5, 4, 6), (10, 3, 5), (11, 7, 11)):   # linhas de texto da receita (sem encostar no selo)
            for x in range(xa, xb + 1):
                if m.get((x, y)) == '#':
                    cv.set(x, y, INK)
    else:
        # grão: pontos soltos claros (pegam luz) e escuros (sombra); mais denso e mais contrastado a cada nível
        k = {2: (1.1, 0.79), 3: (1.14, 0.8), 4: (1.2, 0.74)}[level]
        for (x, y), ch in sorted(m.items()):
            if ch != '#' or (x, y) in SEAL or (x, y) in SEAL_SHADOW or rnd.random() >= GRIT[level]:
                continue
            claro = rnd.random() < GRIT_CLARO[level]
            if (x, y) in GRIT_SEM.get(level, ()):
                continue
            if x == SHEET_X0 + 1 or y == SHEET_Y0 + 1:
                continue                             # ponto colado na borda clara vira listra/serrilhado
            if any((x + ax, y + ay) in SEAL for ax, ay in ((1, 0), (-1, 0), (0, 1), (0, -1))):
                continue                             # ponto encostado no selo parece parte dele
            cv.set(x, y, shade(face, k[0] if claro else k[1]))
    for (x, y) in SEAL_SHADOW:
        cv.set(x, y, shade(cv.get(x, y), 0.74))
    seal = {'R': RED, 'H': RED_L, 'W': (255, 214, 200), 'D': RED_D}
    for (x, y), ch in SEAL.items():
        cv.set(x, y, seal[ch])
    for (x, y) in SEAL_HALO.get(level, ()):
        cv.set(x, y, (242, 184, 140))
    # sobe uma linha: a folha ocupava y 2-14 com as linhas 0-1 vazias; centrada fica y 1-13
    out = Canvas(16, 16)
    for y in range(1, 16):
        for x in range(16):
            out.set(x, y - 1, cv.get(x, y))
    cv = out
    cv.save(os.path.join(TEX, 'item', 'ammo_matrix_recipe_%d.png' % level))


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
