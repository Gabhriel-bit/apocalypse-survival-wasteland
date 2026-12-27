"""Gera o loot por tipo de prédio (item 231, fases A e B).

Uso:  python -I scripts/gen_loot_estruturas.py

Saídas (todas em pack/kubejs/data, sobrescritas a cada execução):
  apocalypse/loot_tables/pools/<grupo>.json      um item por rolagem, com os portões de dia/capítulo
  apocalypse/loot_tables/chests/<tipo>.json      tabela de cada tipo de prédio (casa, mercado, militar...)
  <mod>/loot_tables/...                          tabelas dos outros mods trocadas por uma referência ao tipo
  lostcities/lostcities/conditions/chestloot.json roteamento do Lost Cities por part/andar/porão
  test-kit/kubejs/server_scripts/zz_selftest_loot.js  lista para o autoteste (tabelas e itens)
  docs/LOOT_ESTRUTURAS.md                         tabela legível do que sai em cada tipo

O script falha (código 1) se:
  - uma arma de tier N (docs/TIERS.md) ou munição de nível N (docs/AMMO_MATRIX.md) aparecer sem o portão do tier;
  - aparecer arma ou munição T4, totem, maçã encantada ou diamante;
  - um grupo ou tipo usado não existir.
"""
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'pack', 'kubejs', 'data')
NS = 'apocalypse'

PROIBIDOS = {'minecraft:totem_of_undying', 'minecraft:enchanted_golden_apple', 'minecraft:diamond'}

# ---------------------------------------------------------------- portões
DIA = 24000


def dia(n):
    return {'condition': 'minecraft:time_check', 'value': {'min': n * DIA}}


def cap(tag):
    return {'condition': 'minecraft:entity_properties', 'entity': 'this',
            'predicate': {'nbt': '{Tags:["%s"]}' % tag}}


def ou(*conds):
    return {'condition': 'minecraft:any_of', 'terms': list(conds)}


# portão mínimo de cada tier de arma/munição (nível do portão: 0 = livre)
#   T1 livre; T2 capítulo 3; T3 capítulo 5 e dia 180; T4 nunca em baú.
NIVEL_PORTAO = {1: 0, 2: 2, 3: 3}
P_T2 = ('cap3', [cap('cap3_ok')])
P_T3 = ('cap5+d180', [cap('cap5_ok'), dia(180)])
NIVEL_DO_PORTAO = {'cap3': 2, 'cap5+d180': 3, 'cap5': 3}

# ---------------------------------------------------------------- grupos (um item por rolagem)
# cada item: (id, peso, min, max, extra) ; extra: dict com nbt / dano / portao / arma / municao


def it(item, peso, mn=1, mx=1, **extra):
    return (item, peso, mn, mx, extra)


def consumivel(cid, peso, mn=1, mx=1, **extra):
    return it('lrtactical:consumable', peso, mn, mx, nbt='{ConsumableId:"lrtactical:%s"}' % cid, rotulo=cid, **extra)


def arremesso(tid, peso, mn=1, mx=1, **extra):
    return it('lrtactical:throwable', peso, mn, mx, nbt='{ThrowableId:"lrtactical:%s"}' % tid, rotulo=tid, **extra)


def municao(aid, peso, mn, mx, portao=None):
    return it('tacz:ammo', peso, mn, mx, nbt='{AmmoId:"%s"}' % aid, municao=aid, portao=portao, rotulo=aid)


def arma(gid, modo, peso, portao=None):
    # descarregada; o modo de tiro é o primeiro da arma (data/guns/<arma>_data.json do gun pack)
    return it('tacz:modern_kinetic_gun', peso, 1, 1,
              nbt='{GunId:"%s",GunFireMode:"%s",GunCurrentAmmoCount:0}' % (gid, modo), arma=gid, portao=portao, rotulo=gid)


# peças de máquina dos capítulos 2 e 3: antes saíam no dia 1 e pulavam dois capítulos
P_ACO = ('d14|cap2', [ou(dia(14), cap('cap2_ok'))])
P_MECANISMO = ('d40|cap2', [ou(dia(40), cap('cap2_ok'))])
P_PECA_T3 = ('d40|cap3', [ou(dia(40), cap('cap3_ok'))])

GRUPOS = {
    'comida_lixo': [
        it('minecraft:bread', 3, 1, 2), it('minecraft:cookie', 3, 2, 6), it('create:bar_of_chocolate', 2, 1, 2),
        it('create:sweet_roll', 1, 1, 2), it('minecraft:dried_kelp', 2, 3, 8), it('minecraft:apple', 2, 1, 3),
        it('minecraft:potato', 2, 1, 4), it('minecraft:carrot', 2, 1, 4), it('minecraft:sugar', 1, 1, 4),
    ],
    'comida_enlatada': [
        consumivel('condensed_milk', 3, 1, 2), it('minecraft:baked_potato', 3, 2, 5), it('minecraft:cooked_beef', 2, 1, 3),
        it('minecraft:cooked_porkchop', 2, 1, 3), it('minecraft:cooked_chicken', 2, 1, 3), it('minecraft:honey_bottle', 1, 1, 2),
        it('minecraft:pumpkin_pie', 2, 1, 2),
        # Rationcraft (fase B): latas lacradas, comem sem abridor (config/rationcraft.toml "Edible Cans")
        it('rationcraft:canned_beef', 2), it('rationcraft:canned_pork', 2), it('rationcraft:canned_fish', 2),
        it('rationcraft:canned_whole_chicken', 1), it('rationcraft:canned_potato', 2), it('rationcraft:canned_carrots', 2),
        it('rationcraft:canned_beets', 1), it('rationcraft:canned_mushrooms', 1), it('rationcraft:canned_bread', 1),
        it('rationcraft:canned_borscht', 1), it('rationcraft:canned_apple_slices', 1), it('rationcraft:canned_melon', 1),
        it('rationcraft:corned_beef', 1), it('rationcraft:can_of_condensed_milk', 1),
    ],
    # ração militar (Rationcraft): base militar e esconderijo
    'racao': [
        it('rationcraft:ration_pack', 2), it('rationcraft:hardtack', 3, 2, 4), it('rationcraft:package_of_hardtack', 1),
        it('rationcraft:dry_sausage', 2, 1, 2), it('rationcraft:salted_pork', 2, 1, 2), it('rationcraft:scho_ka_kola', 2),
        it('rationcraft:corned_beef', 2), it('rationcraft:instant_coffee', 1, 1, 3), it('rationcraft:tea_bag', 1, 1, 3),
    ],
    'agua': [
        it('legendarysurvivaloverhaul:purified_water_bottle', 5, 1, 3), it('legendarysurvivaloverhaul:canteen', 1),
        it('legendarysurvivaloverhaul:apple_juice', 2, 1, 2), it('legendarysurvivaloverhaul:carrot_juice', 1, 1, 2),
        it('legendarysurvivaloverhaul:melon_juice', 1, 1, 2),
    ],
    'medico_basico': [
        it('legendarysurvivaloverhaul:bandage', 5, 1, 3), it('legendarysurvivaloverhaul:plaster', 4, 1, 3),
        it('legendarysurvivaloverhaul:healing_herbs', 3, 1, 3), consumivel('ibuprofen', 2), consumivel('vaseline', 2),
        consumivel('goldenstar', 1),
    ],
    # o que sobra num hospital e não cura
    'insumos': [
        it('minecraft:glass_bottle', 4, 1, 3), it('immersiveengineering:hemp_fiber', 3, 1, 4), it('tfmg:synthetic_string', 2, 1, 3),
        it('minecraft:white_wool', 2, 1, 2), it('create:clipboard', 2), it('minecraft:paper', 2, 2, 6), it('rationcraft:iron_cup', 1),
    ],
    'medico_avancado': [
        it('legendarysurvivaloverhaul:tonic', 3), consumivel('amoxycillin', 3), consumivel('carfak', 2),
        it('minecraft:potion', 2, nbt='{Potion:"minecraft:healing"}', rotulo='poção de cura'),
        it('legendarysurvivaloverhaul:morphine', 2, portao=('d14', [dia(14)])),
        it('legendarysurvivaloverhaul:medkit', 1, portao=('d14', [dia(14)])),
        consumivel('blood_pack', 1, portao=('d14', [dia(14)])),
        consumivel('ai2', 1, portao=('d30|cap2', [ou(dia(30), cap('cap2_ok'))])),
        consumivel('surv12', 1, portao=('d30|cap2', [ou(dia(30), cap('cap2_ok'))])),
        consumivel('cms', 1, portao=('d30|cap2', [ou(dia(30), cap('cap2_ok'))])),
    ],
    'ferramentas': [
        it('minecraft:iron_pickaxe', 2, dano=True), it('minecraft:iron_axe', 2, dano=True), it('minecraft:iron_shovel', 2, dano=True),
        it('create:wrench', 1), it('tfmg:screwdriver', 1), it('immersiveengineering:hammer', 1),
        it('immersiveengineering:wirecutter', 1), it('minecraft:shears', 1, dano=True), it('minecraft:flint_and_steel', 1, dano=True),
        it('minecraft:torch', 3, 4, 12),
    ],
    'sucata_t1': [
        it('minecraft:iron_ingot', 4, 1, 4), it('minecraft:iron_nugget', 4, 3, 9), it('minecraft:copper_ingot', 3, 2, 6),
        it('create:andesite_alloy', 3, 1, 4), it('create:iron_sheet', 2, 1, 3), it('create:brass_sheet', 1, 1, 2),
        it('minecraft:gunpowder', 2, 1, 4), it('minecraft:string', 2, 1, 4), it('minecraft:leather', 1, 1, 3),
    ],
    'pecas_t2': [
        it('tfmg:steel_ingot', 4, 1, 3, portao=P_ACO), it('tfmg:steel_mechanism', 2, portao=P_MECANISMO),
        it('create:precision_mechanism', 2, portao=P_MECANISMO),
        it('create:electron_tube', 2, 1, 2), it('immersiveengineering:component_iron', 3, 1, 2),
        it('tfmg:plastic_sheet', 2, 1, 3), it('tfmg:rubber_sheet', 2, 1, 3), it('tfmg:spark_plug', 1),
    ],
    'pecas_t3': [
        # uma chapa de aço só: a do TFMG (a do Immersive Engineering é a mesma coisa com outro desenho)
        it('tfmg:heavy_plate', 5, 1, 2, portao=P_PECA_T3), it('immersiveengineering:component_steel', 3, 1, 2, portao=P_PECA_T3),
        it('immersiveengineering:gunpart_barrel', 1, portao=('cap5', [cap('cap5_ok')])),
        it('immersiveengineering:component_electronic', 1, portao=('cap5', [cap('cap5_ok')])),
    ],
    'municao_t1': [
        municao('tacz:9mm', 4, 10, 30), municao('tacz:45acp', 3, 8, 20), municao('tacz:12g', 3, 4, 12),
        municao('tacz:22wmr', 2, 10, 30), municao('tacz:762x25', 1, 8, 20),
    ],
    'municao_t2': [
        municao('tacz:556x45', 3, 10, 30, P_T2), municao('tacz:762x39', 3, 10, 30, P_T2),
        municao('tacz:545x39', 2, 10, 30, P_T2), municao('tacz:300blk', 1, 10, 25, P_T2),
        municao('tacz:57x28', 1, 10, 30, P_T2), municao('tacz:46x30', 1, 10, 30, P_T2),
        municao('tacz:58x42', 1, 10, 30, P_T2), municao('daffas_arsenal:939', 1, 8, 20, P_T2),
        municao('daffas_arsenal:acp45', 1, 8, 20, P_T2),
    ],
    'municao_t3': [
        municao('tacz:308', 2, 5, 15, P_T3), municao('tacz:30_06', 1, 5, 12, P_T3), municao('tacz:357mag', 2, 6, 14, P_T3),
        municao('tacz:50ae', 1, 4, 10, P_T3), municao('tacz:45_70', 1, 4, 10, P_T3), municao('tacz:762x54', 1, 5, 12, P_T3),
        municao('tacz:792x57', 1, 5, 12, P_T3), municao('tacz:500mag', 1, 3, 6, P_T3),
    ],
    'armas_t1': [
        arma('tacz:glock_17', 'SEMI', 3), arma('tacz:m1911', 'SEMI', 3), arma('tacz:cz75', 'AUTO', 2),
        arma('tacz:m9a4', 'SEMI', 2), arma('tacz:taurus943', 'SEMI', 1), arma('tacz:db_short', 'BURST', 2),
        arma('tacz:m870', 'SEMI', 1), arma('tacz:m1897', 'AUTO', 1),
    ],
    'armas_t2': [
        arma('tacz:ak47', 'AUTO', 2, P_T2), arma('tacz:m4a1', 'AUTO', 2, P_T2), arma('tacz:m16a1', 'AUTO', 1, P_T2),
        arma('tacz:hk_mp5a5', 'AUTO', 2, P_T2), arma('tacz:ump45', 'AUTO', 2, P_T2), arma('tacz:uzi', 'AUTO', 2, P_T2),
        arma('daffas_arsenal:aks74u', 'AUTO', 1, P_T2), arma('daffas_arsenal:mp5k', 'AUTO', 1, P_T2),
    ],
    'armas_t3': [
        arma('tacz:mk14', 'SEMI', 1, P_T3), arma('tacz:scar_h', 'SEMI', 1, P_T3), arma('tacz:fn_fal', 'SEMI', 1, P_T3),
        arma('tacz:hk_g3', 'SEMI', 1, P_T3),
    ],
    'explosivos': [
        arremesso('molotov', 3, 1, 2), arremesso('smoke_grenade', 3, 1, 2), arremesso('flash_grenade', 2),
        arremesso('m67', 1, portao=('d30', [dia(30)])), arremesso('rgn', 1, portao=('d30', [dia(30)])),
        it('tfmg:thermite_grenade', 1, portao=('d90', [dia(90)])),
    ],
    'protecao': [
        it('minecraft:chainmail_helmet', 2, dano=True), it('minecraft:chainmail_chestplate', 2, dano=True),
        it('minecraft:iron_helmet', 1, dano=True), it('minecraft:iron_chestplate', 1, dano=True), it('minecraft:shield', 2, dano=True),
        it('tfmg:steel_helmet', 1, dano=True),
        it('immersiveengineering:armor_steel_chestplate', 1, dano=True, portao=('d30', [dia(30)])),
    ],
    'hazmat': [
        it('mekanism:hazmat_mask', 1), it('mekanism:hazmat_gown', 1), it('mekanism:hazmat_pants', 1), it('mekanism:hazmat_boots', 1),
    ],
    'combustivel': [
        it('tfmg:gasoline_bucket', 3), it('tfmg:diesel_bucket', 3), it('tfmg:kerosene_bucket', 1), it('tfmg:lpg_bucket', 1),
        it('minecraft:coal', 3, 2, 6), it('minecraft:charcoal', 2, 2, 6),
    ],
    'veiculo': [
        it('immersive_aircraft:propeller', 2), it('immersive_aircraft:sail', 2), it('immersive_aircraft:hull', 2),
        it('immersive_aircraft:engine', 1), it('immersive_aircraft:boiler', 1), it('tfmg:spark_plug', 2, 1, 2),
        it('tfmg:engine_cylinder', 1),
        # Ultimate Car Mod (fase B)
        it('kubejs:pneu_usado', 3, 1, 2), it('car:repair_kit', 1), it('car:canister', 1),
    ],
    # peças-chave de veículo (fase B, startup_scripts/veiculos_itens.js): sem receita, só loot. Um grupo por peça para
    # cada tipo de prédio dar o peso certo (raridade inicial da proposta, seção 4.2)
    'bloco_motor': [it('kubejs:bloco_motor_sucateado', 1)],
    'injecao': [it('kubejs:modulo_injecao', 1)],
    'rotor': [it('kubejs:kit_rotor_militar', 1)],
    'avionica': [it('kubejs:painel_avionica', 1), it('kubejs:painel_danificado', 2)],
    # o rádio do cinto (Nolando): sem receita, só saque e prêmio da quest da torre
    'radio': [it('nolandoapocalypse:radio', 1)],
    'papelada': [
        it('minecraft:paper', 4, 2, 8), it('minecraft:book', 2, 1, 3), it('minecraft:writable_book', 1), it('minecraft:map', 1),
        it('minecraft:compass', 1), it('minecraft:clock', 1), it('securitycraft:keycard_lv1', 1),
    ],
    'eletronica': [
        it('minecraft:redstone', 3, 2, 8), it('create:electron_tube', 2, 1, 2),
        it('mekanism:basic_control_circuit', 1, portao=('d30|cap2', [ou(dia(30), cap('cap2_ok'))])),
        it('immersiveengineering:component_electronic', 1, portao=('cap5', [cap('cap5_ok')])),
    ],
    # prêmio "Random blueprint" das quests: a mesma regra do progressao.js (PROG_PROJETOS), com os pesos que a caixa já tinha
    'projetos': [
        it('kubejs:projeto_armas_t2', 3), it('kubejs:projeto_refinaria', 2),
        it('kubejs:projeto_alto_forno', 2, portao=('cap2', [cap('cap2_ok')])), it('kubejs:projeto_torre', 2, portao=('cap2', [cap('cap2_ok')])),
        it('kubejs:projeto_armas_t3', 2, portao=('cap3', [cap('cap3_ok')])),
        *(it('kubejs:projeto_' + n, 1, portao=('cap3', [cap('cap3_ok')])) for n in ('mekanism', 'escavadeira', 'oficina', 'reforcador')),
        *(it('kubejs:projeto_' + n, 1, portao=('cap5', [cap('cap5_ok')])) for n in ('armas_t4', 'rede_me')),
    ],
    # raro: fragmento de coração do LSO (a troca do chestloot tirou as fontes vanilla dele) e Projetos com a regra do
    # progressao.js (PROG_PROJETOS: armas_t2 e refinaria livres; alto_forno cap2; armas_t3, mekanism e escavadeira cap3;
    # armas_t4 e rede_me cap5; fase B: oficina e reforcador cap3)
    'raro': [
        it('legendarysurvivaloverhaul:heart_fragment', 6),
        it('kubejs:projeto_armas_t2', 2), it('kubejs:projeto_refinaria', 2),
        it('kubejs:projeto_alto_forno', 2, portao=('cap2', [cap('cap2_ok')])),
        it('kubejs:projeto_armas_t3', 1, portao=('cap3', [cap('cap3_ok')])),
        it('kubejs:projeto_mekanism', 1, portao=('cap3', [cap('cap3_ok')])),
        it('kubejs:projeto_escavadeira', 1, portao=('cap3', [cap('cap3_ok')])),
        it('kubejs:projeto_oficina', 1, portao=('cap3', [cap('cap3_ok')])),
        it('kubejs:projeto_reforcador', 1, portao=('cap3', [cap('cap3_ok')])),
        it('kubejs:projeto_armas_t4', 1, portao=('cap5', [cap('cap5_ok')])),
        it('kubejs:projeto_rede_me', 1, portao=('cap5', [cap('cap5_ok')])),
    ],
}

# ---------------------------------------------------------------- tipos de prédio
# cada tipo: lista de pools (rolagens min, max, [(grupo, peso)], peso do vazio = "já saqueado")
TIPOS = {
    'casa': [
        (2, 4, [('comida_lixo', 4), ('comida_enlatada', 2), ('agua', 3), ('medico_basico', 2), ('ferramentas', 2),
                ('sucata_t1', 2), ('papelada', 1)], 3),
        (1, 1, [('municao_t1', 4), ('armas_t1', 1)], 36),
        (1, 1, [('raro', 1)], 40),
    ],
    'apartamento': [
        (2, 4, [('comida_lixo', 4), ('comida_enlatada', 2), ('agua', 3), ('papelada', 2), ('sucata_t1', 2),
                ('medico_basico', 1), ('ferramentas', 1)], 4),
        (1, 1, [('municao_t1', 3), ('raro', 1), ('bloco_motor', 1)], 30),
    ],
    'porao': [
        (2, 3, [('sucata_t1', 4), ('ferramentas', 3), ('pecas_t2', 2), ('combustivel', 1), ('comida_enlatada', 1)], 3),
        (1, 1, [('municao_t1', 3), ('explosivos', 1), ('raro', 1)], 20),
    ],
    'escritorio': [
        (2, 3, [('papelada', 5), ('eletronica', 2), ('comida_lixo', 2), ('agua', 1), ('medico_basico', 1)], 3),
        (1, 1, [('raro', 2)], 30),
    ],
    'cofre': [
        (1, 3, [('papelada', 2), ('eletronica', 2), ('municao_t1', 2), ('medico_avancado', 1)], 1),
        (1, 1, [('raro', 1), ('armas_t1', 1)], 4),
    ],
    'mercado': [
        (2, 5, [('comida_enlatada', 4), ('comida_lixo', 4), ('agua', 3), ('medico_basico', 1)], 6),
    ],
    'loja': [
        (1, 3, [('ferramentas', 2), ('protecao', 2), ('papelada', 1), ('eletronica', 1)], 3),
        (1, 1, [('raro', 1)], 20),
    ],
    'fabrica': [
        (2, 4, [('sucata_t1', 4), ('pecas_t2', 3), ('ferramentas', 2), ('combustivel', 2), ('eletronica', 1),
                ('pecas_t3', 1)], 3),
        (1, 1, [('veiculo', 3), ('bloco_motor', 2), ('injecao', 1), ('raro', 1)], 30),
    ],
    # oficina do LCMT (factory_maintenance_kit): o melhor lugar para o Bloco de Motor
    'oficina': [
        (2, 3, [('ferramentas', 3), ('sucata_t1', 2), ('pecas_t2', 2), ('veiculo', 3), ('combustivel', 1)], 2),
        (1, 1, [('bloco_motor', 2)], 12),
    ],
    'laboratorio': [
        (2, 3, [('eletronica', 4), ('medico_avancado', 3), ('medico_basico', 2), ('hazmat', 1), ('pecas_t2', 1)], 3),
        (1, 1, [('pecas_t3', 2), ('raro', 2), ('injecao', 3), ('avionica', 4)], 30),
    ],
    # o laboratorio sem circuito nem painel de avião: os mesmos remédios e o resto do que há numa enfermaria
    'hospital': [
        (2, 3, [('insumos', 5), ('medico_avancado', 3), ('medico_basico', 2), ('hazmat', 1)], 3),
        (1, 1, [('raro', 2)], 39),
    ],
    'posto': [
        (2, 3, [('combustivel', 4), ('comida_lixo', 3), ('ferramentas', 2), ('agua', 2), ('sucata_t1', 1)], 3),
        (1, 1, [('veiculo', 3), ('bloco_motor', 1), ('municao_t1', 1), ('radio', 1)], 29),
    ],
    'restaurante': [
        (2, 4, [('comida_enlatada', 4), ('comida_lixo', 3), ('agua', 3)], 3),
    ],
    'tunel': [
        (2, 3, [('ferramentas', 3), ('sucata_t1', 3), ('comida_lixo', 1), ('combustivel', 1)], 2),
        (1, 1, [('municao_t1', 3), ('explosivos', 1)], 10),
    ],
    'esconderijo': [
        (2, 3, [('municao_t1', 3), ('medico_basico', 2), ('comida_enlatada', 2), ('racao', 1), ('ferramentas', 1),
                ('explosivos', 1)], 1),
        (1, 1, [('armas_t1', 1), ('raro', 1)], 8),
    ],
    'militar': [
        (3, 5, [('municao_t1', 4), ('municao_t2', 3), ('explosivos', 2), ('protecao', 2), ('medico_avancado', 2),
                ('comida_enlatada', 1), ('racao', 2)], 2),
        (1, 2, [('armas_t1', 3), ('armas_t2', 2), ('municao_t3', 1), ('armas_t3', 1), ('veiculo', 2), ('pecas_t3', 1),
                ('raro', 2), ('rotor', 1), ('injecao', 1), ('avionica', 1), ('radio', 1)], 9),
    ],
    # delegacia e presídio do Nolando: munição e proteção de polícia
    'delegacia': [
        (2, 4, [('municao_t1', 4), ('municao_t2', 1), ('protecao', 3), ('medico_basico', 2), ('explosivos', 1),
                ('comida_enlatada', 1), ('papelada', 1)], 3),
        (1, 1, [('armas_t1', 3), ('armas_t2', 1), ('raro', 1), ('radio', 1)], 19),
    ],
    # avião caído do Nolando
    'destroco': [
        (2, 3, [('veiculo', 4), ('sucata_t1', 3), ('combustivel', 2), ('comida_enlatada', 2), ('medico_basico', 1)], 3),
        (1, 1, [('avionica', 3), ('rotor', 1), ('bloco_motor', 1), ('raro', 1)], 20),
    ],
}

# ---------------------------------------------------------------- tabelas dos outros mods -> tipo
SOBRESCRITAS = {
    # Lost Cities (o chestloot abaixo já roteia; as tabelas originais ficam como reserva)
    'lostcities:chests/lostcitychest': 'apartamento',
    'lostcities:chests/raildungeonchest': 'tunel',
    # Lost Cities Multi Tweaks (as conditions do LCMT apontam para estas)
    'lcmt:chests/center_basic_components': 'laboratorio',
    'lcmt:chests/center_advanced_components': 'laboratorio',
    'lcmt:chests/factory_barrel_fuel': 'posto',
    'lcmt:chests/factory_barrel_metal': 'fabrica',
    'lcmt:chests/factory_barrel_raw_ores': 'fabrica',
    'lcmt:chests/factory_barrel_valuables': 'fabrica',
    'lcmt:chests/factory_maintenance_kit': 'oficina',
    'lcmt:chests/library_books': 'escritorio',
    'lcmt:chests/shopping_food_basic': 'mercado',
    'lcmt:chests/shopping_vending_machine': 'mercado',
    'lcmt:chests/shopping_valuables': 'loja',
    'lcmt:chests/town_office_supplies': 'escritorio',
    'lcmt:chests/town_valuables': 'cofre',
    # Big Lost City (tier 1 casas/carros, 2 lojas, 3 armazém/usina, 4 arranha-céus/navio)
    'big_lost_city:chests/tier_1': 'casa',
    'big_lost_city:chests/tier_2': 'apartamento',
    'big_lost_city:chests/tier_3': 'fabrica',
    'big_lost_city:chests/tier_4': 'militar',
    # Radio Towers (o airdrop padrão já é do pack: kubejs/data/radiotowers/loot_tables/chests/airdrop_loot.json)
    'radiotowers:radio_tower_overrun_loot': 'militar',
    'radiotowers:airdrop_loot_easy': '@radiotowers:chests/airdrop_loot',
    'radiotowers:airdrop_loot_medium': '@radiotowers:chests/airdrop_loot',
    'radiotowers:airdrop_loot_hard': '@radiotowers:chests/airdrop_loot',
}
for _n in ['abandoned_birch_forest_house', 'abandoned_birch_forest_house_basement_2', 'abandoned_brick_house',
           'abandoned_farm_house', 'abandoned_furnace_house', 'abandoned_house_basic', 'abandoned_masons_house',
           'abandoned_taiga_house']:
    SOBRESCRITAS['cinchsabandonedhouses:chests/' + _n] = 'casa'
_STRUCTORY = {
    'extra/copper': 'porao', 'harvest/graveyard': 'casa', 'harvest/graveyard2': 'casa', 'harvest/manor2/loot': 'casa',
    'harvest/manor2/treasure': 'esconderijo', 'harvest/old_manor/common': 'casa', 'harvest/old_manor/treasure': 'esconderijo',
    'library/high': 'escritorio', 'library/junk': 'escritorio', 'library/low': 'escritorio',
    'mood/badlands': 'casa', 'mood/cave': 'porao', 'mood/desert': 'casa', 'mood/farmer': 'casa', 'mood/fisherman': 'casa',
    'mood/grassy': 'casa', 'mood/jungle': 'casa', 'mood/mangrove': 'casa', 'mood/miner': 'porao', 'mood/mushroom': 'casa',
    'mood/ocean': 'casa', 'mood/snowy': 'casa', 'mood/taiga': 'casa',
    'outcast/bandit/desert': 'esconderijo', 'outcast/bandit/desert_copper': 'esconderijo', 'outcast/boat/loot': 'casa',
    'outcast/farm_ruin': 'casa', 'outcast/generic/bandit': 'esconderijo', 'outcast/generic/miner': 'porao',
    'outcast/low': 'casa', 'outcast/mine/loot': 'porao', 'outcast/ruin/ruin': 'casa', 'outcast/settlement': 'casa',
    'ruin/ruin': 'casa', 'ruin/swamp/loot': 'casa', 'ruin/taiga/illager_high': 'esconderijo',
    'ruin/taiga/illager_low': 'casa', 'ruin/taiga/illager_treasure': 'esconderijo', 'ruin/taiga/loot': 'casa',
}
for _n, _t in _STRUCTORY.items():
    SOBRESCRITAS['structory:' + _n] = _t
# Nolando Apocalypse (fase B): as 26 tabelas usadas pelas estruturas (as 8 "additional_*" dos GLMs ficam vazias abaixo)
_NOLANDO = {
    'commondistrict_common': 'casa', 'commondistrict_uncommon': 'loja', 'commondistrict_rare': 'cofre',
    'commonschool': 'escritorio', 'uncommonschool': 'escritorio', 'epicschool': 'laboratorio', 'legendaryschool': 'cofre',
    'crashedairplanecommon': 'destroco', 'crashedairplaneuncommon': 'destroco',
    'uncommonferriswheel': 'casa', 'epicferriswheel': 'esconderijo',
    'generalbuildings_common': 'posto',  # posto de gasolina e delegacia pequena dividem esta tabela
    'mirazadcommon': 'casa', 'mirazaduncommon': 'apartamento', 'mirazadrare': 'cofre',
    'prison_common': 'delegacia', 'prison_uncommon': 'delegacia',
    'stonebrookcommon': 'casa', 'stonebrookuncommon': 'apartamento', 'stonebrookrare': 'cofre',
    'stonebrooklegendary': 'esconderijo', 'stonebrookgunstore': 'delegacia', 'stonebrookhospital': 'hospital',
    'westwoodcommon': 'casa', 'westwooduncommon': 'apartamento', 'westwoodrare': 'cofre',
}
for _n, _t in _NOLANDO.items():
    SOBRESCRITAS['nolandoapocalypse:chests/' + _n] = _t

# tabelas trocadas por uma vazia: as que os GLMs do Nolando acrescentam em todo baú dele (armas e munição de qualquer
# tier do TaCZ e itens de um mod que não está no pack). O GLM continua, mas sem nada para acrescentar.
VAZIAS = ['nolandoapocalypse:chests/additional_' + _n for _n in (
    'tacz_loot_ammo_common', 'tacz_loot_ammo_uncommon', 'tacz_loot_ammo_rare', 'tacz_loot_gun_common',
    'tacz_loot_gun_uncommon', 'tacz_loot_gun_rare', 'marbledsfirstaid_loot', 'marbledsfirstaid_loot_generic')]

# blocos do Nolando que soltam loot ao quebrar: (grupo, rolagens). O caixote de armas dava até m249/scar_h/mk14/m700 e a
# pilha de munição soltava qualquer calibre; o kit de primeiros socorros pedia itens de um mod que não está no pack.
BLOCOS = {
    'nolandoapocalypse:blocks/weapon_crate': ('armas_t1', 1),
    'nolandoapocalypse:blocks/ammo_pile': ('municao_t1', 1),
    'nolandoapocalypse:blocks/first_aid_box': ('medico_basico', 2),
}

# ---------------------------------------------------------------- Lost Cities: chestloot por part/andar/porão
# Regras do LC (conferidas no código, docs/item231-anexos/frente2-critica.md):
#   - toda condição precisa de uma entrada que passe em qualquer contexto (senão NPE na geração do chunk): a primeira;
#   - não há negação: a entrada genérica passa junto, então as específicas usam fator alto para ganhar;
#   - "cellar" só pega do 2º porão para baixo; "range" é o andar (o 1º porão conta como 0);
#   - prédios espalhados do LCMT (posto, restaurante, cabana) não têm prédio no contexto: usar "inpart".
CHESTLOOT = [
    {'factor': 1, 'value': 'apartamento'},
    {'factor': 100, 'value': 'escritorio', 'range': '8,100'},
    {'factor': 1000, 'value': 'porao', 'cellar': True},
    {'factor': 100000, 'value': 'tunel', 'inpart': 'rail_dungeon1'},
    {'factor': 100000, 'value': 'tunel', 'inpart': 'rail_dungeon2'},
    {'factor': 100000, 'value': 'posto', 'inpart': 'lcmt:highway/gas_station_1'},
    {'factor': 100000, 'value': 'restaurante', 'inpart': 'lcmt:highway/restaurant_main_1'},
    {'factor': 100000, 'value': 'casa', 'inpart': 'lcmt:cabin/cabin'},
]


# ---------------------------------------------------------------- leitura dos tiers
def ler_tiers():
    armas, municoes = {}, {}
    tier = None
    with open(os.path.join(ROOT, 'docs', 'TIERS.md'), encoding='utf-8') as f:
        for linha in f:
            m = re.match(r'## T(\d)', linha)
            if m:
                tier = int(m.group(1))
                continue
            m = re.match(r'\| `([a-z0-9_]+:[a-z0-9_]+)`', linha)
            if m and tier:
                armas[m.group(1)] = tier
    with open(os.path.join(ROOT, 'docs', 'AMMO_MATRIX.md'), encoding='utf-8') as f:
        for linha in f:
            m = re.match(r'\| `([a-z0-9_]+:[a-z0-9_]+)` \| [^|]+ \| (\d) \(', linha)
            if m:
                municoes[m.group(1)] = int(m.group(2))
    if not armas or not municoes:
        sys.exit('ERRO: não consegui ler docs/TIERS.md ou docs/AMMO_MATRIX.md')
    return armas, municoes


def validar(armas, municoes):
    erros = []
    for g, itens in GRUPOS.items():
        for item, peso, mn, mx, ex in itens:
            if item in PROIBIDOS:
                erros.append(f'{g}: {item} é proibido')
            nivel = NIVEL_DO_PORTAO.get(ex['portao'][0], 0) if ex.get('portao') else 0
            for chave, tabela, nome in (('arma', armas, 'arma'), ('municao', municoes, 'munição')):
                alvo = ex.get(chave)
                if not alvo:
                    continue
                t = tabela.get(alvo)
                if t is None:
                    erros.append(f'{g}: {nome} {alvo} não está nos docs de tier')
                elif t >= 4:
                    erros.append(f'{g}: {nome} {alvo} é T4 (nunca em baú)')
                elif nivel < NIVEL_PORTAO[t]:
                    erros.append(f'{g}: {nome} {alvo} é T{t} e precisa do portão de nível {NIVEL_PORTAO[t]} (tem {nivel})')
    for t, pools in TIPOS.items():
        for _, _, grupos, _ in pools:
            for g, _ in grupos:
                if g not in GRUPOS:
                    erros.append(f'tipo {t}: grupo {g} não existe')
    for k, v in SOBRESCRITAS.items():
        if not v.startswith('@') and v not in TIPOS:
            erros.append(f'{k}: tipo {v} não existe')
    for rid, (g, _) in BLOCOS.items():
        if g not in GRUPOS:
            erros.append(f'{rid}: grupo {g} não existe')
    for c in CHESTLOOT:
        if c['value'] not in TIPOS:
            erros.append(f'chestloot: tipo {c["value"]} não existe')
    if any(len(c) > 2 for c in CHESTLOOT[:1]):
        erros.append('chestloot: a primeira entrada precisa passar em qualquer contexto')
    return erros


# ---------------------------------------------------------------- geração
def contagem(mn, mx):
    if mn == mx:
        return mn
    return {'type': 'minecraft:uniform', 'min': mn, 'max': mx}


def entrada_item(item, peso, mn, mx, ex):
    e = {'type': 'minecraft:item', 'name': item, 'weight': peso}
    fn = []
    if ex.get('nbt'):
        fn.append({'function': 'minecraft:set_nbt', 'tag': ex['nbt']})
    if mx > 1:
        fn.append({'function': 'minecraft:set_count', 'count': contagem(mn, mx)})
    if ex.get('dano'):
        fn.append({'function': 'minecraft:set_damage', 'damage': {'type': 'minecraft:uniform', 'min': 0.2, 'max': 0.7}})
    if fn:
        e['functions'] = fn
    if ex.get('portao'):
        e['conditions'] = ex['portao'][1]
    return e


def tabela_grupo(g):
    return {'type': 'minecraft:chest', 'pools': [{'rolls': 1, 'entries': [entrada_item(*i) for i in GRUPOS[g]]}],
            'random_sequence': f'{NS}:pools/{g}'}


def tabela_tipo(t):
    pools = []
    for mn, mx, grupos, vazio in TIPOS[t]:
        ents = [{'type': 'minecraft:loot_table', 'name': f'{NS}:pools/{g}', 'weight': p} for g, p in grupos]
        if vazio:
            ents.append({'type': 'minecraft:empty', 'weight': vazio})
        pools.append({'rolls': contagem(mn, mx), 'entries': ents})
    return {'type': 'minecraft:chest', 'pools': pools, 'random_sequence': f'{NS}:chests/{t}'}


def tabela_ref(alvo):
    return {'type': 'minecraft:chest', 'pools': [{'rolls': 1, 'entries': [{'type': 'minecraft:loot_table', 'name': alvo}]}]}


def escrever(caminho, obj):
    os.makedirs(os.path.dirname(caminho), exist_ok=True)
    with open(caminho, 'w', encoding='utf-8', newline='\n') as f:
        f.write(json.dumps(obj, indent=2, ensure_ascii=False) + '\n')


def caminho_tabela(rid):
    ns, path = rid.split(':', 1)
    return os.path.join(DATA, ns, 'loot_tables', *path.split('/')) + '.json'


def nome_item(item, ex):
    return ex.get('rotulo') or item


def main():
    armas, municoes = ler_tiers()
    erros = validar(armas, municoes)
    if erros:
        for e in erros:
            print('ERRO:', e)
        sys.exit(1)
    # limpa as saídas antigas do próprio namespace (tabelas que saíram do script)
    for sub in ('pools', 'chests'):
        d = os.path.join(DATA, NS, 'loot_tables', sub)
        if os.path.isdir(d):
            for f in os.listdir(d):
                if f.endswith('.json'):
                    os.remove(os.path.join(d, f))
    for g in GRUPOS:
        escrever(caminho_tabela(f'{NS}:pools/{g}'), tabela_grupo(g))
    for t in TIPOS:
        escrever(caminho_tabela(f'{NS}:chests/{t}'), tabela_tipo(t))
    for rid, t in SOBRESCRITAS.items():
        alvo = t[1:] if t.startswith('@') else f'{NS}:chests/{t}'
        escrever(caminho_tabela(rid), tabela_ref(alvo))
    for rid in VAZIAS:
        escrever(caminho_tabela(rid), {'type': 'minecraft:chest', 'pools': []})
    for rid, (g, n) in BLOCOS.items():
        escrever(caminho_tabela(rid), {'type': 'minecraft:block', 'pools': [
            {'rolls': n, 'entries': [{'type': 'minecraft:loot_table', 'name': f'{NS}:pools/{g}'}]}]})
    cl = []
    for c in CHESTLOOT:
        c = dict(c)
        c['value'] = f'{NS}:chests/{c["value"]}'
        cl.append(c)
    escrever(os.path.join(DATA, 'lostcities', 'lostcities', 'conditions', 'chestloot.json'), {'values': cl})

    # lista para o autoteste
    itens = sorted({i[0] for g in GRUPOS.values() for i in g})
    tabelas = ([f'{NS}:chests/{t}' for t in TIPOS] + [f'{NS}:pools/{g}' for g in GRUPOS] + sorted(SOBRESCRITAS)
               + sorted(BLOCOS))
    js = ('// GERADO por scripts/gen_loot_estruturas.py: não editar à mão.\n'
          '// Tabelas de loot do item 231 e itens usadas por elas, para o zz_selftest.js.\n'
          f'global.SELFTEST_LOOT_TABELAS = {json.dumps(tabelas, indent=2)}\n'
          f'global.SELFTEST_LOOT_ITENS = {json.dumps(itens, indent=2)}\n'
          f'global.SELFTEST_ARMAS_T1 = {json.dumps(sorted(k for k, v in armas.items() if v == 1), indent=2)}\n'
          f'global.SELFTEST_LOOT_VAZIAS = {json.dumps(VAZIAS, indent=2)}\n'
          f'global.SELFTEST_LOOT_BLOCOS = {json.dumps({k: v[0] for k, v in BLOCOS.items()}, indent=2)}\n')
    p = os.path.join(ROOT, 'test-kit', 'kubejs', 'server_scripts', 'zz_selftest_loot.js')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    with open(p, 'w', encoding='utf-8', newline='\n') as f:
        f.write(js)

    # documentação
    md = ['# Loot por tipo de prédio (gerado por scripts/gen_loot_estruturas.py)', '',
          'Item 231, fases A e B. Cada baú rola os pools do tipo; cada pool sorteia um **grupo** (ou nada: "já saqueado") e o',
          'grupo sorteia **um item**. Itens com portão só saem se a condição valer para quem abre o baú (Lootr: cada',
          'jogador tem o seu baú) ou para o dia do mundo. O Apotheosis ainda aplica afixo e gema nas tabelas `chests/`.',
          '', 'Portões: `dN` = dia N do mundo; `capN` = capítulo N concluído (tag `capN_ok`). Armas e munição seguem',
          '`docs/TIERS.md` e `docs/AMMO_MATRIX.md`: T1 livre, T2 `cap3`, T3 `cap5` + dia 180, T4 nunca em baú.', '',
          '## Tipos', '', '| Tipo | Pools (rolagens: grupo peso, ..., vazio) |', '|---|---|']
    for t, pools in TIPOS.items():
        ps = []
        for mn, mx, grupos, vazio in pools:
            r = f'{mn}' if mn == mx else f'{mn}–{mx}'
            ps.append(f'{r}×: ' + ', '.join(f'{g} {p}' for g, p in grupos) + f', vazio {vazio}')
        md.append(f'| `{t}` | ' + ' ; '.join(ps) + ' |')
    md += ['', '## Grupos', '', '| Grupo | Itens (peso, quantidade, portão) |', '|---|---|']
    for g, lista in GRUPOS.items():
        partes = []
        for item, peso, mn, mx, ex in lista:
            q = f'{mn}' if mn == mx else f'{mn}–{mx}'
            s = f'{nome_item(item, ex)} ({peso}, {q}'
            if ex.get('portao'):
                s += ', ' + ex['portao'][0]
            partes.append(s + ')')
        md.append(f'| `{g}` | ' + ', '.join(partes) + ' |')
    md += ['', '## De onde vem cada tipo', '', '| Tabela original | Tipo |', '|---|---|']
    for rid, t in sorted(SOBRESCRITAS.items()):
        md.append(f'| `{rid}` | {t.lstrip("@")} |')
    for rid in VAZIAS:
        md.append(f'| `{rid}` | (vazia: GLM do Nolando sem efeito) |')
    for rid, (g, n) in sorted(BLOCOS.items()):
        md.append(f'| `{rid}` (bloco) | grupo `{g}` × {n} |')
    md += ['', '**Lost Cities** (`lostcities/lostcities/conditions/chestloot.json`, vale para o LC e o LCMT):', '',
           '| Contexto | Tipo | Fator |', '|---|---|---|']
    for c in CHESTLOOT:
        ctx = ', '.join(f'{k}={v}' for k, v in c.items() if k not in ('factor', 'value')) or 'qualquer baú (reserva)'
        md.append(f'| {ctx} | {c["value"]} | {c["factor"]} |')
    with open(os.path.join(ROOT, 'docs', 'LOOT_ESTRUTURAS.md'), 'w', encoding='utf-8', newline='\n') as f:
        f.write('\n'.join(md) + '\n')
    print(f'{len(GRUPOS)} grupos, {len(TIPOS)} tipos, {len(SOBRESCRITAS)} sobrescritas, {len(itens)} itens')


if __name__ == '__main__':
    main()
