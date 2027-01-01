"""Gera o projeto do Multiblocked2 (MBD2) da máquina Round Assembler: pack/ldlib/assets/mbd2/machine/ammo_matrix.sm

Uso:  python -I scripts/gen_ammo_matrix_sm.py

O MBD2 carrega máquinas de arquivos de projeto NBT (sem compressão) em <jogo>/ldlib/assets/mbd2/machine/*.sm,
normalmente salvos pelo editor dentro do jogo. Este script escreve o mesmo formato direto, para a máquina
ficar versionada e reproduzível: definição (bloco, estados/modelos, traits de itens e energia, tipo de receita)
e a GUI (widgets do LDLib com a textura kubejs:textures/gui/ammo_matrix.png, desenhada por
scripts/gen_ammo_matrix_art.py com o mesmo layout). Os textos do visor (estado, progresso, tempo, energia e consumo) e a luz
de estado mudam com a máquina: kubejs/startup_scripts/ammo_matrix.js os acrescenta quando a tela abre.

Traits (nomes usados em kubejs/server_scripts/ammo_matrix_maquina.js):
  input           9 slots (grid 3x3), entrada de receita; funis/pipes/Pattern Provider inserem por qualquer lado;
                  recusa Round Assembler Recipes
  pattern         1 slot (até 16), só Round Assembler Recipes (tag kubejs:ammo_matrix_recipes); a receita é consumida a
                  cada lote, então também entra por funil/pipe/Pattern Provider
  output          1 slot de saída; ejeta sozinho para o inventário de baixo (auto-output) e aceita extração por
                  qualquer lado
  upgrade_speed   1 slot, até 8 Speed Upgrades do Mekanism (fora da receita; lido no evento de modificação)
  upgrade_energy  1 slot, até 8 Energy Upgrades do Mekanism (os dois embaixo da saída na GUI)
  energy          buffer de FE (entrada por qualquer lado)
"""
import os
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_ammo_matrix_art import GUI  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'pack', 'ldlib', 'assets', 'mbd2', 'machine', 'ammo_matrix.sm')

MACHINE_ID = 'kubejs:ammo_matrix'
RECIPE_TYPE = 'kubejs:ammo_matrix'
GUI_TEX = 'kubejs:textures/gui/ammo_matrix.png'
ENERGY_CAPACITY = 400000      # FE: cabe o lote mais caro (8 Speed, 0 Energy: 10.000 FE/t x 33 t = 330.000 FE)
ENERGY_MAX_IN = 20000         # FE/t
PAYLOAD_STRING, PAYLOAD_ITEMSTACK = 15, 17   # ids dos payloads do LDLib (TypedPayloadRegistries)


# ---------------------------------------------------------------- NBT (big-endian, sem compressão)
class Byte(int):
    pass


class Short(int):
    pass


class Int(int):
    pass


class Long(int):
    pass


class Float(float):
    pass


class Double(float):
    pass


def tag_id(v):
    if isinstance(v, Byte) or isinstance(v, bool):
        return 1
    if isinstance(v, Short):
        return 2
    if isinstance(v, Long):
        return 4
    if isinstance(v, Float):
        return 5
    if isinstance(v, Double):
        return 6
    if isinstance(v, int):
        return 3
    if isinstance(v, float):
        return 6
    if isinstance(v, str):
        return 8
    if isinstance(v, list):
        return 9
    if isinstance(v, dict):
        return 10
    raise TypeError(type(v))


def enc_str(s):
    b = s.encode('utf-8')
    return struct.pack('>H', len(b)) + b


def enc_payload(v):
    t = tag_id(v)
    if t == 1:
        return struct.pack('>b', int(v))
    if t == 2:
        return struct.pack('>h', v)
    if t == 3:
        return struct.pack('>i', v)
    if t == 4:
        return struct.pack('>q', v)
    if t == 5:
        return struct.pack('>f', v)
    if t == 6:
        return struct.pack('>d', v)
    if t == 8:
        return enc_str(v)
    if t == 9:
        et = tag_id(v[0]) if v else 0
        return struct.pack('>bi', et, len(v)) + b''.join(enc_payload(x) for x in v)
    if t == 10:
        out = b''
        for k, x in v.items():
            out += struct.pack('>b', tag_id(x)) + enc_str(k) + enc_payload(x)
        return out + b'\x00'
    raise TypeError(t)


def write_nbt(path, root):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'wb').write(b'\x0a' + enc_str('') + enc_payload(root))


def color(argb):
    return Int(argb - (1 << 32) if argb >= 1 << 31 else argb)


def component(text=None, key=None, col=None):
    d = {'text': text} if key is None else {'translate': key}
    if col:
        d['color'] = col
    import json
    return json.dumps(d, ensure_ascii=False)


def payload_list(t, values):
    return [{'t': Byte(t), 'p': v} for v in values]


# ---------------------------------------------------------------- definição
def model(path):
    return {'enable': Byte(1), 'value': {'_type': 'json_model', 'modelLocation': path}}


def sides(io, internal='BOTH'):
    return {'internal': internal, 'frontIO': io, 'backIO': io, 'leftIO': io, 'rightIO': io, 'topIO': io,
            'bottomIO': io}


def auto_io(enable, bottom='NONE', interval=20):
    """Auto-IO do MBD2: só a face de baixo ejeta (as outras ficam NONE), para a munição não voltar ao funil de cima."""
    d = {'enable': Byte(1 if enable else 0), 'interval': Int(interval)}
    for k in ('frontIO', 'backIO', 'leftIO', 'rightIO', 'topIO'):
        d[k] = 'NONE'
    d['bottomIO'] = bottom
    return d


def item_filter(items=(), tags=(), whitelist=True):
    if not items and not tags:
        return {'enable': Byte(0)}
    return {'enable': Byte(1), 'isWhitelist': Byte(1 if whitelist else 0), 'matchNBT': Byte(0),
            'filterItems': payload_list(PAYLOAD_ITEMSTACK, [{'id': i, 'Count': Byte(1)} for i in items]),
            'filterTags': payload_list(PAYLOAD_STRING, list(tags))}


def item_trait(name, slots, limit, recipe_io, gui_io, cap, flt=None, auto=None, priority=0):
    return {
        '_type': 'item_slot', 'name': name, 'priority': Int(priority),
        'recipeHandlerIO': recipe_io, 'isDistinct': Byte(0),
        'capabilityIO': cap, 'guiIO': gui_io,
        'slotSize': Int(slots), 'slotLimit': Int(limit),
        'itemFilterSettings': flt or item_filter(),
        'autoIO': auto or auto_io(False),
        'autoInput': {'enable': Byte(0)}, 'autoOutput': {'enable': Byte(0)},
        'itemRendererSettings': {'enable': Byte(0)},
    }


def sound(sid, volume, pitch, loop, delay=0):
    return {'enable': Byte(1), 'sound': sid, 'soundSource': 'BLOCKS', 'loop': Byte(1 if loop else 0),
            'loopWithShuffle': Byte(0), 'delay': Int(delay), 'volume': Float(volume), 'pitch': Float(pitch)}


def definition():
    # working: prensa animada (textura .mcmeta no modelo ammo_matrix_on), anéis acesos e um "tchac" de pistão
    # baixinho em loop (~1,4 s, o ritmo da animação). waiting (receita parada por falta de energia/saída cheia)
    # herdaria tudo do working: volta ao modelo parado, sem luz e com som vazio.
    working = {
        'name': 'working',
        'renderer': model('kubejs:block/ammo_matrix_on'),
        'lightLevel': {'enable': Byte(1), 'value': Int(7)},
        'machineSound': sound('minecraft:block.piston.extend', 0.2, 1.3, True, 18),
        'children': [{
            'name': 'waiting',
            'renderer': model('kubejs:block/ammo_matrix'),
            'lightLevel': {'enable': Byte(1), 'value': Int(0)},
            'machineSound': sound('minecraft:intentionally_empty', 0.0, 1.0, False),
            'children': [],
        }],
    }
    root_state = {
        'name': 'base',
        'renderer': model('kubejs:block/ammo_matrix'),
        'lightLevel': {'enable': Byte(1), 'value': Int(0)},
        'children': [working, {'name': 'suspend', 'children': []}],
    }
    traits = [
        # grid: tudo menos Round Assembler Recipe (que vai só no slot de receita, também por funil/AE2)
        item_trait('input', 9, 64, 'IN', 'BOTH', sides('IN'),
                   item_filter(tags=['kubejs:ammo_matrix_recipes'], whitelist=False), priority=0),
        # receita: é consumida a cada lote, então aceita uma pilha (16) e entra por automação
        item_trait('pattern', 1, 16, 'IN', 'BOTH', sides('IN'),
                   item_filter(tags=['kubejs:ammo_matrix_recipes']), priority=1),
        item_trait('output', 1, 64, 'OUT', 'OUT', sides('OUT'), auto=auto_io(True, 'OUT', 20), priority=2),
        item_trait('upgrade_speed', 1, 8, 'NONE', 'BOTH', sides('NONE', 'NONE'),
                   item_filter(items=['mekanism:upgrade_speed']), priority=3),
        item_trait('upgrade_energy', 1, 8, 'NONE', 'BOTH', sides('NONE', 'NONE'),
                   item_filter(items=['mekanism:upgrade_energy']), priority=4),
        {
            '_type': 'forge_energy_storage', 'name': 'energy', 'priority': Int(5),
            'recipeHandlerIO': 'IN', 'isDistinct': Byte(0),
            'capabilityIO': sides('IN'), 'guiIO': 'NONE',
            'capacity': Int(ENERGY_CAPACITY), 'maxReceive': Int(ENERGY_MAX_IN), 'maxExtract': Int(0),
            'autoIO': auto_io(False), 'fancyRendererSettings': {'enable': Byte(0)},
        },
    ]
    return {
        'id': MACHINE_ID,
        'blockProperties': {
            'rotationState': 'NON_Y_AXIS', 'useAO': Byte(1), 'hasCollision': Byte(1), 'canOcclude': Byte(0),
            'destroyTime': Float(3.5), 'explosionResistance': Float(6.0),
        },
        'itemProperties': {},
        'stateMachine': {'root': root_state},
        'machineSettings': {
            'machineLevel': Int(0), 'hasUI': Byte(1), 'dropMachineItem': Byte(1),
            'traitDefinitions': traits,
        },
        'recipeLogicSettings': {
            'enable': Byte(1), 'recipeType': RECIPE_TYPE, 'recipeModifiers': [],
            'recipeDampingValue': Int(2), 'consumeInputsAfterWorking': Byte(0),
            'alwaysSearchRecipe': Byte(0), 'alwaysModifyRecipe': Byte(1),
        },
    }


# ---------------------------------------------------------------- GUI (widgets do LDLib)
def tex(x, y, w, h):
    return {'type': 'resource_texture', 'data': {
        'imageLocation': GUI_TEX, 'offsetX': Float(x / 256), 'offsetY': Float(y / 256),
        'imageWidth': Float(w / 256), 'imageHeight': Float(h / 256)}}


def widget(wtype, x, y, w, h, wid='', **extra):
    data = {'id': wid, 'selfPosition': {'x': Int(x), 'y': Int(y)}, 'size': {'width': Int(w), 'height': Int(h)}}
    data.update(extra)
    return {'type': wtype, 'data': data}


def slot(x, y, wid, tips=None, bg=None):
    extra = {'canTakeItems': Byte(1), 'canPutItems': Byte(1), 'drawHoverOverlay': Byte(1), 'drawHoverTips': Byte(1)}
    if tips:
        extra['tooltipTexts'] = payload_list(PAYLOAD_STRING, tips)
    if bg:
        # símbolo do slot vazio; ammo_matrix.js (MachineUIEvent) faz ele sumir quando há item no slot
        extra['backgroundTexture'] = bg
    return widget('item_slot', x, y, 18, 18, wid, **extra)


def label(x, y, key, col=0xFFF2C21B):   # âmbar, como os títulos da Monitoring Tower
    return widget('label', x, y, 10, 10, '', lastTextValue=key, color=color(col), dropShadow=Byte(0))


def ui():
    g = GUI
    W, H = g['size']
    ch = []
    ch.append(label(*g['title'], 'block.kubejs.ammo_matrix'))
    # energia (vertical, de baixo para cima)
    ex, ey, ew, eh = g['energy_bar']
    fx, fy, fw, fh = g['tex_energy_full']
    ch.append(widget('progress', ex, ey, ew, eh, 'ui:energy', progressTexture={
        'type': 'progress_texture', 'data': {
            'fillDirection': 'DOWN_TO_UP', 'emptyBarArea': {'type': 'empty', 'data': {}},
            'filledBarArea': tex(fx, fy, fw, fh), 'smoothProgress': Byte(1), 'progressSteps': Int(eh)}}))
    # upgrades embaixo da saída: dica no próprio slot e símbolo no fundo (só com o slot vazio). Antes do grid na lista: o
    # shift-clique enche os slots nesta ordem, e o grid também os aceitaria
    px_, py_, pw_, ph_ = g['tex_ph_speed']
    ch.append(slot(*g['speed_slot'], 'ui:upgrade_speed_0', [
        component(key='gui.kubejs.ammo_matrix.speed', col='yellow'),
        component(key='gui.kubejs.ammo_matrix.speed.tip', col='gray')], bg=tex(px_ - 1, py_ - 1, 18, 18)))
    px_, py_, pw_, ph_ = g['tex_ph_energy']
    ch.append(slot(*g['energy_slot'], 'ui:upgrade_energy_0', [
        component(key='gui.kubejs.ammo_matrix.energy', col='yellow'),
        component(key='gui.kubejs.ammo_matrix.energy.tip', col='gray')], bg=tex(px_ - 1, py_ - 1, 18, 18)))
    # receita, grid, saída
    ch.append(slot(*g['pattern_slot'], 'ui:pattern_0', [component(key='gui.kubejs.ammo_matrix.pattern', col='gold')]))
    gx, gy = g['grid']
    for i in range(9):
        ch.append(slot(gx + 18 * (i % 3), gy + 18 * (i // 3), 'ui:input_%d' % i))
    ox, oy = g['output_slot']
    ch.append(slot(ox, oy, 'ui:output_0'))
    # progresso grande da receita, embaixo do visor
    ax, ay, aw, ah = g['progress']
    tx, ty, tw, th = g['tex_progress_full']
    ch.append(widget('progress', ax, ay, aw, ah, 'ui:progress_bar', progressTexture={
        'type': 'progress_texture', 'data': {
            'fillDirection': 'LEFT_TO_RIGHT', 'emptyBarArea': {'type': 'empty', 'data': {}},
            'filledBarArea': tex(tx, ty, tw, th), 'smoothProgress': Byte(1), 'progressSteps': Int(aw)}}))
    # inventário do jogador (o widget recria os 36 slots a partir dos filhos salvos)
    ix, iy = g['inv']
    hx, hy = g['hotbar']
    inv = []   # posições relativas ao widget, que fica em (ix-1, iy-1), onde começam as molduras desenhadas
    for col in range(9):
        inv.append(slot(18 * col, hy - iy, 'player_inv_%d' % col))
    for row in range(3):
        for col in range(9):
            inv.append(slot(18 * col, 18 * row, 'player_inv_%d' % (col + (row + 1) * 9)))
    ch.append(widget('player_inventory', ix - 1, iy - 1, 162, hy - iy + 18, '', allowCustomBackground=Byte(1),
                     children=inv))
    root = {
        'id': '', 'selfPosition': {'x': Int(0), 'y': Int(0)}, 'size': {'width': Int(W), 'height': Int(H)},
        'backgroundTexture': tex(0, 0, W, H),
        'children': ch,
    }
    return root


def main():
    project = {
        'resources': {'ldlib.gui.editor.group.textures': {}, 'ldlib.gui.editor.group.renderer': {}},
        'definition': definition(),
        'ui': ui(),
    }
    write_nbt(OUT, project)
    print('projeto MBD2 ->', OUT)


if __name__ == '__main__':
    main()
