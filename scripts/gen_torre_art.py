"""Desenha as texturas e os modelos da Torre de Monitoramento (bloco, peças animadas, upgrades e GUI), sem dependências.

Uso:  python -I scripts/gen_torre_art.py

Saídas em pack/kubejs/assets/kubejs/:
  textures/block/torre_{lado,topo,baixo,pe,placa,suporte,cupula,lente,led_*}.png   bloco 16x16 (preto e amarelo)
  models/block/torre_base.json         corpo parado (desenhado pelo render da torre, peça kubejs:torre_peca_base)
  models/block/torre_cupula.json       cúpula do sensor (gira quando a torre está ativa)
  models/block/torre_suporte.json      garfo de uma face, com o pivô no centro do bloco (gira com a mira)
  models/block/torre_led_*.json        LED de estado de uma face
  models/block/torre_completa.json     tudo junto (ícone do item e partícula)
  textures/item/placa_upgrade_torre.png, upgrade_torre_{ia,alcance_1..3,eficiencia_1..3,reparo}.png
  textures/gui/torre_monitoramento.png GUI 288x256 (GUI abaixo, as mesmas posições de scripts/gen_torre_sm.py)

As peças animadas são blocos escondidos (sem item) em startup_scripts/torre_monitoramento.js; o render
(client_scripts/torre_monitoramento.js) desenha cada peça com a rotação da mira.
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_ammo_matrix_art import (Canvas, K0, K1, K2, K3, K4, Y0, Y1, Y2, Y3, RED, RED_D, RED_L,  # noqa: E402
                                 noisy, shade)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs')
TEX = os.path.join(ASSETS, 'textures')
MODELS = os.path.join(ASSETS, 'models', 'block')

# Posições da GUI (raiz 288x256). Slots: canto superior esquerdo da moldura 18x18. Medidas pensadas para a
# letras de 7 px (a fonte do pack hoje é a vanilla, de 6 px, e sobra folga); ver TM_GUI na startup.
GUI = {
    'size': (288, 256),
    'header': (4, 3, 280, 18),          # faixa do título (y 3 a 20)
    'title': (10, 8),
    'power': (264, 4, 16, 16),          # botão liga/desliga da torre
    'energy_bar': (8, 24, 8, 82),
    'rows_y': 24, 'row_h': 21,          # uma linha por face: N, E, S, W
    'row_x': 19, 'row_w': 144,
    'row_letter_x': 23, 'row_slot_x': 31, 'row_text_x': 53, 'row_btn': (144, 2, 16, 16),
    # duas colunas de 4 slots (um embaixo do outro), com o número/estado à direita de cada slot (x 190 e 244)
    'ammo_panel': (166, 24, 52, 86), 'ammo_title': (179, 27), 'ammo': (169, 37),
    'upg_panel': (220, 24, 64, 86), 'upg_title': (224, 27), 'upg': (223, 37),   # IA, Alcance, Eficiência, Reparo
    'cfg1_y': 112, 'cfg2_y': 129,
    'info': (6, 145, 276, 31),          # 3 linhas: estado da torre, alvo, energia
    'inv': (63, 178), 'hotbar': (63, 235),
}

ST = (86, 88, 96)          # aço claro
ST_D = (58, 60, 66)
ST_L = (120, 122, 132)
GLASS = (26, 34, 44)
GLASS_L = (60, 84, 104)
GREEN = (60, 230, 90)
BLUE = (70, 150, 255)


# Peças do visual antigo do Round Assembler, que a torre continua usando. Saíram de gen_ammo_matrix_art.py quando ele mudou
# de visual; aqui estão iguais, para as texturas da torre não mudarem.
def slot(cv, x, y):
    """Slot 18x18: escuro com bisel."""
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


def energy_full(cv, fx, fy, fw, fh):
    for j in range(fh):
        t = j / (fh - 1)
        base = Y3 if t < 0.15 else (Y2 if t < 0.7 else Y1)
        for i in range(fw):
            c = base if 0 < i < fw - 1 else shade(base, 0.7)
            if (j % 6) == 3 and i == fw - 2:
                c = Y0
            cv.set(fx + i, fy + j, c)


def opaco(cv):
    # Canvas(w, h, cor) com cor RGB deixa pixels de 3 bytes: o PNG sai curto e o Minecraft recusa ("Corrupt PNG")
    cv.px = [c if len(c) == 4 else (c[0], c[1], c[2], 255) for c in cv.px]
    return cv


def put(cv, name):
    opaco(cv).save(os.path.join(TEX, 'block', name + '.png'))


# ---------------------------------------------------------------- texturas do bloco
def lado(rnd):
    cv = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            cv.set(x, y, noisy(K3, rnd, 0.08))
    cv.frame(0, 0, 16, 16, K1)
    for i in range(1, 15):          # bisel
        cv.set(i, 1, noisy(K4, rnd))
        cv.set(i, 14, noisy(K2, rnd))
    # rebites
    for x, y in ((2, 3), (13, 3), (2, 12), (13, 12)):
        cv.set(x, y, ST_L)
        cv.set(x + 1, y + 1, K1)
    # soquete escuro do LED (o LED aceso é uma peça à parte) e grade de ventilação
    cv.rect(6, 12, 4, 2, K0)
    for x in range(4, 12, 2):
        cv.set(x, 8, K1)
        cv.set(x, 9, K1)
    return cv


def topo(rnd):
    cv = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            cv.set(x, y, noisy(K2, rnd, 0.08))
    cv.frame(0, 0, 16, 16, K0)
    hazard(cv, 1, 1, 14, 2)
    hazard(cv, 1, 13, 14, 2)
    cv.frame(4, 4, 8, 8, K0)    # anel da cúpula
    cv.frame(5, 5, 6, 6, Y1)
    return cv


def baixo(rnd):
    cv = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            cv.set(x, y, noisy(K2, rnd, 0.08))
    cv.frame(0, 0, 16, 16, K0)
    # porta de entrada (cabos, funil, pipes): grade com borda amarela
    cv.frame(3, 3, 10, 10, Y1)
    for y in range(4, 12):
        for x in range(4, 12):
            cv.set(x, y, K1 if (x + y) % 2 else K0)
    return cv


def pe(rnd):
    cv = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            cv.set(x, y, noisy(K2, rnd, 0.06))
    hazard(cv, 0, 0, 16, 16)
    cv.frame(0, 0, 16, 16, K0)
    return cv


def placa(rnd):
    cv = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            cv.set(x, y, noisy(ST_D, rnd, 0.08))
    cv.frame(0, 0, 16, 16, K0)
    cv.frame(1, 1, 14, 14, Y1)
    cv.rect(6, 6, 4, 4, K0)
    cv.rect(7, 7, 2, 2, ST_L)
    return cv


def suporte(rnd):
    cv = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            cv.set(x, y, noisy(ST, rnd, 0.07))
    cv.frame(0, 0, 16, 16, ST_D)
    for i in range(16):
        cv.set(i, 0, ST_L)
    hazard(cv, 0, 13, 16, 3)
    return cv


def cupula(rnd):
    cv = Canvas(16, 16)
    for y in range(16):
        for x in range(16):
            cv.set(x, y, noisy(GLASS, rnd, 0.10))
    for i in range(3, 9):
        cv.set(i, 3, GLASS_L)
        cv.set(3, i, GLASS_L)
    cv.frame(0, 0, 16, 16, K0)
    return cv


def lente():
    cv = Canvas(16, 16, RED)
    cv.frame(0, 0, 16, 16, RED_D)
    cv.rect(4, 4, 4, 4, RED_L)
    return cv


def led(cor):
    cv = Canvas(16, 16, cor)
    cv.rect(2, 2, 6, 6, shade(cor, 1.3))
    return cv


# ---------------------------------------------------------------- modelos
def face(tex, uv, cull=None):
    d = {'texture': '#' + tex, 'uv': uv}
    if cull:
        d['cullface'] = cull
    return d


def box(a, b, tex, uvs=None, faces=('north', 'south', 'east', 'west', 'up', 'down')):
    """Elemento com a mesma textura em todas as faces (uv pela área da face)."""
    x0, y0, z0 = a
    x1, y1, z1 = b
    t = tex if isinstance(tex, dict) else {f: tex for f in faces}
    out = {}
    for f in faces:
        if f not in t:
            continue
        if uvs and f in uvs:
            uv = uvs[f]
        elif f in ('north', 'south'):
            uv = [x0, 16 - y1, x1, 16 - y0]
        elif f in ('east', 'west'):
            uv = [z0, 16 - y1, z1, 16 - y0]
        else:
            uv = [x0, z0, x1, z1]
        out[f] = face(t[f], uv)
    return {'from': list(a), 'to': list(b), 'faces': out}


def base_elements():
    lados = ('north', 'south', 'east', 'west')
    el = [
        box((0, 0, 0), (16, 2, 16), {**{f: 'pe' for f in lados}, 'up': 'topo', 'down': 'baixo'}),
        box((1, 2, 1), (15, 12, 15), {**{f: 'lado' for f in lados}, 'up': 'topo', 'down': 'baixo'}),
        box((2, 12, 2), (14, 13, 14), {**{f: 'lado' for f in lados}, 'up': 'topo'}),
    ]
    # placas de montagem dos suportes (uma por face lateral)
    el.append(box((5, 5, 0), (11, 11, 1), 'placa'))
    el.append(box((5, 5, 15), (11, 11, 16), 'placa'))
    el.append(box((0, 5, 5), (1, 11, 11), 'placa'))
    el.append(box((15, 5, 5), (16, 11, 11), 'placa'))
    return el


def cupula_elements():
    return [
        box((5, 13, 5), (11, 16, 11), 'cupula'),
        box((7, 14, 4.5), (9, 15, 5), 'lente', faces=('north', 'east', 'west', 'up', 'down')),
    ]


def suporte_elements(dz=0.0):
    """Garfo apontando para +Z (sul) com o pivô em (8, 8, 8 + dz)."""
    return [
        box((6.5, 6.5, 5 + dz), (9.5, 9.5, 6.5 + dz), 'suporte'),        # cubo do eixo (encosta na placa)
        box((4.5, 6, 6 + dz), (5.5, 10, 10 + dz), 'suporte'),            # braço esquerdo
        box((10.5, 6, 6 + dz), (11.5, 10, 10 + dz), 'suporte'),          # braço direito
        box((5.5, 7.5, 7.5 + dz), (10.5, 8.5, 8.5 + dz), 'suporte'),     # pino
    ]


def haste_elements():
    """Haste entre a placa da torre e o garfo afastado: ao longo de Z, com 1 bloco; o desenho a estica (tmcDesenha)."""
    return [box((7, 7, 0), (9, 9, 16), 'suporte', faces=('east', 'west', 'up', 'down'))]


def led_elements():
    """A luz sai meio pixel do bloco: pela posição, os lados leriam a textura de -0,5 a 0, que no jogo é a imagem vizinha."""
    lado, topo = [7, 12.5, 7.5, 13.5], [7, 12.5, 9, 13]
    return [box((7, 2.5, -0.5), (9, 3.5, 0.0), 'led', {'east': lado, 'west': lado, 'up': topo, 'down': topo},
                faces=('north', 'east', 'west', 'up', 'down'))]


TEXTS = {'lado': 'kubejs:block/torre_lado', 'topo': 'kubejs:block/torre_topo', 'baixo': 'kubejs:block/torre_baixo',
         'pe': 'kubejs:block/torre_pe', 'placa': 'kubejs:block/torre_placa', 'suporte': 'kubejs:block/torre_suporte',
         'cupula': 'kubejs:block/torre_cupula', 'lente': 'kubejs:block/torre_lente'}


def model(name, elements, textures, particle='kubejs:block/torre_lado', extra=None):
    m = {'parent': 'minecraft:block/block', 'textures': dict(textures, particle=particle), 'elements': elements}
    if extra:
        m.update(extra)
    os.makedirs(MODELS, exist_ok=True)
    with open(os.path.join(MODELS, name + '.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(m, f, indent=1)
        f.write('\n')


def rot_y(elements, deg):
    """Gira elementos em volta do centro do bloco (90/180/270) para o modelo completo do item."""
    out = []
    for e in elements:
        (x0, y0, z0), (x1, y1, z1) = e['from'], e['to']
        pts = []
        for x, z in ((x0, z0), (x1, z1)):
            cx, cz = x - 8, z - 8
            for _ in range(deg // 90):
                cx, cz = cz, -cx        # +Z -> +X ... (sentido horário visto de cima)
            pts.append((cx + 8, cz + 8))
        nx0, nx1 = sorted((pts[0][0], pts[1][0]))
        nz0, nz1 = sorted((pts[0][1], pts[1][1]))
        out.append({'from': [nx0, y0, nz0], 'to': [nx1, y1, nz1], 'faces': e['faces']})
    return out


def models():
    model('torre_base', base_elements(), {k: TEXTS[k] for k in ('lado', 'topo', 'baixo', 'pe', 'placa')})
    model('torre_cupula', cupula_elements(), {k: TEXTS[k] for k in ('cupula', 'lente')})
    model('torre_suporte', suporte_elements(), {'suporte': TEXTS['suporte']})
    model('torre_haste', haste_elements(), {'suporte': TEXTS['suporte']})
    for cor in ('verde', 'vermelho', 'amarelo', 'azul'):
        model('torre_led_' + cor, led_elements(), {'led': 'kubejs:block/torre_led_' + cor},
              particle='kubejs:block/torre_led_' + cor)
    # item: corpo + cúpula + os 4 garfos (pivô a 9 px do centro, encostado na placa)
    el = base_elements() + cupula_elements()
    sup = suporte_elements(dz=1.0)
    for deg in (0, 90, 180, 270):
        el += rot_y(sup, deg)
    model('torre_completa', el, TEXTS, extra={'display': {
        'gui': {'rotation': [30, 225, 0], 'translation': [0, 0, 0], 'scale': [0.55, 0.55, 0.55]},
        'ground': {'rotation': [0, 0, 0], 'translation': [0, 3, 0], 'scale': [0.25, 0.25, 0.25]},
        'fixed': {'rotation': [0, 0, 0], 'translation': [0, 0, 0], 'scale': [0.5, 0.5, 0.5]},
        'thirdperson_righthand': {'rotation': [75, 45, 0], 'translation': [0, 2.5, 0], 'scale': [0.375, 0.375, 0.375]},
        'firstperson_righthand': {'rotation': [0, 45, 0], 'translation': [0, 0, 0], 'scale': [0.4, 0.4, 0.4]},
        'firstperson_lefthand': {'rotation': [0, 225, 0], 'translation': [0, 0, 0], 'scale': [0.4, 0.4, 0.4]}}})


# ---------------------------------------------------------------- pintura com alpha e antialiasing
# Os chips de upgrade (32x32) e os ícones dos botões (torre_icones.png, em 2x: 32 px de textura para 16 px
# de GUI) são desenhados com cobertura por supersampling, gradientes, brilho e sombra.
def over(cv, x, y, c, a=1.0):
    """Pinta c (RGB) por cima do pixel com opacidade a (alpha "over")."""
    if a <= 0 or not (0 <= x < cv.w and 0 <= y < cv.h):
        return
    a = min(1.0, a)
    d = cv.px[y * cv.w + x]
    da = (d[3] if len(d) == 4 else 255) / 255
    oa = a + da * (1 - a)
    if oa <= 0:
        return
    rgb = tuple(int(round((c[i] * a + d[i] * da * (1 - a)) / oa)) for i in range(3))
    cv.px[y * cv.w + x] = rgb + (int(round(oa * 255)),)


def fill_aa(cv, inside, color, alpha=1.0, box=None, ss=4):
    """inside(fx, fy) em coordenadas contínuas; color é uma cor ou uma função (fx, fy) -> cor."""
    x0, y0, x1, y1 = box or (0, 0, cv.w, cv.h)
    for y in range(max(0, y0), min(cv.h, y1)):
        for x in range(max(0, x0), min(cv.w, x1)):
            n = 0
            for j in range(ss):
                for i in range(ss):
                    if inside(x + (i + 0.5) / ss, y + (j + 0.5) / ss):
                        n += 1
            if n:
                c = color(x + 0.5, y + 0.5) if callable(color) else color
                over(cv, x, y, c, alpha * n / (ss * ss))


def lerp(c1, c2, t):
    t = max(0.0, min(1.0, t))
    return tuple(int(round(c1[i] + (c2[i] - c1[i]) * t)) for i in range(3))


def vgrad(c1, c2, y0, y1):
    return lambda fx, fy: lerp(c1, c2, (fy - y0) / max(0.001, y1 - y0))


def rrect(x0, y0, x1, y1, r):
    def f(px, py):
        if px < x0 or px > x1 or py < y0 or py > y1:
            return False
        cx = min(max(px, x0 + r), x1 - r)
        cy = min(max(py, y0 + r), y1 - r)
        return (px - cx) ** 2 + (py - cy) ** 2 <= r * r
    return f


def circle(cx, cy, r):
    return lambda px, py: (px - cx) ** 2 + (py - cy) ** 2 <= r * r


def seg_dist(px, py, ax, ay, bx, by):
    vx, vy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)))
    return ((px - ax - t * vx) ** 2 + (py - ay - t * vy) ** 2) ** 0.5


def stroke(pts, w):
    """Polilinha com espessura w (pontas redondas)."""
    def f(px, py):
        return any(seg_dist(px, py, *pts[i], *pts[i + 1]) <= w / 2 for i in range(len(pts) - 1))
    return f


def union(*fs):
    return lambda px, py: any(f(px, py) for f in fs)


def inter(*fs):
    return lambda px, py: all(f(px, py) for f in fs)


def minus(a, b):
    return lambda px, py: a(px, py) and not b(px, py)


def shifted(f, dx, dy):
    return lambda px, py: f(px - dx, py - dy)


def glossy(cv, shape, top, bottom, y0, y1, outline=None, ow=1.0, shadow=0.45, box=None, sx=1.0, sy=1.2):
    """Forma "3D": sombra projetada, contorno, corpo em gradiente, brilho na borda de cima/esquerda e
    sombra própria na de baixo/direita."""
    if shadow:
        fill_aa(cv, shifted(shape, sx, sy), (0, 0, 0), shadow, box)
    if outline:
        grow = lambda px, py: any(shape(px + dx, py + dy) for dx, dy in
                                  ((ow, 0), (-ow, 0), (0, ow), (0, -ow), (ow * .7, ow * .7), (-ow * .7, ow * .7),
                                   (ow * .7, -ow * .7), (-ow * .7, -ow * .7)))
        fill_aa(cv, grow, outline, 1.0, box)
    fill_aa(cv, shape, vgrad(top, bottom, y0, y1), 1.0, box)
    fill_aa(cv, minus(shape, shifted(shape, 0.9, 1.1)), (255, 255, 255), 0.45, box)
    fill_aa(cv, minus(shape, shifted(shape, -0.9, -1.1)), (0, 0, 0), 0.30, box)


def upscale(cv, k):
    out = Canvas(cv.w * k, cv.h * k)
    for y in range(out.h):
        for x in range(out.w):
            out.px[y * out.w + x] = cv.px[(y // k) * cv.w + x // k]
    return out


def blit(dst, src, ox, oy, alpha=1.0, tint=None):
    for y in range(src.h):
        for x in range(src.w):
            c = src.px[y * src.w + x]
            a = (c[3] if len(c) == 4 else 255) / 255 * alpha
            if a <= 0:
                continue
            rgb = c[:3]
            if tint:
                lum = (rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11) / 255
                rgb = shade(tint, 0.35 + 0.9 * lum)[:3]
            over(dst, ox + x, oy + y, rgb, a)


# ---------------------------------------------------------------- itens (chips de upgrade, 32x32)
# cor por tipo: placa (PCB), brilho do chip central
CHIP = {
    'base': {'pcb': (40, 64, 52), 'glow': None},
    'ia': {'pcb': (70, 36, 116), 'glow': (226, 132, 255)},
    'alcance': {'pcb': (18, 64, 122), 'glow': (96, 210, 255)},
    'eficiencia': {'pcb': (22, 98, 46), 'glow': (130, 255, 120)},
    'reparo': {'pcb': (124, 62, 14), 'glow': (255, 178, 64)},
}
GOLD_T = (255, 232, 140)
GOLD_B = (178, 122, 26)
SILVER = (206, 210, 220)

# numerais romanos do nível (barras de 1 px unidas em cima e embaixo, legíveis em 16 px de GUI) e "AI"
GLIFOS = {
    'I': ['###', '.#.', '.#.', '.#.', '###'],
    'II': ['#####', '.#.#.', '.#.#.', '.#.#.', '#####'],
    'III': ['#######', '.#.#.#.', '.#.#.#.', '.#.#.#.', '#######'],
    'AI': ['.#..###', '#.#..#.', '###..#.', '#.#..#.', '#.#.###'],
    'AR': ['.#..##.', '#.#.#.#', '###.##.', '#.#.#.#', '#.#.#.#'],
}


def emblema(cv, tipo, cx, cy):
    g = CHIP[tipo]['glow']
    gd = shade(g, 0.55)[:3]
    # halo: brilho suave do núcleo
    for r, a in ((6.5, 0.16), (5.0, 0.20)):
        fill_aa(cv, circle(cx, cy, r), g, a)
    if tipo == 'alcance':          # mira / radar
        ring = minus(circle(cx, cy, 4.6), circle(cx, cy, 3.1))
        cruz = union(stroke([(cx, cy - 5.6), (cx, cy - 2.2)], 1.1), stroke([(cx, cy + 2.2), (cx, cy + 5.6)], 1.1),
                     stroke([(cx - 5.6, cy), (cx - 2.2, cy)], 1.1), stroke([(cx + 2.2, cy), (cx + 5.6, cy)], 1.1))
        glossy(cv, union(ring, cruz), shade(g, 1.25)[:3], gd, cy - 5, cy + 5, shadow=0)
        fill_aa(cv, circle(cx, cy, 1.1), (255, 255, 255), 0.95)
    elif tipo == 'eficiencia':     # bala
        corpo = union(rrect(cx - 1.9, cy - 2.0, cx + 1.9, cy + 4.6, 0.6), circle(cx, cy - 2.0, 1.9))
        ogiva = inter(corpo, lambda px, py: py < cy - 0.6)
        glossy(cv, corpo, shade(g, 1.25)[:3], gd, cy - 4, cy + 5, shadow=0)
        fill_aa(cv, ogiva, (255, 255, 255), 0.30)
        fill_aa(cv, rrect(cx - 2.3, cy + 3.4, cx + 2.3, cy + 4.9, 0.4), shade(g, 0.8)[:3], 1.0)
    elif tipo == 'reparo':         # chave de boca na diagonal
        cabo = stroke([(cx - 4.6, cy + 4.6), (cx + 1.0, cy - 1.0)], 2.2)
        cabeca = circle(cx + 2.2, cy - 2.2, 3.4)
        boca = union(circle(cx + 2.9, cy - 2.9, 1.15), stroke([(cx + 2.9, cy - 2.9), (cx + 7.0, cy - 7.0)], 2.3))
        glossy(cv, minus(union(cabo, cabeca), boca), shade(g, 1.25)[:3], gd, cy - 5, cy + 5, shadow=0)
        fill_aa(cv, circle(cx - 3.2, cy + 3.2, 0.7), (40, 18, 4), 0.9)
    elif tipo == 'ia':             # olho
        olho = inter(circle(cx, cy + 4.6, 7.0), circle(cx, cy - 4.6, 7.0))
        glossy(cv, olho, shade(g, 1.25)[:3], gd, cy - 3, cy + 3, shadow=0)
        fill_aa(cv, circle(cx, cy, 1.8), (30, 6, 40), 1.0)
        fill_aa(cv, circle(cx - 0.6, cy - 0.7, 0.6), (255, 255, 255), 0.9)


def chip(tipo, nivel=None, marca=True):
    """Chip de upgrade: placa de circuito com bisel e sombra, conector de contatos dourados, trilhas,
    componentes SMD, chip central preto com pinos, brilho e o emblema do tipo, e a marca de nível."""
    t = CHIP[tipo]
    pcb = t['pcb']
    cv = Canvas(32, 32)
    placa = rrect(2, 3, 30, 30, 2.6)
    fill_aa(cv, shifted(placa, 1, 1.2), (0, 0, 0), 0.45)                       # sombra projetada
    fill_aa(cv, placa, vgrad(shade(pcb, 1.25)[:3], shade(pcb, 0.72)[:3], 3, 30))
    # trilhas (cor clara da placa) e vias douradas
    trilha = shade(pcb, 1.75)[:3]
    for x in (8.5, 12, 15.5, 19, 22.5):
        fill_aa(cv, stroke([(x, 21.5), (x, 25)], 0.9), trilha, 0.9)
    for pts in (((13, 11), (9.5, 11), (7, 13.5)), ((13, 16), (6, 16)), ((27, 10), (28.4, 10)),
                ((27, 18), (28.4, 18))):
        fill_aa(cv, stroke(list(pts), 0.9), trilha, 0.9)
    for vx, vy in ((7, 13.5), (5.5, 16), (27.2, 24.6)):
        fill_aa(cv, minus(circle(vx, vy, 1.3), circle(vx, vy, 0.55)), GOLD_B, 1.0)
    # componentes SMD: resistor e capacitor
    fill_aa(cv, rrect(4.2, 18.6, 8.6, 20.6, 0.3), (24, 24, 28), 1.0)
    fill_aa(cv, rrect(4.2, 18.6, 5.2, 20.6, 0.2), SILVER, 1.0)
    fill_aa(cv, rrect(7.6, 18.6, 8.6, 20.6, 0.2), SILVER, 1.0)
    fill_aa(cv, rrect(9.6, 18.2, 11.6, 21.0, 0.4), (196, 140, 60), 1.0)
    # bisel da placa
    fill_aa(cv, minus(placa, shifted(placa, 1, 1)), (255, 255, 255), 0.32)
    fill_aa(cv, minus(placa, shifted(placa, -1, -1)), (0, 0, 0), 0.40)
    # conector de borda: dedos dourados
    for i in range(6):
        x = 6.0 + i * 3.6
        dedo = rrect(x, 24.6, x + 2.3, 29.4, 0.6)
        fill_aa(cv, dedo, vgrad(GOLD_T, GOLD_B, 24.6, 29.4))
        fill_aa(cv, rrect(x, 24.6, x + 0.8, 29.4, 0.3), (255, 250, 210), 0.55)
    if tipo == 'base':
        # soquete vazio: moldura escura com os furos dos pinos
        sq = rrect(12.5, 7, 26.5, 21, 1.2)
        fill_aa(cv, minus(sq, rrect(14, 8.5, 25, 19.5, 0.8)), (20, 22, 24), 1.0)
        for k in range(4):
            for (px, py) in ((15.5 + 2.7 * k, 7.75), (15.5 + 2.7 * k, 20.25), (13.25, 10 + 2.7 * k),
                             (25.75, 10 + 2.7 * k)):
                fill_aa(cv, circle(px, py, 0.5), GOLD_T, 1.0)
        fill_aa(cv, minus(sq, shifted(sq, 0.8, 0.8)), (255, 255, 255), 0.25)
        return cv
    # pinos prateados do chip
    for k in range(4):
        y = 9.4 + 3.2 * k
        fill_aa(cv, rrect(11.2, y, 13.2, y + 1.1, 0.2), SILVER, 1.0)
        fill_aa(cv, rrect(26.8, y, 28.8, y + 1.1, 0.2), SILVER, 1.0)
        x = 15.4 + 3.2 * k
        fill_aa(cv, rrect(x, 5.4, x + 1.1, 7.4, 0.2), SILVER, 1.0)
        fill_aa(cv, rrect(x, 20.6, x + 1.1, 22.6, 0.2), SILVER, 1.0)
    corpo = rrect(13, 7, 27, 21, 1.2)
    fill_aa(cv, shifted(corpo, 0.8, 1.0), (0, 0, 0), 0.55)
    fill_aa(cv, corpo, vgrad((58, 58, 68), (16, 16, 20), 7, 21))
    fill_aa(cv, minus(corpo, shifted(corpo, 0.8, 0.8)), (255, 255, 255), 0.35)
    emblema(cv, tipo, 20, 14)
    # reflexo diagonal no vidro/epóxi do chip
    fill_aa(cv, inter(corpo, lambda px, py: (px - 13) + (py - 7) < 6.5), (255, 255, 255), 0.13)
    fill_aa(cv, inter(corpo, lambda px, py: 9 < (px - 13) + (py - 7) < 10.5), (255, 255, 255), 0.07)
    if not marca:
        return cv
    # marca de nível (ou "AI") numa plaquinha escura no canto
    rot = {'ia': 'AI', 'reparo': 'AR'}.get(tipo) or ('I', 'II', 'III')[nivel - 1]
    rows = GLIFOS[rot]
    w = len(rows[0])
    fill_aa(cv, rrect(3.2, 4.2, 3.2 + w + 2.6, 12.0, 1.0), (10, 10, 12), 0.85)
    fill_aa(cv, minus(rrect(3.2, 4.2, 3.2 + w + 2.6, 12.0, 1.0), rrect(4.0, 5.0, 2.4 + w + 2.6, 11.2, 0.6)),
            shade(pcb, 1.9)[:3], 0.8)
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '#':
                over(cv, 5 + i, 6 + j, lerp((255, 246, 200), (232, 190, 90), j / 4), 1.0)
    return cv


def itens():
    out = os.path.join(TEX, 'item')
    opaco_alpha(chip('base')).save(os.path.join(out, 'placa_upgrade_torre.png'))
    opaco_alpha(chip('ia')).save(os.path.join(out, 'upgrade_torre_ia.png'))
    for tipo in ('alcance', 'eficiencia'):
        for nv in (1, 2, 3):
            opaco_alpha(chip(tipo, nv)).save(os.path.join(out, 'upgrade_torre_%s_%d.png' % (tipo, nv)))
    opaco_alpha(chip('reparo')).save(os.path.join(out, 'upgrade_torre_reparo.png'))


def opaco_alpha(cv):
    """Garante 4 bytes por pixel (ver opaco) sem mexer na transparência."""
    cv.px = [c if len(c) == 4 else (c[0], c[1], c[2], 255) for c in cv.px]
    return cv


# ---------------------------------------------------------------- ícones dos botões (torre_icones.png, 2x)
# Regiões em pixels da textura 256x256 (as mesmas de TM_ICONES em startup_scripts/torre_monitoramento.js).
ICONES_TEX = {
    'botao': (0, 0, 32, 32), 'botao_hover': (32, 0, 32, 32),
    'on': (64, 0, 32, 32), 'off': (96, 0, 32, 32),
    'mini_on': (128, 0, 16, 16), 'mini_off': (144, 0, 16, 16),
    'energia': (224, 0, 16, 164),
    # símbolos dos slots vazios: 36x36 = o slot inteiro de 18 px (o desenho de 32 fica a 2 px da borda)
    'ph_arma': (0, 64, 36, 36), 'ph_municao': (36, 64, 36, 36), 'ph_ia': (72, 64, 36, 36),
    'ph_alcance': (108, 64, 36, 36), 'ph_eficiencia': (144, 64, 36, 36), 'ph_reparo': (180, 64, 36, 36),
}


def botao(cv, ox, oy, hover):
    """Base quadrada de aço escovado: contorno, gradiente, brilho de cima, sombra embaixo e reflexo."""
    box = (ox, oy, ox + 32, oy + 32)
    caixa = rrect(ox + 0.5, oy + 0.5, ox + 31.5, oy + 31.5, 4)
    corpo = rrect(ox + 2, oy + 2, ox + 30, oy + 30, 3)
    fill_aa(cv, caixa, Y2 if hover else (16, 16, 18), 1.0, box)
    if hover:
        fill_aa(cv, minus(caixa, rrect(ox + 1.3, oy + 1.3, ox + 30.7, oy + 30.7, 3.4)), Y3, 1.0, box)
    top, bot = ((178, 180, 190), (112, 114, 124)) if hover else ((156, 158, 168), (92, 94, 102))
    fill_aa(cv, corpo, vgrad(top, bot, oy + 2, oy + 30), 1.0, box)
    fill_aa(cv, minus(corpo, shifted(corpo, 1.6, 1.6)), (255, 255, 255), 0.50, box)
    fill_aa(cv, minus(corpo, shifted(corpo, -1.6, -1.6)), (0, 0, 0), 0.45, box)
    fill_aa(cv, inter(corpo, rrect(ox + 3, oy + 3, ox + 29, oy + 15, 3)), (255, 255, 255), 0.10, box)


def icone_on(cv, ox, oy, k=1.0, box=None):
    pts = [(ox + 8 * k, oy + 16.5 * k), (ox + 13.5 * k, oy + 22 * k), (ox + 24 * k, oy + 10 * k)]
    glossy(cv, stroke(pts, 4.6 * k), (170, 255, 150), (26, 168, 56), oy + 9 * k, oy + 24 * k,
           outline=(8, 62, 20), ow=1.1 * k, shadow=0.45, box=box, sx=k, sy=1.2 * k)


def icone_off(cv, ox, oy, k=1.0, box=None):
    cx, cy = ox + 16 * k, oy + 16 * k
    anel = minus(circle(cx, cy, 10.6 * k), circle(cx, cy, 7.2 * k))
    barra = inter(stroke([(cx - 7 * k, cy - 7 * k), (cx + 7 * k, cy + 7 * k)], 3.4 * k), circle(cx, cy, 8 * k))
    glossy(cv, union(anel, barra), (255, 128, 112), (178, 22, 22), cy - 11 * k, cy + 11 * k,
           outline=(84, 6, 6), ow=1.0 * k, shadow=0.45, box=box, sx=k, sy=1.2 * k)


PH = {   # símbolos dos slots vazios da arma e da munição (8x7, amarelo apagado, em 2x)
    'arma': ['........', '########', '########', '.###.#..', '.##.....', '.##.....', '........'],
    'municao': ['..#..#..', '.###.###', '.###.###', '.###.###', '.###.###', '.###.###', '........'],
}


def icones_texture():
    cv = Canvas(256, 256)
    botao(cv, 0, 0, False)
    botao(cv, 32, 0, True)
    icone_on(cv, 64, 0, box=(64, 0, 96, 32))
    icone_off(cv, 96, 0, box=(96, 0, 128, 32))
    icone_on(cv, 128, 0, 0.5, box=(128, 0, 144, 16))
    icone_off(cv, 144, 0, 0.5, box=(144, 0, 160, 16))
    barra = Canvas(8, 82)
    energy_full(barra, 0, 0, 8, 82)
    blit(cv, upscale(opaco_alpha(barra), 2), 224, 0)
    for nome in ('arma', 'municao'):
        x, y = ICONES_TEX['ph_' + nome][:2]
        p = Canvas(16, 16)
        for j, row in enumerate(PH[nome]):
            for i, ch in enumerate(row):
                if ch == '#':
                    p.set(4 + i, 4 + j, (Y0[0], Y0[1], Y0[2], 200))
        blit(cv, upscale(p, 2), x + 2, y + 2)
    for tipo in ('ia', 'alcance', 'eficiencia', 'reparo'):
        x, y = ICONES_TEX['ph_' + tipo][:2]
        # silhueta apagada do chip, na cor do tipo
        blit(cv, chip(tipo, 1, marca=False), x + 2, y + 2, 0.38, tint=shade(CHIP[tipo]['glow'], 0.7)[:3])
    opaco_alpha(cv).save(os.path.join(TEX, 'gui', 'torre_icones.png'))


# ---------------------------------------------------------------- GUI (fundo 288x256)
def cabecalho(cv, x, y, w, h=11):
    cv.rect(x, y, w, h, K1)
    for i in range(x, x + w):
        cv.set(i, y + h - 1, Y0)
        cv.set(i, y, K3)


def painel(cv, x, y, w, h):
    cv.rect(x, y, w, h, K1)
    cv.frame(x, y, w, h, K0)
    for i in range(x + 1, x + w - 1):
        cv.set(i, y + h - 1, K3)


def slot_upgrade(cv, x, y, tipo):
    """Slot 18x18 no estilo dos chips: fundo de placa escura, bisel, faixa da cor do tipo e pinos dourados."""
    base = shade(CHIP[tipo]['pcb'], 0.42)[:3]
    cv.rect(x, y, 18, 18, base)
    for i in range(18):
        cv.set(x + i, y, K0)
        cv.set(x, y + i, K0)
        cv.set(x + i, y + 17, shade(CHIP[tipo]['pcb'], 1.3)[:3])
        cv.set(x + 17, y + i, shade(CHIP[tipo]['pcb'], 1.3)[:3])
    for i in range(3, 15):
        cv.set(x + i, y + 1, shade(CHIP[tipo]['glow'], 0.55)[:3])
    for px in range(4, 15, 2):            # contatos dourados embaixo
        cv.set(x + px, y + 16, Y1)
    for px, py in ((1, 1), (16, 1), (1, 16), (16, 16)):
        cv.set(x + px, y + py, Y0)


def gui_texture():
    rnd = random.Random(9)
    g = GUI
    W, H = g['size']
    cv = Canvas(W, H)
    panel(cv, 0, 0, W, H, rnd)
    hx, hy, hw, hh = g['header']
    cabecalho(cv, hx, hy, hw, hh)
    hazard(cv, 4, H - 4, W - 8, 2)
    # barra de energia
    ex, ey, ew, eh = g['energy_bar']
    cv.rect(ex - 1, ey - 1, ew + 2, eh + 2, K0)
    cv.rect(ex, ey, ew, eh, K1)
    for j in range(ey + 3, ey + eh, 6):
        cv.set(ex + ew - 2, j, K3)
    # linhas das faces
    for f in range(4):
        y = g['rows_y'] + g['row_h'] * f
        x0 = g['row_x']
        cv.rect(x0, y, g['row_w'], g['row_h'] - 1, K1)
        cv.frame(x0, y, g['row_w'], g['row_h'] - 1, K0)
        for i in range(x0 + 1, x0 + g['row_w'] - 1):
            cv.set(i, y + g['row_h'] - 2, K3)
        slot(cv, g['row_slot_x'], y + 1)
    # munição e upgrades: duas colunas de 4 slots, cada uma num painel com cabeçalho; à direita de cada slot
    # um nicho escuro para o número de balas / o estado do upgrade (texto da startup)
    for nome in ('ammo_panel', 'upg_panel'):
        px, py, pw, ph = g[nome]
        painel(cv, px, py, pw, ph)
        cabecalho(cv, px + 1, py + 1, pw - 2)
    ax, ay = g['ammo']
    ux, uy = g['upg']
    for i in range(4):
        slot(cv, ax, ay + 18 * i)
        slot_upgrade(cv, ux, uy + 18 * i, ('ia', 'alcance', 'eficiencia', 'reparo')[i])
        for x0, x1 in ((ax + 19, g['ammo_panel'][0] + g['ammo_panel'][2] - 2),
                       (ux + 19, g['upg_panel'][0] + g['upg_panel'][2] - 2)):
            cv.rect(x0, ay + 18 * i + 2, x1 - x0, 14, K0)
            for xx in range(x0, x1):
                cv.set(xx, ay + 18 * i + 15, K2)
    # caixa das informações
    ix, iy, iw, ih = g['info']
    cv.rect(ix, iy, iw, ih, K1)
    cv.frame(ix, iy, iw, ih, Y0)
    # inventário
    ix, iy = g['inv']
    for r in range(3):
        for c in range(9):
            slot(cv, ix - 1 + 18 * c, iy - 1 + 18 * r)
    hx, hy = g['hotbar']
    for c in range(9):
        slot(cv, hx - 1 + 18 * c, hy - 1)
    opaco(cv).save(os.path.join(TEX, 'gui', 'torre_monitoramento.png'))


def main():
    rnd = random.Random(5)
    put(lado(rnd), 'torre_lado')
    put(topo(rnd), 'torre_topo')
    put(baixo(rnd), 'torre_baixo')
    put(pe(rnd), 'torre_pe')
    put(placa(rnd), 'torre_placa')
    put(suporte(rnd), 'torre_suporte')
    put(cupula(rnd), 'torre_cupula')
    put(lente(), 'torre_lente')
    for nome, cor in (('verde', GREEN), ('vermelho', RED_L), ('amarelo', Y3), ('azul', BLUE)):
        put(led(cor), 'torre_led_' + nome)
    models()
    itens()
    icones_texture()
    gui_texture()
    print('torre: texturas e modelos em', ASSETS)


if __name__ == '__main__':
    main()
