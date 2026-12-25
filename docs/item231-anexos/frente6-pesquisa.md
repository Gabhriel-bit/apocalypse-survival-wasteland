# Frente 6: auditoria de propósito dos mods atuais

Pack: Apocalypse Survival - Wasteland, MC 1.20.1, Forge 47.4.32. Base: 124 mods (os 128 de `pack/mods` da branch
`modpack-task-update-3` menos os 4 do MTS removidos no commit `70556bd`). Pesquisa feita em 24/12/2026. Só leitura: nada
foi alterado no repo.

## 1. Resumo

| Veredito | Qtde | Mods |
|---|---|---|
| **REMOVER** | 3 | Day Count, TxniLib, Doomsday Decoration (este só se não for integrado; ver 4.6) |
| **AVALIAR** | 12 | Create Enchantment Industry + Create: Dragons Plus, Create Slice & Dice + Kotlin for Forge, SecurityCraft (balanço), Simple Hearts (balanço do loot), TaCZ JS (sem uso), Presence Footsteps (beta de 2024), Sound Physics Remastered (custo em horda), Weather2 (1.20.1 parado desde 2024), Mekanism Tools (fora das quests), Apotheosis Modern Ragnarok (há update 8.1.1) |
| **MANTER** | 109 | todo o resto (com observações pontuais na tabela) |
| **SUBSTITUIR** | 0 | nenhum mod atual tem substituto claramente melhor em 1.20.1 Forge |

Principais achados:
1. **Day Count não faz nada**: o overlay está desligado (`config/daycount-client.toml`, `dayCountEnabled = false`) e o "Dia N"
   é desenhado pelo KubeJS (`hud_dias.js`). Nenhum script usa classes dele.
2. **TxniLib está órfã**: nenhum `mods.toml` do pack a declara e nenhum jar do cache referencia `txnilib`. A
   proposta de texturas a trouxe junto com o Dynamic Lights, mas o Sodium Dynamic Lights 2.0.2 não a exige.
   Conferir num cliente antes de tirar.
3. **Doomsday Decoration não aparece em lugar nenhum**: o jar tem 1.144 blocos, **0 receitas** e nenhuma estrutura do
   pack usa os blocos. Conferi os NBT de Radio Towers, Big Lost City, Cinch, LCMT, Lost Souls, Structory e do Laboratório Zero.
   Em sobrevivência o jogador nunca vê esses blocos. O único trabalho do pack sobre ele é um `pt_br.json` de 1.154 linhas.
4. **Simple Hearts troca a loot table inteira do zumbi vanilla** (`data/minecraft/loot_tables/entities/zombie.json`).
   A tabela nova não tem condição `killed_by_player`. Por zumbi morto saem rotten heart (~1,8%), rotten heart piece (~3,6%) e
   lingote de ferro (~0,9%), também em mortes por sentinela, canhão ou fogo. Com hordas de 160 a 300 zumbis por onda, isso dá
   dezenas de corações por noite de horda. O mod não está em nenhuma quest.
5. **SecurityCraft deixa a base indestrutível**: o reforçador universal (receita original, sem gate) torna blocos
   inquebráveis, inclusive para o Improved Mobs e para as hordas. O capítulo 6 (Fortaleza) ensina isso logo de cara.
6. **Create Enchantment Industry e Create: Dragons Plus** não aparecem em quests nem no KubeJS. O Dragons Plus só existe
   porque o CEI o exige. O CEI soma enchanting automático e cópia de livros (Printer) por cima do Apotheosis, que já
   encanta as armas TaCZ, e isso pode furar o balanço (não testado).
7. **Slice & Dice serve para automatizar o Farmer's Delight**, que não está no pack. Ele é o único dependente do Kotlin
   for Forge. Só uma quest o usa ("o fatiador usa facas e ferramentas").
8. **TaCZ JS não é usado**: os eventos das armas usam `ForgeEvents.onEvent('com.tacz...')` direto.
9. **Doc desatualizada**: o README pós-MTS (`git show 70556bd:README.md`, linha 80) ainda diz "Veículos rodam com gasolina,
   diesel e querosene do TFMG", e quem tinha isso era o `mtsconfig.json` do MTS. O motor do Immersive Aircraft gasta combustível
   de fornalha (não verificado na config do IA).
10. **Ferro fundido duplicado (a verificar)**: TFMG e Create Big Cannons têm cada um um `cast_iron_ingot`, e `cast_iron`
    não está nos materiais do Almost Unified (`config/almostunified/unify.json`).

## 2. Método e fontes

- Lista e lados: `pack/mods/*.pw.toml`. Uso: grep por namespace e por classe Java em `pack/kubejs` (server, startup,
  client, data e assets) e em `pack/config/ftbquests` (capítulos e reward tables), mais `pack/config` e `pack/defaultconfigs`.
- Dependências: os `META-INF/mods.toml` dos jars nos caches `tools/jarcache` das worktrees irmãs (somente leitura), com a
  lista de quem exige cada biblioteca e o jar-in-jar.
- Versões: API pública `api.cfwidget.com/<projectID>`, com todos os arquivos do CurseForge de cada projeto e o filtro
  1.20.1 + Forge. Para os casos duvidosos, a API do Modrinth (`/v2/project/<slug>/version?game_versions=["1.20.1"]&loaders=["forge"]`).
- Docs lidas: README, CHANGELOG (26.12.0 a 26.12.5.1), PROGRESSAO, TIERS, RELATORIO-26.12.0.0, proposta de
  texturas, changelog CurseForge 26.12.5.0 e o commit 70556bd.

**Não verificado** (sem cliente nem servidor nesta fase):
- comportamento em jogo de qualquer mod;
- custo real de FPS do Presence Footsteps, do Sound Physics e do Weather2 em horda;
- se o Immersive Aircraft aceita os fluidos do TFMG;
- se as receitas de ferro fundido do CBC e do TFMG colidem no JEI;
- se a Printer do CEI copia livros do Apotheosis acima do nível máximo vanilla;
- o changelog do AMR 8.1.1;
- a opção de radar de entidades do Xaero na instância;
- as licenças dos candidatos nos campos `allowModDistribution` do CurseForge. A API oficial exige chave, e o cfwidget não traz esse campo.

## 3. Tabela de todos os mods (124)

Legenda de uso: **Q** = item, estrutura ou stat em quest; **K** = KubeJS (receita, evento, classe Java ou data);
**C** = config própria do pack; **—** = nada. "Update" = há arquivo 1.20.1 Forge mais novo no CurseForge do que o do
pack (dados do cfwidget, 24/12/2026).

### 3.1 Mundo e estruturas

| Mod (versão) | Lado | Categoria | O que o jogador ganha neste pack | Uso | Exige / é exigido por | Update | Veredito e motivo |
|---|---|---|---|---|---|---|---|
| The Lost Cities 7.5.13 | ambos | mundo | O mundo em si: cidades em ruína, ferrovias e highways. O perfil `apocalipse` vem por padrão. | C, K (API de cidade em `progressao.js`), stage `cidade` | exigido por LCMT e Lost Souls | não | **MANTER**: é a base do tema. |
| Lost Cities Modern Tweaks 1.1.2 | ambos | mundo | Prédios, paletas e interiores modernos. Sobrescreve o worldstyle `standard`, que é o do perfil `apocalipse`, então está ativo. | implícito (datapack em jar `lowcodefml`) | exige Lost Cities ≥ 7.5.0 | não (1.1.2 é a última para 1.20.1; a v7.0.0 é só para 26.4) | **MANTER**: atualizado em 09/2026. Tem loot tables próprias (13), que o Lootr converte. |
| Big Lost City 1.0.1 | ambos | mundo | Arranha-céus, usina, armazém, contêineres, carros e roda-gigante como estruturas vanilla entre as cidades. | Q (4 quests de estrutura em Catadores) | — | não (é o único arquivo 1.20.1; o projeto tem 11 arquivos) | **MANTER**, com teste: projeto de 02/2026 com uma só versão 1.20.1. Conferir se as estruturas grandes não nascem dentro da grade do Lost Cities (não verificado). |
| Lost Souls 4.1.8 | ambos | mundo e dificuldade | Prédios infestados que o jogador limpa. O placar `apoc_predios` vira stages e dá 30% de chance de Projeto. | C (`defaultconfigs/lostsouls-server.toml`), K (`ambientacao.js`, `progressao.js`) | exige Lost Cities | não | **MANTER**: é o motor de exploração urbana da campanha. |
| Cinch's Abandoned Houses 2.1.0 | ambos | mundo | Casas abandonadas com loot inicial fora das cidades. | — | — | não | **MANTER**: leve e no tema. Poderia ganhar uma quest. |
| Structory 1.3.5 | ambos | mundo | Ruínas e estruturas pequenas no estilo vanilla no ermo. | — | — | não (1.20.1 parado desde 05/2024, estável) | **MANTER**: leve. Os spawners de outros hostis ficam inertes pelo In Control. |
| Apocalypse Structures: Radio Towers and Airdrops 1.3.5 | ambos | mundo e progressão | Torres de rádio (painéis dão stage e servem à triangulação do Lázaro) e airdrops com loot próprio. | K (`kubejs/data/radiotowers`: structure_set e loot; `progressao.js`, `lazaro.js`), Q | exige ESC, ESL e ESN | não | **MANTER**: está no centro do capítulo 9. |
| Lootr 0.7.36.95 | ambos | mundo e QoL | Baú com loot por jogador; em cooperativo ninguém "rouba" o loot. | Q (stat `lootr:looted_stat`, 10 e 50 baús), referenciado em `loot_armas.js` | — | não | **MANTER**: não briga com os baús do Lost Cities, só os converte. Em grupo cada um ganha o próprio loot, então o `chestWithoutLootChance 0.4` vale por jogador. |
| Doomsday Decoration 1.2.3 | ambos | decoração | Na prática, nada: 1.144 blocos (carros destruídos, sacos de corpo, sangue, portas quebradas, móveis), **0 receitas**, e nenhuma estrutura do pack os coloca. | só a tradução `kubejs/assets/doomsday_decoration/lang/pt_br.json` | — | não | **REMOVER**, ou integrar: (a) usar os blocos no Laboratório Zero e em estruturas próprias, ou (b) dar receitas de cortador de pedra no KubeJS. Do jeito que está, só pesa no carregamento. |

### 3.2 Mobs e dificuldade

| Mod (versão) | Lado | Categoria | O que o jogador ganha | Uso | Exige / é exigido por | Update | Veredito e motivo |
|---|---|---|---|---|---|---|---|
| The Hordes 1.6.3j | ambos | núcleo | Horda a cada 7 dias, infecção de jogadores (ligada em `hordes-common.toml`), zombie players. O Último Amanhecer usa as hordas. | C (tabelas e script de tamanho), K (`hordas_guarda.js`, `lazaro.js`, `drops.js`) | exige Atlas Lib | não | **MANTER**: é o núcleo do pack. A infecção já cobre a mecânica de "contágio" (não adicionar Contagion). |
| In Control 9.7.0 | ambos | núcleo | Só zumbis no Overworld, fases noturnas e spawner extra por dia. | C (`spawn.json`, `spawner.json`, `phases.json`), K (`dificuldade.js` acerta o contador de dias) | — | não | **MANTER**: é ele que garante a regra "só zumbis". |
| Improved Mobs 1.13.7 | ambos | dificuldade | Zumbis quebram blocos, roubam itens, usam e encantam equipamento, sobem e resistem a knockback. Vida e dano do IM estão zerados; a escala vem do KubeJS. | C, K (`hud_dias.js` lê `DifficultyData`) | exige TenshiLib | não | **MANTER**: não é um sistema de elite. É a IA (ver 4.1). |
| Champions Unofficial 20.1.1.6 | ambos | dificuldade | Elites T1 a T5 com afixos. A chance e o tier vêm de `dificuldade.js` (spawn do mod em 0). | K (`dificuldade.js`, `loot_armas.js`, `progressao.js`), Q (stages `elite_t*`) | Architectury (opcional no toml) | não | **MANTER**: o bug do `isChampion()` já está contornado. |
| Mutant Monsters 8.0.8 | ambos | mobs | Só o Mutant Zombie (os outros mutantes com peso 0), que é a base do Paciente Zero. | C, K (`lazaro.js`, `drops.js`, `loot_armas.js`), Q | exige Puzzles Lib | não | **MANTER**: o chefe final depende dele. |
| Mutants and Zombies 2.1.0 | ambos | mobs | 8 zumbis e mutantes (crawler, spitter, brute, rotten mutant, mutant brute…). Dão as amostras do Lázaro. | C, K (5 scripts), Q | exige Advanced Wall Climber API | não | **MANTER**: não se sobrepõe ao Mutant Monsters, que só contribui com um mob. |
| Rotten Creatures 1.1.0 | ambos | mobs | Variantes de zumbi por bioma (burned, frostbitten, swampy, mummy, undead miner, immortal, dead beard). Os lacaios não-zumbis são negados. | C, K, Q | exige Platform | não (1.20.1 parado desde 03/2025) | **MANTER**. O Dead Beard e o Immortal perdem os lacaios esqueleto e lobo pelo In Control (é intencional). |
| Mob Senses 1.9.2 | ambos | dificuldade e imersão | Zumbis ouvem passos, tiros (64 blocos; 16 com supressor), portas e baús, e enxergam luz. HUD Caution/Noise/Light. | C (`mobsenses-server.properties`), K (`mob_senses_hud.js` reescala o HUD) | — | não (o build "mc1.16.5-26.x" é um jar multi-versão com 1.20.1 e Forge nas tags, não está desatualizado) | **MANTER**: é o sistema de barulho que o pack queria. Risco: o projeto foi criado em 06/11/2026 e já tem 34 arquivos, ritmo alto de mudanças. Fixar a versão e testar a cada update. |
| Let Me Despawn 1.26.11.1 | ambos | desempenho e dificuldade | Mob que pegou item volta a poder sumir (essencial com o Improved Mobs roubando itens). | — | exige Almanac Lib | não | **MANTER**. |

### 3.3 Armas e combate

| Mod (versão) | Lado | Categoria | O que o jogador ganha | Uso | Exige / é exigido por | Update | Veredito e motivo |
|---|---|---|---|---|---|---|---|
| TaCZ 1.2.0-hotfix2 | ambos | armas (núcleo) | Armas de fogo, Gun Smith Table, Ammo Box. | K (8 scripts), Q | exigido por Daffa, LRT, gundb, TaCZ JS, AMR | não | **MANTER**. |
| [TACZ Addons] Daffa's Arsenal 4.0.0 | ambos | armas | 58 armas e 7 munições, distribuídas nos tiers T1 a T4. | K (`tiers_armas.js`, Ammo Matrix) | exige TaCZ | não | **MANTER**. |
| [TACZ] LesRaisins Tactical Equipements 0.4.4 | ambos | armas e sobrevivência | Corpo a corpo, granadas (frag, flash, fumaça, molotov), escudo e consumíveis médicos. | — (receitas originais na Gun Smith Table, fora dos tiers) | exige TaCZ | não | **MANTER**. Sugestão: pôr granadas e itens médicos nas quests e conferir se as receitas furam os tiers (não verificado). |
| TACZ: Durability 2.2.3-hotfix | ambos | armas e sobrevivência | Desgaste e reparo das armas: manutenção, no espírito do apocalipse. | — (config padrão) | exige TaCZ | não | **MANTER**. |
| TaCZ JS 1.5.0 | ambos | armas (lib) | Bindings do TaCZ no KubeJS. Nenhum script usa: os eventos são `ForgeEvents.onEvent('com.tacz…')`. | — | exige KubeJS e TaCZ | não | **AVALIAR**: veio a pedido do dono (relatório 26.12.0.0). Sem uso, mas custo baixo. Tirar se ninguém planeja usar. |
| Create: TaCZ Automation 1.5.1 | ambos | armas e indústria | Munição e estojos pelo Create (Large Gunpowder Pile, casings). | K (3 scripts), Q | — | não | **MANTER**: liga munição à indústria. O erro de JSON `large_gunpowder_recipe_2` é do próprio mod e já é conhecido. |
| Apotheosis Modern Ragnarok: Zero (tacz1.2.0-8.0.1) | ambos | armas e RPG | Afixos, gemas e sockets nas armas TaCZ e nas balas (regra intocável). | C (`apotheosis_modern_ragnarok-common.toml`), K (dano de projétil em `armas_eventos.js`) | exige Apotheosis e TaCZ; jar-in-jar gunsmithlib | **sim: 8.1.1** (`…tacz1.2.0_hotfix-8.1.1.jar`, 23/12/2026) | **AVALIAR o update**: pode corrigir os afixos `clip_expansion` e `magnum`, que falham no 8.0.1 (changelog não verificado). Testar afixos e gemas nas balas antes de subir. |
| Create Big Cannons 5.11.4 | ambos | defesa de base | Canhões, autocanhões e flak de Create contra hordas: defesa estática, outra escala que a arma pessoal. | Q (9 itens no capítulo 6, Fortaleza) | exige Create e Ritchie's Projectile Lib | não | **MANTER**: não concorre com o TaCZ (o TaCZ é a arma de mão, o CBC é a defesa fixa). Ressalvas: (1) não há inimigo aéreo, então a quest "Antiaérea" não tem propósito; (2) o ferro fundido do CBC e o do TFMG podem ficar duplicados, porque `cast_iron` não está no Almost Unified; (3) o CBC não está ligado aos tiers. Pensar num gate de aço do TFMG/IE para o autocanhão. |

### 3.4 RPG e loot

| Mod (versão) | Lado | Categoria | O que o jogador ganha | Uso | Exige / é exigido por | Update | Veredito e motivo |
|---|---|---|---|---|---|---|---|
| Apotheosis 7.4.8 | ambos | RPG e loot | Afixos, gemas, reforja, bosses e minibosses (só zumbis; Carniceiro e Alfa Mutante). A sorte vem do tier do mundo. | K (6 scripts + `kubejs/data/apotheosis`), Q | exige Apothic Attributes e Placebo | não (7.4.8 é a última para 1.20.1) | **MANTER**: núcleo do loot. |
| Apothic Attributes 1.3.7 | ambos | RPG (lib) | Crítico, roubo de vida, dano de projétil (este multiplica o tiro). | K (`attributeslib` em 4 scripts) | exigido por Apotheosis; exige Placebo | não | **MANTER**. |

### 3.5 Indústria e progressão

| Mod (versão) | Lado | Categoria | O que o jogador ganha | Uso | Exige / é exigido por | Update | Veredito e motivo |
|---|---|---|---|---|---|---|---|
| Create 6.0.8 | ambos | indústria (T1) | Capítulo 2, armas T1 e cadeia do CobbleGen. | K (11), Q (34) | jar-in-jar Flywheel e Ponder | não | **MANTER**: eixo da progressão. |
| Create: The Factory Must Grow 1.0.2f | ambos | indústria (T2) | Aço, petróleo e combustíveis; capítulo 3, armas T2. | K, Q (33) | exige Create | não (a 1.2.x é só para 1.21.1) | **MANTER**. |
| Immersive Engineering 10.2.0-183 | ambos | indústria (T3) | Componentes, cano de arma e Escavadeira; capítulo 5, armas T3. | K, Q (39) | — | não | **MANTER**. |
| Mekanism 10.4.16 | ambos | indústria (T4) | Ligas, circuitos, upgrades da Ammo Matrix e cadeia do Lázaro; capítulo 7. | K (10), Q (45) | exigido por Generators, Tools, AppMek e compat | não | **MANTER**. |
| Mekanism Generators 10.4.16 | ambos | indústria e energia | Energia do capítulo 7 (fissão, turbina, solar e vento). | Q (12 itens) | exige Mekanism | não | **MANTER**. |
| Mekanism Tools 10.4.16 | ambos | equipamento | Ferramentas e armaduras de ósmio, bronze, aço, obsidiana refinada e lápis. | — | exige Mekanism | não | **AVALIAR**: fora das quests. A armadura de obsidiana refinada pode encurtar a curva de dano dos zumbis. Ou ganha quest e lugar no balanço, ou sai. |
| Mekanism The Factory Must Grow Compatibility 1.2 | ambos | indústria (compat) | Receitas cruzadas entre Mekanism e TFMG (datapack em jar). | implícito | exige Mekanism e TFMG | não | **MANTER**. |
| Applied Energistics 2 15.4.12 | ambos | indústria e logística | Capítulo 8: autocraft de munição e Ammo Refill Card. | K (7), Q (39) | exige GuideME | não | **MANTER**. |
| AE2WTLib 15.3.3 | ambos | logística | Terminal universal e o slot Curio do Ammo Refill. | K (2), Q | exige AE2, Architectury, Cloth Config e Curios | não | **MANTER**. |
| Applied Mekanistics 1.4.3 | ambos | logística | Químicos do Mekanism no AE2. | Q (1) | exige Mekanism (e AE2) | não | **MANTER**. |
| ExtendedAE 1.4.22 | ambos | logística | Pattern provider e interface estendidos, Circuit Slicer. | Q (5) | exige AE2, Glodium e GuideME | não | **MANTER**. |
| AE Infinity Booster 2.1.2 | ambos | logística | Alcance infinito e entre dimensões (o Ammo Refill usa). | K (receitas), Q (2) | exige AE2 | não | **MANTER**. |
| Create Crafts & Additions 1.3.3 | ambos | indústria e energia | Converte rotação do Create em FE e vice-versa (alternador, motor, acumulador). | Q (3) | exige Create | não | **MANTER**: faz a ponte de energia antes do IE e do Mekanism. Há sobreposição com os geradores do IE, mas é pequena. |
| Create: Enchantment Industry 2.5.4b (beta) | ambos | indústria e encantamento | Enchanting automático (Blaze Enchanter), XP líquido, Disenchanter e Printer (copia livros). | — | exige Create e **Create: Dragons Plus** | não | **AVALIAR, tendendo a REMOVER**: fora das quests e do KubeJS. Sobrepõe o encantamento do Apotheosis, que já vale nas armas TaCZ, e a Printer pode duplicar livros do Apotheosis em massa (não verificado). Se sair, o Dragons Plus sai junto. |
| Create: Dragons Plus 1.11.9 (beta) | ambos | biblioteca e utilidades de Create | Utilitários de Create (o jogador quase não percebe). | — | exigido **só** pelo CEI | não | **AVALIAR junto com o CEI.** |
| Create Slice & Dice 3.6.0 | ambos | indústria e comida | O Slicer serve para automatizar o **Farmer's Delight**, que não está no pack. Sem ele, sobram o Sprinkler e alguns fluidos. | Q (1, "Slicer") | exige Create e **Kotlin for Forge** | não | **AVALIAR**: ou entra o Farmer's Delight (ver lacunas) e o S&D passa a ter função, ou sai junto com o Kotlin for Forge e a quest "Slicer". |
| Multiblocked2 1.0.40 | ambos | indústria (máquina própria) | Ammo Matrix (munição por FE, automação pelo AE2). | K (3 scripts), `pack/ldlib` | exige LDLib | não | **MANTER**: hoje é só a Ammo Matrix, mas não há alternativa em 1.20.1 (o Custom Machinery não tem versão). Pode servir também para as máquinas do Lázaro. |
| CobbleGen 5.4.12 (beta) | ambos | indústria e recursos | Mineração infinita em tiers, cadeia do Create. | C (`cobblegen.json5`), K (3), Q (capítulo opcional) | — | não | **MANTER**. |
| Almost Unified 0.11.0 (beta) | ambos | indústria (unificação) | Um item por material (aço do TFMG como canônico). | C | — | não (0.11.0 é a última para 1.20.1) | **MANTER**. Conferir se vale pôr `cast_iron` nos materiais (TFMG × CBC). |

### 3.6 Sobrevivência, veículo e defesa

| Mod (versão) | Lado | Categoria | O que o jogador ganha | Uso | Exige / é exigido por | Update | Veredito e motivo |
|---|---|---|---|---|---|---|---|
| Legendary Survival Overhaul 2.4.7 | ambos | sobrevivência (núcleo) | Temperatura, sede, cantil e purificador. **Dano por parte do corpo** com bandagem, gesso, kit médico, morfina, ervas e tônico. Health Overhaul desligado. | C, K (4), Q (15 itens) | integra Serene Seasons e Curios (opcionais) | não | **MANTER**: já é o sistema de ferimentos e medicina (ver lacunas). |
| Serene Seasons 9.1.0.3 (beta) | ambos | sobrevivência | Estações: plantio por estação e temperatura do LSO (integração ligada). | só no texto da quest de referência | exige GlitchCore | não | **MANTER**: não briga com o Weather2 nem com o LSO. Cada um cuida de uma camada (estação, tempestade, corpo). |
| Weather, Storms & Tornadoes (Weather2) 2.8.3 | ambos | ambiente | Tempestades, tornados raros que não arrancam blocos, tempestades de areia e de neve. | C (`config/Weather2`), K (lang pt_br), texto de quest | exige CoroUtil | não. **O 1.20.1 está parado desde 04/2024**; o autor só atualiza para 1.21.x. | **AVALIAR**: é só atmosfera (sem dano a blocos) e custa FPS com partículas. Testar em horda. Se pesar, tirar ou deixar só tempestades. A interação com a "umidade" do LSO não foi verificada. |
| Corpse 1.0.23 | ambos | sobrevivência e QoL | Ao morrer, o inventário fica num corpo; histórico de mortes em Alt+U. | C (tecla) | — | não | **MANTER**: com hordas de 300, perder tudo frustraria. Ponto a testar (não verificado): interação com o `zombie_player` do The Hordes, que nasce de jogador morto. |
| Simple Hearts 2.2 | ambos | sobrevivência e progressão | Corações extras: rotten heart (drop de zumbi) → heart piece (4 glowstone) → heart container (3 pieces + 2 netherite + 4 ouro). Eternal Heart em barracos subterrâneos. | — (só o comentário em `receitas.js`, que removeu o container do LSO "porque o pack usa Simple Hearts") | — | não (projeto parado desde 12/2024) | **AVALIAR o balanço**: troca **toda** a loot table do zumbi vanilla, sem `killed_by_player`, com ~1,8% de rotten heart e ~3,6% de piece por zumbi (também na morte por sentinela, canhão ou fogo). Em hordas grandes vira muita vida máxima. Sugestão: refazer a tabela no KubeJS (só morte por jogador, chance menor) e criar quests de coração. |
| Sophisticated Backpacks 3.26.27 | ambos | QoL e sobrevivência | Mochilas com upgrades. | Q (1) | exige Sophisticated Core | não | **MANTER**. |
| Sophisticated Storage 1.5.32 | ambos | QoL | Baús, barris e gavetas com upgrades. | — | exige Sophisticated Core | não | **MANTER**: leve e casa com as mochilas. |
| Immersive Aircraft 1.5.0 | ambos | veículo | **Único veículo depois da saída do MTS**: biplano, girocóptero etc., para expedições e para chegar ao Laboratório Zero. | K (motor em `projetos.js`, stage `aviao`), Q (6) | — | não | **MANTER**. O README ainda fala de combustível do TFMG nos veículos; corrigir ou ligar o IA aos fluidos do TFMG (não verificado se a config aceita fluido). |
| SecurityCraft 1.10.2.1 | ambos | defesa de base | Reforçador universal (blocos inquebráveis), sentinela, minas, claymore, IMS, câmeras, porta com senha e laser. | Q (14 itens no capítulo 6, Fortaleza) | — | não | **AVALIAR o balanço**: hoje é a defesa de base do pack, o que faz sentido. Mas o bloco reforçado é **inquebrável para zumbis**, e isso anula a quebra de blocos do Improved Mobs e a pressão das hordas. Receita original, sem gate. Pôr o reforçador atrás de aço do IE e/ou limitar (por exemplo, só nível 1, ou só portas e grades), ou trocar a muralha por barricadas quebráveis (ver lacunas). As minas e a sentinela combinam com o tema. |
| FTB Ultimine 2001.1.8 | ambos | QoL | Mineração em veio (64 blocos, custa fome). | C, K (`tags.js` exclui troncos) | exige Architectury e FTB Library | não | **MANTER**. |
| Tree Harvester 11.2 | ambos | QoL | Corta a árvore inteira e replanta a muda. | C (`config/serilum`) | exige Collective | não | **MANTER**. |

### 3.7 Quests, interface e QoL

| Mod (versão) | Lado | Categoria | O que o jogador ganha | Uso | Exige / é exigido por | Update | Veredito e motivo |
|---|---|---|---|---|---|---|---|
| KubeJS 2001.6.5 | ambos | núcleo (scripts) | Tudo o que é próprio do pack: dificuldade, tiers, Lázaro, HUD, Ammo Matrix. | — | exige Rhino e Architectury | não | **MANTER**. |
| FTB Quests 2001.4.22 | ambos | núcleo (campanha) | O livro de 265 quests. | — | exige FTB Library, FTB Teams e Architectury | não | **MANTER**. |
| FTB Teams 2001.3.2 | ambos | núcleo (cooperativo) | Times para quests e progresso compartilhado. | — | exigido por FTB Quests | não | **MANTER**. |
| JEI 15.75.0.244 | ambos | QoL | Receitas, com categorias próprias para Ammo Matrix e CobbleGen. | K (client_scripts) | exige MezzConfig | não | **MANTER**. |
| Jade 11.13.4 | ambos | QoL | Info do bloco ou mob mirado. | — | — | não | **MANTER**. |
| Xaero's Minimap 26.6.0 | cliente | QoL e mapa | Minimapa no canto superior direito (o HUD foi calculado para ele). | C (`xaerohud.txt`) | jar-in-jar xaerolib | não | **MANTER**. Sugestão de imersão: desligar o radar de mobs hostis, que entrega a posição dos zumbis e briga com o Mob Senses (padrão do Xaero; não conferido na instância). |
| Xaero's World Map 1.47.0 | cliente | QoL e mapa | Mapa-múndi e waypoints. | — | jar-in-jar xaerolib | não | **MANTER**. |
| Controlling 12.0.2 | cliente | QoL | Busca e conflitos na tela de teclas (são mais de 120 mods). | — | exige Searchables | não | **MANTER**. |
| Inventory Sorter 23.0.11 | ambos | QoL | Ordenar com o clique do meio. Mochilas e Sophisticated têm botão próprio; a sobreposição é pequena. | — | — | não | **MANTER**: leve. |
| Default Options 18.0.5 | ambos | QoL (pack) | Teclas sem conflito e opções padrão em instalação nova. | C (`config/defaultoptions`) | exige Balm | não | **MANTER**. |
| Day Count 1.6.2 | cliente | HUD | **Nada**: overlay desligado; o "Dia N" vem do KubeJS. | C (só para desligar) | — | não | **REMOVER** (e apagar `config/daycount-client.toml`). |

### 3.8 Desempenho (servidor e cliente)

| Mod (versão) | Lado | O que faz | Exige / é exigido por | Update | Veredito e motivo |
|---|---|---|---|---|---|
| ModernFix 5.28.14 | ambos | Memória e boot. Não se sobrepõe aos Fast\*: o ModernFix não faz cache de receita de bancada nem de fornalha. | — | **sim: 5.29.0** (22/12/2026) | **MANTER** (subir de versão quando der). |
| FerriteCore 6.0.1 | ambos | Memória. | — | não | **MANTER**. |
| AllTheLeaks 1.1.6 | ambos | Vazamentos de memória. | — | não | **MANTER**. |
| Packet Fixer 3.3.2 | ambos | Pacotes grandes (FTB Quests, gun packs, AE2). | — | não | **MANTER**. |
| Clumps 12.0.0.4 | ambos | Agrupa orbes de XP (hordas). | — | não | **MANTER**. |
| FastFurnace 8.0.2 | ambos | Cache de receita da fornalha. | exige Placebo | não | **MANTER**. |
| FastWorkbench 8.0.4 | ambos | Cache de receita da bancada (testado com o keepIngredient dos Projetos). | exige Placebo | não | **MANTER**. |
| FastSuite 5.1.2 | ambos | Busca de receitas mais rápida em geral. | exige Placebo | não | **MANTER**. |
| Chunky 1.3.146 | ambos | Pré-geração (o Lost Cities é pesado de gerar). | — | não | **MANTER** (ferramenta de admin). |
| spark 1.10.53 | ambos | Profiler (`debug_instancia.py`, teste de TPS). | — | não | **MANTER**. |

### 3.9 Cliente: render, visual e som

| Mod (versão) | O que faz | Exige / é exigido por | Update | Veredito e motivo |
|---|---|---|---|---|
| Embeddium 0.3.31 | Motor de render. | exigido por Oculus, Chloride e Options API | não (**projeto encerrado**: última versão de 01/2025, a de 1.20.1 é de 08/2024) | **MANTER**: não há outro Sodium para Forge 1.20.1. |
| Oculus 1.8.0 | Shaders (Complementary e MakeUp). | exige Embeddium | não (última de 12/2024; também encerrado) | **MANTER**: mesmo motivo. |
| Iris & Oculus Flywheel Compat 2.0.3 (beta) | Contraptions do Create com shader. | exige Oculus e Flywheel | não | **MANTER**. |
| Sodium/Embeddium Options API 2.2.0 | Abas no menu de vídeo. | exige Embeddium | não | **MANTER**. |
| (Sodium) Chloride 2.0.3 | Extras de vídeo e o overlay de FPS. | exige Embeddium | não | **MANTER**. |
| BadOptimizations 3.0.1 | Microotimizações de cliente. | — | não | **MANTER**. |
| Dynamic FPS 3.11.4 | 15 FPS fora de foco. | — | não | **MANTER**. |
| ImmediatelyFast 1.5.6 | HUD, texto e itens. | — | não (o build "1.20.4" é marcado compatível com 1.20.1) | **MANTER**. |
| Entity Culling 1.12.3 | Não desenha entidades escondidas (hordas). | — | não | **MANTER**. |
| Sodium Dynamic Lights 2.0.2 | Luz dinâmica (tocha na mão). | — (o toml não exige TxniLib) | não | **MANTER**. Atenção: zumbis pegando fogo ao amanhecer viram muitas fontes de luz; testar o FPS no fim da horda (não verificado). |
| TxniLib 2.1.0 | Biblioteca dos mods "txni". | nenhum jar do pack a declara ou referencia | — | **REMOVER**, depois de abrir um cliente sem ela e confirmar que nada reclama. |
| [ETF] Entity Texture Features 7.2.11 | Texturas aleatórias do Tissou's Zombie Pack. | — | não | **MANTER**. |
| Fusion 1.3.18 | Texturas conectadas (Fusion packs, Mekanism CTM). | — | **sim: 1.3.18.1** (23/12/2026) | **MANTER**. Rever se a "Opção A" (LAST DAYS 32x) tirar os packs Fusion. |
| AmbientSounds 6.4.1 | Som ambiente por bioma e hora. | exige CreativeCore | não | **MANTER**. |
| Presence Footsteps 1.9.1-beta.1 | Passos com som por material. | — | não. **É o único build Forge 1.20.1 que existe** (beta de 07/01/2024); o projeto Forge só atualiza 26.x. | **AVALIAR**: beta de 2 anos, também calcula os passos dos mobs, e com 250 zumbis pode pesar no cliente. Testar numa horda; se pesar, desligar os passos de mobs na config ou remover. O Sound Physics + AmbientSounds já dão a imersão. |
| Sound Physics Remastered 1.5.1 | Reverberação e oclusão de som. | Cloth Config (opcional) | não (o arquivo 1.20.1 Forge é "alpha" no CurseForge, é assim que o autor marca) | **AVALIAR o custo em horda** (raytracing por som); ajustar a config se pesar. |

### 3.10 Bibliotecas

| Biblioteca (versão) | Lado | Exigida por (no pack) | Update | Veredito |
|---|---|---|---|---|
| Architectury 9.2.14 | ambos | FTB Library, Quests, Teams e Ultimine, KubeJS, AE2WTLib (Champions como opcional) | não | **MANTER** |
| FTB Library 2001.2.13 | ambos | FTB Quests, Teams e Ultimine | não | **MANTER** |
| Rhino 2001.2.3 | ambos | KubeJS | não | **MANTER** |
| Atlas Lib 1.1.12 | ambos | The Hordes | não | **MANTER** |
| TenshiLib 1.7.6 | ambos | Improved Mobs | não | **MANTER** |
| Platform 1.4.2 | ambos | Rotten Creatures | não | **MANTER** |
| Puzzles Lib 8.1.36 | ambos | Mutant Monsters | não | **MANTER** |
| Advanced Wall Climber API 1.0.3 | ambos | Mutants and Zombies. O arquivo se chama "neoforge", mas o toml é `javafml` com Forge. | não | **MANTER** |
| Placebo 8.6.3 | ambos | Apotheosis, Apothic Attributes, FastFurnace, FastWorkbench e FastSuite | não | **MANTER** |
| Patchouli 1.20.1-85 | ambos | ninguém exige; dá o livro do Apotheosis (`assets/apotheosis/patchouli_books`) | não | **MANTER** (barato e ensina o Apotheosis) |
| GuideME 20.1.15 | ambos | AE2 e ExtendedAE | não | **MANTER** |
| Glodium 1.5 | ambos | ExtendedAE | não | **MANTER** |
| LDLib 1.0.52.a | ambos | Multiblocked2 | não | **MANTER** |
| Ritchie's Projectile Library 2.1.1 | ambos | Create Big Cannons | não | **MANTER** (sai junto se o CBC sair) |
| Kotlin for Forge 4.13.0 | ambos | **só** Create Slice & Dice | não | **AVALIAR junto com o S&D** |
| Curios API 5.14.1 | ambos | AE2WTLib (obrigatório); Mekanism, CBC e LSO como opcionais; slot `curio` do pack | não | **MANTER** |
| Cloth Config 11.1.165 | ambos | AE2WTLib (obrigatório); Sound Physics (opcional) | não | **MANTER** |
| Balm 7.3.44 | ambos | Default Options | não | **MANTER** |
| Collective 9.7 | ambos | Tree Harvester | **sim: 9.8** (23/12/2026) | **MANTER** |
| CoroUtil 1.3.7 | ambos | Weather2 | não | **MANTER** (sai junto se o Weather2 sair) |
| GlitchCore 0.0.1.1 | ambos | Serene Seasons | não | **MANTER** |
| CreativeCore 2.12.44 | ambos | AmbientSounds | não | **MANTER** |
| Searchables 1.0.3 | cliente | Controlling | não | **MANTER** |
| Sophisticated Core 1.5.50 | ambos | Sophisticated Backpacks e Storage | não | **MANTER** |
| MezzConfig 0.7.6 | ambos | JEI | não | **MANTER** |
| Almanac Lib 1.26.11.1 | ambos | Let Me Despawn (traz `dungeonconfig`) | não | **MANTER** |
| [ESC] Extra Special Core 2.1.1 | ambos | Radio Towers (exige ESC, ESL e ESN) | não | **MANTER** |
| [ESL] Extra Special LIB 1.2.0 | ambos | Radio Towers e ESC | não | **MANTER** |
| [ESN] Extra Special Network 1.0.2 | ambos | Radio Towers | não | **MANTER** |
| Create: Dragons Plus | ambos | só o CEI (ver 3.5) | não | **AVALIAR junto com o CEI** |
| TxniLib | cliente | ninguém (ver 3.9) | — | **REMOVER** |

## 4. Sobreposições e conflitos pedidos

### 4.1 Champions × Improved Mobs × Apotheosis: três sistemas de elite?

Não são três sistemas de elite. Cada um tem um papel diferente, e o pack já os separou:
- **Improved Mobs** é **IA**: quebra blocos, rouba itens, usa equipamento, escala de velocidade e resistências. A vida e o
  dano dele estão zerados (a escala vem do `dificuldade.js`). Fora isso, só aparece no HUD.
- **Champions** é a **elite comum**, frequente: de 1% até 30% dos zumbis, com afixos visíveis. A curva é toda do KubeJS
  e alimenta o `loot_armas.js` e os stages `elite_t1..t5`.
- **Apotheosis** é **loot e chefes raros**: mobs com item afixado, minibosses (Carniceiro, Alfa Mutante) e bosses de superfície,
  que dão Projeto e loot T3/T4. A sorte vem do tier do mundo.

A sobreposição real é **Champions × minibosses do Apotheosis** (os dois são "zumbi especial"), mas cada um tem um papel na
progressão: o Champions é a pressão constante, o Apotheosis é o evento raro que recompensa. **Manter os três.** Uma
sugestão de clareza: diferenciar no visual e no texto (o Manual de sobrevivência já explica o tier) e não deixar uma elite do
Champions ser também miniboss do Apotheosis. Não verifiquei se isso acontece hoje: conferir no `dificuldade.js` se o
Champions pula mobs marcados como boss ou miniboss do Apotheosis.

### 4.2 Mutant Monsters × Mutants and Zombies

Não se sobrepõem. O Mutant Monsters só contribui com o **Mutant Zombie** (creeper, enderman e skeleton com peso 0), que é a
base do Paciente Zero. O M&Z traz os 8 mutantes "de horda" e as amostras do Lázaro. Manter os dois.

### 4.3 Big Lost City × The Lost Cities × LCMT

São complementares. O Lost Cities gera as cidades em grade (raras: `cityChance 0.01`), o LCMT moderniza os prédios delas
(datapack no worldstyle `standard`, que é o do perfil) e o Big Lost City põe estruturas vanilla grandes (arranha-céus,
usina, armazém, carros) no ermo entre as cidades, usadas em 4 quests. Riscos: o Big Lost City é novo (02/2026) e tem
uma versão só; não foi verificado se ele respeita a área das cidades do Lost Cities. Testar com `/locate` e o mapa.

### 4.4 Weather2 × Serene Seasons × LSO (temperatura)

Não há conflito de função: o **Serene Seasons** cuida da estação (plantio e temperatura via integração do LSO, ligada), o
**LSO** do corpo (temperatura, sede, ferimentos) e o **Weather2** das tempestades visuais (sem dano a bloco). O problema do
Weather2 é outro: **o 1.20.1 está parado desde 04/2024** e custa FPS. Não verificado: se a chuva do Weather2 aciona a
"umidade" do LSO (o LSO lê a chuva vanilla).

### 4.5 Lootr × baús do Lost Cities

Compatíveis: o Lootr converte os baús com loot table do Lost Cities, do LCMT, do Big Lost City e do Cinch em baús por
jogador, e as quests do Catadores contam `lootr:looted_stat`. Efeito no balanço: em cooperativo cada um ganha o próprio
loot, o que é esperado.

### 4.6 Doomsday Decoration: é usado?

**Não.** Ele tem 0 receitas, nenhuma estrutura usa os blocos, e não aparece no JEI de sobrevivência a não ser como item sem receita.
Ou se integra (estruturas próprias, Laboratório Zero e receitas de cortador de pedra no KubeJS para o jogador decorar a base), ou
se **remove**. Se integrar, não precisa de mod novo de decoração.

### 4.7 Multiblocked2: só para a Ammo Matrix?

Sim, hoje é só para a Ammo Matrix. Mas ela é central (munição por FE, autocraft pelo AE2) e não há alternativa em 1.20.1. **Manter**. Dá para
reaproveitar em máquinas do Lázaro (Painel de Amostras, síntese da Cura) em vez de usar máquinas de outros mods.

### 4.8 SecurityCraft: para que serve aqui?

É a **defesa de base** do capítulo 6 (14 itens em quests): muralha reforçada, porta com senha, câmeras, sentinela, minas,
claymore, IMS e laser. Encaixa no tema, mas o **bloco reforçado é inquebrável** e anula a quebra do Improved Mobs e a pressão
das hordas. Recomendação: AVALIAR o balanço (gate de aço e componente do IE no reforçador, ou limitar a reforço de portas e grades)
e pôr **barricadas quebráveis e reparáveis** (ver lacunas) como muralha.

### 4.9 Create Big Cannons × armas TaCZ

Não há conflito de foco: TaCZ = arma pessoal; CBC = artilharia fixa de base. O CBC está nas quests da Fortaleza. Ajustes:
tirar ou reescrever a quest "Antiaérea" (não há ameaça aérea: phantoms desligados), conferir o ferro fundido duplicado com o TFMG e
pensar num gate de tier para o autocanhão.

### 4.10 Create: Enchantment Industry (+ Dragons Plus) × Apotheosis

O CEI não está em nenhuma quest nem script. O Apotheosis já é o sistema de encantamento e afixo, e vale nas armas.
O CEI acrescenta automação de encantamento e cópia de livros por cima disso, um vetor de quebra de balanço sem ganho temático.
**AVALIAR, tendendo a remover os dois.** Se ficar: restringir a Printer no KubeJS e criar quest.

### 4.11 Slice and Dice

Sem o Farmer's Delight, o Slicer quase não tem receitas (ele serve para os "cutting" do FD). Duas saídas coerentes:
(a) **remover** o S&D, o Kotlin for Forge e a quest "Slicer"; ou (b) **adicionar o Farmer's Delight** (comida, ver lacunas) e
manter o S&D como automação dele.

### 4.12 Corpse, Inventory Sorter, Simple Hearts, Searchables, Controlling

- **Corpse**: manter (ver 3.6; testar com o `zombie_player` do The Hordes).
- **Inventory Sorter**: manter (leve; sobreposição pequena com os botões das mochilas).
- **Simple Hearts**: AVALIAR o balanço do loot (ver achado 4 do resumo). Ele também substitui as regras vanilla de ferro, cenoura
  e batata do zumbi; outro mod que sobrescreva `entities/zombie.json` vai brigar com ele.
- **Searchables e Controlling**: manter (o Searchables é a dependência; a busca de teclas é necessária com mais de 120 mods).

### 4.13 Fast\* × ModernFix

Não se sobrepõem: o ModernFix otimiza boot e memória; o FastWorkbench, o FastFurnace e o FastSuite fazem cache e busca de receita. Os três já foram
testados com os Projetos (`keepIngredient`) e com a recarga da Ammo Box. Manter.

### 4.14 AE2 + Mekanism + IE + TFMG + Create: indústria demais?

**É o eixo da progressão, não excesso.** Os 4 tiers de arma são literalmente Create → TFMG → IE → Mekanism/AE2
(`docs/TIERS.md`), e os capítulos 2, 3, 5, 7 e 8 somam cerca de 100 das 136 a 188 h da campanha. Os gates cruzados entre mods
(carcaça de aço, Inscriber, controlador ME, Projetos) só funcionam porque os cinco estão lá. O que é **excesso** são as franjas sem papel:
CEI e Dragons Plus, Slice & Dice e Kotlin, e Mekanism Tools sem quest. O Create Crafts & Additions tem papel pequeno, mas está em
quests. Cortar as franjas, não o núcleo.

## 5. Versões antigas, betas e updates

| Mod | No pack | Situação 1.20.1 Forge | Ação |
|---|---|---|---|
| Presence Footsteps | 1.9.1-beta.1 (07/01/2024) | único build Forge 1.20.1; o projeto segue só em 26.x | AVALIAR (teste de horda) |
| Mob Senses | 1.9.2, `mc1.16.5-26.x` (20/12/2026) | **atual**: o nome é de jar multi-versão, as tags do CurseForge incluem 1.20.1 e Forge | manter; projeto de 06/11/2026 com updates frequentes, fixar versão |
| Lost Cities Modern Tweaks | 1.1.2 (13/09/2026) | atual para 1.20.1 (a v7.0.0 é só para 26.4) | manter |
| Big Lost City | 1.0.1 (18/05/2026) | única versão 1.20.1 | manter e testar |
| Weather2 | 2.8.3 (07/04/2024) | último 1.20.1; o autor segue em 1.21 | AVALIAR |
| Embeddium / Oculus | 0.3.31 / 1.8.0 | projetos encerrados; não há alternativa em Forge 1.20.1 | manter |
| Sound Physics Remastered | 1.5.1 "alpha" | último 1.20.1 Forge | manter e medir |
| Simple Hearts | 2.2 (12/2024) | último; projeto parado | AVALIAR balanço |
| Structory | 1.3.5 (05/2024) | último 1.20.1 | manter |
| Rotten Creatures | 1.1.0 (03/2025) | último 1.20.1 | manter |
| **Apotheosis Modern Ragnarok** | 8.0.1 | **8.1.1** (`apotheosis_modern_ragnarok-forge-1.20.1-tacz1.2.0_hotfix-8.1.1.jar`, 23/12/2026) | testar afixos e gemas nas balas e subir se passar |
| **ModernFix** | 5.28.14 | **5.29.0** (22/12/2026) | subir |
| **Collective** | 9.7 | **9.8** (23/12/2026) | subir |
| **Fusion** | 1.3.18 | **1.3.18.1** (23/12/2026) | subir |
| Betas sem versão estável mais nova | Almost Unified 0.11.0, CobbleGen 5.4.12, CEI 2.5.4b, Dragons Plus 1.11.9, GlitchCore 0.0.1.1, MezzConfig 0.7.6, Serene Seasons 9.1.0.3, Iris Flywheel Compat 2.0.3 | o arquivo do pack é o mais novo | nada a fazer |

Todos os outros mods estão na última versão 1.20.1 Forge do CurseForge.

## 6. Lacunas para o jogador

| Lacuna | O que já existe no pack | Recomendação | Candidatos (verificados no CurseForge ou Modrinth, 24/12/2026) |
|---|---|---|---|
| **Ferimentos e medicina** | LSO com dano por parte do corpo (cabeça ×2) e bandagem, gesso, kit médico, morfina (com vício), ervas e tônico, já em quests; consumíveis médicos do LRTactical; infecção do The Hordes + Vacina do Lázaro. | **Não adicionar mod.** Já está coberto. No máximo, quests do LRT médico e loot médico nos airdrops. Evitar First Aid e Medical Remedies (duplicariam o LSO). | — |
| **Comida perecível ou enlatada** | Nada: comida vanilla, fome extra do LSO. | Lacuna real e temática. Opção leve: itens "enlatados" próprios no KubeJS (loot de prédio e airdrop, sem mod). Opção com mod: **Spoiled** (comida estraga com o tempo) e/ou **Farmer's Delight** (cozinha; daria função ao Slice & Dice). | **Spoiled**: CF 364918, `Spoiled-forge-1.20.1-2.2.2.jar` (16/08/2026, release no CF), MIT, ambos, sem dependência obrigatória listada. **Farmer's Delight**: CF 398521, `FarmersDelight-1.20.1-1.3.4.jar` (29/08/2026), MIT, ambos. Provisioner's Delight (conservas) só aparece no Modrinth, com licença ARR: não serve para o zip do CurseForge. Não verificado: mecânica do Spoiled com AE2 e mochilas. |
| **Rádio e comunicação** | Torres de rádio são só estrutura e quest; chat. | Para servidor: **Simple Voice Chat**, que o Mob Senses já integra (zumbis ouvem a voz). Rádio e walkie-talkie dependem dele. | **Simple Voice Chat**: CF 416089, `voicechat-forge-1.20.1-2.6.28.jar` (12/12/2026, beta no Modrinth), ambos, ARR (comum em packs do CurseForge; conferir `allowModDistribution`), exige porta UDP no servidor. **Simple Radio**: 1.20.1 Forge só no Modrinth (`1.20.1-4.6.7.10`, GPL-3.0); no CurseForge não há arquivo 1.20.1, então não entra no zip. **Walkie-Talkie**: Modrinth `forge-1.3.0` (02/2024, MIT, exige SVC); não conferido no CurseForge. |
| **Mapa de exploração** | Xaero Minimap e World Map. | Nada a adicionar. Sugestão: desligar o radar de hostis do minimapa para dar peso ao Mob Senses (não conferido na instância). | — |
| **Barricadas e defesa de base** | SecurityCraft (forte demais: inquebrável), CBC, Create. | Pôr **barricadas quebráveis e reparáveis** como muralha principal (combina com a quebra de blocos do Improved Mobs) e reservar o reforço do SecurityCraft para portas e cofres no fim de jogo. | **Just Barricades**: CF 1275383, `just_barricades-1.0.0.jar` (28/05/2025), MIT, ambos; "Breakable and repairable barricade blocks for zombie apocalypse". Uma versão só e pouco uso (23 mil downloads no Modrinth); testar com o Improved Mobs e as hordas. |
| **Veículos terrestres** | Só Immersive Aircraft (o MTS saiu a pedido do dono). | Perguntar ao dono antes: ele tirou o MTS de propósito. Se quiser carro, o mais leve é o Ultimate Car Mod. Para as ferrovias do Lost Cities, Steam 'n' Rails (mas os trens do Create usam trilho próprio, não os trilhos gerados). Valkyrien Skies é pesado demais para o pack. | **Ultimate Car Mod**: CF 267458, `car-forge-1.20.1-1.0.45.jar` (23/10/2025, beta), ARR. **Create: Steam 'n' Rails**: CF 688231, `Steam_Rails-1.7.4-beta-forge-mc1.20.1.jar` (06/12/2026, beta), LGPL-3.0. **Valkyrien Skies**: CF 258371, `valkyrienskies-120-2.4.11.jar`, LGPL (não recomendado). Não verificado: combustível do UCM com fluidos do TFMG. |
| **Indicação de zona de perigo** | Lost Souls (prédio infestado), HUD do KubeJS (dia, horda, bônus, tier), HUD do Mob Senses (ruído e luz). | **Sem mod**: uma linha no painel do KubeJS ("Cidade", "Prédio infestado", "Noite de horda") usando a API do Lost Cities e o estado do Lost Souls, que o `progressao.js` já consulta. | — |
| **Sistema de barulho** | **Mob Senses** (tiro a 64 blocos, 16 com supressor, passos, portas, luz). | Coberto. Não adicionar o Zombie Awareness (estava no cache antigo; sobrepõe o Mob Senses). | — |
| **Infecção** | The Hordes (`infectPlayers = true`) + Vacina e Cura do Lázaro. | Coberto. Não adicionar o Contagion (CF 1027702), que duplicaria a infecção. | — |

## 7. Lista curta de ações sugeridas (por prioridade)

1. Remover **Day Count** e **TxniLib** (abrir um cliente para confirmar a TxniLib).
2. Decidir o **Doomsday Decoration**: integrar (receitas ou estruturas) ou remover.
3. Rebalancear **Simple Hearts**: loot do zumbi no KubeJS só com morte por jogador e chance menor, mais quests.
4. Rebalancear **SecurityCraft**: gate e limite no reforçador; avaliar o Just Barricades como muralha.
5. Decidir **CEI + Dragons Plus** e **Slice & Dice + Kotlin** (remover, ou adicionar o Farmer's Delight e dar função ao S&D).
6. Testar e subir: **AMR 8.1.1** (afixos e gemas nas balas), ModernFix 5.29.0, Collective 9.8 e Fusion 1.3.18.1.
7. Medir em horda, no cliente: Presence Footsteps, Sound Physics, Weather2 e Dynamic Lights.
8. Corrigir a doc: a linha do README sobre combustível do TFMG nos veículos; tirar ou reescrever a quest "Antiaérea"; conferir `cast_iron` no
   Almost Unified.
9. Lacunas: comida (Spoiled e/ou itens enlatados no KubeJS) e voz (Simple Voice Chat em servidor), com aval do dono.
