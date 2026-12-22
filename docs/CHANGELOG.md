# Changelog — Apocalypse Survival

## 26.12.2.0 (21/12/2026)

### Mods
Adicionados (CurseForge, Forge 1.20.1):
- **Apotheosis Modern Ragnarok: Zero** 8.0.1 (ponte Apotheosis ↔ TaCZ).
- **[TACZ Addons] Daffa's Arsenal** 4.0.0: gun pack com 58 armas, 7 munições e 13 acessórios, todos com receita na Gun Smith Table.
- **[TACZ] LesRaisins Tactical Equipements** 0.4.4: armas brancas, granadas (frag, flash, fumaça, molotov), escudo e consumíveis médicos, também na Gun Smith Table. Tem integração opcional com o AMR.
- **Mutants and Zombies** 2.1.0 + **Advanced Wall Climber API** 1.0.3 (dependência): crawler, blister, split head, spitter, zombie brute, rotten mutant, mutant zombie e mutant brute.
- **Default Options** 18.0.5 + **Balm** 7.3.44 (dependência): teclas padrão do pack.

Removidos:
- **Born in Chaos** (só tinha mobs fora do tema).
- **GeckoLib**: só o Born in Chaos usava; nenhum outro jar referencia `software/bernie/geckolib`.

### Apotheosis nas balas
O AMR cria as categorias de loot `shotgun`, `full_auto`, `semi_auto` e `bolt_action` para as armas TaCZ (inclusive as do Daffa's Arsenal). Com isso as armas:
- recebem raridade, afixos e sockets;
- podem ser reforjadas na Reforging Table e encantadas;
- aceitam gemas via Sigilo de Socketing.

O que **funciona** nas balas:
- Crítico do Apothic Attributes (chance e dano).
- Roubo de vida e overheal.
- Dano de fogo e de gelo.
- Perfuração de armadura.
- Afixos de arma do AMR:
  - armor pierce, adrenalinic, large capacity, lightweight, eldritch, studious, armor squash, frugality, head explode, magical shot;
  - os por categoria: bleeding, grievous, sundering, crit, fire, cold, life steal.
- Bônus de arma injetados nas gemas existentes (ballast, brawlers, breach, combatant, guardian, lightning, lunar, samurai, slipstream, solar, tyrannical, warlord, earth, royalty, blood lord) e as gemas próprias do AMR.
- **Novo nesta versão:** o atributo `attributeslib:projectile_damage` (Dano de projétil) multiplica o dano base de cada tiro. O AMR não fazia isso; a ponte é `kubejs/startup_scripts/armas_eventos.js`, no evento `EntityHurtByGunEvent$Pre`.

O que **não funciona**:
- Velocidade de flecha e tempo de puxar do arco: não existem em arma de fogo.
- Os afixos `clip_expansion` e `magnum` do AMR 8.0.1. Os JSON usam tipos que o próprio AMR não registra (`ammo_capacity`, `damage_bonus`); o log mostra "Failed parsing affixes" para esses dois e os outros 108 afixos carregam. É bug do mod, não do pack.

`config/apotheosis_modern_ragnarok-common.toml` desliga a injeção de armas prontas em baús e na arqueologia, porque furaria os tiers. Armas com afixo vêm de fabricar e reforjar.

### Poções nas balas (revestimento)
Não existe addon para isso. Munição TaCZ não guarda NBT (o carregador só conta balas), então o efeito vai na arma:
- **Arma TaCZ + poção** (comum, splash ou persistente) na bancada devolve a mesma arma, com todos os acessórios, "revestida" com 12 tiros. A lore mostra o efeito e os tiros restantes.
- Cada acerto aplica o efeito da poção no alvo:
  - efeitos com duração: duração da poção ÷ 8, entre 2 s e 10 s, mesmo nível;
  - efeitos instantâneos: meia potência.
- Escopeta gasta uma carga por bala que acerta. Cada poção custa uma garrafa.
- Zumbis são mortos-vivos: **Cura instantânea fere** e Dano instantâneo cura.
- A receita é `apocalypse:revestimento/*` e o efeito fica em `startup_scripts/armas_eventos.js` (`EntityHurtByGunEvent$Post`).

### Tiers das armas
`scripts/gen_tiers.py` lê as receitas originais dentro dos jars e gera `kubejs/server_scripts/tiers_armas.js`. São 128 armas e 29 acessórios, cada um com uma receita `apocalypse:tier/...`, e a receita original é removida. A tabela completa está em `docs/TIERS.md`.

| Tier | Armas | Materiais (porte P1; P2/P3 multiplicam a parte de metal) |
|---|---|---|
| T1 (20) | pistolas, revólveres simples, escopetas de bomba e de cano duplo, lever-action | 8 lingotes de ferro, 2 chapas de latão, 2 ligas de andesito |
| T2 (54) | submetralhadoras, fuzis de assalto (5.56, 5.45, 7.62x39, .300 BLK…) | 6 lingotes de aço, 2 chapas de latão, mecanismo de precisão, mecanismo de aço (TFMG) |
| T3 (39) | fuzis de batalha e DMRs (.308, .30-06), snipers de ferrolho, escopetas automáticas, magnums, lança-granadas, metralhadoras leves | placas e lingotes de aço, componentes de aço e eletrônico do IE, cano de arma do IE, mecanismo de aço |
| T4 (15) | snipers .338/.50, metralhadoras .308/.338, minigun, RPG, pistolas .500 do Daffa | placas de aço, componentes de aço e canos do IE, liga reforçada e circuito avançado do Mekanism, **Núcleo Mutante** |

Acessórios fortes:
- Miras de 4× a 6×: placa de aço + componente eletrônico do IE.
- Supressores: aço + componente de aço do IE.
- Miras de 8× ou mais e a térmica: liga infundida, circuito avançado, componente eletrônico avançado e **Núcleo Mutante**.

As ópticas originais (vidro, ametista, glowstone, redstone) continuam na receita. Variantes feitas a partir de outra arma (upgrade) pagam metade do tier.

**Núcleo Mutante** (`kubejs:nucleo_mutante`, item novo):
- Cai sempre de Mutant Zombie (dos dois mods), Mutant Brute (2), Immortal e Dead Beard (2).
- Chance de 60% no Rotten Mutant e de 25% no Zombie Brute.
- Chance de 3% em qualquer zumbi morto por jogador numa noite de horda.

Munição pesada que agora exige aço: .308, .338 e .50 BMG (já exigiam), mais .500 Magnum e .500 do Daffa's Arsenal.

FTB Quests: cada capítulo ganhou a quest do seu tier.
- Create: arma T1.
- TFMG: mecanismo de aço (T2).
- IE: cano de arma (T3).
- Mekanism: liga reforçada e Núcleo Mutante (T4).

### Mobs: só zumbis e mutantes
`config/incontrol/spawn.json` vale no Overworld e no `lostcities:lostcity`; Nether e End ficam vanilla. As regras são avaliadas em ordem:
1. Mutantes grandes, Immortal e Dead Beard: proibidos até o dia 20 (`maxdaycount: 20`).
2. Zumbis liberados (spawn normal):
   - vanilla: zombie, zombie villager, husk, drowned, zombie horse, zombified piglin, zoglin;
   - The Hordes: zombie/drowned/husk player;
   - Rotten Creatures: burned, frostbitten, swampy, undead miner, mummy, zombie lackey, zap, immortal, dead beard;
   - todos os Mutants and Zombies;
   - mutant zombie e mutant zombie villager do Mutant Monsters.
3. Qualquer outro hostil é negado: esqueleto, aranha, creeper, bruxa, enderman, slime, guardião, pillager, phantom, os minions do Rotten Creatures (scarab, skeleton lackey, hunter wolf, glacial hunter) etc. Spawners de dungeon também ficam inertes.

Outros ajustes:
- Gamerules `doInsomnia false` (sem phantoms) e `doPatrolSpawning false`, aplicadas pelo KubeJS ao carregar o mundo.
- `config/mutantmonsters-common.toml`: peso 0 para mutant creeper, enderman e skeleton (em todas as dimensões); mutant zombie mantido.
- `defaultconfigs/mutantszombies-server.toml`: mutant zombie 14→4, rotten mutant 12→4, mutant brute 5→2 (spawn natural).
- Improved Mobs: entradas do Born in Chaos removidas. Champions continua igual (afixos em qualquer hostil).
- Drops que vinham de mobs removidos:
  - fio, slime, pólvora e osso já tinham receitas no Create, IE e Mekanism;
  - olho de aranha ganhou mistura no Create (carne podre + cogumelo vermelho + açúcar);
  - pérola do End continua vindo dos endermen do Nether e do End.

Tabelas do The Hordes: `default`, `mixed_mobs`, `skeletons` e `illagers` têm a mesma tabela só de zumbis; `drowned` tem drowned e drowned player. A escala por dia (7–14, 21–35, 42–63, 70+) continua no `hordes-common.toml`.

| Dias | Entram na horda |
|---|---|
| 0+ | zombie, husk, zombie villager, swampy, burned, frostbitten, mummy, zombie lackey |
| 21+ | zombie player, undead miner, zap, crawler, blister, split head, spitter, zombie brute |
| 42+ | rotten mutant, mutant zombie (dos dois mods), mais zombie brute; o zombie vanilla perde peso |
| 70+ | mutant brute, immortal, dead beard |

### HUD
- **Minimapa do Xaero no canto superior direito**: `config/xaerohud.txt` usa o mesmo posicionamento do preset "top right" do Xaero.
- **Contador de dias logo abaixo do minimapa, à direita**: o Day Count só aceita coordenadas absolutas e não tem âncora à direita. Por isso o overlay dele foi desligado (`dayCountEnabled = false`) e o "Dia N" é desenhado pelo Painter do KubeJS (`hud_dias.js`), alinhado à direita, em `y = 0,30 × altura da tela`.
- Premissa: minimapa com tamanho e escala automáticos (padrão do Xaero). Pelo código do Xaero, a altura do minimapa é cerca de 0,24 × a altura da tela em qualquer escala de GUI (2, 3 ou auto), e as linhas de coordenadas somam cerca de 0,04. Quem aumentar o minimapa nas opções do Xaero pode ver o contador encostar nele.
- O sidebar com "Dia X / Próxima horda" continua igual.

### Teclas
As teclas vão pelo **Default Options** (`config/defaultoptions/keybindings.txt`) e não por um `options.txt` nas overrides:
- O Default Options muda a tecla *padrão*: "Redefinir" volta para a tecla do pack.
- Só reconfigura quem ainda está na tecla original. Um `options.txt` nas overrides apagaria as teclas e opções do jogador a cada atualização.

Conflitos encontrados lendo as teclas padrão nos jars de todos os mods, e as correções:

| Tecla | Conflito | Correção |
|---|---|---|
| R | recarregar (TaCZ) × recarregar shaders (Oculus) × desmontar (Immersive Aircraft) | Oculus → **F6**; desmontar aeronave → X |
| O | interagir (TaCZ) × seleção de shaders (Oculus) | Oculus → **F7** |
| B | mochila (Sophisticated Backpacks) × novo waypoint (Xaero) × modo das botas (Mekanism) × boost (Immersive Aircraft) × botão (TFMG) | waypoint → J; botas → Ctrl+B; boost → Caps Lock; TFMG → seta → |
| G | modo de tiro (TaCZ) × Curios × modo do peito (Mekanism) | Curios → Alt+G; peito → Ctrl+G |
| H | inspecionar (TaCZ) × saúde do corpo (LSO) × HUD (Mekanism) | LSO → Alt+H; HUD → Ctrl+H |
| V | corpo a corpo (TaCZ) × modo do capacete (Mekanism) × marcha + (TFMG) | capacete → Ctrl+V; marcha + → seta ↑ |
| C | rastejar (TaCZ) × salvar barra (vanilla) × interação da mochila × modo da carreta (CBC) × marcha − (TFMG) | barras salvas vanilla (só criativo) sem tecla; mochila → Alt+C; CBC → Alt+V; marcha − → seta ↓ |
| Z | acessórios/refit (TaCZ) × ampliar minimapa (Xaero) | Xaero → Ctrl+Z |
| U | waypoints (Xaero) × histórico de mortes (Corpse) | Corpse → Alt+U |
| I | depurar mob (In Control) × ligar motor (TFMG) | In Control sem tecla |
| J | pernas (Mekanism) | pernas → Ctrl+J (J fica para o waypoint do Xaero) |

Ficam como estão:
- O zoom e o corpo a corpo do TaCZ, ambos no V, são do próprio TaCZ (zoom só mirando).
- As teclas da câmera do SecurityCraft só valem dentro da câmera.
- O S do ímã do IE e o W/S/Space do Immersive Aircraft acompanham o movimento, por design desses mods.
- Ultimine (`` ` ``), Xaero (Y, M, U), JEI e Jade (teclado numérico) não conflitavam.

### Teste de servidor
Forge 47.4.32, Java 21, mundo novo:
- Subiu até "Done" (17,2 s), sem crash.
- KubeJS: 2/2 scripts de startup e 7/7 de servidor, 0 erros.
- In Control leu o `spawn.json` sem erro.
- `/summon` funcionou com todos os IDs usados nas regras e tabelas: Mutants and Zombies (8), Rotten Creatures (9), `mutantmonsters:mutant_zombie` e `hordes:zombie_player`, `drowned_player`, `husk_player`.
  - Os outros zumbis do The Hordes (pillager, vindicator etc.) não existem como entidade e ficaram fora das tabelas.
- Receitas: 157 `apocalypse:tier/*` carregadas e as originais removidas; os revestimentos, as 5 munições de aço e o olho de aranha também carregaram.
- Gamerules confirmadas. TPS 20 e 3,0 GB de 6 GB.
- Erros no log que já existiam antes desta versão: tag `forge:buckets/sulfuric_acid` do TFMG e receita `large_gunpowder_recipe_2` do Create: TaCZ Automation (JSON malformado no mod).
- Não testado (precisa de cliente/jogador): o efeito das poções e do Dano de projétil nos tiros, a posição visual do HUD e as teclas na tela de controles.

## 26.12.1.0 (21/12/2026)

Adicionados (CurseForge, Forge 1.20.1):
- **FTB Ultimine** 2001.1.8, usando o FTB Library e o Architectury que já estavam no pack. Tecla padrão mantida (`` ` ``). `defaultconfigs/ftbultimine/ftbultimine-server.snbt`: `max_blocks = 64` e `exhaustion_per_block = 20` (custo de fome ligado).
- **Controlling** 12.0.2 + **Searchables** 1.0.3 (dependência obrigatória), ambos só no cliente. A tela de atalhos ganha busca, filtro de conflitos e atalhos sem tecla.
- **Tree Harvester** 11.2 + **Collective** 9.7 (Serilum), para cortar a árvore inteira. Config em `config/serilum/treeharvester.json`:
  - quebrar um tronco com machado derruba a árvore inteira (`treeHarvestWithoutCrouching = true`); agachado quebra só um tronco;
  - `automaticallyFindBottomBlock = true`: a árvore cai mesmo cortando pelo meio;
  - folhas somem logo depois (`enableFastLeafDecay`, `amountOfLeavesBrokenPerTick = 16`, o máximo do mod) e soltam os drops normais de decaimento (mudas, gravetos, maçãs);
  - a muda é replantada no lugar do tronco de baixo (`replaceSaplingOnTreeHarvest = true`);
  - continuam os padrões: exige machado, gasta durabilidade e fome por tronco, não quebra o machado e ignora árvores feitas por jogador.
  - `config/serilum/collective.json`: verificador de atualização desligado.
- FTB Ultimine × Tree Harvester: `kubejs/server_scripts/tags.js` coloca `#minecraft:logs` em `ftbultimine:excluded_blocks`. Troncos nunca são ultiminados e o corte de árvore fica só com o Tree Harvester, com ou sem a tecla do Ultimine. Para o resto (minério, pedra, terra) o Ultimine funciona normalmente.

Por que Tree Harvester e não FallingTree: o FallingTree 4.3.6 (1.20.1) derruba a árvore e quebra folhas, mas não tem opção de replantar a muda (exigiria outro mod). O Tree Harvester faz as três coisas sozinho; só depende do Collective, que é uma lib.

Teste de servidor: subiu até "Done" (15,2 s; carga total 38,8 s), sem crash, KubeJS sem erros, configs do Tree Harvester e do Ultimine carregadas sem reset. `execute if block` confirmou `oak_log` em `#ftbultimine:excluded_blocks` e pedra fora. TPS 20 e 1,4 GB de 6 GB com o servidor ocioso. O corte da árvore em si não foi testado em jogo (precisa de jogador).

## 26.12.0.0 (21/12/2026)

Primeira release. Ver `docs/RELATORIO-26.12.0.0.md`.
