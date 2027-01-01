# Gera o livro do FTB Quests (SNBT) em pack/config/ftbquests/quests. IDs determinísticos (sha1 da chave da quest).
#
# Uso:  python -I scripts/gen_quests.py pack/config/ftbquests/quests [tools/ids.json]
#
# 26.12.5.0: campanha "Projeto Lázaro" (capítulos 0-8) + capítulo de referência. O conteúdo fica nas tabelas
# abaixo (CAPITULOS); o gerador cuida de IDs, dependências, posições, recompensas e validação dos IDs de item.
# Capítulos 9-10 (Projeto Lázaro / Paciente Zero, feature/boss-final): presos ao stage "lazaro_liberado"
# (progressao.js) e às torres (stage torre_3); a lógica do chefe e do Último Amanhecer fica em lazaro.js.
#
# Tarefas:   I(item, n)  K(entidade, n)  S(stage, rótulo)  C(rótulo)  ST(estrutura)  STAT(stat, n)
# Recompensas: XP(n)  IT(item, n)  TAB(tabela)  STG(stage)
# Todo texto que o jogador vê sai em inglês (26.12.6.1; conferido por scripts/confere_ingles.py). As chaves ficam em
# português porque são elas que geram os IDs: mudar uma chave apaga o progresso daquela quest nos mundos existentes.
# Um item é "mod:id" ou dict {id, tag (SNBT), match_nbt}. Itens do TaCZ precisam do NBT (TACZ_GUN / AMMO).
import hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1]
ids_json = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'tools', 'ids.json')


def qid(s):
    """O FTB Quests lê o id com Long.parseLong(id, 16): de 8000000000000000 em diante falha e ele sorteia outro, então o
    bit mais alto sai. Os ids que já eram legíveis não mudam."""
    return '%016X' % (int(hashlib.sha1(s.encode()).hexdigest()[:16], 16) & 0x7FFFFFFFFFFFFFFF)


def lid(s):
    """id numérico (long positivo) para tabelas de recompensa (table_id é long no SNBT)."""
    return int(hashlib.sha1(s.encode()).hexdigest()[:15], 16)


def esc(s):
    return s.replace('\\', '\\\\').replace('"', '\\"')


# ------------------------------------------------------------------ itens
TACZ_NBT_ITEMS = {"tacz:modern_kinetic_gun": "GunId", "tacz:attachment": "AttachmentId",
                  "tacz:ammo": "AmmoId", "tacz:ammo_box": "AmmoId"}


def AMMO_BOX_ANY():
    return {"id": "tacz:ammo_box", "tag": '{ AmmoCount: 60, AmmoId: "tacz:9mm" }', "match_nbt": False}


def TACZ_GUN(gun_id, fire_mode="SEMI"):
    tiers = os.path.join(ROOT, "docs", "TIERS.md")
    if os.path.exists(tiers) and ("`%s`" % gun_id) not in open(tiers, encoding="utf-8").read():
        sys.exit("gen_quests: GunId %s não existe no pack (docs/TIERS.md)" % gun_id)
    return {"id": "tacz:modern_kinetic_gun", "tag": '{ GunFireMode: "%s", GunId: "%s" }' % (fire_mode, gun_id),
            "match_nbt": False}


def AMMO(ammo_id):
    return {"id": "tacz:ammo", "tag": '{ AmmoId: "%s" }' % ammo_id}


def item_snbt(item, count=1):
    if isinstance(item, str):
        item = {"id": item}
    key = TACZ_NBT_ITEMS.get(item["id"])
    if key and key not in item.get("tag", ""):
        sys.exit("gen_quests: %s sem %s no NBT (ícone quebrado no jogo); use TACZ_GUN(...)/AMMO(...)" % (item["id"], key))
    USADOS.add(item["id"])
    return '{ Count: %db, id: "%s"%s }' % (count, item["id"], (", tag: " + item["tag"]) if item.get("tag") else "")


USADOS = set()
# Guia de campo: o livro do Patchouli que fica em pack/patchouli_books/guia_de_campo.
GUIA = {"id": "patchouli:guide_book", "tag": '{ "patchouli:book": "patchouli:guia_de_campo" }'}


# ------------------------------------------------------------------ tarefas e recompensas
def I(item, n=1): return ('item', item, n)
def K(ent, n=1): return ('kill', ent, n)
def S(stage, rotulo=None): return ('stage', stage, rotulo)
def C(rotulo): return ('check', rotulo)      # o rótulo diz o que o jogador está marcando; sem ele o mod escreve "Checkmark"
def ST(struct): return ('structure', struct)
def STAT(stat, n): return ('stat', stat, n)
def XP(n): return ('xp', n)
def IT(item, n=1): return ('ritem', item, n)
def TAB(nome): return ('table', nome)
# rola uma tabela de saque em nome do jogador: é o que faz os portões de capítulo valerem (a tabela do FTB Quests não tem portão)
def LOOT(titulo, tabela, icone): return ('loot', titulo, tabela, icone)
def PROJETO(): return LOOT('Random blueprint', 'apocalypse:pools/projetos', 'kubejs:projeto_armas_t2')
def STG(stage): return ('rstage', stage)


def task_snbt(t, tid):
    k = t[0]
    if k == 'item':
        extra = ""
        if isinstance(t[1], dict) and "match_nbt" in t[1]:
            extra = "\n\t\t\t\tmatch_nbt: %s" % ("true" if t[1]["match_nbt"] else "false")
        return f'{{\n\t\t\t\tcount: {t[2]}L\n\t\t\t\tid: "{tid}"\n\t\t\t\titem: {item_snbt(t[1])}{extra}\n\t\t\t\ttype: "item"\n\t\t\t}}'
    if k == 'kill':
        ENTIDADES_USADAS.add(t[1])
        return f'{{\n\t\t\t\tentity: "{t[1]}"\n\t\t\t\tid: "{tid}"\n\t\t\t\ttype: "kill"\n\t\t\t\tvalue: {t[2]}L\n\t\t\t}}'
    if k == 'stage':
        STAGES_USADOS.add(t[1])
        tit = f'\n\t\t\t\ttitle: "{esc(t[2])}"' if t[2] else ''
        return f'{{\n\t\t\t\tid: "{tid}"\n\t\t\t\tstage: "{t[1]}"{tit}\n\t\t\t\ttype: "gamestage"\n\t\t\t}}'
    if k == 'check':
        return f'{{\n\t\t\t\tid: "{tid}"\n\t\t\t\ttitle: "{esc(t[1])}"\n\t\t\t\ttype: "checkmark"\n\t\t\t}}'
    if k == 'structure':
        return f'{{\n\t\t\t\tid: "{tid}"\n\t\t\t\tstructure: "{t[1]}"\n\t\t\t\ttype: "structure"\n\t\t\t}}'
    if k == 'stat':
        return f'{{\n\t\t\t\tid: "{tid}"\n\t\t\t\tstat: "{t[1]}"\n\t\t\t\ttype: "stat"\n\t\t\t\tvalue: {t[2]}\n\t\t\t}}'
    sys.exit('tarefa desconhecida %r' % (t,))


def reward_snbt(r, rid):
    k = r[0]
    if k == 'xp':
        return f'{{ id: "{rid}", type: "xp", xp: {r[1]} }}'
    if k == 'ritem':
        cnt = f', count: {r[2]}' if r[2] > 1 else ''
        return f'{{ id: "{rid}"{cnt}, item: {item_snbt(r[1])}, type: "item" }}'
    if k == 'table':
        if r[1] not in TABELAS:
            sys.exit('tabela de recompensa desconhecida: ' + r[1])
        return f'{{ id: "{rid}", table_id: {lid("tabela/" + r[1])}L, type: "random" }}'
    if k == 'loot':
        return (f'{{ command: "/loot give {{p}} loot {r[2]}", elevate_perms: true, icon: "{r[3]}", id: "{rid}", silent: true, '
                f'title: "{esc(r[1])}", type: "command" }}')
    if k == 'rstage':
        return f'{{ id: "{rid}", stage: "{r[1]}", type: "gamestage" }}'
    sys.exit('recompensa desconhecida %r' % (r,))


STAGES_USADOS = set()
ENTIDADES_USADAS = set()

# ------------------------------------------------------------------ tabelas de recompensa (sorteio de 1 item)
TABELAS = {
    'sobrevivencia': ('Survival supplies', [
        ('minecraft:bread', 8, 4), ('minecraft:cooked_beef', 6, 3), ('legendarysurvivaloverhaul:purified_water_bottle', 4, 4),
        ('legendarysurvivaloverhaul:bandage', 4, 3), ('legendarysurvivaloverhaul:plaster', 2, 2),
        ('legendarysurvivaloverhaul:healing_herbs', 4, 2), ('minecraft:torch', 32, 2), ('minecraft:arrow', 32, 1)]),
    'municao_leve': ('Light ammo crate', [
        (AMMO('tacz:9mm'), 40, 4), (AMMO('tacz:45acp'), 30, 3), (AMMO('tacz:12g'), 16, 3), (AMMO('tacz:357mag'), 16, 1),
        (AMMO('tacz:556x45'), 30, 1)]),
    'oficina': ('Workshop crate', [
        ('minecraft:iron_ingot', 16, 4), ('create:andesite_alloy', 12, 3), ('create:brass_ingot', 6, 3),
        ('create:zinc_ingot', 12, 2), ('minecraft:copper_ingot', 24, 2),
        ('create:electron_tube', 4, 2)]),
    'industria': ('Industrial crate', [
        ('tfmg:steel_ingot', 8, 4), ('immersiveengineering:component_steel', 4, 3), ('tfmg:heavy_plate', 6, 3),
        ('immersiveengineering:component_electronic', 2, 2), ('tfmg:coal_coke', 16, 2), ('tfmg:steel_mechanism', 1, 2),
        (AMMO('tacz:308'), 20, 1), (AMMO('tacz:762x39'), 30, 1)]),
    'laboratorio': ('Laboratory crate', [
        ('mekanism:alloy_infused', 4, 4), ('mekanism:basic_control_circuit', 4, 3), ('mekanism:ingot_osmium', 16, 3),
        ('mekanism:upgrade_speed', 1, 2), ('mekanism:upgrade_energy', 1, 2), ('mekanism:alloy_reinforced', 2, 1),
        ('kubejs:nucleo_mutante', 1, 1)]),
    'apotheosis': ('Reliquary', [
        ('apotheosis:common_material', 8, 4), ('apotheosis:uncommon_material', 4, 3), ('apotheosis:rare_material', 2, 2),
        ('apotheosis:gem_dust', 8, 3), ('apotheosis:sigil_of_socketing', 1, 2), ('apotheosis:sigil_of_enhancement', 1, 1),
        ('apotheosis:epic_material', 1, 1)]),
    'lazaro': ('Project Lazarus supplies', [
        ('kubejs:vacina_prototipo', 2, 3), ('kubejs:antigeno_lazaro', 4, 3), ('mekanism:hdpe_sheet', 8, 2),
        ('mekanism:elite_control_circuit', 2, 2), ('kubejs:nucleo_mutante', 2, 2), ('legendarysurvivaloverhaul:medkit', 2, 2),
        ('apotheosis:epic_material', 1, 1)]),
}

# ------------------------------------------------------------------ campanha
# Cada capítulo: (arquivo, título, ícone, grupo, subtítulo, trilhas). Cada trilha: (dependência da 1ª quest | None,
# [quests]). Quest: (chave, título, descrição, [tarefas], [recompensas], {opções}). As quests de uma trilha
# dependem da anterior; "dep" nas opções acrescenta dependências ("cap/chave" para outro capítulo).
# Opções: dep, opcional, forma, tamanho, qualquer (dependency_requirement one_completed), icone (id do item) e pos ((x, y) no
# lugar do calculado). A descrição pode ser uma lista: cada texto vira um parágrafo, e '' pula uma linha.

CAPITULOS = []


def cap(fn, titulo, icone, grupo, subtitulo, trilhas):
    CAPITULOS.append((fn, titulo, icone, grupo, subtitulo, trilhas))


AMMO_BOX = AMMO_BOX_ANY()
GUN_T1 = TACZ_GUN('tacz:glock_17')
GUN_T2 = TACZ_GUN('tacz:ak47', 'AUTO')
GUN_T3 = TACZ_GUN('tacz:m700', 'BOLT')
GUN_T4 = TACZ_GUN('tacz:m95', 'BOLT')

# ---------------- 0. Dia Zero
cap('dia_zero', '0 · Day Zero', 'minecraft:crafting_table', 'campanha', 'Survive the first week', [
    (None, [
        ('inicio', 'The end of the world', 'The world is over and you are still standing. The days go by fast: the first horde comes on the night of day 7, and every 7 days another one follows, bigger than the last. Here is your survival plan and, in the end, the way to the cure.', [C('Got it')], [IT('minecraft:bread', 6), IT('minecraft:torch', 16), IT(GUIA)], {'forma': 'gear', 'tamanho': 1.5}),
        ('bancada', 'First steps', 'Hit a tree or any wooden planks until they drop. Four planks make a crafting table. To see any recipe, type its name in the box at the bottom right of your inventory.', [I('minecraft:crafting_table')], [XP(10)], {}),
        ('pedra', 'Stone tools', 'A Chipped Firewood Axe and a Rusty Pickaxe: six cobblestone. Rubble piles come up by hand, and any four make two cobblestone. With a Worn Brick Hammer, railways and old houses give stone too.', [I('minecraft:stone_pickaxe'), I('minecraft:stone_axe')], [XP(20)], {}),
        ('ferro', 'Iron', 'Break wrecked cars by hand: nine nuggets make an ingot. Then craft a screwdriver and right-click lockers, metal shelves and fridges to take them apart. A furnace turns each iron sheet into an ingot.', [I('minecraft:iron_ingot', 12)], [XP(30), TAB('sobrevivencia')], {}),
        ('ferramentas', 'Iron tools', 'A Construction Pickaxe and a Machete, both made of iron.', [I('minecraft:iron_pickaxe'), I('minecraft:iron_sword')], [XP(30)], {}),
        ('armadura', 'Iron armor', 'An iron chestplate and helmet: zombies hit harder and harder as the days go by.', [I('minecraft:iron_chestplate'), I('minecraft:iron_helmet')], [XP(40)], {}),
        ('escudo', 'Basic defense', 'A shield holds back the first horde. You can\'t sleep through the horde!', [I('minecraft:shield')], [XP(30)], {}),
        ('horda1', 'Survive the first horde', 'Hold out through the night of day 7. The task completes when day 8 dawns with you in the world.', [S('dia_8', 'Reach day 8')], [XP(150), TAB('municao_leve'), STG('cap0_ok')], {'forma': 'hexagon', 'tamanho': 1.5, 'dep': ['abrigo', 'bandagem', 'agua']}),
    ]),
    ('inicio', [
        ('cantil', 'Canteen', 'Thirst kills faster than hunger. A canteen takes one iron ingot and five leather. No animals around? Cook rotten flesh in a furnace: each piece turns into leather.', [I('legendarysurvivaloverhaul:canteen')], [XP(20)], {}),
        ('agua', 'Purified water', 'Raw water makes you sick. Boil water bottles in a furnace or on a campfire to purify them.', [I('legendarysurvivaloverhaul:purified_water_bottle', 4)], [XP(30), IT('legendarysurvivaloverhaul:purified_water_bottle', 4)], {}),
        ('comida', 'Real food', 'Bread: the backbone of a farm.', [I('minecraft:bread', 8)], [XP(20)], {}),
        ('purificador', 'Water purifier', 'The LSO purifier cleans water without a furnace.', [I('legendarysurvivaloverhaul:water_purifier')], [XP(50)], {'opcional': True}),
    ]),
    ('inicio', [
        ('bandagem', 'Bandage', 'Damage is localized: each body part has its own health. Bandages stop the bleeding. Look in first aid boxes and bathroom mirrors, or craft them.', [I('legendarysurvivaloverhaul:bandage', 4)], [XP(20), IT('legendarysurvivaloverhaul:bandage', 2)], {}),
        ('tala', 'Splint', 'The plaster cast mends broken limbs.', [I('legendarysurvivaloverhaul:plaster', 2)], [XP(30)], {}),
        ('medkit', 'Medkit', 'The medkit heals a lot more at once.', [I('legendarysurvivaloverhaul:medkit')], [XP(60)], {}),
        ('costura', 'Sewing table', 'At the sewing table you can line your armor against cold and heat.', [I('legendarysurvivaloverhaul:sewing_table')], [XP(40)], {'opcional': True}),
    ]),
    ('ferro', [
        ('abrigo', 'Locked shelter', 'An iron door and iron bars: zombies break through wood. Many buildings already have iron bars. Any pickaxe takes them down.', [I('minecraft:iron_door'), I('minecraft:iron_bars', 16)], [XP(40)], {}),
        ('mochila', 'Backpack', 'A Sophisticated Backpack is a must for looting runs.', [I('sophisticatedbackpacks:backpack')], [XP(40), TAB('sobrevivencia')], {}),
        ('cama', 'Respawn point', 'Place a bed in your shelter and sleep in it once (not on a horde night). Check this off when you are done.', [C('I slept here')], [XP(20)], {}),
    ]),
    # aberta desde o começo, só para ler e marcar. Os números vêm de config/hordes-common.toml e config/hordes/data (testes/py/test_missao_infeccao.py confere).
    # O prêmio não pode ser a vacina: usá-la dá o stage vacina_usada e pula a quest do capítulo 9.
    (None, [
        ('infeccao', 'The infection', [
            'Infected carry a disease, and a hit that hurts you can pass it on. The chance depends on the type. You already resist 25%, and armor adds a little more. A hit stopped by your shield does not infect you.',
            '',
            'It has 4 stages of 5 minutes: 20 minutes in all. You get hungry much faster from the start, and from the second stage on you also move slower. When the fourth one ends, you die.',
            '',
            'A Golden Apple, which looks like an injector here, cures it at any stage: craft one with an apple and 8 gold ingots around it. An Enchanted Golden Apple cures it too, and keeps you immune for 2.5 minutes. In chapters 9 and 10 you make the Prototype Vaccine and the Definitive Cure. Milk and bandages do not cure it.',
            '',
            'Each infection cured with a Golden Apple makes the next one 5% shorter, until you die. Check this quest off, take your Golden Apple and save it for when you need it.',
        ], [C('Got it')], [IT('minecraft:golden_apple')], {'opcional': True, 'icone': 'minecraft:golden_apple', 'pos': (7.5, 3.0)}),
    ]),
])

# ---------------- 1. Catadores
cap('catadores', '1 · Scavengers', 'minecraft:compass', 'campanha', 'Exploration: cities, haunted buildings and radio', [
    ('dia_zero/ferro', [
        ('cidade', 'Ruined city', 'Find a Lost Cities city. Cities have loot, but also a lot of zombies.', [S('cidade', 'Enter a city')], [XP(50), TAB('sobrevivencia')], {'forma': 'gear'}),
        ('saque', 'Looter', 'Open 10 Lootr chests (every player gets their own loot from each chest).', [STAT('lootr:looted_stat', 10)], [XP(60), TAB('oficina')], {}),
        ('saque2', 'Seasoned scavenger', 'Open 50 Lootr chests.', [STAT('lootr:looted_stat', 50)], [XP(150), TAB('industria')], {}),
    ]),
    ('cidade', [
        ('predio1', 'Haunted building', 'Some buildings are infested (Lost Souls). Go in and kill everything until the game says the building is safer. Each cleared building has a 30% chance to give you a Blueprint.', [S('predios_1', 'Clear 1 building')], [XP(80), TAB('municao_leve')], {}),
        ('predio5', 'Clean-up', 'Clear 5 haunted buildings.', [S('predios_5', 'Clear 5 buildings')], [XP(150), PROJETO()], {}),
        ('predio15', 'Clean neighborhood', 'Clear 15 haunted buildings.', [S('predios_15', 'Clear 15 buildings')], [XP(300), TAB('apotheosis'), PROJETO()], {}),
        ('predio30', 'City reclaimed', 'Clear 30 haunted buildings.', [S('predios_30', 'Clear 30 buildings')], [XP(600), TAB('apotheosis'), PROJETO()], {'forma': 'hexagon'}),
    ]),
    ('cidade', [
        ('usina', 'Abandoned power plant', 'Find a Big Lost City power plant.', [ST('big_lost_city:powerplant')], [XP(80), TAB('industria')], {}),
        ('arranha', 'Skyscraper', 'Enter a Big Lost City skyscraper.', [ST('big_lost_city:tallskyscraper')], [XP(80), TAB('oficina')], {'opcional': True}),
        ('armazem', 'Warehouse', 'Find a Big Lost City warehouse.', [ST('big_lost_city:warehouse')], [XP(60), TAB('sobrevivencia')], {'opcional': True}),
        ('container', 'Shipping container', 'Find a shipping container.', [ST('big_lost_city:bigshippingcontainer')], [XP(60), TAB('municao_leve')], {'opcional': True}),
    ]),
    ('cidade', [
        ('torre', 'Radio tower', 'Find a radio tower (Radio Towers). There is always one near spawn.', [ST('radiotowers:radiotower')], [XP(60)], {}),
        ('radio1', 'Listening in', 'Climb the tower and use the Radio Panel.', [S('torre_1', 'Use a radio panel')], [XP(100), TAB('sobrevivencia'), IT('nolandoapocalypse:radio')], {}),
        ('airdrop', 'Airdrop', 'Call an airdrop on the radio and grab the crate. Airdrops can bring Blueprints.', [S('airdrop_1', 'An airdrop near you')], [XP(150), TAB('industria')], {}),
        ('radio3', 'Triangulation', 'Activate 3 different radio towers. The signal you will triangulate later leads to the Project Lazarus laboratory.', [S('torre_3', 'Use 3 radio panels')], [XP(400), PROJETO()], {'forma': 'hexagon'}),
    ]),
    ('cidade', [
        ('exp1000', 'Far from home', 'Go 1,000 blocks away from spawn.', [S('expedicao_1000', '1,000 blocks from spawn')], [XP(100), TAB('sobrevivencia')], {}),
        ('projeto', 'Technical blueprint', 'Blueprints unlock the machines and the guns of tiers 2-4. They come from quests, cleared buildings, airdrops and Apotheosis bosses, or you can redraw them at the crafting table. Have any Blueprint in your inventory.', [S('projeto_1', 'Have a Blueprint in your inventory')], [XP(100)], {'dep': ['predio1']}),
    ]),
])

# ---------------- 2. Engrenagens (Create)
cap('engrenagens', '2 · Cogs', 'create:cogwheel', 'campanha', 'Create: the first machines and the tier 1 guns', [
    ('dia_zero/ferro', [
        ('liga', 'Andesite alloy', 'The base of all Create machinery.', [I('create:andesite_alloy', 16)], [XP(30)], {'forma': 'gear'}),
        ('eixos', 'Shafts and cogwheels', 'Transmission of rotational force.', [I('create:shaft', 8), I('create:cogwheel', 8)], [XP(30)], {}),
        ('roda', 'Water wheel', 'Your first source of power.', [I('create:water_wheel')], [XP(40)], {}),
        ('moinho', 'Millstone', 'The millstone grinds ore and wheat.', [I('create:millstone')], [XP(40)], {}),
        ('prensa', 'Mechanical press', 'Metal sheets and compacting.', [I('create:mechanical_press')], [XP(50)], {}),
        ('misturador', 'Mixer', 'Basin + mechanical mixer: alloys and doughs.', [I('create:basin'), I('create:mechanical_mixer')], [XP(50)], {}),
        ('latao', 'Brass', 'Copper + zinc in a heated mixer.', [I('create:brass_ingot', 16)], [XP(60), TAB('oficina')], {}),
        ('tubo', 'Electron tube', 'Electron tubes for the brass machines.', [I('create:electron_tube', 4)], [XP(50)], {}),
        ('precisao', 'Precision mechanism', 'Sequenced assembly (deployer + press + saw).', [I('create:precision_mechanism', 2)], [XP(100)], {}),
        ('mesa', 'Gun smith table', 'The Gun Smith Table needs brass and a precision mechanism.', [I('tacz:gun_smith_table')], [XP(100)], {}),
        ('arma1', 'Tier 1 guns', 'Tier 1 (pistols, revolvers and simple shotguns): iron + brass sheet + andesite alloy. The task accepts any TaCZ gun (the icon is the Glock 17). Gun + potion at the crafting table = 12 rounds coated with the effect.', [I(GUN_T1)], [XP(150), TAB('municao_leve'), IT('kubejs:projeto_armas_t2'), STG('cap2_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('eixos', [
        ('esteira', 'Belts', 'Belts and depots move items between machines.', [I('create:belt_connector', 8), I('create:depot', 2)], [XP(30)], {}),
        ('funil', 'Funnels and chutes', 'Funnels and chutes take items out and put them in.', [I('create:andesite_funnel', 4), I('create:chute', 2)], [XP(30)], {}),
        ('braco', 'Mechanical arm', 'The mechanical arm hands out items on its own.', [I('create:mechanical_arm')], [XP(80)], {'dep': ['precisao']}),
        ('tunel', 'Brass tunnel', 'Splits items between several belts.', [I('create:brass_tunnel', 2)], [XP(40)], {'dep': ['latao']}),
    ]),
    ('roda', [
        ('colheita', 'Harvester', 'A mechanical harvester on a contraption: the base of the automatic farm.', [I('create:mechanical_harvester', 2)], [XP(60)], {}),
        ('arado', 'Plough', 'A mechanical plough and a deployer replant on their own.', [I('create:mechanical_plough'), I('create:deployer')], [XP(60)], {}),
        ('agua_auto', 'Automatic water', 'Create mixer: 250 mB of water + a glass bottle + charcoal = purified water (the charcoal filters it). Automate your base\'s water.', [I('legendarysurvivaloverhaul:purified_water_bottle', 32)], [XP(120), TAB('sobrevivencia')], {'dep': ['misturador']}),
    ]),
    ('prensa', [
        ('ventilador', 'Washing and smoking', 'Encased fan: washes ore with water, cooks with fire.', [I('create:encased_fan', 2)], [XP(50)], {}),
        ('serra', 'Saw and drill', 'Mechanical saw and drill for contraptions.', [I('create:mechanical_saw'), I('create:mechanical_drill')], [XP(50)], {}),
        ('bico', 'Spout and drain', 'Fill items with fluid and empty them.', [I('create:spout'), I('create:item_drain')], [XP(50)], {}),
        ('montador', 'Mechanical crafter', 'Mechanical Crafters make big recipes on their own. The recipe is more expensive in this pack: electron tubes + a precision mechanism + a brass casing = 2. The brass casing takes a brass sheet (press), not an ingot.', [I('create:mechanical_crafter', 9)], [XP(100)], {'dep': ['precisao']}),
    ]),
    ('latao', [
        ('alternador', 'Electricity', 'Create Crafts & Additions: the alternator turns rotation into FE.', [I('createaddition:alternator')], [XP(80)], {}),
        ('motor', 'Electric motor', 'And the electric motor does the opposite.', [I('createaddition:electric_motor')], [XP(80)], {}),
        ('acumulador', 'Battery', 'A modular accumulator to store power.', [I('createaddition:modular_accumulator', 2)], [XP(60)], {'opcional': True}),
    ]),
    ('mesa', [
        ('estojo', 'Automatic casings', 'Create: TaCZ Automation makes ammo casings in the Create machines.', [I('createtaczauto:casing_9mm', 32)], [XP(80)], {}),
        ('municao', 'Ammo at scale', 'Gather 128 rounds of 9mm (Gun Smith Table or automation).', [I(AMMO('tacz:9mm'), 128)], [XP(100), TAB('municao_leve')], {}),
        ('ammo_box', 'Reloading at the table', 'Ammo Box (crafting table: planks and iron; gold and diamond at the smithing table). To fill it: put the box and 1 or more stacks of ammo of the same caliber in the 2x2 inventory grid or in a crafting table and take the box. An empty box takes the caliber of the rounds; whatever does not fit stays in the slot. Iron holds 3 stacks, gold 6, diamond 9. Guns reload straight from the boxes in your inventory.', [I(AMMO_BOX)], [XP(60)], {}),
        ('ammo_storage', 'Ammo Storage', 'Iron Ammo Storage (8 blocks of iron): holds 27 types of ammo and works with hoppers and pipes. Right-click it with the Ammo Box to fill the box with its caliber; Shift + right-click empties the box into the block.', [I('tacz:ammo_storage')], [XP(60)], {'opcional': True}),
    ]),
    ('tubo', [
        ('amuleto', 'Caution Charm', 'Zombies hear and see (Mob Senses): footsteps, shots, doors and broken blocks make noise; a torch in your hand and bright places give you away; crouch in the dark and you vanish. The Caution Charm shows how much attention you are drawing. Hold it, crouch and right-click to hang it on your belt. Then hold N: its bars show your noise and your light. It also works in a Curios Charm slot (only 1 Caution Charm per player). Recipe: 1 string, 2 copper sheets, 1 electron tube and 1 redstone. It is an Apotheosis item: at the Reforging Table it gains rarity and affixes (health, armor, speed, luck, damage reduction, effects when you take damage), and with a Sigil of Socketing it takes gems.', [I('kubejs:amuleto_alerta')], [XP(60)], {}),
    ]),
    # sem ninguém depender dela: o comparador da receita pede quartzo, como a válvula
    ('tubo', [
        ('controlador', 'Put it all away', 'Storage Controller (Sophisticated Storage): place it touching chests and barrels from that mod, set side by side. Right-click it with an item to put it away. Double right-click puts away everything you carry that is already stored in one of them, so watch out: with a gun in storage, the one you carry goes in too. Regular chests and barrels do not connect.', [I('sophisticatedstorage:controller')], [XP(60)], {'opcional': True}),
    ]),
])

# ---------------- 3. Aço e Petróleo (TFMG)
cap('aco_petroleo', '3 · Steel and Oil', 'tfmg:steel_ingot', 'campanha', 'The Factory Must Grow: steel, oil and engines', [
    ('engrenagens/arma1', [
        ('coque', 'Coke', 'TFMG coke oven: coal becomes coke.', [I('tfmg:coal_coke', 16)], [XP(50)], {'forma': 'gear'}),
        ('tijolos', 'Fireproof bricks', 'Fireproof bricks for the blast furnace.', [I('tfmg:fireproof_bricks', 32)], [XP(50)], {}),
        ('altoforno', 'Blast furnace', 'Output and hatch of the TFMG blast furnace.', [I('tfmg:blast_furnace_output'), I('tfmg:blast_furnace_hatch')], [XP(80)], {}),
        ('aco', 'Steel', 'TFMG steel: heavy ammo, machines and guns from tier 2 up.', [I('tfmg:steel_ingot', 16)], [XP(120), TAB('industria')], {}),
        ('fundicao', 'Casting', 'A casting basin to shape steel.', [I('tfmg:casting_basin')], [XP(60)], {}),
        ('mecanismo', 'Steel mechanism', 'Steel mechanism: a part of the heavy machines and of the tier 2 guns.', [I('tfmg:steel_mechanism', 2)], [XP(100)], {}),
        ('kit2', 'Tier 2 Gunsmith Kit', 'Blueprint: Tier 2 Guns + steel + brass sheets + andesite alloy at the crafting table = 2 kits. The Blueprint is not consumed. Each tier 2 gun uses 1 kit at the Gun Smith Table.', [I('kubejs:kit_armeiro_t2')], [XP(80)], {}),
        ('arma2', 'Tier 2 guns', 'Tier 2 (submachine guns and light assault rifles): steel + steel mechanism + precision mechanism + brass sheet + Tier 2 Gunsmith Kit. The task accepts any gun (the icon is the AK-47).', [I(GUN_T2)], [XP(250), TAB('industria'), IT('kubejs:projeto_alto_forno'), IT('kubejs:projeto_armas_t3'), STG('cap3_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('aco', [
        ('scanner', 'Prospecting', 'The surface scanner finds oil deposits.', [I('tfmg:surface_scanner')], [XP(60)], {}),
        ('bomba', 'Pumpjack', 'Base, crank and hammer of the pumpjack.', [I('tfmg:pumpjack_base'), I('tfmg:pumpjack_crank'), I('tfmg:pumpjack_hammer')], [XP(120)], {}),
        ('cru', 'Crude oil', 'A bucket of crude oil.', [I('tfmg:crude_oil_bucket')], [XP(80), IT('kubejs:projeto_refinaria')], {}),
        ('torre', 'Refinery', 'The distillation tower controller needs the Blueprint: Refinery (not consumed).', [I('tfmg:steel_distillation_controller'), I('tfmg:steel_distillation_output', 4)], [XP(200)], {}),
        ('combustiveis', 'Fuels', 'Gasoline, diesel and kerosene: cars, generators and planes.', [I('tfmg:gasoline_bucket'), I('tfmg:diesel_bucket'), I('tfmg:kerosene_bucket')], [XP(150), TAB('industria'), IT('kubejs:projeto_oficina')], {}),
        ('plastico', 'Plastic', 'Plastic sheets (naphtha + LPG).', [I('tfmg:plastic_sheet', 8)], [XP(100)], {}),
    ]),
    ('aco', [
        ('motor', 'Gasoline engine', 'TFMG regular engine: rotational force out of fuel.', [I('tfmg:regular_engine')], [XP(100)], {'dep': ['combustiveis']}),
        ('radial', 'Radial engine', 'More power, more fuel.', [I('tfmg:radial_engine')], [XP(100)], {'opcional': True}),
        ('turbina', 'Turbine', 'A turbine engine that runs on kerosene.', [I('tfmg:turbine_engine')], [XP(150)], {'opcional': True}),
        ('gerador', 'Electric generator', 'TFMG generator and electric motor.', [I('tfmg:generator'), I('tfmg:electric_motor')], [XP(100)], {}),
        ('acumulador', 'Accumulator', 'Store the power of the generator.', [I('tfmg:accumulator')], [XP(60)], {'opcional': True}),
    ]),
    ('aco', [
        ('chumbo', 'Lead and aluminum', 'TFMG lead and aluminum ingots.', [I('tfmg:lead_ingot', 8), I('tfmg:aluminum_ingot', 8)], [XP(60)], {}),
        ('ferrofundido', 'Cast iron', 'Cast iron without a Blaze Burner: mixer (iron + 2 coal + sand) or metallurgic infuser.', [I('tfmg:cast_iron_ingot', 8)], [XP(60)], {}),
        ('concreto', 'Reinforced concrete', 'Concrete with rebar: the best wall against a horde.', [I('tfmg:rebar_concrete', 64)], [XP(100), TAB('industria')], {}),
        ('litio', 'Lithium', 'Lithium for batteries and charges.', [I('tfmg:lithium_ingot', 4)], [XP(60)], {'opcional': True}),
    ]),
])

# ---------------- 4. Estradas Mortas (aviões)
# 26.12.5.1: Immersive Vehicles removido (quests bancada/assentos/dirigir/bomba e o stage "veiculo" saíram). As chaves das
# quests de avião e da expedição não mudaram, então os IDs e o progresso dos mundos existentes continuam valendo.
# Item 231, fase B: carros (Ultimate Car Mod) e helicópteros (Civilian Aviation) voltaram; o stage "veiculo" é o do carro.
cap('estradas_mortas', '4 · Dead Roads', 'immersive_aircraft:biplane', 'campanha', 'Cars, planes, helicopters and expeditions', [
    ('aco_petroleo/combustiveis', [
        ('oficina_carro', 'Car workshop', 'Ultimate Car Mod. The workshop needs TFMG steel and a steel mechanism + Blueprint: Car Workshop (you got it with the fuels; not consumed). Build it with the workshop in the middle of 8 frames (3x3) and click it.', [I('car:car_workshop'), I('car:car_workshop_outter', 8)], [XP(100)], {'forma': 'gear'}),
        ('motor_carro', 'First engine', '3-cylinder engine in the Mechanical Crafter: Scrapped Engine Block + 3 cylinders + 2 spark plugs + a TFMG crankshaft. The block has no recipe: look for it in workshops and factories, gas stations and city buildings.', [I('car:engine_3_cylinder')], [XP(150)], {}),
        ('estrada', 'On the road', 'At the workshop: a body (the wooden one is the cheapest), its wheels (rubber + steel sheet, or a Used Tire), engine, tank and battery. Drive: Alt+R starts the engine, Alt+B honks, Alt+I opens the car (WASD to drive). A repair kit fixes it. The SUV only takes big wheels, which climb a full block.', [S('veiculo', 'Drive a car')], [XP(250), TAB('industria')], {'forma': 'hexagon'}),
        ('posto_carro', 'Gas station', 'The UCM pump takes TFMG gasoline and diesel (pipe or bucket). The canister carries fuel to a car stranded far from the pump.', [I('car:gas_station'), I('car:canister')], [XP(100)], {}),
        ('motor6', '6-cylinder engine', 'Two 3-cylinder engines + an Electronic Injection Module (loot only: laboratories, military base, factories) + a TFMG turbo, in the Mechanical Crafter. The truck engine uses an Engine Block, 4 diesel cylinders, a transmission and the module.', [I('car:engine_6_cylinder')], [XP(200)], {'opcional': True}),
    ]),
    ('aco_petroleo/combustiveis', [
        ('casco', 'Hull and engine', 'Immersive Aircraft parts. The engine needs a TFMG spark plug and cast iron.', [I('immersive_aircraft:hull', 4), I('immersive_aircraft:engine')], [XP(80)], {'forma': 'gear'}),
        ('helice', 'Propeller', 'A propeller and a sail.', [I('immersive_aircraft:propeller'), I('immersive_aircraft:sail', 2)], [XP(60)], {}),
        ('biplano', 'Biplane', 'A biplane to cross the map.', [I('immersive_aircraft:biplane')], [XP(150), TAB('industria')], {}),
        ('voar', 'First flight', 'Take off.', [S('aviao', 'Fly an aircraft')], [XP(200), TAB('apotheosis')], {}),
        ('girocoptero', 'Gyrodyne', 'The gyrodyne lands on any rooftop. It takes a Steel Mechanism and the Blueprint: Car Workshop, which you get back.', [I('immersive_aircraft:gyrodyne')], [XP(150)], {'opcional': True}),
    ]),
    ('voar', [
        ('rotor', 'Rotary wings', 'Civilian Aviation has helicopters. The Dragonfly needs a Military Rotor Kit, an engine, 2 propellers, sturdy pipes, a hull and steel plates. The kit has no recipe (radio towers, airdrops, tier 3+ elites and minibosses): this one is on the house.', [I('tfmg:heavy_plate', 2), I('immersive_aircraft:sturdy_pipes')], [XP(100), IT('kubejs:kit_rotor_militar')], {'dep': ['engenharia_guerra/chapas']}),
        ('dragonfly', 'Dragonfly', 'Take off in a helicopter. It lands anywhere and carries 2.', [S('helicoptero', 'Fly a helicopter')], [XP(300), TAB('apotheosis')], {'forma': 'hexagon'}),
    ]),
    ('voar', [
        ('exp2000', 'Expedition', 'Go 2,000 blocks away from spawn.', [S('expedicao_2000', '2,000 blocks from spawn')], [XP(250), PROJETO()], {'forma': 'hexagon'}),
    ]),
])

# ---------------- 5. Engenharia de Guerra (IE)
cap('engenharia_guerra', '5 · War Engineering', 'immersiveengineering:hammer', 'campanha', 'Immersive Engineering: high voltage, industry and tier 3 guns', [
    ('aco_petroleo/arma2', [
        ('martelo', 'Engineer\'s Hammer', 'The tool that builds the IE multiblocks.', [I('immersiveengineering:hammer')], [XP(50)], {'forma': 'gear'}),
        ('coqueira', 'Coke oven', 'IE coke oven bricks (3x3x3).', [I('immersiveengineering:cokebrick', 27)], [XP(60)], {}),
        ('creosoto', 'Creosote and treated wood', 'The coke oven gives creosote; creosote treats wood.', [I('immersiveengineering:creosote_bucket'), I('immersiveengineering:treated_wood_horizontal', 16)], [XP(60)], {}),
        ('altoforno', 'Blast furnace', 'IE blast bricks (3x3x3).', [I('immersiveengineering:blastbrick', 27)], [XP(60)], {}),
        ('chapas', 'Steel plates', 'Steel plates (hammer or press).', [I('tfmg:heavy_plate', 16)], [XP(60), IT('kubejs:projeto_reforcador')], {}),
        ('reforcado', 'Improved blast furnace', 'Reinforced blast bricks: 3 bricks + 2 steel plates + Blueprint: Reinforced Blast Furnace (not consumed) = 3. The improved blast furnace takes 27.', [I('immersiveengineering:blastbrick_reinforced', 27)], [XP(150)], {}),
        ('componentes', 'Components', 'Iron, steel and electronic components.', [I('immersiveengineering:component_iron', 4), I('immersiveengineering:component_steel', 8), I('immersiveengineering:component_electronic', 4)], [XP(100), TAB('industria')], {}),
        ('cano', 'Gun barrel', 'IE gun parts: barrel, hammer and drum.', [I('immersiveengineering:gunpart_barrel'), I('immersiveengineering:gunpart_hammer'), I('immersiveengineering:gunpart_drum')], [XP(120)], {}),
        ('kit3', 'Tier 3 Gunsmith Kit', 'Blueprint: Tier 3 Guns + steel plates + steel components + treated stick = 2 kits.', [I('kubejs:kit_armeiro_t3')], [XP(100)], {}),
        ('arma3', 'Tier 3 guns', 'Tier 3 (battle rifles, DMRs, bolt-action snipers, automatic shotguns, magnums, light machine guns): steel + IE parts + barrel + Tier 3 Gunsmith Kit. 4x-6x scopes and suppressors also need IE parts. The icon is the M700.', [I(GUN_T3)], [XP(400), TAB('industria'), IT('kubejs:projeto_mekanism'), STG('cap5_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('martelo', [
        ('fio', 'Wiring', 'Copper wire coils and low voltage connectors.', [I('immersiveengineering:wirecoil_copper', 8), I('immersiveengineering:connector_lv', 4)], [XP(50)], {}),
        ('capacitor', 'Capacitor', 'A low voltage capacitor.', [I('immersiveengineering:capacitor_lv')], [XP(50)], {}),
        ('moinho', 'Wind and water power', 'IE windmill and water wheel with a kinetic dynamo.', [I('immersiveengineering:windmill'), I('immersiveengineering:dynamo')], [XP(80)], {'qualquer': False}),
        ('mv', 'Medium voltage', 'Electrum wire, connectors and a transformer.', [I('immersiveengineering:wirecoil_electrum', 8), I('immersiveengineering:connector_mv', 4), I('immersiveengineering:transformer')], [XP(100)], {}),
        ('hv', 'High voltage', 'Steel wire, high voltage connectors and an HV capacitor.', [I('immersiveengineering:wirecoil_steel', 8), I('immersiveengineering:connector_hv', 4), I('immersiveengineering:capacitor_hv')], [XP(200), TAB('industria')], {'dep': ['chapas']}),
    ]),
    ('chapas', [
        ('engenharia', 'Engineering blocks', 'Light and heavy engineering blocks: the base of the multiblocks.', [I('immersiveengineering:light_engineering', 8), I('immersiveengineering:heavy_engineering', 8)], [XP(100)], {}),
        ('moldes', 'Metal press', 'Metal press molds (plate and wire).', [I('immersiveengineering:mold_plate'), I('immersiveengineering:mold_wire')], [XP(80)], {}),
        ('eletrodo', 'Arc furnace', 'Graphite electrodes for the arc furnace.', [I('immersiveengineering:graphite_electrode', 4)], [XP(150)], {'opcional': True}),
        ('amostra', 'Core sampling', 'A core sample drill and a sample of a mineral vein (for the excavator).', [I('immersiveengineering:sample_drill'), I('immersiveengineering:coresample')], [XP(100), IT('kubejs:projeto_escavadeira')], {}),
        ('escavadeira', 'Excavator', 'The IE Excavator (with its bucket wheel) mines the sampled veins nonstop. It only forms with the Blueprint: Excavator in your inventory when you use the hammer (not consumed).', [S('escavadeira', 'Build the Excavator')], [XP(400), TAB('industria')], {'opcional': True}),
    ]),
    ('componentes', [
        ('torreta', 'Turret', 'IE gun turret: automatic defense for your base.', [I('immersiveengineering:turret_gun')], [XP(200)], {}),
        ('arame', 'Razor wire', 'Razor wire holds zombies at the wall.', [I('immersiveengineering:razor_wire', 16)], [XP(60)], {}),
        ('holofote', 'Floodlights', 'Floodlights light up the perimeter (and draw the zombies\' attention, with Mob Senses).', [I('immersiveengineering:floodlight', 2)], [XP(60)], {}),
        ('tesla', 'Tesla coil', 'Tesla coil: a discharge on anything that comes close.', [I('immersiveengineering:tesla_coil')], [XP(200)], {'opcional': True}),
    ]),
])

# ---------------- 6. Fortaleza (defesa)
cap('fortaleza', '6 · Fortress', 'securitycraft:sentry', 'campanha', 'Base defense, hordes and hunts (the whole game)', [
    ('dia_zero/horda1', [
        ('muralha', 'Barricades', 'Just Barricades: 6 wooden slabs = 4 barricades (the task asks for oak ones; any wood works on the wall). No wall holds zombies forever: they break one layer at a time and, after 4, the barricade falls. Repair it with a stick (right-click) before that.', [I('just_barricades:oak_barricade', 16)], [XP(100)], {'forma': 'gear'}),
        ('teclado', 'Door with a passcode', 'A door with a keypad.', [I('securitycraft:keypad_door_item')], [XP(60)], {}),
        ('cameras', 'Cameras', 'Security cameras and a monitor.', [I('securitycraft:security_camera', 2), I('securitycraft:camera_monitor')], [XP(80)], {}),
        ('sentinela', 'Sentry', 'The sentry shoots everything hostile.', [I('securitycraft:sentry', 2)], [XP(200), TAB('apotheosis')], {}),
    ]),
    # Torre de Monitoramento
    ('engrenagens/arma1', [
        ('planta_torre', 'Tower blueprint', 'With steel you can build an automatic defense. Craft a Steel Mechanism (TFMG): the reward is the Blueprint: Monitoring Tower.', [I('tfmg:steel_mechanism')], [XP(80), IT('kubejs:projeto_torre')], {}),
        ('torre', 'Monitoring Tower', 'The tower shoots zombies and mutants on its own with the TaCZ guns you put in it (one per face: N, E, S, W). It needs power (FE) and ammo for the guns, from the top or the bottom; a block placed against a face obstructs it. It never aims at players, pets or animals.', [I('kubejs:torre_monitoramento')], [XP(200), TAB('municao_leve')], {'forma': 'gear'}),
        ('torre_alcance', 'Reach further', 'Range Upgrade I: the tower radius goes from 16 to 24 blocks (II and III: 32 and 40).', [I('kubejs:upgrade_torre_alcance_1')], [XP(100)], {}),
        ('torre_eficiencia', 'Every bullet counts', 'Efficiency Upgrade I: the tower saves 15% of the bullets when reloading (II and III: 30% and 45%).', [I('kubejs:upgrade_torre_eficiencia_1')], [XP(100)], {'opcional': True}),
        ('torre_ia', 'Eyes in the dark', 'AI Targeting Upgrade, from the Laboratory: choose in the tower screen whether it aims at the nearest, the strongest (most health), the fastest or the most armored target.', [I('kubejs:upgrade_torre_ia')], [XP(300), TAB('laboratorio')], {'dep': ['laboratorio/infundida'], 'opcional': True}),
        ('torre_reparo', 'Self-maintenance', 'Auto Repair Upgrade (chapter 5, Immersive Engineering): the tower repairs its guns with power, 100 FE per durability point, but only the wear they took while mounted in the tower.', [I('kubejs:upgrade_torre_reparo')], [XP(150)], {'dep': ['engenharia_guerra/componentes'], 'opcional': True}),
    ]),
    ('muralha', [
        ('reforcador', 'Block reinforcer', 'The SecurityCraft universal block reinforcer only reinforces doors, trapdoors, fence gates and iron bars. The recipe needs an IE steel plate and steel component + Blueprint: Block Reinforcer (you got it with the steel plates; not consumed). Reinforced gates and bars do not break, but the wall around them is still barricades.', [I('securitycraft:universal_block_reinforcer_lvl1')], [XP(100)], {'dep': ['engenharia_guerra/chapas']}),
        ('portao', 'Reinforced gate', 'Reinforced iron bars and fence gates: the entrance to your base.', [I('securitycraft:reinforced_iron_bars', 16), I('securitycraft:reinforced_oak_fence_gate', 2)], [XP(100)], {}),
    ]),
    ('muralha', [
        ('minas', 'Minefield', 'Mines and Bouncing Betties.', [I('securitycraft:mine', 8), I('securitycraft:bouncing_betty', 4)], [XP(80)], {}),
        ('claymore', 'Claymores', 'Claymores at the entrances.', [I('securitycraft:claymore', 4)], [XP(60)], {}),
        ('laser', 'Laser', 'A laser fence and an alarm.', [I('securitycraft:laser_block', 2), I('securitycraft:alarm')], [XP(60)], {'opcional': True}),
        ('ims', 'IMS', 'Intelligent Munition System: launches bombs at anyone who gets close.', [I('securitycraft:ims')], [XP(150)], {'opcional': True}),
    ]),
    ('muralha', [
        ('reparo', 'Artillery', 'Create Big Cannons: the cannon mount.', [I('createbigcannons:cannon_mount')], [XP(100)], {'dep': ['engrenagens/precisao']}),
        ('canhao', 'Cannon', 'Cast iron chamber and barrels.', [I('createbigcannons:cast_iron_cannon_chamber'), I('createbigcannons:cast_iron_cannon_barrel', 2)], [XP(150)], {}),
        ('projeteis', 'Projectiles', 'Solid shot, high explosive shells and powder charges.', [I('createbigcannons:solid_shot', 8), I('createbigcannons:he_shell', 4), I('createbigcannons:powder_charge', 8)], [XP(150), TAB('industria')], {}),
        ('autocanhao', 'Autocannon', 'Autocannon barrel and breech: rapid fire against the horde.', [I('createbigcannons:cast_iron_autocannon_barrel', 2), I('createbigcannons:cast_iron_autocannon_breech')], [XP(200)], {}),
        ('flak', 'Anti-air', 'Flak rounds for the autocannon.', [I('createbigcannons:flak_autocannon_round', 32)], [XP(150)], {'opcional': True}),
    ]),
    ('dia_zero/horda1', [
        ('dia14', 'Second week', 'Reach day 14.', [S('dia_14', 'Day 14')], [XP(100), TAB('sobrevivencia')], {}),
        ('dia28', 'One month', 'Reach day 28.', [S('dia_28', 'Day 28')], [XP(150), TAB('municao_leve')], {}),
        ('dia49', 'Seven hordes', 'Reach day 49.', [S('dia_49', 'Day 49')], [XP(200), TAB('oficina')], {}),
        ('dia70', 'Day 70', 'Big mutants, Immortal and Dead Beard now show up in the hordes.', [S('dia_70', 'Day 70')], [XP(300), TAB('industria')], {}),
        ('dia100', 'One hundred days', 'Reach day 100.', [S('dia_100', 'Day 100')], [XP(400), TAB('apotheosis')], {}),
        ('dia150', 'Day 150', 'Zombies already have +150% health, and it keeps rising until day 400.', [S('dia_150', 'Day 150')], [XP(500), TAB('laboratorio')], {}),
        ('dia200', 'Day 200', 'More big mutants in the hordes and at night.', [S('dia_200', 'Day 200')], [XP(600), TAB('apotheosis')], {}),
        ('dia300', 'Day 300', 'World tier 5, guaranteed by the days.', [S('dia_300', 'Day 300')], [XP(800), TAB('apotheosis')], {}),
        ('dia400', 'Day 400', 'The cap: zombies with +250% health and +125% damage.', [S('dia_400', 'Day 400')], [XP(1000), TAB('apotheosis'), TAB('laboratorio')], {'forma': 'hexagon'}),
    ]),
    ('dia_zero/horda1', [
        ('crawler', 'Crawlers', 'Kill 10 crawlers.', [K('mutantszombies:crawler', 10)], [XP(60)], {}),
        ('brute', 'Brutes', 'Kill 5 zombie brutes.', [K('mutantszombies:zombie_brute', 5)], [XP(120), TAB('municao_leve')], {}),
        ('mutante', 'Mutant', 'Kill a Mutant Zombie (Mutant Monsters, the giant that leaps and smashes the ground). Mutants always drop a Mutant Core.', [K('mutantmonsters:mutant_zombie', 1)], [XP(200), TAB('industria')], {'opcional': True}),
        ('mutbrute', 'Mutant brute', 'Kill a mutant brute.', [K('mutantszombies:mutant_brute', 1)], [XP(250), TAB('laboratorio')], {'opcional': True}),
        ('immortal', 'The Immortal', 'Kill the Immortal (Rotten Creatures).', [K('rottencreatures:immortal', 1)], [XP(300), TAB('apotheosis')], {'opcional': True}),
        ('deadbeard', 'Dead Beard', 'Kill Dead Beard (Rotten Creatures).', [K('rottencreatures:dead_beard', 1)], [XP(300), TAB('apotheosis')], {'opcional': True}),
    ]),
    ('dia_zero/horda1', [
        ('elite1', 'Elite', 'Champions elites have affixes and glow. Kill an elite of tier 1 or higher.', [S('elite_t1', 'Kill an elite')], [XP(80)], {}),
        ('elite2', 'Tier 2 elite', 'Kill an elite of tier 2 or higher (from day 30).', [S('elite_t2', 'Tier 2+ elite')], [XP(150), TAB('apotheosis')], {}),
        ('elite3', 'Tier 3 elite', 'Kill an elite of tier 3 or higher (from day 60).', [S('elite_t3', 'Tier 3+ elite')], [XP(250), TAB('apotheosis')], {}),
        ('elite4', 'Tier 4 elite', 'Kill an elite of tier 4 or higher (from day 90).', [S('elite_t4', 'Tier 4+ elite')], [XP(400), TAB('laboratorio')], {}),
        ('elite5', 'Tier 5 elite', 'Kill a tier 5 elite (from day 120; more common after day 200).', [S('elite_t5', 'Tier 5 elite')], [XP(600), TAB('apotheosis'), PROJETO()], {'opcional': True}),
    ]),
    ('dia_zero/horda1', [
        ('afixado', 'Geared up', 'Kill a zombie carrying an Apotheosis affix item (the item glows and has a colored name).', [S('apoth_afixado', 'Mob with affix gear')], [XP(80), TAB('apotheosis')], {}),
        ('miniboss', 'Miniboss', 'Apotheosis zombie minibosses ("Butcher", "Mutant Alpha") sometimes show up among the zombies and brutes. Kill one.', [S('apoth_miniboss', 'Apotheosis miniboss')], [XP(250), TAB('apotheosis')], {}),
        ('boss', 'Boss', 'In the Overworld, Apotheosis bosses are giant zombies and husks with rare gear. Kill one: it always gives a Blueprint.', [S('apoth_boss', 'Apotheosis boss')], [XP(500), TAB('apotheosis')], {'opcional': True}),
    ]),
])

# ---------------- 7. Laboratório (Mekanism)
cap('laboratorio', '7 · Laboratory', 'mekanism:metallurgic_infuser', 'campanha', 'Mekanism: processing, chemistry, power and tier 4 guns', [
    ('engenharia_guerra/arma3', [
        ('infusor', 'Metallurgic infuser', 'The first Mekanism machine needs the Blueprint: Mekanism Machinery (not consumed).', [I('mekanism:metallurgic_infuser')], [XP(100)], {'forma': 'gear'}),
        ('osmio', 'Osmium', 'Osmium: the Mekanism metal.', [I('mekanism:ingot_osmium', 16)], [XP(60)], {}),
        ('enriquecimento', 'Enrichment chamber', 'Doubles your ore.', [I('mekanism:enrichment_chamber')], [XP(80)], {}),
        ('circuito', 'Basic circuit', 'Control circuits.', [I('mekanism:basic_control_circuit', 4)], [XP(60)], {}),
        ('carcaca', 'Steel casing', 'The Mekanism steel casing needs IE steel components.', [I('mekanism:steel_casing', 2)], [XP(80)], {}),
        ('infundida', 'Infused alloy', 'Infused alloy (redstone in the infuser).', [I('mekanism:alloy_infused', 8)], [XP(80)], {}),
        ('purificacao', 'Triple your ore', 'Purification chamber (3x).', [I('mekanism:purification_chamber')], [XP(150)], {}),
        ('injecao', 'Quadruple your ore', 'Chemical injection chamber (4x).', [I('mekanism:chemical_injection_chamber')], [XP(200)], {}),
        ('quintuplicar', 'Quintuple your ore', 'Chemical dissolution, washing and crystallizing (5x).', [I('mekanism:chemical_dissolution_chamber'), I('mekanism:chemical_washer'), I('mekanism:chemical_crystallizer')], [XP(300), TAB('laboratorio')], {}),
        ('reforcada', 'Reinforced alloy', 'Reinforced alloy (diamond in the infuser): the base of tier 4 and of the AE2 Inscriber.', [I('mekanism:alloy_reinforced', 8)], [XP(150), IT('kubejs:projeto_armas_t4'), IT('kubejs:projeto_rede_me')], {}),
        ('avancado', 'Advanced circuit', 'Advanced circuits (tier 4 and the ME Controller).', [I('mekanism:advanced_control_circuit', 4)], [XP(120)], {}),
        ('ranger', 'Ranger', 'The heavy helicopter (with a chest): Dragonfly + Avionics Panel + enhanced propeller + 2 steel components + a steel plate. The panel comes from airdrops, laboratories and the military base, or repair a Damaged Avionics Panel at the crafting table with an advanced circuit + 2 IE electronic components.', [I('kubejs:painel_avionica')], [XP(300), TAB('laboratorio')], {'opcional': True}),
        ('kit4', 'Tier 4 Gunsmith Kit', 'Blueprint: Tier 4 Guns + steel plates + reinforced alloys + a steel component = 1 kit.', [I('kubejs:kit_armeiro_t4')], [XP(150)], {}),
        ('arma4', 'Tier 4 guns', 'Tier 4 (.338/.50 snipers, heavy machine guns, minigun, RPG): Mekanism alloys and circuits + Mutant Core + Tier 4 Gunsmith Kit. The icon is the M95.', [I(GUN_T4)], [XP(600), TAB('laboratorio'), TAB('apotheosis')], {'forma': 'hexagon'}),
        ('atomica', 'Atomic alloy', 'Atomic alloy and an elite circuit.', [I('mekanism:alloy_atomic', 4), I('mekanism:elite_control_circuit', 2)], [XP(300)], {}),
        ('final', 'Complete laboratory', 'An ultimate circuit and mutant cores: the laboratory is ready to research the cure.', [I('mekanism:ultimate_control_circuit'), I('kubejs:nucleo_mutante', 4)], [XP(800), TAB('laboratorio'), STG('cap7_ok')], {'forma': 'hexagon', 'tamanho': 1.5, 'dep': ['arma4']}),
    ]),
    ('osmio', [
        ('calor', 'Heat generator', 'The Mekanism Generators heat generator.', [I('mekanismgenerators:heat_generator')], [XP(60)], {}),
        ('solar', 'Sun and wind', 'Solar and wind generators.', [I('mekanismgenerators:solar_generator', 2), I('mekanismgenerators:wind_generator')], [XP(100)], {}),
        ('cubo', 'Energy cube', 'Basic and advanced energy cubes.', [I('mekanism:basic_energy_cube'), I('mekanism:advanced_energy_cube')], [XP(80)], {}),
        ('separador', 'Hydrogen', 'Electrolytic separator and gas-burning generator.', [I('mekanism:electrolytic_separator'), I('mekanismgenerators:gas_burning_generator')], [XP(150)], {}),
        ('inducao', 'Induction matrix', 'Induction casing, port, cell and provider.', [I('mekanism:induction_casing', 8), I('mekanism:induction_port', 2), I('mekanism:basic_induction_cell'), I('mekanism:basic_induction_provider')], [XP(250)], {'opcional': True}),
    ]),
    ('carcaca', [
        ('oxidante', 'Chemistry', 'Chemical oxidizer and chemical infuser.', [I('mekanism:chemical_oxidizer'), I('mekanism:chemical_infuser')], [XP(100)], {}),
        ('prc', 'Reaction chamber', 'Pressurized reaction chamber (HDPE plastic, fuel).', [I('mekanism:pressurized_reaction_chamber')], [XP(150)], {}),
        ('hdpe', 'HDPE plastic', 'HDPE sheets.', [I('mekanism:hdpe_sheet', 4)], [XP(100)], {}),
        ('evaporacao', 'Thermal evaporation', 'Controller of the evaporation tower (brine and lithium).', [I('mekanism:thermal_evaporation_controller')], [XP(150)], {'opcional': True}),
        ('minerador', 'Digital miner', 'The digital miner digs for you.', [I('mekanism:digital_miner')], [XP(250)], {'opcional': True}),
    ]),
    ('avancado', [
        ('upgrades', 'Upgrades', 'Speed and energy upgrades (they also work in the Round Assembler).', [I('mekanism:upgrade_speed', 4), I('mekanism:upgrade_energy', 4)], [XP(150)], {}),
        ('fabrica', 'Factory', 'Basic smelting factory: processes 3 items at once.', [I('mekanism:basic_smelting_factory')], [XP(100)], {}),
        ('elite', 'Elite factory', 'Elite and ultimate factories and tier installers take 2 Mutant Cores.', [I('mekanism:elite_tier_installer')], [XP(250)], {}),
    ]),
    ('reforcada', [
        ('fissao', 'Fission reactor', 'Casing, ports, control rods and fuel of the fission reactor. The biggest power milestone of the pack.', [I('mekanismgenerators:fission_reactor_casing', 32), I('mekanismgenerators:fission_reactor_port', 2), I('mekanismgenerators:control_rod_assembly', 2), I('mekanismgenerators:fission_fuel_assembly', 2)], [XP(800), TAB('laboratorio')], {'opcional': True, 'forma': 'hexagon'}),
        ('turbina', 'Industrial turbine', 'Casing, rotor, blades and coil of the turbine.', [I('mekanismgenerators:turbine_casing', 16), I('mekanismgenerators:turbine_rotor', 2), I('mekanismgenerators:turbine_blade', 4), I('mekanismgenerators:electromagnetic_coil')], [XP(500)], {'opcional': True}),
        ('jetpack', 'Jetpack', 'Fly over the horde. It takes a Polonium Pellet, made from the nuclear waste of the fission reactor.', [I('mekanism:jetpack')], [XP(200)], {'opcional': True}),
        ('teleporte', 'Teleporter', 'A teleporter and its frame.', [I('mekanism:teleporter'), I('mekanism:teleporter_frame', 9)], [XP(300)], {'opcional': True}),
    ]),
    # W.I.T.H.E.R. War Drone
    ('atomica', [
        ('drone_nucleo', 'War Drone Core', 'The W.I.T.H.E.R. in this pack is a flying war machine. Its core takes an Elite Control Circuit, 2 Tier 4 Gunsmith Kits, 2 Mutant Cores, a TFMG Turbine Engine and a brain: an Ultimate Control Circuit or a Wither Skeleton Skull (Wither Skeletons spawn in Nether Fortresses).', [I('kubejs:war_drone_core')], [XP(300), TAB('industria')], {'opcional': True, 'dep': ['kit4']}),
        ('drone', 'Rotors Turning', 'Lay the airframe flat on the ground, 3x3: Steel Casing in the center, a Block of Steel on each side and an Encased Fan on each corner. Place the core on top and run: it takes 11 seconds to start and then explodes. Fight it far from your base. It drops a Nether Star, elite and ultimate Mekanism parts, gunsmith kits and heavy ammo supplies.', [K('minecraft:wither', 1)], [XP(1000), TAB('laboratorio')], {'opcional': True, 'forma': 'hexagon'}),
    ]),
])

# ---------------- 8. A Rede (AE2)
cap('a_rede', '8 · The Network', 'ae2:controller', 'campanha', 'Applied Energistics 2: storage, autocrafting and the Round Assembler', [
    ('laboratorio/reforcada', [
        ('certus', 'Certus quartz', 'Certus quartz crystals (meteorites and geodes).', [I('ae2:certus_quartz_crystal', 16)], [XP(50)], {'forma': 'gear'}),
        ('carregador', 'Charger', 'The AE2 charger charges the quartz.', [I('ae2:charger'), I('ae2:charged_certus_quartz_crystal', 4)], [XP(60)], {}),
        ('fluix', 'Fluix', 'Fluix crystals.', [I('ae2:fluix_crystal', 16)], [XP(60)], {}),
        ('inscriber', 'Inscriber', 'The AE2 Inscriber needs Mekanism reinforced alloy.', [I('ae2:inscriber')], [XP(100)], {}),
        ('prensas', 'Presses', 'The 4 Inscriber presses (meteorites).', [I('ae2:silicon_press'), I('ae2:logic_processor_press'), I('ae2:calculation_processor_press'), I('ae2:engineering_processor_press')], [XP(200)], {}),
        ('processadores', 'Processors', 'Logic, calculation and engineering processors.', [I('ae2:logic_processor', 4), I('ae2:calculation_processor', 4), I('ae2:engineering_processor', 4)], [XP(200)], {}),
        ('controlador', 'ME Controller', 'The ME Controller needs the Blueprint: ME Network (not consumed) and a Mekanism advanced circuit.', [I('ae2:controller')], [XP(200)], {}),
        ('drive', 'Storage', 'A drive, a terminal and a 1k cell.', [I('ae2:drive'), I('ae2:terminal'), I('ae2:item_storage_cell_1k')], [XP(150)], {}),
        ('celulas', 'More space', '4k and 16k cells.', [I('ae2:item_storage_cell_4k'), I('ae2:item_storage_cell_16k')], [XP(150)], {}),
        ('padrao', 'Patterns', 'Pattern encoding terminal and blank patterns.', [I('ae2:pattern_encoding_terminal'), I('ae2:blank_pattern', 8)], [XP(100)], {}),
        ('montadora', 'Autocrafting', 'Pattern provider + molecular assembler: recipes that craft themselves. Patterns with a Blueprint work: the assembler returns the Blueprint to the network.', [I('ae2:pattern_provider'), I('ae2:molecular_assembler')], [XP(200)], {}),
        ('cpu', 'Crafting CPU', 'Crafting unit, storage and accelerator.', [I('ae2:crafting_unit', 2), I('ae2:1k_crafting_storage'), I('ae2:crafting_accelerator')], [XP(200), TAB('laboratorio')], {}),
        ('ammo', 'Round Assembler', 'The Round Assembler makes ammo with power. Feed it from the pattern provider (a processing pattern with 1 Round Assembler Recipe + materials).', [I('kubejs:ammo_matrix'), I('kubejs:ammo_matrix_recipe_tacz_9mm', 4)], [XP(300), TAB('municao_leve')], {}),
        ('final', 'The Network', 'Infinity Booster Card: a network with unlimited range. Your base is ready for Project Lazarus.', [I('aeinfinitybooster:infinity_card')], [XP(1000), TAB('apotheosis'), STG('cap8_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('controlador', [
        ('energia', 'Network power', 'Energy acceptor and energy cells.', [I('ae2:energy_acceptor'), I('ae2:energy_cell'), I('ae2:dense_energy_cell')], [XP(100)], {}),
        ('cabos', 'Cables', 'Fluix glass cables and smart cables.', [I('ae2:fluix_glass_cable', 32), I('ae2:fluix_smart_cable', 16)], [XP(60)], {}),
        ('barramentos', 'Buses', 'Import, export and storage buses.', [I('ae2:import_bus'), I('ae2:export_bus'), I('ae2:storage_bus')], [XP(100)], {}),
        ('interface', 'Interface', 'ME interface and level emitter.', [I('ae2:interface'), I('ae2:level_emitter')], [XP(80)], {}),
        ('semfio', 'Wireless', 'Wireless access point and wireless terminal.', [I('ae2:wireless_access_point'), I('ae2:wireless_terminal')], [XP(150)], {}),
        ('celula64', '64k cell', 'A 64k cell. The 64k and 256k components take 2 engineering processors each.', [I('ae2:item_storage_cell_64k')], [XP(200)], {'dep': ['celulas']}),
    ]),
    ('semfio', [
        ('refil', 'Automatic refill', 'Ammo Refill Card: an upgrade for the Wireless Terminal (and the Wireless Crafting Terminal). With the terminal in your inventory and in range of the access point, it refills the Ammo Boxes in your inventory with ammo from the ME network. Shift + right-click with the terminal opens the settings: which boxes, when to refill, up to how much, the network reserve, the calibers and the warning or autocrafting when ammo runs out.', [I('kubejs:ammo_refill_card')], [XP(200)], {'opcional': True}),
        ('universal', 'Universal terminal', 'AE2WTLib: combine the Wireless Crafting Terminal with a Wireless Pattern Encoding or Pattern Access Terminal at the crafting table and they become the Wireless Universal Terminal, every wireless terminal in one item (switch with the button on the screen). It takes the Ammo Refill Card and the Quantum Bridge Card (infinite range through a Quantum Network Bridge) and goes in the Curio slot of your inventory.', [I('ae2wtlib:wireless_universal_terminal')], [XP(250)], {'opcional': True}),
    ]),
    ('prensas', [
        ('slicer', 'Circuit Slicer', 'ExtendedAE: the Circuit Slicer cuts blocks straight into printed circuits, with 100 mB of water per cut (block of diamond = 9 engineering, gold = 9 logic, silicon = 9 silicon, certus = 4 calculation), much faster than the Inscriber. The recipe uses up the 4 presses: copy them first in the Inscriber (press + block of iron). Processors are still assembled in the Inscriber. Connect it to the ME network through the faces with a port.', [I('expatternprovider:circuit_cutter')], [XP(250)], {'opcional': True, 'dep': ['processadores']}),
    ]),
    ('montadora', [
        ('expattern', 'ExtendedAE', 'Extended pattern provider and interface.', [I('expatternprovider:ex_pattern_provider'), I('expatternprovider:ex_interface')], [XP(200)], {}),
        ('exassembler', 'Extended assembler', 'Extended molecular assembler and drive.', [I('expatternprovider:ex_molecular_assembler'), I('expatternprovider:ex_drive')], [XP(200)], {'opcional': True}),
        ('quimico', 'Chemicals in the network', 'Applied Mekanistics: a 1k chemical cell.', [I('appmek:chemical_storage_cell_1k')], [XP(150)], {}),
        ('dimensao', 'Dimension card', 'A network across dimensions.', [I('aeinfinitybooster:dimension_card')], [XP(600), TAB('apotheosis')], {'opcional': True, 'dep': ['final']}),
    ]),
])


# ---------------- 9. Projeto Lázaro (pesquisa da cura)
AMOSTRAS = [('rastejante', 'Crawler', 'mutantszombies:crawler', 'Crawlers'),
            ('cuspidor', 'Spitter', 'mutantszombies:spitter', 'Spitters'),
            ('bolhoso', 'Blister', 'mutantszombies:blister_zombie', 'Blister zombies'),
            ('cabeca_partida', 'Split Head', 'mutantszombies:split_head_zombie', 'Split head zombies'),
            ('brutamontes', 'Brute', 'mutantszombies:zombie_brute', 'Zombie brutes (25-60%)'),
            ('gigante', 'Giant Mutant', 'mutantmonsters:mutant_zombie', 'Mutant Zombies and Rotten Mutants (60-100%)')]
cap('projeto_lazaro', '9 · Project Lazarus', 'kubejs:antigeno_lazaro', 'campanha', 'Researching the cure: samples, vaccine and the Laboratory Zero signal', [
    ('a_rede/final', [
        ('inicio', 'Project Lazarus', 'Laboratory and network ready. The mutants carry the answer in their own tissue: collect a sample from each class, crack the virus with Mekanism and follow the signal to the laboratory where it all began.', [S('lazaro_liberado', 'Chapters 7 and 8 completed')], [XP(500), IT('kubejs:kit_coleta')], {'forma': 'gear', 'tamanho': 1.5, 'dep': ['laboratorio/final']}),
        ('kit', 'Sampling Kit', 'With the Sampling Kit in your inventory, mutants you kill can leave a tissue sample (uses 1 durability). Recipe: HDPE sheets, shears, 2 vials and a basic circuit.', [I('kubejs:kit_coleta')], [XP(100)], {}),
        ('painel', 'Sample Panel', 'Create mixer (basin, no heat): 2 samples of each of the 6 classes + 1 HDPE sheet + 2 glass bottles. You can automate it with funnels or AE2 processing patterns.', [I('kubejs:painel_amostras')], [XP(300), TAB('lazaro')], {'dep': ['amostra_' + a[0] for a in AMOSTRAS]}),
        ('soro', 'Raw Serum', 'Chemical Injection Chamber: Sample Panel + hydrogen chloride = 4 Raw Serum. Hydrogen chloride: Chemical Infuser with hydrogen + chlorine; both come from the Electrolytic Separator (water gives hydrogen and oxygen; brine from the Thermal Evaporation Plant gives chlorine and sodium).', [I('kubejs:soro_bruto', 4)], [XP(300)], {}),
        ('antigeno', 'Lazarus Antigen', 'Pressurized Reaction Chamber: Raw Serum + water + oxygen = Antigen (with hydrogen left over).', [I('kubejs:antigeno_lazaro', 2)], [XP(400)], {}),
        ('vacina', 'Prototype Vaccine', 'Combiner: Antigen + 2 vials = 2 Vaccines. Right-click with the vaccine: it cures the infection from The Hordes and gives 20 minutes of immunity.', [I('kubejs:vacina_prototipo', 2)], [XP(500), TAB('lazaro')], {}),
        ('dose', 'First dose', 'Use a vaccine (right-click).', [S('vacina_usada', 'Use a Prototype Vaccine')], [XP(100), IT('kubejs:vacina_prototipo', 2)], {}),
        ('sinal', 'Triangulation', 'With 3 radio towers activated (chapter 1: Use 3 radio panels) the signals cross at one point: the laboratory where the virus was born. Completing this quest gives you the signal compass.', [S('torre_3', 'Use 3 radio panels')], [XP(500), STG('lab_sinal')], {'dep': ['vacina']}),
        ('coordenadas', 'The Laboratory Zero signal', 'The signal compass points to Laboratory Zero (between 3,500 and 4,000 blocks from spawn: bring a plane and fuel). Bring tier 4 guns, plenty of ammo, vaccines and blocks.', [S('lab_coordenadas', 'Receive the coordinates')], [XP(1000), TAB('lazaro'), STG('cap9_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('kit', [
        ('amostra_' + a[0], 'Sample: ' + a[1], '%s. They can leave a sample while the kit is in your inventory. The Panel takes 2 of each.' % a[3], [I('kubejs:amostra_' + a[0], 2)], [XP(120 if i < 4 else 250)] + ([TAB('lazaro')] if i >= 4 else []), {}) for i, a in enumerate(AMOSTRAS)
    ]),
    ('vacina', [
        ('vacinas', 'Vaccines at scale', 'Automate the chain (AE2 processing patterns in the Mekanism machines).', [I('kubejs:vacina_prototipo', 16)], [XP(400), TAB('lazaro')], {'opcional': True}),
        ('antigenos', 'Automated antigen', '64 antigens: the Cure synthesis will take 128.', [I('kubejs:antigeno_lazaro', 64)], [XP(600), TAB('laboratorio')], {'opcional': True}),
        ('caca', 'Brute hunt', 'Mutant brutes give samples more often.', [K('mutantszombies:mutant_brute', 10)], [XP(400), TAB('apotheosis')], {'opcional': True}),
    ]),
])

# ---------------- 10. Paciente Zero (final)
cap('paciente_zero', '10 · Patient Zero', 'kubejs:amostra_mae', 'campanha', 'Laboratory Zero, the boss, the Definitive Cure and the Last Dawn', [
    ('projeto_lazaro/coordenadas', [
        ('chegada', 'Laboratory Zero', 'Follow the signal compass. The laboratory appears when you get about 50 blocks from it.', [S('lab_chegou', 'Reach Laboratory Zero')], [XP(500), TAB('lazaro')], {'forma': 'gear', 'tamanho': 1.5}),
        ('arena', 'The broken tank', 'Enter the laboratory: Patient Zero wakes up when someone gets close to the containment tank in the center.', [S('lab_arena', 'Enter the arena')], [XP(200)], {}),
        ('chefe', 'Patient Zero', 'Very high fixed health and a cap on damage per hit and per second: tier 4 guns and patience. Phase 1: calls crawlers and spitters. Phase 2 (2/3 of its health): it is immune until the 4 glowing pustules die, and it calls a wave. Phase 3 (1/3): rage, faster and stronger, and every hit infects you (bring vaccines!). If you run away, its health does not come back.', [S('paciente_zero', 'Defeat Patient Zero')], [XP(3000), TAB('apotheosis'), TAB('apotheosis'), IT('apotheosis:mythic_material')], {'forma': 'hexagon', 'tamanho': 2.0}),
        ('mae', 'Mother Sample', 'The original strain. It is a catalyst: the Viral Culture and Definitive Cure recipes do not consume it. Lost it? Rematch: one day after its last death, crouch in the center of the arena.', [I('kubejs:amostra_mae')], [XP(300)], {}),
        ('cultura', 'Viral Culture', 'Mother Sample + 7 rotten flesh + Mutant Core = 4 cultures. Chemical Injection Chamber: culture + hydrogen chloride = 2 Raw Serum.', [I('kubejs:cultura_viral', 16)], [XP(400)], {}),
        ('cura', 'Definitive Cure', 'Mother Sample + 4 Antigens + 2 HDPE sheets + 2 elite circuits = 4 doses. One dose cures you and gives 2 days of immunity.', [I('kubejs:cura_definitiva', 4)], [XP(600), TAB('lazaro')], {}),
        ('sintese', 'Synthesis at scale', '128 doses (32 crafts: 128 antigens and 64 elite circuits). Use AE2 autocrafting: a crafting pattern with the Mother Sample (the Molecular Assembler returns it to the network) and processing patterns for the serum and the antigen.', [I('kubejs:cura_definitiva', 128)], [XP(1500), IT('kubejs:sinalizador_amanhecer'), STG('cura_sintetizada')], {'forma': 'hexagon'}),
        ('noite1', 'The Last Dawn: 1st night', 'Use the Beacon at your base (right-click). For the next 3 nights in a row the broadcast draws the biggest horde (10 The Hordes waves of 30 zombies + giant mutants per night). Stay within 128 blocks of the base, online and alive all night long: if you fall, the count goes back to zero on the next night. You can\'t sleep.', [S('amanhecer_1', 'Survive the 1st night')], [XP(1000)], {}),
        ('noite2', 'The Last Dawn: 2nd night', 'One more night.', [S('amanhecer_2', 'Survive the 2nd night')], [XP(1500)], {}),
        ('final', 'The Last Dawn', 'The third morning. The formula is on the air: permanent immunity to the infection, the [Lazarus] title, the trophy and the Tier 6 Protocol.', [S('amanhecer_ok', 'Survive the 3 nights')], [XP(5000), TAB('apotheosis'), STG('cap10_ok')], {'forma': 'gear', 'tamanho': 2.0}),
        ('ngplus', 'Tier 6 (NG+)', 'Optional: crouch and click with the Tier 6 Protocol to turn on NG+ for the world. Apotheosis tier 6 (luck +10), zombies with +40% health and +20% damage on top of the curve, elites at 40% (20% tier 5). There is no going back.', [S('ng_plus', 'Turn on NG+')], [XP(500)], {'opcional': True}),
    ]),
])

# ---------------- Referência
cap('referencia', 'Survival Manual', 'minecraft:book', 'referencia', 'How the pack works (check them off for XP)', [
    (None, [
        ('dias', 'Days and hordes', 'A game day lasts 20 minutes (13 if you sleep at night). The horde comes every 7 days at midnight, grows by 8 zombies a week until day 125 and then by 4 a week up to 300 on day 370; never more than 250 alive at once. The panel on the right shows the day, the next horde, the zombie bonus and the world tier.', [C('Read')], [XP(20)], {}),
        ('curva', 'Difficulty', 'Every zombie that spawns gains health, damage and armor from the day: until day 150, +10% health and +5% damage every 10 days; after that, +4% and +2% every 10 days until day 400 (+250% health, +125% damage, +12 armor). Champions elites get more common and stronger with the days (up to 30% on day 300). Floor per chapter: after chapter 2, zombies spawn at least as strong as on day 20; 3 = day 40, 5 = 80, 7 = 130, 8 = 170, 9 = 200, 10 = 250.', [C('Read')], [XP(20)], {}),
        ('tier', 'World tier', 'The Apotheosis tier (luck for affixes, gems and bosses) is the higher of the tier from the days (30, 90, 180, 300) and the tier from this book (chapters 3, 5, 7 and 8 completed by any player). If you rush the tech, you face a high tier sooner.', [C('Read')], [XP(20)], {}),
        ('armas', 'Gun tiers', 'T1 Create (iron, brass) · T2 TFMG (steel, mechanisms) · T3 Immersive Engineering (plates, components, barrel) · T4 Mekanism (alloys, circuits) + Mutant Core. T2-T4 use a Gunsmith Kit, which needs the Blueprint of that tier.', [C('Read')], [XP(20)], {}),
        ('projetos', 'Blueprints', 'Blueprints are catalysts: you always get them back, in AE2 autocrafting too. Sources: quests, cleared buildings (30%), airdrops, Apotheosis bosses (100%) and minibosses (35%). Out of luck? Redraw one at the crafting table (book and quill + materials of the tier) or copy it (Blueprint + paper + ink + pencil = 2).', [C('Read')], [XP(20)], {}),
        ('mobs', 'Zombies only', 'In the Overworld there are only zombies and mutants. Any other hostile mob (from a structure, a spawner or another mod) is removed as it enters the world. Mutants start on day 20; big mutants on day 42; on days 120 and 200 the nights get worse.', [C('Read')], [XP(20)], {}),
        ('clima', 'Weather and seasons', 'Each season lasts 21 days: three hordes. It changes the temperature and the harvest. Rain soaks and chills you, but zombies hear 25% less, and 45% less in a thunderstorm. In winter it snows. Tornadoes are rare and do not rip up blocks.', [C('Read')], [XP(20)], {}),
        ('furtividade', 'Noise and light', 'Zombies hear and see (Mob Senses): a shot without a suppressor can be heard 64 blocks away, an explosion 48, breaking a block 18; a torch in your hand and bright places give you away from afar; crouching in the dark you almost vanish. With the Caution Charm on your belt (chapter 2), hold N to see your noise and your light.', [C('Read')], [XP(20)], {}),
    ]),
])

# ---------------- Mineração infinita (CobbleGen + Create; tabela em docs/COBBLEGEN.md, gerada por scripts/gen_cobblegen.py)
OPC = {'opcional': True}
cap('mineracao_infinita', 'Infinite Mining', 'create:crushing_wheel', 'referencia', 'Optional: stone generator + crushing wheels + washing = endless materials', [
    ('engrenagens/ventilador', [
        ('gerador', 'Stone generator', 'Lava + water make cobblestone; a mechanical drill breaks it on its own. The block UNDER the generated block is the "modifier" (CobbleGen): it changes what comes out. No modifier: only cobblestone. JEI shows every generator.', [I('minecraft:cobblestone', 256)], [XP(60)], dict(OPC, forma='gear', tamanho=1.25)),
        ('lavagem', 'Bulk washing', 'Cobblestone in the millstone or the crushing wheels becomes gravel; gravel passing in front of a fan that blows through water (Bulk Washing) gives flint and iron nuggets. Crushed gravel becomes sand, and washed sand gives clay.', [I('minecraft:iron_nugget', 64), I('minecraft:clay_ball', 16)], [XP(80)], OPC),
        ('t1', 'Modifier: block of iron', 'Block of iron underneath: the generator also gives andesite, diorite, granite and tuff. Tuff in the crushing wheels gives iron, copper, zinc and gold nuggets; diorite gives quartz; granite becomes red sand, and washed red sand gives gold.', [I('minecraft:tuff', 64), I('minecraft:granite', 64)], [XP(100)], OPC),
        ('t2', 'Modifier: block of brass', 'Block of brass underneath: + deepslate. Deepslate in the crushing wheels = Deep Gravel; washed, it gives redstone, coal, lapis and crushed iron, copper and zinc ore.', [I('kubejs:cascalho_profundo', 64)], [XP(150)], dict(OPC, dep=['engrenagens/latao'])),
        ('t3', 'Modifier: block of steel (TFMG)', 'TFMG block of steel underneath: + calcite. Calcite in the crushing wheels = Limestone Dust; washed, it gives crushed bauxite, lead, nickel, aluminum and lithium.', [I('kubejs:po_calcario', 64)], [XP(200)], dict(OPC, dep=['aco_petroleo/aco'])),
        ('t4', 'Modifier: block of steel (IE)', 'Immersive Engineering block of steel underneath: + blackstone. Blackstone in the crushing wheels = Black Sand; washed, it gives glowstone, certus, quartz and crushed tin, silver and gold.', [I('kubejs:areia_negra', 64)], [XP(250)], dict(OPC, dep=['engenharia_guerra/chapas'])),
        ('t5', 'Modifier: block of osmium', 'Block of osmium underneath: + pale stone. Pale stone in the crushing wheels = Pale Stone Dust; washed, it gives crushed osmium and uranium, lapis, certus and, very rarely, diamond and emerald.', [I('kubejs:po_do_fim', 64)], [XP(300)], dict(OPC, dep=['laboratorio/osmio'])),
        ('sem_fim', 'Endless mine', 'A diamond out of the washing. From now on, your base never has to go out mining again.', [I('minecraft:diamond')], [XP(500), TAB('industria')], dict(OPC, forma='hexagon', tamanho=1.25)),
    ]),
    ('lavagem', [
        ('basalto', 'Basaltic ash', 'Basalt generator: lava touching blue ice, with dark soil underneath (or the modifier of the tier instead of the dark soil). Basalt in the crushing wheels = Basaltic Ash; washed, it gives TFMG sulfur and nitrate (gunpowder) and coal.', [I('kubejs:cinza_basaltica', 64)], [XP(120)], OPC),
        ('lavagem2', 'Second washing', 'Crushed ore washed again becomes nuggets; it can also go in the furnace or in Mekanism.', [I('create:crushed_raw_iron', 16)], [XP(80)], OPC),
    ]),
])

# ------------------------------------------------------------------ validação dos IDs
def valida():
    conhecidos = set()
    if os.path.exists(ids_json):
        d = json.load(open(ids_json, encoding='utf-8'))
        conhecidos = set(d['items'])
        ents = set(d['entities'])
    else:
        print('aviso: %s não existe; IDs não validados (rode tools/ids_index.py)' % ids_json)
        return
    kube = set()
    for f in os.listdir(os.path.join(ROOT, 'pack', 'kubejs', 'startup_scripts')):
        t = open(os.path.join(ROOT, 'pack', 'kubejs', 'startup_scripts', f), encoding='utf-8').read()
        kube |= {'kubejs:' + x for x in re.findall(r"event\.create(?:Custom)?\('([a-z0-9_]+)'", t)}
        kube |= {'kubejs:projeto_' + x for x in re.findall(r"\bP\('([a-z0-9_]+)'", t)}
        kube |= {'kubejs:kit_armeiro_t' + x for x in re.findall(r"\bK\((\d)", t)}
        kube |= {'kubejs:amostra_' + x for x in re.findall(r"\bA\('([a-z0-9_]+)'", t)}
        kube |= {'kubejs:' + x for x in re.findall(r"\bS\('([a-z0-9_]+)'", t)}
        kube |= {'kubejs:' + x for x in re.findall(r"\bV\('([a-z0-9_]+)'", t)}
        kube |= {'kubejs:' + x for x in re.findall(r'R\("(ammo_matrix_recipe_[a-z0-9_]+)"', t)}
    kube.add('kubejs:ammo_matrix')
    faltando = sorted(i for i in USADOS if not i.startswith('minecraft:') and i not in conhecidos and i not in kube)
    if faltando:
        sys.exit('gen_quests: itens inexistentes: ' + ', '.join(faltando))
    faltando = sorted(e for e in ENTIDADES_USADAS if not e.startswith('minecraft:') and e not in ents)
    if faltando:
        sys.exit('gen_quests: entidades inexistentes: ' + ', '.join(faltando))


# ------------------------------------------------------------------ escrita
def main():
    qdir = os.path.join(out, 'chapters')
    os.makedirs(qdir, exist_ok=True)
    for f in os.listdir(qdir):
        if f.endswith('.snbt') and f not in ('historia.snbt', 'secundarias.snbt'):      # esse sai de scripts/historia/genera.js
            os.remove(os.path.join(qdir, f))
    rdir = os.path.join(out, 'reward_tables')
    os.makedirs(rdir, exist_ok=True)
    for f in os.listdir(rdir):
        if f.endswith('.snbt'):
            os.remove(os.path.join(rdir, f))

    open(os.path.join(out, 'data.snbt'), 'w', encoding='utf-8', newline='\n').write('''{
	default_autoclaim_rewards: "disabled"
	default_consume_items: false
	default_quest_disable_jei: false
	default_quest_shape: "circle"
	default_reward_team: false
	detection_delay: 20
	disable_gui: false
	drop_book_on_death: false
	drop_loot_crates: false
	emergency_items_cooldown: 300
	grid_scale: 0.5d
	hide_excluded_quests: false
	id: "%s"
	lock_message: ""
	pause_game: false
	progression_mode: "linear"
	show_lock_icons: true
	title: "Apocalypse Survival"
	version: 13
}
''' % qid("file"))
    grupos = [('campanha', 'Campaign: Project Lazarus'), ('referencia', 'Reference')]
    open(os.path.join(out, 'chapter_groups.snbt'), 'w', encoding='utf-8', newline='\n').write(
        '{\n\tchapter_groups: [\n\t\t{ id: "5E7E57A9C41D2068", title: "Story" }\n' + ''.join('\t\t{ id: "%s", title: "%s" }\n' % (qid('grupo/' + g), esc(t)) for g, t in grupos) + '\t]\n}\n')

    # tabelas de recompensa
    for i, (nome, (titulo, itens)) in enumerate(TABELAS.items()):
        linhas = []
        for item, n, peso in itens:
            cnt = ', count: %d' % n if n > 1 else ''
            w = ', weight: %.1ff' % peso if peso != 1 else ''
            linhas.append('\t\t{ item: %s%s%s }' % (item_snbt(item), cnt, w))
        tid = '%016X' % lid('tabela/' + nome)
        open(os.path.join(rdir, nome + '.snbt'), 'w', encoding='utf-8', newline='\n').write(
            '{\n\tid: "%s"\n\tloot_size: 1\n\torder_index: %d\n\trewards: [\n%s\n\t]\n\ttitle: "%s"\n}\n' % (tid, i, '\n'.join(linhas), esc(titulo)))

    # índice de chaves -> id
    chave_id = {}
    for fn, _, _, _, _, trilhas in CAPITULOS:
        for _, qs in trilhas:
            for q in qs:
                k = fn + '/' + q[0]
                if k in chave_id:
                    sys.exit('chave repetida: ' + k)
                chave_id[k] = qid('quest/' + k)

    def resolve(fn, ref):
        k = ref if '/' in ref else fn + '/' + ref
        if k not in chave_id:
            sys.exit('dependência desconhecida: %s (em %s)' % (ref, fn))
        return chave_id[k]

    resumo = []
    for idx, (fn, titulo, icone, grupo, subtitulo, trilhas) in enumerate(CAPITULOS):
        if icone in TACZ_NBT_ITEMS:
            sys.exit('ícone de capítulo %s precisa de NBT' % icone)
        USADOS.add(icone)
        blocos = []
        n_quests = 0
        n_opc = 0
        for li, (dep0, qs) in enumerate(trilhas):
            ant = ant_obr = None
            for j, (k, qt, desc, tasks, rewards, op) in enumerate(qs):
                key = fn + '/' + k
                deps = []
                # cada quest depende da anterior da trilha; uma obrigatória pula as opcionais (opcional não trava a campanha)
                anterior = ant if op.get('opcional') else ant_obr
                if anterior:
                    deps.append(anterior)
                elif dep0:
                    deps.append(resolve(fn, dep0))
                for d in op.get('dep', []):
                    deps.append(resolve(fn, d))
                ts = ',\n\t\t\t'.join(task_snbt(t, qid(key + '/t%d' % i)) for i, t in enumerate(tasks))
                rs = '\n\t\t\t\t'.join(reward_snbt(r, qid(key + '/r%d' % i)) for i, r in enumerate(rewards))
                linhas = []
                if deps:
                    linhas.append('dependencies: [%s]' % ', '.join('"%s"' % d for d in dict.fromkeys(deps)))
                if op.get('qualquer'):
                    linhas.append('dependency_requirement: "one_completed"')
                linhas.append('description: [%s]' % ', '.join('"%s"' % esc(d) for d in ([desc] if isinstance(desc, str) else desc)))
                if op.get('icone'):
                    USADOS.add(op['icone'])
                    linhas.append('icon: "%s"' % op['icone'])
                linhas.append('id: "%s"' % chave_id[key])
                if op.get('opcional'):
                    linhas.append('optional: true')
                if rewards:
                    linhas.append('rewards: [\n\t\t\t\t%s\n\t\t\t]' % rs)
                if op.get('forma'):
                    linhas.append('shape: "%s"' % op['forma'])
                if op.get('tamanho'):
                    linhas.append('size: %.1fd' % op['tamanho'])
                linhas.append('tasks: [%s]' % ts)
                linhas.append('title: "%s"' % esc(qt))
                x, y = op.get('pos', (j * 1.5, li * 1.5))
                linhas.append('x: %.1fd' % x)
                linhas.append('y: %.1fd' % y)
                blocos.append('\t\t{\n\t\t\t' + '\n\t\t\t'.join(linhas) + '\n\t\t}')
                ant = chave_id[key]
                if not op.get('opcional'):
                    ant_obr = ant
                n_quests += 1
                n_opc += 1 if op.get('opcional') else 0
        open(os.path.join(qdir, fn + '.snbt'), 'w', encoding='utf-8', newline='\n').write(f'''{{
	default_hide_dependency_lines: false
	default_quest_shape: ""
	filename: "{fn}"
	group: "{qid('grupo/' + grupo)}"
	icon: "{icone}"
	id: "{qid("chapter/" + fn)}"
	order_index: {idx}
	quest_links: [ ]
	quests: [
{chr(10).join(blocos)}
	]
	subtitle: ["{esc(subtitulo)}"]
	title: "{esc(titulo)}"
}}
''')
        resumo.append((titulo, n_quests, n_opc))
    valida()
    total = sum(r[1] for r in resumo)
    for t, n, o in resumo:
        print('%-32s %3d quests (%d opcionais)' % (t, n, o))
    print('total: %d quests | stages usados: %s' % (total, ' '.join(sorted(STAGES_USADOS))))


main()
