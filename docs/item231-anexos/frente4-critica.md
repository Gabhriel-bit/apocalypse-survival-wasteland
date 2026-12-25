# Frente 4: crítica da pesquisa de sons, música dinâmica e imersão (item 231)

Crítico independente, 2026-12-24. Repo não alterado.

## Como verifiquei

- **Modrinth API v2**: `/project/<slug>` e `/version?game_versions=["1.20.1"]&loaders=["forge"]`.
- **CurseForge**: `api.cfwidget.com/<id>` (ID, arquivo 1.20.1 Forge, fileId, data, downloads).
- **Jars baixados** (Modrinth CDN, em pasta isolada): li `META-INF/mods.toml`, jar-in-jar e mixins de Ambience Mini, TAM, Sound Culling, RSLS, Camera Overhaul, EnhancedVisuals, ExtraSounds Next, TaCZ Tweaks, TaCZ Extras e TaCZ 1.2.0-hotfix2.
- **Código-fonte**:
  - TAM, branch `versions/1.20.1`.
  - AmbientSounds, branch `1.20` (6.4.1).
  - Sound Physics Remastered, branch `outdated/1.20.1`.
  - Wiki do Ambience Mini (Flags, Events-and-Properties, Music-packs).
- **Issues do GitHub**: RSLS, Sound Culling, EnhancedVisuals, CameraOverhaul, TaCZ Tweaks, Music Triggers, ExtraSounds Next.
- **Licenças**: páginas do OpenGameArt (o fetch funcionou), Freesound, Free Music Archive e scottbuckley.com.au.
- **Instância local do dono**: jar do Presence Footsteps, `userconfig.json` e logs.
- **`allowModDistribution`**: continua não verificável sem a chave da API do CF (`/api/v1/mods/<id>` devolve 403). Para itens hospedados no CF, referenciados no manifest, isso não bloqueia.

## Tabela de vereditos

### Música dinâmica

| # | Item | Verificado | Veredito |
|---|---|---|---|
| A | **Ambience Mini** (CF 1311926) | `AmbienceMini-1.20.1-2.7.12.jar`, fileId 9322889, 2026-10-25, release. Sem dependências (Forge ≥47, MC 1.20.1). No Modrinth é opcional nos dois lados. As flags (`/ambience_mini flag create\|update\|delete <id> [valor]`, salvas em `world/am_storage/flags.json`, exigem o mod no servidor e permissão de op) existem desde a 2.6.0. `$combatant_count` existe desde a 2.2.0 ("number of monsters currently fighting the player", mais preciso com o mod no servidor), assim como `$combatants`, `@in_combat`, `@is_fighting` e `@is_targeted` (servidor). **Toca a música com fonte OpenAL própria** (decoders mp3/ogg/flac embutidos), fora dos pools de canais do MC e fora do SPR. | **APROVADO COM RESSALVA**: (1) o exemplo de config da pesquisa está errado, ver Correções; (2) instalar como `side = both` (no SP o servidor integrado já tem o mod); (3) projeto pequeno (~33 mil downloads, um autor); (4) não enxerga cidades da Lost Cities. |
| B | **True Adaptive Music** (CF 1208639) | CF: `TrueAdaptiveMusic-forge-cf-2.10-1.20.1-all.jar`, fileId 9769864, 2026-11-23. O Modrinth já tem a 2.10.1. O loader é `kotlinforforge [4.1,)` e o pack tem a 4.13.0. A TrueAdaptiveMusicAPI 1.4.0 vem em jar-in-jar. Os predicados `scoreboard`, `block_nearby` e `combat` existem no código 1.20.1. O bug `NotEqual -> ==` está **confirmado** em `ScoreboardPredicate.kt`. | **APROVADO COM RESSALVA** (alternativa): (1) o scoreboard só sincroniza **score cujo dono é o nome de um jogador online** e só **quando muda** (mixin `ServerScoreboard.onScoreChanged`), então o KubeJS precisa de `scoreboard players set @a apoc_horda 1/0` e de reenviar no login, não de um fake player `#horda`; (2) `block_nearby` lê o cubo inteiro (2d+1)³ a cada 10 ticks, então usar `blockDistance` ≤ 8; (3) o combate só conta monstros **no campo de visão**, a até ~20 blocos por eixo e com `isAggressive`; (4) não instalar junto com o Ambience Mini. |
| C | DCME (CF 1460839) | `dcme-mc1.20.1-forge-1.0.5.jar`, fileId 9471430, 2026-11-06. Sem dependências. ARR, hospedado no CF. | APROVADO COM RESSALVA: funciona, mas é inferior a A/B para horda. Não precisa. |
| D | Combat Music (CF 508849) | `combat_music-4.0.jar`, fileId 5124518, 2024-02-21. Marcado Forge e NeoForge. | APROVADO COM RESSALVA: só se ficar com a música vanilla. Redundante com A/B. |
| E | Music Triggers (CF 518410) | 7.0.4, **alpha**, 2025-05-05, jar de 31,6 MB, precisa de The Impossible Library. As issues #238, #224 e #219 estão abertas. | **REJEITADO** (confirmado). |
| F | Reactive Music (CF 960382) | Jar de **294,8 MB** (confirmado), servidor "unsupported". | **REJEITADO** (confirmado). |
| G/H | Battle Music, Super Battle Music (CF 1595905, `battlemusic-1.4.1-1.20.1-forge.jar`, fileId 10557310), Dynamic Music Updated etc. | Super Battle Music existe. Os outros não foram aprofundados. | REJEITADO (sem ganho sobre A/B; o Battle Music tem risco de copyright). |

### Ambiente

| Item | Verificado | Veredito |
|---|---|---|
| **AmbientSounds estendido por RP** (já no pack) | **Confirmado no código** (`AmbientEngine.loadMultiple` com `ResourceManager.listResourceStacks`, empilhamento `overwrite`/merge): dá para acrescentar `dimensions/`, `regions/`, `features/`, `blockgroups/`, `sound_categories/` e `sound_collections/` a `assets/ambientsounds/basic/` via RP. Também confirmados: as condições citadas (`sky`, `features`, `relative-height`, `time` etc.), `wind.howling-wind`, `environment-tick-time` 40, `block-scan-distance` 40 e `scanStepAmount` 100 (é o limite de passos por tick do `AirPocketScanner`). | **APROVADO**. Ressalva: as features vêm do scan da "bolsa de ar" ao redor do jogador, não de um raio simples, então o `low-count` da feature "cidade" precisa ser calibrado em jogo. |
| **ExtraSounds Next** (CF 946784) | `extrasounds-1.5.6+1.20.1-forge.jar`, fileId 8593116, 2026-08-07, MIT. JEI é opcional. O slug Modrinth é `extrasoundsforge`, não `extrasounds-forge`. | **APROVADO COM RESSALVA**: a issue #63 (sem som com inventários do Sophisticated Backpacks abertos) é cosmética. |
| Sounds (IMB11) | Só no Modrinth (2.2.1, 2024-11). ARR. Precisa de YACL e de MRU. | **REJEITADO**. |
| Dynamic Surroundings Rebirth (CF 1666351) | `dsrebirth-1.20.1-1.4.6.jar`, fileId 10082452, 2026-12-06. | **REJEITADO** (sobreposição com Weather2, PF e AmbientSounds; concordo). |
| Auditory, Charmonium, Sound Controller | Nenhum arquivo 1.20.1 Forge no CF (confirmado). | Indisponível. |
| Euphonium (CF 1402856) | Existe (fileId 7323191), mas precisa do Connector no Forge. | **REJEITADO**. |
| Ambient Environment (CF 320163) | fileId 4598390, 2023-06. Não é mod de som. | **REJEITADO**. |
| MAtmos, More Cave Sounds, DS Sounds Pack, Tactical Footsteps Lite, Someone's There | Só Modrinth e/ou ARR (não aprofundado). | **REJEITADO**. |
| Cool Rain Reforged (CF 1346978) | `coolrain-1.20.1-Forge-1.0.3.jar`, fileId 7270440, 2025-11-28. Sem dependências. ARR, no CF. | APROVADO COM RESSALVA: a chuva do Weather2 tem partículas e sons próprios; só testando para saber se o efeito aparece. |
| Distant Thunders (CF 1534382) | fileId 10548160, 2026-12-23. Dependências obrigatórias: Architectury (no pack) e **AkiLib** (nova). | APROVADO COM RESSALVA: o Weather2 usa raio próprio, então o atraso pode não se aplicar. Testar. Não usar junto com o Delayed Thunder. |
| Delayed Thunder (CF 1070141) | `betterlightning-1.1.0-1.20.1.jar`, fileId 5856085, ARR. | APROVADO COM RESSALVA (alternativa ao anterior, mesmo teste com o Weather2). |
| Audio Improvements (CF 1321370) | fileId 8818368. Exige YACL (novo). | **REJEITADO** para agora: dependência nova, e o Doppler e a "velocidade do som" se sobrepõem ao SPR. |
| Drip Sounds (CF 448311) | fileId 10264144, 2026-12-13. Exige Cloth Config (no pack). | APROVADO (opcional). |
| Gentler Weather Sounds (RP, CF 1278492) | fileId 8881085. | APROVADO COM RESSALVA: só troca a chuva e o trovão vanilla; o Weather2 tem sons próprios. |
| Enhanced Audio: Ambience (RP, CF 847801) | fileId 7873342. | APROVADO COM RESSALVA: conteúdo não verificado; ver se sobrescreve sons do TZP. |
| Murmora (CF 1587935) | fileId 8645885. Licença não informada. Poucos downloads. | APROVADO COM RESSALVA (opcional, e só se for controlado pelos comandos do mod). |
| Sirencraft (CF 1592567) | fileId 10122395. | **REJEITADO** (desnecessário). |

### Armas (TaCZ)

| Item | Verificado | Veredito |
|---|---|---|
| **TaCZ Tweaks** (CF 1193263) | `3.0.0-alpha.12`, fileId 9809819, **alpha**. No `mods.toml`: `tacz [1.2.0,1.2.1)` (a 1.2.0-hotfix2 do pack entra no intervalo), `kotlinforforge ≥4.12`, `yet_another_config_lib_v3 ≥3.6.6` (**YACL é nova**). Mexe em perfuração, colisão e partículas de bala; tem "shoot/reload while sprinting" e "balancing modifiers". O example pack com whizz e metal **não está no CF**. A issue #72 diz que é incompatível com SPR > 1.5.1 (o pack está na 1.5.1). | **REJEITADO para esta release** (só em mundo de teste). Alpha e dependência nova. A colisão de bala alterada é o ponto exato onde o Apotheosis Modern Ragnarok aplica afixos e poções, e não achei nenhum teste ou issue com AMR. Também prende o SPR na 1.5.1. |
| TaCZ Extras (CF 1612593) | `tacz_extras-1.20.1-1.1.2.jar`, fileId 9571518. Exige `tacz ≥1.1.7`. O **jar declara ARR**, o Modrinth diz GPL-3. A descrição diz testado só com TaCZ 1.1.7/1.1.8. Muda a colisão (cercas, folhas, placas) e a distância de som de armas. Cerca de 10 mil downloads. | **REJEITADO**: mesmo risco com o AMR, sem teste com a 1.2.0 e com pouca base de uso. |
| [TaCZ] REAL Weapon Recoil and Sound (CF 1479602) | fileId 8404695 (addon). | **REJEITADO** (confirmado: muda recuo e tiers). |
| TaCZ Mechanics, Suffuse GunSmoke, Fibers | Não avaliados a fundo. | REJEITADO / fora do escopo (concordo). |

### Zumbis e horda

| Item | Veredito |
|---|---|
| Tissou's Zombie Pack (já no pack) | Mantém. Os IDs dos sons continuam `minecraft:entity.zombie.*`, então as regras do SPR, do Sound Culling e de sound_rates valem. |
| Zombies Revamped (CF 1349426) e The Rage Virus Pack (CF 1254170) | **REJEITADO**: trazem texturas que brigam com o TZP e com a "Opção A" (LAST DAYS) do outro worker. |
| NMRIH Zombie Sounds | **REJEITADO** (sons de outro jogo, só no Modrinth). |
| Sons de horda via KubeJS + RP (`playsound`) | **APROVADO** (sem mod novo). O horário bate com `hordes-common.toml`: `hordeStartTime=18000`, `hordeSpawnDuration=6000`, `hordeSpawnDays=7`, `hordeEventByPlayerTime=false`. |

### Imersão leve

| Item | Verificado | Veredito |
|---|---|---|
| **Camera Overhaul** (CF 423602) | `CameraOverhaul-v2.1.2-forge+mc[1.20-1.20.5].jar`, fileId 8979484, 2026-09-26. Exige `cloth_config >=11.0.99` (o pack tem a 11.1.165). Só cliente. GPL-3. | **APROVADO COM RESSALVA**: as issues #95 e #101 (abertas) dizem que os efeitos de pitch (pular, cair, andar) deslocam a câmera e a mira não acompanha. Num pack de tiro, zerar ou reduzir os fatores verticais em `cameraoverhaul.toml` e deixar só um roll leve. Não achei issue com TaCZ nem com Oculus, então testar a mira (ADS). |
| **EnhancedVisuals** (CF 255389) | `EnhancedVisuals_FORGE_v1.8.36_mc1.20.1.jar`, fileId 10405817, 2026-12-18. Exige `creativecore` **2.12.44**, a mesma do pack (fileId 10405793). Lado BOTH. | **APROVADO COM RESSALVA**: (1) atualizar EV e CreativeCore **juntos**, porque o AmbientSounds também depende do CreativeCore; (2) usa post-shaders vanilla (`shaders/post/blur.json`): há relatos de tela preta no blur depois de recarregar resource packs (#175) e de spam de log com lag quando outro mod ou RP altera o blur vanilla (#200), então conferir se o LAST DAYS ou outros RPs mexem em `shaders/post`; (3) não testado com shaderpack do Oculus; (4) os overlays se sobrepõem aos do Legendary Survival Overhaul. |
| Visuality: Reforged (CF 704256) | `visuality-forge-2.2.0.jar`, fileId 8558855. Sem dependências. | APROVADO (opcional). |
| Falling Leaves (CF 463155) | fileId 6241090. | APROVADO COM RESSALVA (baixo valor na wasteland). |
| First-person Model (CF 333287) | fileId 10220165. | **REJEITADO** (concordo: conflita com o render de arma do TaCZ). |
| Drippy Loading Screen (CF 511770) | fileId 10238412. | APROVADO COM RESSALVA (três dependências novas; só se o dono quiser). |
| Better Respawn (CF 340907) | Alpha de 2023. | **REJEITADO** (fora do escopo, mexe em dificuldade). |

### Canais e configs

| Item | Verificado | Veredito |
|---|---|---|
| **Sound Culling** (CF 1548142) | `soundculling-2.1.0.jar`, fileId 9240903, 2026-10-18. Sem dependências. MIT. Só cliente. Projeto **novo** (maio/2026, um autor, ~53 mil downloads no CF). Issues: #4 (crash ao iniciar no Forge 1.20.1, corrigido); #5 (corrida de threads em estado estático, 26.2, "corrigido" na 2.0.1); #3 (com outro mod de física de som, sons de espada eram cortados, aberta). A compatibilidade com SPR e PF é **alegação do autor**. | **APROVADO COM RESSALVA**: (1) o "Loop Management" esmaece loops ativos, então criar a regra `NEVER_CULL ambientsounds:*` (senão o ambiente some), e também para os sons de horda e `tacz:*`; (2) cortar gemidos de zumbi tira pista sonora de perigo, então usar o preset `balanced` e não `performance`; (3) testar junto com o RSLS (os dois mexem em threads de som). |
| **RSLS** (CF 646146) | `rsls-forge-mc1.20.1-1.2.3.jar`, fileId 9696113, 2026-11-19. Só `minecraft 1.20.1`, MixinExtras em jar-in-jar. O build Forge 1.20.1 só existe desde 2026-07 (1.2.1). Crashes com AmbientSounds (#16, #18) foram em 1.21.6+ e estão fechados (#19). Abertas: **#28 e #33 (música de fundo some)**, #36 (crash com outro mod que mexe no limite de som). Nada documentado com SPR. | **APROVADO COM RESSALVA**: só se o F3 mostrar `Sounds: 247/247` na horda. Testar a música: o TAM usa o SoundEngine do MC e pode cair nas #28/#33; o Ambience Mini usa fonte própria. |
| Adjustable Sound Limit | Só Modrinth. | **REJEITADO** (concordo). |
| **SPR**: `soundphysics.properties` | Chaves e padrões **conferem** com `outdated/1.20.1`. `sound_distance_allowance` tem faixa 1–6 e é aplicado por mixin em `SoundEvent.getRange`, então no SP também afeta o servidor integrado. | **APROVADO**. |
| **SPR**: `sound_rates.properties` | `SoundRateConfig` e `SoundRateManager` existem: a contagem é por ID e zera a cada tick do cliente. | **APROVADO**. Detalhe: acima do limite o som **continua tocando, só sem o processamento do SPR** (não é descartado). |
| **Presence Footsteps** | O enum `EntitySelector` (ALL, PLAYERS_AND_HOSTILES, PLAYERS_ONLY) foi confirmado no jar 1.9.1-beta.1. | **APROVADO**. Detalhe: como quase todo mob do pack é zumbi (hostil), `PLAYERS_AND_HOSTILES` economiza pouco. O que reduz de fato é `maxSteppingEntities` (16–24). |
| **AmbientSounds**: `ambientsounds-client.json` | `scanStepAmount=100` confirmado. | **APROVADO**. |
| "247 + 8 canais" | Correto para OpenAL Soft (255 fontes mono: streaming = min(8, √255) = 8, estáticos = 247). A issue #3 do RSLS mostra o mesmo "255 (247+8)". O aviso "Maximum sound pool size 247 reached" é o texto real. Não há ocorrência nos logs atuais nem em `hordes.log`: não houve horda na sessão. | **Correto**. |

### Fontes de música e SFX

| Fonte | Verificado | Veredito |
|---|---|---|
| **HoliznaCC0** (FMA) | "Grave Yard Magic", "Last Train To Earth" e "The Edge Of Nowhere" (álbum *A Small Town On Pluto*) estão como **CC0 1.0** na página de cada faixa. Cuidado: existe outra "The Edge of Nowhere" (Xylo-Ziko) com licença NC-SA. | **APROVADO** (conferir o artista em cada faixa). |
| **Scott Buckley** | A biblioteca é **CC-BY 4.0** "unless stated otherwise". O formato de crédito foi confirmado (`'Faixa' by Scott Buckley – released under CC-BY 4.0. www.scottbuckley.com.au`). Termos extras do site: não revender isolado, não subir em streaming de música, "must be synchronised with other media". Os nomes das faixas citadas **não foram confirmados** na biblioteca. | **APROVADO COM RESSALVA**: crédito obrigatório (README, changelog e tela ou arquivo de créditos); conferir cada faixa. |
| **OpenGameArt** | **CC0**: EmptyCity (node 6681), Post-Apocalyptic Morning/Afternoon/Night de MintoDog (178490), The World Fell Silent de Tsorthan Grove (177977), Abandoned Planet e Tension (Tsorthan Grove), Ruined City Theme (CleytonKauffman). **CC-BY 4.0**: RUOK Apocalyptic Loops/Tracks. **CC-BY-SA 3.0**: Snow May Never End (evitar, confirmado). | **APROVADO**. |
| **Freesound** | #157463 "Air Raid Siren" (cocaine) é **CC0**. #787788 klankbeeld é **CC-BY 4.0** (crédito obrigatório). **#534672 (wertstahl) hoje dá 404**: a página saiu do ar, então a licença não é verificável. | APROVADO COM RESSALVA: não usar o #534672; usar só sons CC0 ou CC-BY com crédito. |
| Kevin MacLeod / FreePD | Não verificado nesta crítica. | APROVADO COM RESSALVA (conferir a página de cada faixa). |
| Sonniss GDC, Pixabay, RP Project Zomboid Music | — | **REJEITADO** (concordo). |

Sobre redistribuição: CC0 e CC-BY 4.0 permitem incluir os arquivos nos overrides do zip do CF (pasta `ambience_music/` ou RP próprio), desde que haja crédito para o CC-BY. Evitar NC, ND e SA. Manter os arquivos em OGG ou MP3 com bitrate moderado, porque o zip do pack cresce rápido.

## Correções à pesquisa

1. **Exemplo do Ambience Mini está invertido.** A wiki (Music-packs §3.2.4) diz que o schedule é avaliado de cima para baixo **até o primeiro `play`**. Então quem vem **antes** vence, não "quem vem depois". Com `when (@in_game) play explorar;` na primeira linha, a horda e o combate nunca tocariam. A ordem certa é: horda → combate (`$combatant_count >= N`) → noite → explorar, dentro de `when (@in_game) begin ... end`. Para pausar e retomar a faixa base existe `play X priority N` ou `interrupt`.
2. **Ambience Mini aceita MP3, OGG e FLAC** (descrição oficial). Não era "ogg não verificado".
3. **Licença do Ambience Mini**: o `mods.toml` do jar diz "All Rights Reserved" e o Modrinth diz LGPL-3.0. Como o mod é referenciado do CF, isso não importa.
4. **TAM, sincronia de scoreboard**: só para scores **de jogador** e só na mudança (ver tabela). O "cubo de 20 blocos" do combate também exige que o mob esteja **no campo de visão** e agressivo. A pasta dos packs é `.minecraft/trueadaptivemusicpacks/` (constante `MUSIC_PACK_DIR`), o que resolve a pendência.
5. **TAM no CF está um patch atrás** (2.10 contra 2.10.1 no Modrinth).
6. **Music Triggers**: as issues #223 ("Blocked Sound Categories not working") e #213 ("Biome Tag Filter Not Working") estão **abertas** e não têm a ver com a Impossible Library. Só a #227 é da IL e está fechada. A conclusão continua a mesma.
7. **OpenGameArt**: "Abandoned Planet" e "Tension" de Tsorthan Grove são **CC0**, não CC-BY 4.0. O site **não** bloqueou o fetch nesta verificação.
8. **Freesound #534672** está fora do ar (404).
9. **Slug Modrinth do ExtraSounds Next** é `extrasoundsforge`. O CF usa `extrasounds-forge`.
10. **SPR sound_rates**: acima do limite o som **não é descartado**, só deixa de ser processado pelo SPR. Logo, isso não reduz canais, só CPU.
11. **TaCZ Extras**: o jar declara ARR, não GPL-3. A afirmação de "testado só com 1.1.7/1.1.8" está correta.
12. **TaCZ Tweaks**: a pesquisa não disse que ele exige a TaCZ **[1.2.0,1.2.1)**, o que prende o mod a essa linha, nem que tem incompatibilidade registrada com SPR > 1.5.1 (#72).
13. **EnhancedVisuals**: a licença no jar é LGPL-3.0, não LGPL-2.1, sem impacto. A dependência é a CreativeCore 2.12.44 exata do pack, o que obriga a atualizar os dois juntos.
14. **Presence Footsteps**: o ganho de `PLAYERS_AND_HOSTILES` foi superestimado (zumbis são hostis).
15. Todo o resto (fileIds, datas, dependências de Sound Culling, RSLS, Camera Overhaul, ExtraSounds, DCME, Combat Music, Cool Rain, Distant Thunders, Delayed Thunder, Audio Improvements, Drip Sounds, Visuality, Falling Leaves, FPM, Drippy, Better Respawn, DS Rebirth, Euphonium, Ambient Environment, Sirencraft, Murmora e os RPs) **confere** com o CF e o Modrinth.

## Riscos

- **Pool de canais na horda**: é real (250 zumbis, PF, SPR com allowance 4 no SP), mas não foi medido. Ordem recomendada: configs (SPR allowance 2, sound_rates, PF `maxSteppingEntities` 16–24) → Sound Culling com `NEVER_CULL` para `ambientsounds:*`, `tacz:*` e os sons de horda → RSLS só se o F3 ainda mostrar saturação.
- **Concorrência de threads de som**: Sound Culling (que já teve corrida de threads) + RSLS (que tira o processamento da render thread) + SPR + AmbientSounds formam uma combinação não testada por ninguém. Fazer sessão de horda com spark e conferir o log (`Maximum sound pool`, `ConcurrentModification`, NPE em `soundculling`).
- **Música sumindo com o RSLS** (#28 e #33, abertas). Afeta mais o TAM, que usa o SoundEngine do MC, do que o Ambience Mini.
- **Gancho KubeJS**:
  - Ambience Mini: a flag é global. É preciso `create` uma vez (o `create` repetido falha em silêncio) e `update` no início (dia%7==0, 18000) e no fim (24000) da horda.
  - TAM: precisa de score **por jogador** (`@a`) e de reaplicar no login.
  - Nos dois casos, não confirmado em jogo se a flag ou o score chegam ao cliente que entra no meio da horda.
- **TaCZ**: qualquer mod que mude colisão ou perfuração de bala (TaCZ Tweaks, TaCZ Extras) pode quebrar os afixos e poções do Apotheosis Modern Ragnarok. Ficam fora até haver teste dedicado.
- **Camera Overhaul + mira TaCZ**: o pitch dinâmico tira a mira do alvo; configurar antes de distribuir.
- **EnhancedVisuals**: os post-shaders podem dar tela preta com RPs que alterem `shaders/post` ou ao recarregar RPs. Testar com o LAST DAYS (outro worker) e com o Oculus ligado.
- **Projetos pequenos e de um autor só** (Ambience Mini, Sound Culling): risco de abandono. Os dois são opcionais e fáceis de remover.
- **Licenças de áudio**: manter um `CREDITOS_AUDIO.md` (ou uma seção no README) com faixa, autor, licença e URL de cada arquivo. Não incluir nada sem a página da faixa conferida no dia (exemplo: o Freesound #534672 saiu do ar).
