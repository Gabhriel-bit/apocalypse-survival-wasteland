"""Gera o projeto do Multiblocked2 (MBD2) da Torre de Monitoramento: pack/ldlib/assets/mbd2/machine/torre_monitoramento.sm

Uso:  python -I scripts/gen_torre_sm.py

Mesmo formato da Ammo Matrix (scripts/gen_ammo_matrix_sm.py, de onde vêm os ajudantes de NBT e de widgets).

Bloco sem rotação (as faces são a bússola do mundo: N, L, S, O) e sem receitas: toda a lógica (varredura, mira,
disparo, energia, upgrades) fica em kubejs/server_scripts/torre_monitoramento.js; a GUI dinâmica (estado das
faces, botões) em kubejs/startup_scripts/torre_monitoramento.js; o desenho (base, cúpula, garfos, armas e LEDs)
no renderizador customizado "kubejs:torre_monitoramento" de kubejs/client_scripts/torre_monitoramento.js.

Traits:
  arma                4 slots (1 arma do TaCZ cada; 0 = N, 1 = L, 2 = S, 3 = O); sem automação
  municao             4 slots visíveis de balas soltas e Ammo Box do TaCZ; funil/pipe/AE2 por cima e por baixo
  municao_extra       8 slots escondidos (2 por slot visível: 3 pilhas por slot, ex.: 192 balas); sem automação,
                      o servidor passa as balas do slot visível para cá (tmsArrumaMunicao)
  upgrade_ia          1 slot: IA (Monitoramento)
  upgrade_alcance     1 slot: Alcance Mk I/II/III
  upgrade_eficiencia  1 slot: Eficiência Mk I/II/III
  upgrade_reparo      1 slot: Auto Repair
  energy              100.000 FE, entrada de até 5.000 FE/t por cima e por baixo (as laterais são dos suportes)
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_ammo_matrix_sm import (Byte, Double, Float, Int, PAYLOAD_STRING, color, component, item_filter,  # noqa: E402
                                payload_list, widget, write_nbt, auto_io)
from gen_torre_art import GUI, ICONES_TEX  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'pack', 'ldlib', 'assets', 'mbd2', 'machine', 'torre_monitoramento.sm')

MACHINE_ID = 'kubejs:torre_monitoramento'
GUI_TEX = 'kubejs:textures/gui/torre_monitoramento.png'
ICONES = 'kubejs:textures/gui/torre_icones.png'   # barra de energia e símbolos dos slots vazios (2x)
ENERGY_CAPACITY = 100000
ENERGY_MAX_IN = 5000
DESENHO = 3.5          # blocos do centro da torre até onde o desenho pode chegar: a arma mais longa, afastada da torre
UPGRADES = {
    'upgrade_ia': ['kubejs:upgrade_torre_ia'],
    'upgrade_alcance': ['kubejs:upgrade_torre_alcance_%d' % i for i in (1, 2, 3)],
    'upgrade_eficiencia': ['kubejs:upgrade_torre_eficiencia_%d' % i for i in (1, 2, 3)],
    'upgrade_reparo': ['kubejs:upgrade_torre_reparo'],
}
TEX_SIZE = {GUI_TEX: GUI['size'], ICONES: (256, 256)}


def tex(x, y, w, h, img=GUI_TEX):
    iw, ih = TEX_SIZE[img]   # o LDLib usa frações do tamanho da imagem
    return {'type': 'resource_texture', 'data': {
        'imageLocation': img, 'offsetX': Float(x / iw), 'offsetY': Float(y / ih),
        'imageWidth': Float(w / iw), 'imageHeight': Float(h / ih)}}


def io_cima_baixo(io):
    """Só a face de cima e a de baixo: as laterais são dos suportes das armas."""
    return {'internal': 'BOTH', 'frontIO': 'NONE', 'backIO': 'NONE', 'leftIO': 'NONE', 'rightIO': 'NONE',
            'topIO': io, 'bottomIO': io}


def io_nenhum():
    return {'internal': 'BOTH', 'frontIO': 'NONE', 'backIO': 'NONE', 'leftIO': 'NONE', 'rightIO': 'NONE',
            'topIO': 'NONE', 'bottomIO': 'NONE'}


def item_trait(name, slots, limit, cap, flt, priority):
    return {
        '_type': 'item_slot', 'name': name, 'priority': Int(priority),
        'recipeHandlerIO': 'NONE', 'isDistinct': Byte(0),
        'capabilityIO': cap, 'guiIO': 'BOTH',
        'slotSize': Int(slots), 'slotLimit': Int(limit),
        'itemFilterSettings': flt,
        'autoIO': auto_io(False),
        'autoInput': {'enable': Byte(0)}, 'autoOutput': {'enable': Byte(0)},
        'itemRendererSettings': {'enable': Byte(0)},
    }


def definition():
    # O renderizador customizado desenha tudo (inclusive a base parada, com as peças escondidas do KubeJS);
    renderer = {'enable': Byte(1), 'value': {
        '_type': 'custom', 'rendererName': MACHINE_ID, 'data': {}, 'renderOffScreen': Byte(1),
        'maxRenderDistance': Int(64)}}
    # renderingBox: a caixa que o jogo compara com a tela. As armas passam do bloco, e com a caixa padrão (1 bloco em volta)
    # tudo sumia quando só o cano estava na tela; renderOffScreen não muda isso. Os outros estados herdam a deste.
    caixa = {'enable': Byte(1), 'value': dict(
        [('min' + e, Double(0.5 - DESENHO)) for e in 'XYZ'] + [('max' + e, Double(0.5 + DESENHO)) for e in 'XYZ'])}
    root_state = {
        'name': 'base',
        'renderer': renderer,
        'renderingBox': caixa,
        'lightLevel': {'enable': Byte(1), 'value': Int(0)},
        'children': [{'name': 'working', 'children': [{'name': 'waiting', 'children': []}]},
                     {'name': 'suspend', 'children': []}],
    }
    traits = [
        item_trait('arma', 4, 1, io_nenhum(), item_filter(items=['tacz:modern_kinetic_gun']), 0),
        item_trait('municao', 4, 64, io_cima_baixo('IN'), item_filter(items=['tacz:ammo', 'tacz:ammo_box']), 1),
        item_trait('municao_extra', 8, 64, io_nenhum(), item_filter(items=['tacz:ammo', 'tacz:ammo_box']), 8),
    ]
    for i, (nome, itens) in enumerate(UPGRADES.items()):
        traits.append(item_trait(nome, 1, 1, io_nenhum(), item_filter(items=itens), 2 + i))   # 2 a 5
    traits.append({
        '_type': 'forge_energy_storage', 'name': 'energy', 'priority': Int(9),
        'recipeHandlerIO': 'NONE', 'isDistinct': Byte(0),
        'capabilityIO': io_cima_baixo('IN'), 'guiIO': 'NONE',
        'capacity': Int(ENERGY_CAPACITY), 'maxReceive': Int(ENERGY_MAX_IN), 'maxExtract': Int(0),
        'autoIO': auto_io(False), 'fancyRendererSettings': {'enable': Byte(0)},
    })
    return {
        'id': MACHINE_ID,
        'blockProperties': {
            'rotationState': 'NONE', 'useAO': Byte(1), 'hasCollision': Byte(1), 'canOcclude': Byte(0),
            'transparent': Byte(1), 'destroyTime': Float(5.0), 'explosionResistance': Float(12.0),
        },
        'itemProperties': {
            'renderer': {'enable': Byte(1), 'value': {'_type': 'json_model',
                                                      'modelLocation': 'kubejs:block/torre_completa'}},
            'isGui3d': Byte(1), 'useBlockLight': Byte(1),
        },
        'stateMachine': {'root': root_state},
        'machineSettings': {
            'machineLevel': Int(0), 'hasUI': Byte(1), 'dropMachineItem': Byte(1),
            'traitDefinitions': traits,
        },
        'recipeLogicSettings': {
            'enable': Byte(0), 'recipeType': 'mbd2:dummy', 'recipeModifiers': [],
            'recipeDampingValue': Int(2), 'consumeInputsAfterWorking': Byte(0),
            'alwaysSearchRecipe': Byte(0), 'alwaysModifyRecipe': Byte(0),
        },
    }


# ---------------------------------------------------------------- GUI
def slot(x, y, wid, tips=None, ph=None):
    extra = {'canTakeItems': Byte(1), 'canPutItems': Byte(1), 'drawHoverOverlay': Byte(1), 'drawHoverTips': Byte(1)}
    if tips:
        extra['tooltipTexts'] = payload_list(PAYLOAD_STRING, tips)
    if ph:
        px, py, pw, phh = ICONES_TEX['ph_' + ph]
        extra['backgroundTexture'] = tex(px, py, pw, phh, ICONES)   # some quando há item (startup_scripts)
    return widget('item_slot', x, y, 18, 18, wid, **extra)


def label(x, y, key, col=0xFFF2C21B):
    return widget('label', x, y, 10, 10, '', lastTextValue=key, color=color(col), dropShadow=Byte(0))


UPGRADE_SLOTS = (('upgrade_ia', 'ia'), ('upgrade_alcance', 'alcance'), ('upgrade_eficiencia', 'eficiencia'),
                 ('upgrade_reparo', 'reparo'))


def ui():
    g = GUI
    W, H = g['size']
    ch = [label(*g['title'], 'block.kubejs.torre_monitoramento')]
    ex, ey, ew, eh = g['energy_bar']
    fx, fy, fw, fh = ICONES_TEX['energia']
    ch.append(widget('progress', ex, ey, ew, eh, 'ui:energy', progressTexture={
        'type': 'progress_texture', 'data': {
            'fillDirection': 'DOWN_TO_UP', 'emptyBarArea': {'type': 'empty', 'data': {}},
            'filledBarArea': tex(fx, fy, fw, fh, ICONES), 'smoothProgress': Byte(1), 'progressSteps': Int(86)}}))
    for f in range(4):
        y = g['rows_y'] + g['row_h'] * f
        ch.append(slot(g['row_slot_x'], y + 1, 'ui:arma_%d' % f,
                       [component(key='gui.kubejs.torre.arma', col='gold'),
                        component(key='gui.kubejs.torre.arma.tip', col='gray')], ph='arma'))
    ch.append(label(*g['ammo_title'], 'gui.kubejs.torre.municao', 0xFFB0B0B0))
    ax, ay = g['ammo']
    for i in range(4):
        ch.append(slot(ax, ay + 18 * i, 'ui:municao_%d' % i, ph='municao',
                       tips=[component(key='gui.kubejs.torre.municao.slot', col='gold'),
                             component(key='gui.kubejs.torre.municao.tip', col='gray')]))
    ch.append(label(*g['upg_title'], 'gui.kubejs.torre.upgrades', 0xFFB0B0B0))
    ux, uy = g['upg']
    for i, (nome, ph) in enumerate(UPGRADE_SLOTS):
        ch.append(slot(ux, uy + 18 * i, 'ui:%s_0' % nome,
                       [component(key='gui.kubejs.torre.%s' % ph, col='yellow'),
                        component(key='gui.kubejs.torre.%s.tip' % ph, col='gray')], ph=ph))
    ix, iy = g['inv']
    hx, hy = g['hotbar']
    inv = []
    for col in range(9):
        inv.append(slot(18 * col, hy - iy, 'player_inv_%d' % col))
    for row in range(3):
        for col in range(9):
            inv.append(slot(18 * col, 18 * row, 'player_inv_%d' % (col + (row + 1) * 9)))
    ch.append(widget('player_inventory', ix - 1, iy - 1, 162, hy - iy + 18, '', allowCustomBackground=Byte(1),
                     children=inv))
    return {
        'id': '', 'selfPosition': {'x': Int(0), 'y': Int(0)}, 'size': {'width': Int(W), 'height': Int(H)},
        'backgroundTexture': tex(0, 0, W, H),
        'children': ch,
    }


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
