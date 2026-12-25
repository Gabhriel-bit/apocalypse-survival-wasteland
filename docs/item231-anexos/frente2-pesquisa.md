# Frente 2: loot por tipo de estrutura (item 231)

Pesquisa feita em 24/12/2026 sem alterar o repo. Fontes:
- os jars do pack, em `cetus/tools/jarcache` (mesmos arquivos dos `.pw.toml`);
- o código do Lost Cities 7.5.13 e do Lost Souls já decompilado em `cetus/tools/decomp`;
- o índice de IDs em `cetus/tools/ids.json`;
- as APIs do Modrinth e do cfwidget (espelho do CurseForge). A API do site do CurseForge respondeu 403 e por isso o flag `allowModDistribution` não foi lido.

Legenda: **[verificado]** = conferido no jar, no código ou na API. **[não verificado]** = conclusão razoável, mas precisa de teste no jogo.

---

## 0. Resumo e recomendação

1. **Hoje o loot dos baús não depende do tipo de prédio.** Nos prédios comuns do Lost Cities, todo baú `C` usa a condição `lostcities:chestloot`. Ela sorteia entre cerca de 40 tabelas: as duas do LC (diamante, esmeralda, espada de diamante) e várias vanilla (`end_city_treasure`, `woodland_mansion`, `simple_dungeon` com peso 30, vilas etc.). O Lost Cities Modern Tweaks (LCMT) já tem baús temáticos, mas só em fábrica, shopping, prefeitura, biblioteca e centro de pesquisa, e com itens vanilla (carvão, minério cru, poção, pão). As tabelas de Cinch, Structory e Big Lost City também são 100% vanilla.
2. **Não existe no worldgen atual nenhum prédio de delegacia, hospital, farmácia ou base militar.** O que existe:
   - LC/LCMT: fábrica, shopping, prefeitura/escritório, biblioteca, centro de pesquisa, posto e restaurante de estrada, cabana e os prédios genéricos `building1`–`building8`;
   - BLC: arranha-céus, usina, armazém, navio de guerra, carros, tendas;
   - Cinch: casas abandonadas;
   - Structory: mansões, capelas, acampamentos de "outcast";
   - Radio Towers: torre e airdrop.

   Para ter os tipos que faltam há três caminhos: (a) "rotular" prédios genéricos pela condição do LC (prédio, andar, porão); (b) criar prédios próprios do LC por datapack, com props do Doomsday Decoration; (c) adicionar **Survival Instinct**, que traz farmácia, posto, minimercado, campo militar, quartel de bombeiros, loja de ferragens, casas e "facility", com loot próprio e sem mobs. Veja a seção 3.
3. **Abordagem recomendada: dados, sem mod novo obrigatório.**
   - **Tabelas próprias `apocalypse:chests/<tipo>`**, escritas em JSON ou com `ServerEvents.chestLootTables` do KubeJS 2001, que já está no pack. Os IDs das tabelas de terceiros (`lcmt:*`, `cinchsabandonedhouses:*`, `structory:*`, `big_lost_city:*`, `radiotowers:*`) são **sobrescritos** em `kubejs/data/...`, do mesmo jeito que o `airdrop_loot.json` já é hoje.
   - **Roteamento no Lost Cities:** sobrescrever as condições `lostcities:chestloot` e `lcmt:*_loot` (em `kubejs/data/<ns>/lostcities/conditions/`), separando por `inbuilding`, `inpart`, `floor`/`range`, `cellar` e `top`.
   - **Progressão por dia, sem script:** a condição vanilla `minecraft:time_check` lê o `dayTime` do mundo, que é a mesma fonte do "Dia N" do pack. O campo `quality` das entradas soma ao peso `quality × sorte`, e o `tier_mundo.js` já dá sorte +0…+8 por tier do mundo. O Lootr repassa a sorte do jogador **[verificado: `withLuck` no LootrChestBlockEntity]**.
   - **Trava por capítulo, sem script:** os stages são tags de entidade do jogador. A condição `minecraft:entity_properties` com `{"nbt":"{Tags:[\"cap2_ok\"]}"}` testa isso dentro do JSON.
   - **LootJS (opcional, fase 2)**, só para o que JSON não alcança: bônus em "prédio infestado" do Lost Souls, zona por distância do spawn e logs. Versão `lootjs-forge-1.20.1-2.13.1` (CF 570630).
4. **Comida e sobrevivência que faltam.** Candidato forte: **Survival Instinct** (enlatados, água, MRE, remédios, coletes e estruturas temáticas; avaliar desempenho, porque é feito em MCreator). Candidatos leves: **Rationcraft** (enlatados) e **MRE: Military Rations** (um item, MIT). **Recusar:** First Aid, Tough As Nails e jay medical, que duplicam ou brigam com o dano por membro, a sede e a temperatura do Legendary Survival Overhaul (LSO).
5. **Itens que já existem no pack e servem para o loot (seção 4):**
   - remédios do LSO e do lrtactical (ibuprofeno, amoxicilina, kits CAR/AI-2/Surv12/CMS, bolsa de sangue, leite condensado);
   - granadas do lrtactical e do TFMG;
   - combustível do TFMG em balde (gasolina, diesel, querosene, GLP) e no galão do IE (`immersiveengineering:jerrycan`);
   - armaduras de aço do IE e do TFMG;
   - SecurityCraft (taser, keycards);
   - peças do Immersive Aircraft;
   - munição e armas do TaCZ (NBT `AmmoId` / `GunId`).

---

## 1. Como os baús recebem loot hoje

### 1.1 The Lost Cities 7.5.13 (+ Lost Cities Modern Tweaks 1.1.2)

**Mecânica [verificado no código decompilado `LostCityTerrainFeature.createLoot` e `cityassets/Condition`]:**
- Em uma palette, um caractere com `"loot": "<condição>"` vira um baú. Exemplo em `lostcities:common`: `{"char":"C","block":"minecraft:chest[facing=north]","loot":"chestloot"}`. Nomes sem namespace caem em `lostcities:`.
- Na geração, `createLoot` monta um `ConditionContext` e sorteia, **com peso `factor`, entre as entradas da condição cujo teste passa**. Depois chama `RandomizableContainerBlockEntity.setLootTable(...)`. O baú guarda só o **ID da tabela**. Os itens são sorteados na primeira abertura, pelo vanilla ou pelo Lootr.
  - O ConditionContext guarda: nível, andar, porões, total de andares, part, prédio, chunk, bioma e se é esfera.
- Campos aceitos em cada entrada de condição: `factor`, `value` (ID da tabela), `inpart`, `inbuilding`, `inbiome`, `belowpart`, `range` ("min,max" de andar), `floor`, `cellar`, `top`, `ground`, `isbuilding`, `issphere`, `chunkx`, `chunkz`. Os três `in*` aceitam string ou lista.
- **Nomes:** prédios e parts do namespace `lostcities` aparecem **sem** namespace (`radiotower`, `oilrig`); os outros aparecem com namespace (`lcmt:building8`, `lcmt:shopping/shopping11`). Fonte: `DataTools.toName`.
- **Armadilha:** se nenhuma entrada passar, `getRandomValue` devolve `null` e `new ResourceLocation(null)` quebra. **Toda condição sobrescrita precisa de uma entrada sem filtro como fallback.**
- O perfil `apocalipse` usa `worldStyle: standard`, e o LCMT sobrescreve `lostcities:standard`. Por isso, **os prédios ativos são os do LCMT**. Seletor `lcmt:citystyle_common`:
  - prédios simples: `lcmt:building1`–`building8`;
  - multiprédios: `lcmt:multi1-5`, `library`, `center`, `townhall`, `shopping`, `shopping_open`, `huge1/2`, `factory`;
  - espalhados: `radiotower`, `oilrig`, `lcmt:cabin`, `lcmt:highway_gas_station`, `lcmt:highway_restaurant`.

**Onde há baús com loot (contagem estática das parts de cada prédio, não por instância):**

| Prédio (`inbuilding`) | Condição usada | Tabelas atuais |
|---|---|---|
| `lcmt:building1..8`, `lcmt:cabin`, `lcmt:highway/gas_station`, `lcmt:highway/restaurant_main` (1–6 baús `C`) | `lostcities:chestloot` | sorteio vanilla/LC (ver abaixo) |
| `lcmt:factory/factory_00..12` (3–39 baús/barris `C`/`J`) | `lcmt:factory_loot` | `lcmt:chests/factory_barrel_metal` (20), `factory_barrel_fuel` (20, só lenha e carvão), `factory_barrel_raw_ores` (20), `factory_barrel_valuables` (5, diamante/esmeralda), `factory_maintenance_kit` (15) |
| `lcmt:shopping/shopping01`, `shopping11`, `shopping_open01`, `shopping_open11` | `lcmt:shopping_loot` (por `inpart`) | `shopping_food_basic` (bar: pão, batata, cookie, carne podre), `shopping_valuables` (caixa), `shopping_vending_machine` (poções) |
| `lcmt:townhall/town01/10/11` | `lcmt:town_loot` + `chestloot` | `town_office_supplies`, `town_valuables` (cofre: diamante, maçã dourada) |
| `lcmt:library/library01/10/11` | `lcmt:library_loot` | `library_books` |
| `lcmt:center/center00/10` | `lcmt:center_loot` | `center_basic_components` (vidro/quartzo), `center_advanced_components` (redstone) |

Condição `lostcities:chestloot` atual (jar do LC; o LCMT não a sobrescreve):
- `lostcities:chests/lostcitychest`, fator 8, só em andar ≥ 4 ou ≤ -3;
- `raildungeonchest`, fator 20, nos rail dungeons;
- `minecraft:chests/simple_dungeon`, fator 30;
- outras ~35 tabelas vanilla com fator 1 cada: `buried_treasure`, `desert_pyramid`, `end_city_treasure`, `woodland_mansion`, `stronghold_*`, `village/*`, `shipwreck_*`.

Resultado: um baú num apartamento pode ter equipamento do End City ou uma maçã encantada.

**`chestWithoutLootChance` e `buildingWithoutLootChance` [verificado em `LostCityProfile` / `createLoot` / `BuildingInfo`]:**
- `chestWithoutLootChance` (0,4 no perfil): a cada baú, com 40% de chance, **nenhuma tabela é atribuída**. O baú é colocado vazio. Sem tabela, o Lootr não converte e ele vira um baú comum vazio.
- `buildingWithoutLootChance` (0,35): o prédio inteiro (só prédio simples, `multiBuildingPos.isSingle()`) fica `noLoot`, **sem loot e sem spawners**. O bloco do baú ainda é colocado, vazio.
- Efeito somado: cerca de 1 − 0,65 × 0,6 ≈ **61% dos baús de prédios simples vazios**, e 40% nos multiprédios.
- Recomendação: com tabelas temáticas, a escassez fica mais controlável **dentro de cada tabela** (pool com `empty` e rolagem 0–N). Proposta: baixar `chestWithoutLootChance` para ~0,2 e manter `buildingWithoutLootChance` em ~0,3, porque esse também corta spawners. A escassez passa a ser ajustada por tipo: supermercado "já saqueado", base militar rara mas cheia.
- **Trocar a condição** só afeta chunks novos. **Trocar o conteúdo das tabelas** afeta todo baú ainda não aberto, porque o baú guarda só o ID. Com o Lootr, vale também para cada jogador que ainda não abriu.

### 1.2 Big Lost City 1.0.1 (estruturas jigsaw, não usa o LC)
- Tabelas `big_lost_city:chests/tier_1..tier_4` **[verificado lendo os NBT das estruturas]**:

| Tabela | Baús (contagem estática) | Onde aparece |
|---|---|---|
| `tier_2` | 147 | maioria dos prédios |
| `tier_3` | 112 | arranha-céus, casas, garagem, usina, loja, contêiner |
| `tier_1` | 78 | carros, decorações, contêiner |
| `tier_4` | 17 | arranha-céus, usina, garagem, armazém, navio de guerra |

- Conteúdo atual: tier_1 = lixo (osso, carne podre); tier_2 = pepita, sela, bússola; tier_3 = lingote, besta, frasco de XP; tier_4 = diamante, **totem**, **maçã encantada**, molde de armadura.
- O mod já tem a escala de 4 níveis pronta para mapear nas zonas de risco Z1–Z4.

### 1.3 Cinch's Abandoned Houses 2.1.0
Tabelas (todas vanilla: pão, lingote de ferro, capacete de ferro, sela, livro):
- `cinchsabandonedhouses:chests/abandoned_house_basic`
- `abandoned_brick_house`
- `abandoned_furnace_house`
- `abandoned_farm_house`
- `abandoned_masons_house`
- `abandoned_birch_forest_house`
- `abandoned_birch_forest_house_basement_2` (mapa e bússola)
- `abandoned_taiga_house`

Usadas nos NBT de `abandoned_houses/*` **[verificado]**.

### 1.4 Structory 1.3.5
29 tabelas, todas vanilla e no tema medieval/rural, por exemplo:
- `structory:harvest/old_manor/common` (69 baús)
- `harvest/manor2/loot`
- `harvest/graveyard`, `harvest/graveyard2`
- `mood/farmer`, `mood/grassy`, `mood/desert`, `mood/fisherman`, `mood/miner`, `mood/badlands`
- `library/junk|low|high`
- `outcast/generic/bandit`, `outcast/bandit/desert(_copper)`, `outcast/settlement`, `outcast/farm_ruin`, `outcast/boat/loot`, `outcast/mine/loot`
- `ruin/ruin`, `ruin/swamp/loot`, `ruin/taiga/illager_low|high|treasure`, `ruin/taiga/loot`
- `harvest/old_manor/treasure`, `harvest/manor2/treasure`
- `extra/copper`

**[verificado]**

### 1.5 Apocalypse Structures: Radio Towers and Airdrops 1.3.5
- Torre: `radiotowers:radio_tower_overrun_loot` (19 baús em `tower_2` / `tower_overrun`), com **totem de imortalidade**, besta e esmeralda, fora do tema. `radiotowers:chests/airdrop_loot` também aparece em `airdrop.nbt` e `tower_overrun.nbt`.
- Airdrop padrão: `standardAirdropLootTable = "radiotowers:chests/airdrop_loot"`, sobrescrita pelo pack em `kubejs/data/radiotowers/...`. Também existem `radiotowers:airdrop_loot_easy|medium|hard`, trocáveis com `/radiotowers loot`. O catálogo por pontos tem config própria; a blacklist já bloqueia armas TaCZ e munição T3/T4.

### 1.6 Lootr 0.7.36
- Converte baús e barris com tabela de loot (qualquer `RandomizableContainerBlockEntity`) em baús por jogador. **Os itens são sorteados quando cada jogador abre**, e a sorte vai junto (`withLuck`, `THIS_ENTITY` = jogador) **[verificado nas classes]**. Por isso funcionam no JSON a progressão por dia, a sorte do `tier_mundo` e a checagem de stage.
- Funciona com qualquer tabela customizada: ele só guarda o ID. Para listar no log as tabelas que não existem, ligar `report_unresolved_tables`.
- O pack não tem config do Lootr, então valem os padrões: sem refresh e sem decay. Opções disponíveis **[verificado]**:
  - `refresh_value`: ticks; padrão 20 min.
  - `refresh_loot_tables` / `refresh_modids` / `refresh_structures` / `refresh_all`;
  - `decay_*`;
  - `loot_table_blacklist` / `loot_modid_blacklist`;
  - `dimension_*`;
  - `blast_resistant`;
  - `convert_wooden_chests`.

  Sugestão para mundos longos (dia 400): `refresh_loot_tables` só para tabelas baratas (`apocalypse:chests/casa`, `supermercado`, `lixeira`) com `refresh_value` de cerca de 7 dias de jogo (168000 ticks). Militar e hospital nunca renovam.
- Lost Souls com `lockOnlyChests=true` trava qualquer `RandomizableContainerBlockEntity` **[verificado]**. O baú do Lootr estende essa classe, então também fica travado até limpar o prédio.
- Lost Cities + Lootr: o LC grava a tabela num "post todo" da geração do chunk, e o Lootr converte depois. **[não verificado no jogo]** É a combinação comum em packs. Para confirmar, abrir um baú de cidade e ver se é `lootr:lootr_chest` (Jade).

### 1.7 Outros
- **Doomsday Decoration:** só blocos decorativos. A única block entity é `VehicleCollisionBlockEntity`, então nenhum bloco serve de contêiner. O global loot modifier `block_drop_control` mexe só no drop dos próprios blocos.
- **Lost Souls 4.1.8:**
  - marca prédios do LC como "infestados": `hauntedChance` 0,6 e 0,8 em esferas;
  - trava os baús até o prédio ser limpo (`lockChestsUntilCleared`);
  - tem um registro por prédio (`lostsouls:buildings`, datapack) com mobs e bônus próprios;
  - API para script: `mcjty.lostsouls.data.LostSoulData.getSoulData(level, cx, cz, lostInfo).isHaunted()` / `getTotalMobs()` **[verificado]**.

  É o melhor sinal de "zona perigosa" dentro de cidade.
- **LSO:** injeta "heart fragment" em tabelas vanilla (`inject/chests/*`) e não mexe nas tabelas do LC.

---

## 2. Ferramenta para editar loot

| Opção | Disponível 1.20.1 Forge | O que faz | Prós | Contras |
|---|---|---|---|---|
| **Datapack JSON puro** (`kubejs/data/...`) | sim (já usado no airdrop) | sobrescreve tabelas e condições do LC | zero mod novo; vale para `lostcities/conditions` e `loot_tables`; `time_check`, `quality` e `entity_properties` (stage) | verboso; muita repetição (resolver com gerador Python, como o `gen_tiers.py`) |
| **KubeJS 2001 `ServerEvents.chestLootTables`** | sim, KubeJS 2001.6.5 já no pack **[verificado: evento `chestLootTables`, métodos `addChest`, `modify`, `addPool`, `addItem`, `addEmpty`, `addLootTable`, `addCondition`, `addFunction`, `quality`, `weight`, `setUniformRolls`]** | gera ou modifica tabelas no carregamento | mesmo resultado do JSON, com laços e constantes em JS; fica junto do resto do pack | resultado estático; não roda lógica na hora de abrir o baú |
| **LootJS** (`lootjs`, CF 570630) | `lootjs-forge-1.20.1-2.13.1.jar`, 30/01/2026 **[verificado]** | Global Loot Modifier em JS: roda na hora do sorteio, com condições e `apply(ctx => …)` | lógica dinâmica (posição do baú → API do LC e do Lost Souls); `hasAnyStage`, `anyStructure`, `playerPredicate`, `addWeightedLoot`, `removeLoot`, `replaceLoot` | um mod a mais (LGPL-3.0, só servidor); GLM roda em todo sorteio, então restringir por regex de tabela |
| **Loot Integrations** (`loot-integrations`, CF 580689) | `lootintegrations-1.20.1-4.9.jar`, 12/11/2026 | datapack que "mescla" uma tabela em outras e limita o total de itens; addons prontos para Structory e outros | bom para injetar itens de mods em muitas tabelas de uma vez | menos controle; exige Cupboard; não resolve tipo de prédio |
| **Lootr** | já no pack | loot por jogador, refresh e decay | — | não edita conteúdo |
| **Loot Journal** (`loot-journal`) | 7.1.0, só cliente | **só notificação visual de itens pegos**; não edita loot | — | fora do escopo |

**Recomendação.** Fase 1: KubeJS `ServerEvents.chestLootTables` (ou JSON gerado por script) para as tabelas, mais JSON das condições do LC em `kubejs/data/lostcities|lcmt/lostcities/conditions/`. Fase 2, opcional: LootJS para o bônus de prédio infestado e de distância.

### 2.1 Exemplo: farmácia (KubeJS 2001, fase 1)

`kubejs/server_scripts/loot_estruturas.js`:

```js
// Tabela apocalypse:chests/farmacia (addChest prefixa "chests/"). Rhino: usar var.
var DIA = function (d) { return d * 24000 }          // time_check usa o dayTime do mundo = "Dia N" do pack
var aPartirDoDia = function (d) { return { condition: 'minecraft:time_check', value: { min: DIA(d) } } }
var temStage = function (s) {                         // stages do pack = tags de entidade do jogador
  return { condition: 'minecraft:entity_properties', entity: 'this', predicate: { nbt: '{Tags:["' + s + '"]}' } }
}
var lrt = function (id) { return { function: 'minecraft:set_nbt', tag: '{ConsumableId:"lrtactical:' + id + '"}' } }

ServerEvents.chestLootTables(function (event) {
  event.addChest('apocalypse:farmacia', function (t) {
    t.addPool(function (p) {                          // prateleira: remédio básico
      p.setUniformRolls(1, 3)
      p.addItem('legendarysurvivaloverhaul:bandage', 8, [1, 3])
      p.addItem('legendarysurvivaloverhaul:plaster', 8, [1, 3])
      p.addItem('legendarysurvivaloverhaul:healing_herbs', 4, [1, 2])
      p.addItem('lrtactical:consumable', 5, 1).addFunction(lrt('ibuprofen'))
      p.addItem('lrtactical:consumable', 4, 1).addFunction(lrt('vaseline'))
      p.addItem('lrtactical:consumable', 3, 1).addFunction(lrt('goldenstar'))
      p.addItem('legendarysurvivaloverhaul:purified_water_bottle', 4, [1, 2])
      p.addEmpty(6)                                   // "já saqueada"
    })
    t.addPool(function (p) {                          // balcão: remédio forte, melhora com sorte e dia
      p.setUniformRolls(0, 1)
      p.addItem('lrtactical:consumable', 3, 1).addFunction(lrt('amoxycillin')).quality(1)
      p.addItem('legendarysurvivaloverhaul:tonic', 3, 1).quality(1)
      p.addItem('legendarysurvivaloverhaul:morphine', 1, 1).quality(2).addCondition(aPartirDoDia(14))
      p.addItem('legendarysurvivaloverhaul:medkit', 1, 1).quality(2).addCondition(aPartirDoDia(30))
      p.addItem('lrtactical:consumable', 1, 1).addFunction(lrt('carfak')).quality(2).addCondition(temStage('cap2_ok'))
      p.addEmpty(8)
    })
  })
})
```

**[não verificado]**: a assinatura exata de `addItem(item, peso, quantidade)` e o encadeamento `.quality()` / `.addFunction()` no KubeJS 2001. Os nomes existem na classe `LootBuilderPool` / `LootTableEntry`. Testar com `/kubejs dump_loot` ou ver o JSON gerado no log.

### 2.2 Exemplo: roteamento do LC (JSON)

`kubejs/data/lostcities/lostcities/conditions/chestloot.json`:

```json
{
  "values": [
    { "factor": 1,  "value": "apocalypse:chests/casa" },
    { "factor": 6,  "value": "apocalypse:chests/apartamento", "isbuilding": true },
    { "factor": 30, "value": "apocalypse:chests/posto",       "inbuilding": ["lcmt:highway/gas_station"] },
    { "factor": 30, "value": "apocalypse:chests/restaurante", "inbuilding": ["lcmt:highway/restaurant_main"] },
    { "factor": 30, "value": "apocalypse:chests/escritorio",  "inbuilding": ["lcmt:townhall/town01", "lcmt:townhall/town10", "lcmt:townhall/town11"] },
    { "factor": 12, "value": "apocalypse:chests/farmacia",    "inbuilding": ["lcmt:building7", "lcmt:building8"], "floor": 0 },
    { "factor": 8,  "value": "apocalypse:chests/delegacia",   "inbuilding": ["lcmt:building1", "lcmt:building4"], "range": "0,1" },
    { "factor": 10, "value": "apocalypse:chests/porao",       "cellar": true },
    { "factor": 6,  "value": "apocalypse:chests/cobertura",   "top": true },
    { "factor": 40, "value": "apocalypse:chests/estacao",     "inpart": ["rail_dungeon1", "rail_dungeon2"] }
  ]
}
```

O sorteio é ponderado entre **todas** as entradas que passam. O fallback sem filtro (fator 1) garante que nunca saia `null`, e o peso alto das entradas específicas faz delas o resultado quase sempre. Os prédios genéricos escolhidos como farmácia e delegacia são só um rótulo: visualmente continuam apartamentos. Ver a seção 3 para prédios de verdade.

As tabelas do LCMT são sobrescritas pelo mesmo ID, em `kubejs/data/lcmt/loot_tables/chests/*.json`:
- `shopping_food_basic` → supermercado
- `shopping_vending_machine` → máquina de venda
- `factory_barrel_*` → fábrica
- `factory_maintenance_kit` → oficina
- `town_*` → escritório/cofre
- `center_*` → laboratório

As condições `lcmt:*_loot` não precisam mudar.

### 2.3 Exemplo: bônus de prédio infestado (LootJS, fase 2)

```js
// Requer lootjs-forge-1.20.1-2.13.1. Bônus em prédio que era infestado (Lost Souls) dentro de cidade do LC.
var $LC = Java.loadClass('mcjty.lostcities.LostCities')
var $LostSoulData = Java.loadClass('mcjty.lostsouls.data.LostSoulData')

LootJS.modifiers(function (event) {
  event.addLootTableModifier(/^apocalypse:chests\/(apartamento|farmacia|delegacia|escritorio|supermercado|porao|cobertura)$/)
    .apply(function (ctx) {
      var pos = ctx.getPosition()              // [não verificado] nome em LootContextJS (Vec3 da origem)
      var level = ctx.getLevel()
      if (pos == null || level == null) return
      var cx = Math.floor(pos.x()) >> 4, cz = Math.floor(pos.z()) >> 4
      var info = $LC.lostCitiesImp.getLostInfo(level)
      var soul = $LostSoulData.getSoulData(level, cx, cz, info)
      if (soul.isHaunted()) {
        // prédio perigoso: um item extra do pool da zona 3
        ctx.addLoot(Item.of('legendarysurvivaloverhaul:medkit'))   // trocar por sorteio do pool Z3
      }
    })
})
```

---

## 3. Mods de comida e sobrevivência (sem duplicar o LSO)

O LSO 2.4.7 do pack já faz:
- sede e temperatura;
- **dano localizado por membro** (`Localized Body Damage Enabled = true`), curado com bandage, plaster, morphine e medkit;
- cantis, água purificada e sucos.

Qualquer mod que troque o sistema de vida ou dê sede própria fica de fora.

| Mod | Slug / CF ID | Versão 1.20.1 Forge (data) | Dependências obrigatórias | Lado | Licença / modpack | O que adiciona | Cabe no estilo? | Conflito com LSO / regras | Veredito |
|---|---|---|---|---|---|---|---|---|---|
| **Survival Instinct** (Tohirogosu) | `survival-instinct` / 1242915 | `survival_instinct-1.0.2-forge-1.20.1.jar` (CF 7357198, 20/12/2025) | nenhuma (Better Combat e PlayerAnimator opcionais) | ambos | mods.toml: **Academic Free License 3.0**; Modrinth mostra ARR. No CF, vai por referência no manifest | **estruturas:** pharmacy, gas_station, mini_market, military_camp, fire_station, hardware_store, suburban_house, survivor_house/camp, the_farm, facility (oceano), old_road; **comida:** latas de feijão, atum, sardinha, carne, fruta, "military can", MRE, chips, chocolate, refrigerante, energético, água em garrafa e galão, leite; **médico:** bandagem, kit, antibiótico, analgésico, morfina, adrenalina, bolsa de sangue; **equipamento:** coletes Kevlar I–IV, placas balísticas, roupas de polícia, militar e bombeiro, hazmat, NVG, armas brancas, gasolina em lata; **minérios:** steellium e enxofre; 18 tabelas `survival_instinct:chests/*` (pharmacy_loot, gas_station_loot, military_loot, market_shelf, refrigerator, cash_register, trash_can…) | **muito**: cobre exatamente os prédios que faltam | **sem mobs** (zero entidades, verificado no jar). A água dele não hidrata no LSO sem configurar **[não verificado: como o LSO 2.4.7 mapeia hidratação para itens de outros mods]**. Coletes podem ficar fortes demais junto com Apotheosis. Estruturas nascem fora das cidades (floresta, taiga, deserto). Feito em **MCreator**: testar TPS e worldgen | **Avaliar primeiro** (servidor de teste + spark). As tabelas dele entram na matriz da seção 5 |
| **Rationcraft** | `rationcraft` / 303156 | `rationcraft-1.3.7-forge-1.20.1.jar` (CF 6915131, 22/08/2025) | Voidless Framework (CF 1071808, `voidlessframework-1.3.4-forge-1.20.1.jar`) | ambos | ARR, mas o autor original escreve "You have full permission to use this in any modpack". No CF | latas de quase toda comida vanilla, hardtack, salsicha seca, Scho-Ka-Kola | sim (comida não perecível) | nenhum | **Bom candidato leve** para supermercado e militar |
| Soldier's Delight | `soldiers-delight` / 1089483 | `soldiersdelight-1.2-forge-1.20.1.jar` (25/08/2025) | Farmer's Delight, Rationcraft, Voidless Framework | ambos | ARR; no CF | 3 MREs aquecíveis | sim | nenhum | Só se entrar Farmer's Delight |
| **MRE: Military Rations** | `mre-military-rations` / 1806834 (Modrinth `mre-mod`) | `mre-2.0.0-mc1.20.1-forge.jar` (CF 9625783, 15/11/2026) | nenhuma | ambos | **MIT**; no CF | 1 item: MRE enche fome e saturação | sim (militar) | nenhum | Opção mínima para a base militar |
| Zoni's War Supplies | `zonis-war-supplies` / 1125684 | `zonis_war_supplies-1.3-forge-1.20.1.jar` (07/03/2025) | nenhuma | ambos | MIT; no CF | Medkit (cura instantânea com cooldown) e MRE | médio | o medkit cura vida geral (sobrepõe o LSO) | Não precisa (lrtactical já cobre) |
| MREs (Timothaty) | `mres-mod` (Modrinth) | 0.4 (22/09/2024) | GeckoLib | ambos | ARR; **abandonado** | MREs de vários países, abridor de lata | sim | nenhum | Não (abandonado, GeckoLib) |
| Provisioner's Delight | `provisioners-delight` / 1552289 | `provisionersdelight-0.9.31.jar` (17/09/2026) | Farmer's Delight, Patchouli (já no pack) | ambos | ARR; no CF | enlatados, conservas em vidro, rações, miojo, bolachas, latas de bebida, abridor, reciclagem de latas em ferro | **sim** (o mais "supermercado") | nenhum | Bom, mas puxa Farmer's Delight |
| Farmer's Delight | `farmers-delight` / 398521 | `FarmersDelight-1.20.1-1.3.4.jar` (CF 8765179, 29/08/2026) | nenhuma | ambos | MIT | culinária, faca, panela, colheitas selvagens | médio (mais "fazenda aconchegante") | nenhum (injeta loot em tabelas vanilla de vila) | Só como base do Provisioner's ou do Soldier's Delight |
| Cans mod | `cams-mod` (Modrinth) | 1.0.0 (20/09/2025) | nenhuma | ambos | ARR; **não achado no CF** | enlatados pós-apocalípticos (RU/EN) | sim | — | Não: fora do CF exige permissão para ir em overrides; 395 downloads |
| Spice of Life: Onion | `spice-of-life-onion` / 878047 | `SoLOnion_FORGE_v1.4.5_mc1.20.1.jar` (16/10/2024) | CreativeCore (já no pack) | ambos | LGPL-3.0 | bônus de corações por variedade de comida | neutro | nenhum direto; mexe em vida máxima (cuidado com Simple Hearts e Apotheosis) | Opcional, baixa prioridade |
| Diet | `diet` (Modrinth) / CF **[não verificado]** | `diet-forge-2.1.1+1.20.1.jar` (24/10/2023) | nenhuma | ambos | LGPL-3.0+ | grupos alimentares com efeitos | neutro | nenhum | Opcional; parado desde 2023 |
| Medical Remedies | `medical-remedies` / 1185929 | `marbledsfirstaid-1.20.1forge-1.3.0.0.jar` (08/11/2026) | nenhuma | ambos | ARR, **permite modpack hospedado no CF ou Modrinth** | pílulas, remédios, seringas, kits | sim | cura a vida geral, não os membros do LSO: sobrepõe | Não necessário (LSO + lrtactical + Survival Instinct) |
| Hospitals | `hospitals` / 1225640 | `hospitals-4.1.0-forge-1.20.1.jar` (07/12/2026) | nenhuma | ambos | "MIT-License" (LicenseRef) | 200+ blocos hospitalares, 44 pílulas, kits, estrutura de farmácia, **NPCs médico e enfermeira** | sim (decoração de hospital) | NPCs: conferir no In Control **[não verificado]**; pílulas sobrepõem cura | Opcional, para construir um hospital customizado do LC |
| First Aid | `first-aid` / 276837 | `firstaid-1.20.1-1.1.jar` (14/07/2024) | nenhuma | ambos | GPL-3.0 | vida por membro | — | **duplica o dano localizado do LSO** | **Recusar** |
| Tough As Nails | `tough-as-nails` / 246391 | `ToughAsNails-forge-1.20.1-9.2.0.171.jar` (beta, 16/10/2024) | GlitchCore | ambos | ARR (Glitchfiend; permite modpack) | sede e temperatura | — | **duplica o LSO** | **Recusar** |
| jay medical | `jay-medical` (Modrinth) | 1.0.1 (08/05/2026) | nenhuma | ambos | CC-BY-4.0 | derrubado/reviver, sangramento, fratura | — | **duplica o dano do LSO** | **Recusar** |
| Zombie Siege (Content Pack) | `zombie-siege-content-pack` / 1064477 | `zombie_siege_content_pack-1.0.5.jar` (09/04/2025) | nenhuma | ambos | ARR ("you can add this to any modpack") | stimpack, bolsa de sangue, analgésico, bandagem; **moedas dropadas por todo zumbi** | médio | mexe no drop de mobs (soma ao `loot_armas.js`) | Não |

Mods de ferramenta de loot, já citados na seção 2:
- **LootJS** (`lootjs` / 570630): `lootjs-forge-1.20.1-2.13.1.jar` (CF 7551186, 30/01/2026). LGPL-3.0. Lado: servidor; no pack CF pode ir nos dois. Depende de KubeJS (já no pack). **[não verificado]**: que o mods.toml marca KubeJS como obrigatório; o Modrinth só lista JEI e REI como opcionais.
- **Loot Integrations** (`loot-integrations` / 580689): `lootintegrations-1.20.1-4.9.jar` (CF 9579491, 12/11/2026). Precisa de Cupboard. Só servidor. **[não verificado]**: a licença; o cfwidget não informa.
- **Loot Journal** (`loot-journal`): 7.1.0, só cliente, precisa de Fragmentum. **[não verificado]**: o ID no CF.

**Sobre distribuição:** no zip do CurseForge os mods vão por projectID/fileID, então **qualquer mod hospedado no CurseForge entra no manifest**. O `allowModDistribution` só afeta launchers de terceiros. Não consegui ler esse flag (a API do site do CF deu 403). Mods que só existem no Modrinth (Cans mod, jay medical) teriam de ir em overrides, e isso exige licença que permita redistribuir.

---

## 4. Itens que já existem no pack (IDs conferidos)

Conferidos em `cetus/tools/ids.json` e nos jars.

### 4.1 Comida e água
- **Vanilla:**
  - `minecraft:bread`, `baked_potato`, `cooked_beef`, `cooked_porkchop`, `cooked_chicken`, `cooked_mutton`, `cooked_cod`, `cooked_salmon`;
  - `dried_kelp`, `cookie`, `pumpkin_pie`, `apple`, `carrot`, `potato`, `beetroot`, `sweet_berries`, `honey_bottle`;
  - `mushroom_stew`, `beetroot_soup`, `rabbit_stew`;
  - lixo: `rotten_flesh`, `glass_bottle`, `bowl`.
- **Create:** `create:bar_of_chocolate`, `create:sweet_roll`, `create:honeyed_apple`, `create:builders_tea`.
- **Create Crafts & Additions:** `createaddition:chocolate_cake`, `createaddition:honey_cake`.
- **LSO:**
  - água: `legendarysurvivaloverhaul:purified_water_bottle`, `canteen_empty`, `canteen`, `canteen_purified`, `large_canteen_empty`, `large_canteen_purified`;
  - sucos: `apple_juice`, `carrot_juice`, `melon_juice`, `pumpkin_juice`, `sweet_berries_juice`, `beetroot_juice`, `glow_berries_juice`, `cactus_juice`;
  - sementes: `water_plant_seeds`.
- **lrtactical:** `lrtactical:consumable` com `{ConsumableId:"lrtactical:condensed_milk"}` (fome 6, saturação 1,6).
- **Mekanism:** `mekanism:canteen`, para pasta nutritiva (fim de jogo).

### 4.2 Médico
- **LSO:** `legendarysurvivaloverhaul:bandage`, `plaster`, `tonic`, `medkit`, `morphine`, `first_aid_supplies` (material), `healing_herbs`.
- **lrtactical:** `lrtactical:consumable` + `{ConsumableId:"lrtactical:<id>"}` **[verificado nas receitas]**, com id:

  | id | O que é | Cura |
  |---|---|---|
  | `ibuprofen` | ibuprofeno | — |
  | `vaseline` | vaselina | — |
  | `goldenstar` | bálsamo | — |
  | `amoxycillin` | antibiótico; remove veneno, wither, náusea e fraqueza | 2 |
  | `carfak` | kit CAR | 6 |
  | `ai2` | kit AI-2 | — |
  | `cms` | kit cirúrgico | — |
  | `surv12` | kit cirúrgico de campo | 12 |
  | `blood_pack` | bolsa de sangue | — |

- **Vanilla:** `minecraft:potion` / `splash_potion` + `minecraft:set_potion` (`minecraft:healing`, `regeneration`, `strong_healing`).
- **Mekanism (hospital/laboratório):** `mekanism:hazmat_mask`, `hazmat_gown`, `hazmat_pants`, `hazmat_boots`.

### 4.3 Armas, munição, explosivos e proteção
- **Munição TaCZ:** `tacz:ammo` + `{AmmoId:"tacz:9mm"}`, como no airdrop atual. Calibres por tier, conforme o `docs/TIERS.md`:

  | Tier | Calibres |
  |---|---|
  | T1 | `tacz:9mm`, `tacz:45acp`, `tacz:12g`, `tacz:22wmr` |
  | T2 | `tacz:556x45`, `tacz:762x39`, `tacz:545x39`, `tacz:57x28`, `tacz:46x30`, `tacz:300blk`, `tacz:58x42`, `daffas_arsenal:939`, `daffas_arsenal:daffas_flechette`, `daffas_arsenal:acp45` |
  | T3 | `tacz:308`, `tacz:30_06`, `tacz:357mag`, `tacz:50ae`, `tacz:762x54`, `tacz:792x57`, `tacz:45_70`, `tacz:40mm`, `daffas_arsenal:daffas_40mm` |
  | T4 | `tacz:50bmg`, `tacz:338`, `tacz:500mag`, `daffas_arsenal:500`, `tacz:rpg_rocket` |

- **Caixa de munição:** `tacz:ammo_box`.
- **Armas TaCZ:** `tacz:modern_kinetic_gun` + `{GunId:"tacz:glock_17",GunFireMode:"SEMI",GunCurrentAmmoCount:0}`. As chaves NBT `GunId`, `GunFireMode` e `GunCurrentAmmoCount` estão no jar do TaCZ. **Sempre descarregada.** Lista por tier no `docs/TIERS.md`.
- **Acessórios TaCZ:** `tacz:attachment` + `{AttachmentId:"…"}` (miras 4×+ e supressores são reclassificados no TIERS.md: só a partir de Z3).
- **lrtactical:**
  - arremessáveis: `lrtactical:throwable` + `{ThrowableId:"lrtactical:m67|rgn|smoke_grenade|flash_grenade|molotov"}`. **Evitar `c4`, marcado como [WIP].**
  - corpo a corpo: `lrtactical:melee` + `{MeleeWeaponId:"lrtactical:baseball_bat|dagger|karambit"}`.
- **TFMG:** `tfmg:thermite_grenade`, `tfmg:napalm_bomb` (Z4), `tfmg:flamethrower` (Z4), armadura `tfmg:steel_helmet`, `steel_chestplate`, `steel_leggings`, `steel_boots`.
- **IE:** `immersiveengineering:armor_steel_helmet`, `armor_steel_chestplate`, `armor_steel_leggings`, `armor_steel_boots` (o "colete").
- **Vanilla:** `minecraft:chainmail_chestplate`, `iron_chestplate`, `shield`.
- **Create Big Cannons (Z4, base militar):** `createbigcannons:powder_charge`, `packed_gunpowder`, `nitropowder`, `he_shell`, `impact_fuze`.
- **SecurityCraft (delegacia):** `securitycraft:taser`, `keycard_lv1` … `keycard_lv5`, `codebreaker`, `portable_radar`, `briefcase`, `universal_key_changer`.

### 4.4 Combustível, ferramentas e peças
- **TFMG, combustível em balde [verificado]:** `tfmg:gasoline_bucket`, `diesel_bucket`, `kerosene_bucket`, `lpg_bucket`, `lubrication_oil_bucket`, `naphtha_bucket`, `crude_oil_bucket`. Também `tfmg:oil_can`. Fluidos: `tfmg:gasoline`, `tfmg:diesel`, `tfmg:kerosene`, `tfmg:lpg`.
- **Galão:** `immersiveengineering:jerrycan` (10 baldes). Carregar com `set_nbt` `{Fluid:{FluidName:"tfmg:gasoline",Amount:4000}}` **[não verificado o formato exato]**. O item usa `IEItemFluidHandler`, que estende `FluidHandlerItemStack`, cuja chave padrão é `Fluid`. Testar com `/give`.
- **Ferramentas:**
  - `create:wrench`;
  - `tfmg:screwdriver`, `tfmg:electricians_wrench`;
  - `immersiveengineering:hammer`, `wirecutter`, `survey_tools`;
  - vanilla: `minecraft:iron_pickaxe`, `iron_axe`, `iron_shovel`, `shears`, `flint_and_steel`, `bucket`.
- **Peças Create (T1):** `create:andesite_alloy`, `cogwheel`, `shaft`, `iron_sheet`, `copper_sheet`, `brass_sheet`, `electron_tube`, `super_glue`, `precision_mechanism` (T2).
- **TFMG:** `tfmg:steel_ingot`, `steel_mechanism` (T2), `heavy_plate` (T3), `cast_iron_ingot`, `aluminum_ingot`, `plastic_sheet`, `rubber_sheet`, `spark_plug`, `engine_cylinder`.
- **IE:** `immersiveengineering:component_iron`, `component_steel` (T3), `component_electronic` (T3), `component_electronic_adv` (T4), `gunpart_barrel` (T3), `ingot_steel`, `plate_steel`, `wirecoil_copper`, `hemp_fiber`, `stick_treated`, `coal_coke`.
- **Create Crafts & Additions:** `createaddition:copper_wire`, `copper_spool`.
- **Mekanism (fim de jogo):** `mekanism:basic_control_circuit`, `advanced_control_circuit` (T4), `alloy_infused`, `alloy_reinforced` (T4).
- **Peças de "veículo":** o MTS saiu. Sobra `immersive_aircraft:engine`, `propeller`, `hull`, `boiler`, `industrial_gears`, `sturdy_pipes`, `hull_reinforcement`, `enhanced_propeller`, `eco_engine`, mais `tfmg:regular_engine` e `tfmg:spark_plug`.
- **Itens do próprio pack:** `kubejs:projeto_armas_t2`, `projeto_armas_t3`, `projeto_armas_t4`, `projeto_refinaria`, `projeto_alto_forno`, `projeto_mekanism`, `projeto_rede_me`, `projeto_escavadeira`, `kit_armeiro_t2`, `kit_armeiro_t3`, `kit_armeiro_t4`, `nucleo_mutante`.
- **Mochilas:** `sophisticatedbackpacks:backpack`, `iron_backpack` (raro).

---

## 5. Matriz: tipo de estrutura → pools → zona de risco e dia

### 5.1 Zonas de risco

| Zona | Onde | Como detectar |
|---|---|---|
| **Z1 baixo** | casas isoladas (Cinch, Structory, `lcmt:cabin`), posto e restaurante de estrada, BLC `tier_1` (carros, tendas) | pela tabela: cada fonte já é "uma zona" |
| **Z2 médio** | prédios comuns de cidade LC (`lcmt:building*`), BLC `tier_2`, Survival Instinct (mini_market, pharmacy, gas_station, hardware_store, suburban_house) | tabela + `isbuilding`/`inbuilding` |
| **Z3 alto** | prédios especiais LC (factory, shopping, townhall, center), porão (`cellar`), andar ≥ 6 (`range: "6,100"`), BLC `tier_3`, torre de rádio, SI `military_camp` / `fire_station`, **prédio infestado** (LootJS) | condição LC + tabela; infestado via LootJS |
| **Z4 extremo** | BLC `tier_4` (arranha-céu, usina, navio de guerra), esferas LC (`issphere`), SI `facility`, Laboratório Zero, airdrop | tabela / `issphere` |

**Dias de progressão,** alinhados ao `tier_mundo.js`: D0, D30 (Fronteira), D90 (Ascensão), D180 (Cume), D300 (Pináculo), mais o degrau D14 da segunda horda.

| Dia | `time_check min` (dayTime) |
|---|---|
| D14 | 336000 |
| D30 | 720000 |
| D90 | 2160000 |
| D180 | 4320000 |
| D300 | 7200000 |

**Modificadores comuns a todas as tabelas:**
- **Rolagens por zona:** Z1 = base, Z2 = +1 no pool principal, Z3 = +1 e um pool "raro" 0–1, Z4 = +2 e pool raro 1.
- **`quality`:** comum 0, incomum 1, raro 2, muito raro 3. A sorte do tier do mundo (0, 2, 4, 6, 8) soma `quality × sorte` ao peso. No D300 um item raro de peso 1 vira peso 17.
- **Portões:** `time_check` (dia) **ou** `entity_properties` com Tags (capítulo), juntados com `minecraft:alternative` (`any_of`): o que vier primeiro libera. Assim jogador rápido não fica sem loot e mundo velho não fica sem progressão.
- **`empty`:** cada tipo tem peso de vazio, o "já saqueado". Supermercado e casa têm muito vazio; militar tem pouco, mas é raro.

### 5.2 Pools reutilizáveis

Cada pool é uma tabela `apocalypse:pools/<nome>`, chamada com a entrada `minecraft:loot_table`.

| Pool | Itens (peso, quantidade) | Portão |
|---|---|---|
| `comida_lixo` | carne podre (6, 1–3), garrafa de vidro (4, 1–2), tigela (3, 1), osso (3, 1–2) | — |
| `comida_basica` | pão (8, 1–3), batata assada (6, 1–3), cookie (5, 2–5), alga seca (5, 3–8), maçã (4, 1–3), cenoura/batata crua (4, 2–4), torta de abóbora (2, 1) | — |
| `comida_enlatada` (não perecível) | barra de chocolate Create (6, 1–2), mel em garrafa (4, 1), leite condensado lrtactical (4, 1), sweet roll (3, 1–2), maçã com mel (3, 1), ensopados (2, 1); com mods: latas Rationcraft/SI (8, 1–3), MRE (2, 1) | — |
| `agua` | água purificada LSO (6, 1–2), sucos LSO (4, 1), cantil vazio (2, 1), cantil purificado (1, 1, q1) | — |
| `medico_basico` | bandage (8, 1–3), plaster (8, 1–3), healing_herbs (4, 1–2), ibuprofeno (5), vaselina (4), goldenstar (3) | — |
| `medico_avancado` | tonic (4, q1), amoxicilina (4, q1), morphine (2, q2), CAR (2, q2), medkit (1, q2), poção de cura (2, q1), AI-2 (1, q3), Surv12 (1, q3), CMS (1, q3), bolsa de sangue (1, q2) | morphine e medkit D14; Surv12, CMS e AI-2 D30 ou cap2 |
| `ferramentas` | picareta/machado/pá de ferro (3 cada, durabilidade aleatória com `set_damage` 0,2–0,7), tesoura (3), pederneira (2), balde (3), chave Create (2), chave de fenda TFMG (2), martelo IE (1, q1), alicate IE (1, q1) | — |
| `sucata_t1` | lingote de ferro (5, 1–4), pepita de ferro (6, 3–9), lingote de cobre (4, 2–5), liga de andesito (4, 1–3), chapa de ferro Create (3, 1–2), engrenagem (2, 1–2), pólvora (2, 1–3) | — |
| `pecas_t2` | aço TFMG (4, 1–2), mecanismo de aço (2, 1), mecanismo de precisão (2, 1), chapa de latão (3, 1–2), tubo de elétron (2, 1), componente de ferro IE (3, 1–2), plástico/borracha TFMG (2, 1–3) | **D30 ou cap2_ok** (antes disso, peso 0) |
| `pecas_t3` | heavy plate TFMG (3, 1–2), componente de aço IE (3, 1), componente eletrônico (2, 1), cano de arma IE (1, 1) | **D90 e cap3_ok**; só Z3+ |
| `pecas_t4` | **nenhum baú comum.** Só Laboratório Zero e airdrop (já existe o `projeto_armas_t4` com peso 1/100) | — |
| `municao_t1` | 9mm (5, 10–30), .45 (4, 8–20), 12g (4, 4–12), .22 WMR (2, 10–25) | — |
| `municao_t2` | 5.56 (4, 10–30), 7.62×39 (4, 10–30), 5.45 (3, 10–30), 5.7×28 (2, 10–25), .300 (1, 10–20) | D30 ou cap2_ok |
| `municao_t3` | .308 (3, 5–15), .30-06 (2, 5–10), .357 (2, 6–12), .50 AE (1, 4–8), 7.62×54 (1, 5–12) | D90 e cap3_ok; só Z3+ (militar/delegacia Z3) |
| `armas_t1` | glock_17, m9a4, m1911, p320, cz75, tec_9, taurus943 (pistolas, 3 cada); m870, m1897, db_short (espingardas, 1 cada); tudo descarregado | — |
| `armas_t2` | ak47, m4a1, m16a1, hk_mp5a5, ump45, uzi, aks74u, mp5k (1 cada, q1) | **D30 ou cap2_ok**; só Z3+ |
| `armas_t3` | mk14, scar_h, m1014, m700, svd (1 cada, q2) | **D180 e cap5_ok**; só Z4, peso total ≤ 2% |
| `explosivos` | molotov (4), fumaça (3), flash (3), M67 (2, q1), RGN (1, q1), granada de termite TFMG (1, q2) | M67 e RGN D30; termite D90 |
| `protecao` | peitoral de cota de malha (3), peitoral de ferro (2), escudo (2), capacete de aço TFMG (1, q1), peitoral de aço IE (1, q2), hazmat Mekanism (1, q1) | aço IE D30 |
| `combustivel` | gasolina (5), diesel (4), querosene (2), GLP (1), óleo lubrificante (2), jerrycan com 2–6 baldes de gasolina (1, q2) | jerrycan D30 |
| `veiculo` | engine (2, q1), propeller (2), hull (2), industrial_gears (3), sturdy_pipes (3), boiler (1), vela de ignição TFMG (3), engine_cylinder (1, q1) | — |
| `papelada` | papel (6), livro (3), bússola (1), mapa vazio (1), relógio (1), keycard_lv1 (2), keycard_lv2 (1, q1) | — |
| `raro_projeto` | `kubejs:projeto_*` com a mesma regra do airdrop: `armas_t2` sempre; `armas_t3` e `mekanism` cap3; `armas_t4` e `rede_me` cap5 | portão por capítulo, via `entity_properties` |

### 5.3 Tipos de estrutura

| Tipo | Fontes (IDs a sobrescrever ou rotear) | Rolagens base (pool: rolls) | Ajuste por zona | Ajuste por dia/capítulo |
|---|---|---|---|---|
| **Supermercado / loja** | `lcmt:chests/shopping_food_basic`, `shopping_vending_machine`; SI `market_shelf`, `market_sheld_2`, `refrigerator`, `cash_register` | comida_enlatada 2–4, comida_basica 1–3, agua 1–2, comida_lixo 0–2, medico_basico 0–1; empty alto (pool 1: peso 6) | shopping é Z3 (multiprédio grande, quase sempre infestado): +1 comida_enlatada | depois do D90, `empty` +50% ("cidade saqueada"), compensado pelo refresh do Lootr se ligado |
| **Farmácia** | rótulo: `lcmt:building7/8` andar 0 (LC); SI `pharmacy_loot` | medico_basico 2–4, medico_avancado 0–1, agua 0–1, papelada 0–1 | Z2 base; infestado: +1 medico_avancado | morphine/medkit D14; Surv12/CMS/AI-2 D30 ou cap2 |
| **Hospital** | sem prédio hoje. Rótulo: `lcmt:center/*` (`center_loot`, parts de cleanroom); futuro prédio próprio LC com blocos Doomsday (`medical_bed`, `stretcher`, `medicalbox`, `ambulance_*`) ou Hospitals | medico_basico 2–3, medico_avancado 1–2, protecao (só hazmat) 0–1, pecas_t2 (eletrônico) 0–1 | Z3; esfera (Z4): +1 medico_avancado | igual à farmácia, mais `quality` maior |
| **Delegacia** | sem prédio hoje. Rótulo: `lcmt:building1/4` térreo; futuro prédio próprio (Doomsday `policecar_*`, `weapon_rack*`, `lockers`) | municao_t1 1–2, armas_t1 0–1 (peso 3 contra empty 7), protecao 0–1, explosivos 0–1 (só fumaça e flash), papelada 0–1 (keycards), SecurityCraft taser (1) | Z2 base; Z3 (porão/infestado): +municao_t2 0–1 | munição T2 D30 ou cap2; nunca arma T2+ |
| **Base militar** | BLC `tier_4` (navio, usina), SI `military_loot` (military_camp), `radiotowers:radio_tower_overrun_loot` | municao_t1 1–2, municao_t2 1–2, explosivos 1–2, protecao 1, comida_enlatada (MRE) 1, medico_avancado 0–1, veiculo 0–1, raro_projeto 0–1 (peso 1/20), armas_t1 0–1 | Z3 (torre/campo) → Z4 (BLC tier_4): +armas_t2 0–1, +municao_t3 0–1, +CBC (pólvora/HE) 0–1 | armas_t2 D30 ou cap2; munição T3 D90+cap3; armas_t3 só Z4, D180+cap5, ≤2%; T4 nunca |
| **Posto de gasolina** | `lcmt:highway/gas_station` (via chestloot); SI `gas_station_loot`, `garage_loot` | combustivel 1–2, ferramentas 1, comida_enlatada (salgadinho/chocolate) 1–2, agua 0–1, veiculo 0–1 | Z1 (estrada); dentro de cidade, Z2: +1 combustivel | jerrycan D30; querosene e GLP com `quality` 1 |
| **Casa** | Cinch (8 tabelas), Structory (`mood/*`, `outcast/*`, `harvest/*`), `lcmt:cabin`, fallback do `chestloot`, BLC `tier_1`, SI `suburban_house_loot`, `survivor_house_loot` | comida_basica 1–3, ferramentas 0–1, agua 0–1, medico_basico 0–1, papelada 0–1, sucata_t1 0–1, municao_t1 0–1 (peso 1/10), armas_t1 0–1 (peso 1/40: espingarda "do avô") | Z1 base; porão Cinch (`basement`): +sucata_t1 | — |
| **Apartamento** (prédio genérico LC) | `lostcities:chestloot` com `isbuilding: true` | comida_basica 1–2, agua 0–1, medico_basico 0–1, papelada 0–1, sucata_t1 0–1 | Z2; cobertura (`top`) +1 raro; porão → tabela `porao` (sucata_t1 + pecas_t2 + ferramentas) | — |
| **Fábrica** | `lcmt:chests/factory_barrel_metal|fuel|raw_ores|valuables`, `factory_maintenance_kit`; BLC usina e armazém (`tier_2`/`tier_3`) | sucata_t1 1–3, pecas_t2 0–2, ferramentas 0–1, combustivel 0–1 (em `factory_barrel_fuel`: carvão, coque IE, diesel); `valuables` vira pecas_t3 | Z3 | pecas_t2 D30 ou cap2; pecas_t3 D90+cap3 |
| **Escritório / prefeitura** | `lcmt:chests/town_office_supplies`, `town_valuables` (cofre) | papelada 1–3; cofre: raro_projeto 0–1, keycard_lv3 (1), ouro e esmeralda trocados por pecas_t2 | Z3 | keycards 3–5 por capítulo |
| **Biblioteca** | `lcmt:chests/library_books`; Structory `library/*` | livros, papel, livro encantado (1, q2: deixa o Apotheosis agir) | Z2 | — |
| **Laboratório / centro de pesquisa** | `lcmt:chests/center_basic_components`, `center_advanced_components`; SI `facility_loot`, `facility_office` | pecas_t2 (eletrônica) 1–2, medico_avancado 0–1, protecao (hazmat) 0–1; `advanced` vira pecas_t3 (eletrônico IE) | Z3–Z4 | pecas_t3 D90+cap3 |
| **Restaurante** | `lcmt:highway/restaurant_main` (chestloot) | comida_basica 2–3, comida_enlatada 1, agua 1 | Z1–Z2 | — |
| **Estação / túnel de trem** | `inpart: rail_dungeon1/2` (substitui `raildungeonchest`) | ferramentas 1, sucata_t1 1–2, municao_t1 0–1, comida_enlatada 0–1 | Z2 | — |
| **Lixeira** (opcional) | SI `trash_can` | comida_lixo 1–3, sucata (pepita, papel) 0–2 | — | refresh do Lootr |

### 5.4 Armas sempre coerentes com T1–T4

1. **Armas completas em baú:**
   - só **T1** de forma geral, sempre descarregadas, com chance baixa: 1/40 em casa, ~30% em delegacia contra empty;
   - **T2** só em Z3+ e só depois de D30 ou `cap2_ok`; o T2 já começa liberado pelo `projeto_armas_t2`;
   - **T3** só em Z4, depois de D180 **e** `cap5_ok`, com peso ≤ 2%. Segue o que a quest já liberou e nunca adianta;
   - **T4 nunca.** Fica nas elites, nos bosses e no Laboratório Zero, como no `docs/LOOT.md`.
2. **Munição segue o tier do calibre** (tabela 4.3), com o mesmo portão da arma. Calibres T4 (.50 BMG, .338, .500, foguete) **nunca** em baú. A blacklist do catálogo do airdrop já faz o mesmo.
3. **Materiais seguem os pools do `loot_armas.js`:**
   - `sucata_t1` = pool T1;
   - `pecas_t2` = pool T2, com portão D30/cap2;
   - `pecas_t3` = pool T3, com D90+cap3 e só Z3+;
   - pool T4 de material fica fora dos baús.
4. **Kits armeiro e Projetos:** `kit_armeiro_t3` e `t4` não entram em baú. Projetos usam a mesma regra de liberação do `progressao.js` (lista `PROG_PROJETOS`), aplicada no JSON com `entity_properties` + Tags.
5. **Validação automática:** gerar as tabelas por script (`scripts/gen_loot_estruturas.py`, no estilo do `gen_tiers.py`) que lê `docs/TIERS.md` e **falha** se uma arma ou calibre de tier N aparecer num pool sem o portão do tier N. Ao carregar, conferir os IDs com `Item.of(id).isEmpty()`, como o `lootValida()` do `loot_armas.js`.

### 5.5 Prédios temáticos de verdade dentro das cidades (proposta)

O LC aceita prédios novos por datapack:
- `kubejs/data/apocalypse/lostcities/buildings|parts|palettes`;
- entradas novas no `selectors.buildings` de uma citystyle que herde `lcmt:citystyle_common`.

Plano:
1. Criar `apocalypse:delegacia`, `apocalypse:hospital`, `apocalypse:farmacia`, `apocalypse:mercado` e `apocalypse:quartel`, copiando parts do LCMT e trocando o interior por blocos Doomsday Decoration: `policecar_*`, `weapon_rack*`, `lockers`, `medical_bed`, `stretcher`, `medicalbox`, `firstaidkit`, `goodsshelves*`, `cashregister`, `ammunitionbox`, `sandbag*`, `hesco`.
2. A palette de cada prédio usa `"loot":"apocalypse:<tipo>_loot"`, uma condição própria com a tabela do tipo e as variações por `floor` e `cellar`.
3. Ferramentas do LC para montar as parts: `/lostcities editpart`, `/lostcities exportpart`, `/lostcities locatepart`.
4. Lost Souls: entradas em `lostsouls:buildings` deixam a delegacia e o quartel mais infestados, com mobs mais fortes.

É o caminho mais coerente visualmente, mas dá trabalho de construção. Enquanto isso, o rótulo por `inbuilding`/`floor` (2.2) e o Survival Instinct (estruturas fora da cidade) cobrem o pedido.

---

## 6. O que não consegui verificar

- `allowModDistribution` de cada mod no CurseForge: a API do site respondeu 403. Usei o cfwidget (arquivo, ID, data) e as licenças do Modrinth e do mods.toml.
- Se o Lootr converte mesmo os baús do Lost Cities neste pack. É o esperado; testar no jogo com o Jade.
- Assinatura exata dos métodos de `ServerEvents.chestLootTables` no KubeJS 2001.6.5 (`addItem` com peso e contagem, `.quality()`). Os nomes existem nas classes.
- Nomes em `LootContextJS` do LootJS 2.13.1 (`getPosition`, `getLevel`, `addLoot`), e se o mods.toml do LootJS marca KubeJS como obrigatório.
- Formato NBT do fluido no `immersiveengineering:jerrycan` (`{Fluid:{FluidName,Amount}}`).
- Como dar hidratação do LSO 2.4.7 a bebidas de outros mods (Survival Instinct).
- Desempenho e balanceamento do Survival Instinct (MCreator, coletes Kevlar), e a licença dele, que diverge: AFL-3.0 no jar e ARR no Modrinth.
- Se os NPCs do Hospitals spawnam sozinhos.
- Se a condição `minecraft:time_check` sem `period` passa como esperado depois de `/time set`. O pack inteiro já trata o `dayTime` como fonte do dia.
- Contagem de baús por prédio: é estática, sobre todas as parts possíveis, não por instância gerada.

### Arquivos de apoio desta pesquisa (scratch, fora do repo)
- Extrações dos jars: `C:\Users\Gabriel\AppData\Roaming\orca\chat-scratch\5f69f55c0f7c6078fabdb9f1e016755e\f2jars\`
- Jar do Survival Instinct baixado para inspeção: `...\f2dl_si\si.jar`
- Scripts: `f2_extract.py`, `f2_nbtloot.py` (lê `LootTable` dos NBT das estruturas), `f2_mr.py` / `f2_mrinfo.py` (Modrinth), `f2_cfw.py` (cfwidget)

### Mods do pack citados (metadados dos `.pw.toml`)

| Mod | Arquivo | CF project / file |
|---|---|---|
| The Lost Cities | lostcities-1.20-7.5.13.jar | 269024 / 10463124 |
| Lost Cities Modern Tweaks (MIT) | lostcities-modern-tweaks-v1.1.2.jar | 1462483 / 8870064 |
| Big Lost City | big_lost_city-1.0.1-forge-1.20.1.jar | 1472594 / 8110094 |
| Cinch's Abandoned Houses | cinchsabandonedhouses-Forge-Fabric-1.20.x-2.1.0.jar | 1278906 / 9694401 |
| Structory | Structory_1.20.x_v1.3.5.jar | 636540 / 5351581 |
| Radio Towers and Airdrops | radiotowers-1.3.5-1.20.1-forge.jar | 1193033 / 9703272 |
| Lootr | lootr-forge-1.20-0.7.36.95.jar | 361276 / 10492581 |
| Lost Souls | lostsouls-1.20-4.1.8.jar | 271998 / 10379003 |
| KubeJS | kubejs-forge-2001.6.5-build.26.jar | 238086 / 8020595 |
| Legendary Survival Overhaul | legendarysurvivaloverhaul-1.20.1-2.4.7.jar | 840254 / 8591693 |
| LesRaisins Tactical Equipments | lrtactical-forge-1.20.1-0.4.4.jar | 1273094 / 9522293 |
| TFMG | tfmg-1.0.2f.jar | 693815 / 7344584 |
| SecurityCraft | [1.20.1] SecurityCraft v1.10.2.1.jar | 64760 / 8336490 |
| TaCZ | tacz-forge-1.20.1-1.2.0-hotfix2.jar | 1028108 / 10115732 |
| Daffa's Arsenal | daffas_arsenal-4.0.0.jar | 1254350 / 10430434 |
| Immersive Engineering | ImmersiveEngineering-1.20.1-10.2.0-183.jar | 231951 / 6206989 |
| Doomsday Decoration | doomsday_decoration-forge-1.20.1-1.2.3.jar | 1180487 / 10209986 |
| Create | create-1.20.1-6.0.8.jar | 328085 / 7178761 |

Todos estão marcados com lado "both" no packwiz.
