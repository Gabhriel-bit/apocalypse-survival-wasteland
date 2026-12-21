# Gera o esqueleto do FTB Quests (SNBT) em pack/config/ftbquests/quests. IDs deterministicos.
import hashlib, os, sys
out = sys.argv[1]
def qid(s): return hashlib.sha1(s.encode()).hexdigest()[:16].upper()
def esc(s): return s.replace('\\', '\\\\').replace('"', '\\"')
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
 ]),
 ("tfmg", "Fase 2 - The Factory Must Grow", "tfmg:steel_ingot", [
   ("Coque", "Coque de carvão para o alto-forno.", "tfmg:coal_coke", 8),
   ("Aço", "Aço do TFMG: necessário para munição pesada (.308, .338, .50 BMG).", "tfmg:steel_ingot", 8),
   ("Gasolina", "Combustível para os veículos do Immersive Vehicles.", "tfmg:gasoline_bucket", 1),
 ]),
 ("immersive_engineering", "Fase 3 - Immersive Engineering", "immersiveengineering:hammer", [
   ("Martelo de engenheiro", "Ferramenta para montar as multiblocos do IE.", "immersiveengineering:hammer", 1),
   ("Tijolos de coque", "Forno de coque do IE.", "immersiveengineering:cokebrick", 27),
   ("Tijolos de alto-forno", "Alto-forno do IE.", "immersiveengineering:blastbrick", 27),
 ]),
 ("mekanism_ae2", "Fase 4 - Mekanism e AE2", "mekanism:metallurgic_infuser", [
   ("Infusor metalúrgico", "Primeira máquina do Mekanism.", "mekanism:metallurgic_infuser", 1),
   ("Câmara de enriquecimento", "Dobra o minério.", "mekanism:enrichment_chamber", 1),
   ("Controlador ME", "O coração da rede do Applied Energistics 2.", "ae2:controller", 1),
 ]),
]
os.makedirs(os.path.join(out, "chapters"), exist_ok=True)
open(os.path.join(out, "data.snbt"), "w", encoding="utf-8").write('''{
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
open(os.path.join(out, "chapter_groups.snbt"), "w", encoding="utf-8").write("{\n\tchapter_groups: [ ]\n}\n")
prev_last = None
for idx, (fn, title, icon, quests) in enumerate(CH):
    qs = []
    prev = None
    for n, (qt, desc, item, count) in enumerate(quests):
        deps = []
        if prev: deps.append(prev)
        elif prev_last: deps.append(prev_last)
        q = qid(f"{fn}/{n}")
        dep = ("\n\t\t\tdependencies: [%s]" % ", ".join(f'"{d}"' for d in deps)) if deps else ""
        qs.append(f'''		{{{dep}
			description: ["{esc(desc)}"]
			id: "{q}"
			tasks: [{{
				count: {count}L
				id: "{qid(f"{fn}/{n}/task")}"
				item: {{ Count: 1b, id: "{item}" }}
				type: "item"
			}}]
			title: "{esc(qt)}"
			x: {n * 2}.0d
			y: 0.0d
		}}''')
        prev = q
    prev_last = prev
    open(os.path.join(out, "chapters", fn + ".snbt"), "w", encoding="utf-8").write(f'''{{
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
