# Frente 1: estruturas, mapa e worldgen (pesquisa, item 231)

Data: 24/12/2026. Fase de pesquisa: nada foi alterado no repo.

**Como foi verificado.** Os metadados vêm da API do Modrinth (`/v2/project`, `/version?game_versions=["1.20.1"]&loaders=["forge"]`) e do espelho público da CurseForge `api.cfwidget.com` (ID do projeto, fileID e data do arquivo 1.20.1 Forge). Também baixei e inspecionei os jars em pasta temporária, só leitura: `mods.toml` (dependências obrigatórias e licença declarada), `structure_set` (spacing e separation), `worldgen/structure` (`spawn_overrides`), tags de bioma, loot tables e NBT das estruturas (varri blocos `spawner` e IDs de entidades). Do Lost Cities 7.5.13 li as strings das classes de config e de assets, a documentação oficial (`mcjty.eu/docs/mods/lost-cities/asset_structure` e `city_generation`, `docs/edit_mode.md` no GitHub 1.20) e os assets embutidos. Do In Control 9.7.0 li a lista de palavras-chave do `RuleKeys` e do `spawner/PositionCheck`.

**O que não consegui verificar.** O `allowModDistribution` de cada projeto na CurseForge: a API oficial exige chave e o cfwidget não traz esse campo. Na coluna "distribuição" registro onde o mod está hospedado e a licença; o flag ficou **não verificado**. Para um zip da CurseForge, o que importa na prática é o mod **estar na CurseForge**, porque o manifesto referencia projectID e fileID. Mod só do Modrinth com licença ARR não pode ir nos overrides. O comportamento em jogo (geração e desempenho) **não foi testado em mundo**: os números de desempenho são estimativas pelo tamanho e tipo do conteúdo.

---

## 0. Resumo e recomendação

1. **O motor do mapa continua sendo o Lost Cities.** Ele já tem quase tudo o que o design PZ/7DTD/DayZ pede, e o pack quase não usa:
   - `citySpawnDistance1/2` e `citySpawnMultiplier1/2` escalam o "fator de cidade" pela distância do spawn. Hoje estão desligados (`citySpawnDistance2 = 0`).
   - Seletores de prédio no citystyle aceitam `minSpawnDistance`, `maxSpawnDistance` e `feather`. Confirmei no `ObjectSelector` do 7.5.13. Com isso, prédio militar só aparece longe do spawn.
   - Loot por prédio e por andar: `loot` na paleta aponta para um asset de `conditions` com testes `inbuilding`, `inpart`, `range`, `cellar`, `top` e `inbiome`.
   - Estruturas "scattered" fora das cidades, com `nearhighway` para postos e restaurantes de beira de estrada.
   - Rodovias entre cidades (`INTERCITY_NETWORK_V1`, já ligadas).
   - Modo de edição com `/lostcities update`, que exporta o que você construir no jogo como parts JSON. Isso torna viável criar hospital, delegacia e base militar próprios.
2. **Mod de estrutura novo recomendado: só um, Nolando Apocalypse.** Ele traz posto de gasolina, delegacia, avião caído, estande de tiro, prisão, escola e cidadezinhas com loja de armas e hospital. Todos os spawners dele são de zumbi e o mod está na CurseForge. É obrigatório sobrescrever o loot dele: ele dá armas TaCZ inteiras (AK-47, AUG, HK416D) em baús e em blocos "weapon crate", o que fura a progressão por tiers. Opcionais: Underground Bunkers (bunker raro) e Lost Radar (radar que acha prédios por categoria).
3. **Reprovados:**
   - [TaCZ] Military Structures: só no Modrinth, exige Superb Warfare e Simple Enemy, que traz soldados humanos.
   - ChaosZPack: 11 dependências obrigatórias e incompatível com o LCMT.
   - Abandoned Urban: spawners de esqueleto, cave spider, stray, bruxa e vindicator.
   - Towns and Towers e Dungeons and Taverns: vilas, illagers e taverna.
   - Repurposed Structures e YUNG's: spawners de esqueleto e aranha, tema fantasia.
   - Roads/Settlement Roads: só liga vilas, e o pack não tem vilas.
   - LC²H: entra em End-Of-Life em 26/12/2026.
4. **Problemas que já existem no pack:**
   - Os spawners das cidades do Lost Cities usam `easymobs` (zumbi, **esqueleto, aranha**) e `hardmobs` (**blaze, bruxa**), e o LCMT não sobrescreve isso.
   - O loot genérico dos baús do LC (`conditions/chestloot`) sorteia tabelas vanilla incoerentes: end city, mansão, pirâmides, vila.
   - O Structory tem spawners de aranha nas mansões e assentamentos com aldeões e golem.
   - O Big Lost City tem 1 spawner de creeper.

   O In Control nega os spawns, mas os spawners continuam lá girando um esqueleto ou uma aranha.
5. **Zonas de risco** (seção 2):
   - Escala de cidades pelo perfil LC, distância do spawn.
   - Tipos de prédio por distância (seletores do LC).
   - Loot por zona: condições do LC por prédio mais um modificador por posição (LootJS ou `location_check` vanilla).
   - Densidade de zumbis: In Control `minspawndist`/`maxspawndist` e `incity`/`building`.
   - Vida, dano e elites: `dificuldade.js` multiplicando pela zona. O Champions já é sorteado lá.
6. **Biomas: não trocar.** Mantenha os vanilla mais os colormaps do pack próprio. Terralith é o único aceitável se quiserem variedade; detalhes na seção 3.

---

## 1. Mods e datapacks de estrutura (1.20.1 Forge)

Legenda: **CF** = CurseForge (ID do projeto / fileID). **MR** = Modrinth. "Spawners" vem da varredura dos NBT do jar.

### 1.1 Recomendado

#### Nolando Apocalypse
| Campo | Valor |
|---|---|
| Slug | `nolando-apocalypse` (CF e MR) |
| Arquivo 1.20.1 Forge | `nolandoapocalypse-1.1.4-1.20.1.jar`, CF 1325949 / 9451605, 05/11/2026 (MR `Yo5x99KA`, mesma versão) |
| Links | https://www.curseforge.com/minecraft/mc-mods/nolando-apocalypse · https://modrinth.com/mod/nolando-apocalypse |
| Dependências obrigatórias | nenhuma além do Forge |
| Lado | **ambos**. O MR diz "client unsupported", mas o mod registra 7 blocos (ammo_pile, first_aid_box, gas_canister, radio, suitcase, weapon_crate, wooden_crate) e o item military_dogtag, com assets |
| Licença | All Rights Reserved (mods.toml e MR). Está na CF, então pode ser referenciado no manifesto. `allowModDistribution` **não verificado** |
| Conteúdo | 12 estruturas jigsaw: `gas_station`, `crashed_airplane`, `shootingrange`, `police_station` (set `generic_structures`); `commondistrict` (bairro, planícies); `stonebrook` (cidadezinha com `gunstore`, `hospital`, `stash`, `airdrop`) e `westwood` (set `stonecities`); `mirazad` (cidade de deserto); `prison`; `school`; `ferris_wheel` (selva) |
| Mobs | 64 spawners, **todos de `minecraft:zombie`** no NBT. Nenhuma entidade hostil fixa. Os sets têm `spawn_overrides` com `monster: []`, ou seja, sem spawn natural vanilla dentro da caixa. O spawner noturno do In Control (`spawner.json`) é um sistema à parte e deve continuar funcionando lá (**não verificado em jogo**) |
| Loot | 44 tabelas próprias (`nolandoapocalypse:chests/*` e `blocks/*`), sobrescrevíveis por `kubejs/data/nolandoapocalypse/loot_tables/...`. **Atenção:** `blocks/weapon_crate` dá arma TaCZ inteira (sks_tactical, ak47, aug, hk416d...), `blocks/ammo_pile` dá munição pesada (.308, .338) e há tabelas `additional_tacz_loot_gun_*`. Tudo precisa ser trocado por peças e materiais do tier da zona. As tabelas `additional_marbledsfirstaid_*` citam um mod ausente: geram aviso e ficam vazias |
| Configurável | sem config própria. Spacing e separation via override do `structure_set` (os JSONs têm comentários `//`; o override pode ser JSON puro) |
| Biomas (tags) | planícies, floresta, selva, taiga, savana, deserto |
| Desempenho | médio. Jigsaw de tamanho 5–6 com `max_distance_from_center` até 96 nas cidadezinhas e 76 NBT. Ajuda ter o Structure Layout Optimizer (já sugerido em `docs/proposta-texturas-desempenho.md`) |
| Problemas | Autor solo, atualizações lentas. Cidades jigsaw podem cair dentro de cidade do LC: pôr os IDs no `avoidStructures` do `lostcities-server.toml` (seção 5). Tema e loot "civil" coerentes com o pack |

#### Lost Radar (opcional, apoio à exploração)
| Campo | Valor |
|---|---|
| Slug / arquivo | `lost-radar`, `lostradar-1.20-1.1.0.jar`, CF 1274451 / 7288294 (beta, 03/12/2025), MR `OajOZwgD` |
| Dependências | The Lost Cities, McJtyLib (obrigatórias); The One Probe (opcional) |
| Lado / licença | ambos / MIT, "pode usar livremente em qualquer modpack" |
| Função | Item radar (gasta energia) que mostra o mapa da cidade e **procura prédios específicos**. Foi feito para modpacks com categorias de prédio configuradas, ou seja, casa com prédios temáticos (seção 4) |
| Problemas | Arquivo marcado beta. Mais uma lib (McJtyLib) |

#### Underground Bunkers (opcional, bunker militar raro)
| Campo | Valor |
|---|---|
| Slug / arquivo | `underground-bunkers`, `UndergroundBunkers-1.0.5-1.20.x-forge.jar`, CF 961418 / 5727027 (15/09/2024), MR `MRK4tULJ` |
| Dependências / lado / licença | nenhuma / só dados (servidor; recomendo instalar nos dois por simplicidade) / ARR, na CF |
| Conteúdo | 1 estrutura jigsaw subterrânea (`start_height` −20, tamanho 6, raio 106), set `minor_structures` 25/20, ou seja, **comum demais** |
| Mobs | 3 peças de spawner de zumbi (pool `underground_bunker_spawners`). Há `minecraft:skeleton` no NBT de `underground_bunkers_large_room_3` (spawner ou caveira: **não verificado**) |
| Loot | `underground_bunkers:chests/underground_bunker/{normal,supply,treasure}`. Hoje dá armadura de diamante; sobrescrever |
| Problemas | Sem atualização desde 2024. Raridade precisa de override (seção 5) |

### 1.2 Avaliados com ressalvas

#### OutpostZero
| Campo | Valor |
|---|---|
| Arquivo | `outpostzero-forge-1.20.1-1.0.25.jar`, CF 1479832 / 9740183 (21/11/2026). No MR está desatualizado (1.0.10) |
| Dependências / lado / licença | nenhuma / ambos (blocos e itens) / ARR, na CF |
| Conteúdo | Bunker inicial perto do spawn (configurável) e bunkers extras colocados **por código**, não por `structure_set`. A config usa região R×R chunks e frequência 1/N, algo como "um a cada dois mil blocos". Traz blocos de infraestrutura, lanterna, gerador, máscara de gás e 55 loot tables |
| Mobs | nenhum spawner. NBT cita `zombieawareness:scent`; sem o mod, só gera aviso no log |
| Problemas | Tem vacina e infecção próprias integradas ao The Hordes (`enableHordesCureCompat`), o que bate de frente com a narrativa da vacina do Projeto Lázaro: desligar. Mais itens de sobrevivência que podem sobrepor o Legendary Survival Overhaul. Bom só se o dono quiser o "abrigo inicial" como zona segura |

#### Keerdm's Zombie Apocalypse Essentials
| Campo | Valor |
|---|---|
| Arquivo | `Keerdm Zombie Apocalypse Essentials (TACZ) 1.42.jar`, CF 1061079 / 7740113 (10/03/2026) |
| Dependências | The Lost Cities e **Immersive Weathering** (obrigatória, mod grande de intemperismo de blocos) |
| Licença | Página da CF: ARR, "pode incluir em modpacks" (o mods.toml diz Apache 2.0; o autor esclarece que vale ARR) |
| Conteúdo | Worldstyle próprio do LC (`keerdm_zombie_essentials:testworld`): linhas de energia, turbinas eólicas, cabana, torre de rádio e **carros abandonados nas rodovias** com loot de carro |
| Problemas | Sobrescreve `lostcities:conditions/chestloot` com baús de **armas TaCZ** (fura os tiers) e `easymobs` (só zumbi, o que é bom). O worldstyle dele concorre com o do LCMT: é um ou outro, ou um worldstyle nosso que referencie os dois. Custo extra do Immersive Weathering |

#### Nolando StructureZ
`nolando-structurez`, `nolandostructurez-0.0.1-1.20.1.jar`, CF 1254619 / 6476141 (29/04/2025), ARR, ambos. Traz 4 prédios de BuildBucket: banco, hotel e dois subúrbios. Os spawners são de zumbi e o `spawn_overrides` adiciona zumbi vanilla. Versão 0.0.1, e o próprio autor manda usar o Nolando Apocalypse. O addon `nolando-loot` (CF 1254625) injeta armas TaCZ: não usar. Só vale como variedade extra.

### 1.3 Reprovados (motivo verificado)

| Mod | Arquivo 1.20.1 Forge / onde | Motivo |
|---|---|---|
| [TaCZ] Military Structures (`tacz-military-structures`) | 1.4, **só MR** (`lMY1pwmt`, 29/11/2026), ARR | Exige **Superb Warfare** e **Simple Enemy**. Os NBT têm soldados `simpleenemymod:ruunit` e `usunit` (humanos armados, não zumbis), além de aldeões e veículos SBW. Fora da CF, ARR: não pode ir no zip. As bases (airfield, camp, outpost, checkpoint) são ótima referência visual para o que construir no LC |
| ChaosZPack Lost Cities (`chaoszpack-lostcities`) | v1.4.1, CF 1222668 / 7801045, ARR | 11 dependências obrigatórias (Immersive Weathering, Horror Elements, Survival Instinct, MineTraps, MrCrayfish Furniture, Create Deco, Keerdm, Doomsday...), mais LC²H, Bandits e "Remastered" pela página. **Incompatível com o LCMT** (página da CF). Útil como exemplo: tem hospital, quartel de bombeiros, Walmart e posto com loot por prédio via `conditions` |
| Abandoned Urban remaster | 1.0.0, CF 1431721 / 7468604, MIT | Spawners com cave spider, skeleton, stray, witch e vindicator. Usa o placement `berezka_api:...` sem declarar dependência |
| Abandoned Structures (berezka) | só MR, ARR | Exige Berezka's library e blocos `the_lost_city:spawners_*` de outro mod |
| Murcs Zombie Additions | só MR, MIT | Zumbis e biomas próprios; fora da CF |
| Pomkots World | CF 1319987 (alpha), GPL | Addon LC de tema sci-fi |
| Towns and Towers | 1.12, CF 626761 / 4923828 (2023), CC-BY-NC-SA, exige Cristel Lib | Vilas e postos de pillager. O LC já evita vilas e o In Control nega illagers |
| Dungeons and Taverns | MR 3.0.3.f (2024), ARR. Slug da CF **não encontrado** | Fantasia, taverna com aldeões, illagers e spawners (conteúdo **não inspecionado no jar**) |
| Repurposed Structures | 7.1.25, CF 368293 / 8688287 | Variações de estruturas vanilla com spawners de esqueleto e aranha e outposts (**não inspecionado no jar**) |
| YUNG's Better Dungeons/Mineshafts | MR 4.0.4, exige YUNG's API | Masmorras com spawners de esqueleto e aranha; tema medieval |
| Countered's Settlement Roads | 3.1.0-beta.1, CF 1140708 / 10126169, MIT, exige MidnightLib e Architectury | Só liga **vilas**; o pack não tem |
| All Roads | MR 0.1.0 (2024), exige Async Locator | Experimental, liga vilas e estruturas |
| The Roads More Travelled | 0.6, CF 1512955 / 9781544, CC-BY-NC | Só erode trilhas por onde o jogador anda (ambiente), não cria estradas |
| TACZ: Loot / TaCZ Structure Loot | CF 1820169 / 9946490; MR `tacz-structure-loot` | Injetam **armas TaCZ inteiras** em baús de estrutura (inclusive Lost Cities), o que fura a progressão por tiers |
| LC²H (Lost Cities Multithreaded) | CF 1325431 / 9613720 (4.3.1-LTS) | **End-Of-Life em 26/12/2026** (página da CF). Mexe no pipeline do LC: risco a cada versão do LC 7.5.x |

### 1.4 Gerenciadores de raridade (opcionais)
| Mod | Arquivo | Notas |
|---|---|---|
| Sparse Structures | `sparsestructures-forge-1.20.1-3.0.jar`, CF 911437 / 6453956, MR `sparsestructures`; MIT; servidor | `spreadFactor` global e por estrutura, salt por ID (evita aglomerar), `/dumpstructuresets` |
| Structurify | `structurify-forge-2.0.43+mc1.20.1.jar`, CF 1087551 / 9144609; CC-BY-NC-ND-4.0 | Spacing e separation por set, lista de biomas por estrutura, **flatness check** e **biome check**. O MR lista YACL como obrigatório; a página diz que no Forge não precisa (**não verificado**) |

Recomendação: como o pack já sobrescreve `structure_set` pelo `kubejs/data` (radiotowers), continuem com override por JSON e sem mod novo. Só vale pôr o Structurify se quiserem o flatness check, para cidadezinhas jigsaw não nascerem em encosta.

### 1.5 Mods de estrutura que já estão no pack (achados)

| Mod | Sets atuais (spacing/separation) | Mobs no NBT | Loot |
|---|---|---|---|
| Radio Towers | 34/22 (override do pack) | — | airdrop sobrescrito |
| Cinch's Abandoned Houses (MIT) | `abandoned_house` 35/15 (3 variantes) | nenhum | vanilla, com diamante |
| Structory | `outcast_villager` 44/14 (capela, cemitério, acampamento, **assentamento de aldeões**, ruína, torre de incêndio); `old_manor` 42/16; `ruin` 30/10; `ruin_quiet` 23/10; `mid_rare_ruin` 30/16 | **spawners de aranha** (`harvest/old_manor/*`, `manor/large*`, `manor2/spider_spawner`); aldeões e golem em `outcast_villager/settlement_large` e `entities/villager/*`; peças `entities/pillager`, `witch`, `waterlogged_creeper` | 53 tabelas; maçã encantada, diamante |
| Big Lost City | 43 sets: carros e deco 45/25–30, arranha-céus 80/40–60, casas 70/45, loja e armazém 70–75/50–55, tendas 45/25, contêiner 40/30, usina 75/55, roda-gigante 55/35 | 169 spawners de zumbi e **1 creeper** (`warehouselt.nbt`) | 4 tabelas: totem, maçã encantada, diamante |
| Lost Cities Modern Tweaks (MIT) | prédios temáticos: `shopping/*`, `shopping_open/*`, `factory/*`, `townhall/*`, `library/*`, `center/*` (cleanroom), `highway/gas_station`, `highway/restaurant`, `cabin` | não sobrescreve `easymobs`/`hardmobs` | `lcmt:chests/*` por prédio (fábrica, shopping, prefeitura, biblioteca, centro) |
| Lost Cities 7.5.13 | `conditions/easymobs` = zumbi, **esqueleto, aranha**; `hardmobs` = **blaze, bruxa**; `chestloot` = lostcitychest (andares 4+ e porões) mais ~35 tabelas vanilla (end city, mansão, pirâmide, vilas...) | | |

Correções baratas sugeridas (só datapack, via `kubejs/data`):
- `kubejs/data/lostcities/lostcities/conditions/easymobs.json` e `hardmobs.json`: trocar por zumbi, husk, crawler e brute (com `factor`). Os spawners das cidades passam a ser coerentes.
- `kubejs/data/lostcities/lostcities/conditions/chestloot.json`: trocar o sorteio vanilla por tabelas `apocalypse:chests/...` por andar e porão (`range`, `cellar`).
- Structory: sobrescrever `structory:outcast_villager` (structure_set) **sem** `outcast_villager_grassy`. A mansão com spawner de aranha pode ficar, já que o In Control nega o spawn, ou sair do set `old_manor`.
- Sobrescrever as loot tables de Big Lost City, Structory e Cinch's com as tabelas do pack (sem totem nem maçã encantada).

---

## 2. Zonas de risco

### 2.1 Tabela proposta (distância do spawn do mundo, em blocos)

O LC procura o spawn em espiral a partir do centro do mundo, então o spawn fica perto de 0,0 e anéis em coordenada absoluta também funcionam.

| Zona | Distância | Cidades (fator LC) | Estruturas | Zumbis | Elites (Champions via `dificuldade.js`) | Loot |
|---|---|---|---|---|---|---|
| Z0 Abrigo | 0–400 | nenhuma (mult. 0) | Cinch's, cabana do LC/LCMT, torre de rádio garantida, (opc.) bunker inicial do OutpostZero | ×0,5 (In Control nega 50%) | sem bônus | comida, ferramentas, T1 baixo |
| Z1 Subúrbio | 400–1 200 | vilarejos (0 a 0,6) | postos (`highway_gas_station`), restaurante, `nolandoapocalypse:gas_station`/`police_station`, carros e tendas do Big Lost City | ×1,0 | regra do dia | T1, munição leve, remédios |
| Z2 Cidade | 1 200–2 500 | cidades normais (0,6 a 1,2) | supermercado (`lcmt:shopping*`), fábrica (`lcmt:factory*`), prefeitura e banco, escola, hospital, prisão (Nolando), delegacia | ×1,3, mais spawns `incity` | +5 pontos percentuais de chance | T2, peças de oficina, medicina |
| Z3 Zona vermelha | 2 500+ | metrópoles (até 1,5, mais andares) | base militar, heliponto e aeroporto (assets LC próprios, `minSpawnDistance` 2 500), Underground Bunkers, Laboratório Zero (3 500–4 000, já no `lazaro.js`) | ×1,6; mutantes no limite do dia | +10 p.p. e tier +1 | T3/T4: peças IE e Mekanism, kits de armeiro, peças do Immersive Aircraft |

Armas inteiras no loot: só T1 (pistolas) em delegacia e Z1. T2+ só como peças ou kit. A progressão continua sendo o Gun Smith Table por tier.

### 2.2 Lost Cities: perfil `apocalipse.json`

Os textos de config foram lidos no `LostCityProfile.class` do 7.5.13:
- `citySpawnDistance1` / `citySpawnMultiplier1`: "nesta distância do spawn (em blocos) o fator de cidade é igual a MULTIPLIER1".
- `citySpawnDistance2` / `citySpawnMultiplier2`: idem para o 2; "se for 0 não há escala" (hoje é 0).
- O fator entra no cálculo como multiplicador e é limitado a [0,1] (doc `city_generation`). Também pesa na altura: andares = MINFLOORS + random(MINFLOORS_CHANCE + (cityFactor + .1) × (MAXFLOORS_CHANCE − MINFLOORS_CHANCE)). Cidades com fator maior ficam maiores e mais altas.

Proposta (só para mundos novos; chunks já gerados não mudam):
```json
"citySpawnDistance1": 400,  "citySpawnMultiplier1": 0.0,
"citySpawnDistance2": 2500, "citySpawnMultiplier2": 1.5,
```
A interpolação entre as duas distâncias e o valor além de `citySpawnDistance2` **não foram verificados no código**: provavelmente linear com o último valor mantido. Testar com Xaero/Chunky. Ajustes complementares:
- `scatteredChanceMultiplier` 1.0 → 1.5: mais postos, restaurantes e cabanas entre as cidades.
- `cityStyleThreshold` / `cityStyleAlternative`: abaixo de um fator, usa um citystyle alternativo. Dá para fazer "borda de cidade" (casas e lojas) diferente do "centro" (arranha-céus e hospital).
- As rodovias já ligam cidades (`highwayRequiresTwoCities: true`, hubs entre 64 e 320 chunks). Com a Z0 sem cidades, não haverá rodovia no spawn. Para os POIs ficarem ligados por estrada, use os scattered com `"nearhighway": true` (posto, restaurante, checkpoint militar).

### 2.3 Lost Cities: prédio por distância

No citystyle, cada entrada de `selectors.buildings` / `multibuildings` aceita `factor`, `value`, `minSpawnDistance`, `maxSpawnDistance` e `feather`. A assinatura `(float factor, String value, int min, int max, int feather)` foi confirmada no `ObjectSelector` 7.5.13. Exemplo:
```json
"selectors": {
  "multibuildings": [
    { "factor": 0.3, "value": "apocalypse:base_militar", "minSpawnDistance": 2500, "feather": 300 },
    { "factor": 0.4, "value": "apocalypse:hospital",     "minSpawnDistance": 1200 },
    { "factor": 0.6, "value": "lcmt:shopping" }
  ]
}
```
Atenção: `inherit` **acrescenta** às listas do pai, e um override substitui o arquivo inteiro (doc `asset_structure`).

### 2.4 Loot por zona

- **Por tipo de prédio (LC):** asset `conditions` com `inbuilding`/`inpart`/`range` aponta para uma tabela por tipo (ex.: `apocalypse:chests/hospital`). As entradas de paleta usam `"loot": "apocalypse:hospital_loot"`.
- **Por distância:**
  - (a) Sem mod novo: dentro de cada tabela, pools com condição `minecraft:location_check` e `inverted` para "fora do quadrado ±1 200 / ±2 500". O anel sai quadrado. O Lootr gera o loot ao abrir com a posição do baú como origem (**não verificado com o Lootr 0.7.36**).
  - (b) Com **LootJS** (CF 570630 / 7551186, `lootjs-forge-1.20.1-2.13.1.jar`, LGPL, servidor, addon do KubeJS): um modificador global para baús, que lê a posição do contexto, calcula a zona e adiciona rolagens do pool T(zona). Também casa por estrutura (`anyStructure`) para Nolando e Big Lost City. É mais simples de manter; recomendo.
- **Airdrop:** o Radio Towers já tem `airdrop_loot_easy/medium/hard`. A tabela padrão poderia variar pela distância da torre (fora do escopo).

### 2.5 In Control (9.7.0): o que existe

Chaves confirmadas no `RuleKeys`: `minspawndist`, `maxspawndist` (distância do spawn do mundo), `incity`, `instreet`, `inbuilding`, `building`, `inmultibuilding`, `multibuilding`, `insphere` (Lost Cities), `structure`, `structuretags`, `hasstructure`, `biome`, `biometags`, `height`/`minheight`/`maxheight`, `seesky`, `light`, `random`, `spawner`, `spawntype`, `mindaycount`/`maxdaycount`, `phase`, `area`, `gamestage`, `healthmultiply`, `damagemultiply`, `addscoreboardtags`, `nbt`, `potion`.

No `spawner.json`, as condições de posição (`PositionCheck`) incluem `incity`, `instreet`, `inbuilding`, `building`, `structure`, `hasstructure`, `biome`, luz e `seesky`. **Não incluem** `minspawndist`; a distância do spawn só existe em `spawn.json`.

Exemplos (inserir **antes** da regra "default" dos zumbis em `spawn.json`, porque vale a primeira regra que casa):
```json
{ "dimension": ["minecraft:overworld","lostcities:lostcity"], "hostile": true,
  "maxspawndist": 400, "random": 0.5, "result": "deny" }
```
Cuidado para não cortar hordas do The Hordes na Z0: excluir os mobs `hordes:*` ou usar `spawntype` (**testar**).

Spawns extras na cidade (`spawner.json`):
```json
{ "phase": ["apoc_noite"], "mob": ["minecraft:zombie","minecraft:husk","mutantszombies:crawler"],
  "weights": [6,2,1], "persecond": 0.2, "attempts": 10,
  "amount": { "minimum": 2, "maximum": 4, "groupdistance": 6 },
  "conditions": { "dimension": ["minecraft:overworld","lostcities:lostcity"],
                  "mindist": 24, "maxdist": 64, "incity": true, "maxthis": 60, "maxlocal": 18 } }
```
A sintaxe exata de `incity` dentro de `conditions` do spawner **não foi testada**.

Mais zumbis num tipo de prédio: `"building": ["apocalypse:hospital"]`. O ID é o `getBuildingId` do LC; confira com `/lostcities debug` no jogo.

### 2.6 Outros controles

- **KubeJS (`dificuldade.js`)**: o lugar certo para escala por zona. O script já escala cada zumbi uma vez no spawn (`apoc_dif`) e já sorteia as elites (o Champions está com chance global 0). Acrescentar:
  ```js
  // Rhino: var nas funções chamadas muitas vezes
  function difZona(e) {
    var sp = e.level.getSharedSpawnPos()
    var dx = e.x - sp.x, dz = e.z - sp.z
    var d = Math.sqrt(dx * dx + dz * dz)
    return d < 400 ? 0 : d < 1200 ? 1 : d < 2500 ? 2 : 3
  }
  // multiplicadores [vida, dano, +chance de elite]: Z0 [0.8,0.8,0], Z1 [1,1,0], Z2 [1.15,1.1,0.05], Z3 [1.35,1.2,0.10]
  ```
  Dentro de cidade, `progressao.js` já usa `LostCities.lostCitiesImp.getLostInfo(level).getChunkInfo(cx,cz)`. A API do 7.5.13 (`ILostChunkInfo`) tem `isCity`, `getBuildingId`, `getBuildingType`, `getCityStyle`, `getNumFloors`, `getCityLevel` e `getCityInfo` (raio e estilo). Com isso dá para dar +1 zona "no centro de cidade grande" ou "dentro de prédio militar".
- **Improved Mobs**: tem `Difficulty type = DISTANCESPAWN` com faixas `"0-0","1000-5"...`, mas isso **substitui** o modo `GLOBAL` (por dia) que o pack usa. Não trocar; a zona fica no KubeJS.
- **Lost Souls 4.1.8**: só tem `hauntedChance` global e `excludedBuildings`. Não escala por distância. Pode excluir as cabanas da Z0 (`excludedBuildings`) para o início ser mais calmo. Os IDs de prédio são os do LC.
- **Champions**: já controlado pelo `dificuldade.js`; basta somar o bônus da zona na chance e no tier.

---

## 3. Biomas

Recomendação: **não adicionar mod de bioma.**

| Opção | Arquivo 1.20.1 Forge | Prós | Contras |
|---|---|---|---|
| Vanilla + colormaps do pack (atual) | — | Mais leve. Todos os mods de estrutura usam tags vanilla (`#minecraft:is_forest` etc.). O LC (`cityMinHeight` 50 / `cityMaxHeight` 150) funciona bem no relevo vanilla | Pouca variedade |
| Terralith | `Terralith_1.20.x_v2.5.4.jar`, CF 513688 / 5512076 (2024), licença Stardust Labs; só datapack (blocos vanilla) | Mesma casa do Structory, sem blocos novos, tags compatíveis | Relevo alto e dramático fica fora da faixa de altura das cidades: menos cidades e mais "terrain fix" nas bordas. Geração mais cara (**estimativa**). Os biomas "bonitos" brigam com o clima de wasteland |
| Regions Unexplored | 0.5.6, CF 659110 / 5558225 (MIT), exige TerraBlender | Muitos biomas | Blocos e árvores novos, mais memória com 8 GB, visual "fantasia" |
| Biomes O' Plenty | 19.0.0.96 (beta), CF 220318 / 6364065, TerraBlender | Popular | Idem, mais o rótulo beta |

Não encontrei relato específico de quebra do LC com Terralith (busca sem resultado relevante): **não verificado**. Se quiserem variedade, usem `citybiomemultipliers` no worldstyle (o LC já reduz cidade em oceano e rio) e citystyles por bioma (o LCMT já tem deserto, selva e neve).

---

## 4. Lost Cities 7.5.x: assets próprios (hospital, delegacia, supermercado, base militar)

**Dá para fazer, via datapack.** O formato é o do doc oficial `mcjty.eu/docs/mods/lost-cities/asset_structure`, conferido nos jars:
- Caminho `data/<ns>/lostcities/<pasta>/<id>.json`. As 13 pastas são: `buildings`, `parts`, `palettes`, `variants`, `styles`, `citystyles`, `worldstyles`, `conditions`, `multibuildings`, `scattered`, `stuff`, `predefinedcities`, `predefinedspheres`.
- Referência sem namespace vira `lostcities:` (sempre qualifiquem, ex.: `apocalypse:hospital`). Override com o mesmo caminho substitui o arquivo inteiro.
- **Part** = `xsize`, `zsize`, `slices` (camadas Y de strings) e `palette` local.
- **Building** = lista de `parts` por andar (com testes `top`, `ground`, `cellar`, `range`, `floor`), `minfloors`/`maxfloors`, `refpalette`.
- **Multibuilding** = `dimx`, `dimz` e grade `buildings[x][z]`.
- **Paleta**: entrada `{ "char": "C", "block": "minecraft:chest[facing=north]", "loot": "apocalypse:hospital_loot" }`. Spawner: `{ "char": "1", "block": "minecraft:spawner", "mob": "apocalypse:zumbis_hospital" }`. `loot` e `mob` apontam para um asset `conditions`, não direto para a tabela. Também há `tag` (NBT do bloco), `damaged` e `variant`.
- **Condition** = `values: [{ factor, value, <testes> }]`. Testes: `top`, `ground`, `cellar`, `isbuilding`, `issphere`, `floor`, `range "min,max"`, `chunkx`/`chunkz`, `inpart`, `inbuilding`, `inbiome` (sem tag). Confirmados no `ConditionContext.class`.
- **Scattered** (fora da cidade) = `buildings` ou `multibuilding`, mais `terrainheight` (`lowest|average|highest|ocean`), `terrainfix` (`none|clear|repeatslice`), `heightoffset`, `rotatable`, `clearhighwayrailing`, `supportpart`. Ele entra no `scattered.list` do worldstyle com `weight`, `biomes`, `maxheightdiff` e `nearhighway`.
- **Worldstyle**: o perfil aponta `worldStyle`. Hoje é `standard`, e o LCMT sobrescreve `lostcities:standard`. O nosso seria `apocalypse:mundo`, uma cópia do standard do LCMT mais os nossos citystyles e scattered.

**Loot por prédio, já funcionando em mods reais:**
- LCMT: `lcmt:conditions/factory_loot`, `shopping_loot` (com `inpart`), `town_loot`, `center_loot`.
- ChaosZPack: `conditions/hospital`, `firestation`, `walmart`, `shoploot`, `restaurantloot`, cada uma com a tabela temática mais uma de munição.

**Como produzir os prédios:**
1. **Modo de edição** (`docs/edit_mode.md`, LC 1.20): crie um mundo com "Edit mode" e modifique uma part gerada (blocos, baús, placas). `/lostcities update` exporta para `lostcities-updates/data/...` mantendo o ID. `/lostcities palette inspect/set/add` edita a paleta pelo chat, e `/lostcities refreshworld` mostra a prévia. Serve para **transformar prédios do LC ou LCMT** em hospital, delegacia ou farmácia trocando interior e paleta. É o caminho mais barato.
2. Prédio do zero: escrever o part JSON, ou construir sobre uma part "vazia" de 16×16 e exportar com o modo de edição. Não achei conversor oficial de NBT/schematic para part (**não verificado** se existe na comunidade).
3. Empacotar: em `kubejs/data/apocalypse/lostcities/...`, o mesmo mecanismo que já carrega o `structure_set` do radiotowers. Os assets do LC também são registros de datapack (`RegistryAssetRegistry`), então devem carregar (**testar**). A alternativa do doc é um jar "lowcodefml" com `mods.toml` (`modLoader="lowcodefml"`, dependência `lostcities [1.20-7.5.0,)`) e `pack.mcmeta` `pack_format: 15`.

**Mapa de tipos (reaproveitando o que já existe):**

| Tipo desejado | Origem | Esforço |
|---|---|---|
| Supermercado / shopping | `lcmt:shopping`, `lcmt:shopping_open` + condition `apocalypse:mercado` (comida, água, bandagem) | baixo (só loot) |
| Fábrica | `lcmt:factory` + loot de peças T2 (TFMG, Create) | baixo |
| Banco / prefeitura | `lcmt:townhall` (tem cofre) | baixo |
| Posto de gasolina | `lcmt:highway/gas_station` (scattered `nearhighway`) + Nolando `gas_station`; loot com combustível do TFMG | baixo |
| Restaurante | `lcmt:highway_restaurant` | baixo |
| Laboratório / centro de pesquisa | `lcmt:center` (cleanroom); loot de amostras e componentes, ligado ao Lázaro | baixo |
| Farmácia | building 1×1 novo (ou variante de loja do `building1–8`) + loot de remédio | médio (4–6 h) |
| Delegacia | multibuilding 2×1 novo; spawners de zumbi policial (zumbi com equipamento via `tag` do spawner) e armário de armas T1 | médio (6–10 h) |
| Hospital | multibuilding 2×2 novo, 4–8 andares | alto (10–16 h) |
| Quartel / base militar | scattered multibuilding 3×3 com muro, torres, hangar e paiol; `minSpawnDistance` 2 500; loot T3/T4 e peças do Immersive Aircraft | alto (16–24 h) |
| Heliponto / aeroporto | scattered 2×2 a 4×2 (pista, hangar, helicóptero caído de decoração) | médio-alto (8–14 h) |

Total para um primeiro conjunto: cerca de **8–12 h** reaproveitando LCMT e Nolando (só conditions, loot e seletores por distância) e mais **40–70 h** para os cinco prédios novos (farmácia, delegacia, hospital, base, heliponto), contando teste em mundo novo e leitura do `latest.log` para erros de codec. Dá para entregar em fases: primeiro conditions e loot, depois os prédios novos, um por versão.

---

## 5. Raridade: proposta de `structure_set`

Spacing e separation em chunks (1 chunk = 16 blocos; a célula tem `spacing × 16` blocos e cada célula tenta gerar uma estrutura). O override vai em `kubejs/data/<ns>/worldgen/structure_set/<nome>.json`. Os valores atuais foram lidos nos jars.

| Estrutura / set | Atual | Proposto | Motivo |
|---|---|---|---|
| `radiotowers:radiotower` (+`_2`) | 34/22 (override) | **manter 34/22** | Quest do cap. 1 precisa de 3 torres; a torre garantida no spawn continua |
| `cinchsabandonedhouses:abandoned_house` | 35/15 | **30/12** | É o loot "de início"; um pouco mais comum |
| `structory:outcast_villager` | 44/14 | **50/20, sem `outcast_villager_grassy`** | Tira aldeões e golem do mundo |
| `structory:old_manor` | 42/16 | **60/30** ou tirar `old_manor` (spider spawner) | Mansão com aranha |
| `structory:ruin`, `ruin_quiet`, `mid_rare_ruin` | 30/10, 23/10, 30/16 | manter | Ruínas sem mob |
| Big Lost City carros `car_1..10` | 45/25 | **36/20** | Mais carros abandonados na paisagem |
| Big Lost City `deco_1..14` | 45/30 | manter | |
| Big Lost City arranha-céus (5 sets) | 80/40–60 | **120/80** | Já há cidades do LC; arranha-céu solto no mato quebra o design |
| Big Lost City `house_*` / `store_1` / `warehouse` | 70–80/45–55 | **60/40** | POIs de Z1 |
| Big Lost City `powerplant` | 75/55 | **100/70** | POI raro |
| Big Lost City `tent_*`, contêineres | 45/25, 40–45/25–30 | **50/30** | |
| Big Lost City `ferriswheel` | 55/35 | **90/60** | Decoração |
| `nolandoapocalypse:generic_structures` (posto, avião, estande, delegacia) | 60/40 | **48/28** | POIs principais de beira de estrada |
| `nolandoapocalypse:stonecities` (stonebrook 7 / westwood 1) | 110/78 | **140/90** | Cidadezinha jigsaw; o LC já faz as cidades |
| `nolandoapocalypse:commondistrict` | 95/85 | **120/80** | |
| `nolandoapocalypse:mirazad` (deserto) | 85/66 | **120/80** | |
| `nolandoapocalypse:school` | 121/60 | **130/80** | |
| `nolandoapocalypse:prison` | 110/65 | **160/100** | Alto risco e alto loot |
| `nolandoapocalypse:ferris_wheel` | 110/65 | **160/100** | Decoração (selva) |
| `underground_bunkers:minor_structures` | 25/20 | **64/40** | Bunker deve ser achado raro |
| Nolando StructureZ (se entrar) | 80–100/55–65 | **110/70** | |
| Laboratório Zero | colocado pelo `lazaro.js` a 3 500–4 000 blocos | manter | Não é structure_set |
| LC scattered (`worldstyle.scattered`) | `areasize` 8, `chance` 0.7, `weightnone` 30 | `scatteredChanceMultiplier` 1.5 no perfil; base militar com `weight` baixo (2–3) e `minSpawnDistance` via citystyle ou multibuilding | |

Lembretes:
- Salt único por set (os mods já trazem).
- Somar ao `avoidStructures` do `lostcities-server.toml` as estruturas grandes que não podem cair dentro de cidade: `nolandoapocalypse:stonebrook`, `westwood`, `commondistrict`, `mirazad`, `prison` e `school`. Talvez também os arranha-céus do Big Lost City. Assim o LC deixa o buraco em vez de sobrepor. O suporte a tags nessa lista **não foi verificado**; usem IDs.
- Mudanças de worldgen só valem em chunks novos. Testar num mundo novo com Chunky e spark (já no pack).

---

## 6. Ordem de implementação sugerida (para a fase de execução)

1. Datapack de correção, sem mod novo: `easymobs`/`hardmobs`/`chestloot` do LC; loot tables de Big Lost City, Structory e Cinch's; set do Structory sem aldeões.
2. Perfil LC: `citySpawnDistance`/`Multiplier`, `scatteredChanceMultiplier`; worldstyle e citystyles próprios com seletores por distância; conditions de loot por prédio do LCMT.
3. KubeJS: zona no `dificuldade.js` (vida, dano, elite) e regras do In Control (Z0 mais calma, `incity` mais denso).
4. Nolando Apocalypse com loot sobrescrito, `structure_set` ajustado e `avoidStructures`. Se quiserem loot por distância simples de manter, entra o LootJS.
5. Prédios LC novos (farmácia, delegacia, hospital, base militar, heliponto) em fases. Lost Radar se quiserem a "busca por prédio".

## Fontes
- Modrinth API (`api.modrinth.com/v2`) e páginas: nolando-apocalypse, nolando-structurez, underground-bunkers, outpostzero, tacz-military-structures, chaoszpack-lost-cities, lost-radar, lost-worlds-lc, lc2h, structurify, sparsestructures, lootjs, terralith, regions-unexplored, towns-and-towers, dungeons-and-taverns, yungs-better-dungeons, the-roads-more-travelled, countereds-settlement-roads, all-roads, abandoned-urban-remaster, abandoned-structures-by-berezka, murcs-zombie-additions, pomkots-world, big-lost-city, lost-cities-modern-tweaks, cinchs-abandoned-houses, structory, the-lost-cities, in-control.
- CurseForge via `api.cfwidget.com/minecraft/mc-mods/<slug>` (IDs, fileIDs e descrições): nolando-apocalypse, nolando-structurez, nolando-loot, underground-bunkers, outpostzero, chaoszpack-lostcities, keerdm-zombie-apocalypse-essentials, tacz-loot-guns-in-structure-chests, lost-radar, lc2h, sparse-structures, structurify, repurposed-structures, towns-and-towers, terralith, regions-unexplored, biomes-o-plenty, the-roads-more-travelled, countereds-settlement-roads, lootjs, lost-cities-modern-tweaks, big-lost-city.
- Lost Cities: https://mcjty.eu/docs/mods/lost-cities/asset_structure · https://mcjty.eu/docs/mods/lost-cities/city_generation · https://github.com/McJtyMods/LostCities/blob/1.20/docs/edit_mode.md · https://github.com/McJtyMods/LostCities/blob/1.20/docs/profile_options.md
- Jars inspecionados: lostcities-1.20-7.5.13, incontrol 1.20-9.7.0, nolandoapocalypse-1.1.4, nolandostructurez-0.0.1, UndergroundBunkers-1.0.5, outpostzero 1.0.10 (MR), tacz-military-structures-1.4, chaoszpack 1.4.0 (MR), Keerdm 1.42 (CF), abandoned_urban-1.0.0, abandoned_structures-1.0.0, apocolypse_structures-1.2.0, tlc_saintsrows_pack-0.0.1, pomkotsworld-0.0.1, big_lost_city-1.0.1, lostcities-modern-tweaks-v1.1.2, cinchsabandonedhouses-2.1.0, Structory 1.3.5.
