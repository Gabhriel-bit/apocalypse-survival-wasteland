"""Desenha as texturas do Round Assembler (bloco, GUI, JEI e itens Round Assembler Recipe) em PNG.

Uso:  python -I scripts/gen_ammo_matrix_art.py

Saídas em pack/kubejs/assets/kubejs/textures/:
  block/ammo_matrix_prensa.png, ammo_matrix_prensa_on.png   o bloco parado (luzes azuis) e trabalhando (luzes verdes)
  block/ammo_matrix_balas.png, ammo_matrix_cinta.png        a bandeja de balas e a esteira andando (.mcmeta)
  block/ammo_matrix_batida.png                              a prensa batendo e as balas debaixo dela (.mcmeta)
  block/ammo_matrix_{top,top_on,bottom,press,press_on}.png  o cubo antigo: só o ícone provisório do JEI e as prévias usam
  gui/ammo_matrix.png                                       GUI 256x256 em 2x (painel, visor, barras, símbolos)
  gui/ammo_matrix_jei.png                                   fundo da categoria Round Assembler no JEI (JEI abaixo)
  item/ammo_matrix_recipe_{1..4}.png                        papel (nível 1) e 3 lixas (níveis 2-4) com ponto vermelho

A posição de cada elemento da GUI (GUI abaixo) é a mesma usada por scripts/gen_ammo_matrix_sm.py e por AM_GUI em
pack/kubejs/startup_scripts/ammo_matrix.js; a do JEI (JEI abaixo) é a mesma de AM_JEI no mesmo script
(testes/unit/round_assembler.test.js confere). Tudo é desenhado aqui, sem imagem de fora e sem dependências.
"""
import json
import os
import random
import struct
import zlib

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KUBE = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs')
TEX = os.path.join(KUBE, 'textures')

# ---------------------------------------------------------------- layout da GUI (compartilhado com o .sm e o script)
# cada slot: canto da moldura de 18x18 (inv e hotbar: canto do item, 1 px para dentro)
GUI = {
    'size': (240, 210),
    'title': (12, 7),
    'status': (223, 8, 5, 5),            # luz de estado, no canto do título
    'energy_bar': (10, 26, 10, 84),      # x, y, w, h (barra vertical de FE)
    'pattern_slot': (28, 27),            # slot da Round Assembler Recipe
    'grid': (28, 54),                    # canto do grid 3x3 (slots de 18)
    'screen': (90, 24, 84, 48),          # visor: estado, progresso, tempo, energia e consumo
    'progress': (90, 76, 84, 32),        # progresso grande
    'module': (181, 24, 53, 92),         # painel da direita: saída em cima, upgrades embaixo
    'output_slot': (203, 42),
    'speed_slot': (188, 88),
    'energy_slot': (212, 88),
    'inv': (40, 126),                    # inventário do jogador
    'hotbar': (40, 184),
    # regiões de textura fora da área visível: o que os widgets desenham por cima
    'tex_energy_full': (242, 0, 10, 84),
    'tex_progress_full': (0, 214, 84, 32),
    'tex_ph_speed': (100, 216, 16, 16),  # símbolos dos slots de upgrade vazios (como os de armadura do vanilla)
    'tex_ph_energy': (120, 216, 16, 16),
    'tex_status': (140, 216, 5, 5),      # 4 luzes, de 8 em 8 px: parada, trabalhando, sem energia, saída cheia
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

    def save(self, path, k=1):
        """k: quantas vezes maior (a GUI sai em 2x, com pixels inteiros)"""
        px = [self.px[y // k * self.w + x // k] for y in range(self.h * k) for x in range(self.w * k)]
        write_png(path, self.w * k, self.h * k, px)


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


# ---------------------------------------------------------------- o bloco (modelo 3D): painel de alta tecnologia
# Os recortes da textura (128x128, 8 px por pixel do modelo) saem do próprio modelo: cada face tem um papel (PAPEIS) e
# cada papel uma pintura (PINTA). Parada as luzes são azuis; trabalhando, verdes. Mudar a cor aqui não mexe na geometria.
C0 = (30, 31, 35)                                                       # chapa escura
ST, ST_D, ST_L = (86, 88, 96), (58, 60, 66), (120, 122, 132)            # aços da Monitoring Tower
VIDRO, GLASS_L = (16, 26, 34), (60, 84, 104)
AZUL = ((70, 150, 255), (165, 208, 255), (34, 70, 120))                 # luz, brilho, sombra
VERDE = ((60, 230, 90), (150, 255, 165), (30, 120, 50))


class Atlas(Canvas):
    def __init__(self):
        super().__init__(128, 128, (*K2, 255))
        self.dono, self.rnd = {}, random.Random(5)

    def usa(self, r, papel):
        """Reserva o recorte; duas faces só podem dividir pixels se tiverem o mesmo papel."""
        novo = False
        for y in range(r[1], r[3]):
            for x in range(r[0], r[2]):
                d = self.dono.get((x, y))
                if d is None:
                    self.dono[(x, y)] = papel
                    novo = True
                elif d != papel:
                    raise SystemExit('recorte %s: %s já é de %s' % (r, papel, d))
        return novo


class Recorte:
    """Um pedaço do atlas com coordenadas próprias."""
    def __init__(self, a, r):
        self.a, self.x, self.y = a, r[0], r[1]
        self.w, self.h = r[2] - r[0], r[3] - r[1]

    def p(self, x, y, c):
        if 0 <= x < self.w and 0 <= y < self.h:
            self.a.set(self.x + x, self.y + y, c[:3])

    def b(self, x, y, w, h, c):
        for j in range(y, y + h):
            for i in range(x, x + w):
                self.p(i, j, c)

    def aro(self, x, y, w, h, c):
        self.b(x, y, w, 1, c)
        self.b(x, y + h - 1, w, 1, c)
        self.b(x, y, 1, h, c)
        self.b(x + w - 1, y, 1, h, c)

    def grao(self, c, amp, rnd=None):
        for j in range(0, self.h, 2):
            for i in range(0, self.w, 2):
                self.b(i, j, 2, 2, noisy(c, rnd or self.a.rnd, amp))


def so(c, topo=None):
    def f(r, luz):
        r.b(0, 0, r.w, r.h, c)
        if topo:
            r.b(0, 0, r.w, 1, topo)
    return f


def grelha(r, x, y, w, h):
    r.b(x, y, w, h, K0)
    for i in range(x, x + w, 2):
        r.b(i, y, 1, h, ST_D)


def p_chapa(r):
    r.grao(C0, .04)
    r.aro(0, 0, r.w, r.h, K0)
    r.b(1, 1, r.w - 2, 1, ST)


def p_corpo(r, luz):
    p_chapa(r)
    if r.w > 20:
        m = r.w // 2
        grelha(r, m - 6, 2, 12, r.h - 3)
        r.b(m - 8, 1, 1, r.h - 2, K0)
        r.b(m + 7, 1, 1, r.h - 2, K0)
        for x in (3, r.w - 6):
            r.b(x, 3, 3, 1, ST_D)


def p_pe(r, luz):
    p_chapa(r)
    r.b(2, 3, r.w - 4, 1, ST_D)


def p_frente(r, luz):
    """visor na testa da prensa: barras que sobem quando trabalha"""
    on = luz is VERDE
    r.b(0, 0, r.w, r.h, K0)
    r.b(1, 0, r.w - 2, 1, ST)
    r.b(2, 1, r.w - 4, 4, VIDRO)
    r.b(2, 1, r.w - 4, 1, GLASS_L)
    for i, h in enumerate((1, 2, 3, 2, 3, 1, 2, 3) if on else (1,) * 8):
        r.b(4 + 2 * i, 5 - h, 1, h, luz[0])
    r.b(21, 2, 6, 1, luz[0])
    r.b(21, 4, 4 if on else 2, 1, luz[2])
    r.p(26, 4, luz[0] if on else Y2)


def p_saia(r, luz):
    r.b(0, 0, r.w, r.h, K0)
    if r.w > 12:
        r.b(1, 1, r.w - 2, 1, luz[0])


def p_base_baixo(r, luz):
    r.grao(K2, .08, random.Random(6))       # sorteio próprio: não muda o grão das outras peças
    r.aro(0, 0, r.w, r.h, K0)
    r.b(6, 6, 20, 20, Y1)
    for j in range(8, 24):
        for i in range(8, 24):
            r.p(i, j, K1 if (i // 2 + j // 2) % 2 else K0)


def p_mesa(r, luz):
    r.grao(K3, .05)
    r.aro(0, 0, r.w, r.h, K0)
    r.aro(1, 1, r.w - 2, r.h - 2, K4)
    for y in (22, 26):
        r.b(2, y, 28, 1, K1)
    r.b(7, 3, 18, 18, K1)
    for x, d in ((7, 1), (24, -1)):         # cantoneiras âmbar em volta do molde
        for y, e in ((3, 1), (20, -1)):
            for k in range(4):
                r.p(x + d * k, y, Y2)
                r.p(x, y + e * k, Y2)


def p_coluna(r, luz):
    p_chapa(r)
    if r.w < 10:
        r.b(r.w // 2 - 1, 2, 2, r.h - 4, luz[2])
        r.b(r.w // 2 - 1, 3, 1, r.h - 6, luz[0])
    else:
        grelha(r, 2, 3, r.w - 4, r.h - 6)


def p_costas(r, luz):
    p_chapa(r)
    grelha(r, 2, 3, 8, 6)
    r.b(12, 3, 2, 1, luz[0])
    r.b(12, 5, 2, 1, luz[2])
    r.b(12, 7, 2, 1, Y1)


def p_teto(r, luz):
    r.grao(C0, .04)
    r.aro(0, 0, r.w, r.h, K0)
    r.aro(1, 1, r.w - 2, r.h - 2, K4)
    for y in (1, r.h - 3):
        grelha(r, 8, y, r.w - 16, 2)


def p_funil(r, luz):
    for j in range(r.h):
        for i in range(r.w):
            r.p(i, j, K1 if (i // 2 + j // 2) % 2 else K0)
    r.aro(0, 0, r.w, r.h, K0)


def p_molde(r, luz):
    r.b(0, 0, r.w, r.h, K0)
    r.aro(1, 1, r.w - 2, r.h - 2, ST_D)


def p_estojo(r, luz):
    r.b(0, 0, 1, r.h, B2)
    r.b(1, 0, 1, r.h, B1)


def p_tela(r, luz):
    r.b(0, 0, r.w, r.h, VIDRO)
    r.b(0, 0, r.w, 1, GLASS_L)
    r.b(0, 2, 3, 1, luz[0])
    r.b(0, 3, 2, 1, shade(luz[0], .6))
    r.b(0, 5, 4, 1, luz[0])


def p_teclado(r, luz):
    r.b(0, 0, r.w, r.h, K1)
    r.aro(0, 0, r.w, r.h, K0)
    for y in (1, 3):
        r.p(1, y, GLASS_L)
        r.p(3, y, GLASS_L)
    r.b(1, 5, 4, 1, luz[0])


def p_lampada(r, luz):
    r.b(0, 0, r.w, r.h, luz[0])
    r.b(0, 0, max(1, r.w - 1), 1, luz[1])


PINTA = {
    'saia': p_saia, 'base_cima': so(K0), 'base_baixo': p_base_baixo, 'corpo': p_corpo, 'pe': p_pe,
    'aco': so(K4, ST_L), 'filete': so(ST_L), 'borda_mesa': so(K0, ST), 'mesa': p_mesa, 'mesa_baixo': so(K1),
    'coluna': p_coluna, 'fundo_dentro': lambda r, luz: grelha(r, 0, 0, r.w, r.h), 'fundo_fora': p_costas,
    'haste': so(ST_L), 'cabeca': p_corpo, 'cabeca_frente': p_frente, 'teto': p_teto, 'teto_baixo': so(K1),
    'funil_dentro': p_funil, 'martelo': so(ST_D, ST_L), 'colar': so(K0, Y2), 'puncao': so(Y2),
    'molde': p_molde, 'molde_lado': so(K0), 'estojo': p_estojo, 'ponta': so(CU), 'brilho': so(Y3),
    'console': so(K0, ST_D), 'teclado': p_teclado, 'tela': p_tela, 'tela_lado': so(K0), 'tela_costas': so(K1, K3),
    'volante': so(K4, ST_L), 'cubo': so(Y2), 'soquete': so(K0), 'lampada': p_lampada,
}


def papeis():
    """Papel de cada face, na ordem dos elementos de models/block/ammo_matrix.json."""
    def lados(f, **o):
        return {**{k: f for k in ('north', 'south', 'east', 'west')}, **o}
    P = {0: lados('saia', up='base_cima', down='base_baixo'), 1: lados('corpo'), 2: lados('pe'), 3: lados('pe'),
         4: lados('aco', up='filete'), 5: {}, 6: lados('borda_mesa', up='mesa', down='mesa_baixo'),
         7: lados('coluna'), 8: lados('coluna'), 9: {'north': 'fundo_dentro', 'south': 'fundo_fora'},
         10: lados('haste'), 11: lados('haste'),
         12: lados('cabeca', north='cabeca_frente', up='teto', down='teto_baixo'), 17: {'up': 'funil_dentro'},
         18: lados('martelo', down='martelo'), 19: lados('colar', up='colar', down='colar'),
         20: lados('puncao', down='puncao'), 21: lados('molde_lado', up='molde'), 34: lados('console', up='teclado'),
         35: lados('tela_lado', north='tela', south='tela_costas', up='tela_lado'),
         46: lados('cubo', up='cubo', down='cubo'), 47: lados('soquete', up='soquete'),
         48: lados('lampada', up='lampada')}
    for i in (13, 14, 15, 16):
        P[i] = lados('aco', up='aco')
    for i in range(22, 34):
        P[i] = lados('ponta', up='ponta') if i % 2 else lados('estojo')
    for i in range(36, 46):
        P[i] = lados('volante', up='volante', down='volante')
    return P


def prensa(modelo, ligada):
    """A textura de um estado do bloco. O modelo ligado tem uma peça a mais, o brilho da batida, no lugar 22."""
    with open(os.path.join(KUBE, 'models', 'block', modelo + '.json'), encoding='utf-8') as fh:
        m = json.load(fh)
    P, a = papeis(), Atlas()
    for i, e in enumerate(m['elements']):
        if ligada and i == 22:
            p = {k: 'brilho' for k in e['faces']}
        else:
            p = P[i - 1 if ligada and i > 22 else i]
        for f, d in e['faces'].items():
            if d['texture'] != '#t':
                continue
            r = tuple(int(round(v * 8)) for v in d['uv'])
            if a.usa(r, p[f]):
                PINTA[p[f]](Recorte(a, r), VERDE if ligada else AZUL)
    a.save(os.path.join(TEX, 'block', m['textures']['t'].split('/')[1] + '.png'))


# bandeja e esteira: uma bala de 6x6 (ponta de cobre em cima, estojo de latão) numa casa de 8x8
BALA = ['.MTPI.', 'CJSNGB', 'FOURLE', 'FOURLE', 'FOURLE', 'AHQKD-']
BALA_COR = {
    '-': (80, 59, 24), 'A': (82, 61, 25), 'B': (91, 50, 31), 'C': (94, 51, 32), 'D': (113, 83, 35), 'E': (114, 84, 35),
    'F': (118, 87, 36), 'G': (129, 70, 44), 'H': (133, 98, 41), 'I': (143, 78, 49), 'J': (151, 83, 52),
    'K': (153, 113, 47), 'L': (162, 119, 49), 'M': (168, 92, 58), 'N': (174, 95, 60), 'O': (190, 140, 58),
    'P': (193, 106, 67), 'Q': (193, 142, 59), 'R': (218, 161, 67), 'S': (219, 120, 76), 'T': (244, 133, 84),
    'U': (255, 203, 84)}
ESTEIRA_TOPO = ':::::..:::.:::.:::.:::::...:..:.'      # desgaste da borda de cima e da esquerda (K1 sobre K0)
ESTEIRA_LADO = '::::.:::.:::.:::.:::.:::.:::.::.'


# cantos de ammo_matrix_cinta.png: o tapete (bandeja vista de cima) e, embaixo, a canaleta da frente com as balas em pé
TAPETE, CANALETA = (0, 0, 20, 8), (0, 8, 20, 3)


def esteira():
    """A bandeja parada e a esteira: 8 quadros, cada um com as balas 1 px mais à direita de quem olha de frente (a 2 ticks
    por quadro). No tapete, visto de cima, a direita de quem olha é a esquerda da textura."""
    anim = Canvas(32, 256, (*K0, 255))
    for q in range(8):
        for i in range(32):
            if ESTEIRA_TOPO[i] == ':':
                anim.set(i, 32 * q, K1)
        for j in range(8):
            if ESTEIRA_LADO[j] == ':':
                anim.set(0, 32 * q + j, K1)
        for c in range(4):
            for j, linha in enumerate(BALA):
                for i, ch in enumerate(linha):
                    if ch != '.':
                        anim.set((1 + 8 * c + i - q) % 32, 32 * q + 1 + j, BALA_COR[ch])
        x, y, w, h = CANALETA
        for k in range(0, 32, 4):
            i = (k + q) % 32
            for dx, tons in ((0, (CU_L, B2, B2)), (1, (CU_D, B1, B0))):
                for j, c in enumerate(tons):
                    if (i + dx) % 32 < w:
                        anim.set(x + (i + dx) % 32, 32 * q + y + j, c)
    parada = Canvas(32, 32)
    parada.px = anim.px[:32 * 32]
    parada.save(os.path.join(TEX, 'block', 'ammo_matrix_balas.png'))
    anim.save(os.path.join(TEX, 'block', 'ammo_matrix_cinta.png'))
    with open(os.path.join(TEX, 'block', 'ammo_matrix_cinta.png.mcmeta'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('{"animation": {"frametime": 2}}\n')


# A prensa do modelo ligado. As peças não mudam de lugar: as faces do martelo são recortadas (pixels transparentes) na
# altura de cada quadro, e assim ele sobe e desce. O colar e o punção são peças de verdade só com o martelo embaixo; no
# resto do tempo estão desenhados no martelo. Cada bala é uma peça que aparece ou some.
# Recortes de cada quadro de 32x32 (2 px por pixel do modelo). Os uv de ammo_matrix_on.json são estes, divididos por 2.
BATIDA = {
    'martelo_n': (0, 0, 8, 10), 'martelo_l': (8, 0, 8, 10), 'martelo_s': (16, 0, 8, 10), 'martelo_o': (24, 0, 8, 10),
    'colar': (0, 10, 10, 2), 'puncao': (10, 10, 3, 2), 'puncao_base': (13, 10, 3, 3), 'brilho_lado': (16, 10, 4, 1), 'brilho': (20, 10, 4, 4),
    'estojo_e': (24, 10, 2, 2), 'estojo_c': (26, 10, 2, 2), 'estojo_d': (28, 10, 2, 2),
    'ponta_e': (24, 12, 1, 1), 'ponta_c': (26, 12, 1, 1), 'ponta_d': (28, 12, 1, 1),
    'colar_chapa': (0, 12, 10, 10), 'martelo_base': (10, 13, 8, 8),
}
# (altura do martelo em px, força da faísca, bala da esquerda, do centro e da direita): 0 = nada, 1 = estojo, 2 = bala pronta.
# 14 quadros de 2 ticks, o ritmo do som: bate, a bala do centro ganha a ponta, sai pela direita e entra outro estojo
BATIDA_QUADROS = [
    (5, 0, 1, 1, 2), (3, 0, 1, 1, 2), (0, 2, 1, 1, 2), (0, 1, 1, 1, 2), (2, 0, 1, 2, 2), (3, 0, 1, 2, 2), (5, 0, 1, 2, 2),
    (5, 0, 1, 2, 0), (5, 0, 1, 0, 2), (5, 0, 0, 1, 2), (5, 0, 1, 1, 2), (5, 0, 1, 1, 2), (5, 0, 1, 1, 2), (5, 0, 1, 1, 2)]


def batida():
    n = len(BATIDA_QUADROS)
    anim = Canvas(32, 32 * n)
    for q, (alto, faisca, *balas) in enumerate(BATIDA_QUADROS):
        def caixa(nome, cor, dx=0, dy=0, w=None, h=None):
            x, y, rw, rh = BATIDA[nome]
            anim.rect(x + dx, 32 * q + y + dy, w or rw, h or rh, cor)
        for lado, luz in (('n', 1), ('l', .9), ('s', .8), ('o', .9)):
            peca, fim = 'martelo_' + lado, 10 - alto                # fim: primeira linha sem martelo
            caixa(peca, shade(ST, luz), h=fim)
            caixa(peca, shade(ST_L, luz), dx=1, w=2, h=fim)
            caixa(peca, shade(ST_D, luz), dx=7, w=1, h=fim)
            caixa(peca, K0, dy=fim - 1, h=1)
            if alto:
                caixa(peca, shade(Y2, luz), dy=fim - 4, h=2)        # colar
                caixa(peca, shade(Y3, luz), dx=1, dy=fim - 4, w=2, h=1)
                caixa(peca, shade(Y1, luz), dx=3, dy=fim, w=2, h=min(2, alto))      # punção
        if not alto:
            for nome in ('colar', 'colar_chapa'):
                caixa(nome, Y2)
            caixa('colar', Y3, h=1)
            caixa('martelo_base', ST_D)
            for nome in ('puncao', 'puncao_base'):
                caixa(nome, SPARK if faisca == 2 else Y2)
        for nome in ('brilho', 'brilho_lado'):
            caixa(nome, (K3, Y3, SPARK)[faisca])
        for lugar, bala in zip('ecd', balas):
            if bala:
                caixa('estojo_' + lugar, B1)
                caixa('estojo_' + lugar, B2, w=1)
            if bala == 2:
                caixa('ponta_' + lugar, CU_L)
    anim.save(os.path.join(TEX, 'block', 'ammo_matrix_batida.png'))
    with open(os.path.join(TEX, 'block', 'ammo_matrix_batida.png.mcmeta'), 'w', encoding='utf-8', newline='\n') as fh:
        fh.write('{"animation": {"frametime": 2}}\n')


# ---------------------------------------------------------------- GUI e JEI: o mesmo painel escuro do bloco
APAGADO, CASA = (48, 51, 58), (30, 32, 37)
# parada, trabalhando, sem energia, saída cheia: as mesmas cores do texto de estado (AM_ESTADOS em ammo_matrix.js)
LUZES = ((70, 150, 255), (85, 255, 85), (255, 90, 80), Y2)


def g_fundo(cv, w, h):
    rnd = random.Random(4)
    cv.rect(0, 0, w, h, K0)
    for j in range(1, h - 1):
        for i in range(1, w - 1):
            cv.set(i, j, noisy((22, 23, 26), rnd, .05))
    cv.frame(1, 1, w - 2, h - 2, ST_D)


def g_slot(cv, x, y):
    cv.rect(x, y, 18, 18, K0)
    cv.rect(x + 1, y + 1, 16, 16, CASA)
    cv.frame(x, y, 18, 18, APAGADO)


def g_cantos(cv, x, y, w, h, c, n):
    for a, d in ((x, 1), (x + w - 1, -1)):
        for b, e in ((y, 1), (y + h - 1, -1)):
            for k in range(n):
                cv.set(a + d * k, b, c)
                cv.set(a, b + e * k, c)


def g_divisa(cv, x, y, h, t, c):
    """uma seta em V de t px de grossura"""
    m = h // 2
    for j in range(h):
        for i in range(t):
            cv.set(x + i + (m - abs(j - m)) * (t + 1) // (m + 1), y + j, c)


def g_energia(cv, x, y, w, h, cheia):
    cv.rect(x, y, w, h, K0)
    for j in range(y + h - 3, y - 1, -4):
        cv.rect(x + 1, max(j, y), w - 2, 3, Y2 if cheia else CASA)
        if cheia:
            cv.rect(x + 1, max(j, y), w - 2, 1, Y3)


def g_comum(cv, g):
    """Barra de energia, slot da receita, grid e saída: iguais na máquina e no JEI."""
    ex, ey, ew, eh = g['energy_bar']
    cv.frame(ex - 1, ey - 1, ew + 2, eh + 2, ST_D)
    g_energia(cv, ex, ey, ew, eh, False)
    g_energia(cv, *g['tex_energy_full'], True)
    sx, sy = g['pattern_slot']
    g_slot(cv, sx, sy)
    g_cantos(cv, sx - 2, sy - 2, 22, 22, AZUL[0], 5)
    ox, oy = g['output_slot']
    g_slot(cv, ox, oy)
    g_cantos(cv, ox - 4, oy - 4, 26, 26, Y2, 7)
    gx, gy = g['grid']
    for i in range(9):
        g_slot(cv, gx + 18 * (i % 3), gy + 18 * (i // 3))


def g_grade(cv, x, y, w, h):
    cv.rect(x, y, w, h, K0)
    for j in range(y + 1, y + h - 1, 3):
        cv.rect(x + 1, j, w - 2, 1, APAGADO)


def gui_texture():
    g, cv = GUI, Canvas(256, 256)
    W, H = g['size']
    g_fundo(cv, W, H)
    cv.rect(4, 4, W - 8, 15, K0)                                    # título: filete azul e aba âmbar
    cv.rect(4, 18, W - 8, 1, AZUL[0])
    cv.rect(4, 4, 3, 14, Y2)
    for x in (6, W - 30):                                           # ventilação dos dois lados do inventário
        g_grade(cv, x, 128, 24, 75)
    x, y, w, h = g['screen']
    cv.rect(x, y, w, h, K0)
    cv.rect(x + 1, y + 1, w - 2, h - 2, VIDRO)
    cv.frame(x + 1, y + 1, w - 2, h - 2, (32, 48, 62))
    cv.rect(x + 2, y + 1, w - 4, 1, GLASS_L)
    x, y, w, h = g['progress']
    fx, fy = g['tex_progress_full'][:2]
    cv.rect(x, y, w, h, K0)
    cv.frame(x, y, w, h, ST_D)
    for k in range(6):
        g_divisa(cv, x + 6 + 12 * k, y + 5, 22, 6, APAGADO)
        g_divisa(cv, fx + 6 + 12 * k, fy + 5, 22, 6, Y2)
    x, y, w, h = g['module']
    cv.rect(x, y, w, h, (27, 28, 32))
    cv.frame(x, y, w, h, APAGADO)
    cv.rect(x + 1, y + 48, w - 2, 1, APAGADO)
    g_comum(cv, g)
    for s in ('speed_slot', 'energy_slot'):                         # o símbolo é do widget, só com o slot vazio
        g_slot(cv, *g[s])
    (ix, iy), (hx, hy) = g['inv'], g['hotbar']
    for c in range(9):
        for r in range(3):
            g_slot(cv, ix - 1 + 18 * c, iy - 1 + 18 * r)
        g_slot(cv, hx - 1 + 18 * c, hy - 1)
    for chave, linhas in (('tex_ph_speed', PH_SPEED), ('tex_ph_energy', PH_ENERGY)):
        x, y = g[chave][:2]
        for j, linha in enumerate(linhas):
            for i, ch in enumerate(linha):
                if ch == '#':
                    cv.set(x + i, y + j, GLASS_L)
    x, y = g['tex_status'][:2]
    for k, c in enumerate(LUZES):
        cv.rect(x + 8 * k + 1, y, 3, 5, c)
        cv.rect(x + 8 * k, y + 1, 5, 3, c)
    cv.save(os.path.join(TEX, 'gui', 'ammo_matrix.png'), 2)


def jei_texture():
    """Fundo da categoria do JEI: o mesmo painel, com uma seta de três divisas."""
    j, cv = JEI, Canvas(256, 128)
    g_fundo(cv, *j['size'])
    g_comum(cv, j)
    for chave, cor in (('arrow', APAGADO), ('tex_arrow_full', Y2)):
        x, y = j[chave][:2]
        for k in range(3):
            g_divisa(cv, x + 8 * k, y, 17, 4, cor)
    cx, cy, cw, ch = j['count']                                     # plaquinha da quantidade, abaixo da saída
    cv.rect(cx, cy - 1, cw, ch + 2, K0)
    cv.rect(4, 66, 166, 12, VIDRO)                                  # visor do tempo e da energia
    cv.rect(4, 66, 166, 1, GLASS_L)
    cv.save(os.path.join(TEX, 'gui', 'ammo_matrix_jei.png'), 2)


# símbolos 16x16 do fundo dos slots de upgrade vazios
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


def main():
    block_textures()
    prensa('ammo_matrix', False)
    prensa('ammo_matrix_on', True)
    esteira()
    batida()
    for lv in (1, 2, 3, 4):
        recipe_item(lv)
    gui_texture()
    jei_texture()
    print('texturas em', TEX)


if __name__ == '__main__':
    main()
