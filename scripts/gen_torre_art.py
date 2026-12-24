"""Desenha as texturas e os modelos da Torre de Monitoramento (bloco, peças animadas, upgrades e GUI), sem dependências.

Uso:  python -I scripts/gen_torre_art.py

Saídas em pack/kubejs/assets/kubejs/:
  textures/block/torre_{lado,topo,baixo,pe,placa,suporte,cupula,lente,led_*}.png   bloco 16x16 (preto e amarelo)
  models/block/torre_base.json         corpo parado (desenhado pelo render da torre, peça kubejs:torre_peca_base)
  models/block/torre_cupula.json       cúpula do sensor (gira quando a torre está ativa)
  models/block/torre_suporte.json      garfo de uma face, com o pivô no centro do bloco (gira com a mira)
  models/block/torre_led_*.json        LED de estado de uma face
  models/block/torre_completa.json     tudo junto (ícone do item e partícula)
  textures/item/placa_upgrade_torre.png, upgrade_torre_{ia,alcance_1..3,eficiencia_1..3}.png
  textures/gui/torre_monitoramento.png GUI 256x256 (GUI abaixo, as mesmas posições de scripts/gen_torre_sm.py)

As peças animadas são blocos escondidos (sem item) em startup_scripts/torre_monitoramento.js; o render
(client_scripts/torre_monitoramento.js) desenha cada peça com a rotação da mira.
"""
import json
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_ammo_matrix_art import (Canvas, K0, K1, K2, K3, K4, Y0, Y1, Y2, Y3, RED, RED_D, RED_L,  # noqa: E402
                                 energy_full, hazard, noisy, panel, shade, slot)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, 'pack', 'kubejs', 'assets', 'kubejs')
TEX = os.path.join(ASSETS, 'textures')
MODELS = os.path.join(ASSETS, 'models', 'block')

# Posições da GUI (raiz 232x254). Slots: canto superior esquerdo da moldura 18x18.
GUI = {
    'size': (232, 254),
    'title': (8, 6),
    'power': (194, 3, 32, 12),          # botão liga/desliga da torre
    'energy_bar': (8, 19, 10, 86),
    'rows_y': 18, 'row_h': 22,          # uma linha por face: N, L, S, O
    'row_letter_x': 23, 'row_slot_x': 32, 'row_text_x': 54, 'row_btn': (142, 4, 26, 14),
    'ammo_title': (174, 17), 'ammo': (174, 27),
    'upg_title': (174, 85), 'upg': (174, 94),   # IA, Alcance, Eficiência (lado a lado)
    'cfg1_y': 110, 'cfg2_y': 126,
    'info_y': 142,                 # 3 linhas: estado da torre, alvo, energia
    'inv': (36, 172), 'hotbar': (36, 232),
    'tex_energy_full': (240, 0, 10, 86),
    'tex_ph': (0, 254 - 254, 0, 0),
}
PH_POS = {'ia': (64, 236), 'alcance': (80, 236), 'eficiencia': (96, 236), 'arma': (112, 236), 'municao': (128, 236)}

ST = (86, 88, 96)          # aço claro
ST_D = (58, 60, 66)
ST_L = (120, 122, 132)
GLASS = (26, 34, 44)
GLASS_L = (60, 84, 104)
GREEN = (60, 230, 90)
BLUE = (70, 150, 255)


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


def led_elements():
    return [box((7, 2.5, -0.5), (9, 3.5, 0.0), 'led', faces=('north', 'east', 'west', 'up', 'down'))]


TEXTS = {'lado': 'kubejs:block/torre_lado', 'topo': 'kubejs:block/torre_topo', 'baixo': 'kubejs:block/torre_baixo',
         'pe': 'kubejs:block/torre_pe', 'placa': 'kubejs:block/torre_placa', 'suporte': 'kubejs:block/torre_suporte',
         'cupula': 'kubejs:block/torre_cupula', 'lente': 'kubejs:block/torre_lente'}


def model(name, elements, textures, particle='kubejs:block/torre_lado', extra=None):
    m = {'parent': 'minecraft:block/block', 'textures': dict(textures, particle=particle), 'elements': elements}
    if extra:
        m.update(extra)
    os.makedirs(MODELS, exist_ok=True)
    with open(os.path.join(MODELS, name + '.json'), 'w', encoding='utf-8') as f:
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


# ---------------------------------------------------------------- itens (upgrades)
def card(rnd, frame):
    cv = Canvas(16, 16)
    cv.rect(2, 1, 12, 14, K0)
    for y in range(2, 14):
        for x in range(3, 13):
            cv.set(x, y, noisy(K2, rnd, 0.06))
    cv.frame(2, 1, 12, 14, frame)
    for x in (4, 6, 8, 10):          # contatos dourados embaixo
        cv.set(x, 14, Y1)
        cv.set(x + 1, 14, Y1)
    return cv


def pips(cv, n):
    for i in range(n):
        cv.set(4 + 2 * i, 3, Y3)


ICONES = {
    'ia': ['..####..', '.#....#.', '#..##..#', '#.####.#', '#..##..#', '.#....#.', '..####..'],
    'alcance': ['...#....', '..#.#...', '.#...#..', '#..#..#.', '.#...#..', '..#.#...', '...#....'],
    'eficiencia': ['...##...', '..####..', '..####..', '..####..', '..####..', '.######.', '.######.'],
}
COR = {'ia': (90, 220, 255), 'alcance': (120, 230, 120), 'eficiencia': (255, 190, 60)}


def icon(cv, rows, cor, ox=4, oy=5):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '#':
                cv.set(ox + i, oy + j, cor)


def itens():
    rnd = random.Random(31)
    out = os.path.join(TEX, 'item')
    cv = card(rnd, ST)
    icon(cv, ['.######.', '#......#', '#.#..#.#', '#......#', '#.####.#', '#......#', '.######.'], ST_L)
    opaco(cv).save(os.path.join(out, 'placa_upgrade_torre.png'))
    cv = card(rnd, COR['ia'])
    icon(cv, ICONES['ia'], COR['ia'])
    opaco(cv).save(os.path.join(out, 'upgrade_torre_ia.png'))
    for tipo in ('alcance', 'eficiencia'):
        for nv in (1, 2, 3):
            cv = card(rnd, shade(COR[tipo], 0.55 + 0.2 * nv))
            icon(cv, ICONES[tipo], COR[tipo])
            pips(cv, nv)
            opaco(cv).save(os.path.join(out, 'upgrade_torre_%s_%d.png' % (tipo, nv)))


# ---------------------------------------------------------------- GUI
PH = {   # símbolos dos slots vazios (16x16, amarelo apagado)
    'ia': ICONES['ia'], 'alcance': ICONES['alcance'], 'eficiencia': ICONES['eficiencia'],
    'arma': ['........', '########', '########', '.###.#..', '.##.....', '.##.....', '........'],
    'municao': ['..#..#..', '.###.###', '.###.###', '.###.###', '.###.###', '.###.###', '........'],
}


def placeholder(cv, x, y, rows):
    for j, row in enumerate(rows):
        for i, ch in enumerate(row):
            if ch == '#':
                cv.set(x + 4 + i, y + 4 + j, (Y0[0], Y0[1], Y0[2], 200))


def gui_texture():
    rnd = random.Random(9)
    g = GUI
    W, H = g['size']
    cv = Canvas(256, 256)
    panel(cv, 0, 0, W, H, rnd)
    hazard(cv, 4, 3, 150, 2)
    hazard(cv, 4, H - 5, W - 8, 2)
    # barra de energia
    ex, ey, ew, eh = g['energy_bar']
    cv.rect(ex - 1, ey - 1, ew + 2, eh + 2, K0)
    cv.rect(ex, ey, ew, eh, K1)
    for j in range(ey + 3, ey + eh, 6):
        cv.set(ex + ew - 2, j, K3)
    # linhas das faces
    for f in range(4):
        y = g['rows_y'] + g['row_h'] * f
        cv.rect(g['row_letter_x'] - 3, y, 152, g['row_h'] - 2, K1)
        cv.frame(g['row_letter_x'] - 3, y, 152, g['row_h'] - 2, K0)
        slot(cv, g['row_slot_x'], y + 1)
    # munição 3x3 e upgrades
    ax, ay = g['ammo']
    cv.frame(ax - 2, ay - 2, 58, 58, Y0)
    for r in range(3):
        for c in range(3):
            slot(cv, ax + 18 * c, ay + 18 * r)
    ux, uy = g['upg']
    cv.frame(ux - 2, uy - 2, 58, 22, Y1)
    for i in range(3):
        slot(cv, ux + 18 * i, uy)
    # faixa das configurações e das informações
    cv.rect(6, g['cfg1_y'] - 2, W - 12, 32, K1)
    cv.rect(6, g['info_y'] - 2, W - 12, 29, K1)
    cv.frame(6, g['info_y'] - 2, W - 12, 29, Y0)
    # inventário
    ix, iy = g['inv']
    for r in range(3):
        for c in range(9):
            slot(cv, ix - 1 + 18 * c, iy - 1 + 18 * r)
    hx, hy = g['hotbar']
    for c in range(9):
        slot(cv, hx - 1 + 18 * c, hy - 1)
    # regiões auxiliares
    energy_full(cv, *g['tex_energy_full'])
    for k, (x, y) in PH_POS.items():
        placeholder(cv, x - 4 + 4, y - 4 + 4, PH[k])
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
    gui_texture()
    print('torre: texturas e modelos em', ASSETS)


if __name__ == '__main__':
    main()
