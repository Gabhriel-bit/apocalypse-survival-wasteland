"""Neve sem buracos: o que o jogo deixa descoberto no inverno (lajes, escadas, entulho, papéis, folhas, mato).

Uso:  python scripts/gen_neve.py --vanilla CLIENTE_1.20.1.jar      (Pillow e numpy; do jar só se lê a lista de lajes e escadas)

A neve do jogo só pousa em cima de um bloco de face inteira e numa casa vazia. São dois casos, sem nenhum bloco novo:
1. Laje, escada e entulho alto têm a casa de cima vazia. A etiqueta snow_layer_can_survive_on deixa a neve do próprio jogo pousar ali;
   ela cai, se acumula e derrete como sempre. O Fusion (já está no pack) só abaixa o desenho até a superfície de verdade.
2. Papel, folha seca, mancha, mato e entulho baixo ocupam a casa. Quando há neve ao lado, é ela que estende uma camada por cima.
   É só desenho: nenhum bloco muda, e some quando a neve do lado derrete. Quem desenha é a neve, e não o mato, por causa da luz: o shader
   escolhe a luz pelo bloco dono do desenho, e neve desenhada pelo mato sai com luz de folha, bem mais clara que a neve ao redor.
   Só onde a neve encosta apenas na diagonal ou em outra altura o próprio bloco desenha a camada, com a textura escurecida para compensar.
O arbusto seco, que ficava laranja o ano inteiro, ganha um desenho nevado quando há neve encostada.
As texturas de neve rala e a do arbusto são desenhadas aqui, sem partir de nenhuma imagem; o resto usa a neve que o pack já mostra.
"""
import argparse, json, os, shutil, zipfile
import numpy as np
from PIL import Image

K = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'pack', 'kubejs')
A = os.path.join(K, 'assets', 'apocalypse')
MOD, TEX, REGRA = (os.path.join(A, *p) for p in (('models', 'block', 'snow'), ('textures', 'block', 'snow'), ('fusion', 'model_modifiers', 'blocks')))
TAG = os.path.join(K, 'data', 'minecraft', 'tags', 'blocks', 'snow_layer_can_survive_on.json')
NEVE = 'minecraft:block/snow'
LAJES_MOD = ['tfmg:asphalt_slab', 'doomsday_decoration:ironsheetsteps_1', 'doomsday_decoration:ironsheetsteps_4', 'doomsday_decoration:carvedwoodenboardsteps']
ESCADAS_MOD = ['tfmg:asphalt_stairs', 'doomsday_decoration:ironsheetstaircase_1', 'doomsday_decoration:ironsheetstaircase_4']
MONTES = {'apocalypse:rubble_mid': ('monte_medio', 4, 5.5), 'apocalypse:rubble_high': ('monte_alto', 7.5, 10)}
PISO = ['apocalypse:' + n for n in ('floor_grime', 'ground_coal', 'ground_coal_thin', 'ground_moss', 'ground_moss_thin', 'ground_mud', 'ground_mud_thin', 'ground_rust', 'ground_rust_thin', 'ground_soil', 'ground_soil_thin', 'leaf_litter', 'leaf_litter_thin', 'leaf_litter_thick', 'puddle', 'oil_stain', 'skid_marks', 'flat_carton', 'debris_card', 'debris_panel', 'debris_plank', 'debris_rag', 'debris_shard', 'debris_sheet', 'debris_tile', 'rubble_low')] \
    + ['doomsday_decoration:' + n for n in ('newspaper', 'newspaper_2', 'wastepaper_1', 'wastepaper_2')] \
    + (MATO := ['minecraft:' + n for n in ('grass', 'fern', 'dead_bush', 'moss_carpet', 'dandelion', 'poppy', 'blue_orchid', 'allium', 'azure_bluet', 'red_tulip', 'orange_tulip', 'white_tulip', 'pink_tulip', 'oxeye_daisy', 'cornflower', 'lily_of_the_valley', 'brown_mushroom', 'red_mushroom', 'sweet_berry_bush')])
DUPLAS = ['minecraft:tall_grass', 'minecraft:large_fern', 'minecraft:rose_bush', 'minecraft:lilac', 'minecraft:peony', 'minecraft:sunflower']
TRILHOS = ['minecraft:rail', 'minecraft:powered_rail', 'minecraft:detector_rail', 'minecraft:activator_rail']

VIZ = [[x, y, z] for y in (-1, 0, 1) for x in (-1, 0, 1) for z in (-1, 0, 1) if x or z]
AR = ['minecraft:air', 'minecraft:cave_air']
perto = {'type': 'match_block', 'blocks': ['minecraft:snow', 'minecraft:snow_block'], 'offsets': VIZ}
livre = lambda x=0, z=0: {'type': 'match_block', 'blocks': AR, 'offset': [x, 1, z]}


nao = lambda c: {'type': 'not', 'predicate': c}
# para onde a neve se estende e a que altura: rente à neve do lado, senão aparece um risco escuro na emenda; o centésimo evita que duas camadas pisquem
ESTENDE = {'leste': ((1, 0), 2), 'oeste': ((-1, 0), 1.99), 'sul': ((0, 1), 2), 'norte': ((0, -1), 1.99)}
# luz da textura quando quem desenha é o entulho ou o papel, e quando é o mato, que o shader clareia
RALA = {'_piso': .975, '_mato': .87}


def grava(p, d):
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f: f.write(json.dumps(d, ensure_ascii=False, separators=(',', ':')) + '\n')


def modelo(n, caixas, textura=NEVE, rala=False, para=(0, 0)):
    """caixas: [(de, até, faces, textura)]; um lado só entra se for visto; para = casa vizinha onde desenhar"""
    T = sorted({c[3] if len(c) > 3 else textura for c in caixas}); E = []
    for c in caixas:
        (x, y, z), (X, Y, Z), F = c[:3]; t = '#' + str(T.index(c[3] if len(c) > 3 else textura)); h = min(16, Y - y)
        uv = {'up': [x, z, X, Z], 'north': [16 - X, 16 - h, 16 - x, 16], 'south': [x, 16 - h, X, 16], 'west': [z, 16 - h, Z, 16], 'east': [16 - Z, 16 - h, 16 - z, 16]}
        uv = {k: [round(min(16, max(0, q)), 3) for q in v] for k, v in uv.items()}; a, b = para[0] * 16, para[1] * 16; E.append({'from': [x + a, y, z + b], 'to': [X + a, Y, Z + b], 'faces': {f: {'uv': uv[f], 'texture': t} for f in F}})
    d = {'loader': 'fusion:model', 'type': 'base', 'parent': 'minecraft:block/block', 'textures': {'particle': NEVE, **{str(i): t for i, t in enumerate(T)}}, 'elements': E}
    if rala: d['render_type'] = 'minecraft:cutout'
    grava(os.path.join(MOD, n + '.json'), d)


LADOS = ('north', 'south', 'west', 'east')
FOLGA = .05
QUAD = {(0, 0): 'no', (8, 0): 'ne', (0, 8): 'so', (8, 8): 'se'}


def degrau(alto, n):
    """neve de n camadas sobre uma escada: alto = quartos (x, z) da parte de cima; laje = nenhum. A casa da neve é a de cima, por isso y negativo.
    Quartos da mesma altura viram uma caixa só, e o lado que encosta em neve igual ou mais alta não entra"""
    h = {q: 0 if q in alto else -8 for q in QUAD}; falta = set(QUAD); r = []
    for w, d in ((16, 16), (16, 8), (8, 16), (8, 8)):
        for x, z in sorted(QUAD):
            dentro = {(a, b) for a, b in QUAD if x <= a < x + w and z <= b < z + d}
            if x + w > 16 or z + d > 16 or not dentro <= falta or len({h[q] for q in dentro}) > 1: continue
            falta -= dentro; y = h[x, z]; lado = {'north': [(a, z - 8) for a, b in dentro], 'south': [(a, z + d) for a, b in dentro], 'west': [(x - 8, b) for a, b in dentro], 'east': [(x + w, b) for a, b in dentro]}
            r.append(((x, y, z), (x + w, y + 2 * n, z + d), ('up', *(k for k in LADOS if any(h.get(q, -99) < y for q in lado[k])))))
    return r


# frente de cada direção e o seu lado esquerdo; o jogo chama de outer_left o canto da frente à esquerda
PASSO = FRENTE = {'north': (0, -1), 'east': (1, 0), 'south': (0, 1), 'west': (-1, 0)}


def quartos(facing, shape):
    fx, fz = FRENTE[facing]; ex, ez = fz, -fx          # esquerda de quem olha para a frente
    na = lambda d: {q for q in QUAD if (q[0] - 4) * d[0] + (q[1] - 4) * d[1] > 0}
    f, e = na((fx, fz)), na((ex, ez)); d = set(QUAD) - e
    return frozenset({'straight': f, 'outer_left': f & e, 'outer_right': f & d, 'inner_left': f | e, 'inner_right': f | d}[shape])


def monte(lo, hi):
    """neve amontoada entre os pedaços: um piso e dois montes, mais baixos que as pedras. Poucas caras: numa rua há centenas.
    Os lados saem FOLGA para fora: no mesmo plano dos lados do entulho, os dois desenhos piscavam. O topo do piso fica na medida para não cruzar com o do vizinho"""
    m, e = (lo + hi) / 2, FOLGA; return [((0, lo - 16, 0), (16, lo - 16, 16), ('up',)), ((-e, -16, -e), (16 + e, lo - 16, 16 + e), LADOS)] \
        + [((x - e, b - 16, z - e), (X + e, y - 16, Z + e), ('up', *LADOS)) for x, z, X, Z, b, y in ((4, 0, 12, 8, lo, hi), (0, 8, 8, 16, lo, m))]


# ---------------------------------------------------------------- texturas próprias
def ruido(r, n, passo):
    """ruído suave que emenda nas bordas"""
    g = r.random((n // passo, n // passo)); g = np.pad(g, (0, 1), 'wrap'); t = np.arange(n) / passo; i = t.astype(int); f = t - i; f = f * f * (3 - 2 * f)
    a = g[i][:, i] * (1 - f) + g[i][:, i + 1] * f; b = g[i + 1][:, i] * (1 - f) + g[i + 1][:, i + 1] * f; return a * (1 - f[:, None]) + b * f[:, None]


TOM = np.array((150, 141, 132), float)


def neve_rala(nome, sem, furo, luz=1):
    """8 x 8 blocos de uma vez, para o desenho não se repetir de casa em casa; furo = parte sem neve"""
    n = 256; r = np.random.default_rng(sem); m = ruido(r, n, 32) * .3 + ruido(r, n, 16) * .4 + ruido(r, n, 8) * .3; m = np.kron(m[::2, ::2], np.ones((2, 2))); falta = m < np.quantile(m, furo)
    c = TOM + (r.integers(-2, 3, (n, n)) * 6.5 + (ruido(r, n, 16) - .5) * 10)[..., None] * np.array((1, .97, .94))
    beira = ~falta & (np.roll(falta, 2, 0) | np.roll(falta, 2, 1) | np.roll(falta, -2, 0) | np.roll(falta, -2, 1)); c[beira] *= .9; c *= luz
    im = Image.fromarray(np.dstack([np.clip(c, 0, 255), np.where(falta, 0, 255)]).astype('uint8'), 'RGBA'); os.makedirs(TEX, exist_ok=True); im.save(os.path.join(TEX, nome + '.png'), optimize=True)
    grava(os.path.join(TEX, nome + '.png.mcmeta'), {'fusion': {'type': 'continuous', 'rows': 8, 'columns': 8}})


def arbusto():
    """galhos secos com neve em cima, 32 x 32"""
    r = np.random.default_rng(12); c = np.zeros((32, 32, 4)); G = (np.array((74, 64, 56.)), np.array((54, 47, 42.)), np.array((92, 82, 72.)))
    def ramo(x, y, dx, dy, n, g):
        for i in range(n):
            for k in range(g):
                X, Y = int(round(x)) + k, int(round(y))
                if 0 <= X < 32 and 0 <= Y < 32: c[Y, X] = (*G[r.integers(3)], 255)
            x += dx + r.uniform(-.25, .25); y += dy
            if n > 6 and i > 1 and r.random() < .38: s = r.choice((-1, 1)); ramo(x, y, s * r.uniform(.6, 1), -r.uniform(.35, .8), n - i - 1 if n - i < 9 else 8, 1)
    ramo(15, 31, 0, -1, 11, 3); ramo(15, 23, -.55, -.9, 15, 2); ramo(16, 22, .6, -.85, 16, 2); ramo(15, 26, -.95, -.45, 11, 1); ramo(17, 27, .95, -.4, 11, 1)
    cheio = c[..., 3] > 0; topo = cheio & ~np.roll(cheio, 1, 0); topo[0] = False; topo[27:] = False
    for y, x in np.argwhere(topo):
        if r.random() < .8: c[y, x] = (*(TOM + r.integers(-10, 12)), 255)
        if r.random() < .45 and y > 0: c[y - 1, x] = (*(TOM + r.integers(0, 16)), 255)
    Image.fromarray(np.clip(c, 0, 255).astype('uint8'), 'RGBA').save(os.path.join(TEX, 'snowy_dead_bush.png'), optimize=True)


def main():
    a = argparse.ArgumentParser(); a.add_argument('--vanilla', required=True); a = a.parse_args()
    nomes = [n.split('/')[-1][:-5] for n in zipfile.ZipFile(a.vanilla).namelist() if n.startswith('assets/minecraft/blockstates/')]
    lajes = ['minecraft:' + n for n in sorted(nomes) if n.endswith('_slab')] + LAJES_MOD; escadas = ['minecraft:' + n for n in sorted(nomes) if n.endswith('_stairs')] + ESCADAS_MOD
    for p in (MOD, TEX): shutil.rmtree(p, ignore_errors=True)
    grava(TAG, {'replace': False, 'values': [v if v.startswith(('minecraft:', 'apocalypse:')) else {'id': v, 'required': False} for v in [*lajes, *escadas, *MONTES]]})

    for n, luz in RALA.items(): neve_rala('rala' + n, 6, .03, luz)
    arbusto(); rala = lambda n: 'apocalypse:block/snow/rala' + n
    for f, (d, alto) in ESTENDE.items(): modelo('estende_' + f, [((0, 0, 0), (16, alto, 16), ('up',))], para=d)
    for n in ('piso', 'mato'): modelo(n, [((0, 0, 0), (16, 2, 16), ('up',), rala('_' + n))], rala=True)
    modelo('trilho', [((0, 0, 0), (16, .8, 16), ('up', *LADOS), rala('_piso'))], rala=True)
    grava(os.path.join(MOD, 'arbusto.json'), {'parent': 'minecraft:block/cross', 'render_type': 'minecraft:cutout', 'textures': {'cross': 'apocalypse:block/snow/snowy_dead_bush'}})

    formas = {}
    for f in FRENTE:
        for s in ('straight', 'outer_left', 'outer_right', 'inner_left', 'inner_right'): formas.setdefault(quartos(f, s), []).append((f, s))
    nome = lambda q: 'escada_' + '_'.join(sorted(QUAD[i] for i in q))
    baixo = lambda blocos, em=(0, 0), **p: {'type': 'match_state', 'ignore_missing': True, 'blocks': blocos, 'properties': p, 'offset': [em[0], -1, em[1]]}
    regra = [('laje', baixo(lajes, type='bottom'))] + [(nome(q), {'type': 'or', 'predicates': [baixo(escadas, half='bottom', facing=f, shape=s) for f, s in L]}) for q, L in formas.items()]
    for b, (n, lo, hi) in MONTES.items():
        modelo(n, monte(lo, hi)); regra.append((n, {'type': 'match_block', 'blocks': [b], 'offset': [0, -1, 0]}))
    # o jogo não desenha o lado da neve que encosta em outra neve; se a do lado desceu para uma laje ou para o entulho, ali se via através do chão
    desce = lambda x=0, z=0: {'type': 'or', 'predicates': [baixo(lajes, (x, z), type='bottom'), baixo(escadas, (x, z), half='bottom'), {'type': 'match_block', 'blocks': [*MONTES], 'offset': [x, -1, z]}]}
    def lado(f, n):
        x, z = PASSO[f]; modelo(f'lado_{f}_{n}', [((0, 0, 0), (16, 2 * n, 16), (f,))])
        return {'model': f'apocalypse:block/snow/lado_{f}_{n}', 'conditions': [{'type': 'and', 'predicates': [{'type': 'match_block', 'blocks': ['minecraft:snow'], 'offset': [x, 0, z]}, desce(x, z), nao(desce())]}]}
    for n in (1, 2, 3):
        modelo(f'laje_{n}', degrau((), n)); [modelo(f'{nome(q)}_{n}', degrau(q, n)) for q in formas]
        grava(os.path.join(REGRA, f'neve_baixa_{n}.json'), {'targets': [{'block': 'minecraft:snow', 'properties': {'layers': str(n)}}], 'default_model_overrides': [{'model': 'apocalypse:block/snow/' + (m if m.startswith('monte') else f'{m}_{n}'), 'conditions': [c]} for m, c in regra], 'append_models': [lado(f, n) for f in PASSO]})
    # neve alta: o desenho do jogo fica e a saia fecha o vão até a superfície, um pouco para dentro para não piscar com o lado da escada ou do entulho
    modelo('saia', [((FOLGA, -12, FOLGA), (16 - FOLGA, 0, 16 - FOLGA), LADOS)]); grava(os.path.join(REGRA, 'neve_alta.json'), {'targets': [{'block': 'minecraft:snow', 'properties': {'layers': [str(n) for n in range(4, 8)]}}], 'append_models': [{'model': 'apocalypse:block/snow/saia', 'conditions': [{'type': 'or', 'predicates': [c for _, c in regra]}]}]})

    camada = lambda m, *c: [{'model': 'apocalypse:block/snow/' + m, 'conditions': [{'type': 'and', 'predicates': [perto, *c]}]}]
    # a neve de oeste e a de leste sempre se estendem; a de norte e a de sul, só se as outras duas faltam. Assim nunca há mais de duas camadas
    def estende(f):
        (x, z), _ = ESTENDE[f]; c = [{'type': 'or', 'predicates': [{'type': 'and', 'predicates': [{'type': 'match_block', 'ignore_missing': True, 'blocks': PISO, 'offset': [x, 0, z]}, livre(x, z)]}, {'type': 'match_state', 'blocks': DUPLAS, 'properties': {'half': 'lower'}, 'offset': [x, 0, z]}]}]
        if z: c.append(nao({'type': 'match_block', 'blocks': ['minecraft:snow'], 'offsets': [[-1, 0, z], [1, 0, z]]}))
        return {'model': 'apocalypse:block/snow/estende_' + f, 'conditions': [{'type': 'and', 'predicates': c}]}
    grava(os.path.join(REGRA, 'neve_estende.json'), {'targets': ['minecraft:snow'], 'append_models': [estende(f) for f in ESTENDE]})
    longe = nao({'type': 'match_block', 'blocks': ['minecraft:snow'], 'offsets': [[-1, 0, 0], [1, 0, 0], [0, 0, -1], [0, 0, 1]]})
    for n, L in (('piso', [b for b in PISO if b not in MATO]), ('mato', MATO)): grava(os.path.join(REGRA, f'neve_no_{n}.json'), {'ignore_missing_targets': True, 'targets': L, 'append_models': camada(n, livre(), longe)})
    grava(os.path.join(REGRA, 'neve_no_mato_alto.json'), {'targets': [{'block': b, 'properties': {'half': 'lower'}} for b in DUPLAS], 'append_models': camada('mato', longe)})
    grava(os.path.join(REGRA, 'neve_no_trilho.json'), {'targets': TRILHOS, 'append_models': camada('trilho', livre())})
    grava(os.path.join(REGRA, 'arbusto_nevado.json'), {'targets': ['minecraft:dead_bush'], 'default_model_overrides': camada('arbusto')})
    print(len(lajes), 'lajes,', len(escadas), 'escadas,', len(os.listdir(MOD)), 'modelos,', len(os.listdir(REGRA)), 'regras')


if __name__ == '__main__': main()
