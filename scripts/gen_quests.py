# Gera o livro do FTB Quests (SNBT) em pack/config/ftbquests/quests. IDs determinísticos (sha1 da chave da quest).
#
# Uso:  python -I scripts/gen_quests.py pack/config/ftbquests/quests [tools/ids.json]
#
# 26.12.5.0: campanha "Projeto Lázaro" (capítulos 0-8) + capítulo de referência. O conteúdo fica nas tabelas
# abaixo (CAPITULOS); o gerador cuida de IDs, dependências, posições, recompensas e validação dos IDs de item.
# Capítulos 9-10 (Projeto Lázaro / Paciente Zero, feature/boss-final): presos ao stage "lazaro_liberado"
# (progressao.js) e às torres (stage torre_3); a lógica do chefe e do Último Amanhecer fica em lazaro.js.
#
# Tarefas:   I(item, n)  K(entidade, n)  S(stage, rótulo)  C()  ST(estrutura)  STAT(stat, n)
# Recompensas: XP(n)  IT(item, n)  TAB(tabela)  STG(stage)
# Um item é "mod:id" ou dict {id, tag (SNBT), match_nbt}. Itens do TaCZ precisam do NBT (TACZ_GUN / AMMO).
import hashlib, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = sys.argv[1]
ids_json = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'tools', 'ids.json')


def qid(s):
    return hashlib.sha1(s.encode()).hexdigest()[:16].upper()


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


# ------------------------------------------------------------------ tarefas e recompensas
def I(item, n=1): return ('item', item, n)
def K(ent, n=1): return ('kill', ent, n)
def S(stage, rotulo=None): return ('stage', stage, rotulo)
def C(): return ('check',)
def ST(struct): return ('structure', struct)
def STAT(stat, n): return ('stat', stat, n)
def XP(n): return ('xp', n)
def IT(item, n=1): return ('ritem', item, n)
def TAB(nome): return ('table', nome)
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
        return f'{{\n\t\t\t\tid: "{tid}"\n\t\t\t\ttype: "checkmark"\n\t\t\t}}'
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
    if k == 'rstage':
        return f'{{ id: "{rid}", stage: "{r[1]}", type: "gamestage" }}'
    sys.exit('recompensa desconhecida %r' % (r,))


STAGES_USADOS = set()
ENTIDADES_USADAS = set()

# ------------------------------------------------------------------ tabelas de recompensa (sorteio de 1 item)
TABELAS = {
    'sobrevivencia': ('Suprimentos de sobrevivência', [
        ('minecraft:bread', 8, 4), ('minecraft:cooked_beef', 6, 3), ('legendarysurvivaloverhaul:purified_water_bottle', 4, 4),
        ('legendarysurvivaloverhaul:bandage', 4, 3), ('legendarysurvivaloverhaul:plaster', 2, 2),
        ('legendarysurvivaloverhaul:healing_herbs', 4, 2), ('minecraft:torch', 32, 2), ('minecraft:arrow', 32, 1)]),
    'municao_leve': ('Caixa de munição leve', [
        (AMMO('tacz:9mm'), 40, 4), (AMMO('tacz:45acp'), 30, 3), (AMMO('tacz:12g'), 16, 3), (AMMO('tacz:357mag'), 16, 1),
        (AMMO('tacz:556x45'), 30, 1)]),
    'oficina': ('Caixa da oficina', [
        ('minecraft:iron_ingot', 16, 4), ('create:andesite_alloy', 12, 3), ('create:brass_ingot', 6, 3),
        ('create:zinc_ingot', 12, 2), ('minecraft:copper_ingot', 24, 2), ('create:precision_mechanism', 1, 1),
        ('create:electron_tube', 4, 2)]),
    'industria': ('Caixa industrial', [
        ('tfmg:steel_ingot', 8, 4), ('immersiveengineering:component_steel', 4, 3), ('immersiveengineering:plate_steel', 6, 3),
        ('immersiveengineering:component_electronic', 2, 2), ('tfmg:coal_coke', 16, 2), ('tfmg:steel_mechanism', 1, 2),
        (AMMO('tacz:308'), 20, 1), (AMMO('tacz:762x39'), 30, 1)]),
    'laboratorio': ('Caixa do laboratório', [
        ('mekanism:alloy_infused', 4, 4), ('mekanism:basic_control_circuit', 4, 3), ('mekanism:ingot_osmium', 16, 3),
        ('mekanism:upgrade_speed', 1, 2), ('mekanism:upgrade_energy', 1, 2), ('mekanism:alloy_reinforced', 2, 1),
        ('kubejs:nucleo_mutante', 1, 1)]),
    'apotheosis': ('Relicário', [
        ('apotheosis:common_material', 8, 4), ('apotheosis:uncommon_material', 4, 3), ('apotheosis:rare_material', 2, 2),
        ('apotheosis:gem_dust', 8, 3), ('apotheosis:sigil_of_socketing', 1, 2), ('apotheosis:sigil_of_enhancement', 1, 1),
        ('apotheosis:epic_material', 1, 1)]),
    'projetos': ('Planta aleatória', [
        ('kubejs:projeto_armas_t2', 1, 3), ('kubejs:projeto_refinaria', 1, 2), ('kubejs:projeto_alto_forno', 1, 2),
        ('kubejs:projeto_armas_t3', 1, 2), ('kubejs:projeto_mekanism', 1, 1), ('kubejs:projeto_rede_me', 1, 1),
        ('kubejs:projeto_armas_t4', 1, 1), ('kubejs:projeto_escavadeira', 1, 1), ('kubejs:projeto_oficina', 1, 1),
        ('kubejs:projeto_reforcador', 1, 1), ('kubejs:projeto_torre', 1, 2)]),
    'lazaro': ('Suprimentos do Projeto Lázaro', [
        ('kubejs:vacina_prototipo', 2, 3), ('kubejs:antigeno_lazaro', 4, 3), ('mekanism:hdpe_sheet', 8, 2),
        ('mekanism:elite_control_circuit', 2, 2), ('kubejs:nucleo_mutante', 2, 2), ('legendarysurvivaloverhaul:medkit', 2, 2),
        ('apotheosis:epic_material', 1, 1)]),
}

# ------------------------------------------------------------------ campanha
# Cada capítulo: (arquivo, título, ícone, grupo, subtítulo, trilhas). Cada trilha: (dependência da 1ª quest | None,
# [quests]). Quest: (chave, título, descrição, [tarefas], [recompensas], {opções}). As quests de uma trilha
# dependem da anterior; "dep" nas opções acrescenta dependências ("cap/chave" para outro capítulo).
# Opções: dep, opcional, forma, tamanho, qualquer (dependency_requirement one_completed).

CAPITULOS = []


def cap(fn, titulo, icone, grupo, subtitulo, trilhas):
    CAPITULOS.append((fn, titulo, icone, grupo, subtitulo, trilhas))


AMMO_BOX = AMMO_BOX_ANY()
GUN_T1 = TACZ_GUN('tacz:glock_17')
GUN_T2 = TACZ_GUN('tacz:ak47', 'AUTO')
GUN_T3 = TACZ_GUN('tacz:m700', 'BOLT')
GUN_T4 = TACZ_GUN('tacz:m95', 'BOLT')

# ---------------- 0. Dia Zero
cap('dia_zero', '0 · Dia Zero', 'minecraft:crafting_table', 'campanha', 'Sobreviver à primeira semana', [
    (None, [
        ('inicio', 'O fim do mundo', 'O mundo acabou e você ainda está de pé. Os dias passam rápido: a primeira horda chega na noite do dia 7, e a cada 7 dias vem outra, maior. Este livro é o seu plano de sobrevivência — e, no fim, o caminho para a cura.', [C()], [IT('minecraft:bread', 6), IT('minecraft:torch', 16)], {'forma': 'gear', 'tamanho': 1.5}),
        ('bancada', 'Primeiros passos', 'Monte uma bancada.', [I('minecraft:crafting_table')], [XP(10)], {}),
        ('pedra', 'Ferramentas de pedra', 'Machado e picareta de pedra.', [I('minecraft:stone_pickaxe'), I('minecraft:stone_axe')], [XP(20)], {}),
        ('ferro', 'Ferro', 'Ferro é tudo: ferramentas, armadura, as primeiras máquinas e as armas tier 1.', [I('minecraft:iron_ingot', 12)], [XP(30), TAB('sobrevivencia')], {}),
        ('ferramentas', 'Ferramentas de ferro', 'Picareta e espada de ferro.', [I('minecraft:iron_pickaxe'), I('minecraft:iron_sword')], [XP(30)], {}),
        ('armadura', 'Armadura de ferro', 'Peitoral e capacete de ferro: os zumbis batem cada vez mais forte com os dias.', [I('minecraft:iron_chestplate'), I('minecraft:iron_helmet')], [XP(40)], {}),
        ('escudo', 'Defesa básica', 'Um escudo segura a primeira horda. Não dá para dormir durante a horda!', [I('minecraft:shield')], [XP(30)], {}),
        ('horda1', 'Sobreviva à primeira horda', 'Aguente a noite do dia 7. A tarefa completa quando amanhece o dia 8 com você no mundo.', [S('dia_8', 'Chegar ao dia 8')], [XP(150), TAB('municao_leve'), STG('cap0_ok')], {'forma': 'hexagon', 'tamanho': 1.5, 'dep': ['abrigo', 'bandagem', 'agua']}),
    ]),
    ('inicio', [
        ('cantil', 'Cantil', 'A sede mata mais rápido que a fome. Faça um cantil (Legendary Survival Overhaul).', [I('legendarysurvivaloverhaul:canteen')], [XP(20)], {}),
        ('agua', 'Água purificada', 'Água crua dá doença. Ferva garrafas de água na fornalha ou na fogueira para purificar.', [I('legendarysurvivaloverhaul:purified_water_bottle', 4)], [XP(30), IT('legendarysurvivaloverhaul:purified_water_bottle', 4)], {}),
        ('comida', 'Comida de verdade', 'Pão: a base de uma fazenda.', [I('minecraft:bread', 8)], [XP(20)], {}),
        ('purificador', 'Purificador de água', 'O purificador do LSO limpa a água sem precisar de fornalha.', [I('legendarysurvivaloverhaul:water_purifier')], [XP(50)], {'opcional': True}),
    ]),
    ('inicio', [
        ('bandagem', 'Bandagem', 'O dano é localizado: cada parte do corpo tem a sua vida. Bandagens param o sangramento.', [I('legendarysurvivaloverhaul:bandage', 4)], [XP(20), IT('legendarysurvivaloverhaul:bandage', 2)], {}),
        ('tala', 'Tala', 'A tala (gesso) recupera membros quebrados.', [I('legendarysurvivaloverhaul:plaster', 2)], [XP(30)], {}),
        ('medkit', 'Kit médico', 'O kit médico cura bem mais de uma vez.', [I('legendarysurvivaloverhaul:medkit')], [XP(60)], {}),
        ('costura', 'Mesa de costura', 'Na mesa de costura dá para forrar a armadura contra frio e calor.', [I('legendarysurvivaloverhaul:sewing_table')], [XP(40)], {'opcional': True}),
    ]),
    ('ferro', [
        ('abrigo', 'Abrigo trancado', 'Porta de ferro e grades: zumbis quebram madeira.', [I('minecraft:iron_door'), I('minecraft:iron_bars', 16)], [XP(40)], {}),
        ('mochila', 'Mochila', 'Uma Sophisticated Backpack é obrigatória para as saídas de saque.', [I('sophisticatedbackpacks:backpack')], [XP(40), TAB('sobrevivencia')], {}),
        ('cama', 'Ponto de renascer', 'Coloque uma cama no abrigo e durma nela uma vez (fora de noite de horda). Marque quando fizer.', [C()], [XP(20)], {}),
    ]),
])

# ---------------- 1. Catadores
cap('catadores', '1 · Catadores', 'minecraft:compass', 'campanha', 'Exploração: cidades, prédios assombrados e rádio', [
    ('dia_zero/ferro', [
        ('cidade', 'Cidade em ruínas', 'Ache uma cidade do Lost Cities. Cidades têm loot, mas também muitos zumbis.', [S('cidade', 'Entrar numa cidade')], [XP(50), TAB('sobrevivencia')], {'forma': 'gear'}),
        ('saque', 'Saqueador', 'Abra 10 baús do Lootr (cada jogador tem o próprio loot em cada baú).', [STAT('lootr:looted_stat', 10)], [XP(60), TAB('oficina')], {}),
        ('saque2', 'Catador experiente', 'Abra 50 baús do Lootr.', [STAT('lootr:looted_stat', 50)], [XP(150), TAB('industria')], {}),
    ]),
    ('cidade', [
        ('predio1', 'Prédio assombrado', 'Alguns prédios estão infestados (Lost Souls). Entre, mate tudo até aparecer "prédio limpo". Cada prédio limpo tem 30% de chance de render um Projeto.', [S('predios_1', 'Limpar 1 prédio')], [XP(80), TAB('municao_leve')], {}),
        ('predio5', 'Faxina', 'Limpe 5 prédios assombrados.', [S('predios_5', 'Limpar 5 prédios')], [XP(150), TAB('projetos')], {}),
        ('predio15', 'Bairro limpo', 'Limpe 15 prédios assombrados.', [S('predios_15', 'Limpar 15 prédios')], [XP(300), TAB('apotheosis'), TAB('projetos')], {}),
        ('predio30', 'Cidade retomada', 'Limpe 30 prédios assombrados.', [S('predios_30', 'Limpar 30 prédios')], [XP(600), TAB('apotheosis'), TAB('projetos')], {'forma': 'hexagon'}),
    ]),
    ('cidade', [
        ('usina', 'Usina abandonada', 'Ache uma usina do Big Lost City.', [ST('big_lost_city:powerplant')], [XP(80), TAB('industria')], {}),
        ('arranha', 'Arranha-céu', 'Entre num arranha-céu do Big Lost City.', [ST('big_lost_city:tallskyscraper')], [XP(80), TAB('oficina')], {'opcional': True}),
        ('armazem', 'Armazém', 'Ache um armazém do Big Lost City.', [ST('big_lost_city:warehouse')], [XP(60), TAB('sobrevivencia')], {'opcional': True}),
        ('container', 'Contêiner de carga', 'Ache um contêiner de carga.', [ST('big_lost_city:bigshippingcontainer')], [XP(60), TAB('municao_leve')], {'opcional': True}),
    ]),
    ('cidade', [
        ('torre', 'Torre de rádio', 'Ache uma torre de rádio (Radio Towers). Há uma garantida perto do spawn.', [ST('radiotowers:radiotower')], [XP(60)], {}),
        ('radio1', 'Na escuta', 'Suba na torre e use o Radio Panel.', [S('torre_1', 'Usar um painel de rádio')], [XP(100), TAB('sobrevivencia')], {}),
        ('airdrop', 'Airdrop', 'Chame um airdrop pelo rádio e pegue a caixa. Airdrops podem trazer Projetos.', [S('airdrop_1', 'Um airdrop perto de você')], [XP(150), TAB('industria')], {}),
        ('radio3', 'Triangulação', 'Ative 3 torres de rádio diferentes. O sinal que você vai triangular mais tarde leva ao laboratório do Projeto Lázaro.', [S('torre_3', 'Usar 3 painéis de rádio')], [XP(400), TAB('projetos')], {'forma': 'hexagon'}),
    ]),
    ('cidade', [
        ('exp1000', 'Longe de casa', 'Vá a 1.000 blocos do spawn.', [S('expedicao_1000', '1.000 blocos do spawn')], [XP(100), TAB('sobrevivencia')], {}),
        ('projeto', 'Planta técnica', 'Projetos (blueprints) liberam as máquinas e as armas dos tiers 2-4. Vêm das quests, de prédios limpos, de airdrops, de bosses do Apotheosis — ou de redesenho na bancada. Tenha um Projeto qualquer no inventário.', [S('projeto_1', 'Ter um Projeto no inventário')], [XP(100)], {'dep': ['predio1']}),
    ]),
])

# ---------------- 2. Engrenagens (Create)
cap('engrenagens', '2 · Engrenagens', 'create:cogwheel', 'campanha', 'Create: as primeiras máquinas e as armas tier 1', [
    ('dia_zero/ferro', [
        ('liga', 'Liga de andesito', 'A base de toda a maquinaria do Create.', [I('create:andesite_alloy', 16)], [XP(30)], {'forma': 'gear'}),
        ('eixos', 'Eixos e engrenagens', 'Transmissão de força rotacional.', [I('create:shaft', 8), I('create:cogwheel', 8)], [XP(30)], {}),
        ('roda', 'Roda d\'água', 'Sua primeira fonte de força.', [I('create:water_wheel')], [XP(40)], {}),
        ('moinho', 'Moinho', 'O moinho mói minério e trigo.', [I('create:millstone')], [XP(40)], {}),
        ('prensa', 'Prensa mecânica', 'Chapas de metal e compactação.', [I('create:mechanical_press')], [XP(50)], {}),
        ('misturador', 'Misturador', 'Bacia + misturador mecânico: ligas e massas.', [I('create:basin'), I('create:mechanical_mixer')], [XP(50)], {}),
        ('latao', 'Latão', 'Cobre + zinco no misturador aquecido.', [I('create:brass_ingot', 16)], [XP(60), TAB('oficina')], {}),
        ('tubo', 'Válvula eletrônica', 'Válvulas eletrônicas para as máquinas de latão.', [I('create:electron_tube', 4)], [XP(50)], {}),
        ('precisao', 'Mecanismo de precisão', 'Montagem em sequência (deployer + prensa + serra).', [I('create:precision_mechanism', 2)], [XP(100)], {}),
        ('mesa', 'Mesa de armeiro', 'A Gun Smith Table exige latão e um mecanismo de precisão.', [I('tacz:gun_smith_table')], [XP(100)], {}),
        ('arma1', 'Armas tier 1', 'Tier 1 (pistolas, revólveres e espingardas simples): ferro + chapa de latão + liga de andesito. A tarefa aceita qualquer arma do TaCZ (o ícone é a Glock 17). Arma + poção na bancada = 12 tiros revestidos com o efeito.', [I(GUN_T1)], [XP(150), TAB('municao_leve'), IT('kubejs:projeto_armas_t2'), STG('cap2_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('eixos', [
        ('esteira', 'Esteiras', 'Esteiras e depósitos movem itens entre as máquinas.', [I('create:belt_connector', 8), I('create:depot', 2)], [XP(30)], {}),
        ('funil', 'Funis e calhas', 'Funis e calhas tiram e colocam itens.', [I('create:andesite_funnel', 4), I('create:chute', 2)], [XP(30)], {}),
        ('braco', 'Braço mecânico', 'O braço mecânico distribui itens sozinho.', [I('create:mechanical_arm')], [XP(80)], {'dep': ['precisao']}),
        ('tunel', 'Túnel de latão', 'Divide itens entre várias esteiras.', [I('create:brass_tunnel', 2)], [XP(40)], {'dep': ['latao']}),
    ]),
    ('roda', [
        ('colheita', 'Colheitadeira', 'Colheitadeira mecânica num contraption: a base da fazenda automática.', [I('create:mechanical_harvester', 2)], [XP(60)], {}),
        ('arado', 'Arado', 'Arado mecânico e deployer replantam sozinhos.', [I('create:mechanical_plough'), I('create:deployer')], [XP(60)], {}),
        ('agua_auto', 'Água automática', 'Misturador do Create: 250 mB de água + garrafa de vidro + carvão vegetal = água purificada (o carvão filtra). Automatize a água da base.', [I('legendarysurvivaloverhaul:purified_water_bottle', 32)], [XP(120), TAB('sobrevivencia')], {'dep': ['misturador']}),
    ]),
    ('prensa', [
        ('ventilador', 'Lavagem e defumação', 'Ventilador encapsulado: lava minério com água, cozinha com fogo.', [I('create:encased_fan', 2)], [XP(50)], {}),
        ('serra', 'Serra e broca', 'Serra e broca mecânicas para contraptions.', [I('create:mechanical_saw'), I('create:mechanical_drill')], [XP(50)], {}),
        ('bico', 'Bico e dreno', 'Encher e esvaziar itens com fluido.', [I('create:spout'), I('create:item_drain')], [XP(50)], {}),
        ('montador', 'Montador mecânico', 'Mechanical Crafters fazem receitas grandes sozinhos. Receita mais cara neste pack: válvulas + mecanismo de precisão + carcaça de latão = 2. A carcaça de latão pede chapa de latão (prensa), não lingote.', [I('create:mechanical_crafter', 9)], [XP(100)], {'dep': ['precisao']}),
    ]),
    ('latao', [
        ('alternador', 'Eletricidade', 'Create Crafts & Additions: o alternador transforma rotação em FE.', [I('createaddition:alternator')], [XP(80)], {}),
        ('motor', 'Motor elétrico', 'E o motor elétrico faz o caminho inverso.', [I('createaddition:electric_motor')], [XP(80)], {}),
        ('acumulador', 'Bateria', 'Acumulador modular para guardar energia.', [I('createaddition:modular_accumulator', 2)], [XP(60)], {'opcional': True}),
    ]),
    ('mesa', [
        ('estojo', 'Cápsulas automáticas', 'Create: TaCZ Automation faz estojos de munição nas máquinas do Create.', [I('createtaczauto:casing_9mm', 32)], [XP(80)], {}),
        ('municao', 'Munição em escala', 'Junte 128 balas de 9mm (Gun Smith Table ou automação).', [I(AMMO('tacz:9mm'), 128)], [XP(100), TAB('municao_leve')], {}),
        ('ammo_box', 'Recarga na bancada', 'Ammo Box (bancada: tábuas e ferro; ouro e diamante na mesa de ferreiro). Para encher: ponha a box e 1 ou mais pilhas de munição do mesmo calibre no 2x2 do inventário ou na mesa de trabalho e pegue a box. Box vazia pega o calibre das balas; o que não couber fica no slot. Ferro guarda 3 pilhas, ouro 6, diamante 9. A arma recarrega direto das boxes do inventário.', [I(AMMO_BOX)], [XP(60)], {}),
        ('ammo_storage', 'Ammo Storage', 'Iron Ammo Storage (8 blocos de ferro): guarda 27 tipos de munição e aceita funil e cano. Clique direito com a Ammo Box enche a box com o calibre dela; Shift + clique direito descarrega a box no bloco.', [I('tacz:ammo_storage')], [XP(60)], {'opcional': True}),
    ]),
    ('tubo', [
        ('amuleto', 'Amuleto de Alerta', 'Os zumbis ouvem e enxergam (Mob Senses): passos, tiros, portas e blocos quebrados fazem barulho; tocha na mão e lugares claros te entregam; agachado no escuro você some. O painel Caution / Noise / Light mostra o quanto você está chamando a atenção, mas ele não vem ligado: só aparece com o Amuleto de Alerta num slot de Amuleto do Curios (o pack tem 2; só 1 Amuleto de Alerta por jogador). Receita: 1 linha, 2 chapas de cobre, 1 válvula eletrônica e 1 redstone. Ele é um item do Apotheosis: na Mesa de Reforja ganha raridade e afixos (vida, armadura, velocidade, sorte, redução de dano, efeitos ao levar dano) e com o Sigilo de Socket aceita gemas.', [I('kubejs:amuleto_alerta')], [XP(60)], {}),
    ]),
])

# ---------------- 3. Aço e Petróleo (TFMG)
cap('aco_petroleo', '3 · Aço e Petróleo', 'tfmg:steel_ingot', 'campanha', 'The Factory Must Grow: aço, petróleo e motores', [
    ('engrenagens/arma1', [
        ('coque', 'Coque', 'Forno de coque do TFMG: carvão vira coque.', [I('tfmg:coal_coke', 16)], [XP(50)], {'forma': 'gear'}),
        ('tijolos', 'Tijolos refratários', 'Tijolos refratários para o alto-forno.', [I('tfmg:fireproof_bricks', 32)], [XP(50)], {}),
        ('altoforno', 'Alto-forno', 'Saída e escotilha do alto-forno do TFMG.', [I('tfmg:blast_furnace_output'), I('tfmg:blast_furnace_hatch')], [XP(80)], {}),
        ('aco', 'Aço', 'Aço do TFMG: munição pesada, máquinas e armas a partir do tier 2.', [I('tfmg:steel_ingot', 16)], [XP(120), TAB('industria')], {}),
        ('fundicao', 'Fundição', 'Bacia de fundição para moldar aço.', [I('tfmg:casting_basin')], [XP(60)], {}),
        ('mecanismo', 'Mecanismo de aço', 'Mecanismo de aço: peça das máquinas pesadas e das armas tier 2.', [I('tfmg:steel_mechanism', 2)], [XP(100)], {}),
        ('kit2', 'Kit de Armeiro T2', 'Projeto: Armas Tier 2 + aço + chapas de latão + liga de andesito na bancada = 2 kits. O Projeto não é gasto. Cada arma tier 2 gasta 1 kit na Gun Smith Table.', [I('kubejs:kit_armeiro_t2')], [XP(80)], {}),
        ('arma2', 'Armas tier 2', 'Tier 2 (submetralhadoras e fuzis de assalto leves): aço + mecanismo de aço + mecanismo de precisão + chapa de latão + Kit de Armeiro T2. A tarefa aceita qualquer arma (o ícone é a AK-47).', [I(GUN_T2)], [XP(250), TAB('industria'), IT('kubejs:projeto_alto_forno'), IT('kubejs:projeto_armas_t3'), STG('cap3_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('aco', [
        ('scanner', 'Prospecção', 'O scanner de superfície acha jazidas de petróleo.', [I('tfmg:surface_scanner')], [XP(60)], {}),
        ('bomba', 'Cavalo de pau', 'Base, manivela e martelo da bomba de petróleo.', [I('tfmg:pumpjack_base'), I('tfmg:pumpjack_crank'), I('tfmg:pumpjack_hammer')], [XP(120)], {}),
        ('cru', 'Petróleo cru', 'Um balde de petróleo cru.', [I('tfmg:crude_oil_bucket')], [XP(80), IT('kubejs:projeto_refinaria')], {}),
        ('torre', 'Refinaria', 'O controlador da torre de destilação pede o Projeto: Refinaria (não é gasto).', [I('tfmg:steel_distillation_controller'), I('tfmg:steel_distillation_output', 4)], [XP(200)], {}),
        ('combustiveis', 'Combustíveis', 'Gasolina, diesel e querosene: carros, geradores e aviões.', [I('tfmg:gasoline_bucket'), I('tfmg:diesel_bucket'), I('tfmg:kerosene_bucket')], [XP(150), TAB('industria'), IT('kubejs:projeto_oficina')], {}),
        ('plastico', 'Plástico', 'Chapas de plástico (nafta + GLP).', [I('tfmg:plastic_sheet', 8)], [XP(100)], {}),
    ]),
    ('aco', [
        ('motor', 'Motor a gasolina', 'Motor comum do TFMG: força rotacional a partir de combustível.', [I('tfmg:regular_engine')], [XP(100)], {'dep': ['combustiveis']}),
        ('radial', 'Motor radial', 'Mais força, mais consumo.', [I('tfmg:radial_engine')], [XP(100)], {'opcional': True}),
        ('turbina', 'Turbina', 'Motor de turbina a querosene.', [I('tfmg:turbine_engine')], [XP(150)], {'opcional': True}),
        ('gerador', 'Gerador elétrico', 'Gerador do TFMG e motor elétrico.', [I('tfmg:generator'), I('tfmg:electric_motor')], [XP(100)], {}),
        ('acumulador', 'Acumulador', 'Guarde a energia do gerador.', [I('tfmg:accumulator')], [XP(60)], {'opcional': True}),
    ]),
    ('aco', [
        ('chumbo', 'Chumbo e alumínio', 'Lingotes de chumbo e de alumínio do TFMG.', [I('tfmg:lead_ingot', 8), I('tfmg:aluminum_ingot', 8)], [XP(60)], {}),
        ('ferrofundido', 'Ferro fundido', 'Ferro fundido sem Blaze Burner: misturador (ferro + 2 carvões + areia) ou infusor metalúrgico.', [I('tfmg:cast_iron_ingot', 8)], [XP(60)], {}),
        ('concreto', 'Concreto armado', 'Concreto com vergalhão: a melhor muralha contra horda.', [I('tfmg:rebar_concrete', 64)], [XP(100), TAB('industria')], {}),
        ('litio', 'Lítio', 'Lítio para baterias e cargas.', [I('tfmg:lithium_ingot', 4)], [XP(60)], {'opcional': True}),
    ]),
])

# ---------------- 4. Estradas Mortas (aviões)
# 26.12.5.1: Immersive Vehicles removido (quests bancada/assentos/dirigir/bomba e o stage "veiculo" saíram). As chaves das
# quests de avião e da expedição não mudaram, então os IDs e o progresso dos mundos existentes continuam valendo.
# Item 231, fase B: carros (Ultimate Car Mod) e helicópteros (Civilian Aviation) voltaram; o stage "veiculo" é o do carro.
cap('estradas_mortas', '4 · Estradas Mortas', 'immersive_aircraft:biplane', 'campanha', 'Carros, aviões, helicópteros e expedições', [
    ('aco_petroleo/combustiveis', [
        ('oficina_carro', 'Oficina mecânica', 'Ultimate Car Mod. A bancada da oficina pede aço e mecanismo de aço do TFMG + Projeto: Oficina Mecânica (veio com os combustíveis; não é gasto). Monte a oficina com a bancada no meio de 8 molduras (3x3) e clique nela.', [I('car:car_workshop'), I('car:car_workshop_outter', 8)], [XP(100)], {'forma': 'gear'}),
        ('motor_carro', 'Primeiro motor', 'Motor de 3 cilindros na Mechanical Crafter: Bloco de Motor Sucateado + 3 cilindros + 2 velas + virabrequim do TFMG. O bloco não tem receita: procure em oficinas e fábricas, postos de gasolina e prédios da cidade.', [I('car:engine_3_cylinder')], [XP(150)], {}),
        ('estrada', 'Pé na estrada', 'Na oficina: carroceria (a de madeira é a mais barata), as rodas dela (borracha + chapa de aço, ou Pneu Usado), motor, tanque e bateria. Dirija: Alt+R liga o motor, Alt+B buzina, Alt+I abre o carro (WASD dirige). Kit de reparo conserta. A SUV só usa roda grande, que sobe bloco inteiro.', [S('veiculo', 'Dirigir um carro')], [XP(250), TAB('industria')], {'forma': 'hexagon'}),
        ('posto_carro', 'Posto de combustível', 'A bomba do UCM aceita gasolina e diesel do TFMG (cano ou balde). O galão leva combustível até o carro parado longe da bomba.', [I('car:gas_station'), I('car:canister')], [XP(100)], {}),
        ('motor6', 'Motor de 6 cilindros', 'Dois motores de 3 cilindros + Módulo de Injeção Eletrônica (só loot: laboratórios, base militar, fábricas) + turbo do TFMG, na Mechanical Crafter. O motor de caminhão usa Bloco de Motor, 4 cilindros diesel, transmissão e o módulo.', [I('car:engine_6_cylinder')], [XP(200)], {'opcional': True}),
    ]),
    ('aco_petroleo/combustiveis', [
        ('casco', 'Casco e motor', 'Peças do Immersive Aircraft. O motor pede vela de ignição e ferro fundido do TFMG.', [I('immersive_aircraft:hull', 4), I('immersive_aircraft:engine')], [XP(80)], {'forma': 'gear'}),
        ('helice', 'Hélice', 'Hélice e vela.', [I('immersive_aircraft:propeller'), I('immersive_aircraft:sail', 2)], [XP(60)], {}),
        ('biplano', 'Biplano', 'Um biplano para cruzar o mapa.', [I('immersive_aircraft:biplane')], [XP(150), TAB('industria')], {}),
        ('voar', 'Primeiro voo', 'Decole.', [S('aviao', 'Pilotar uma aeronave')], [XP(200), TAB('apotheosis')], {}),
        ('girocoptero', 'Girocóptero', 'O girocóptero pousa em qualquer telhado.', [I('immersive_aircraft:gyrodyne')], [XP(150)], {'opcional': True}),
    ]),
    ('voar', [
        ('rotor', 'Asas giratórias', 'O Civilian Aviation tem helicópteros. O Dragonfly pede um Kit de Rotor Militar, motor, 2 hélices, canos reforçados, casco e chapas de aço do IE. O kit não tem receita (torres de rádio, airdrops, elites tier 3+ e minibosses): este aqui é por conta da casa.', [I('immersiveengineering:plate_steel', 2), I('immersive_aircraft:sturdy_pipes')], [XP(100), IT('kubejs:kit_rotor_militar')], {'dep': ['engenharia_guerra/chapas']}),
        ('dragonfly', 'Dragonfly', 'Decole de helicóptero. Ele pousa em qualquer lugar e leva 2.', [S('helicoptero', 'Pilotar um helicóptero')], [XP(300), TAB('apotheosis')], {'forma': 'hexagon'}),
    ]),
    ('voar', [
        ('exp2000', 'Expedição', 'Vá a 2.000 blocos do spawn.', [S('expedicao_2000', '2.000 blocos do spawn')], [XP(250), TAB('projetos')], {'forma': 'hexagon'}),
    ]),
])

# ---------------- 5. Engenharia de Guerra (IE)
cap('engenharia_guerra', '5 · Engenharia de Guerra', 'immersiveengineering:hammer', 'campanha', 'Immersive Engineering: alta tensão, indústria e armas tier 3', [
    ('aco_petroleo/arma2', [
        ('martelo', 'Martelo de engenheiro', 'Ferramenta para montar as multiblocos do IE.', [I('immersiveengineering:hammer')], [XP(50)], {'forma': 'gear'}),
        ('coqueira', 'Forno de coque', 'Tijolos do forno de coque do IE (3x3x3).', [I('immersiveengineering:cokebrick', 27)], [XP(60)], {}),
        ('creosoto', 'Creosoto e madeira tratada', 'O forno de coque dá creosoto; creosoto trata a madeira.', [I('immersiveengineering:creosote_bucket'), I('immersiveengineering:treated_wood_horizontal', 16)], [XP(60)], {}),
        ('altoforno', 'Alto-forno', 'Tijolos do alto-forno do IE (3x3x3).', [I('immersiveengineering:blastbrick', 27)], [XP(60)], {}),
        ('chapas', 'Chapas de aço', 'Chapas de aço (martelo ou prensa).', [I('immersiveengineering:plate_steel', 16)], [XP(60), IT('kubejs:projeto_reforcador')], {}),
        ('reforcado', 'Alto-forno avançado', 'Tijolo de alto-forno reforçado: 3 tijolos + 2 chapas de aço + Projeto: Alto-Forno Reforçado (não é gasto) = 3. O alto-forno avançado pede 27.', [I('immersiveengineering:blastbrick_reinforced', 27)], [XP(150)], {}),
        ('componentes', 'Componentes', 'Componentes de ferro, de aço e eletrônicos.', [I('immersiveengineering:component_iron', 4), I('immersiveengineering:component_steel', 8), I('immersiveengineering:component_electronic', 4)], [XP(100), TAB('industria')], {}),
        ('cano', 'Cano de arma', 'Peças de arma do IE: cano, cão e tambor.', [I('immersiveengineering:gunpart_barrel'), I('immersiveengineering:gunpart_hammer'), I('immersiveengineering:gunpart_drum')], [XP(120)], {}),
        ('kit3', 'Kit de Armeiro T3', 'Projeto: Armas Tier 3 + chapas de aço + componentes de aço + vara tratada = 2 kits.', [I('kubejs:kit_armeiro_t3')], [XP(100)], {}),
        ('arma3', 'Armas tier 3', 'Tier 3 (fuzis de batalha, DMRs, snipers de ferrolho, escopetas automáticas, magnums, metralhadoras leves): aço + peças do IE + cano + Kit de Armeiro T3. Miras 4x-6x e supressores também pedem peças do IE. O ícone é a M700.', [I(GUN_T3)], [XP(400), TAB('industria'), IT('kubejs:projeto_mekanism'), STG('cap5_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('martelo', [
        ('fio', 'Fiação', 'Bobinas de fio de cobre e conectores de baixa tensão.', [I('immersiveengineering:wirecoil_copper', 8), I('immersiveengineering:connector_lv', 4)], [XP(50)], {}),
        ('capacitor', 'Capacitor', 'Capacitor de baixa tensão.', [I('immersiveengineering:capacitor_lv')], [XP(50)], {}),
        ('moinho', 'Energia do vento e da água', 'Moinho de vento e roda d\'água do IE com dínamo cinético.', [I('immersiveengineering:windmill'), I('immersiveengineering:dynamo')], [XP(80)], {'qualquer': False}),
        ('mv', 'Média tensão', 'Fio de electrum, conectores e transformador.', [I('immersiveengineering:wirecoil_electrum', 8), I('immersiveengineering:connector_mv', 4), I('immersiveengineering:transformer')], [XP(100)], {}),
        ('hv', 'Alta tensão', 'Fio de aço, conectores de alta tensão e capacitor HV.', [I('immersiveengineering:wirecoil_steel', 8), I('immersiveengineering:connector_hv', 4), I('immersiveengineering:capacitor_hv')], [XP(200), TAB('industria')], {'dep': ['chapas']}),
    ]),
    ('chapas', [
        ('engenharia', 'Blocos de engenharia', 'Blocos de engenharia leve e pesada: a base das multiblocos.', [I('immersiveengineering:light_engineering', 8), I('immersiveengineering:heavy_engineering', 8)], [XP(100)], {}),
        ('moldes', 'Prensa de metal', 'Moldes da prensa de metal (chapa e fio).', [I('immersiveengineering:mold_plate'), I('immersiveengineering:mold_wire')], [XP(80)], {}),
        ('eletrodo', 'Forno a arco', 'Eletrodos de grafite para o forno a arco.', [I('immersiveengineering:graphite_electrode', 4)], [XP(150)], {'opcional': True}),
        ('amostra', 'Sondagem', 'Sonda de amostra e uma amostra de veio mineral (para a escavadeira).', [I('immersiveengineering:sample_drill'), I('immersiveengineering:coresample')], [XP(100), IT('kubejs:projeto_escavadeira')], {}),
        ('escavadeira', 'Escavadeira', 'A Escavadeira do IE (com a roda de caçambas) minera os veios da sondagem sem parar. Só monta com o Projeto: Escavadeira no inventário na hora do martelo (não é gasto).', [S('escavadeira', 'Montar a Escavadeira')], [XP(400), TAB('industria')], {'opcional': True}),
    ]),
    ('componentes', [
        ('torreta', 'Torreta', 'Torreta de tiro do IE: defesa automática da base.', [I('immersiveengineering:turret_gun')], [XP(200)], {}),
        ('arame', 'Arame farpado', 'Arame farpado segura zumbis no muro.', [I('immersiveengineering:razor_wire', 16)], [XP(60)], {}),
        ('holofote', 'Holofotes', 'Holofotes iluminam o perímetro (e chamam a atenção dos zumbis com o Mob Senses).', [I('immersiveengineering:floodlight', 2)], [XP(60)], {}),
        ('tesla', 'Bobina de Tesla', 'Bobina de Tesla: descarga em tudo que chegar perto.', [I('immersiveengineering:tesla_coil')], [XP(200)], {'opcional': True}),
    ]),
])

# ---------------- 6. Fortaleza (defesa)
cap('fortaleza', '6 · Fortaleza', 'securitycraft:sentry', 'campanha', 'Defesa da base, hordas e caçadas (o jogo todo)', [
    ('dia_zero/horda1', [
        ('muralha', 'Barricadas', 'Just Barricades: 6 lajes de madeira = 4 barricadas (a tarefa pede as de carvalho; qualquer madeira funciona no muro). Nenhum muro segura zumbi para sempre: eles quebram uma camada por vez e, depois de 4, a barricada cai. Conserte com graveto (clique direito) antes disso.', [I('just_barricades:oak_barricade', 16)], [XP(100)], {'forma': 'gear'}),
        ('teclado', 'Porta com senha', 'Porta com teclado numérico.', [I('securitycraft:keypad_door_item')], [XP(60)], {}),
        ('cameras', 'Câmeras', 'Câmeras de segurança e um monitor.', [I('securitycraft:security_camera', 2), I('securitycraft:camera_monitor')], [XP(80)], {}),
        ('sentinela', 'Sentinela', 'A sentinela atira em tudo que for hostil.', [I('securitycraft:sentry', 2)], [XP(200), TAB('apotheosis')], {}),
    ]),
    # Torre de Monitoramento: quests em inglês, como o resto da torre (pedido do dono)
    ('engrenagens/arma1', [
        ('planta_torre', 'Tower blueprint', 'With steel you can build an automatic defense. Craft a Steel Mechanism (TFMG): the reward is the Blueprint: Monitoring Tower.', [I('tfmg:steel_mechanism')], [XP(80), IT('kubejs:projeto_torre')], {}),
        ('torre', 'Monitoring Tower', 'The tower shoots zombies and mutants on its own with the TaCZ guns you put in it (one per face: N, E, S, W). It needs power (FE) and ammo for the guns, from the top or the bottom; a block placed against a face obstructs it. It never aims at players, pets or animals.', [I('kubejs:torre_monitoramento')], [XP(200), TAB('municao_leve')], {'forma': 'gear'}),
        ('torre_alcance', 'Reach further', 'Range Upgrade I: the tower radius goes from 16 to 24 blocks (II and III: 32 and 40).', [I('kubejs:upgrade_torre_alcance_1')], [XP(100)], {}),
        ('torre_eficiencia', 'Every bullet counts', 'Efficiency Upgrade I: the tower saves 15% of the bullets when reloading (II and III: 30% and 45%).', [I('kubejs:upgrade_torre_eficiencia_1')], [XP(100)], {'opcional': True}),
        ('torre_ia', 'Eyes in the dark', 'AI Targeting Upgrade, from the Laboratory: choose in the tower screen whether it aims at the nearest, the strongest (most health), the fastest or the most armored target.', [I('kubejs:upgrade_torre_ia')], [XP(300), TAB('laboratorio')], {'dep': ['laboratorio/infundida'], 'opcional': True}),
        ('torre_reparo', 'Self-maintenance', 'Auto Repair Upgrade (chapter 5, Immersive Engineering): the tower repairs its guns with power, 100 FE per durability point, but only the wear they took while mounted in the tower.', [I('kubejs:upgrade_torre_reparo')], [XP(150)], {'dep': ['engenharia_guerra/componentes'], 'opcional': True}),
    ]),
    ('muralha', [
        ('reforcador', 'Reforçador', 'O reforçador universal do SecurityCraft só reforça portas, alçapões, portões de cerca e grades de ferro. A receita pede chapa e componente de aço do IE + Projeto: Reforçador (veio com as chapas de aço; não é gasto). Portão e grade reforçados não quebram, mas a parede em volta continua sendo barricada.', [I('securitycraft:universal_block_reinforcer_lvl1')], [XP(100)], {'dep': ['engenharia_guerra/chapas']}),
        ('portao', 'Portão reforçado', 'Grades de ferro e portões de cerca reforçados: a entrada da base.', [I('securitycraft:reinforced_iron_bars', 16), I('securitycraft:reinforced_oak_fence_gate', 2)], [XP(100)], {}),
    ]),
    ('muralha', [
        ('minas', 'Campo minado', 'Minas e Bouncing Betty.', [I('securitycraft:mine', 8), I('securitycraft:bouncing_betty', 4)], [XP(80)], {}),
        ('claymore', 'Claymores', 'Claymores nas entradas.', [I('securitycraft:claymore', 4)], [XP(60)], {}),
        ('laser', 'Laser', 'Barreira de laser e alarme.', [I('securitycraft:laser_block', 2), I('securitycraft:alarm')], [XP(60)], {'opcional': True}),
        ('ims', 'IMS', 'Sistema de minas inteligente: lança bombas em quem chegar.', [I('securitycraft:ims')], [XP(150)], {'opcional': True}),
    ]),
    ('muralha', [
        ('reparo', 'Artilharia', 'Create Big Cannons: o reparo do canhão.', [I('createbigcannons:cannon_mount')], [XP(100)], {'dep': ['engrenagens/precisao']}),
        ('canhao', 'Canhão', 'Câmara e canos de ferro fundido.', [I('createbigcannons:cast_iron_cannon_chamber'), I('createbigcannons:cast_iron_cannon_barrel', 2)], [XP(150)], {}),
        ('projeteis', 'Projéteis', 'Bala sólida, granada explosiva e cargas de pólvora.', [I('createbigcannons:solid_shot', 8), I('createbigcannons:he_shell', 4), I('createbigcannons:powder_charge', 8)], [XP(150), TAB('industria')], {}),
        ('autocanhao', 'Autocanhão', 'Cano e culatra de autocanhão: fogo rápido contra a horda.', [I('createbigcannons:cast_iron_autocannon_barrel', 2), I('createbigcannons:cast_iron_autocannon_breech')], [XP(200)], {}),
        ('flak', 'Antiaérea', 'Munição de fragmentação para o autocanhão.', [I('createbigcannons:flak_autocannon_round', 32)], [XP(150)], {'opcional': True}),
    ]),
    ('dia_zero/horda1', [
        ('dia14', 'Segunda semana', 'Chegue ao dia 14.', [S('dia_14', 'Dia 14')], [XP(100), TAB('sobrevivencia')], {}),
        ('dia28', 'Um mês', 'Chegue ao dia 28.', [S('dia_28', 'Dia 28')], [XP(150), TAB('municao_leve')], {}),
        ('dia49', 'Sete hordas', 'Chegue ao dia 49.', [S('dia_49', 'Dia 49')], [XP(200), TAB('oficina')], {}),
        ('dia70', 'Dia 70', 'Mutantes grandes, Immortal e Dead Beard já aparecem nas hordas.', [S('dia_70', 'Dia 70')], [XP(300), TAB('industria')], {}),
        ('dia100', 'Cem dias', 'Chegue ao dia 100.', [S('dia_100', 'Dia 100')], [XP(400), TAB('apotheosis')], {}),
        ('dia150', 'Dia 150', 'Os zumbis já têm +150% de vida — e continuam subindo até o dia 400.', [S('dia_150', 'Dia 150')], [XP(500), TAB('laboratorio')], {}),
        ('dia200', 'Dia 200', 'Mais mutantes grandes nas hordas e à noite.', [S('dia_200', 'Dia 200')], [XP(600), TAB('apotheosis')], {}),
        ('dia300', 'Dia 300', 'Tier 5 do mundo garantido pelos dias.', [S('dia_300', 'Dia 300')], [XP(800), TAB('apotheosis')], {}),
        ('dia400', 'Dia 400', 'O teto: +250% de vida e +125% de dano nos zumbis.', [S('dia_400', 'Dia 400')], [XP(1000), TAB('apotheosis'), TAB('laboratorio')], {'forma': 'hexagon'}),
    ]),
    ('dia_zero/horda1', [
        ('crawler', 'Rastejantes', 'Mate 10 crawlers.', [K('mutantszombies:crawler', 10)], [XP(60)], {}),
        ('brute', 'Brutamontes', 'Mate 5 zombie brutes.', [K('mutantszombies:zombie_brute', 5)], [XP(120), TAB('municao_leve')], {}),
        ('mutante', 'Mutante', 'Mate um Mutant Zombie (Mutant Monsters, o gigante que pula e esmaga o chão). Mutantes sempre dão Núcleo Mutante.', [K('mutantmonsters:mutant_zombie', 1)], [XP(200), TAB('industria')], {'opcional': True}),
        ('mutbrute', 'Brutamontes mutante', 'Mate um mutant brute.', [K('mutantszombies:mutant_brute', 1)], [XP(250), TAB('laboratorio')], {'opcional': True}),
        ('immortal', 'O Imortal', 'Mate o Immortal (Rotten Creatures).', [K('rottencreatures:immortal', 1)], [XP(300), TAB('apotheosis')], {'opcional': True}),
        ('deadbeard', 'Barba Morta', 'Mate o Dead Beard (Rotten Creatures).', [K('rottencreatures:dead_beard', 1)], [XP(300), TAB('apotheosis')], {'opcional': True}),
    ]),
    ('dia_zero/horda1', [
        ('elite1', 'Elite', 'Elites do Champions têm afixos e brilham. Mate uma elite tier 1 ou maior.', [S('elite_t1', 'Matar uma elite')], [XP(80)], {}),
        ('elite2', 'Elite tier 2', 'Mate uma elite tier 2 ou maior (a partir do dia 30).', [S('elite_t2', 'Elite tier 2+')], [XP(150), TAB('apotheosis')], {}),
        ('elite3', 'Elite tier 3', 'Mate uma elite tier 3 ou maior (a partir do dia 60).', [S('elite_t3', 'Elite tier 3+')], [XP(250), TAB('apotheosis')], {}),
        ('elite4', 'Elite tier 4', 'Mate uma elite tier 4 ou maior (a partir do dia 90).', [S('elite_t4', 'Elite tier 4+')], [XP(400), TAB('laboratorio')], {}),
        ('elite5', 'Elite tier 5', 'Mate uma elite tier 5 (a partir do dia 120; mais comuns depois do dia 200).', [S('elite_t5', 'Elite tier 5')], [XP(600), TAB('apotheosis'), TAB('projetos')], {'opcional': True}),
    ]),
    ('dia_zero/horda1', [
        ('afixado', 'Equipado', 'Mate um zumbi com item afixado do Apotheosis (o item brilha com o nome colorido).', [S('apoth_afixado', 'Mob afixado')], [XP(80), TAB('apotheosis')], {}),
        ('miniboss', 'Miniboss', 'Minibosses zumbis do Apotheosis ("Carniceiro", "Alfa Mutante") aparecem às vezes entre os zumbis e brutes. Mate um.', [S('apoth_miniboss', 'Miniboss do Apotheosis')], [XP(250), TAB('apotheosis')], {}),
        ('boss', 'Chefe', 'Bosses do Apotheosis no Overworld são zumbis e husks gigantes com equipamento raro. Mate um: sempre dá um Projeto.', [S('apoth_boss', 'Boss do Apotheosis')], [XP(500), TAB('apotheosis')], {'opcional': True}),
    ]),
])

# ---------------- 7. Laboratório (Mekanism)
cap('laboratorio', '7 · Laboratório', 'mekanism:metallurgic_infuser', 'campanha', 'Mekanism: processamento, química, energia e armas tier 4', [
    ('engenharia_guerra/arma3', [
        ('infusor', 'Infusor metalúrgico', 'A primeira máquina do Mekanism pede o Projeto: Maquinário Mekanism (não é gasto).', [I('mekanism:metallurgic_infuser')], [XP(100)], {'forma': 'gear'}),
        ('osmio', 'Ósmio', 'Ósmio: o metal do Mekanism.', [I('mekanism:ingot_osmium', 16)], [XP(60)], {}),
        ('enriquecimento', 'Câmara de enriquecimento', 'Dobra o minério.', [I('mekanism:enrichment_chamber')], [XP(80)], {}),
        ('circuito', 'Circuito básico', 'Circuitos de controle.', [I('mekanism:basic_control_circuit', 4)], [XP(60)], {}),
        ('carcaca', 'Carcaça de aço', 'A carcaça de aço do Mekanism pede componentes de aço do IE.', [I('mekanism:steel_casing', 2)], [XP(80)], {}),
        ('infundida', 'Liga infundida', 'Liga infundida (redstone no infusor).', [I('mekanism:alloy_infused', 8)], [XP(80)], {}),
        ('purificacao', 'Triplicar minério', 'Câmara de purificação (3x).', [I('mekanism:purification_chamber')], [XP(150)], {}),
        ('injecao', 'Quadruplicar minério', 'Câmara de injeção química (4x).', [I('mekanism:chemical_injection_chamber')], [XP(200)], {}),
        ('quintuplicar', 'Quintuplicar minério', 'Dissolução, lavagem e cristalização química (5x).', [I('mekanism:chemical_dissolution_chamber'), I('mekanism:chemical_washer'), I('mekanism:chemical_crystallizer')], [XP(300), TAB('laboratorio')], {}),
        ('reforcada', 'Liga reforçada', 'Liga reforçada (diamante no infusor): base do tier 4 e do Inscriber do AE2.', [I('mekanism:alloy_reinforced', 8)], [XP(150), IT('kubejs:projeto_armas_t4'), IT('kubejs:projeto_rede_me')], {}),
        ('avancado', 'Circuito avançado', 'Circuitos avançados (tier 4 e Controlador ME).', [I('mekanism:advanced_control_circuit', 4)], [XP(120)], {}),
        ('ranger', 'Ranger', 'O helicóptero pesado (com baú): Dragonfly + Painel de Aviônica + hélice reforçada + 2 componentes de aço + chapa de aço. O painel sai de airdrops, laboratórios e da base militar, ou conserte um Painel Danificado na bancada com circuito avançado + 2 componentes eletrônicos do IE.', [I('kubejs:painel_avionica')], [XP(300), TAB('laboratorio')], {'opcional': True}),
        ('kit4', 'Kit de Armeiro T4', 'Projeto: Armas Tier 4 + chapas de aço + ligas reforçadas + componente de aço = 1 kit.', [I('kubejs:kit_armeiro_t4')], [XP(150)], {}),
        ('arma4', 'Armas tier 4', 'Tier 4 (snipers .338/.50, metralhadoras pesadas, minigun, RPG): ligas e circuitos do Mekanism + Núcleo Mutante + Kit de Armeiro T4. O ícone é a M95.', [I(GUN_T4)], [XP(600), TAB('laboratorio'), TAB('apotheosis')], {'forma': 'hexagon'}),
        ('atomica', 'Liga atômica', 'Liga atômica e circuito elite.', [I('mekanism:alloy_atomic', 4), I('mekanism:elite_control_circuit', 2)], [XP(300)], {}),
        ('final', 'Laboratório completo', 'Circuito ultimate e núcleos mutantes: o laboratório está pronto para a pesquisa da cura.', [I('mekanism:ultimate_control_circuit'), I('kubejs:nucleo_mutante', 4)], [XP(800), TAB('laboratorio'), STG('cap7_ok')], {'forma': 'hexagon', 'tamanho': 1.5, 'dep': ['arma4']}),
    ]),
    ('osmio', [
        ('calor', 'Gerador de calor', 'Gerador de calor do Mekanism Generators.', [I('mekanismgenerators:heat_generator')], [XP(60)], {}),
        ('solar', 'Solar e vento', 'Gerador solar e eólico.', [I('mekanismgenerators:solar_generator', 2), I('mekanismgenerators:wind_generator')], [XP(100)], {}),
        ('cubo', 'Cubo de energia', 'Cubos de energia básico e avançado.', [I('mekanism:basic_energy_cube'), I('mekanism:advanced_energy_cube')], [XP(80)], {}),
        ('separador', 'Hidrogênio', 'Separador eletrolítico e gerador a gás.', [I('mekanism:electrolytic_separator'), I('mekanismgenerators:gas_burning_generator')], [XP(150)], {}),
        ('inducao', 'Matriz de indução', 'Carcaça, porta, célula e provedor de indução.', [I('mekanism:induction_casing', 8), I('mekanism:induction_port', 2), I('mekanism:basic_induction_cell'), I('mekanism:basic_induction_provider')], [XP(250)], {'opcional': True}),
    ]),
    ('carcaca', [
        ('oxidante', 'Química', 'Oxidante e infusor químicos.', [I('mekanism:chemical_oxidizer'), I('mekanism:chemical_infuser')], [XP(100)], {}),
        ('prc', 'Câmara de reação', 'Câmara de reação pressurizada (plástico HDPE, combustível).', [I('mekanism:pressurized_reaction_chamber')], [XP(150)], {}),
        ('hdpe', 'Plástico HDPE', 'Chapas de HDPE.', [I('mekanism:hdpe_sheet', 4)], [XP(100)], {}),
        ('evaporacao', 'Evaporação térmica', 'Controlador da torre de evaporação (salmoura e lítio).', [I('mekanism:thermal_evaporation_controller')], [XP(150)], {'opcional': True}),
        ('minerador', 'Minerador digital', 'O minerador digital escava por você.', [I('mekanism:digital_miner')], [XP(250)], {'opcional': True}),
    ]),
    ('avancado', [
        ('upgrades', 'Upgrades', 'Upgrades de velocidade e de energia (também servem no Round Assembler).', [I('mekanism:upgrade_speed', 4), I('mekanism:upgrade_energy', 4)], [XP(150)], {}),
        ('fabrica', 'Fábrica', 'Fábrica de fundição básica: processa 3 itens de uma vez.', [I('mekanism:basic_smelting_factory')], [XP(100)], {}),
        ('elite', 'Fábrica elite', 'Fábricas e instaladores elite/ultimate pedem 2 Núcleos Mutantes.', [I('mekanism:elite_tier_installer')], [XP(250)], {}),
    ]),
    ('reforcada', [
        ('fissao', 'Reator de fissão', 'Carcaça, portas, barras de controle e combustível do reator de fissão. O maior marco de energia do pack.', [I('mekanismgenerators:fission_reactor_casing', 32), I('mekanismgenerators:fission_reactor_port', 2), I('mekanismgenerators:control_rod_assembly', 2), I('mekanismgenerators:fission_fuel_assembly', 2)], [XP(800), TAB('laboratorio')], {'opcional': True, 'forma': 'hexagon'}),
        ('turbina', 'Turbina industrial', 'Carcaça, rotor, pás e bobina da turbina.', [I('mekanismgenerators:turbine_casing', 16), I('mekanismgenerators:turbine_rotor', 2), I('mekanismgenerators:turbine_blade', 4), I('mekanismgenerators:electromagnetic_coil')], [XP(500)], {'opcional': True}),
        ('jetpack', 'Jetpack', 'Voar sobre a horda.', [I('mekanism:jetpack')], [XP(200)], {'opcional': True}),
        ('teleporte', 'Teletransporte', 'Teletransportador e moldura.', [I('mekanism:teleporter'), I('mekanism:teleporter_frame', 9)], [XP(300)], {'opcional': True}),
    ]),
    # W.I.T.H.E.R. War Drone: quests em inglês, como o resto do drone (pedido do dono)
    ('atomica', [
        ('drone_nucleo', 'War Drone Core', 'The W.I.T.H.E.R. in this pack is a flying war machine. Its core takes an Elite Control Circuit, 2 Tier 4 Gunsmith Kits, 2 Mutant Cores, a TFMG Turbine Engine and a brain: an Ultimate Control Circuit or a Wither Skeleton Skull (Wither Skeletons spawn in Nether Fortresses).', [I('kubejs:war_drone_core')], [XP(300), TAB('industria')], {'opcional': True, 'dep': ['kit4']}),
        ('drone', 'Rotors Turning', 'Lay the airframe flat on the ground, 3x3: Steel Casing in the center, a Block of Steel on each side and an Encased Fan on each corner. Place the core on top and run: it takes 11 seconds to start and then explodes. Fight it far from your base. It drops a Nether Star, elite and ultimate Mekanism parts, gunsmith kits and heavy ammo supplies.', [K('minecraft:wither', 1)], [XP(1000), TAB('laboratorio')], {'opcional': True, 'forma': 'hexagon'}),
    ]),
])

# ---------------- 8. A Rede (AE2)
cap('a_rede', '8 · A Rede', 'ae2:controller', 'campanha', 'Applied Energistics 2: armazenamento, autocraft e Round Assembler', [
    ('laboratorio/reforcada', [
        ('certus', 'Quartzo certus', 'Cristais de quartzo certus (meteoritos e geodos).', [I('ae2:certus_quartz_crystal', 16)], [XP(50)], {'forma': 'gear'}),
        ('carregador', 'Carregador', 'O carregador do AE2 carrega o quartzo.', [I('ae2:charger'), I('ae2:charged_certus_quartz_crystal', 4)], [XP(60)], {}),
        ('fluix', 'Fluix', 'Cristais de fluix.', [I('ae2:fluix_crystal', 16)], [XP(60)], {}),
        ('inscriber', 'Inscriber', 'O Inscriber do AE2 pede liga reforçada do Mekanism.', [I('ae2:inscriber')], [XP(100)], {}),
        ('prensas', 'Prensas', 'As 4 prensas do Inscriber (meteoritos).', [I('ae2:silicon_press'), I('ae2:logic_processor_press'), I('ae2:calculation_processor_press'), I('ae2:engineering_processor_press')], [XP(200)], {}),
        ('processadores', 'Processadores', 'Processadores lógico, de cálculo e de engenharia.', [I('ae2:logic_processor', 4), I('ae2:calculation_processor', 4), I('ae2:engineering_processor', 4)], [XP(200)], {}),
        ('controlador', 'Controlador ME', 'O Controlador ME pede o Projeto: Rede ME (não é gasto) e um circuito avançado do Mekanism.', [I('ae2:controller')], [XP(200)], {}),
        ('drive', 'Armazenamento', 'Drive, terminal e uma célula de 1k.', [I('ae2:drive'), I('ae2:terminal'), I('ae2:item_storage_cell_1k')], [XP(150)], {}),
        ('celulas', 'Mais espaço', 'Células de 4k e 16k.', [I('ae2:item_storage_cell_4k'), I('ae2:item_storage_cell_16k')], [XP(150)], {}),
        ('padrao', 'Padrões', 'Terminal de codificação e padrões em branco.', [I('ae2:pattern_encoding_terminal'), I('ae2:blank_pattern', 8)], [XP(100)], {}),
        ('montadora', 'Autocraft', 'Pattern provider + molecular assembler: receitas sozinhas. Padrões com Projeto funcionam: o assembler devolve o Projeto para a rede.', [I('ae2:pattern_provider'), I('ae2:molecular_assembler')], [XP(200)], {}),
        ('cpu', 'CPU de crafting', 'Unidade de crafting, armazenamento e acelerador.', [I('ae2:crafting_unit', 2), I('ae2:1k_crafting_storage'), I('ae2:crafting_accelerator')], [XP(200), TAB('laboratorio')], {}),
        ('ammo', 'Round Assembler', 'A máquina Round Assembler faz munição com energia. Alimente pelo pattern provider (padrão de processamento com 1 Round Assembler Recipe + materiais).', [I('kubejs:ammo_matrix'), I('kubejs:ammo_matrix_recipe_tacz_9mm', 4)], [XP(300), TAB('municao_leve')], {}),
        ('final', 'A Rede', 'Infinity Booster Card: rede sem limite de alcance. A base está pronta para o Projeto Lázaro.', [I('aeinfinitybooster:infinity_card')], [XP(1000), TAB('apotheosis'), STG('cap8_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('controlador', [
        ('energia', 'Energia da rede', 'Aceitador de energia e células de energia.', [I('ae2:energy_acceptor'), I('ae2:energy_cell'), I('ae2:dense_energy_cell')], [XP(100)], {}),
        ('cabos', 'Cabos', 'Cabos de vidro e cabos inteligentes de fluix.', [I('ae2:fluix_glass_cable', 32), I('ae2:fluix_smart_cable', 16)], [XP(60)], {}),
        ('barramentos', 'Barramentos', 'Barramentos de importação, exportação e armazenamento.', [I('ae2:import_bus'), I('ae2:export_bus'), I('ae2:storage_bus')], [XP(100)], {}),
        ('interface', 'Interface', 'Interface ME e emissor de nível.', [I('ae2:interface'), I('ae2:level_emitter')], [XP(80)], {}),
        ('semfio', 'Sem fio', 'Ponto de acesso e terminal sem fio.', [I('ae2:wireless_access_point'), I('ae2:wireless_terminal')], [XP(150)], {}),
        ('celula64', 'Célula de 64k', 'Célula de 64k. Os componentes de 64k e 256k pedem 2 processadores de engenharia cada.', [I('ae2:item_storage_cell_64k')], [XP(200)], {'dep': ['celulas']}),
    ]),
    ('semfio', [
        ('refil', 'Refil automático', 'Ammo Refill Card: upgrade do Wireless Terminal (e do Wireless Crafting Terminal). Com o terminal no inventário e no alcance do ponto de acesso, ele recarrega as Ammo Boxes do inventário com munição da rede ME. Shift + clique direito com o terminal abre a configuração: quais boxes, quando recarregar, até quanto, a reserva da rede, os calibres e o aviso ou autocraft quando faltar munição.', [I('kubejs:ammo_refill_card')], [XP(200)], {'opcional': True}),
        ('universal', 'Terminal universal', 'AE2WTLib: junte na bancada o Wireless Crafting Terminal com um Wireless Pattern Encoding ou Pattern Access Terminal e eles viram o Wireless Universal Terminal, todos os terminais sem fio num item só (troque pelo botão na tela). Aceita o Ammo Refill Card e o Quantum Bridge Card (alcance infinito por uma Quantum Network Bridge) e vai no slot Curio do inventário.', [I('ae2wtlib:wireless_universal_terminal')], [XP(250)], {'opcional': True}),
    ]),
    ('prensas', [
        ('slicer', 'Circuit Slicer', 'ExtendedAE: o Circuit Slicer corta blocos direto em circuitos impressos, com 100 mB de água por corte (bloco de diamante = 9 de engenharia, de ouro = 9 lógicos, de silício = 9 de silício, de certus = 4 de cálculo), bem mais rápido que o Inscriber. A receita gasta as 4 prensas: copie-as antes no Inscriber (prensa + bloco de ferro). Os processadores continuam sendo montados no Inscriber. Ligue na rede ME pelas faces com porta.', [I('expatternprovider:circuit_cutter')], [XP(250)], {'opcional': True, 'dep': ['processadores']}),
    ]),
    ('montadora', [
        ('expattern', 'ExtendedAE', 'Pattern provider e interface estendidos.', [I('expatternprovider:ex_pattern_provider'), I('expatternprovider:ex_interface')], [XP(200)], {}),
        ('exassembler', 'Montadora estendida', 'Molecular assembler e drive estendidos.', [I('expatternprovider:ex_molecular_assembler'), I('expatternprovider:ex_drive')], [XP(200)], {'opcional': True}),
        ('quimico', 'Químicos na rede', 'Applied Mekanistics: célula química de 1k.', [I('appmek:chemical_storage_cell_1k')], [XP(150)], {}),
        ('dimensao', 'Cartão de dimensão', 'Rede entre dimensões.', [I('aeinfinitybooster:dimension_card')], [XP(600), TAB('apotheosis')], {'opcional': True, 'dep': ['final']}),
    ]),
])


# ---------------- 9. Projeto Lázaro (pesquisa da cura)
AMOSTRAS = [('rastejante', 'Rastejante', 'mutantszombies:crawler', 'Rastejantes (Crawler)'),
            ('cuspidor', 'Cuspidor', 'mutantszombies:spitter', 'Cuspidores (Spitter)'),
            ('bolhoso', 'Bolhoso', 'mutantszombies:blister_zombie', 'Zumbis bolhosos (Blister)'),
            ('cabeca_partida', 'Cabeça Partida', 'mutantszombies:split_head_zombie', 'Zumbis de cabeça partida'),
            ('brutamontes', 'Brutamontes', 'mutantszombies:zombie_brute', 'Brutamontes (25-60%)'),
            ('gigante', 'Mutante Gigante', 'mutantmonsters:mutant_zombie', 'Zumbis Mutantes e Rotten Mutants (60-100%)')]
cap('projeto_lazaro', '9 · Projeto Lázaro', 'kubejs:antigeno_lazaro', 'campanha', 'A pesquisa da cura: amostras, vacina e o sinal do Laboratório Zero', [
    ('a_rede/final', [
        ('inicio', 'Projeto Lázaro', 'Laboratório e rede prontos. Os mutantes carregam a resposta no próprio tecido: colete uma amostra de cada classe, decifre o vírus no Mekanism e siga o sinal até o laboratório de onde tudo começou.', [S('lazaro_liberado', 'Capítulos 7 e 8 concluídos')], [XP(500), IT('kubejs:kit_coleta')], {'forma': 'gear', 'tamanho': 1.5, 'dep': ['laboratorio/final']}),
        ('kit', 'Kit de Coleta', 'Com o Kit de Coleta no inventário, mutantes abatidos por você podem deixar uma amostra de tecido (gasta 1 de durabilidade). Receita: chapas de HDPE, tesoura, 2 frascos e um circuito básico.', [I('kubejs:kit_coleta')], [XP(100)], {}),
        ('painel', 'Painel de Amostras', 'Misturador do Create (bacia, sem calor): 2 amostras de cada uma das 6 classes + 1 chapa de HDPE + 2 frascos de vidro. Dá para automatizar com funis ou padrões de processamento do AE2.', [I('kubejs:painel_amostras')], [XP(300), TAB('lazaro')], {'dep': ['amostra_' + a[0] for a in AMOSTRAS]}),
        ('soro', 'Soro Bruto', 'Câmara de Injeção Química: Painel de Amostras + cloreto de hidrogênio = 4 Soros Brutos. Cloreto de hidrogênio: Infusor Químico com hidrogênio + cloro; os dois saem do Separador Eletrolítico (água dá hidrogênio e oxigênio; salmoura da Planta de Evaporação Térmica dá cloro e sódio).', [I('kubejs:soro_bruto', 4)], [XP(300)], {}),
        ('antigeno', 'Antígeno Lázaro', 'Câmara de Reação Pressurizada: Soro Bruto + água + oxigênio = Antígeno (sobra hidrogênio).', [I('kubejs:antigeno_lazaro', 2)], [XP(400)], {}),
        ('vacina', 'Vacina Protótipo', 'Combinador: Antígeno + 2 frascos = 2 Vacinas. Clique direito com a vacina: cura a infecção do The Hordes e dá 20 minutos de imunidade.', [I('kubejs:vacina_prototipo', 2)], [XP(500), TAB('lazaro')], {}),
        ('dose', 'Primeira dose', 'Use uma vacina (clique direito).', [S('vacina_usada', 'Usar uma Vacina Protótipo')], [XP(100), IT('kubejs:vacina_prototipo', 2)], {}),
        ('sinal', 'Triangulação', 'Com 3 torres de rádio ativadas (capítulo 1: Usar 3 painéis de rádio) os sinais se cruzam num ponto: o laboratório onde o vírus nasceu. Completar esta quest entrega a bússola do sinal.', [S('torre_3', 'Usar 3 painéis de rádio')], [XP(500), STG('lab_sinal')], {'dep': ['vacina']}),
        ('coordenadas', 'O sinal do Laboratório Zero', 'A bússola do sinal aponta para o Laboratório Zero (entre 3.500 e 4.000 blocos do spawn: leve um avião e combustível). Leve armas tier 4, muita munição, vacinas e blocos.', [S('lab_coordenadas', 'Receber as coordenadas')], [XP(1000), TAB('lazaro'), STG('cap9_ok')], {'forma': 'hexagon', 'tamanho': 1.5}),
    ]),
    ('kit', [
        ('amostra_' + a[0], 'Amostra: ' + a[1], '%s. Chance de amostra com o kit no inventário. O Painel pede 2 de cada.' % a[3], [I('kubejs:amostra_' + a[0], 2)], [XP(120 if i < 4 else 250)] + ([TAB('lazaro')] if i >= 4 else []), {}) for i, a in enumerate(AMOSTRAS)
    ]),
    ('vacina', [
        ('vacinas', 'Vacinas em escala', 'Automatize a cadeia (padrões de processamento do AE2 nas máquinas do Mekanism).', [I('kubejs:vacina_prototipo', 16)], [XP(400), TAB('lazaro')], {'opcional': True}),
        ('antigenos', 'Antígeno automatizado', '64 antígenos: a Síntese da Cura vai pedir 128.', [I('kubejs:antigeno_lazaro', 64)], [XP(600), TAB('laboratorio')], {'opcional': True}),
        ('caca', 'Caçada de brutamontes', 'Brutamontes mutantes dão amostras com mais frequência.', [K('mutantszombies:mutant_brute', 10)], [XP(400), TAB('apotheosis')], {'opcional': True}),
    ]),
])

# ---------------- 10. Paciente Zero (final)
cap('paciente_zero', '10 · Paciente Zero', 'kubejs:amostra_mae', 'campanha', 'O Laboratório Zero, o chefe, a Cura Definitiva e o Último Amanhecer', [
    ('projeto_lazaro/coordenadas', [
        ('chegada', 'Laboratório Zero', 'Siga a bússola do sinal. O laboratório aparece quando você chega a uns 50 blocos dele.', [S('lab_chegou', 'Chegar ao Laboratório Zero')], [XP(500), TAB('lazaro')], {'forma': 'gear', 'tamanho': 1.5}),
        ('arena', 'O tanque quebrado', 'Entre no laboratório: o Paciente Zero acorda quando alguém chega perto do tanque de contenção no centro.', [S('lab_arena', 'Entrar na arena')], [XP(200)], {}),
        ('chefe', 'Paciente Zero', 'Vida fixa altíssima e um teto de dano por golpe e por segundo: armas tier 4 e paciência. Fase 1: chama rastejantes e cuspidores. Fase 2 (2/3 da vida): fica imune até as 4 pústulas brilhantes morrerem e chama uma onda. Fase 3 (1/3): fúria, mais rápido e mais forte, e cada golpe infecta (leve vacinas!). Se fugir, a vida dele não volta.', [S('paciente_zero', 'Derrotar o Paciente Zero')], [XP(3000), TAB('apotheosis'), TAB('apotheosis'), IT('apotheosis:mythic_material')], {'forma': 'hexagon', 'tamanho': 2.0}),
        ('mae', 'Amostra-Mãe', 'A cepa original. É catalisador: não é gasta nas receitas da Cultura Viral e da Cura Definitiva. Perdeu? Revanche: um dia depois da última morte, agache no centro da arena.', [I('kubejs:amostra_mae')], [XP(300)], {}),
        ('cultura', 'Cultura Viral', 'Amostra-Mãe + 7 carnes podres + Núcleo Mutante = 4 culturas. Câmara de Injeção Química: cultura + cloreto de hidrogênio = 2 Soros Brutos.', [I('kubejs:cultura_viral', 16)], [XP(400)], {}),
        ('cura', 'Cura Definitiva', 'Amostra-Mãe + 4 Antígenos + 2 chapas de HDPE + 2 circuitos elite = 4 doses. Uma dose cura e dá 2 dias de imunidade.', [I('kubejs:cura_definitiva', 4)], [XP(600), TAB('lazaro')], {}),
        ('sintese', 'Síntese em escala', '128 doses (32 receitas: 128 antígenos e 64 circuitos elite). Faça no autocraft do AE2: padrão de crafting com a Amostra-Mãe (o Molecular Assembler devolve ela para a rede) e padrões de processamento para o soro e o antígeno.', [I('kubejs:cura_definitiva', 128)], [XP(1500), IT('kubejs:sinalizador_amanhecer'), STG('cura_sintetizada')], {'forma': 'hexagon'}),
        ('noite1', 'O Último Amanhecer: 1ª noite', 'Use o Sinalizador na base (clique direito). Nas próximas 3 noites seguidas a transmissão atrai a horda máxima (10 ondas do The Hordes de 30 zumbis + mutantes gigantes por noite). Fique a até 128 blocos da base, online e vivo a noite toda: se cair, a contagem volta a zero na noite seguinte. Não dá para dormir.', [S('amanhecer_1', 'Sobreviver à 1ª noite')], [XP(1000)], {}),
        ('noite2', 'O Último Amanhecer: 2ª noite', 'Mais uma noite.', [S('amanhecer_2', 'Sobreviver à 2ª noite')], [XP(1500)], {}),
        ('final', 'O Último Amanhecer', 'A terceira manhã. A fórmula está no ar: imunidade permanente à infecção, o título [Lázaro], o troféu e o Protocolo Tier 6.', [S('amanhecer_ok', 'Sobreviver às 3 noites')], [XP(5000), TAB('apotheosis'), STG('cap10_ok')], {'forma': 'gear', 'tamanho': 2.0}),
        ('ngplus', 'Tier 6 (NG+)', 'Opcional: agache e clique com o Protocolo Tier 6 para ligar o NG+ do mundo. Tier 6 do Apotheosis (sorte +10), zumbis +40% de vida e +20% de dano além da curva, elites em 40% (20% tier 5). Não tem volta.', [S('ng_plus', 'Ligar o NG+')], [XP(500)], {'opcional': True}),
    ]),
])

# ---------------- Referência
cap('referencia', 'Manual de sobrevivência', 'minecraft:book', 'referencia', 'Como o pack funciona (marque para ganhar XP)', [
    (None, [
        ('dias', 'Dias e hordas', 'Um dia do jogo leva 20 minutos (13 se dormir à noite). A horda vem a cada 7 dias à meia-noite, cresce 8 zumbis por semana até o dia 125 e depois 4 por semana até 300 no dia 370; nunca mais de 250 vivos ao mesmo tempo. O sidebar mostra o dia, a próxima horda, o bônus dos zumbis e o tier do mundo.', [C()], [XP(20)], {}),
        ('curva', 'Dificuldade', 'Todo zumbi que nasce ganha vida, dano e armadura pelo dia: até o dia 150, +10% de vida e +5% de dano a cada 10 dias; depois, +4% e +2% a cada 10 dias até o dia 400 (+250% de vida, +125% de dano, +12 de armadura). Elites do Champions ficam mais comuns e mais fortes com os dias (até 30% no dia 300). Piso por capítulo: depois do capítulo 2 os zumbis nascem no mínimo como no dia 20; 3 = dia 40, 5 = 80, 7 = 130, 8 = 170, 9 = 200, 10 = 250.', [C()], [XP(20)], {}),
        ('tier', 'Tier do mundo', 'O tier do Apotheosis (sorte para afixos, gemas e bosses) é o maior entre o tier pelos dias (30, 90, 180, 300) e o tier pelo livro (capítulos 3, 5, 7 e 8 concluídos por qualquer jogador). Quem corre na tecnologia enfrenta tier alto mais cedo.', [C()], [XP(20)], {}),
        ('armas', 'Tiers das armas', 'T1 Create (ferro, latão) · T2 TFMG (aço, mecanismos) · T3 Immersive Engineering (chapas, componentes, cano) · T4 Mekanism (ligas, circuitos) + Núcleo Mutante. T2-T4 gastam um Kit de Armeiro, que pede o Projeto do tier.', [C()], [XP(20)], {}),
        ('projetos', 'Projetos', 'Projetos (blueprints) são catalisadores: voltam inteiros, também no autocraft do AE2. Origens: quests, prédios limpos (30%), airdrops, bosses (100%) e minibosses (35%) do Apotheosis. Sem sorte: redesenho na bancada (livro e pena + materiais do tier) e cópia (Projeto + papel + tinta + lápis = 2).', [C()], [XP(20)], {}),
        ('mobs', 'Só zumbis', 'No Overworld só existem zumbis e mutantes. Qualquer outro hostil (de estrutura, de spawner ou de outro mod) é removido ao entrar no mundo. Mutantes começam no dia 20; mutantes grandes no 42; no 120 e no 200 a noite fica pior.', [C()], [XP(20)], {}),
        ('clima', 'Clima e estações', 'Tempestades e tornados (Weather2) são raros e não arrancam blocos. As estações do Serene Seasons mudam a temperatura do LSO e a colheita no inverno.', [C()], [XP(20)], {}),
        ('furtividade', 'Barulho e luz', 'Zumbis ouvem e enxergam (Mob Senses): tiro sem supressor se ouve a 64 blocos, explosão a 48, quebrar bloco a 18; tocha na mão e lugares claros te entregam de longe; agachado no escuro você quase some. O painel Caution / Noise / Light não vem ligado: só aparece com o Amuleto de Alerta equipado no slot de Amuleto do Curios (capítulo 2).', [C()], [XP(20)], {}),
    ]),
])

# ---------------- Mineração infinita (CobbleGen + Create; tabela em docs/COBBLEGEN.md, gerada por scripts/gen_cobblegen.py)
OPC = {'opcional': True}
cap('mineracao_infinita', 'Mineração infinita', 'create:crushing_wheel', 'referencia', 'Opcional: gerador de pedra + crushing wheels + lavagem = materiais sem fim', [
    ('engrenagens/ventilador', [
        ('gerador', 'Gerador de pedra', 'Lava + água fazem pedregulho; uma broca mecânica quebra sozinha. O bloco EMBAIXO do bloco gerado é o "modificador" (CobbleGen): ele muda o que sai. Sem modificador: só pedregulho. O JEI mostra cada gerador.', [I('minecraft:cobblestone', 256)], [XP(60)], dict(OPC, forma='gear', tamanho=1.25)),
        ('lavagem', 'Lavagem em massa', 'Pedregulho na millstone ou nas crushing wheels vira cascalho; cascalho passando na frente de um ventilador soprando através de água (Bulk Washing) solta pederneira e pepitas de ferro. Cascalho moído vira areia, que lavada dá argila.', [I('minecraft:iron_nugget', 64), I('minecraft:clay_ball', 16)], [XP(80)], OPC),
        ('t1', 'Modificador: bloco de ferro', 'Bloco de ferro embaixo: o gerador solta também andesito, diorito, granito e tufo. Tufo nas crushing wheels dá pepitas de ferro, cobre, zinco e ouro; diorito dá quartzo; granito vira areia vermelha, que lavada dá ouro.', [I('minecraft:tuff', 64), I('minecraft:granite', 64)], [XP(100)], OPC),
        ('t2', 'Modificador: bloco de latão', 'Bloco de latão embaixo: + ardósia. Ardósia nas crushing wheels = Cascalho profundo; lavado, dá redstone, carvão, lápis e minério moído de ferro, cobre e zinco.', [I('kubejs:cascalho_profundo', 64)], [XP(150)], dict(OPC, dep=['engrenagens/latao'])),
        ('t3', 'Modificador: bloco de aço (TFMG)', 'Bloco de aço do TFMG embaixo: + calcita. Calcita nas crushing wheels = Pó calcário; lavado, dá bauxita, chumbo, níquel, alumínio e lítio moídos.', [I('kubejs:po_calcario', 64)], [XP(200)], dict(OPC, dep=['aco_petroleo/aco'])),
        ('t4', 'Modificador: bloco de aço (IE)', 'Bloco de aço do Immersive Engineering embaixo: + pedra-negra. Pedra-negra nas crushing wheels = Areia negra; lavada, dá glowstone, certus, quartzo e estanho, prata e ouro moídos.', [I('kubejs:areia_negra', 64)], [XP(250)], dict(OPC, dep=['engenharia_guerra/chapas'])),
        ('t5', 'Modificador: bloco de ósmio', 'Bloco de ósmio embaixo: + pedra do Fim. Pedra do Fim nas crushing wheels = Pó de pedra do Fim; lavado, dá ósmio e urânio moídos, lápis, certus e, bem raro, diamante e esmeralda.', [I('kubejs:po_do_fim', 64)], [XP(300)], dict(OPC, dep=['laboratorio/osmio'])),
        ('sem_fim', 'Mina sem fim', 'Um diamante tirado da lavagem. Daqui em diante, a base não precisa mais sair para minerar.', [I('minecraft:diamond')], [XP(500), TAB('industria')], dict(OPC, forma='hexagon', tamanho=1.25)),
    ]),
    ('lavagem', [
        ('basalto', 'Cinza basáltica', 'Gerador de basalto: lava encostando em gelo azul, com solo de almas embaixo (ou o modificador do tier no lugar do solo de almas). Basalto nas crushing wheels = Cinza basáltica; lavada, dá enxofre e nitrato do TFMG (pólvora) e carvão.', [I('kubejs:cinza_basaltica', 64)], [XP(120)], OPC),
        ('lavagem2', 'Segunda lavagem', 'Minério moído (crushed) lavado de novo vira pepitas; também vai para a fornalha ou para o Mekanism.', [I('create:crushed_raw_iron', 16)], [XP(80)], OPC),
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
        if f.endswith('.snbt'):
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
    grupos = [('campanha', 'Campanha: Projeto Lázaro'), ('referencia', 'Referência')]
    open(os.path.join(out, 'chapter_groups.snbt'), 'w', encoding='utf-8', newline='\n').write(
        '{\n\tchapter_groups: [\n' + ''.join('\t\t{ id: "%s", title: "%s" }\n' % (qid('grupo/' + g), esc(t)) for g, t in grupos) + '\t]\n}\n')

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
            ant = None
            for j, (k, qt, desc, tasks, rewards, op) in enumerate(qs):
                key = fn + '/' + k
                deps = []
                if j == 0 and dep0:
                    deps.append(resolve(fn, dep0))
                if ant:
                    deps.append(ant)
                for d in op.get('dep', []):
                    deps.append(resolve(fn, d))
                ts = ',\n\t\t\t'.join(task_snbt(t, qid(key + '/t%d' % i)) for i, t in enumerate(tasks))
                rs = '\n\t\t\t\t'.join(reward_snbt(r, qid(key + '/r%d' % i)) for i, r in enumerate(rewards))
                linhas = []
                if deps:
                    linhas.append('dependencies: [%s]' % ', '.join('"%s"' % d for d in dict.fromkeys(deps)))
                if op.get('qualquer'):
                    linhas.append('dependency_requirement: "one_completed"')
                linhas.append('description: ["%s"]' % esc(desc))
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
                linhas.append('x: %.1fd' % (j * 1.5))
                linhas.append('y: %.1fd' % (li * 1.5))
                blocos.append('\t\t{\n\t\t\t' + '\n\t\t\t'.join(linhas) + '\n\t\t}')
                ant = chave_id[key]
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
