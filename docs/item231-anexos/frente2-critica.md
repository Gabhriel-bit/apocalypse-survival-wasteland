# Frente 2: crítica independente (loot por tipo de estrutura e comida)

Revisão feita em 24/12/2026, sem alterar o repo. Fontes que conferi eu mesmo:
- jars do pack em `cetus/tools/jarcache` e o código do Lost Cities já decompilado em `cetus/tools/decomp/lc`;
- classes decompiladas por mim com o `vineflower.jar`: KubeJS 2001.6.5 (`loot/*`, `UtilsJS`), Lootr 0.7.36 (`MixinLevelChunk`, `TileTicker`, `LootrChestBlockEntity`), IE 10.2.0 (`JerrycanItem`) e Minecraft 1.20.1 (`TimeCheck` e o registro de condições, a partir do `1.20.1.jar` da instalação local do CurseForge);
- jars baixados para pastas novas em `/tmp/crit2/`: Survival Instinct (cópia do pesquisador, sha1 `a2dbab6a…`), LootJS 2.13.1, Rationcraft 1.3.7, MRE 2.0.0 e Hospitals 4.1.0;
- APIs: Modrinth (`/v2/project`, `/version`), cfwidget, e `api.curse.tools` (espelho da API do CurseForge, que devolve `allowModDistribution`);
- `docs/TIERS.md`, `docs/AMMO_MATRIX.md`, `docs/PROGRESSAO.md`, `docs/LOOT.md`, `tier_mundo.js`, `loot_armas.js`, `lostcities-server.toml`.

---

## 1. Tabela de vereditos

### 1.1 Mods

| Item | Arquivo 1.20.1 Forge conferido | CF / allowModDistribution | Veredito |
|---|---|---|---|
| **Survival Instinct** (`survival-instinct`, CF 1242915) | `survival_instinct-1.0.2-forge-1.20.1.jar`, CF 7357198, 20/12/2025 (Modrinth 23/12/2025). Sem arquivo novo há 1 ano. 3,3 M downloads | sim / **true** | **APROVADO COM RESSALVA** (ver abaixo) |
| **Rationcraft** (`rationcraft`, CF 303156) | `rationcraft-1.3.7-forge-1.20.1.jar`, CF 6915131, 22/08/2025 | sim / true | **APROVADO COM RESSALVA**: precisa de Voidless Framework (CF 1071808, `voidlessframework-1.3.4-forge-1.20.1.jar`, ARR, allowModDistribution true); tem GLM próprio que injeta latas em igloo, mineshaft, stronghold e vila (algumas dessas tabelas estão hoje no `chestloot` do LC); as bebidas não hidratam no LSO sem datapack |
| **MRE: Military Rations** (`mre-military-rations`, CF 1806834; Modrinth `mre-mod`) | CF 9625783 `mre-2.0.0-mc1.20.1-forge.jar`, 15/11/2026 (no Modrinth o nome é `mre-2.0.0+mc1.20.1-forge.jar`). MIT. 1 item (`mre_mod:military_mre`), 1 mixin cliente no `ItemRenderer` (modelo 3D), refmap presente | sim / true | **APROVADO COM RESSALVA**: redundante se entrar o Survival Instinct (que já tem `mre` e `military_can`) ou o Rationcraft; projeto novo (945 downloads, um autor) |
| **LootJS** (`lootjs`, CF 570630) | CF 7551186 `lootjs-forge-1.20.1-2.13.1.jar`, 30/01/2026. mods.toml: **KubeJS obrigatório** `[2001.6.4-build.120,)` (o pack tem 2001.6.5-build.26, atende), Forge `[47.1.0,)`, LGPL-3.0, `side=BOTH` | sim / true | **APROVADO COM RESSALVA**: só na fase 2. `LootContextJS` tem `getPosition()` (Vec3), `getLevel()` (ServerLevel), `getPlayer()`, `getLuck()` e `addLoot(...)`; a API `LostCities.lostCitiesImp.getLostInfo(level)` e `LostSoulData.getSoulData(level, cx, cz, lost)` existem. Falta testar no jogo |
| **First Aid** (CF 276837) | `firstaid-1.20.1-1.1.jar`, 14/07/2024 | sim / true | **REJEIÇÃO CONFIRMADA**: o pack tem `Localized Body Damage Enabled = true` no LSO; seriam dois sistemas de vida por membro |
| **Tough As Nails** (CF 246391) | `ToughAsNails-forge-1.20.1-9.2.0.171.jar` (só **beta**, 16/10/2024). Dependência GlitchCore (já no pack) | sim / true | **REJEIÇÃO CONFIRMADA**: o LSO do pack tem `Thirst Enabled` e `Temperature Enabled` = true |
| **jay medical** (`jay-medical`) | Modrinth `jaymedical-1.0.1.jar`, 08/05/2026, CC-BY-4.0. **Não existe no CurseForge** (a busca no CF não acha) | não | **REJEIÇÃO CONFIRMADA**: duplica o LSO (derrubado, sangramento, fratura) e só iria em overrides |
| Soldier's Delight (CF 1089483) | `soldiersdelight-1.2-forge-1.20.1.jar`, 25/08/2025 | sim | Concordo com "só se entrar Farmer's Delight" (não verifiquei o jar) |
| Zoni's War Supplies (CF 1125684) | `zonis_war_supplies-1.3-forge-1.20.1.jar`, 07/03/2025 | sim | Concordo com "não" |
| Provisioner's Delight (CF 1552289) | `provisionersdelight-0.9.31.jar`, 17/09/2026 | sim | Concordo com "bom, mas puxa Farmer's Delight" (não verifiquei o jar) |
| Farmer's Delight (CF 398521) | `FarmersDelight-1.20.1-1.3.4.jar`, 29/08/2026 | sim | Concordo |
| Spice of Life: Onion (CF 878047) | `SoLOnion_FORGE_v1.4.5_mc1.20.1.jar`, 16/10/2024 | sim | Concordo (baixa prioridade) |
| Diet | CF **443570** existe (o pesquisador marcou como não verificado), allowModDistribution true, parado desde 24/10/2023 | sim | Concordo (opcional, parado) |
| Medical Remedies (CF 1185929) | `marbledsfirstaid-1.20.1forge-1.3.0.0.jar`, 08/11/2026 | sim | Concordo com "não" |
| Hospitals (CF 1225640) | `hospitals-4.1.0-forge-1.20.1.jar`, 07/12/2026, **23 MB** | sim | **Concordo com "opcional", com correção**: os NPCs `DoctorEntity`/`NurseEntity` não nascem sozinhos (não há biome modifier nem entidade no NBT da estrutura), mas o mod **adiciona uma estrutura própria `hospitals:pharmacy`** no worldgen, sem loot, que a pesquisa não citou |
| Zombie Siege (CF 1064477) | `zombie_siege_content_pack-1.0.5.jar`, 09/04/2025 | sim | Concordo com "não" |
| Loot Integrations (CF 580689) | `lootintegrations-1.20.1-4.9.jar`, 12/11/2026 | sim | Concordo com "fora" (não verifiquei Cupboard) |
| Loot Journal | CF **700723** (`loot_journal-7.1.0-1.20.1-forge.jar`, 09/12/2026) | sim | Concordo: fora do escopo |
| Cans mod, MREs (Timothaty) | só Modrinth | não | Concordo com "não" |

**Ressalvas do Survival Instinct (SI)**, todas conferidas no jar:
1. **Licença:** o mods.toml diz `Academic Free License v3.0` e o Modrinth diz ARR. No CurseForge isso não importa: o mod vai por projectID/fileID no manifest e `allowModDistribution` é **true**. Pode entrar como dependência.
2. **Mobs:** confirmado, nenhum mob. As 3 entidades são projéteis (`HomemadeBombProyectile`, `Molotov`, `NailProyectile`). Os 14 NBT de estrutura não têm spawner.
3. **Armaduras fora da progressão (mais grave que "coletes fortes"):** Juggernaut tem 23 de armadura e 3 de toughness; Exo Heavy tem **27 de armadura e 4 de toughness**, acima da netherite (20/3). Com afixos do Apotheosis, ficam muito fortes. A cadeia sai de loot do próprio SI: Kevlar I–III vêm de `hardware_loot`, `fire_station` e `military_loot`; o `smithing_template_prototype` e o `exo_component` vêm de `facility_loot`. Precisa remover ou trocar essas receitas por KubeJS (por exemplo, exigir aço IE/TFMG e Projeto) ou bloquear os itens.
4. **Cura que briga com o LSO:** a bandagem do SI dá **Regeneração II por 40 s** e remove o sangramento do próprio SI. É a mesma sobreposição usada para recusar Zoni's e Medical Remedies. Os médicos do SI (bandage, medkit_bag, morphine, adrenaline, antibiotics) devem sair das tabelas e das receitas, ou ser rebalanceados. Senão a pesquisa se contradiz.
5. **Explosivos e armas:** `homemade_impact_bomb` explode com força 3 e `ExplosionInteraction.TNT` (quebra blocos e bases), há mina caseira, molotov e **nailgun** (arma de projétil fora do TaCZ e dos tiers). Tirar das tabelas e das receitas, ou aceitar conscientemente.
6. **Minérios e materiais paralelos:** biome modifiers `forge:any` adicionam steellium e enxofre em todos os biomas, e o SI tem ferramentas e armas de steellium e alumínio. O "aluminium" do SI não tem tag `forge:ingots/aluminum`, então o Almost Unified não junta com o do TFMG. Isso polui a progressão Create → TFMG → IE.
7. **Estruturas fora da cidade e sem proteção do LC:** biomas de floresta, taiga, deserto, planície e oceano, com spacing curto (mini_market 19/18, pharmacy 21/18). O `avoidStructures` do `lostcities-server.toml` não lista nada do SI, então as estruturas podem cortar as cidades. Adicionar `survival_instinct:*` a essa lista ou aceitar. Os NBT `military_camp` e `facility` têm cerca de 4 MB descomprimidos cada. Medir o worldgen com Chunky + spark.
8. **Tabelas do SI:** são **17** de baú, não 18 (o nome é `fire_station`, não `fire_station_loot`). Várias têm `diamond`, `netherite_scrap`, `emerald`, `diamond_pickaxe` e armas brancas: precisam ser sobrescritas, como a matriz já prevê.
9. **Hidratação:** dá para resolver por datapack. O LSO 2.4.7 lê `data/<namespace do item>/legendarysurvivaloverhaul/thirst/consumables/<item>.json` com `[{"hydration":N,"saturation":F,"effects":[],"properties":{}}]`; o jar traz exemplos para `beachparty`. Vale também para as bebidas do Rationcraft.

### 1.2 Afirmações técnicas

| Afirmação da pesquisa | Veredito | O que conferi |
|---|---|---|
| `ServerEvents.chestLootTables` existe no KubeJS 2001.6.5, com `addChest`, `modify`, `addPool`, `addItem`, `addEmpty`, `addLootTable`, `addCondition`, `addFunction`, `quality`, `weight`, `setUniformRolls` | **APROVADO** | `ChestLootEventJS.addChest(id, consumer)` grava em `<ns>:chests/<path>` (então `apocalypse:farmacia` vira `apocalypse:chests/farmacia`). `LootBuilderPool.addItem(ItemStack, int weight, NumberProvider count)` existe; `[1,3]` vira `uniform(1,3)` e `1` vira `uniform(1,1)` (`UtilsJS.numberProviderOf`). `LootTableEntry.addFunction/addCondition/quality/weight` devolvem o próprio entry, então o encadeamento do exemplo 2.1 funciona. **Armadilha:** se o ID do item não existir, `addItem` devolve um entry vazio e **some sem erro**. Validar os IDs antes |
| `minecraft:time_check` com `value:{min: N*24000}` testa "dia ≥ N", com a mesma fonte do pack | **APROVADO** | O `TimeCheck` do 1.20.1 faz `level.getDayTime()`, aplica `% period` só se houver `period` e testa `(int)` contra o `IntRange`. O pack conta o dia como `floor(overworld.getDayTime()/24000)` (`dificuldade.js`, `tier_mundo.js`, `hud_dias.js`, The Hordes). É a mesma fonte, e as outras dimensões herdam o dayTime do overworld. Sem `period` o teste é absoluto, como deve ser. O `(int)` só estoura depois de ~89 mil dias. `/time set day` volta o dayTime a 1000 e "zera" os dias, mas isso já vale para o pack inteiro |
| Portões combinados com `minecraft:alternative` (`any_of`) | **ERRADO no nome** | No 1.20.1 só existem `minecraft:any_of` e `minecraft:all_of` (conferido no registro de condições do `1.20.1.jar`). `minecraft:alternative` **não existe**: a tabela inteira falharia ao carregar. Usar `any_of` |
| `entity_properties` + `{nbt:'{Tags:["cap2_ok"]}'}` testa o stage | **APROVADO** | Os stages do KubeJS/FTB são tags de entidade (`EntityTagStageProvider`). O Lootr passa `THIS_ENTITY` = jogador. Custo: o predicado NBT serializa o jogador inteiro a cada teste, mas só ao abrir um baú. Sem jogador (funil, por exemplo) o item com portão não sai |
| `quality × sorte` e sorte +0…+8 do `tier_mundo.js` | **APROVADO COM RESSALVA** | Correto (peso = `weight + quality × luck`). Mas a sorte vai até **+10** (tier 6 do NG+), o tier sobe também pelo **capítulo do mundo** (`TIER_POR_CAPITULO`), não só pelo dia, e outras fontes de sorte também contam. Como o peso de `empty` não escala, em sorte alta o "já saqueado" encolhe. Considerar ao balancear |
| Condições do LC: campos `factor`, `value`, `inpart`, `inbuilding`, `inbiome`, `belowpart`, `range`, `floor`, `cellar`, `top`, `ground`, `isbuilding`, `issphere`, `chunkx`, `chunkz` (lista ou string) | **APROVADO** | `ConditionPart.CODEC` confirma todos. `range` é a string `"min,max"` |
| "Toda condição sobrescrita precisa de entrada sem filtro, senão trava" | **APROVADO** (precisão) | `getRandomValue` devolve `null` se nada passa, e `createLoot` faz `new ResourceLocation(null)`, o que dá NPE na geração do chunk. A regra exata: em **todo contexto em que a condição é usada**, pelo menos uma entrada tem de passar. Uma entrada sem filtro garante isso |
| Exemplo 2.2: roteamento por `inbuilding` para `lcmt:highway/gas_station`, `lcmt:highway/restaurant_main` (e `lcmt:cabin`) | **ERRADO** | Esses três são prédios **espalhados** (`scattered`), que só nascem fora da cidade. O loot deles usa o `BuildingInfo` do chunk, que não tem prédio (`hasBuilding=false`), então o contexto recebe `building="<none>"` e `isBuilding()=false`. `inbuilding` **nunca** casa e `isbuilding:true` também não. No exemplo, todos os baús do posto e do restaurante caem no fallback `casa`. Usar `inpart`: `lcmt:highway/gas_station_1`, `lcmt:highway/restaurant_main_1`, `lcmt:cabin/cabin` |
| `floor`, `cellar`, `range` medem o andar do baú | **APROVADO COM RESSALVA (bug de arredondamento)** | O LC calcula `floor = (y − cityGroundLevel) / 6` com divisão inteira do Java, que trunca para zero. Os baús do **1º porão** (y−g entre −5 e −1) ficam com `floor = 0`. Consequências: `cellar:true` só pega do 2º porão para baixo; `floor:0` (a "farmácia no térreo" do exemplo) pega também o 1º porão. `top` só vale quando `floor ≥ nº de andares`, isto é, na **parte do telhado**, não no último andar habitável: "cobertura" quase nunca terá baú. Para o andar de cima, usar `range` |
| Exemplo 2.2: "o peso alto das entradas específicas faz delas o resultado quase sempre" | **ERRADO (proporção)** | As entradas genéricas passam junto, porque o LC não tem filtro de negação. No térreo do building7: casa 1 + apartamento 6 + farmácia 12 dá **63%** de farmácia. Delegacia: 8/15 = **53%**. Porão: 10/17 = **59%**. Para separar de verdade: fallback com fator 0,01 (o `factor` é float) e fatores específicos de 100 ou mais, ou condições próprias por palette |
| `chestWithoutLootChance` 0,4 por baú; `buildingWithoutLootChance` 0,35 só em prédio simples, corta loot **e** spawners; ~61% de baús vazios em prédio simples | **APROVADO** | `createLoot` testa `random < CHEST_WITHOUT_LOOT_CHANCE` antes de tudo. `noLoot = multiBuildingPos.isSingle() && r < BUILDING_WITHOUT_LOOT_CHANCE`, e os outros chunks do multiprédio copiam o canto, que nunca é `noLoot`. Com `noLoot`, `handleLoot` não agenda o loot e `handleSpawner` troca o spawner por ar. O baú fica sem tabela e o Lootr não converte (o `TileTicker` exige `lootTable != null`) |
| Lootr converte os baús do LC e passa a sorte do jogador | **APROVADO** (verificado no código, falta testar no jogo) | `MixinLevelChunk.updateBlockEntityTicker` põe na fila **todo** `RandomizableContainerBlockEntity` quando o chunk vira `LevelChunk`. O `TileTicker` troca por baú do Lootr se `lootTable != null` e a tabela não estiver na blacklist. `LootrChestBlockEntity.unpackLootTable` monta `ORIGIN`, `withLuck(player.getLuck())` e `THIS_ENTITY = player`. As opções `refresh_*`, `decay_*`, `report_unresolved_tables`, `loot_table_blacklist` e `convert_wooden_chests` existem no `ConfigManager` |
| `lrtactical:consumable` + `{ConsumableId:"lrtactical:<id>"}` com ids ibuprofen, vaseline, goldenstar, amoxycillin, carfak, ai2, cms, surv12, blood_pack, condensed_milk | **APROVADO** | Receitas `data/lrtactical/recipes/consumable/*.json` (feitas na Gun Smith Table do TaCZ). Arremessáveis: m67, rgn, smoke_grenade, flash_grenade, molotov. Corpo a corpo: baseball_bat, dagger, karambit |
| Baldes TFMG (`gasoline/diesel/kerosene/lpg/lubrication_oil/naphtha/crude_oil_bucket`), `tfmg:oil_can`, granadas e armaduras | **APROVADO** | Todos estão no `ids.json`. Os fluidos fonte `tfmg:gasoline` etc. estão no tag `forge:gasoline` |
| Galão `immersiveengineering:jerrycan` com `{Fluid:{FluidName:"tfmg:gasoline",Amount:4000}}`, capacidade de 10 baldes | **APROVADO** | `JerrycanItem.initCapabilities` devolve `new FluidHandlerItemStack(stack, 10000)` do Forge, que usa a chave `Fluid` e grava `FluidName`/`Amount`. Um `set_nbt` dá quantidade fixa; para 2–6 baldes, uma entrada por quantidade |
| NBT TaCZ `GunId`, `GunFireMode`, `GunCurrentAmmoCount`, `AmmoId`, `AttachmentId` | **APROVADO COM RESSALVA** | As chaves estão nos `*ItemDataAccessor` do TaCZ, e o airdrop do pack já usa `AmmoId`. `GunFireMode:"SEMI"` fixo pode não ser um modo válido para toda arma: copiar o NBT de uma arma da Gun Smith Table ou testar com `/give`. Também há `HasBulletInBarrel` |
| Itens LSO, Create, IE, Mekanism, CBC, SecurityCraft, Immersive Aircraft e Sophisticated Backpacks da seção 4 | **APROVADO** | 94 de 97 IDs estão no `ids.json`. Os 3 restantes (`kubejs:projeto_*`, `kit_armeiro_t*`, `nucleo_mutante`) são criados no `startup_scripts/progressao_itens.js` |
| Sobrescrever tabelas e condições em `kubejs/data/...` | **APROVADO** | Mesmo mecanismo do `kubejs/data/radiotowers/worldgen/structure_set`, que é um registro dinâmico como o das condições do LC |

### 1.3 Matriz T1–T4 contra `docs/TIERS.md` e `docs/PROGRESSAO.md`

| Ponto da matriz | Veredito | Por quê |
|---|---|---|
| `armas_t1` (glock_17, m9a4, m1911, p320, cz75, tec_9, taurus943, m870, m1897, db_short) | **APROVADO** | Todas são T1 no TIERS.md. Decisão de design: arma T1 em baú desde o dia 0 adianta o capítulo 2 ("Armas tier 1") |
| `armas_t2` "D30 **ou** `cap2_ok`" | **REJEITADO como está** | `cap2_ok` encerra o capítulo 2 (armas **T1**). As armas T2 são o objetivo do capítulo 3, e `cap3_ok` é o stage "armas T2". Com `cap2_ok`, ou só D30 sem capítulo nenhum, o baú entrega T2 antes do aço do TFMG. Isso contradiz o "nunca adianta" da 5.4. Usar `cap3_ok` (ou `any_of[cap3_ok, D90]` se quiser rede de segurança). Além disso, **aks74u e mp5k são `daffas_arsenal:`**, não `tacz:` (o TaCZ não tem esses IDs) |
| `armas_t3` (mk14, scar_h, m1014, m700, svd) com D180 **e** `cap5_ok`, só Z4, ≤ 2% | **APROVADO** | Todas são T3, e `cap5_ok` é o stage "armas T3" |
| Tabela de calibres "conforme o docs/TIERS.md" (4.3) | **ERRADO** | O TIERS.md não tem tabela de calibres. A referência certa é o `docs/AMMO_MATRIX.md` (nível = tier da primeira arma que usa a munição). Diferenças: **`tacz:500mag` é nível 3**, não T4 (a `tacz:taurus500` é T3). Faltam `tacz:762x25` (1), `tacz:68x51fury` (2), `daffas_arsenal:water` (2) e `daffas_arsenal:elektrikal` (3). Calibres são compartilhados entre tiers (12g T1/T3, 9mm e .45 T1/T2, 5.56 e 7.62×39 T2/T3, .308 e 7.62×54 T3/T4), então "munição segue o tier do calibre" só funciona como "tier mínimo" |
| `municao_t3` com D90 + `cap3_ok` | **APROVADO COM RESSALVA** | Munição antes da arma T3 (`cap5_ok`). Não quebra nada, mas não segue a regra "mesmo portão da arma" da 5.4 |
| `pecas_t3` (heavy plate, componente de aço IE, eletrônico, **cano de arma IE**) com D90 + `cap3_ok` | **APROVADO COM RESSALVA** | São os materiais da receita T3. O Projeto Armas T3 entra no sorteio em `cap3_ok`, então baú mais Projeto permitem fazer arma T3 antes do capítulo 5 (IE). Para seguir o TIERS: `gunpart_barrel` e `component_electronic` com `cap5_ok`. Obs.: o `loot_armas.js` já solta essas peças de mobs classe 3 sem portão, então o gate já é poroso |
| `sucata_t1` = pool T1 | **APROVADO COM RESSALVA** | O T1 do TIERS e do `loot_armas.js` usa `forge:plates/brass`; na matriz a chapa de latão só está em `pecas_t2`. Pôr latão (peso baixo) também em `sucata_t1` |
| `raro_projeto` (armas_t2 sempre; armas_t3 e mekanism cap3; armas_t4 e rede_me cap5) | **APROVADO** | Bate com a tabela de Projetos da PROGRESSAO.md. Faltam alto_forno (`cap2_ok`), refinaria e escavadeira (`cap3_ok`), se quiser todos |
| T4 nunca em baú; kits T3 e T4 fora | **APROVADO** | Coerente com LOOT.md e TIERS.md |

---

## 2. Correções à pesquisa

1. **`minecraft:alternative` não existe no 1.20.1.** O nome é `minecraft:any_of` (e `all_of`). Com `alternative` a tabela não carrega.
2. **O roteamento por `inbuilding` não funciona nos prédios espalhados** (posto e restaurante de estrada, cabana): o contexto tem `building="<none>"` e `isBuilding()=false`. Usar `inpart` com o nome da part (`lcmt:highway/gas_station_1`, `lcmt:highway/restaurant_main_1`, `lcmt:cabin/cabin`).
3. **Andar do baú com divisão truncada:** o 1º porão conta como `floor 0` e `cellar:false`. `top` é a parte do telhado. O exemplo 2.2 erra porão, térreo e cobertura.
4. **Os pesos do exemplo 2.2 não dão "quase sempre":** 53–63% nos rótulos. Precisa de fallback com fator mínimo (0,01) e fatores altos.
5. **Calibres:** a fonte é o `docs/AMMO_MATRIX.md`, não o TIERS.md. `tacz:500mag` é T3 e faltam 4 calibres.
6. **Portão de `armas_t2`:** deve ser `cap3_ok`, não `cap2_ok`. `aks74u` e `mp5k` são do `daffas_arsenal`.
7. **Survival Instinct:**
   - "coletes Kevlar I–IV" não são vestíveis: `TierI..IVKevlarItem` são itens comuns (pilha de 64), material de receita. As armaduras fortes são Juggernaut (23/3) e Exo Heavy (27/4), feitas a partir deles;
   - são 17 tabelas de baú, não 18;
   - o SI tem os mesmos problemas que a pesquisa usou para recusar outros mods: cura geral (Regeneração II na bandagem), explosivo que quebra blocos e uma arma de projétil (nailgun).
8. **"O LSO não mexe nas tabelas do LC"** é verdade só no sentido literal. Hoje o `chestloot` sorteia `buried_treasure`, `desert_pyramid`, `jungle_temple` e `pillager_outpost`, e o LSO injeta **`heart_fragment`** nessas tabelas por GLM. Como o pack evita pirâmide e posto avançado no worldgen, os baús da cidade são uma das fontes de fragmento de coração. Trocar o `chestloot` corta essa fonte; incluir `legendarysurvivaloverhaul:heart_fragment` em algum pool raro.
9. **Apotheosis entra em qualquer tabela nova:** as regras padrão `.*chests.*|0.3` (item afixado) e `.*chests.*|0.20` (gema) valem também para `apocalypse:chests/*`. A matriz não mostra isso; é preciso contar no balanceamento. As `apocalypse:pools/*` chamadas por `loot_table` não são afetadas, porque o GLM vê só o ID de fora.
10. **Diet está no CF (443570)** e **Loot Journal também (700723)**. O `allowModDistribution` foi lido via `api.curse.tools`: **true** para SI, Rationcraft, Voidless Framework, MRE, LootJS, First Aid e TAN.
11. **Hospitals** adiciona uma estrutura própria (`hospitals:pharmacy`, sem loot). Os NPCs não nascem sozinhos.
12. **MRE no Modrinth:** o nome do arquivo é `mre-2.0.0+mc1.20.1-forge.jar`. O `mre-2.0.0-mc1.20.1-forge.jar` é o nome no CF; os dois existem.
13. Itens que a pesquisa deixou "não verificados" e que agora estão resolvidos:
    - LootJS exige KubeJS (versão atendida);
    - os nomes `getPosition`, `getLevel` e `addLoot` existem;
    - o NBT do jerrycan é `{Fluid:{FluidName,Amount}}`;
    - a hidratação do LSO é configurável por datapack `thirst/consumables`;
    - `time_check` sem `period` funciona como "dia ≥ N".

---

## 3. Riscos

1. **Crash de worldgen:** uma condição do LC sem entrada válida para algum contexto dá NPE na geração do chunk. Gerar as condições por script, sempre com fallback, e testar com Chunky num mundo novo antes de publicar.
2. **Itens que somem em silêncio:** `addItem` do KubeJS ignora ID inválido, e um `GunId` inexistente gera uma arma vazia. Validar no carregamento, como o `lootValida()`, e checar `GunId`/`AmmoId` contra a lista do TaCZ e do Daffa's.
3. **Arredondamento de andar do LC:** rótulos por `floor`, `cellar` e `top` erram por um andar abaixo do chão. Testar com `/lostcities debug` ou abrindo baús com o Jade.
4. **Survival Instinct:** é o maior ganho de conteúdo e o maior risco de balanceamento.
   - armaduras acima da netherite;
   - bomba que quebra blocos e nailgun;
   - cura que ignora o LSO;
   - minérios novos em todos os biomas;
   - estruturas que podem cortar as cidades (incluir no `avoidStructures`);
   - MCreator, sem arquivo novo há 1 ano.

   Só entra com um script KubeJS que remova ou refaça as receitas e itens problemáticos e com as tabelas sobrescritas. Medir com spark: worldgen com Chunky e TPS numa horda.
5. **Sorte e qualidade:** com sorte +10 (NG+) e `quality` 3, um item "muito raro" de peso 1 vai a 31, e o peso de `empty` não acompanha. Escassez nos tiers altos precisa de `empty` alto ou de rolagens menores.
6. **Portões por jogador em multiplayer:** os stages são por jogador e o tier e o dia são do mundo. Um jogador novo num mundo velho ganha loot de dia alto pelo `time_check`, mas não o de capítulo. Isso é aceitável, mas precisa estar escrito.
7. **Fontes que somem ao trocar o `chestloot`:** fragmento de coração do LSO, latas do Rationcraft via vila e stronghold, e o loot vanilla que alimenta o Apotheosis. Conferir que nada de que a progressão depende saia sem substituto.
8. **Troca de condição só vale para chunks novos;** troca de tabela vale para todo baú ainda não aberto, por jogador no Lootr. Mundos existentes misturam o roteamento antigo com as tabelas novas. Documentar no changelog.
9. **LootJS (fase 2):** o GLM roda em todo sorteio de loot. Filtrar por regex de tabela, como no exemplo, e testar `getSoulData` (ele cria e marca dados do Lost Souls no chunk).
