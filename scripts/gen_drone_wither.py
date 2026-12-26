"""Gera o robô do Wither (W.I.T.H.E.R. War Drone): modelo, texturas, bloco do núcleo e textura vanilla de reserva.

Uso:  python scripts/gen_drone_wither.py                      # grava tudo no pack
      python scripts/gen_drone_wither.py --previa PASTA       # também desenha prévias do modelo (sem o jogo)
(precisa de Pillow e numpy; tudo é desenhado aqui, sem arte de terceiros)

Saídas:
  pack/kubejs/startup_scripts/drone_wither_modelo.js   caixas do modelo (lido por startup_scripts/drone_wither.js)
  pack/kubejs/assets/kubejs/textures/entity/war_drone{,_glow,_shield}.png
  pack/kubejs/assets/kubejs/textures/block/war_drone_core_{lado,topo,baixo}.png e models/block/war_drone_core.json
  pack/resourcepacks/Apocalypse Survival - Ambiente/assets/minecraft/textures/entity/wither/*.png
      textura do Wither vanilla: usada pelos projéteis (WitherSkull) e como reserva se o renderizador falhar.
      Fica no pack Ambiente porque o LAST DAYS também tem essas texturas e o Ambiente vem acima dele.

Coordenadas das caixas: 1 unidade = 1/16 de bloco, y para cima a partir do pé, frente = -z. O gerador converte para a
convenção do ModelPart (y para baixo, 24 = pé) e monta o atlas (UV de caixa do Minecraft).
"""
import argparse
import json
import math
import os
import site
import sys

sys.path.append(site.getusersitepackages())
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KJS = os.path.join(ROOT, 'pack', 'kubejs')
ASSETS = os.path.join(KJS, 'assets', 'kubejs')
RP = os.path.join(ROOT, 'pack', 'resourcepacks', 'Apocalypse Survival - Ambiente', 'assets', 'minecraft')
ATLAS = 256


CLAREIA = .66      # 1 = cores originais; menor = metal mais claro


def C(*a):
    return np.array(a, float)


# Paleta da capa (a mesma de scripts/gen_interface.py) + oliva militar desbotado e amarelo de aviso
SOOT, DARK, STEEL, LIGHT = C(16, 12, 11), C(40, 35, 33), C(78, 72, 68), C(126, 118, 108)
RUST0, RUST1, RUST2 = C(74, 30, 15), C(134, 60, 24), C(192, 96, 36)
OLIVE0, OLIVE1 = C(52, 54, 36), C(84, 86, 56)
HAZ, FIRE, EMBER, RED = C(206, 152, 36), C(240, 130, 34), C(255, 206, 110), C(255, 46, 24)
CYAN = C(120, 220, 255)

# ------------------------------------------------------------------ modelo
# parte: (pai, pivô (x, y, z), rotação em graus (x, y, z))
PARTES = {
    'hull': (None, (0, 33, 0), (0, 0, 0)),
    'head': ('hull', (0, 45, -3), (0, 0, 0)),
    'turret_r': ('hull', (-18, 36, -1), (0, 0, 0)),
    'turret_l': ('hull', (18, 36, -1), (0, 0, 0)),
    'tail1': ('hull', (0, 27, 3), (12, 0, 0)),
    'tail2': ('tail1', (0, 20, 3), (14, 0, 0)),
    'tail3': ('tail2', (0, 14, 3), (16, 0, 0)),
}
CAIXAS = []     # (parte, (x0, y0, z0), (w, h, d), material, {opções})


def caixa(parte, x0, y0, z0, w, h, d, mat, **op):
    CAIXAS.append((parte, (x0, y0, z0), (w, h, d), mat, op))


caixa('hull', -9, 27, -10, 18, 13, 21, 'armor')
caixa('hull', -7, 40, -5, 14, 3, 15, 'olive')
caixa('hull', -7, 28, -15, 14, 9, 5, 'grille', frente='grade')
caixa('hull', -11, 30, -8, 2, 8, 16, 'hazard')
caixa('hull', 9, 30, -8, 2, 8, 16, 'hazard')
caixa('hull', -6, 29, 11, 12, 9, 6, 'vent')
caixa('hull', -5, 31, 17, 4, 5, 3, 'dark', tras='escape')
caixa('hull', 1, 31, 17, 4, 5, 3, 'dark', tras='escape')
caixa('hull', -15, 34, -3, 6, 4, 4, 'dark')       # braço das torretas
caixa('hull', 9, 34, -3, 6, 4, 4, 'dark')
caixa('hull', -8, 22, -7, 5, 5, 11, 'olive', frente='misseis')
caixa('hull', 3, 22, -7, 5, 5, 11, 'olive', frente='misseis')
caixa('hull', -3, 43, -6, 6, 2, 6, 'dark')        # pescoço
# cabeça: sensor principal, com uma "caveira" de grade e lentes
caixa('head', -6, 45, -10, 12, 9, 12, 'armor', frente='rosto')
caixa('head', -7, 53, -11, 14, 2, 8, 'olive')
caixa('head', -4, 43, -10, 8, 2, 4, 'dark', frente='dentes')
caixa('head', -5, 55, 0, 1, 7, 1, 'dark', frente='led_topo', tras='led_topo')
caixa('head', 4, 55, 0, 1, 5, 1, 'dark')
caixa('head', -7, 47, -5, 1, 5, 5, 'vent')
caixa('head', 6, 47, -5, 1, 5, 5, 'vent')
for lado, s in (('r', -1), ('l', 1)):
    t = 'turret_' + lado
    cx = 18 * s
    caixa(t, cx - 4, 32, -6, 8, 8, 10, 'olive', frente='lente')
    caixa(t, cx - 5, 34, 0, 10, 4, 3, 'dark')
    for dx in (-3, 1):
        caixa(t, cx + dx, 34, -17, 2, 2, 11, 'barrel')
        caixa(t, cx + dx - .5, 33.5, -20, 3, 3, 3, 'muzzle', frente='boca')
    caixa(t, cx - 1.5, 40, -3, 3, 2, 5, 'hazard')
# braços e rotores (X)
ROTORES = []
for i, (sx, sz) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
    px, pz = 8 * sx, 7 * sz
    rx, rz = 21 * sx, 17 * sz
    dx, dz = rx - px, rz - pz
    comp = math.hypot(dx, dz)
    nome = 'boom%d' % i
    # caixa ao longo de +x, girada em y para apontar para o rotor (yRot do ModelPart: x -> -z)
    PARTES[nome] = ('hull', (px, 41, pz), (0, -math.degrees(math.atan2(dz, dx)), 0))
    caixa(nome, px, 39.5, pz - 1.5, round(comp), 3, 3, 'dark')
    caixa(nome, px + 3, 38.5, pz - 2, 5, 1, 4, 'hazard')
    anel = 'ring%d' % i
    PARTES[anel] = ('hull', (rx, 43, rz), (0, 0, 0))
    caixa(anel, rx - 8, 41, rz - 8, 16, 4, 2, 'armor')
    caixa(anel, rx - 8, 41, rz + 6, 16, 4, 2, 'armor')
    caixa(anel, rx - 8, 41, rz - 6, 2, 4, 12, 'armor')
    caixa(anel, rx + 6, 41, rz - 6, 2, 4, 12, 'armor')
    caixa(anel, rx - 2, 40, rz - 2, 4, 4, 4, 'dark')
    caixa(anel, rx + (7 if sx > 0 else -9), 42, rz - 1, 2, 2, 2, 'led_verde' if sx > 0 else 'led_red')
    rotor = 'rotor%d' % i
    PARTES[rotor] = ('hull', (rx, 44.5, rz), (0, 0, 0))
    caixa(rotor, rx - 6, 44, rz - 1, 12, 1, 2, 'blade')
    caixa(rotor, rx - 1, 44, rz - 6, 2, 1, 12, 'blade')
    ROTORES.append(rotor)
# pernas de pouso (no lugar das costelas)
for i, (sx, sz) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
    nome = 'leg%d' % i
    px, pz = 9 * sx, 6 * sz
    PARTES[nome] = ('hull', (px, 28, pz), (-14 * sz, 0, -24 * sx))
    caixa(nome, px - 1, 17, pz - 1, 2, 11, 2, 'barrel')
    caixa(nome, px - 1.5, 15, pz - 2, 3, 2, 4, 'rust')
# cauda: coluna blindada com sensor/propulsor
caixa('tail1', -4, 20, -1, 8, 7, 8, 'armor')
caixa('tail1', -5, 22, 0, 10, 3, 6, 'dark')
caixa('tail2', -3, 14, 0, 6, 6, 6, 'rust')
caixa('tail3', -2, 7, 1, 4, 7, 4, 'dark', baixo='escape')
caixa('tail3', -3, 10, 0, 6, 2, 6, 'hazard')


# ------------------------------------------------------------------ pintura
def rng(*s):
    h = 2166136261
    for c in repr(s):
        h = ((h ^ ord(c)) * 16777619) & 0xffffffff
    return np.random.default_rng(h)


def ruido(h, w, cel, r):
    gy, gx = int(h / cel) + 2, int(w / cel) + 2
    g = r.random((gy, gx))
    y, x = np.arange(h) / cel, np.arange(w) / cel
    y0, x0 = y.astype(int), x.astype(int)
    fy, fx = (y - y0)[:, None], (x - x0)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    a, b, c, d = g[y0][:, x0], g[y0][:, x0 + 1], g[y0 + 1][:, x0], g[y0 + 1][:, x0 + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def mix(a, b, t):
    t = np.clip(t, 0, 1)[..., None]
    return a * (1 - t) + b * t


def metal(h, w, base0, base1, r, ferrugem=.5, borda=True, rebites=True):
    n = ruido(h, w, 5, r) * .6 + ruido(h, w, 2, r) * .4
    im = mix(np.broadcast_to(base0, (h, w, 3)), np.broadcast_to(base1, (h, w, 3)), n * 1.1 - .05)
    im = im * (1 + (r.random((h, w, 1)) - .5) * .14)
    if borda and h >= 4 and w >= 4:             # chapa: brilho em cima, sombra embaixo e nos lados
        im[0] = im[0] * 1.3 + 10
        im[-1] *= .6
        im[1:, 0] = im[1:, 0] * 1.12 + 4
        im[1:, -1] *= .74
    if rebites and h >= 7 and w >= 7:
        for y in (2, h - 3):
            for x in (2, w - 3):
                im[y, x] = im[y, x] * .4 + LIGHT * .75
                im[min(y + 1, h - 1), x] *= .7
    if rebites and w >= 14 and h >= 7:          # emenda vertical
        m = w // 2
        im[1:-1, m] *= .55
        im[1:-1, m + 1] = im[1:-1, m + 1] * 1.12
    # ferrugem: manchas que escorrem para baixo
    f = ruido(h, w, 4, r) * .65 + ruido(h, w, 1.7, r) * .35
    f = f + np.linspace(-.06, .12, h)[:, None]
    lim = 1 - ferrugem * .62
    im = mix(im, np.broadcast_to(RUST1, im.shape) * (.8 + .5 * r.random((h, w, 1))), (f - lim) * 7)
    im = mix(im, np.broadcast_to(RUST0, im.shape), (f - lim - .17) * 7)
    risco = r.random((h, w)) > .985
    im[risco] = im[risco] * .4 + LIGHT * .7
    return im


def listras(h, w, r, passo=6):
    y, x = np.mgrid[0:h, 0:w]
    im = np.where((((x + y) // (passo // 2)) % 2 == 0)[..., None], HAZ, C(28, 24, 22))
    im = im * (.72 + .4 * ruido(h, w, 3, r))[..., None]
    f = ruido(h, w, 3, r)
    im = mix(im, np.broadcast_to(RUST1, im.shape), (f - .62) * 6)
    im = mix(im, np.broadcast_to(STEEL, im.shape), (ruido(h, w, 1.6, r) - .74) * 9)
    im[0] = im[0] * 1.15
    im[-1] *= .65
    return im


def pinta(mat, h, w, r, face):
    if mat == 'armor':
        return metal(h, w, DARK, STEEL, r, .52)
    if mat == 'olive':
        return metal(h, w, OLIVE0, OLIVE1, r, .5)
    if mat == 'dark':
        return metal(h, w, SOOT, DARK * 1.2, r, .3, rebites=False)
    if mat == 'rust':
        return metal(h, w, RUST0, RUST1, r, .8)
    if mat == 'grille':
        return metal(h, w, DARK, STEEL, r, .7)
    if mat == 'hazard':
        return listras(h, w, r)
    if mat == 'vent':
        im = metal(h, w, DARK, STEEL, r, .4, rebites=False)
        for y in range(1, h - 1, 2):
            im[y, 1:-1] = SOOT * .8
        return im
    if mat == 'barrel':
        im = metal(h, w, SOOT * 1.3, STEEL * .9, r, .25, rebites=False)
        im[:, 0] = im[:, 0] * 1.25 + 8
        return im
    if mat == 'muzzle':
        return metal(h, w, STEEL * .8, LIGHT * .8, r, .5, rebites=False)
    if mat == 'blade':
        im = metal(h, w, STEEL, LIGHT, r, .25, borda=False, rebites=False)
        if w > h:                                # ponta amarela das pás
            im[:, :2] = HAZ
            im[:, -2:] = HAZ
        elif h > w:
            im[:2] = HAZ
            im[-2:] = HAZ
        return im
    if mat == 'led_red':
        return np.broadcast_to(RED * .8, (h, w, 3)).copy()
    if mat == 'led_verde':
        return np.broadcast_to(C(60, 230, 90) * .8, (h, w, 3)).copy()
    raise SystemExit('material? ' + mat)


def disco(im, glow, cx, cy, raio, cor, nucleo=None):
    h, w = im.shape[:2]
    y, x = np.mgrid[0:h, 0:w]
    d = np.hypot(x - cx, y - cy)
    im[d <= raio + 1] = SOOT
    m = d <= raio
    im[m] = cor
    glow[m, :3] = cor
    glow[m, 3] = 255
    if nucleo is not None:
        k = d <= max(.6, raio - 1.2)
        im[k] = nucleo
        glow[k, :3] = nucleo


def detalhe(tipo, im, glow, r):
    """Desenho especial de uma face. glow = RGBA da textura que brilha no escuro."""
    h, w = im.shape[:2]

    def luz(y0, y1, x0, x1, cor):
        im[y0:y1, x0:x1] = cor
        glow[y0:y1, x0:x1, :3] = cor
        glow[y0:y1, x0:x1, 3] = 255
    if tipo == 'rosto':              # 12x9: duas lentes inclinadas e um sensor central, lembrando a caveira do Wither
        im[1:7, 1:-1] = SOOT
        for x0 in (1, 7):
            luz(3, 5, x0, x0 + 4, RED)
            luz(3, 4, x0 + (1 if x0 == 1 else 0), x0 + (4 if x0 == 1 else 3), EMBER)
        im[2, 1:3] = im[2, 9:11] = STEEL
        luz(6, 7, 5, 7, RED * .8)
        im[7, 1:-1:2] = LIGHT * .8
    elif tipo == 'dentes':
        im[:] = SOOT
        im[:, ::2] = LIGHT * .75
    elif tipo == 'grade':            # radiador do nariz com faróis âmbar
        im[2:-2, 3:-3] = SOOT
        im[2:-2, 3:-3:2] = STEEL
        luz(3, 5, 1, 3, EMBER)
        luz(3, 5, w - 3, w - 1, EMBER)
    elif tipo == 'escape':           # bocal quente
        im[:] = SOOT
        luz(1, h - 1, 1, w - 1, FIRE)
        if h > 3 and w > 3:
            luz(h // 2 - 1 + h % 2, h // 2 + 1, w // 2 - 1, w // 2 + 1, EMBER)
    elif tipo == 'misseis':          # 5x5: quatro ogivas
        im[:] = SOOT
        for y in (1, 3):
            for x in (1, 3):
                im[y, x] = HAZ if (x + y) % 4 else RED * .8
    elif tipo == 'lente':            # 8x8: mira da torreta acima dos canos
        im[4:7, 1:7] = SOOT
        disco(im, glow, 3.5, 1.5, 1, RED, EMBER)
    elif tipo == 'boca':
        im[1, 1] = SOOT * .4
    elif tipo == 'led_topo':
        luz(0, 2, 0, 1, RED)
    else:
        raise SystemExit('detalhe? ' + tipo)


# ------------------------------------------------------------------ atlas
def monta():
    """Pinta cada caixa e empacota no atlas. Devolve (cor, brilho, modelo)."""
    cor = np.zeros((ATLAS, ATLAS, 4))
    brilho = np.zeros((ATLAS, ATLAS, 4))
    # caixas iguais do mesmo material podem dividir UV só se forem de partes repetidas; aqui cada uma tem a sua
    dims = []
    for i, (p, o, (w, h, d), mat, op) in enumerate(CAIXAS):
        W, H, D = (math.ceil(v) for v in (w, h, d))
        dims.append((D + H, 2 * (W + D), i, W, H, D))
    pos = {}
    linhas = []                      # prateleiras: [y, altura, x livre]
    y = 0
    for alt, larg, i, W, H, D in sorted(dims, key=lambda t: (-t[0], -t[1])):
        for l in linhas:
            if l[2] + larg <= ATLAS:
                pos[i] = (l[2], l[0])
                l[2] += larg
                break
        else:
            if y + alt > ATLAS:
                raise SystemExit('atlas cheio')
            linhas.append([y, alt, larg])
            pos[i] = (0, y)
            y += alt
    modelo = {n: {'pai': pai, 'pivo': piv, 'rot': rot, 'caixas': []} for n, (pai, piv, rot) in PARTES.items()}
    for alt, larg, i, W, H, D in dims:
        p, (x0, y0, z0), (w, h, d), mat, op = CAIXAS[i]
        u, v = pos[i]
        r = rng('drone', i, mat)
        faces = {'cima': (u + D, v, W, D), 'baixo': (u + D + W, v, W, D),
                 'dir': (u, v + D, D, H), 'frente': (u + D, v + D, W, H),
                 'esq': (u + D + W, v + D, D, H), 'tras': (u + 2 * D + W, v + D, W, H)}
        luz_face = {'cima': 1.12, 'baixo': .7, 'dir': .95, 'esq': .95, 'frente': 1.0, 'tras': .92}
        for f, (fx, fy, fw, fh) in faces.items():
            im = pinta(mat, fh, fw, r, f) * luz_face[f]
            gl = np.zeros((fh, fw, 4))
            if mat.startswith('led'):
                gl[..., :3] = im
                gl[..., 3] = 255
            if op.get(f):
                detalhe(op[f], im, gl, r)
            cor[fy:fy + fh, fx:fx + fw, :3] = im
            cor[fy:fy + fh, fx:fx + fw, 3] = 255
            brilho[fy:fy + fh, fx:fx + fw] = gl
        px, py, pz = PARTES[p][1]
        modelo[p]['caixas'].append([u, v, x0 - px, py - (y0 + h), z0 - pz, w, h, d])
    print('atlas: %d de %d linhas, %d caixas, %d partes' % (y, ATLAS, len(CAIXAS), len(PARTES)))
    # o shader do pack (céu poluído) escurece muito os mobs contra a luz: clareia os meios-tons
    cor[..., :3] = 255 * (np.clip(cor[..., :3], 0, 255) / 255) ** CLAREIA
    return cor, brilho, modelo


def escudo():
    """Hexágonos de energia (camada energySwirl quando o drone está com menos da metade da vida)."""
    n = 64
    y, x = np.mgrid[0:n, 0:n] / n
    melhor = np.full((n, n), 9.)
    seg = np.full((n, n), 9.)
    for cy in range(-1, 5):
        for cx in range(-1, 5):
            dx = (x * 4 - cx - .5 * (cy % 2))
            dy = (y * 4 - cy)
            d = np.hypot(dx, dy)
            menor = d < melhor
            seg = np.where(menor, melhor, np.minimum(seg, d))
            melhor = np.where(menor, d, melhor)
    borda = np.clip(1 - (seg - melhor) * 5, 0, 1)
    im = np.zeros((n, n, 4))
    im[..., :3] = RED * .75 * borda[..., None] + FIRE * .10
    im[..., 3] = 255
    return im


# ------------------------------------------------------------------ bloco do núcleo
def nucleo():
    r = rng('nucleo')
    lado = metal(16, 16, DARK, STEEL, r, .5)
    lado[0:2] = listras(2, 16, r, 4)
    lado[14:16] = listras(2, 16, r, 4) * .8
    gl = np.zeros((16, 16, 4))
    disco(lado, gl, 7.5, 7.5, 3.4, RED * .85, FIRE)
    disco(lado, gl, 7.5, 7.5, 1.1, EMBER)
    lado[7:9, 2:4] = lado[7:9, 12:14] = LIGHT
    topo = metal(16, 16, OLIVE0, OLIVE1, r, .45)
    topo[4:12, 4:12] = SOOT
    disco(topo, gl, 7.5, 7.5, 2.4, RED * .85, EMBER)
    for k in (5, 10):
        topo[4:12:3, k] = LIGHT * .8
    topo[0] = topo[-1] = listras(1, 16, r, 4)[0]
    topo[:, 0] = topo[:, -1] = listras(16, 1, r, 4)[:, 0]
    baixo = metal(16, 16, SOOT, DARK, r, .4)
    d = os.path.join(ASSETS, 'textures', 'block')
    salva(os.path.join(d, 'war_drone_core_lado.png'), lado)
    salva(os.path.join(d, 'war_drone_core_topo.png'), topo)
    salva(os.path.join(d, 'war_drone_core_baixo.png'), baixo)
    t = {'lado': 'kubejs:block/war_drone_core_lado', 'topo': 'kubejs:block/war_drone_core_topo',
         'baixo': 'kubejs:block/war_drone_core_baixo', 'particle': 'kubejs:block/war_drone_core_lado'}
    lados = ('north', 'south', 'east', 'west')

    def el(a, b, top=True):
        f = {s: {'texture': '#lado'} for s in lados}
        f['up'] = {'texture': '#topo'}
        f['down'] = {'texture': '#baixo'}
        return {'from': a, 'to': b, 'faces': f}
    modelo = {'parent': 'minecraft:block/block', 'textures': t,
              'elements': [el([1, 0, 1], [15, 14, 15]), el([4, 14, 4], [12, 16, 12])]}
    # cantoneiras: quatro colunas que saem da caixa
    for x in (0, 13):
        for z in (0, 13):
            modelo['elements'].append({'from': [x, 0, z], 'to': [x + 3, 15, z + 3], 'faces': {
                s: {'texture': '#baixo' if s == 'down' else '#topo' if s == 'up' else '#lado', 'uv': [0, 1, 3, 16] if s in lados else [0, 0, 3, 3]}
                for s in lados + ('up', 'down')}})
    grava_json(os.path.join(ASSETS, 'models', 'block', 'war_drone_core.json'), modelo)


# ------------------------------------------------------------------ Wither vanilla (projéteis e reserva)
def vanilla():
    """wither.png 64x64 em 2x: metal do drone no mapa inteiro + rosto nas cabeças; a caixa (0,35) 8x8x8 é o projétil."""
    k = 2
    for nome, tom in (('wither', None), ('wither_invulnerable', CYAN)):
        r = rng('vanilla', nome)
        im = metal(64 * k, 64 * k, DARK, STEEL, r, .5, borda=False, rebites=False)

        def rosto(u, v, w):
            s = im[(v) * k:(v + w) * k, u * k:(u + w) * k]
            s[:] = metal(w * k, w * k, SOOT, DARK, r, .3)
            a = w * k
            s[int(a * .35):int(a * .55), int(a * .1):int(a * .42)] = RED
            s[int(a * .35):int(a * .55), int(a * .58):int(a * .9)] = RED
            s[int(a * .75):int(a * .9), 1:-1:2] = LIGHT * .7
        rosto(8, 8, 8)        # cabeça central (texOffs 0,0, 8³)
        rosto(38, 6, 6)       # cabeças laterais (texOffs 32,0, 6³)
        # projétil: ogiva com faixa de aviso, nariz e bocal quente
        u, v, s = 0, 35, 8
        for fx in range(4):
            f = metal(s * k, s * k, OLIVE0, OLIVE1, r, .4)
            f[4:8] = listras(4, s * k, r, 6)
            im[(v + s) * k:(v + 2 * s) * k, (u + fx * s) * k:(u + (fx + 1) * s) * k] = f
        for fx in (1, 2):
            f = metal(s * k, s * k, SOOT, DARK, r, .3)
            im[v * k:(v + s) * k, (u + fx * s) * k:(u + (fx + 1) * s) * k] = f
        cor = CYAN if tom is not None else RED
        for face, c2 in ((1, cor), (3, FIRE)):
            sub = im[(v + s) * k:(v + 2 * s) * k, (u + face * s) * k:(u + (face + 1) * s) * k]
            disco(sub, np.zeros(sub.shape[:2] + (4,)), 7.5, 7.5, 4.6, c2, EMBER if tom is None else C(235, 250, 255))
        if tom is not None:
            im = im * .6 + tom * .4
        salva(os.path.join(RP, 'textures', 'entity', 'wither', nome + '.png'), im)
    salva(os.path.join(RP, 'textures', 'entity', 'wither', 'wither_armor.png'), escudo())


# ------------------------------------------------------------------ gravação
def salva(p, im):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    if im.shape[2] == 3:
        im = np.dstack([im, np.full(im.shape[:2], 255.)])
    Image.fromarray(np.clip(im, 0, 255).astype('uint8'), 'RGBA').save(p, optimize=True)


def grava_json(p, d):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(d, f, indent=2)
        f.write('\n')


def num(v):
    return round(float(v), 4)


def grava_js(modelo):
    ls = ['// GERADO por scripts/gen_drone_wither.py: não editar à mão. Modelo do W.I.T.H.E.R. War Drone (atlas %d x %d).' % (ATLAS, ATLAS),
          '// Cada parte: [nome, pai, [pivô relativo ao pai], [rotação em radianos], [[u, v, x, y, z, w, h, d], ...]].',
          'global.WAR_DRONE_MODELO = {', '  atlas: %d,' % ATLAS, '  rotores: %s,' % json.dumps(ROTORES), '  partes: [']
    feitas = []

    def rel(n):
        pai, (x, y, z), rot = PARTES[n]
        if pai is None:
            return [x, 24 - y, z]
        a, b, c = PARTES[pai][1]
        return [x - a, b - y, z - c]
    for n in PARTES:                 # os pais vêm antes na tabela
        assert PARTES[n][0] is None or PARTES[n][0] in feitas
        feitas.append(n)
        ls.append('    [%s, %s, %s, %s, %s],' % (
            json.dumps(n), json.dumps(PARTES[n][0]), json.dumps([num(v) for v in rel(n)]),
            json.dumps([num(math.radians(v)) for v in PARTES[n][2]]),
            json.dumps([[num(v) for v in c] for c in modelo[n]['caixas']])))
    ls[-1] = ls[-1].rstrip(',')
    ls += ['  ]', '}', '']
    with open(os.path.join(KJS, 'startup_scripts', 'drone_wither_modelo.js'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(ls))


# ------------------------------------------------------------------ prévia (z-buffer de pontos)
def rot_mat(rx, ry, rz):             # ModelPart: Z * Y * X
    cx, sx, cy, sy, cz, sz = (f(a) for a in (rx, ry, rz) for f in (math.cos, math.sin))
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return Z @ Y @ X


def previa(cor, brilho, modelo, arq, yaw, pitch, tam=700, esc=9):
    M = {}
    pts, cols = [], []
    for n, (pai, piv, rot) in PARTES.items():
        x, y, z = piv
        a = PARTES[pai][1] if pai else (0, 24, 0)
        t = np.array([x - a[0], a[1] - y, z - a[2]], float)
        R = rot_mat(*(math.radians(v) for v in rot))
        PR, PT = M[pai] if pai else (np.eye(3), np.zeros(3))
        R, t = PR @ R, PR @ t + PT
        M[n] = (R, t)
        for u, v, x, y, z, w, h, d in modelo[n]['caixas']:
            W, H, D = math.ceil(w), math.ceil(h), math.ceil(d)
            k = 5
            for f, (fu, fv, fw, fh) in {'cima': (u + D, v, W, D), 'baixo': (u + D + W, v, W, D), 'dir': (u, v + D, D, H),
                                        'frente': (u + D, v + D, W, H), 'esq': (u + D + W, v + D, D, H), 'tras': (u + 2 * D + W, v + D, W, H)}.items():
                b, a_ = np.mgrid[0:fh * k, 0:fw * k]
                s, q = (a_ + .5) / (fw * k), (b + .5) / (fh * k)
                o = np.zeros(s.shape)
                P = {'cima': (x + s * w, o + y, z + d - q * d), 'baixo': (x + s * w, o + y + h, z + d - q * d),
                     'dir': (o + x, y + q * h, z + d - s * d), 'frente': (x + s * w, y + q * h, o + z),
                     'esq': (o + x + w, y + q * h, z + s * d), 'tras': (x + w - s * w, y + q * h, o + z + d)}[f]
                nrm = R @ np.array({'cima': (0, -1, 0), 'baixo': (0, 1, 0), 'dir': (-1, 0, 0), 'frente': (0, 0, -1), 'esq': (1, 0, 0), 'tras': (0, 0, 1)}[f], float)
                tx, ty = fu + a_ // k, fv + b // k
                c = cor[ty, tx, :3] * (.62 + .38 * max(0, float(nrm @ np.array([-.3, -.8, -.5]))))
                g = brilho[ty, tx]
                c = np.where(g[..., 3:] > 0, g[..., :3], c)
                pts.append((R @ np.stack([p.ravel() for p in P])).T + t)
                cols.append(c.reshape(-1, 3))
    P, K = np.vstack(pts), np.vstack(cols)
    V = rot_mat(math.radians(pitch), 0, 0) @ rot_mat(0, math.radians(yaw), 0)
    Q = P @ V.T
    X = (tam / 2 + Q[:, 0] * esc).astype(int)
    Y = (tam / 2 + (Q[:, 1] + 10) * esc).astype(int)
    ordem = np.argsort(-Q[:, 2])      # frente = -z: o mais perto por último
    im = np.full((tam, tam, 3), (120, 104, 92), float)
    for ox in (0, 1):
        for oy in (0, 1):
            xx, yy = X[ordem] + ox, Y[ordem] + oy
            ok = (xx >= 0) & (xx < tam) & (yy >= 0) & (yy < tam)
            if ox == oy == 0:
                buf = np.full(tam * tam, 1e9)
            idx = yy[ok] * tam + xx[ok]
            zz = Q[ordem][ok, 2]
            np.minimum.at(buf, idx, zz)
    for ox in (0, 1):
        for oy in (0, 1):
            xx, yy = X + ox, Y + oy
            ok = (xx >= 0) & (xx < tam) & (yy >= 0) & (yy < tam)
            idx = yy[ok] * tam + xx[ok]
            v = Q[ok, 2] <= buf[idx] + .15
            im.reshape(-1, 3)[idx[v]] = K[ok][v]
    Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(arq)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--previa', metavar='PASTA')
    a = ap.parse_args()
    cor, brilho, modelo = monta()
    d = os.path.join(ASSETS, 'textures', 'entity')
    salva(os.path.join(d, 'war_drone.png'), cor)
    salva(os.path.join(d, 'war_drone_glow.png'), brilho)
    salva(os.path.join(d, 'war_drone_shield.png'), escudo())
    grava_js(modelo)
    nucleo()
    vanilla()
    if a.previa:
        os.makedirs(a.previa, exist_ok=True)
        for nome, yaw, pitch in (('frente', 25, -12), ('lado', 80, -8), ('tras', 205, -20), ('cima', 30, -55)):
            previa(cor, brilho, modelo, os.path.join(a.previa, nome + '.png'), yaw, pitch)


if __name__ == '__main__':
    main()
