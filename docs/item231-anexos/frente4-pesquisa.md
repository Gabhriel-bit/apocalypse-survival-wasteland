# Frente 4: sons e imersão (pesquisa, item 231)

Pack: Apocalypse Survival - Wasteland, MC 1.20.1, Forge 47.4.32. Pesquisa feita em 2026-12-24. O repo não foi alterado.

## Como os dados foram levantados

- **Modrinth**: API v2 (`/project/<slug>`, `/project/<slug>/version?game_versions=["1.20.1"]&loaders=["forge"]`). Daí vêm licença, lado (client/server), dependências obrigatórias e data.
- **CurseForge**: `api.cfwidget.com` para o ID do projeto, o arquivo 1.20.1 Forge mais recente (fileId) e a data. A lista de arquivos vem de `curseforge.com/api/v1/mods/<id>/files`.
- **`allowModDistribution`**: **NÃO VERIFICADO em nenhum item.** A API oficial do CF exige chave e as páginas do site ficam atrás de Cloudflare. Na prática isso pesa pouco: o zip do CF referencia mods hospedados no CF pelo projectID/fileID, e o app CurseForge sempre baixa esses mods. A flag só afeta launchers de terceiros (Prism, ATLauncher). Quando um item **existe só no Modrinth**, ele teria de ir nos overrides. Isso exige licença que permita redistribuição e costuma esbarrar na moderação do CF. Nesses casos o item vem marcado como **"só Modrinth"**.
- Nesta tabela, "Lado" é o que o autor declara.
- O que veio só de busca e não foi aberto direto vem marcado **(não verificado)**.

### Estado atual do pack (verificado nos .pw.toml e na instância local)

| Mod | Arquivo no pack | Último 1.20.1 Forge no CF | Situação |
|---|---|---|---|
| AmbientSounds 6 (CF 254284) | 6.4.1, fileId 10453169 | o mesmo (2026-12-19) | atualizado |
| Sound Physics Remastered (CF 535489) | forge-1.20.1-1.5.1, fileId 7032235 | o mesmo (2025-09-25, "alpha" no CF) | atualizado |
| Presence Footsteps (Forge) (CF 433068) | 1.9.1-beta.1, fileId 5015286 | o mesmo (2024-01-07) | atualizado (o Modrinth tem outro port, "presence-footsteps-forge" 1.0.0, de outro autor; não trocar) |
| Weather2 (CF 237746) | 2.8.3 | o mesmo (2024-04-07) | atualizado |
| Tissou's Zombie Pack (CF 312822) | TZP_1.20.1_2.7.zip | o mesmo | **verificado: tem 357 arquivos de som** (`assets/minecraft/sounds/mob/zombie`, `husk` etc.: idle, hurt, death, step, quebra de porta) e 3551 arquivos de CEM/random da OptiFine (o ETF lê) |

Na instância local do dono (`curseforge\minecraft\Instances\Apocalypse Survival`):

- **Logs**: não há "Maximum sound pool"/"Failed to create new sound handle" no `latest.log` nem no `stdout-logs.txt` da última sessão. Essa sessão provavelmente não teve horda grande.
- **AmbientSounds**: carregou o engine `basic` v3.3.0 com 33 regiões e 60 sons.
- **Presence Footsteps** (`config/presencefootsteps/userconfig.json`): `volume=70`, `maxSteppingEntities=50`, `targetEntities=ALL`.
- **Sound Physics**: está com os valores padrão (ver a seção 6).

---

## 1. Música dinâmica

### Resumo e recomendação

| # | Mod | Uso no pack | Veredito |
|---|---|---|---|
| A | **Ambience Mini** | Linguagem de config própria; flags globais via comando (KubeJS liga/desliga "horda"); `$combatant_count` (número de mobs lutando com você); `@night`, `$biome`, `$structures`, áreas. Leve (0,8 MB) e sem música embutida. | **Recomendado (1ª opção)** |
| B | **True Adaptive Music (TAM)** | Editor visual dentro do jogo. Predicados: combate com `minimumCount`, entidade próxima, **bloco próximo** (dá para detectar cidade da Lost Cities), estrutura, **scoreboard** (KubeJS marca horda), noite, vida. Usa Kotlin for Forge, que o pack já tem. | **Recomendado (alternativa)** |
| C | DCME | Engine por contexto (dia/noite/chuva/combate/estrutura/advancement); música vem por resource pack. | Possível; menos flexível para horda |
| D | Combat Music | Minúsculo (7 KB), só cliente: toca som/música quando N mobs te atacam. | Complemento barato, só se não usar A/B |
| E | Music Triggers | No papel é o mais completo (trigger `mob` com `min_entities`, trigger `command`, integra **Champions, Weather2 e Serene Seasons**, os três no pack). Mas o build 1.20.1 é *alpha*, está parado desde 2025-05 e tem vários bugs 1.20.1 abertos. | **Não recomendado** |
| F | Reactive Music | Jar Forge de **295 MB** com música fantasia/celta (clima errado); eventos limitados (`NEARBY_MOBS`, `NIGHT`, `BOSS`…); sem gancho para horda. | Não recomendado |
| G | Battle Music (Neko2n) | 113 MB com trilhas de Minecraft Dungeons/Story Mode (copyright da Mojang). | Não recomendado |
| H | Super Battle Music, Dynamic Music Updated, Constant Music, Enhanced Biomes Music, The Immersive Music Mod | Só ajustam ou trocam a música vanilla por bioma, ou repetem a função de A/B. | Não recomendados |

**"Musica"** e **"Shuffle"**: nenhum mod de música dinâmica com esses nomes para 1.20.1 Forge apareceu no Modrinth (busca "musica" só retornou MIMI, Musical Foxes etc.). Não encontrei. "Shuffle" não foi achado.

### Fichas

**A. Ambience Mini**
- Slug: `ambience-mini` (CF e Modrinth). CF ID **1311926**.
- Arquivo: `AmbienceMini-1.20.1-2.7.12.jar`, CF fileId **9322889**, de 2026-10-25.
- Link: https://www.curseforge.com/minecraft/mc-mods/ambience-mini · https://modrinth.com/mod/ambience-mini
- Dependências: nenhuma.
- Lado: cliente obrigatório. No servidor é opcional, mas **necessário** para flags, `@is_targeted`, `$structures` e contagem precisa de combate.
- Licença: LGPL-3.0. Hospedado no CF.
- Desempenho: leve, avalia o estado algumas vezes por segundo. Jar de 0,8 MB.
- Música:
  - Pasta `.minecraft/ambience_music/` com subpasta `music/` e o arquivo `music_config.txt`. Dá para mandar nos overrides do zip.
  - Aceita mp3 (ogg não verificado).
  - Suporta loop por tags `loopstart`/`loopend`.
- Eventos e propriedades (wiki "Events and Properties", verificada):
  - Tempo e clima: `@day`, `@night`, `@dusk`, `@dawn`, `@rain`, `@thunder`.
  - Combate: `@in_combat`, `@is_fighting`, `@is_targeted` (servidor), `@boss_fight`.
  - Combate em números: `$combatant_count` (int) e `$combatants` (lista com tipo e vida).
  - Ambiente: `$biome`, `$biome_tags`, `$dimension`, `$cave_score`, `$elevation`, `$health`, `$structures` (servidor), `$areas`.
  - Flags: `$flags["id"]`.
- Flags (servidor, operador):
  - Comandos: `/ambience_mini flag create|update|delete <id> [valor]`.
  - Ficam salvas em `world/am_storage/flags.json`.
  - São globais, o que encaixa na horda do The Hordes (mesmo dia para todos, `hordeEventByPlayerTime=false` segundo `hud_dias.js`).
- Exemplo (sintaxe da wiki; não testado):
  ```
  when ( @in_game ) play explorar;            # base: calma
  when ( @night ) play noite;
  when ( $combatant_count >= 6 ) play combate_grande;
  when ( $flags["horda"] == "sim" ) play horda;  # vence por vir depois / usar priority
  ```
  A prioridade exata entre `when` usa `play ... priority N` (ver "Music packs" na wiki).
- Gancho KubeJS (proposta, não testada): no tick do servidor, quando `dia % 7 == 0` e `dayTime % 24000 >= 18000` (mesma conta do `hud_dias.js`), rodar `server.runCommandSilent('ambience_mini flag update horda sim')`; ao amanhecer, `... horda nao`. A flag precisa ser criada uma vez com `create`.
- Lost Cities: as cidades não são "structures" vanilla, então `$structures` não as vê. Opções:
  - `$cave_score`/`$skylight_potential` (pouco preciso).
  - Uma flag por jogador não existe (as flags são globais).
  - Melhor usar o TAM (BlockNearby) ou o AmbientSounds para "som de cidade".

**B. True Adaptive Music**
- Slug: `true-adaptive-music`. CF ID **1208639**.
- Arquivo CF: `TrueAdaptiveMusic-forge-cf-2.10-1.20.1-all.jar`, fileId **9769864**, de 2026-11-23. No Modrinth há o 2.10.1+1.20.1, de 2026-11-25.
- Links: https://www.curseforge.com/minecraft/mc-mods/true-adaptive-music · https://modrinth.com/mod/true-adaptive-music
- Dependências: **Kotlin for Forge** (já no pack).
- Lado: cliente obrigatório, servidor opcional. O servidor sincroniza scoreboard e estrutura e avalia predicados "custom".
- Licença: GPL-3.0-or-later. 51 versões e desenvolvimento ativo.
- Desempenho: jar de 12 MB. Os predicados rodam no tick do cliente. O de combate roda a 1/10 da taxa e varre entidades num cubo de 20 blocos, o que com 250 zumbis deve ficar ok (não medido).
- Predicados (lidos no código-fonte do GitHub):
  - Situação do jogador: `combat` (com `entities` e `minimumCount`), `entity_nearby`, `block_nearby`, `health`.
  - Lugar: `biome`, `dimension`, `height`, `can_see_sky`, `structure`, `structure_set`, `structure_piece`.
  - Hora: `night_time`, `day_time`, `time_of_day`, `moon_phase`.
  - Clima: `weather`.
  - Integração externa: `scoreboard` (objective, valor, comparação), `team`, `custom` (JSON avaliado no servidor), `has_advancement`, `boss`/`boss_health`, `pillager_raid`.
  - Eventos: OnNightStart, OnDayStart, OnDeath, OnBossDefeat etc.
- Horda: KubeJS mantém um objective (ex.: `apoc_horda`) em 1 durante a horda e o pack usa `scoreboard apoc_horda >= 1`.
  - O valor chega ao cliente pelo `TAMClientNetworking.scoreboardState` quando o TAM está no servidor.
  - Sem o TAM no servidor, só funcionaria com objective exibido, porque o vanilla não sincroniza objectives ocultos.
  - (Leitura do código, **não testado**.)
  - Bug notado no código: `Comparison.NotEqual` faz `==`. Use `Equal`/`GreaterOrEqual`.
- Cidade da Lost Cities: `block_nearby` com blocos típicos das cidades (concreto, vidro, ferro, tijolo, blocos do Doomsday Decoration).
- Packs: há navegador de packs da comunidade dentro do jogo. A pasta do pack no disco **não foi verificada** (provavelmente em config/ ou na raiz; conferir no primeiro boot).

**C. [DCME] Dynamic Contextual Music Engine**
- Slug: `dcme-dynamic-contextual-music-engine`. CF ID **1460839**.
- Arquivo: `dcme-mc1.20.1-forge-1.0.5.jar`, fileId **9471430**, de 2026-11-06.
- Link: https://www.curseforge.com/minecraft/mc-mods/dcme-dynamic-contextual-music-engine
- Dependências: nenhuma.
- Lado: cliente, servidor opcional (PvP).
- Licença: **All Rights Reserved**. Hospedado no CF, então pode ir referenciado.
- Conteúdo: não traz música; as faixas vêm por RP.
- Contextos: dia/noite/amanhecer/anoitecer, chuva, subterrâneo, combate PvE (raio configurável), bosses, estrutura, estação (Serene Seasons), advancement.
- Sobreposição de config em `config/dcme/contexts/`.
- Bloqueia música de outros mods, configurável por namespace.
- Horda: não há condição de scoreboard/comando. Daria para fazer com um advancement concedido e revogado pelo KubeJS (gambiarra, não testado).
- Desempenho: jar de 238 KB, leve.

**D. Combat Music**
- Slug: `combat-music`. CF ID **508849**.
- Arquivo: `combat_music-4.0.jar`, fileId **5124518**, de 2024-02-21.
- Link: https://www.curseforge.com/minecraft/mc-mods/combat-music
- Dependências: nenhuma.
- Lado: só cliente.
- Licença: MIT.
- Configurável: número de mobs atacando, sound events tocados (precisam estar registrados, por exemplo via RP/KubeJS) e tempo até parar.
- Desempenho: desprezível.
- Uso: só serve se ficar com a música vanilla. Se usar A ou B, não precisa.

**E. Music Triggers**
- Slug: `music-triggers`. CF ID **518410**.
- Arquivo: `musictriggers-7.0.4.jar` (jar multi-versão), fileId **6497407**, de 2025-05-05. Marcado **alpha** no CF.
- Dependências: **The Impossible Library**, CF ID 661115, `theimpossiblelibrary-0.4.7.jar`, fileId 7250524, alpha.
- Lado: ambos. Os triggers `mob`, `command`, `raid`, `pvp` e `home` exigem o mod no servidor.
- Licença: LGPL-3.0. O autor permite usar em modpack.
- Jar de 31 MB.
- Triggers úteis (wiki moddedmc, verificada):
  - `mob`: `min_entities`, `detection_range` (padrão 16), `mob_targeting`, `horde_targeting_percentage`, `champion` (integra com Champions), `victory_id`.
  - `command`: `/musictriggers player commandtrigger <id>` (ou `/mt ...`). Fica ativo 1 tick e precisa de `persistence`.
  - `time`, `biome`, `structure`, `height`, `lowhp`, `raining`/`storming`/`tornado` (Weather2), `season` (Serene Seasons).
  - **`gamestage` só lista Game Stages até 1.19.2**, e os stages do KubeJS não são Game Stages.
- Problemas abertos no GitHub para 1.20.1:
  - #238 "Mod preventing server shutdown 1.20.1 forge".
  - #224 "Music breaks after returning to the main menu".
  - #219 "Detection range buggy".
  - #223, #213 e #227 (Impossible Library travando no boot, fechado).
- **Por isso não recomendo.**

**F. Reactive Music**
- Slug: `reactive-music`. CF ID **960382**.
- Arquivo: `reactivemusic-forge-1.3.5+1.20.1.jar`, fileId **8530909**, de 2026-07-29.
- Tamanho: **294,8 MB**.
- Licença: GPL-3.0.
- Lado: cliente. O Modrinth diz que o servidor não é suportado; o CF marca Client+Server.
- Dependências: a descrição diz "requires YACL", mas o metadado do build Forge não lista nada (**não verificado**).
- Songpacks: YAML em `resourcepacks/`.
- Eventos: `DAY`/`NIGHT`/`SUNSET`, `RAIN`/`STORM`, `UNDERGROUND`, `NEARBY_MOBS` (≥1 monstro, "may not work that well"), `BOSS`, `VILLAGE`, `HOME`, `BIOME=`.
- Não tem horda nem contagem de mobs.

**G/H.** Battle Music (Modrinth `battlemusic`, CC-BY, 113 MB) traz trilhas de jogos da Mojang, risco de copyright. Super Battle Music (CF 1595905, `battle-music-mod`, 1.4.1, de 2026-12-23) importa a música do usuário. Dynamic Music Updated (Modrinth `dynamic-music-updated` v2.3.2, de 2023-08, pede Architectury + Cloth) não tem combate.

### Fontes de música com licença livre (para o RP ou pasta próprios)

O ideal é **CC0** (sem atribuição) ou **CC-BY** (com créditos no README/changelog e numa tela de créditos). Evitar NC (não comercial; o CF tem programa de recompensa), ND e SA.

| Fonte | Licença | O que tem | Verificação |
|---|---|---|---|
| **HoliznaCC0** (Free Music Archive / Bandcamp) | **CC0 1.0** | Discografia enorme dedicada ao domínio público. Faixas ambientes e melancólicas, como "Grave Yard Magic" e "Three Feet Of Snow" (álbum *Depression*), "The Edge Of Nowhere" e "Last Train To Earth" (*A Small Town On Pluto*), álbum *Orphaned Media*. https://freemusicarchive.org/music/holiznacc0 | Licença por faixa vista nos resultados de busca; conferir faixa a faixa |
| **Scott Buckley** (scottbuckley.com.au/library) | **CC-BY 4.0** (exige o crédito no formato `'Faixa' by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au`) | Ambiente sombrio e tenso: "Shadows and Dust", "Incantation", "Soul Searcher", "Machina", "Nightfall" (tensão), "Ambush" (combate) | Busca; conferir cada página |
| **OpenGameArt.org** (tag post-apocalyptic) | CC0 / CC-BY por item | CC0: "EmptyCity: Background Music" (node/6681), "Post-Apocalyptic Morning, Afternoon and Night" de MintoDog (node/178490, ogg com loop), "The World Fell Silent / Outpost / Dirty Rain" (node/177977), "Ruined City Theme", "Factory ambiance". CC-BY 4.0: "RUOK Apocalyptic Loops/Tracks" (10 loops), "Abandoned Planet" e "Tension" de Tsorthan Grove. **Evitar** "Snow May Never End" (CC-BY-SA) | **Não verificado direto** (o OGA devolve 403 para o fetch); só via busca |
| **Kevin MacLeod / incompetech.com** e **FreePD.com** | CC-BY 4.0 / domínio público (FreePD) | Categoria horror/suspense muito grande | Não verificado nesta sessão (conhecido) |
| **Freesound.org** (filtro "Creative Commons 0") | CC0 ou CC-BY por som | SFX de ambiente: sirene distante (ex.: wertstahl #534672, gravação de 10 min de sirenes ao longe; klankbeeld #787788; #157463), estática de rádio, vento, cachorro latindo longe, alarme de carro | **Licença de cada som não confirmada**; filtrar por CC0 |
| Sonniss GDC Game Audio Bundle | royalty-free, sem atribuição | Pacotes gigantes de SFX profissionais | Licença proíbe redistribuir como biblioteca; num RP aberto os arquivos ficam extraíveis. **Zona cinzenta, evitar** |
| Pixabay Music/SFX | Pixabay Content License (não é CC0) | Muito material | Proíbe redistribuir "standalone"; num RP fica extraível. **Evitar** |

**Evitar**: o RP "Project Zomboid Music" (CF texture-pack 485735) usa a trilha protegida da The Indie Stone. "Zomboid Ambience" (CF 1522055) só existe para 1.21 e tem os mesmos problemas de origem.

---

## 2. Ambiente

### AmbientSounds (já no pack): o engine é personalizável por resource pack (verificado no código)

- O engine é **data-driven**. O mod lê `assets/ambientsounds/<engine>/engine.json`, mais as pastas `dimensions/`, `regions/`, `features/`, `blockgroups/`, `sound_categories/` e `sound_collections/`.
- Usa `ResourceManager.listResourceStacks`, ou seja, **um resource pack pode acrescentar ou sobrescrever** regiões, features e grupos de blocos do engine `basic`. Cada arquivo tem um tipo de empilhamento (`overwrite` ou merge).
- O pack próprio "Apocalypse Survival - Ambiente" pode receber `assets/ambientsounds/basic/regions/cidade_morta.json` etc.
- Os `.ogg` vão num namespace próprio, com `sounds.json`.
- Condições disponíveis em cada região/som (`AmbientCondition`):
  - Tempo e clima: `time`, `night`/`day` (volume), `raining`/`overall-raining`/`snowing`/`storming`.
  - Bioma: `biomes`/`bad-biomes`, `biome-type`, `temperature`.
  - Altura e luz: `relative-height`/`absolute-height`, `light`/`block-light`/`sky-light`, `air`, `sky`.
  - Entorno: `features`/`bad-features` (presença de grupos de blocos escaneados num raio de 40 blocos), `regions`/`bad-regions`, `entity`, `underwater`, `variants`.
- Dimensão: há arquivos `dimensions/` próprios.
- **Com isso dá para fazer:**
  - **Cidade morta**: um feature `cidade` com o blockgroup `concreto` (tags de concreto, vidro, painéis, barras de ferro, tijolos, blocos do Doomsday Decoration e da Lost Cities) com `low-count` alto, mais a região `cidade_morta` com `features:["cidade"]` e `sky` (céu aberto). Sons: vento entre prédios, metal rangendo, vidro, porta batendo, cachorro ao longe, alarme de carro distante.
  - **Vento**: `relative-height` alto, mais vento uivante (já existe `wind.howling-wind` no engine).
  - **Rádio**: um feature com blocos das Radio Towers (`radiotowers:*`, IDs **não verificados**) e som de estática ou chamada de rádio.
  - **Sirenes distantes**: uma região noturna com `time: night`, som raro e de volume baixo. Para tocar sirene **no início da horda**, é melhor usar o KubeJS (ver abaixo).
- Desempenho:
  - O scan roda a cada `environment-tick-time` 40 ticks, com distância de 40 blocos.
  - No cliente do dono, `scanStepAmount=100`. Baixar esse valor reduz o custo por tick (**efeito exato não verificado**).
  - O custo extra de blockgroups novos é pequeno.
- Sons de evento (horda, sirene, rádio):
  - Registrar sound events no KubeJS (`StartupEvents.registry('sound_event', ...)`, arquivos em `kubejs/assets/<ns>/sounds/`) ou só no RP (`/playsound` aceita IDs que existam no RP).
  - Tocar com `server.runCommandSilent('playsound apocalypse:sirene_longe ambient @a ...')` quando a horda começar.
  - Sem mod novo. **Não testado.**

### Outros candidatos de ambiente

| Mod | Slug / CF ID | 1.20.1 Forge (arquivo, fileId, data) | Deps | Lado | Licença | Avaliação |
|---|---|---|---|---|---|---|
| **Sounds** (IMB11/Mineblock11) | Modrinth `sound` | `Sounds-2.2.1+1.20.1+forge.jar` (Modrinth, 2024-11-27) | **YACL + MRU** (os dois novos no pack) | cliente | **ARR** | Existe para Forge 1.20.1 no Modrinth. Mais de 170 SFX (UI, chat, blocos, itens). O autor só dá suporte às versões mais novas, então o build 1.20.1 está congelado. **Arquivo Forge 1.20.1 no CF não verificado** (o cfwidget não achou o slug; a busca só mostrou 0.9.0 Fabric no CF). Se não estiver no CF, é "só Modrinth" e o ARR impede override. Repete o ExtraSounds Next. |
| **ExtraSounds Next** | `extrasounds-forge` / **946784** | `extrasounds-1.5.6+1.20.1-forge.jar`, fileId **8593116**, 2026-08-07 | nenhuma | cliente | MIT | **Recomendado (barato)**: sons de inventário, hotbar, drop, chat, scroll do criativo; compat JEI. É o "inventory sounds" pedido. |
| **Dynamic Surroundings Rebirth** (uawiegrfv) | `dynamic-surroundings-rebirth-by-uawiegrfv` / **1666351** | `dsrebirth-1.20.1-1.4.6.jar`, fileId **10082452**, 2026-12-06 | nenhuma | cliente | MIT | É o "fork 1.20.1" do Dynamic Surroundings. O DS oficial (CF 238891) não tem 1.20.1 Forge, só 1.21.1+. **Não recomendado**: traz clima dinâmico, vento, neblina, pegadas, aurora e ambiente próprios, tudo sobreposto a Weather2, Presence Footsteps, AmbientSounds e Serene Seasons. É novo (~10k downloads). |
| Auditory | CF 636199 "Auditory (Discontinued)" | não existe (só 1.19.x) | n/a | n/a | n/a | Descontinuado; o "Auditory Continued" é só Fabric. |
| Charmonium | CF 378696 | não (só Fabric) | n/a | n/a | MIT | Só Fabric. |
| Euphonium (backport do Charmonium) | CF 1402856 | `euphonium-1.0.3+1.20.jar`, fileId 7323191 | **Sinytra Connector + Forgified Fabric API** no Forge | cliente | LGPL-3 | Não recomendado (Connector num pack de 124 mods é risco alto). |
| Ambient Environment | CF 320163 | `AmbientEnvironment-forge-1.20.1-11.0.0.1.jar`, fileId 4598390, 2023-06 | nenhuma | cliente | MIT | **Não é de som**: aplica ruído de cor a grama, água e folhas. Pode brigar com os colormaps do RP próprio. Ignorar. |
| MAtmos | Modrinth `matmos-ambient-sound` 7.9 (2026-11-25) | só Modrinth para 1.20.1 (o CF só tem 1.12.2) | `tct-core` | **ambos** (declarado) | ARR | Sobreposto ao AmbientSounds; ARR e só Modrinth. Não. |
| **Cool Rain Reforged** | CF **1346978** | `coolrain-1.20.1-Forge-1.0.3.jar`, fileId **7270440**, 2025-11-28 | nenhuma | cliente (desconhecido no Modrinth) | ARR | Chuva soando diferente em vidro, metal, folhas e lã. Barato. **Compatibilidade com a chuva do Weather2 não verificada.** |
| Distant Thunders | CF **1534382** | `distantthunders-mc1.20.1-forge-1.6.5.jar`, fileId 10548160, 2026-12-23 | Architectury + **Architects AkiLib** | cliente | MIT | Atraso do trovão pela distância, eco. **Com raios do Weather2 não verificado.** |
| Delayed Thunder | CF 1070141 | `betterlightning-1.1.0-1.20.1.jar`, fileId 5856085, 2024-10 | nenhuma | ambos | ARR | Alternativa ao anterior; não usar os dois. |
| Audio Improvements | CF **1321370** | `Audio Improvements v2.0.1 (Forge 1.20.1).jar`, fileId 8818368, 2026-09-06 | **YACL** | cliente | LGPL-3 | Sliders logarítmicos, evita repetir música, "velocidade do som" para trovão e explosão, Doppler, mono por categoria. Bom, mas adiciona o YACL. |
| Drip Sounds | `dripsounds` / CF 448311 | `Drip-Sounds-0.6.4-1.20.1-Forge.jar`, fileId 10264144, 2026-12-13 | Cloth Config (já no pack) | cliente | LGPL-3 | Gotas em cavernas e prédios. Barato. |
| Gentler Weather Sounds (RP) | CF texture-pack **1278492** | `Gentler Weather Sounds 2.3.0.zip`, fileId 8881085, 2026-09-14 | n/a | cliente | Apache-2.0 | Troca chuva e trovão vanilla. Barato. |
| Enhanced Audio: Ambience (RP) | CF texture-pack **847801** | `Enhanced Audio Ambience r2.zip`, fileId 7873342, 2026-04-04 | n/a | cliente | ARR (no CF, pode referenciar) | Mais sons ambientes vanilla. **Conteúdo exato não verificado.** |
| More Cave Sounds (RP) | Modrinth `more-cave-sounds` | 1.20.1 só Modrinth | n/a | cliente | ARR | Só Modrinth + ARR, então não. |
| Dynamic Surroundings Sounds Pack (RP) | Modrinth `dynamic-surroundings-sounds-pack` R26 | só Modrinth | n/a | cliente | GPL-3 | Feito para AmbientSounds e Presence Footsteps; só Modrinth (override permitido pela GPL, mas a origem dos áudios não foi verificada). |
| Murmora | CF **1587935** | `murmora-2.3.6.jar`, fileId 8645885, 2026-08-14 | nenhuma | ambos | não informada | Sons de terror aleatórios, controláveis por comando, mais oggs próprios em `config/murmora/custom_sounds`. Pouco usado (~1,5k). Opcional. |
| Someone's There | Modrinth `someones-there` | `phantomsteps-1.1.1-mc1.20.1-forge.jar` (2026-12-09) | nenhuma | ambos | ARR | Passos "fantasmas" perto do jogador. **CF não verificado.** Combina com terror, mas pode confundir com zumbis reais e Mob Senses. |
| Sirencraft | CF 1592567 | `sirencraft-1.5.0-forge-1.20.1.jar`, fileId 10122395 | nenhuma | ambos | ARR | Blocos de sirene. Não precisa: a sirene da horda sai via KubeJS + RP. |

---

## 3. Armas (TaCZ)

- O som das armas vem do **gun pack**: `tacz_default_gun`, Daffa's Arsenal e lrtactical.
- O Sound Physics Remastered já aplica reverb e oclusão a esses sons (são eventos posicionais normais), e o Mob Senses já trata a "audição" dos tiros. **Não há "pack de som de arma" limpo para TaCZ 1.2.0.**

| Item | Slug / CF ID | 1.20.1 Forge | Deps | Lado | Licença | Avaliação |
|---|---|---|---|---|---|---|
| **TaCZ Tweaks** | `tacz-tweaks` / **1193263** | `tacz-tweaks-3.0.0-alpha.12-1.20.1-forge.jar`, fileId **9809819**, 2026-11-25 (**alpha**) | **YACL + Kotlin for Forge + TaCZ** | ambos | GPL-3 | Sons de bala por datapack: zunido (whizz), impacto, perfuração e quebra de bloco, acerto e morte de entidade. Tem compat com Legendary Survival Overhaul (partes do corpo). O "example pack" com whizz e metal **não está no CF** (só Modrinth/GitHub). Ponto de atenção: mexe em colisão e perfuração de bala. **Testar com Apotheosis Modern Ragnarok** (afixos nas balas) antes. |
| TaCZ Extras | `tacz-extras` / **1612593** | `tacz_extras-1.20.1-1.1.2.jar`, fileId **9571518**, 2026-11-12 | TaCZ | ambos | não informada | Sons de impacto variados, faíscas em metal, volume e alcance "mais naturais" para algumas armas. **Testado só com TaCZ 1.1.7/1.1.8; o pack usa 1.2.0-hotfix2.** Também muda a colisão (bala passa por cerca, folhas, placas), o que é risco para o Apotheosis. Não recomendo sem teste. |
| [TaCZ] REAL Weapon Recoil and Sound | CF mc-addons **1479602** | `[TaCZ] REAL Weapon Recoil and Sound V2.zip`, fileId 8404695, 2026-07-10 | n/a | n/a | não informada | **Substitui a pasta `tacz_default_gun` inteira** (som **e recuo**): mexe no balanço dos tiers e é instalada extraindo arquivos. Não recomendado. |
| TaCZ Mechanics | CF 1490290 | **não** (só NeoForge 1.21.1) | n/a | n/a | n/a | Abafamento por distância e whizz; não serve. |
| [TaCZ] Suffuse GunSmoke / Fibers' Guns Pack | CF 1061140 / 1062174 | sim (gun packs) | TaCZ | ambos | CC BY-NC-ND (SGS) | São **armas novas** (fora dos 4 tiers e do loot por classe). Não é só som. Fora do escopo. |

Recomendação para armas:
- Manter os gun packs atuais.
- Ajustar no SPR `sound_rates.properties` para **não limitar** os sons `tacz:*` (deixar `-1`).
- Se quiser zunido de bala, testar o TaCZ Tweaks num mundo de teste com o Apotheosis Modern Ragnarok.

---

## 4. Zumbis e horda

| Item | ID | 1.20.1 | Licença | Avaliação |
|---|---|---|---|---|
| Tissou's Zombie Pack (já no topo) | CF 312822 | sim | n/a | **Já troca os sons** de zumbi, husk, afogado e zumbi aldeão (357 oggs verificados). |
| Zombies Revamped (RP) | CF texture-pack **1349426** | `Zombies Revamped.zip`, fileId 7009352, 2025-09-18 | n/a | Conteúdo (textura ou som) **não verificado**. Se trouxer textura, conflita com o TZP; a ordem importa. |
| The Rage Virus Pack (RP) | CF **1254170** | `The Rage Virus Resource (1.20.1).zip`, fileId 6485625 | n/a | Reskin com sons próprios (estilo "infectados"). Conflita com as texturas do TZP. |
| NMRIH Zombie Sounds (RP) | Modrinth `nmrih-zombie-sounds` 0.1 | só Modrinth | GPL-3 declarado, mas os sons são do jogo No More Room in Hell | **Risco de copyright** e só Modrinth. Não. |
| Zombie Villager Sound Overhaul, Is that KoRn?, MonstersSounds+, EditerPro's | CF | sem 1.20.1, ou cômico, ou só aldeão | n/a | Não servem. |
| Doom Sounds for Zombie Awareness | Modrinth | 1.20.1 | MPL-2.0 | É para o mod Zombie Awareness, que não está no pack. |

- **Sons de horda**: nenhum mod específico. Caminho recomendado: RP/KubeJS com sons próprios CC0 (sirene distante, coro de gemidos ao longe, rádio de emergência) tocados por `playsound` no início e no fim da horda, mais a música "horda" do Ambience Mini/TAM.
- Mutants and Zombies, Rotten Creatures e Mutant Monsters já têm sons próprios.

---

## 5. Imersão leve (custo × benefício)

| Mod | Slug / CF ID | 1.20.1 Forge | Deps | Lado | Licença | Desempenho / conflito | Veredito |
|---|---|---|---|---|---|---|---|
| **Camera Overhaul** (Mirsario, oficial) | `cameraoverhaul` / **423602** | `CameraOverhaul-v2.1.2-forge+mc[1.20-1.20.5].jar`, fileId **8979484**, 2026-09-26 | **Cloth Config** (já no pack) | cliente | GPL-3 | Desprezível. Inclina a câmera ao andar, virar e cair. Pode incomodar mirando com TaCZ, então reduzir a intensidade na config. **Usar este, não o "Camera Overhaul Reforged"** (CF 1011593, fork parado em 2024). | Recomendado (barato) |
| **EnhancedVisuals** | `enhancedvisuals` / **255389** | `EnhancedVisuals_FORGE_v1.8.36_mc1.20.1.jar`, fileId **10405817**, 2026-12-18 | **CreativeCore** (já no pack, vem com o AmbientSounds) | cliente (o CF marca Client+Server; o Modrinth diz servidor "required") | LGPL-2.1 | Sangue e rachaduras na tela, batimento com pouca vida, efeitos de explosão. Usa pós-processamento: o próprio autor alerta para tela preta com OptiFine e Fast Render; **com Oculus + shaderpack não verificado** (os shaders vêm desligados no pack). Mesmo autor do AmbientSounds. | Recomendado (combina muito); instalar nos dois lados por segurança |
| Visuality: Reforged | `visuality-reforged` (CF) / `visuality-forge` (MR) / **704256** | `visuality-forge-2.2.0.jar`, fileId **8558855**, 2026-08-02 | nenhuma | cliente | MIT | Partículas (acerto em mob, brilho, poeira). Barato. Existe o RP "Ashen + Visuality Support" para o Ashen 16x, que o pack usa. | Opcional |
| Falling Leaves (NeoForge/Forge) | **463155** | `fallingleaves-1.20.1-2.1.2.jar`, fileId **6241090**, 2025-02-26 | nenhuma | cliente | LGPL-3 | Barato, mas o mundo é wasteland com poucas árvores. Existe "Ashen + Falling Leaves Support". | Baixo valor |
| First-person Model | `first-person-model` / **333287** | `firstperson-forge-2.8.0-mc1.20.1.jar`, fileId **10220165**, 2026-12-11 | **Not Enough Animations** | cliente | MIT | O TaCZ desenha os próprios braços e arma em 1ª pessoa; o FPM troca o modelo de 1ª pessoa. **Alto risco de bug visual com armas.** Mais dois mods. | Não recomendado |
| Drippy Loading Screen | `drippy-loading-screen` / **511770** | `drippyloadingscreen_forge_3.2.1_MC_1.20.1.jar`, fileId **10238412**, 2026-12-12 | **FancyMenu + Melody + Konkrete** | cliente | DSMSLv3 (licença própria do Keksuccino) | Tela de loading personalizada. Três dependências novas; o FancyMenu também daria menu personalizado e música no menu ("Audio Extension for FancyMenu"). | Só se quiser identidade visual no menu |
| Better Respawn | `better-respawn` / **340907** | `better-respawn-forge-1.20.1-2.0.4.jar`, fileId 4974054, 2023-12 (alpha) | nenhuma | **servidor** | ARR | Não é imersão sonora; renasce perto da morte. Mexe na dificuldade e se sobrepõe ao Corpse. | Fora do escopo |
| Sound Controller | CF 888709 / Modrinth `sound-controller` | **não** (Fabric e NeoForge apenas) | n/a | n/a | LGPL-3 | n/a | Indisponível |
| "Sound Device Options" | n/a | **não encontrado** para Forge 1.20.1 (busca no Modrinth vazia) | n/a | n/a | n/a | n/a | Indisponível |
| Tactical Footsteps Lite | Modrinth `tactical-footsteps-lite` 0.2.0 | só Modrinth | Cloth Config | cliente | ARR | Mixa os passos por aliado e inimigo; força o "Directional Audio". | Não |

Conflito com Embeddium, Oculus e ETF:
- Camera Overhaul, Visuality, Falling Leaves e ExtraSounds não tocam no pipeline de render de chunks. O Sound Culling declara compatibilidade com Embeddium e Oculus.
- O EnhancedVisuals usa post-shaders próprios: testar com um shaderpack do Oculus ligado.

---

## 6. Configs recomendadas e limite de canais

### Limite de canais

- O vanilla 1.20.1 tem **247 canais estáticos + 8 de streaming** (o F3 mostra "Sounds: a/247 + b/8"). Quando lota, os sons novos são **descartados** (aviso "Maximum sound pool size 247 reached" no log).
- Com a horda do pack (`hordeSpawnMax = 250` em `hordes-common.toml`), cada zumbi toca ambient, passo, dor e quebra de porta. Somando Presence Footsteps (até 50 entidades com passos), AmbientSounds (4 a 10 loops), tiros do TaCZ e o Weather2, o limite de 247 **pode ser atingido** em combate pesado.
- O servidor só manda ao cliente sons dentro de ~16 blocos × volume. **O SPR multiplica isso por `sound_distance_allowance` (4.0)** no single-player, o que aumenta muito quantos sons chegam.
- Não houve estouro registrado na última sessão do dono (a horda não estava ativa).

| Mod | ID | 1.20.1 Forge | Lado | Licença | Avaliação |
|---|---|---|---|---|---|
| **Raise Sound Limit Simplified (oficial, ishland)** | `rsls` / CF **646146** | `rsls-forge-mc1.20.1-1.2.3.jar`, fileId **9696113**, 2026-11-19 | cliente | MIT | Sobe o limite para 4095 (divisão estático/streaming configurável em `config/rsls.properties`) e **tira o processamento de som da thread de render**. Riscos: a issue #18 (Fabric 1.21.8, crash com AmbientSounds, fechada) e a interação com o SPR não estão documentadas. **Testar com AmbientSounds + SPR.** Preferir este ao "Unofficial Forge Port" (CF 1559322, 1.1.16). |
| **Sound Culling** | `sound-culling` / CF **1548142** | `soundculling-2.1.0.jar`, fileId **9240903**, 2026-10-18 | cliente | MIT | Abafa ou descarta sons repetidos sobrepostos (ideal para coro de 100 zumbis), protege sons de combate e dano, regras por ID ou namespace. Declara compatibilidade com SPR, Presence Footsteps, Embeddium e Oculus. **Combina bem com hordas.** |
| Adjustable Sound Limit | Modrinth `adjustable-sound-limit` 1.0.2 | só Modrinth | cliente | ARR, mas permite modpack | Padrão 1024. Não está no CF, então iria nos overrides. Prefira o RSLS. |

Recomendação: **Sound Culling** primeiro (reduz a bagunça e o custo do SPR). Se ainda faltar canal (conferir no F3 durante a horda), somar o **RSLS** após teste.

### Sound Physics Remastered: `config/sound_physics_remastered/soundphysics.properties`

Os valores padrão do pack conferem com o código (branch `outdated/1.20.1`). Sugestão para não pesar em horda:

| Chave | Padrão | Sugerido | Motivo |
|---|---|---|---|
| `environment_evaluation_ray_count` | 32 | **16–24** | O custo por som é proporcional ao número de raios |
| `environment_evaluation_ray_bounces` | 4 | **3** | Menos eco, menos CPU |
| `max_occlusion_rays` | 16 | **8–12** | Limita a oclusão através de paredes grossas |
| `sound_distance_allowance` | 4.0 | **2.0** | No single-player o servidor deixa de mandar sons de até 64 blocos e passa a ~32: menos canais e menos raycasts |
| `evaluate_ambient_sounds` | false | false | Manter (não processa ambiente de caverna nem do AmbientSounds) |
| `update_moving_sounds` | false | false | Manter |
| `sound_update_interval` | 5 | 5 | Manter |
| `max_sound_processing_distance` | 512 | **128** | Sons além disso não são processados |
| `simple_voice_chat_integration` | true | true | Indiferente |

`sound_rates.properties` (máximo de sons de um ID processados **por tick**: `-1` ilimitado, `0` desliga o SPR para o som, `N` limite). O próprio autor recomenda isso para lag com muitas entidades (issues #345 e #328):

```
minecraft:entity.zombie.ambient=3
minecraft:entity.zombie.step=4
minecraft:entity.husk.ambient=3
minecraft:entity.husk.step=4
minecraft:entity.drowned.ambient=2
minecraft:entity.zombie.attack_wooden_door=2
minecraft:entity.zombie.attack_iron_door=2
# rotten creatures / mutants and zombies / mutant monsters: confirmar IDs no próprio arquivo gerado
# tacz:* -> manter -1
```

Os IDs dos mods de zumbi **não foram verificados**. O arquivo é gerado com todos os sound events registrados, então dá para pegar dali.

### Presence Footsteps: `config/presencefootsteps/userconfig.json`

| Chave | Atual | Sugerido |
|---|---|---|
| `volume` | 70 | 60–70 |
| `maxSteppingEntities` | 50 | **16–24** (limita quantas entidades geram passos) |
| `targetEntities` | ALL | **PLAYERS_AND_HOSTILES** (enum verificado no código: `ALL`, `PLAYERS_AND_HOSTILES`, `PLAYERS_ONLY`) |
| `wetSoundsVolume` | 50 | 50 |

### AmbientSounds: `config/ambientsounds-client.json`

- Manter `volume` 1.
- Opcional, para o clima pós-apocalíptico: reduzir as categorias de pássaros diurnos e gaivotas e aumentar as de vento (as chaves por região e som ficam no próprio json).
- `scanStepAmount` 100: abaixar se aparecer custo no spark (**efeito não medido**).
- Os sons novos de cidade, rádio e sirene saem via RP (seção 2).

---

## Pacote mínimo sugerido (ordem de custo × impacto)

1. **Configs** (zero mod novo): SPR (valores e `sound_rates`), Presence Footsteps, AmbientSounds.
2. **Sound Culling** (CF 1548142), contra o coro de horda.
3. **Ambience Mini** (CF 1311926) com pasta `ambience_music/` nos overrides: música CC0/CC-BY (HoliznaCC0, Scott Buckley, OGA) e flag "horda" via KubeJS. Alternativa: **True Adaptive Music** (CF 1208639) com scoreboard e block_nearby.
4. **RP próprio**: regiões e features do AmbientSounds (cidade morta, vento, rádio) e sons de evento (sirene e gemidos na horda) tocados pelo KubeJS.
5. **ExtraSounds Next** (CF 946784), **Camera Overhaul** (CF 423602) e **EnhancedVisuals** (CF 255389). As dependências já estão no pack.
6. Testar antes de decidir: RSLS (CF 646146), TaCZ Tweaks (CF 1193263, alpha, verificar Apotheosis), Cool Rain Reforged e Distant Thunders (com Weather2).

## Não verificado / pendências

- `allowModDistribution` de todos os itens (a API do CF exige chave).
- Arquivo Forge 1.20.1 do **Sounds** (IMB11) no CurseForge e o ID do projeto.
- Licença de cada faixa e som citado no OpenGameArt e no Freesound (o OGA bloqueou o fetch; os dados vêm da busca).
- Pasta do pack de música do TAM no disco; se o Ambience Mini aceita `.ogg`.
- A sincronia de scoreboard do TAM e a sintaxe exata de prioridade do Ambience Mini, lidas no código e na wiki mas não testadas em jogo.
- Compatibilidade de RSLS com SPR e AmbientSounds no Forge 1.20.1; de TaCZ Extras e TaCZ Tweaks com TaCZ 1.2.0 e Apotheosis Modern Ragnarok; de Cool Rain e Distant Thunders com o Weather2; do EnhancedVisuals com Oculus e shaderpack.
- API da Lost Cities para marcar "dentro de cidade" pelo KubeJS (provável `ILostCities` → `getLostInfo(level).getChunkInfo(cx, cz).isCity()`, **não conferido**).
- IDs de bloco das Radio Towers e IDs de som de Rotten Creatures, Mutants and Zombies e Mutant Monsters.
- Conteúdo dos RPs Zombies Revamped e Enhanced Audio: Ambience.
