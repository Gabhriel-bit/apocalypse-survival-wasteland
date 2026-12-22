"""Gera o template do Laboratório Zero (arena do Paciente Zero) em NBT de estrutura, sem dependências.

Uso:  python -I scripts/gen_laboratorio_zero.py

Saída: pack/kubejs/data/apocalypse/structures/laboratorio_zero.nbt (33 x 16 x 33, DataVersion 3465 = MC 1.20.1).
Colocado pelo server_scripts/lazaro.js com /place template apocalypse:laboratorio_zero (canto em x-16, y-2, z-16
do centro; o piso fica na camada 1, na altura do terreno). Tudo o que não é bloco é ar: o template abre a área.

Desenho (determinístico, semente fixa): fundação de ardósia, piso de concreto e andesito com rachaduras e manchas,
anel de perigo amarelo/preto em volta do tanque de contenção quebrado no centro (onde o chefe nasce), muros
externos em ruína com janelas gradeadas e 4 entradas, 4 pilares, restos de laje, bancadas com equipamento de
laboratório e lâmpadas no piso.
"""
import gzip
import math
import os
import random
import struct

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'pack', 'kubejs', 'data', 'apocalypse', 'structures', 'laboratorio_zero.nbt')
W, H, L = 33, 16, 33
C = 16  # centro


# ------------------------------------------------------------------ NBT
def _str(s):
    b = s.encode('utf-8')
    return struct.pack('>H', len(b)) + b


def tag_payload(t, v):
    if t == 3:
        return struct.pack('>i', v)
    if t == 8:
        return _str(v)
    if t == 9:
        et, items = v
        return struct.pack('>bi', et, len(items)) + b''.join(tag_payload(et, x) for x in items)
    if t == 10:
        out = b''
        for k, (tt, vv) in v.items():
            out += struct.pack('>b', tt) + _str(k) + tag_payload(tt, vv)
        return out + b'\x00'
    raise ValueError(t)


def compound(d):
    return (10, d)


# ------------------------------------------------------------------ desenho
rnd = random.Random(1405)
blocos = {}  # (x, y, z) -> (nome, props)


def put(x, y, z, nome, **props):
    if 0 <= x < W and 0 <= y < H and 0 <= z < L:
        blocos[(x, y, z)] = (nome, props)


def dist(x, z):
    return math.hypot(x - C, z - C)


def piso(x, z):
    d = dist(x, z)
    if d <= 4.5:
        return 'minecraft:white_concrete'
    if d <= 6.5:  # anel de perigo
        a = math.atan2(z - C, x - C)
        return 'minecraft:yellow_concrete' if int((a + math.pi) / (math.pi / 8)) % 2 == 0 else 'minecraft:black_concrete'
    r = rnd.random()
    if r < 0.08:
        return 'minecraft:cracked_stone_bricks'
    if r < 0.12:
        return 'minecraft:red_terracotta'          # manchas
    if r < 0.18:
        return 'minecraft:gravel'
    return 'minecraft:gray_concrete' if (x // 4 + z // 4) % 2 == 0 else 'minecraft:polished_andesite'


for x in range(W):
    for z in range(L):
        put(x, 0, z, 'minecraft:cobbled_deepslate')
        put(x, 1, z, piso(x, z))

# lâmpadas no piso
for (x, z) in [(10, 10), (22, 10), (10, 22), (22, 22), (16, 4), (16, 28), (4, 16), (28, 16)]:
    put(x, 1, z, 'minecraft:sea_lantern')

# muros externos em ruína
portas = set()
for m in (C - 2, C - 1, C, C + 1, C + 2):
    portas |= {(m, 0), (m, L - 1), (0, m), (W - 1, m)}
for x in range(W):
    for z in range(L):
        if not (x in (0, W - 1) or z in (0, L - 1)):
            continue
        if (x, z) in portas:
            continue
        ruido = math.sin(x * 0.7) * 2 + math.cos(z * 0.55) * 2 + rnd.random() * 3
        alt = int(max(0, min(9, 5 + ruido)))
        if rnd.random() < 0.12:
            alt = rnd.randint(0, 1)           # pedaço desabado
        for y in range(2, 2 + alt):
            janela = y in (4, 5) and (x + z) % 4 == 1
            if janela:
                put(x, y, z, 'minecraft:iron_bars')
            else:
                put(x, y, z, 'minecraft:cracked_stone_bricks' if rnd.random() < 0.3 else 'minecraft:gray_concrete')
        if alt > 0 and rnd.random() < 0.3:
            put(x, 2 + alt, z, 'minecraft:cobblestone_wall')

# pilares 2x2 e restos de laje
for (px, pz) in [(8, 8), (8, 23), (23, 8), (23, 23)]:
    topo = rnd.randint(7, 12)
    for y in range(2, topo):
        for dx in (0, 1):
            for dz in (0, 1):
                put(px + dx, y, pz + dz, 'minecraft:polished_deepslate')
    for y in range(topo, topo + 2):
        if rnd.random() < 0.5:
            put(px, y, pz, 'minecraft:cracked_deepslate_bricks')
for x in range(1, W - 1):
    for z in range(1, L - 1):
        d = dist(x, z)
        if 10 < d < 15 and rnd.random() < 0.22:
            put(x, 11, z, 'minecraft:smooth_stone_slab', type='bottom')

# tanque de contenção quebrado no centro
for x in range(W):
    for z in range(L):
        if abs(dist(x, z) - 3.5) < 0.5:
            alt = rnd.choice([0, 0, 1, 1, 2])
            for y in range(2, 2 + alt):
                put(x, y, z, 'minecraft:tinted_glass' if rnd.random() < 0.5 else 'minecraft:glass')
for (x, z) in [(C - 4, C), (C + 4, C), (C, C - 4), (C, C + 4)]:
    put(x, 2, z, 'minecraft:iron_block')
    put(x, 3, z, 'minecraft:chain', axis='y')

# bancadas de laboratório perto dos muros
for (x0, z0, dx, dz) in [(4, 3, 1, 0), (22, 3, 1, 0), (4, 29, 1, 0), (22, 29, 1, 0)]:
    for i in range(7):
        x, z = x0 + dx * i, z0 + dz * i
        if rnd.random() < 0.8:
            put(x, 2, z, 'minecraft:iron_block' if i % 3 == 0 else 'minecraft:smooth_stone_slab', **({} if i % 3 == 0 else {'type': 'top'}))
            extra = rnd.choice(['minecraft:brewing_stand', 'minecraft:cauldron', None, None, 'minecraft:flower_pot'])
            if extra and i % 3 != 0:
                put(x, 3, z, extra)
for (x, z) in [(3, 10), (29, 10), (3, 22), (29, 22)]:
    put(x, 2, z, 'minecraft:cobweb')
    put(x, 3, z, 'minecraft:cobweb')

# ------------------------------------------------------------------ escrita
paleta = []
indice = {}
lista = []
for y in range(H):
    for z in range(L):
        for x in range(W):
            nome, props = blocos.get((x, y, z), ('minecraft:air', {}))
            chave = (nome, tuple(sorted(props.items())))
            if chave not in indice:
                indice[chave] = len(paleta)
                p = {'Name': (8, nome)}
                if props:
                    p['Properties'] = compound({k: (8, v) for k, v in props.items()})
                paleta.append(p)
            lista.append({'pos': (9, (3, [x, y, z])), 'state': (3, indice[chave])})

raiz = {
    'DataVersion': (3, 3465),
    'size': (9, (3, [W, H, L])),
    'palette': (9, (10, paleta)),
    'blocks': (9, (10, lista)),
    'entities': (9, (10, [])),
}
dados = struct.pack('>b', 10) + _str('') + tag_payload(10, raiz)
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with gzip.open(OUT, 'wb') as f:
    f.write(dados)
solidos = sum(1 for v in blocos.values() if v[0] != 'minecraft:air')
print('ok: %s (%d x %d x %d, %d blocos sólidos, paleta %d)' % (OUT, W, H, L, solidos, len(paleta)))
