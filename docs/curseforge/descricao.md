# Apocalypse Survival - Wasteland

> **Beta.** Every 26.12.* version (26.12.0.0 onward) is a **beta**: the pack is still in development, and content,
> recipes and balance may change between versions. Back up your worlds before updating.

**Minecraft 1.20.1 · Forge 47.4.32 · 88 mods**

The world ended. The cities are ruins, the dead walk, and every seventh night they come for you in a horde that is bigger than the last one. Scavenge the wasteland, rebuild industry from scrap, and climb from a rusty pistol to a .50 BMG rifle forged with Mekanism alloys. Do it before the horde of day 70 shows up.

Apocalypse Survival - Wasteland is a hard post-apocalyptic survival pack built around one question: **how long can you last?** The difficulty is tied to the world day, so the longer you survive, the harder it gets.

## Highlights

### 🧟 Zombies only, and they keep getting stronger
- Only zombies and mutants spawn in the Overworld. No skeletons, creepers, spiders, phantoms or patrols. The Nether and the End are vanilla.
- Every zombie is born stronger as days pass: **+10% health, +5% damage and +0.5 armor every 10 days**, capped at day 150 (+150% / +75% / +7.5).
- Elite zombies (Champions) go from 1% of spawns (tier 1) to 20% (tiers 1 to 5).
- New threats unlock over time: zombie players and light mutations on day 21, rotten mutants and mutant zombies on day 42, mutant brutes, Immortal and Dead Beard on day 70.
- Extra night spawns in dark places from day 30, and again from day 60. A lit base stays safe.

### 🌑 Hordes that grow with the days (The Hordes)
- A horde every 7 days (days 7, 14, 21…), starting at midnight. You can't sleep through it.
- 6 waves of `20 + 8 × (day ÷ 7)` zombies: 28 per wave on day 7, 100 per wave on day 70, capped at 160 per wave.
- At most 250 horde zombies alive at once per player. In a group each wave shrinks by 25% per nearby player, so teams get a bigger horde without it multiplying out of control.

### 🔫 TaCZ guns in 4 tiers, tied to industry
Every gun comes from the Gun Smith Table, which itself needs Create brass, gears and a precision mechanism. 128 guns and 29 attachments are split into tiers:

| Tier | Guns | What you need |
|---|---|---|
| T1 Survival | pistols, revolvers, pump and double-barrel shotguns, lever-action | iron, brass sheets, andesite alloy (Create) |
| T2 Workshop | SMGs, assault rifles | steel and steel mechanism (Create: The Factory Must Grow), precision mechanism |
| T3 Industry | battle rifles, DMRs, bolt-action snipers, auto shotguns, magnums, grenade launchers, LMGs | Immersive Engineering steel and electronic components, gun barrels |
| T4 Heavy Arsenal | .338/.50 snipers, heavy machine guns, minigun, RPG | Mekanism reinforced alloy and advanced circuits, plus a **Mutant Core** |

- **Mutant Core:** dropped by mutant zombies, mutant brutes, Immortal and Dead Beard, and sometimes by any zombie killed on a horde night.
- Heavy ammo (.308, .338, .50 BMG, .500) needs steel.
- Strong scopes and suppressors are tiered too.
- **Potion-coated guns:** combine a gun with a potion at a crafting table to coat the next 12 shots with its effect. Instant Health hurts zombies!

### ✨ Apotheosis on guns
With Apotheosis Modern Ragnarok, TaCZ guns get rarities, affixes, sockets and gems. You can reforge and enchant them. Crits, life steal, fire and cold damage and armor pierce all work on bullets. The pack also makes **Projectile Damage** multiply every shot.

### ⚙️ Technology: Create, TFMG, Immersive Engineering, Mekanism, AE2
Progression goes Create → Create: The Factory Must Grow → Immersive Engineering → Mekanism and Applied Energistics 2. FTB Quests chapters guide each step. Almost Unified merges duplicate metals and ores, with TFMG steel as the canonical steel.

### 🚗 Cars, planes and helicopters
- **Cars** (Ultimate Car Mod), built part by part in a workshop: body, wheels, engine, tank and battery. They run on TFMG gasoline and diesel. Engines need a Scrapped Engine Block and the bigger ones an Electronic Injection Module, found only as loot.
- **Planes** (Immersive Aircraft) run on TFMG gasoline, diesel and kerosene. Lava is not a fuel.
- **Helicopters** (Civilian Aviation): the light Dragonfly needs a Military Rotor Kit and the heavy Ranger an Avionics Panel. Both come only from radio towers, airdrops, labs and military loot (the first rotor kit is a quest reward).

### 🎒 Survival and quality of life
- **Sophisticated Backpacks and Storage**, Lootr chests, Corpse graves, Inventory Sorter.
- **Legendary Survival Overhaul**: temperature, thirst and localized body damage.
- **Tree Harvester:** chopping one log with an axe fells the whole tree and replants the sapling. Sneak to cut a single log.
- **FTB Ultimine:** up to 64 blocks, costs hunger.
- **The Lost Cities** (wasteland profile): ruined cities everywhere, plus Structory and Cinch's Abandoned Houses.
- **HUD:** Xaero's minimap at the top right, the current day below it, and a compact panel with the day, the next horde, the current zombie bonus and the difficulty.

## Difficulty curve

Values for a single player, applied to every zombie and mutant at the moment it spawns.

| Horde day | Zombies per wave | Total per night (6 waves) | Health | Damage | Armor | Elites |
|---|---|---|---|---|---|---|
| 7 | 28 | 168 | +0% | +0% | +0 | 1% (T1) |
| 14 | 36 | 216 | +10% | +5% | +0.5 | 4% (T1) |
| 21 | 44 | 264 | +20% | +10% | +1 | 4% (T1) |
| 35 | 60 | 360 | +30% | +15% | +1.5 | 8% (T1–2) |
| 42 | 68 | 408 | +40% | +20% | +2 | 8% (T1–2) |
| 63 | 92 | 552 | +60% | +30% | +3 | 12% (T1–3) |
| 70 | 100 | 600 | +70% | +35% | +3.5 | 12% (T1–3) |
| 91 | 124 | 744 | +90% | +45% | +4.5 | 16% (T1–4) |
| 105 | 140 | 840 | +100% | +50% | +5 | 16% (T1–4) |
| 126 | 160 | 960 | +120% | +60% | +6 | 20% (T1–5) |
| 154+ | 160 | 960 | +150% (cap) | +75% (cap) | +7.5 (cap) | 20% (T1–5) |

Extra night spawns start on day 30 and get denser on day 60.

## Requirements
- **RAM:** allocate **8 GB** (6 GB minimum; 10 GB with the heavy shader plus extra entity packs; more than 12 GB does not help). The pack suggests 8 GB to the CurseForge app. In the CurseForge app: Settings → Minecraft → Java Settings → Allocated Memory.
- The CurseForge app installs Forge 47.4.32 and Java automatically.
- **Shader on by default:** Complementary Unbound with a "polluted sky" profile (dense, close fog, washed-out colors, dusty yellow sky, orange sunrise and sunset, soot-colored clouds, puddles in the rain). Textures made for this pack in the style of its cover: peeling concrete, sooty bricks, rusted metal and burnt wood (Apocalypse Survival - World), a rusted metal interface (Apocalypse Survival - Interface), dry grass colors and Tissou's Zombie Pack on top. It needs a dedicated GPU (GTX 1060 / RX 580 or better for ~60 FPS at 10 chunks). On a weaker PC press **F7** and pick **MakeUp Ultra Fast** (light) or turn shaders off.
- The texts the pack adds (quests and HUD) are in Brazilian Portuguese. Mod items and menus follow your game language.

## Changed keybinds
Vanilla, TaCZ and the other mods had many key conflicts. The pack ships conflict-free **default** keys through Default Options. "Reset" in the Controls menu goes back to the pack default, and keys you already changed are kept on updates.

| Action | Key |
|---|---|
| Reload shaders (Oculus) | **F6** |
| Shader pack selection (Oculus) | **F7** |
| Aircraft dismount / boost (Immersive Aircraft) | X / Caps Lock |
| Car engine / horn / car menu (Ultimate Car Mod) | Alt+R / Alt+B / Alt+I |
| New waypoint / enlarge minimap (Xaero) | J / Ctrl+Z |
| Curios / body health (LSO) / death history (Corpse) | Alt+G / Alt+H / Alt+U |
| Backpack interaction / cannon pitch mode (CBC) | Alt+C / Alt+V |
| Mekanism helmet / chest / legs / boots / HUD | Ctrl+V / Ctrl+G / Ctrl+J / Ctrl+B / Ctrl+H |
| TFMG gear up / gear down / custom button | ↑ / ↓ / → |

TaCZ keeps R (reload), G (fire mode), H (inspect), V (melee), C (crawl) and Z (refit). The Controlling mod adds search and a conflict filter to the Controls screen.

## Main mods
TaCZ (Timeless and Classics Zero) + Daffa's Arsenal + LesRaisins Tactical Equipements + TaCZ Durability · The Hordes · Mutants and Zombies · Mutant Monsters · Rotten Creatures · Champions Unofficial · Improved Mobs · In Control! · Create + The Factory Must Grow + Crafts & Additions + Big Cannons + TaCZ Automation · Immersive Engineering · Mekanism (+ Generators, Tools) · Applied Energistics 2 + Applied Mekanistics · Apotheosis + Apotheosis Modern Ragnarok · Immersive Aircraft + Civilian Aviation · Ultimate Car Mod · The Lost Cities + Nolando Apocalypse · Sophisticated Backpacks / Storage · Legendary Survival Overhaul · FTB Quests / Ultimine · KubeJS · Xaero's Minimap and World Map · Embeddium + Oculus + ModernFix + FerriteCore.

## Credits
All mods are downloaded from CurseForge and belong to their authors. Thank you to everyone who made this pack possible:

| Mod | Author(s) | Side |
|---|---|---|
| [\[TACZ Addons\] Daffa's Arsenal](https://www.curseforge.com/minecraft/mc-mods/tacz-addons-daffas-arsenal) | dafafatan | both |
| [\[TACZ\] LesRaisins Tactical Equipements](https://www.curseforge.com/minecraft/mc-mods/tacz-lesraisins-tactical-equipements) | xjqsh, LesRaisinsStudio | both |
| [\[TaCZ\] Timeless and Classics Zero Guns](https://www.curseforge.com/minecraft/mc-mods/timeless-and-classics-zero) | nekocrane, f1zeil, maydaymemory, TartaricAcid | both |
| [Advanced Wall Climber API](https://www.curseforge.com/minecraft/mc-mods/advanced-wall-climber-api) | Nyfaria | both |
| [Almost Unified](https://www.curseforge.com/minecraft/mc-mods/almostunified) | AlmostReliable, Relentless, Lytho | both |
| [Ambience Mini](https://www.curseforge.com/minecraft/mc-mods/ambience-mini) | Molybdenum042 | both |
| [AmbientSounds 6](https://www.curseforge.com/minecraft/mc-mods/ambientsounds) | CreativeMD | client |
| [Apotheosis](https://www.curseforge.com/minecraft/mc-mods/apotheosis) | Shadows_of_Fire | both |
| [Apotheosis Modern Ragnarok: Zero](https://www.curseforge.com/minecraft/mc-mods/apotheosis-modern-ragnarok) | chloe_koopa | both |
| [Apothic Attributes](https://www.curseforge.com/minecraft/mc-mods/apothic-attributes) | Shadows_of_Fire | both |
| [Applied Energistics 2](https://www.curseforge.com/minecraft/mc-mods/applied-energistics-2) | thetechnici4n, shartte, TeamAppliedEnergistics | both |
| [Applied Mekanistics](https://www.curseforge.com/minecraft/mc-mods/applied-mekanistics) | ramidzkh, shartte, thetechnici4n | both |
| [Architectury API](https://www.curseforge.com/minecraft/mc-mods/architectury-api) | shedaniel, Juicebus, MaxNeedsSnacks, st0x0ef | both |
| [Atlas Lib](https://www.curseforge.com/minecraft/mc-mods/atlas-lib) | smileycorp | both |
| [Balm](https://www.curseforge.com/minecraft/mc-mods/balm) | BlayTheNinth | both |
| [Champions Unofficial](https://www.curseforge.com/minecraft/mc-mods/champions-unofficial) | kyogi, PickAID | both |
| [Cinch's Abandoned Houses](https://www.curseforge.com/minecraft/mc-mods/cinchs-abandoned-houses) | Cinchtail | both |
| [Civilian Aviation - Immersive Aircraft - Planes and Helicopters](https://www.curseforge.com/minecraft/mc-mods/civilian-aviation) | Mr_Mulle, VellEagle | both |
| [Collective](https://www.curseforge.com/minecraft/mc-mods/collective) | Serilum | both |
| [Controlling](https://www.curseforge.com/minecraft/mc-mods/controlling) | Jaredlll08 | client |
| [Corpse](https://www.curseforge.com/minecraft/mc-mods/corpse) | henkelmax | both |
| [Create](https://www.curseforge.com/minecraft/mc-mods/create) | simibubi, IThundxr | both |
| [Create Big Cannons](https://www.curseforge.com/minecraft/mc-mods/create-big-cannons) | rbasamoyai | both |
| [Create Crafts & Additions](https://www.curseforge.com/minecraft/mc-mods/createaddition) | MRHminer | both |
| [Create: TaCZ Automation](https://www.curseforge.com/minecraft/mc-mods/create-tacz-automation) | TerraPixel | both |
| [Create: The Factory Must Grow](https://www.curseforge.com/minecraft/mc-mods/create-industry) | Dr_Mango_Tea | both |
| [CreativeCore](https://www.curseforge.com/minecraft/mc-mods/creativecore) | CreativeMD | both |
| [Curios API](https://www.curseforge.com/minecraft/mc-mods/curios) | TheIllusiveC4 | both |
| [Default Options](https://www.curseforge.com/minecraft/mc-mods/default-options) | BlayTheNinth | both |
| [Embeddium](https://www.curseforge.com/minecraft/mc-mods/embeddium) | FiniteReality | client |
| [Entity Culling Fabric/Forge](https://www.curseforge.com/minecraft/mc-mods/entityculling) | tr7zw | client |
| [FerriteCore ((Neo)Forge)](https://www.curseforge.com/minecraft/mc-mods/ferritecore) | malte0811 | both |
| [FTB Library (NeoForge)](https://www.curseforge.com/minecraft/mc-mods/ftb-library-forge) | FTB, FTBTeam | both |
| [FTB Quests (NeoForge)](https://www.curseforge.com/minecraft/mc-mods/ftb-quests-forge) | FTB, FTBTeam | both |
| [FTB Teams (NeoForge)](https://www.curseforge.com/minecraft/mc-mods/ftb-teams-forge) | FTB, FTBTeam | both |
| [FTB Ultimine (NeoForge)](https://www.curseforge.com/minecraft/mc-mods/ftb-ultimine-forge) | FTB, FTBTeam | both |
| [GuideME](https://www.curseforge.com/minecraft/mc-mods/guideme) | shartte | both |
| [ImmediatelyFast](https://www.curseforge.com/minecraft/mc-mods/immediatelyfast) | RaphiMC | client |
| [Immersive Aircraft](https://www.curseforge.com/minecraft/mc-mods/immersive-aircraft) | Conczin | both |
| [Immersive Engineering](https://www.curseforge.com/minecraft/mc-mods/immersive-engineering) | BluSunrize, Sky_Som, malte0811 | both |
| [Improved Mobs (Forge, NeoForge)](https://www.curseforge.com/minecraft/mc-mods/improved-mobs) | flemmli97 | both |
| [In Control!](https://www.curseforge.com/minecraft/mc-mods/in-control) | McJty | both |
| [Inventory Sorter](https://www.curseforge.com/minecraft/mc-mods/inventory-sorter) | cpw | both |
| [Jade 🔍](https://www.curseforge.com/minecraft/mc-mods/jade) | Snownee | both |
| [Just Barricades](https://www.curseforge.com/minecraft/mc-mods/just-barricades) | Tejty | both |
| [Just Enough Items (JEI)](https://www.curseforge.com/minecraft/mc-mods/jei) | mezz | both |
| [KubeJS](https://www.curseforge.com/minecraft/mc-mods/kubejs) | Lat | both |
| [Legendary Survival Overhaul](https://www.curseforge.com/minecraft/mc-mods/legendary-survival-overhaul) | legendary_workshop, Alex_Hashtag, armkath, krampus_there | both |
| [Lootr (Forge & NeoForge)](https://www.curseforge.com/minecraft/mc-mods/lootr) | Noobanidus, ZestyBlaze, embeddedt | both |
| [Lost Cities Modern Tweaks](https://www.curseforge.com/minecraft/mc-mods/lost-cities-modern-tweaks) | morriswmz | both |
| [Mekanism](https://www.curseforge.com/minecraft/mc-mods/mekanism) | bradyaidanc, thommy101, pupnewfster, Thiakil | both |
| [Mekanism Generators](https://www.curseforge.com/minecraft/mc-mods/mekanism-generators) | bradyaidanc, thommy101, pupnewfster, Thiakil | both |
| [Mekanism The Factory Must Grow Compatibility](https://www.curseforge.com/minecraft/mc-mods/mekanism-the-factory-must-grow-compatibility) | AkacioBahno | both |
| [Mekanism Tools](https://www.curseforge.com/minecraft/mc-mods/mekanism-tools) | bradyaidanc, pupnewfster, Thiakil, thommy101 | both |
| [MezzConfig](https://www.curseforge.com/minecraft/mc-mods/mezzconfig) | mezz | both |
| [ModernFix](https://www.curseforge.com/minecraft/mc-mods/modernfix) | embeddedt | both |
| [Mutant Monsters](https://www.curseforge.com/minecraft/mc-mods/mutant-monsters) | Fuzs | both |
| [Mutants and Zombies](https://www.curseforge.com/minecraft/mc-mods/mutants-and-zombies) | MCModsPete | both |
| [Nolando Apocalypse](https://www.curseforge.com/minecraft/mc-mods/nolando-apocalypse) | nolandooo | both |
| [Oculus](https://www.curseforge.com/minecraft/mc-mods/oculus) | Asek3 | client |
| [Patchouli](https://www.curseforge.com/minecraft/mc-mods/patchouli) | Vazkii | both |
| [Placebo](https://www.curseforge.com/minecraft/mc-mods/placebo) | Shadows_of_Fire | both |
| [Platform](https://www.curseforge.com/minecraft/mc-mods/platform) | BlackGear | both |
| [Puzzles Lib](https://www.curseforge.com/minecraft/mc-mods/puzzles-lib) | Fuzs | both |
| [Rationcraft](https://www.curseforge.com/minecraft/mc-mods/rationcraft) | Squeekblach | both |
| [Rhino](https://www.curseforge.com/minecraft/mc-mods/rhino) | Lat | both |
| [Ritchie's Projectile Library](https://www.curseforge.com/minecraft/mc-mods/ritchies-projectile-library) | rbasamoyai | both |
| [Rotten Creatures](https://www.curseforge.com/minecraft/mc-mods/rotten-creatures) | fusionstudiomc, jonah_fuses, BlackGear | both |
| [Searchables](https://www.curseforge.com/minecraft/mc-mods/searchables) | Jaredlll08 | client |
| [Security Craft](https://www.curseforge.com/minecraft/mc-mods/security-craft) | Geforce132, bl4ckscor3, Redstone_Dubstep | both |
| [Simple Hearts](https://www.curseforge.com/minecraft/mc-mods/simple-hearts) | underwork_ | both |
| [SnAssets Library - Particles](https://www.curseforge.com/minecraft/mc-mods/snassets-library-particles) | Mr_Mulle | both |
| [Sophisticated Backpacks](https://www.curseforge.com/minecraft/mc-mods/sophisticated-backpacks) | P3pp3rF1y | both |
| [Sophisticated Core](https://www.curseforge.com/minecraft/mc-mods/sophisticated-core) | P3pp3rF1y | both |
| [Sophisticated Storage](https://www.curseforge.com/minecraft/mc-mods/sophisticated-storage) | P3pp3rF1y | both |
| [Sound Culling](https://www.curseforge.com/minecraft/mc-mods/sound-culling) | Cukkoo | client |
| [spark](https://www.curseforge.com/minecraft/mc-mods/spark) | Iucko | both |
| [Structory](https://www.curseforge.com/minecraft/mc-mods/structory) | botanydev | both |
| [TACZ: Durability (Timeless and Classics Guns)](https://www.curseforge.com/minecraft/mc-mods/tacz-durability) | jeducklet | both |
| [TenshiLib (Forge/NeoForge)](https://www.curseforge.com/minecraft/mc-mods/tenshilib) | flemmli97 | both |
| [The Hordes](https://www.curseforge.com/minecraft/mc-mods/the-hordes) | smileycorp | both |
| [The Lost Cities](https://www.curseforge.com/minecraft/mc-mods/the-lost-cities) | McJty | both |
| [Tree Harvester](https://www.curseforge.com/minecraft/mc-mods/tree-harvester) | Serilum | both |
| [Ultimate Car Mod](https://www.curseforge.com/minecraft/mc-mods/ultimate-car-mod) | henkelmax | both |
| [Voidless Framework](https://www.curseforge.com/minecraft/mc-mods/voidless-framework) | VoidlessMedia | both |
| [Xaero's Minimap](https://www.curseforge.com/minecraft/mc-mods/xaeros-minimap) | xaero96 | client |
| [Xaero's World Map](https://www.curseforge.com/minecraft/mc-mods/xaeros-world-map) | xaero96 | client |

---

# Português (PT-BR)

> **Versão beta.** Todas as versões da série 26.12.* (26.12.0.0 em diante) são **beta**: o pack ainda está em
> desenvolvimento, e conteúdo, receitas e balanceamento podem mudar entre versões. Faça backup dos mundos antes de atualizar.

**Minecraft 1.20.1 · Forge 47.4.32 · 88 mods**

O mundo acabou. As cidades estão em ruínas, os mortos andam, e a cada sete noites eles vêm atrás de você numa horda maior que a anterior. Saqueie o que sobrou, reconstrua a indústria a partir da sucata e saia de uma pistola enferrujada até um fuzil .50 BMG feito com ligas do Mekanism, antes que chegue a horda do dia 70.

Apocalypse Survival - Wasteland é um modpack de sobrevivência pós-apocalíptica difícil, construído em torno de uma pergunta: **quanto tempo você aguenta?** A dificuldade segue o dia do mundo: quanto mais você sobrevive, mais difícil fica.

## Destaques
- **Só zumbis e mutantes** no Overworld, nada de esqueletos, creepers, aranhas, phantoms ou patrulhas. Nether e End vanilla.
- **Dificuldade progressiva:** a cada 10 dias os zumbis nascem com +10% de vida, +5% de dano e +0,5 de armadura, até o teto no dia 150 (+150% / +75% / +7,5). Elites do Champions vão de 1% (T1) a 20% (T1–T5). Spawn noturno extra em lugares escuros a partir dos dias 30 e 60.
- **Hordas que crescem com os dias** (The Hordes): a cada 7 dias, à meia-noite, sem dormir. São 6 ondas de `20 + 8 × (dia ÷ 7)` zumbis (100 por onda no dia 70, teto de 160) e no máximo 250 vivos por jogador. Em grupo, cada onda encolhe 25% por jogador próximo.
- **Armas TaCZ em 4 tiers ligados à indústria:**
  - T1: ferro e latão do Create.
  - T2: aço e mecanismos do TFMG.
  - T3: componentes e canos do Immersive Engineering.
  - T4: ligas e circuitos do Mekanism, mais o **Núcleo Mutante**, que cai de mutantes e de zumbis em noite de horda.
  - Munição pesada exige aço. Arma + poção na bancada reveste 12 tiros com o efeito (Cura instantânea fere zumbis).
- **Apotheosis nas armas:** raridade, afixos, sockets e gemas nas armas TaCZ. O Dano de projétil multiplica cada tiro.
- **Tecnologia:** Create → TFMG → Immersive Engineering → Mekanism e AE2, com quests do FTB Quests em cada etapa.
- **Carros, aviões e helicópteros:** carros do Ultimate Car Mod montados peça por peça na oficina, a gasolina e diesel do TFMG (o motor pede o Bloco de Motor Sucateado e o Módulo de Injeção, que só saem de loot); aviões do Immersive Aircraft; helicópteros do Civilian Aviation com o Kit de Rotor Militar e o Painel de Aviônica (torres de rádio, airdrops, laboratórios e base militar).
- **Mochilas e sobrevivência:** Sophisticated Backpacks e Storage, Lootr, Corpse, Legendary Survival Overhaul (temperatura, sede, dano por parte do corpo), Tree Harvester (corta a árvore inteira e replanta) e FTB Ultimine (até 64 blocos).
- **HUD:** minimapa do Xaero no canto superior direito, "Dia N" logo abaixo e um painel compacto com o dia, a próxima horda, o bônus atual dos zumbis e a dificuldade.

A tabela completa da curva de dificuldade está na seção em inglês acima.

## Requisitos
- **RAM:** reserve **8 GB** (mínimo 6 GB; 10 GB com o shader pesado e packs extras de entidade; mais de 12 GB não ajuda). O pack sugere 8 GB ao app CurseForge. No app CurseForge: Configurações → Minecraft → Java Settings → Allocated Memory.
- O app instala o Forge 47.4.32 e o Java sozinho.
- **Shader ligado por padrão:** Complementary Unbound com perfil "céu poluído" (neblina densa e perto, cores lavadas, céu amarelado de poeira, amanhecer e entardecer laranja, nuvens cor de fuligem, poças na chuva). Texturas feitas para este pack no estilo da capa: concreto descascado, tijolo com fuligem, metal enferrujado e madeira queimada (Apocalypse Survival - World), interface de metal enferrujado (Apocalypse Survival - Interface), cores de grama seca e o Tissou's Zombie Pack no topo. Pede placa de vídeo dedicada (GTX 1060 / RX 580 ou melhor para ~60 FPS com 10 chunks). Em PC fraco aperte **F7** e escolha o **MakeUp Ultra Fast** (leve) ou desligue os shaders.

## Atalhos alterados
As teclas padrão vêm sem conflito pelo Default Options. Quem já mudou uma tecla não perde a mudança nas atualizações.
- Recarregar shaders: **F6**. Seleção de shaders: **F7**.
- Desmontar aeronave: X. Boost: Caps Lock.
- Carro: liga o motor Alt+R, buzina Alt+B, menu do carro Alt+I.
- Waypoint do Xaero: J. Ampliar minimapa: Ctrl+Z.
- Curios: Alt+G. Saúde do corpo (LSO): Alt+H. Histórico de mortes: Alt+U.
- Interação da mochila: Alt+C. Modo da carreta (CBC): Alt+V.
- Mekanism, capacete / peito / pernas / botas / HUD: Ctrl+V / Ctrl+G / Ctrl+J / Ctrl+B / Ctrl+H.
- TFMG, marcha + / marcha − / botão: ↑ / ↓ / →.
- O TaCZ mantém R, G, H, V, C e Z.

## Créditos
Todos os mods são baixados do CurseForge e pertencem aos seus autores (lista completa na seção em inglês). Obrigado a todos eles.
