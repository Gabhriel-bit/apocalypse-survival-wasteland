"""Gera o resource pack "Apocalypse Survival - World": blocos, itens, armaduras e baús na paleta da capa.

Uso:  python -I scripts/gen_mundo.py --vanilla CLIENTE_1.20.1.jar --mods PASTA_DOS_JARS      (Pillow e numpy)

Parte das texturas do vanilla 1.20.1 (e de mods de licença MIT: Mekanism, Generators, Tools, SecurityCraft e Lootr) e
passa cada uma por uma "receita" conforme o material: concreto descascado, tijolo com fuligem, chapa enferrujada, vidro
sujo, madeira queimada. Blocos em 32x (o dobro do vanilla, com o mesmo desenho), itens em 16x. Nada vem do LAST DAYS,
que este pack substitui, nem de mod com direitos reservados.
Os blocos mais comuns da cidade têm variantes (rachado, furado, mais sujo) sorteadas por blockstate.
Água, telas de destruição e luzes ficam com o desenho do vanilla. Mobs e sons: vanilla (e Tissou's nos zumbis).
A mesma entrada gera sempre a mesma saída (semente = nome do arquivo). Créditos: CREDITS.txt dentro do pack.
"""
import argparse
import json
import os
import shutil
import sys
from concurrent.futures import ProcessPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(ROOT, 'scripts'))
from gen_interface import (C, RUST0, RUST1, RUST2, SOOT, Jars, cheio, fbm, lum, metal, mix, noise,  # noqa: E402
                           semente, sm, up)
import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402

RP = os.path.join(ROOT, 'pack', 'resourcepacks', 'Apocalypse Survival - World')
N = 32

# tintas gastas: as 16 cores do vanilla puxadas para a paleta da capa
COR = dict(white=(196, 186, 172), light_gray=(134, 126, 116), gray=(74, 68, 66), black=(30, 25, 24), red=(136, 34, 24),
           orange=(178, 82, 26), yellow=(178, 128, 34), lime=(112, 134, 34), green=(52, 84, 26), cyan=(30, 96, 94),
           light_blue=(84, 126, 150), blue=(38, 50, 112), purple=(80, 44, 70), magenta=(120, 52, 80), pink=(152, 96, 92),
           brown=(96, 54, 24))
# blocos com variantes sorteadas: nome -> pesos (normal, 1ª variante, ...)
PESOS = {n: [16, 3, 1] for n in ('bricks', 'stone_bricks', 'smooth_stone', 'stone', 'polished_andesite', 'polished_diorite',
                                 'polished_granite', 'andesite', 'cobblestone', 'deepslate_bricks', 'deepslate_tiles')}
PESOS.update({c + '_concrete': [22, 9, 6, 1] for c in COR})
PESOS.update({c + '_terracotta': [15, 5] for c in COR}, terracotta=[15, 5], iron_block=[10, 5, 2])
PESOS.update({c + '_stained_glass': [3, 1] for c in COR}, glass=[3, 1])


def png(a, *rel):
    p = os.path.join(RP, 'assets', *rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im = Image.fromarray(np.clip(a, 0, 255).round().astype('uint8'), 'RGBA')
    if np.all(a[..., 3] >= 255):
        im = im.convert('RGB')
    im.save(p, optimize=True)


def texto(s, *rel):
    p = os.path.join(RP, *rel)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(s)


# ---------------------------------------------------------------- receitas

def rachadura(h, w, r, n):
    m = np.zeros((h, w))
    for _ in range(n):
        y, x, a = r.integers(0, h), r.integers(0, w), r.random() * 6.28
        for _ in range(int(r.integers(h // 2, h * 1.3))):
            m[int(y) % h, int(x) % w] = 1
            a += r.normal(0, .22)
            y, x = y + np.sin(a), x + np.cos(a)
            if r.random() < .09:
                a += r.choice([-1, 1]) * .9
    return m


def racha(c, r, n):
    m = rachadura(*c.shape[:2], r, n)
    c = np.where(m[..., None] > 0, c * .35, c)
    luz = np.roll(m, 1, 0) * (1 - m)
    return np.where(luz[..., None] > 0, c * 1.18 + 5, c)


def suja(a, r, des=.55, dark=.70, tinta=(1.05, .95, .88), fuligem=.55, rust=0., trincas=0):
    """Mesmo desenho, com menos cor, fuligem em manchas e, se for metal, ferrugem."""
    h, w = a.shape[:2]
    c = a[..., :3]
    L = lum(c)[..., None]
    c = c * (1 - des) + L * des
    c = c * dark * C(*tinta) * (.88 + .24 * noise(h, w, 1, r))[..., None]
    c = mix(c, c * C(.30, .25, .23), sm(.48, .80, fbm(h, w, h / 2.2, r, 4)) * fuligem)
    if rust:
        q, s = fbm(h, w, h / 3, r), noise(h, w, 1, r)
        fer = mix(cheio(RUST0, h, w), cheio(RUST1 * 1.05, h, w), s)
        fer = mix(fer, cheio(RUST2, h, w), sm(.90, 1, s))
        c = mix(c, fer * (.30 + .55 * L / 200), sm(.70 - rust * .4, .90 - rust * .4, q) * .85)
    if trincas:
        c = racha(c, r, trincas)
    return np.dstack([c, a[..., 3]])


def opaco(c):
    return np.dstack([c, np.full(c.shape[:2], 255.)])


def chapa(r, rust):
    """Bloco de ferro: chapa escura parafusada."""
    m = metal(N, N, r, rust) * .98
    m[0] *= 1.5
    m[:, 0] *= 1.35
    m[-1] *= .35
    m[:, -1] *= .45
    for y in (3, N - 5):
        for x in (3, N - 5):
            m[y:y + 2, x:x + 2] = C(150, 112, 84)
            m[y + 2, x:x + 2] = SOOT
            m[y, x] = C(200, 160, 124)
    return opaco(m)


def concreto(cor, r, v, asfalto=False):
    """Tinta gasta por cima de cimento, com fuligem. v: 0 e 1 inteiro, 2 rachado, 3 com o vergalhão à mostra."""
    b = cheio(C(62, 56, 54) if asfalto else C(104, 95, 91), N, N)
    b = b * (.80 + .22 * noise(N, N, 1, r) + .18 * fbm(N, N, 8, r))[..., None]
    falha = sm(.50, .60, fbm(N, N, 9, r, 4) * .7 + noise(N, N, 1, r) * .3)
    b = mix(b, cheio(cor, N, N) * (.62 + .25 * noise(N, N, 1, r))[..., None], (1 - falha) * .72)
    b = mix(b, b * C(.32, .26, .23), sm(.52, .90, fbm(N, N, 18, r, 4) * .8 + noise(N, N, 2, r) * .2) * .75)
    if v:
        b = racha(b, r, 1)
    if v == 3:
        y, x = np.mgrid[:N, :N]
        d = np.hypot((y - 15.5) / 1.1, x - 15.5) + (fbm(N, N, 7, r, 4) - .5) * 17
        buraco = d < 9.5
        fundo = cheio(C(52, 44, 40), N, N) * (.45 + .75 * np.repeat(np.repeat(r.random((N // 2, N // 2)), 2, 0), 2, 1))[..., None]
        fundo *= (.45 + .55 * np.clip(d / 9.5, 0, 1))[..., None]
        b = np.where(buraco[..., None], fundo, b)
        borda = (d >= 9.5) & (d < 11)
        b = np.where(borda[..., None], b * np.where(y > 15, 1.25, .62)[..., None], b)
        for xx in (11, 20):
            for yy in np.where(buraco[:, xx])[0]:
                b[yy, xx] = RUST2 * (.55 + .3 * r.random())
                b[yy, xx + 1] = RUST0 * .8
    return opaco(b * .86)


def vidro(a, cor, r, quebrado):
    """Caixilho enferrujado, vidro encardido e, na variante, trincado."""
    L = fbm(N, N, 10, r)
    sujo = mix(cheio(C(*cor) if cor else C(120, 104, 86), N, N), cheio(C(44, 30, 24), N, N), L)
    claro, medio, opc = (0, 0, 255) if not cor else (90, 120, 170)
    al = np.where(sm(.45, .7, L) > .5, medio, claro).astype(float)
    al = np.where(r.random((N, N)) < sm(.5, .85, L) * .55, opc, al)
    if quebrado:
        m = rachadura(N, N, r, 2) > 0
        sujo, al = np.where(m[..., None], C(196, 180, 160), sujo), np.where(m, max(opc, 200), al)
    e = np.zeros((N, N), bool)
    e[:2] = e[-2:] = e[:, :2] = e[:, -2:] = True
    return np.dstack([np.where(e[..., None], metal(N, N, r, .8), sujo), np.where(e, 255, al)])


METAL = ('iron_trapdoor', 'iron_door_top', 'iron_door_bottom', 'cut_copper', 'copper_block', 'netherite_block', 'anvil', 'anvil_top',
         'chipped_anvil_top', 'damaged_anvil_top', 'cauldron_side', 'cauldron_top', 'cauldron_bottom', 'cauldron_inner', 'hopper_outside',
         'hopper_top', 'hopper_inside', 'chain', 'rail', 'rail_corner', 'powered_rail', 'powered_rail_on', 'detector_rail', 'iron_bars',
         'blast_furnace_side', 'blast_furnace_top', 'smoker_side', 'stonecutter_side')
TERRA = ('dirt', 'coarse_dirt', 'rooted_dirt', 'farmland', 'farmland_moist', 'grass_block_side', 'podzol_side', 'podzol_top', 'mud',
         'packed_mud', 'dirt_path_top', 'dirt_path_side')
VERDE = ('grass_block_top', 'grass_block_side_overlay', 'grass', 'fern', 'tall_grass_top', 'tall_grass_bottom', 'vine',
         'large_fern_top', 'large_fern_bottom', 'lily_pad')
# chão a perder de vista: mancha de fuligem larga aqui viraria um quadriculado, então só entra o grão fino
CHAO = ('snow', 'powder_snow', 'grass_block_snow', 'sand', 'red_sand', 'gravel', 'clay', 'ice', 'packed_ice', 'blue_ice', 'frosted_ice_0', 'frosted_ice_1',
        'frosted_ice_2', 'frosted_ice_3', 'moss_block', 'mycelium_top', 'mycelium_side', 'netherrack', 'end_stone', 'soul_sand',
        'soul_soil', 'crimson_nylium', 'warped_nylium')
PEDRA = ('stone', 'andesite', 'diorite', 'granite', 'gravel', 'tuff', 'deepslate', 'basalt', 'quartz')
LUZ = ('lava', 'fire', 'magma', 'torch', 'lantern', 'lamp', 'redstone', 'glow', 'froglight', 'candle', 'portal', 'beacon', 'sea_')
MADEIRA = ('planks', '_log', 'door', 'bookshelf', 'barrel', 'stripped', 'crafting')


def bloco(n, a):
    """Textura de um bloco do vanilla -> lista de texturas (a normal e as variantes)."""
    k = N // a.shape[1]
    a = up(a, k)
    W = a.shape[1]
    cor = next((c for c in sorted(COR, key=len, reverse=True) if n.startswith(c + '_')), None)
    nv = len(PESOS.get(n, [1]))

    def quadros(f):       # animação: cada quadro com a mesma semente, para a sujeira não piscar
        return np.vstack([f(a[i * W:(i + 1) * W], semente(n)) for i in range(a.shape[0] // W)])

    def tem(*ps):
        return any(p in n for p in ps)

    def var(f):
        return [f(semente(n + (str(v) if v else '')), v) for v in range(nv)]
    if n.endswith('_concrete') and cor:
        return var(lambda r, v: concreto(C(*COR[cor]), r, v, cor in ('gray', 'black')))
    if n.endswith('terracotta') and 'glazed' not in n:
        base = (C(*COR[cor]) if cor else C(126, 70, 44)) * .5 + C(96, 58, 42) * .5
        return var(lambda r, v: concreto(base, r, v))
    if n == 'iron_block':
        return var(lambda r, v: chapa(r, .35 + .15 * v))
    if n in METAL:
        return [quadros(lambda x, r: suja(x, r, .8, .66, (1.12, .92, .80), .4, rust=.7))]
    if n.endswith('_ore'):
        return [quadros(lambda x, r: np.dstack([x[..., :3] * .66, x[..., 3]]))]
    if 'glass' in n and n != 'tinted_glass':
        if 'pane' in n:
            return [np.dstack([a[..., :3] * .5 * C(1.2, .8, .6), a[..., 3]])]
        return var(lambda r, v: vidro(a, COR[cor] if cor else None, r, v))
    if tem('brick') and not tem('stone', 'quartz', 'tile', 'nether', 'deepslate'):
        return var(lambda r, v: suja(a, r, .42, .62, (1.02, .84, .77), .6 + .12 * v, trincas=v // 2))
    if n in CHAO:                        # a neve vira cinza
        e = .58 if 'snow' in n else .62
        return [quadros(lambda x, r: suja(x, r, .6, e, (1.03, .96, .90), .08))]
    if tem(*PEDRA) and not tem('redstone', 'glow', 'sandstone', 'stonecutter'):
        if nv > 1:
            return var(lambda r, v: suja(a, r, .75, .62, (1.04, .96, .91), .7 + .08 * v, trincas=v // 2))
        return [quadros(lambda x, r: suja(x, r, .75, .66 if 'quartz' in n else .62, (1.04, .96, .91), .7))]
    if n in TERRA:
        return [quadros(lambda x, r: suja(x, r, .55, .56, (1.06, .90, .80), .15))]
    if n in VERDE or 'leaves' in n:      # o jogo pinta por cima com o colormap seco do pack Ambiente
        return [quadros(lambda x, r: np.dstack([x[..., :3] * (.44 + .22 * noise(W, W, 1, r))[..., None], x[..., 3]]))]
    if tem(*LUZ):
        return [quadros(lambda x, r: np.dstack([x[..., :3] * C(1, .92, .80), x[..., 3]]))]
    if tem(*MADEIRA):
        return [quadros(lambda x, r: suja(x, r, .55, .58, (1.06, .88, .76), .85))]
    return [quadros(lambda x, r: suja(x, r, .42, .72, (1.06, .92, .82), .45))]


FERRO = ('iron', 'bucket', 'chain', 'shears', 'flint_and', 'minecart', 'hopper', 'cauldron')
ITEM_FORA = ('clock', 'compass', 'spawn_egg', 'music', 'redstone', 'glow', 'potion', 'overlay', 'empty_', 'light', 'barrier', 'structure_void')
ENTIDADES = ('chest/', 'bed/', 'signs/', 'shulker/', 'decorated_pot/', 'boat/', 'chest_boat/', 'minecart', 'armorstand/', 'bell/', 'shield')
MODS = {      # só licença MIT
    'mekanism': ('textures/block/', 'textures/item/', 'textures/entity/', 'textures/models/armor/'),
    'mekanismgenerators': ('textures/block/', 'textures/item/', 'textures/entity/'),
    'mekanismtools': ('textures/item/', 'textures/entity/', 'textures/models/armor/'),
    'securitycraft': ('textures/block/', 'textures/item/', 'textures/entity/', 'textures/models/armor/'),
    'lootr': ('textures/block/', 'textures/chest', 'textures/shulker'),
}
MOD_FORA = ('liquid', 'overlay', '_led', 'led_', 'glow', 'laser', 'effect', 'robit', 'hud', 'jetpack_flame')


def textura(ns, rel, a):
    """Decide a receita de um arquivo. Devolve {caminho: imagem}."""
    n = rel.split('/')[-1][:-4]
    r = semente(rel)
    if ns == 'minecraft':
        if rel.startswith('textures/block/'):
            if n.startswith(('destroy_stage', 'water_', 'debug')) or a.shape[1] != 16:
                return {}
            return {rel[:-4] + (f'_{v}' if v else '') + '.png': o for v, o in enumerate(bloco(n, a))}
        if rel.startswith('textures/item/'):
            if a.shape[1] != 16 or any(q in n for q in ITEM_FORA):
                return {}
            fe = n.startswith(FERRO)
            return {rel: np.vstack([suja(a[i * 16:i * 16 + 16], semente(n), .55 if fe else .28, .84 if fe else .88, (1.03, .96, .91), .30, rust=.28 if fe else 0)
                                    for i in range(a.shape[0] // 16)])}
        if rel.startswith('textures/painting/'):
            return {rel: suja(a, r, .45, .72, (1.10, .94, .78), .6)}
        if rel.startswith('textures/models/armor/'):
            if 'overlay' in n:
                return {}
            fe = n.startswith(('iron', 'chain'))
            return {rel: suja(up(a, 2), r, .55 if fe else .35, .64 if fe else .74, (1.06, .94, .85), .6, rust=.75 if fe else .12)}
        # baús, camas, placas...: madeira escura; as ferragens (cinza) pegam ferrugem
        if 'shulker/' in rel and n == 'spark' or '_pattern' in rel or 'entity/shield/' in rel:   # estampas: o jogo tinge
            return {}
        bau = rel.startswith('textures/entity/chest/') and not n.startswith('ender')
        if bau and n.startswith('christmas'):       # o jogo troca os baús de 24 a 26/12; aqui eles ficam iguais aos outros
            a = J.le(ns, rel.replace('christmas', 'normal'))
        a = up(a, 2)
        fer = suja(a, semente(rel + 'f'), .85, .80, (1.10, .92, .80), .35, rust=.75)
        mad = suja(a, r, .50, .68, (1.06, .90, .78), .75)
        c = a[..., :3]
        cinza = (c.max(-1) - c.min(-1) < 16) & (lum(c) > 60)
        if not rel.startswith(('textures/entity/chest/', 'textures/entity/bell', 'textures/entity/minecart', 'textures/entity/shield')):
            cinza[:] = False
        if bau:       # aro da madeira vira cantoneira de ferro enferrujado
            aro = (lum(c) > 24) & (lum(c) < 78)
            h, w = aro.shape
            mad = np.where(aro[..., None], np.dstack([metal(h, w, semente(rel + 'a'), .85) * 1.25, a[..., 3]]), mad)
        return {rel: np.where(cinza[..., None], fer, mad)}
    if any(q in rel for q in MOD_FORA):
        return {}
    k = 2 if a.shape[1] == 16 and '/block/' in rel else 1
    W = a.shape[1] * k
    a = up(a, k)
    item = '/item/' in rel
    if ns == 'lootr':
        q = dict(des=.45, dark=.72, tinta=(1.08, .90, .76), fuligem=.7)
    else:
        q = dict(des=.25, dark=.88 if item else .78, tinta=(1.06, .95, .87), fuligem=.25 if item else .5, rust=.10 if item else .30)
    if a.shape[0] % W or '/block/' not in rel:
        return {rel: suja(a, r, **q)}
    return {rel: np.vstack([suja(a[i * W:(i + 1) * W], semente(rel), **q) for i in range(a.shape[0] // W)])}


# ---------------------------------------------------------------- execução

J = None


def abre(vanilla, mods):
    global J
    J = Jars(vanilla, mods)


def faz(t):
    ns, rel = t
    out = textura(ns, rel, J.le(ns, rel))
    for p, a in out.items():
        png(a, ns, p)
        if J.tem(ns, rel + '.mcmeta'):      # animação: o jogo só lê o .mcmeta do mesmo pack da imagem
            texto(J.bruto(ns, rel + '.mcmeta').decode('utf-8').replace('\r\n', '\n'), 'assets', ns, p + '.mcmeta')
    return len(out)


def blockstates(j):
    """Sorteio das variantes. Concreto e vidro também giram, para a parede não repetir o mesmo desenho."""
    feitos = 0
    for n, pesos in sorted(PESOS.items()):
        pai = json.loads(j.bruto('minecraft', f'models/block/{n}.json'))
        if 'cube_all' not in pai['parent']:
            raise SystemExit(f'{n}: modelo não é cube_all')
        lista = []
        for v, p in enumerate(pesos):
            m = n + (f'_{v}' if v else '')
            if v:
                texto(json.dumps({**pai, 'textures': {'all': f'minecraft:block/{m}'}}) + '\n', 'assets', 'minecraft', 'models', 'block', m + '.json')
            giros = (0, 90, 180, 270) if n.endswith(('concrete', 'terracotta')) else (0,)
            for g in giros:
                lista.append({'model': f'minecraft:block/{m}', **({'y': g} if g else {}), 'weight': p})
        texto(json.dumps({'variants': {'': lista}}) + '\n', 'assets', 'minecraft', 'blockstates', n + '.json')
        feitos += 1
    return feitos


def lua(j):
    a = up(j.le('minecraft', 'textures/environment/moon_phases.png'), 4)
    h, w = a.shape[:2]
    t = np.clip(lum(a[..., :3]) / 210, 0, 1) * (.75 + .5 * fbm(h, w, 14, semente('lua')))
    cs = np.array([(0, 0, 0), (70, 6, 4), (190, 30, 14), (255, 110, 54)], float)
    png(np.dstack([np.interp(t, [0, .3, .7, 1.1], cs[:, i]) for i in range(3)] + [a[..., 3]]), 'minecraft/textures/environment/moon_phases.png')


CREDITOS = '''Apocalypse Survival - World
============================

Made for the Apocalypse Survival modpack by scripts/gen_mundo.py.

Recolored from MIT-licensed projects. The modified files keep the license of the original project:
- Mekanism, Mekanism Generators and Mekanism Tools: MIT, Copyright (c) Aidan C. Brady
- SecurityCraft: MIT, Copyright (c) The SecurityCraft development team
- Lootr: MIT, Copyright (c) noobanidus and the Lootr contributors

Adapted data files from MIT-licensed projects, in kubejs/data (Lost Cities city styles and world style):
- The Lost Cities: MIT, Copyright (c) McJty
- Lost Cities Modern Tweaks: MIT, Copyright (c) 2024 Mianzhi Wang (morriswmz)

'''


def main():
    from gen_interface import CREDITOS as ci
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--vanilla', required=True)
    ap.add_argument('--mods', required=True)
    a = ap.parse_args()
    shutil.rmtree(os.path.join(RP, 'assets'), ignore_errors=True)
    abre(a.vanilla, a.mods)
    fila = [('minecraft', n) for p in ('block/', 'item/', 'painting/', 'models/armor/') for n in J.nomes('minecraft', 'textures/' + p)]
    fila += [('minecraft', n) for e in ENTIDADES for n in J.nomes('minecraft', 'textures/entity/' + e)]
    fila += [(ns, n) for ns, ps in MODS.items() for p in ps for n in J.nomes(ns, p)]
    with ProcessPoolExecutor(6, initializer=abre, initargs=(a.vanilla, a.mods)) as ex:
        n = sum(ex.map(faz, fila, chunksize=40))
    lua(J)
    b = blockstates(J)
    mit = ci[ci.index('MIT license text'):ci.index('GPL-3.0 and LGPL')].replace('projects above', 'projects above')
    texto(CREDITOS + mit + '\nMinecraft textures are based on the originals by Mojang Studios. NOT AN OFFICIAL MINECRAFT PRODUCT.\n', 'CREDITS.txt')
    texto('{\n  "pack": {\n    "pack_format": 15,\n    "description": "Apocalypse Survival: burnt city blocks, items, armor and chests"\n  }\n}\n', 'pack.mcmeta')
    capa = Image.open(os.path.join(ROOT, 'art', 'apocalypse-survival-cover.png')).convert('RGB')
    capa.resize((128, 128), Image.LANCZOS).save(os.path.join(RP, 'pack.png'), optimize=True)
    print('texturas:', n + 1, 'de', len(fila), 'arquivos; blockstates com variantes:', b, '->', RP)


if __name__ == '__main__':
    from a_mano import guarda
    with guarda(RP):     # o que foi desenhado à mão na pasta não se perde
        main()
