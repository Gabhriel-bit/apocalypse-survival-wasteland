# Relatório — Apocalypse Survival 26.12.0.0

> **Versão beta.** Todas as versões da série 26.12.* (26.12.0.0 em diante) são **beta**: o pack ainda está em
> desenvolvimento, e conteúdo, receitas e balanceamento podem mudar entre versões. Faça backup dos mundos antes de atualizar.

- Minecraft 1.20.1, Forge **47.4.32** (recomendada/mais recente 47.x em 21/12/2026).
- Zip CurseForge: `dist/Apocalypse Survival-26.12.0.0.zip` (manifest.json + modlist.html + overrides/), gerado com `packwiz curseforge export`.
- **78 mods** no manifest, todos hospedados no CurseForge com arquivo Forge 1.20.1 (70 no servidor, 8 client-only).
- Versões principais: Create **6.0.8**, TaCZ **1.2.0-hotfix2**, Mekanism **10.4.16.80**, TFMG 1.0.2f, IE 10.2.0-183, AE2 15.4.12, KubeJS 2001.6.5-build.26.
- Autor: vazio no manifest.

## Mods fora / substituídos

| Pedido | Situação | Motivo | Substituto |
|---|---|---|---|
| Abandoned (casas abandonadas, VoxelGame) | **fora** | No CurseForge o slug `abandoned` não tem arquivo Forge 1.20.1; a versão Forge 1.20.1 só existe no Modrinth (licença All Rights Reserved, não pode ir em overrides) | **Cinch's Abandoned Houses** 2.1.0 (CurseForge, Forge 1.20.1) — já incluído. Alternativas: Abandoned Post-Apocalyptic Buildings, Abandoned Structures: Modern Houses |
| TaCZ JS | incluído | existe no CF (1.5.0) | TACZ Refit não foi necessário |
| Trin Civil | incluído | V4 (`immersive-vehicles-trin-civil-pack`) + **Trin Part Pack** (obrigatório, sem ele os veículos não aparecem) | — |
| Rotten Creatures | incluído | exige a lib **Platform** (BlackGear) — adicionada | — |

Dependências obrigatórias adicionadas: Atlas Lib, TenshiLib, GeckoLib, Puzzles Lib, Architectury, Sophisticated Core, Placebo, Apothic Attributes, Patchouli, MezzConfig (JEI), FTB Library, FTB Teams, Rhino, CreativeCore, Kotlin for Forge, Create: Dragons Plus, Ritchie's Projectile Library, GuideME, Platform. Todas as dependências obrigatórias dos `mods.toml` (incluindo jar-in-jar: Flywheel, Ponder, puzzlesaccessapi, xaerolib, kff) foram conferidas com `scripts/deps.py`: nenhuma faltando.
Nenhum mod da lista "NÃO incluir" está no pack (Oculus 1.8.0 usa Embeddium; a dependência "Rubidium" que o CurseForge lista é de versões antigas do Oculus).

## Configurações — o que foi feito e desvios

1. **The Hordes** (`config/hordes-common.toml`): hordeSpawnDays=7, hordeSpawnVariation=0, hordeEventByPlayerTime=false, spawnAmount=20, hordeSpawnMultiplier=1.08, hordeSpawnMax=160, canSleepDuringHorde=false. **Desvio:** `eventNotifyMode` não existe no common; está na config de cliente → `config/hordes-client.toml` (`eventNotifyMode = 3`, Title). Tabela `config/hordes/data/hordes/horde_data/tables/default.json` com faixas por dia (first_day/last_day): 7–14 vanilla + Rotten Creatures, 21+ Born in Chaos, 42+ Mutant Zombie/Skeleton (+Immortal, Skeleton Thrasher), 70+ todos (Mutant Creeper/Enderman, Nightmare Stalker, Lifestealer etc.). IDs conferidos com `/summon` no servidor (todos válidos) e no log do Hordes. `hordes-info.json` com `data_version: -1` para o mod não regenerar a pasta.
2. **HUD**: Day Count (`config/daycount-client.toml`) no canto superior esquerdo (2,2), texto "Dia: ", caixa ligada, **dayOffset=0** para o número bater com o dia do The Hordes (o Hordes conta `dayTime/24000`; com o offset padrão 1 o Day Count mostraria "Dia 8" na noite da horda do dia 7). Script `kubejs/server_scripts/hud_dias.js`: sidebar "☣ Apocalypse Survival" com "Dia X" e "Próxima horda: dia Y" (Y = próximo múltiplo de 7; no próprio dia mostra "HORDA HOJE À NOITE!"). Testado: dia 7 → aviso de horda, dia 8 → "Próxima horda: dia 14". **Atenção:** a posição do minimapa do Xaero não foi alterada (o formato de config novo do Xaero não foi mapeado); se ele ficar no canto superior esquerdo, sobrepõe o Day Count — mover para a direita no jogo.
3. **Improved Mobs** (`config/improvedmobs/common.toml`): escala GLOBAL por tempo, `Difficulty Increase = ["0.0-0.05", "35.0-0.1", "250.0-0.0"]` (0,5/dia até 35 ≈ dia 70, depois 1/dia até 250). Quebra de blocos mantida (Breaker Chance 0.3, whitelist padrão de vidro/portas/portões).
4. **Legendary Survival Overhaul**: `Health Overhaul Enabled = false`, `Maximum Additional Health = 0`; receita do heart container removida (KubeJS) e heart container/fragment escondidos no JEI. **Desvio:** o LSO não tem opção isolada para containers/fragmentos; desligar o Health Overhaul também desliga Broken Hearts. Para não ficar sem regeneração, `Natural Regeneration Enabled = true`. Temperatura, sede e dano localizado continuam ligados.
5. **Almost Unified** (`config/almostunified/unify.json`): prioridade minecraft > kubejs > create > tfmg > immersiveengineering > mekanism > createaddition > ae2. Minérios repetidos desligados: IE **lead, nickel, deep_nickel** (`defaultconfigs/immersiveengineering-server.toml`, vein_size=0 — o TFMG já gera chumbo e níquel); Mekanism **lead e uranium** (`config/Mekanism/world.toml` — TFMG tem chumbo, IE tem urânio). Mantidos: IE prata/bauxita, Mekanism estanho/ósmio/fluorita, Create zinco, TFMG chumbo/níquel/lítio. (Cobre é vanilla.)
6. **Immersive Vehicles** (`config/mtsconfig.json`): categorias `gasoline` = gasoline; `avgas` = kerosene/gasoline; `diesel` = diesel/kerosene/biodiesel(IE); `biodiesel` = biodiesel/diesel. Fluidos do TFMG: `tfmg:gasoline`, `tfmg:diesel`, `tfmg:kerosene` (MTS usa só o nome do fluido). **Lava removida** das categorias de combustão. **Desvio:** as categorias `electric`, `electricity`, `furnace` e `brewing_stand` mantêm lava, que é o padrão do MTS, para que veículos elétricos/de fornalha continuem abastecíveis. Não testado em cliente.
7. **KubeJS** (`kubejs/server_scripts/receitas.js`): Gun Smith Table = 3 chapas de latão + 2 engrenagens + 1 mecanismo de precisão + 2 lingotes de ferro. Munição .308/.338/.50 BMG na Gun Smith Table: cobre trocado por `#forge:ingots/steel` (o Almost Unified faz do aço do TFMG o item canônico). Os estojos dessas três munições no Create: TaCZ Automation também passaram a exigir aço (senão a automação contornava a regra). O log confirma 197 receitas da Gun Smith Table carregadas, 8 removidas e 7 adicionadas, sem erros.
8. **Lost Cities**: `defaultconfigs/lostcities-server.toml` com `selectedProfile = "wasteland"` → todo mundo novo (servidor ou singleplayer) usa wasteland no Overworld sem o jogador escolher. No teste, prédios foram gerados no Overworld ao redor do spawn. Não é preciso `level-type` no server.properties; `lostcities:lostcities` é rejeitado nessa versão.
9. **FTB Quests** (`config/ftbquests/quests`): 5 capítulos (0 Manual, 1 Create, 2 TFMG, 3 IE, 4 Mekanism/AE2) com 3 missões de item cada, encadeadas. Servidor carregou "5 chapters, 15 quests".

## Teste de servidor

- Forge 1.20.1-47.4.32 em `test/server`, Java 21.0.8, `-Xms4G -Xmx6G`, 70 mods (sem os client-only) + overrides, mundo novo.
- **Subiu limpo até "Done"**: "Done (16.5s)" após a geração do spawn; boot total de 40,9 s (medido pelo ModernFix). Sem crash e sem dependência faltando. KubeJS sem erros ("Reloaded with no KubeJS errors").
- spark (`spark health`/`spark tps`, só local, sem upload) após cerca de 5 min: TPS 20,0; tick mediano 0,2 ms; heap 1,3 GB / 6 GB; non-heap 379 MB. Sem jogador conectado, então a carga é a de servidor ocioso.
- Avisos relevantes, todos de mods upstream e não fatais:
  - TFMG `oil_deposit`: cerca de 90 "Detected setBlock in a far chunk" durante a geração do mundo (bug conhecido, não quebra).
  - TFMG: tag `forge:buckets/sulfuric_acid` inválida.
  - Create: TaCZ Automation: `large_gunpowder_recipe_2.json` com JSON malformado (receita ignorada).
  - Receitas condicionais de TFMG/Create/Mekanism ignoradas ("Missing type") e mensagens "MTSERROR" de compatibilidade legada do OCP.
- Não testado: cliente gráfico (Embeddium/Oculus/Xaero/Day Count/AmbientSounds), horda real (precisa de jogador online; com `pauseEventServer=true` ela não ocorre sem jogador).

## Licença / distribuição (para publicar no CurseForge)

- O zip só referencia projetos do CurseForge por projectID/fileID; **nenhum jar vai em overrides**. Overrides = configs, scripts KubeJS e quests próprios, mais cópias das configs geradas pelos mods (inclui os JSON padrão do The Hordes, que o próprio mod gera para edição).
- Almost Unified 0.11.0 é release **beta** no CurseForge (não há release estável para 1.20.1 mais nova).
- ImmediatelyFast 1.5.6 é o arquivo "1.20.4" marcado como compatível com 1.20.1 pelo autor.
- Kotlin for Forge, Platform e TFMG declaram no CurseForge dependências de Fabric API / Forge Config API Port válidas só para outros loaders; os `mods.toml` Forge não exigem esses mods.
- Ao publicar, preencher autor, descrição e ícone e conferir a página de cada mod quanto a restrições de uso em modpack (nenhuma foi encontrada nos metadados, mas a API pública de projetos do CurseForge bloqueou a consulta automática do campo `allowModDistribution`; isso só afeta launchers de terceiros, não o app CurseForge).

## Lista de mods

| Mod | Arquivo | Lado |
|---|---|---|
| Almost Unified | `almostunified-forge-1.20.1-0.11.0.jar` | both |
| AmbientSounds 6 | `AmbientSounds_FORGE_v6.4.1_mc1.20.1.jar` | client |
| Apotheosis | `Apotheosis-1.20.1-7.4.8.jar` | both |
| Apothic Attributes | `ApothicAttributes-1.20.1-1.3.7.jar` | both |
| Applied Energistics 2 | `appliedenergistics2-forge-15.4.12.jar` | both |
| Applied Mekanistics | `Applied-Mekanistics-1.4.3.jar` | both |
| Architectury API | `architectury-9.2.14-forge.jar` | both |
| Atlas Lib | `Atlas Lib-1.20.1-1.1.12.jar` | both |
| Born in Chaos | `born_in_chaos_[Forge]1.20.1_1.7.5.jar` | both |
| Champions Unofficial | `champions-forge-20.1.1.6.jar` | both |
| Cinch's Abandoned Houses | `cinchsabandonedhouses-Forge-Fabric-1.20.x-2.1.0.jar` | both |
| Corpse | `corpse-forge-1.20.1-1.0.23.jar` | both |
| Create Big Cannons | `createbigcannons-5.11.4-mc.1.20.1-forge.jar` | both |
| Create Crafts & Additions | `createaddition-1.20.1-1.3.3.jar` | both |
| Create Slice & Dice | `sliceanddice-forge-3.6.0.jar` | both |
| Create: Dragons Plus | `CreateDragonsPlus-1.11.9.jar` | both |
| Create: Enchantment Industry | `create-enchantment-industry-2.5.4b.jar` | both |
| Create: TaCZ Automation | `createtaczauto-1.5.1-forge-1.20.1.jar` | both |
| Create: The Factory Must Grow | `tfmg-1.0.2f.jar` | both |
| Create | `create-1.20.1-6.0.8.jar` | both |
| CreativeCore | `CreativeCore_FORGE_v2.12.44_mc1.20.1.jar` | both |
| Curios API | `curios-forge-5.14.1+1.20.1.jar` | both |
| Day Count - a day counter HUD (Forge/NeoForge/Fabric) | `DayCount-1.6.2-Forge-mc1.20.jar` | client |
| Embeddium | `embeddium-0.3.31+mc1.20.1.jar` | client |
| Entity Culling Fabric/Forge | `entityculling-forge-1.12.3-mc1.20.1.jar` | client |
| FerriteCore ((Neo)Forge) | `ferritecore-6.0.1-forge.jar` | both |
| FTB Library (NeoForge) | `ftb-library-forge-2001.2.13.jar` | both |
| FTB Quests (NeoForge) | `ftb-quests-forge-2001.4.22.jar` | both |
| FTB Teams (NeoForge) | `ftb-teams-forge-2001.3.2.jar` | both |
| GeckoLib | `geckolib-forge-1.20.1-4.8.6.jar` | both |
| GuideME | `guideme-20.1.15.jar` | both |
| ImmediatelyFast | `ImmediatelyFast-Forge-1.5.6-1.20.4.jar` | client |
| Immersive Aircraft | `immersive_aircraft-1.5.0+1.20.1-forge.jar` | both |
| Immersive Engineering | `ImmersiveEngineering-1.20.1-10.2.0-183.jar` | both |
| Immersive Vehicles (MTS) | `Immersive-Vehicles-1.20.1-25.0.0.jar` | both |
| Immersive Vehicles (MTS/IV) - Official Content Pack - [OCP] - Planes, Cars, Helicopters & More! | `MTS-Official-Pack-1.20.1-V30.jar` | both |
| Immersive Vehicles Trin Part Pack | `Trin Parts Pack-1.20.1-2.29.0.jar` | both |
| Improved Mobs (Forge, NeoForge) | `improvedmobs-1.20.1-1.13.7-forge.jar` | both |
| In Control! | `incontrol-1.20-9.7.0.jar` | both |
| Inventory Sorter | `inventorysorter-1.20.1-23.0.11.jar` | both |
| Jade 🔍 | `Jade-1.20.1-Forge-11.13.4.jar` | both |
| Just Enough Items (JEI) | `jei-1.20.1-forge-15.75.0.244.jar` | both |
| Kotlin for Forge | `kotlinforforge-4.13.0-all.jar` | both |
| KubeJS | `kubejs-forge-2001.6.5-build.26.jar` | both |
| Legendary Survival Overhaul | `legendarysurvivaloverhaul-1.20.1-2.4.7.jar` | both |
| Lootr (Forge & NeoForge) | `lootr-forge-1.20-0.7.36.95.jar` | both |
| Lost Cities Modern Tweaks | `lostcities-modern-tweaks-v1.1.2.jar` | both |
| Mekanism Generators | `MekanismGenerators-1.20.1-10.4.16.80.jar` | both |
| Mekanism The Factory Must Grow Compatibility | `mekanism_tfmg_compat-1.2-1.20.1.jar` | both |
| Mekanism Tools | `MekanismTools-1.20.1-10.4.16.80.jar` | both |
| Mekanism | `Mekanism-1.20.1-10.4.16.80.jar` | both |
| MezzConfig | `mezz_config-1.20.1-forge-0.7.6.jar` | both |
| ModernFix | `modernfix-forge-5.28.14-mc1.20.1.jar` | both |
| Mutant Monsters | `MutantMonsters-v8.0.8-1.20.1-Forge.jar` | both |
| Oculus | `oculus-mc1.20.1-1.8.0.jar` | client |
| Patchouli | `Patchouli-1.20.1-85-FORGE.jar` | both |
| Placebo | `Placebo-1.20.1-8.6.3.jar` | both |
| Platform | `Platform-forge-1.20.1-1.4.2.jar` | both |
| Puzzles Lib | `PuzzlesLib-v8.1.36-1.20.1-Forge.jar` | both |
| Rhino | `rhino-forge-2001.2.3-build.10.jar` | both |
| Ritchie's Projectile Library | `ritchiesprojectilelib-2.1.1-mc.1.20.1-forge.jar` | both |
| Rotten Creatures | `rottencreatures-forge-1.20.1-1.1.0.jar` | both |
| Security Craft | `[1.20.1] SecurityCraft v1.10.2.1.jar` | both |
| Simple Hearts | `simple_hearts-2.2.jar` | both |
| Sophisticated Backpacks | `sophisticatedbackpacks-1.20.1-3.26.27.2293.jar` | both |
| Sophisticated Core | `sophisticatedcore-1.20.1-1.5.50.2543.jar` | both |
| Sophisticated Storage | `sophisticatedstorage-1.20.1-1.5.32.2285.jar` | both |
| spark | `spark-1.10.53-forge.jar` | both |
| Structory | `Structory_1.20.x_v1.3.5.jar` | both |
| TaCZ JS | `taczjs-forge-1.5.0-mc1.20.1.jar` | both |
| TACZ: Durability (Timeless and Classics Guns) | `gundb-2.2.3-hotfix-1.20.1-all.jar` | both |
| TenshiLib (Forge/NeoForge) | `tenshilib-1.20.1-1.7.6-forge.jar` | both |
| The Hordes | `The-Hordes-1.20.1-1.6.3j-all.jar` | both |
| The Lost Cities | `lostcities-1.20-7.5.13.jar` | both |
| Trin Civil Pack V4 - Amazing Cars and Cool Trcks | `Trin Civil Pack-1.20.1-4.5.0.jar` | both |
| Xaero's Minimap | `xaerominimap-forge-1.20.1-26.6.0.jar` | client |
| Xaero's World Map | `xaeroworldmap-forge-1.20.1-1.47.0.jar` | client |
| [TaCZ] Timeless and Classics Zero Guns | `tacz-forge-1.20.1-1.2.0-hotfix2.jar` | both |