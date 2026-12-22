# Gera o esqueleto do FTB Quests (SNBT) em pack/config/ftbquests/quests. IDs deterministicos.
import hashlib, os, sys
out = sys.argv[1]
def qid(s): return hashlib.sha1(s.encode()).hexdigest()[:16].upper()
def esc(s): return s.replace('\\', '\\\\').replace('"', '\\"')
# Itens do TaCZ (armas, acessórios, munição, caixas de munição) são um único item cada; o modelo e o nome
# vêm do NBT (GunId / AttachmentId / AmmoId). Sem esse NBT o ícone fica roxo e preto (missing texture).
# Ícone/tarefa com item TaCZ: use o dict TACZ_GUN(...) abaixo, que leva o NBT de exibição e desliga o
# match_nbt, para a tarefa aceitar qualquer arma (o FTB Quests compara só o item quando match_nbt = false).
TACZ_NBT_ITEMS = {"tacz:modern_kinetic_gun": "GunId", "tacz:attachment": "AttachmentId",
                  "tacz:ammo": "AmmoId", "tacz:ammo_box": "AmmoId"}
def TACZ_GUN(gun_id, fire_mode="SEMI"):
    tiers = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "docs", "TIERS.md")
    if os.path.exists(tiers) and ("`%s`" % gun_id) not in open(tiers, encoding="utf-8").read():
        sys.exit("gen_quests: GunId %s não existe no pack (docs/TIERS.md)" % gun_id)
    return {"id": "tacz:modern_kinetic_gun", "tag": '{ GunFireMode: "%s", GunId: "%s" }' % (fire_mode, gun_id),
            "match_nbt": False}
def item_snbt(item):
    """item = "mod:id" ou dict {id, tag (SNBT), match_nbt}. Devolve (snbt do item, linhas extras da tarefa)."""
    if isinstance(item, str):
        item = {"id": item}
    key = TACZ_NBT_ITEMS.get(item["id"])
    if key and key not in item.get("tag", ""):
        sys.exit("gen_quests: %s sem %s no NBT (ícone quebrado no jogo); use TACZ_GUN(...)" % (item["id"], key))
    snbt = '{ Count: 1b, id: "%s"%s }' % (item["id"], (", tag: " + item["tag"]) if item.get("tag") else "")
    extra = ""
    if "match_nbt" in item:
        extra = "\n\t\t\t\tmatch_nbt: %s" % ("true" if item["match_nbt"] else "false")
    return snbt, extra
CH = [
 ("manual", "Fase 0 - Manual", "minecraft:crafting_table", [
   ("Primeiros passos", "Monte uma bancada. Os dias passam rápido: a primeira horda chega no dia 7.", "minecraft:crafting_table", 1),
   ("Mochila", "Uma Sophisticated Backpack é obrigatória para sobreviver às saídas de saque.", "sophisticatedbackpacks:backpack", 1),
   ("Defesa básica", "Um escudo ajuda a segurar a primeira horda. Não dá para dormir durante a horda!", "minecraft:shield", 1),
 ]),
 ("create", "Fase 1 - Create", "create:cogwheel", [
   ("Liga de andesito", "A base de toda a maquinaria do Create.", "create:andesite_alloy", 4),
   ("Latão", "Latão libera as peças de precisão.", "create:brass_ingot", 4),
   ("Mesa de armeiro", "A Gun Smith Table exige latão e um mecanismo de precisão do Create.", "tacz:gun_smith_table", 1),
   ("Armas tier 1", "Tier 1 (pistolas, revólveres simples e espingardas de bomba/cano duplo): ferro + chapa de latão + liga de andesito do Create, na Gun Smith Table. Monte qualquer arma (a tarefa aceita qualquer arma do TaCZ; o ícone é a Glock 17). Dica: arma + poção na bancada = 12 tiros revestidos com o efeito da poção (cura fere zumbis!).", TACZ_GUN("tacz:glock_17"), 1),
 ]),
 ("tfmg", "Fase 2 - The Factory Must Grow", "tfmg:steel_ingot", [
   ("Coque", "Coque de carvão para o alto-forno.", "tfmg:coal_coke", 8),
   ("Aço", "Aço do TFMG: necessário para munição pesada (.308, .338, .50 BMG, .500) e para as armas a partir do tier 2.", "tfmg:steel_ingot", 8),
   ("Gasolina", "Combustível para os veículos do Immersive Vehicles.", "tfmg:gasoline_bucket", 1),
   ("Armas tier 2", "Mecanismo de aço do TFMG: libera o tier 2 (submetralhadoras e fuzis de assalto leves) = aço + mecanismo de aço + mecanismo de precisão + chapa de latão.", "tfmg:steel_mechanism", 1),
 ]),
 ("immersive_engineering", "Fase 3 - Immersive Engineering", "immersiveengineering:hammer", [
   ("Martelo de engenheiro", "Ferramenta para montar as multiblocos do IE.", "immersiveengineering:hammer", 1),
   ("Tijolos de coque", "Forno de coque do IE.", "immersiveengineering:cokebrick", 27),
   ("Tijolos de alto-forno", "Alto-forno do IE.", "immersiveengineering:blastbrick", 27),
   ("Armas tier 3", "Cano de arma do IE: libera o tier 3 (fuzis de batalha, DMRs, snipers de ferrolho, escopetas automáticas, magnums, lança-granadas, metralhadoras leves) = placas e lingotes de aço + componentes de aço e eletrônico do IE + cano. Miras 4x-6x e supressores também pedem peças do IE.", "immersiveengineering:gunpart_barrel", 1),
 ]),
 ("mekanism_ae2", "Fase 4 - Mekanism e AE2", "mekanism:metallurgic_infuser", [
   ("Infusor metalúrgico", "Primeira máquina do Mekanism.", "mekanism:metallurgic_infuser", 1),
   ("Câmara de enriquecimento", "Dobra o minério.", "mekanism:enrichment_chamber", 1),
   ("Controlador ME", "O coração da rede do Applied Energistics 2.", "ae2:controller", 1),
   ("Liga reforçada", "Ligas e circuitos avançados do Mekanism: base do tier 4 (snipers .338/.50, metralhadoras pesadas, minigun, RPG, miras 8x+ e térmica).", "mekanism:alloy_reinforced", 2),
   ("Núcleo Mutante", "O tier 4 também exige Núcleo Mutante: cai de mutantes (Mutant Zombie, Mutant Brute, Rotten Mutant), do Immortal e do Dead Beard, e às vezes de zumbis mortos em noite de horda.", "kubejs:nucleo_mutante", 1),
 ]),
]
os.makedirs(os.path.join(out, "chapters"), exist_ok=True)
open(os.path.join(out, "data.snbt"), "w", encoding="utf-8", newline="\n").write('''{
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
open(os.path.join(out, "chapter_groups.snbt"), "w", encoding="utf-8", newline="\n").write("{\n\tchapter_groups: [ ]\n}\n")
prev_last = None
for idx, (fn, title, icon, quests) in enumerate(CH):
    if icon in TACZ_NBT_ITEMS:
        sys.exit("gen_quests: ícone de capítulo %s precisa de NBT; não use item TaCZ como ícone de capítulo" % icon)
    qs = []
    prev = None
    for n, (qt, desc, item, count) in enumerate(quests):
        deps = []
        if prev: deps.append(prev)
        elif prev_last: deps.append(prev_last)
        q = qid(f"{fn}/{n}")
        isnbt, extra = item_snbt(item)
        dep = ("\n\t\t\tdependencies: [%s]" % ", ".join(f'"{d}"' for d in deps)) if deps else ""
        qs.append(f'''		{{{dep}
			description: ["{esc(desc)}"]
			id: "{q}"
			tasks: [{{
				count: {count}L
				id: "{qid(f"{fn}/{n}/task")}"
				item: {isnbt}{extra}
				type: "item"
			}}]
			title: "{esc(qt)}"
			x: {n * 2}.0d
			y: 0.0d
		}}''')
        prev = q
    prev_last = prev
    open(os.path.join(out, "chapters", fn + ".snbt"), "w", encoding="utf-8", newline="\n").write(f'''{{
	default_hide_dependency_lines: false
	default_quest_shape: ""
	filename: "{fn}"
	group: ""
	icon: "{icon}"
	id: "{qid("chapter/" + fn)}"
	order_index: {idx}
	quest_links: [ ]
	quests: [
{chr(10).join(qs)}
	]
	title: "{esc(title)}"
}}
''')
print("ok")
