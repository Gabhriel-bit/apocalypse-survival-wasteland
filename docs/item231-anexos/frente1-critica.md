# Frente 1: estruturas, mapa e worldgen (crítica independente, item 231)

Data: 24/12/2026. Nada foi alterado no repo.

**Como verifiquei.**
- **Metadados:** API do Modrinth (`/v2/project` e `/version` filtrado por 1.20.1 e Forge), `api.cfwidget.com` (ID do projeto e arquivos 1.20.1 Forge) e o endpoint público de arquivo da CurseForge (`www.curseforge.com/api/v1/mods/<id>/files/<fileId>`).
- **Jars:** baixei do CDN da CurseForge, em pasta temporária e só para leitura, os jars de Nolando Apocalypse 1.1.4, Lost Cities 7.5.13, In Control 9.7.0, Structory 1.3.5, Big Lost City 1.0.1, LCMT 1.1.2, Underground Bunkers 1.0.5, Lost Radar 1.1.0 e Abandoned Urban 1.0.0. Os sha1 de LC, In Control, Structory e Big Lost City batem com os `.pw.toml` do pack.
- **Varredura:** um parser de NBT próprio leu todos os `.nbt`: blocos spawner (`SpawnData`/`SpawnPotentials`), entidades fixas, `LootTable` dos baús e jigsaws que apontam para pools de entidade.
- **Código-fonte:** clonei McJtyMods/LostCities e McJtyMods/InControl na branch `1.20`. O `gradle.properties` de ambas está em 7.5.13 e 9.7.0, e conferi as classes-chave contra os jars.

**O que eu também não verifiquei.** O `allowModDistribution`: a API oficial devolve 403 sem chave. O download pelo CDN funcionar não prova o flag. Também não testei nada em mundo.

---

## 1. Tabela de vereditos

| Item | Veredito | Resumo |
|---|---|---|
| **Nolando Apocalypse** (CF 1325949 / 9451605, `nolandoapocalypse-1.1.4-1.20.1.jar`, 05/11/2026, Client+Server, 1.20.1 Forge) | **APROVADO COM RESSALVA** | Existe e o arquivo confere. Sem dependências além de Forge e MC. ARR, está na CF. **Duas armadilhas que a pesquisa não viu:** (1) um *structure modifier* (`data/nolandoapocalypse/forge/structure_modifier/modded_zombies.json`) põe `mutantmonsters:mutant_zombie` (peso 20) nos spawns naturais de stonebrook, commondistrict, school e westwood. O Mutant Monsters está no pack, e é o único mob da lista que existe nele. Como o `spawn_overrides` dessas estruturas é `monster: []`, **todo spawn natural dentro dessas cidades vira Mutant Zombie** depois do dia 20 (o In Control nega antes disso). (2) As armas TaCZ vêm por **Global Loot Modifiers** (`append_loot`), que acrescentam `chests/additional_tacz_loot_*` às tabelas de baú. Sobrescrever só as tabelas de baú **não** tira as armas. Detalhes e correção na seção 2 |
| **Lost Radar** (CF 1274451 / 7288294, beta, 03/12/2025; MIT) | **APROVADO COM RESSALVA** (opcional) | Dependências obrigatórias: The Lost Cities ≥7.3.1 e **McJtyLib ≥8.0.4** (CF 233105, 8.0.12 de 25/11/2026), que não está no pack. Categorias por datapack (`data/<ns>/lostradar/radar/*.json`). O `default.json` só mapeia `lostcities:building1–8`, `center`, `library` e `shopping`: os prédios do LCMT e os nossos precisam de categorias próprias. A receita usa **ender pearl**, e enderman é negado no Overworld: conferir se o item é obtível ou trocar a receita via KubeJS. Gasta RF (carregável com Mekanism, IE ou Create Crafts & Additions). Arquivo beta |
| **Underground Bunkers** (CF 961418 / 5727027, 15/09/2024; ARR, na CF) | **APROVADO COM RESSALVA** (opcional) | Sem dependências. O "esqueleto" no NBT é **bloco `skeleton_skull` (2×)**, decoração e não spawner. Os 3 spawners são de zumbi com armadura e cabeça de jogador. **Achado novo:** o pool `underground_bunker_common` tem 7 **celas SCP** (`scp_049`, `096`, `106`, `173`, `939`, `966`, `3199`) com entidades de mods ausentes (`scpo:*`, `shy_guy:*`). Elas não nascem, mas geram aviso no log e trazem tema SCP. Loot com diamante e armadura de diamante: sobrescrever. 25/20 é comum demais, como a pesquisa disse |
| OutpostZero (CF 1479832 / 9740183, 21/11/2026) | RESSALVA (concordo com a pesquisa) | Arquivo confere. Não reavaliei o jar a fundo |
| Keerdm's Zombie Apocalypse Essentials (CF 1061079 / 7740113) | RESSALVA / não recomendado (concordo) | Arquivo confere |
| Nolando StructureZ (CF 1254619 / 6476141) | RESSALVA (concordo) | Arquivo confere, versão 0.0.1 |
| LootJS (CF 570630 / 7551186, `lootjs-forge-1.20.1-2.13.1`) | **APROVADO** | Arquivo confere. Um modificador em tempo de execução é o único jeito limpo de loot por distância e por estrutura |
| Sparse Structures / Structurify | Concordo: desnecessários | Os arquivos conferem. O override por JSON já basta |
| Terralith / Regions Unexplored / BOP | Concordo: não adicionar | Os arquivos conferem (BOP é beta) |
| [TaCZ] Military Structures | **REJEIÇÃO JUSTA** | MR `lMY1pwmt` 1.4 (29/11/2026), ARR, obrigatórios Simple Enemy, Superb Warfare e TaCZ. Não achei página na CF (busca e cfwidget sem resultado) |
| ChaosZPack | **REJEIÇÃO JUSTA** | A página da CF diz textualmente "Not compatible with Lost Cities Modern Tweaks" e lista LC²H, Survival Instinct, MrCrayfish Furniture, Immersive Weathering, Create Deco, Keerdm, MineTraps, Doomsday, Bandits, Horror Elements e Remastered |
| Abandoned Urban remaster | **REJEIÇÃO JUSTA** | Confirmei spawners de cave_spider (4), stray (2), skeleton, vindicator, witch e husk, além de placement `berezka_api:berezkas_structure_placement` sem dependência declarada |
| LC²H | **REJEIÇÃO JUSTA** | O aviso de End-Of-Life em 26/12 está na descrição da CF. No MR só aparece para 1.20.4–1.20.6 |
| Towns and Towers, Repurposed Structures, YUNG's, Dungeons and Taverns, roads, TACZ Loot | Rejeição justa | IDs e arquivos conferem onde existem na CF. Os motivos (vilas/illagers, spawners variados, armas inteiras) são coerentes com as regras do pack |
| Afirmações técnicas do LC 7.5.13 | **Corretas no essencial, com 5 correções** | Seção 3 |
| Afirmações técnicas do In Control 9.7.0 | **Chaves existem; 2 erros de uso** | Seção 4 |
| Problemas do Structory e Big Lost City | **Procedem em parte; vários detalhes errados** | Seção 5 |
| Tabela de structure_set | Razoável, com ajustes | Seção 6 |
| Estimativas de esforço | Otimistas | Seção 6 |

---

## 2. Nolando Apocalypse: o que conferi

- **Conteúdo:** 11 estruturas e 7 sets. `generic_structures` reúne gas_station, crashed_airplane, shootingrange e police_station (60/40). `stonecities` reúne stonebrook e westwood (110/78). Há ainda commondistrict 95/85, mirazad 85/66, prison 110/65, school 121/60 e ferris_wheel 110/65. São 76 NBT. Os valores batem com a pesquisa.
- **Spawners:** **55** blocos spawner, todos `minecraft:zombie`. A pesquisa disse 64; a diferença é pequena e a conclusão não muda. Entidades fixas: só 1 item e 1 pintura.
- **Blocos de loot colocados nas estruturas:** 168 `wooden_crate`, **56 `ammo_pile`** e **11 `weapon_crate`**. Cada weapon_crate solta 1 arma TaCZ inteira (47 GunIds, de glock a m249, aa12 e scar_h).
- **Global Loot Modifiers** (`data/forge/loot_modifiers/global_loot_modifiers.json`, `replace:false`):
  - `tacz_gun_common/uncommon/rare` e `tacz_ammo_*` acrescentam `chests/additional_tacz_loot_*` a prison, crashedairplane, ferriswheel, school, westwood, stonebrook (gunstore e legendary) etc.
  - `marbledsfirstaid_*` apontam para tabelas com itens de mod ausente: a tabela falha ao carregar e gera erro no log.
  - A lista cita `tacz_gun_and_ammo_pistol_only`, que **não existe** no jar: outro erro no log.
- **Correção certa:**
  - (a) Sobrescrever com pools vazios, ou com peças do tier, **as 6 tabelas `chests/additional_tacz_loot_*`** e mais `blocks/weapon_crate` e `blocks/ammo_pile`.
  - (b) **Não** usar `replace:true` no `global_loot_modifiers.json` para "desligar". Isso apaga os GLMs de todos os mods (Apotheosis, Lootr e outros).
  - (c) Sobrescrever `data/nolandoapocalypse/forge/structure_modifier/modded_zombies.json` com `{"type":"forge:none"}`, ou com uma lista de zumbis comuns (zombie/husk e os `mutantszombies:*` do pack).
- **Lado:** ambos, porque registra blocos, item `military_dogtag` e uma troca do mercador ambulante. O "client unsupported" do MR está errado, e a pesquisa acertou.
- **Biomas:**
  - westwood só aparece em selva, e commondistrict só em `minecraft:plains`.
  - ferris_wheel e shootingrange não têm `spawn_overrides`: valem os spawns do bioma, que o In Control já filtra.
- **Desempenho:** jigsaw de tamanho até 6, com raio até 100 (school) e 96 (westwood). É aceitável com o espaçamento proposto.

---

## 3. Lost Cities 7.5.13 (código da branch 1.20 conferido contra o jar)

**Confirmado:**
- **`citySpawnDistance1/2` e `citySpawnMultiplier1/2`** existem (`LostCityProfile`).
  - Em `City.getCityFactor` a interpolação é **linear** entre as duas distâncias. Abaixo de D1 vale M1 e acima de D2 vale M2, e o resultado multiplica o fator e depois é limitado a [0,1].
  - O ponto que a pesquisa deixou "não verificado" está confirmado.
- **`ObjectSelector(factor, value, minSpawnDistance, maxSpawnDistance, feather)`** existe e é usado por `CityStyle.getRandomFromList` em `buildings`, `multibuildings`, parks, fountains, fronts, stairs, bridges e raildungeons.
- **`easymobs`** = zombie, skeleton e spider. **`hardmobs`** = blaze e witch. Ambos são usados pela paleta `common` (`"1"` e `"4"`), e o LCMT também referencia `easymobs`/`hardmobs` sem sobrescrevê-los.
- **`chestloot`** = `lostcitychest` (andar 4+ e porão ≤−3), `raildungeonchest` e cerca de 33 tabelas vanilla. A `simple_dungeon` tem peso 30, e a pesquisa não citou isso.
- **Modo de edição:** os comandos `update`, `refreshworld`, `revert`, `palette inspect/set/add`, `palette shared` e `editpart`/`exportpart`/`createpart`/`createbuilding` existem no jar 7.5.13 (`CommandUpdate`, `CommandPalette`, `editor/*`).
- **Assets são dynamic registries** (`DataPackRegistryEvent`). Então `kubejs/data/...` funciona como no `structure_set` do radiotowers, mas só ao carregar o mundo, sem `/reload`.
- **`avoidStructures`** compara `ResourceLocation` exata (sem tags). A pesquisa acertou ao mandar usar IDs.

**Correções:**
1. **A distância é medida a partir de (0,0), não do spawn.**
   - Tanto `getCityFactor` quanto `getRandomFromList` usam `chunkX<<4` e `chunkZ<<4` absolutos.
   - O LC procura o spawn em espiral a partir do chunk 0,0, então o spawn fica perto, mas pode sair centenas de blocos se houver água (`avoidWater: true`).
   - Já o In Control `minspawndist` e o `getSharedSpawnPos()` do KubeJS proposto usam o **spawn do mundo**.
   - É preciso escolher **uma** origem. Recomendo (0,0) em tudo: no KubeJS calcular a partir de 0,0, e no In Control usar `area` (em `areas.json`, coordenadas absolutas) em vez de `minspawndist`.
2. **`citySpawnMultiplier` é documentado como 0–1** (`cfg.getDouble(..., 0, 1, ...)`).
   - Pelo `Configuration.fromJson`, um valor 1.5 no JSON do perfil não é cortado. Ele só faz o fator bater no teto 1 mais cedo: cidades "cheias" numa área maior e mais andares.
   - Funciona, mas está fora da faixa documentada. Prefiro 1.0 e controlar a altura por citystyle.
3. **`feather` só suaviza para dentro da faixa.**
   - Com `minSpawnDistance 2500, feather 300`, o prédio começa a aparecer em **2200** (peso subindo linearmente até 2500), não depois de 2500. O exemplo da pesquisa coloca a base militar a partir de 2200.
4. **Não há filtro por distância em `scattered`.**
   - `ScatteredReference` só aceita `name`, `weight`, `nearhighway`, `allowvoid`, `biomes` e `maxheightdiff`.
   - "Base militar scattered com `minSpawnDistance`" (seções 2.1 e 5) **não funciona**. Base militar com distância mínima só dá de duas formas:
     - (a) como **multibuilding dentro de cidade**, via seletor do citystyle;
     - (b) colocada por script, como o Laboratório Zero no `lazaro.js`.
   - Heliponto e aeroporto "scattered" também ficam sem gate de distância.
5. **Spawner com `mob` ignora `tag`.** Em `LostCityTerrainFeature`, a ordem é `loot` → `mob` → `tag` (else-if).
   - "Zumbi policial via `tag` do spawner" não funciona junto com `"mob"`. É preciso uma entrada de paleta **só com `tag`**, com `SpawnData`/`SpawnPotentials` completos.
   - Nesse caso o `generateSpawners=false` não a desliga, e a escolha não é aleatória por condition.

**Complementos:**
- **O modo de edição mantém o ID original.** `/lostcities update` exporta com o mesmo ID: editar `lcmt:shopping00` **substitui o shopping em todo o mundo**.
  - Para criar `apocalypse:hospital` é preciso copiar e renomear o JSON exportado, ou usar `/lostcities editpart` + `/lostcities exportpart <arquivo>`, que grava com nome livre.
  - Também é preciso escrever os `buildings`/`multibuildings` que referenciam as parts novas. A seção 4 da pesquisa sugere "transformar prédios do LC/LCMT", mas não deixa isso claro.
- **`generateSpawners: false` no perfil** remove de uma vez todos os spawners do LC (`handleSpawner` troca por ar). É uma alternativa de 1 linha a sobrescrever `easymobs`/`hardmobs`, se o dono preferir cidades sem spawner, já que os zumbis vêm do `spawner.json` do In Control.
- **IDs do LCMT:** o scattered é `lcmt:highway_gas_station` (o building é `lcmt:highway/gas_station`). `lcmt:shopping`, `shopping_open`, `townhall`, `factory`, `center` e `library` existem como multibuildings.

---

## 4. In Control 9.7.0

**Confirmado no jar** (`RuleKeys`):
- `minspawndist`, `maxspawndist`, `incity`, `instreet`, `inbuilding`, `building`, `inmultibuilding`, `multibuilding`, `insphere`, `structure`, `structuretags`, `hasstructure`, `area`, `phase`, `random`, `mindaycount`, `healthmultiply` e as outras chaves listadas.
- `minspawndist` compara com `getSharedSpawnPos()`, o spawn do mundo.
- No `spawner.json`, `PositionCheck` tem `incity`, `building` etc. e **não** tem `minspawndist` nem `area`. A pesquisa acertou isso.

**Erros:**
1. **`incity` direto em `conditions` do spawner dá erro** ("Invalid condition 'incity' for spawner rule!").
   - `SpawnerConditions` só aceita `dimension`, `mindist`, `maxdist`, `min/maxverticaldist`, `min/maxdaycount`, `min/maxheight`, `inwater`, `inlava`, `inliquid`, `inair`, `norestrictions`, `maxthis`, `maxlocal`, `maxtotal`, `maxhostile`, `maxpeaceful`, `maxneutral`, `validspawn`, `sturdy`, **`and`** e **`not`**.
   - As condições de posição ficam dentro de `"and": { "incity": true }`, ou de `"not": {...}`. As chaves AND e NOT existem no enum do jar 9.7.0.
2. **`building` × `multibuilding`.**
   - `building` compara com `getBuildingType()`, o nome do prédio **do chunk** (ex.: `apocalypse:hospital00`). Para o namespace `lostcities`, vem **sem prefixo** (`building1`).
   - Para um hospital 2×2 use `"multibuilding": ["apocalypse:hospital"]`, que compara com o ID completo do multibuilding.
   - O exemplo `"building": ["apocalypse:hospital"]` da pesquisa não casaria.
3. **Mesma origem das zonas** (seção 3, item 1). `area` com `areas.json` (box ou sphere em coordenadas absolutas) resolve isso em `spawn.json`.

O `onjoin` final do pack (`hostile: true → deny`) roda também para entidades carregadas do disco (`ForgeEventHandlers.onEntityJoinWorld` não filtra `loadedFromDisk`). Por isso as entidades hostis fixas em NBT (aranhas, illagers, creepers) são removidas. **Aldeões e golens não**, porque não são hostis.

---

## 5. Structory e Big Lost City: o que procede

**Structory 1.3.5** (sha1 igual ao do pack):
- **Spawners:**
  - 3 de **aranha**: `harvest/manor/large1.nbt`, `large2.nbt` (usados pelo `old_manor` ativo, pool `harvest/manor/main`) e `harvest/manor2/spider_spawner.nbt` (estrutura `dense_forest_ruin`, também no set `old_manor`).
  - 1 de **esqueleto** em `harvest/dungeon1.nbt`. Nenhum pool o referencia, então está inativo.
- **Erro da pesquisa:** "spawners de aranha em `harvest/old_manor/*`". Essas peças são do `old_manor.json_old`, inativo, e nelas há **entidades** aranha fixas, não spawners.
- **Entidades por jigsaw que a pesquisa não citou:**
  - `entities/random_illager` (evoker, pillager, vindicator, witch) em **toda a `taiga_ruin_underground`**, set `mid_rare_ruin`, que a pesquisa mandou "manter, ruínas sem mob".
  - `entities/witch` nas mansões `large1`/`large2`.
  - `entities/waterlogged_creeper` na `jungle_ruin` (set `ruin`).
  - O `onjoin` do pack as remove, mas elas aparecem e somem.
- **Aldeões:** não estão só no `outcast_villager_grassy`.
  - `entities/villager/*` (bandit, vagabond, outlander) aparecem em `firetower`, `boat` (o pool `boat` também usa `settlement_large`, com golem), `outcast_villager_desert` (copper/rock houses, torre), `farm_ruin` e `camp1`.
  - Tirar só o grassy do set **não basta**.
  - Correção melhor e barata: sobrescrever os pools `structory:entities/villager/outcast_1`, `outcast_desert`, `outcast_settlement` e `structory:entities/random_illager` com `minecraft:empty_pool_element`. Isso tira aldeões e illagers de todas as estruturas sem mexer no set.
  - Para as aranhas, sobrescrever os 3 NBT (trocar a entidade do spawner por zumbi) ou tirar `old_manor` e `dense_forest_ruin` do set.

**Big Lost City 1.0.1** (sha1 igual):
- **154** spawners, todos de zumbi (a pesquisa disse 169).
- **Não há spawner de creeper.** O `warehouselt.nbt` tem **2 entidades creeper fixas**, mais 5 zumbis; `store1lt.nbt` tem 7 zumbis fixos. O `onjoin` remove os creepers.
- São **42** sets (a pesquisa disse 43) e **6** de arranha-céu: black, red, ruinedred, ruinedblack, ruined e tall (a pesquisa disse 5).

**LC:** os spawners `easymobs`/`hardmobs` e o `chestloot` incoerente **procedem** (seção 3).

---

## 6. structure_set e esforço

**Tabela de structure_set:** os valores atuais citados conferem com os jars: Nolando, Structory, Big Lost City (carros 45/25, deco 45/30, casas 70–80/45–50, powerplant 75/55, ferriswheel 55/35), Underground Bunkers 25/20 e radiotowers 34/22. Todas as propostas respeitam `separation < spacing`.

Ajustes:
- **Structory `outcast_villager`:** em vez de tirar o grassy do set, use a correção de pools da seção 5. Se mantiverem o override do set, preservem o `salt` 420.
- **`structory:mid_rare_ruin`:** tem illagers fixos. Ou se aplica o override do pool `random_illager`, ou não dá para dizer "ruínas sem mob".
- **Linha "LC scattered com base militar e `minSpawnDistance`":** inválida (seção 3, item 4).
- **10 sets de carro a 36/20:** são cerca de 10 carros por célula de 576 blocos. Testar visualmente antes, porque pode poluir as rodovias do LC.

**Esforço:**
- As 8–12 h da fase "só conditions, loot e seletores" são plausíveis. Some 2–4 h para as correções de pools e NBT do Structory e do Nolando (GLM e structure modifier).
- As 40–70 h para cinco prédios novos são **otimistas**:
  - cada andar de 16×16 é uma part de slices;
  - um hospital 2×2 com 4 a 8 andares tem de 16 a 32 parts (ou variantes reaproveitadas);
  - o modo de edição só exporta com o ID original, o que obriga a renomear e montar os JSON de building e multibuilding à mão;
  - cada teste exige mundo novo, porque os registries só carregam com o mundo.
- Estimo **60–100 h** para os cinco prédios. A base militar deve ser multibuilding urbano ou estrutura colocada por script, já que scattered não tem filtro de distância.

---

## 7. Correções à pesquisa (lista)

1. Nolando: faltou o *structure modifier* que põe Mutant Zombie como único spawn natural em 4 estruturas.
2. Nolando: as armas TaCZ vêm por GLM. Trocar só as tabelas `chests/*` não resolve; é preciso sobrescrever `chests/additional_tacz_loot_*` e os blocos `weapon_crate` e `ammo_pile`. Nunca usar `replace:true` no `global_loot_modifiers.json`.
3. Nolando: são 55 spawners, não 64. A lista de GLM cita um modificador inexistente (`tacz_gun_and_ammo_pistol_only`): erro no log.
4. Underground Bunkers: o "skeleton" é `skeleton_skull`. Faltou citar as 7 celas SCP com entidades de mods ausentes.
5. Lost Radar: faltou McJtyLib como mod novo, a receita com ender pearl e as categorias padrão só com prédios do LC base.
6. LC: as distâncias são medidas de (0,0), não do spawn. A origem fica inconsistente com o In Control `minspawndist` e com o `getSharedSpawnPos` do KubeJS.
7. LC: `citySpawnMultiplier` tem faixa documentada de 0 a 1. A interpolação é linear, o que agora está verificado.
8. LC: `feather` antecipa a aparição (de min−feather até min), não a atrasa.
9. LC: scattered não aceita `minSpawnDistance`, então base militar e heliponto scattered não têm gate por distância.
10. LC: spawner com `mob` ignora `tag`, então "zumbi policial" precisa de entrada só com `tag`.
11. LC: `/lostcities update` mantém o ID original (sobrescreve o prédio no mundo todo). Para prédios novos use `exportpart` ou renomeie. Há também `createpart` e `createbuilding`, que a pesquisa não citou.
12. In Control: `incity` no spawner vai dentro de `"and": {...}`. Para multibuilding use `multibuilding`, não `building`. O nome de building do namespace `lostcities` vem sem prefixo.
13. Structory: os spawners de aranha estão em `manor/large1`, `manor/large2` e `manor2/spider_spawner`. O `old_manor/*` está inativo e só tem entidades. Faltaram illagers na `taiga_ruin_underground`, creeper na `jungle_ruin` e aldeões em firetower, boat e desert. Tirar só o grassy não basta.
14. Big Lost City: não há spawner de creeper, e sim 2 creepers fixos. São 154 spawners de zumbi, 42 sets e 6 de arranha-céu.
15. LC `chestloot`: o peso dominante é `simple_dungeon` (30), não as tabelas raras.

## 8. Riscos

- **Mutant Zombie em massa** nas cidades do Nolando depois do dia 20, se o structure modifier não for neutralizado. Mutant Zombie é quase chefe: quebra a curva de dificuldade e o TPS com hordas.
- **Armas T3 no início** (11 weapon_crates e GLMs) se o loot for tratado só pelas tabelas de baú.
- **Zonas desalinhadas:** LC conta de 0,0 e In Control/KubeJS do spawn. Com spawn deslocado (oceano em 0,0), a Z0 fica fora do lugar.
- **Log poluído:** GLM inexistente, tabelas `marbledsfirstaid`, entidades SCP. Não quebra, mas atrapalha o `debug_instancia.py`.
- **Override de pools e NBT do Structory e do Nolando** depende de a ordem de datapacks do KubeJS vencer. Funciona hoje com o radiotowers, mas confirmar no log.
- **Spawners que continuam girando** (aranha, esqueleto, blaze e bruxa do LC) custam um pouco de CPU perto do jogador e quebram a imersão. `generateSpawners:false` ou o override de `easymobs`/`hardmobs` resolve.
- **`allowModDistribution`** não verificado para nenhum mod (a API exige chave). Confirmar no painel do autor ou testando a exportação do zip pela CF antes da release.
- **Mudanças de worldgen só valem em mundos novos.** Os testes exigem Chunky + spark num mundo novo para cada iteração.

## Fontes
- APIs do Modrinth e cfwidget, e o endpoint `curseforge.com/api/v1/mods/<id>/files/<fileId>`.
- Código: https://github.com/McJtyMods/LostCities (branch 1.20, versão 1.20-7.5.13): `City.java`, `CityStyle.java`, `ObjectSelector.java`, `ScatteredReference.java`, `LostCityTerrainFeature.java`, `Configuration.java`, `ForgeEventHandlers.java`, `docs/edit_mode.md`.
- Código: https://github.com/McJtyMods/InControl (branch 1.20, versão 1.20-9.7.0): `SpawnerConditions.java`, `PositionCheck.java`, `GenericRuleEvaluator.java`, `LostCitySupport.java`, `ForgeEventHandlers.java`.
- Página da CF do ChaosZPack (dependências e "Not compatible with Lost Cities Modern Tweaks") e do LC²H (End-Of-Life em 26/12), via cfwidget.
- Espelho do [TaCZ] Military Structures: https://skinmc.net/project/tacz-military-structures
