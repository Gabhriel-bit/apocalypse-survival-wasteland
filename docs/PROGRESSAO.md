# Progressão (26.12.5.0): campanha, Projetos, stages, curva até o dia 400

Arquivos:
- `scripts/gen_quests.py` gera o livro (FTB Quests) com IDs determinísticos (sha1 da chave `capítulo/quest`). Rodar: `python -I scripts/gen_quests.py pack/config/ftbquests/quests tools/ids.json`.
- `pack/kubejs/server_scripts/progressao.js`: stages automáticos e drops de Projeto.
- `pack/kubejs/server_scripts/projetos.js`: receitas dos Projetos e gates entre mods.
- `pack/kubejs/startup_scripts/progressao_itens.js`: itens (Projetos e Kits de Armeiro).
- `dificuldade.js`, `tier_mundo.js`, The Hordes e In Control: curva.

Todo o texto das quests está em inglês desde a 26.12.6.1 (`scripts/confere_ingles.py` confere). Os stages são do KubeJS (tags de entidade) e o FTB Quests lê os mesmos
(o provedor padrão do FTB Library também usa tags de entidade), então as tarefas "gamestage" funcionam sem mod extra.

## Atualizar um mundo para a 26.12.7.0 sem perder quests

Até a 26.12.6.1 o FTB Quests sorteava 544 ids do livro, e os sorteados só existem no `config/ftbquests/quests` daquela
instalação. Sem uma cópia dessa pasta, feita **antes** de atualizar, não dá para saber de que quest era cada id do mundo.

1. Feche o jogo ou o servidor e faça backup do mundo.
2. Copie `config/ftbquests/quests` da instalação (no servidor, a do servidor; num mundo local, a da instância) para fora dela.
3. Atualize o pack **sem abrir o mundo**.
4. Confira a conta, na pasta do repositório: `python -I scripts/migra_quests.py --livro-velho CÓPIA --livro-novo pack/config/ftbquests/quests --mundo PASTA_DO_MUNDO`
5. Repita com `--grava`. O progresso original fica em `<mundo>/ftbquests-antes`; para desfazer, ponha essa pasta de volta como `ftbquests`.

Uma vez por mundo: a segunda vez é recusada. Sem a migração o mundo abre normalmente, mas parte das quests concluídas volta
ao começo e algumas recompensas podem ser pegas de novo.

## Capítulos

| # | Capítulo | Quests (opcionais) | Horas estimadas | Conclusão |
|---|---|---|---|---|
| 0 | Dia Zero | 19 (2) | 4–6 | `cap0_ok` (sobreviver à 1ª horda) |
| 1 | Catadores (paralelo) | 17 (3) | 8–12 | — |
| 2 | Engrenagens (Create) | 32 (4) | 17–22 | `cap2_ok` (armas T1) |
| 3 | Aço e Petróleo (TFMG) | 23 (4) | 16–20 | `cap3_ok` (armas T2) |
| 4 | Estradas Mortas (paralelo) | 6 (1) | 3–5 | — |
| 5 | Engenharia de Guerra (IE) | 24 (3) | 15–19 | `cap5_ok` (armas T3) |
| 6 | Fortaleza (paralelo, o jogo todo) | 37 (9) | 10–14 ativas | — |
| 7 | Laboratório (Mekanism) | 35 (10) | 22–28 | `cap7_ok` |
| 8 | A Rede (AE2) | 25 (3) | 15–19 | `cap8_ok` |
| 9 | Projeto Lázaro | 18 (3) | 11–19 | `cap9_ok` (coordenadas do Laboratório Zero) |
| 10 | Paciente Zero | 11 (1) | 13–21 | `cap10_ok` (O Último Amanhecer) |
| — | Manual de sobrevivência (Referência) | 8 | — | — |
| | **Total** | **255** | **133–185 h** | |

As horas assumem um jogador (ou dupla) que automatiza de verdade. O capítulo 6 tem marcos de dia (14 … 400) que
só fecham com o tempo: com dia de 20 min, o dia 400 é ~133 h de mundo, que bate com o fim do capítulo 8.
Na proposta eram ~25 quests a mais por capítulo; ficou mais enxuto (marcos, não cada máquina), e as horas
baixaram ~10% nos capítulos 1, 2, 3, 5 e 8. Os gates da C.3 (26.12.5.0, `feature/boss-final`) somam ~1–2 h nos
capítulos 2 (Mechanical Crafter, Brass Casing), 4 (peças do TFMG nos veículos), 5 (Projeto da escavadeira) e 8
(processadores para 64k/256k).

Ajustes aprovados depois da primeira conta (131–180 h): Painel de Amostras com 2 de cada amostra (+2–4 h no 9),
Síntese da Cura com 128 doses (+2–3 h no 10) e Laboratório Zero a 3.500–4.000 blocos (+1–2 h no 10).

Capítulos 9 e 10, chefe, Último Amanhecer e NG+: `docs/LAZARO.md`.

Mudar de 26.12.4 para 26.12.5 **zera o progresso das quests** (os capítulos antigos manual/create/tfmg/
immersive_engineering/mekanism_ae2 foram trocados por estes).

## Progresso em grupo (`equipe_progresso.js`)

O FTB Quests guarda o livro por equipe. O script cobre o que ele não faz sozinho:

| Situação | O que acontece |
|---|---|
| Criar um grupo | O grupo começa com o livro de quem criou |
| Entrar num grupo | O grupo mantém o próprio ritmo: o livro de quem entra não é somado e fica guardado inteiro. Prêmio que a pessoa já pegou não pode ser pego de novo |
| Entrar tarde | Vê tudo o que o grupo já fez, pode pegar os prêmios e recebe os stages `capN_ok`, que liberam os Projetos |
| Sair, ser expulso (até desconectado) ou o grupo acabar | Fica com o próprio livro mais tudo o que o grupo fez |
| Unir dois grupos | O FTB Teams recusa: cada pessoa sai antes, sem perder nada |

Os stages `capN_ok` chegam sozinhos a cada membro, sem precisar clicar no prêmio.
Testes: `testes/unit/equipe.test.js` e as suítes `equipes_hoje` e `equipes_regras` no servidor.

## Field Tablet (`tablet_campo.js`, `apoc_tela.js`)

Item `kubejs:field_tablet`: cada jogador ganha um ao entrar pela primeira vez (também em mundos existentes) e pode fabricar outro. Clique direito abre a tela.

- **Now:** um objetivo só. É a quest fixada no livro ou, sem isso, a próxima que dá para fazer no caminho até a que fecha o capítulo.
  O botão abre o livro inteiro.
- **Story:** os onze capítulos, com as mesmas contas do livro e um texto curto para cada um já concluído.
- **Crew:** quem está no grupo, com distância e direção. Só aparece quem também tem um tablet (tag `kubejs:radios`).
- Quem entrou num grupo há menos de três dias vê primeiro um resumo do que já foi feito.

O FTB Quests continua sendo o motor: o tablet só lê o livro e não guarda progresso. Textos em `assets/apocalypse_tablet/lang`.
Se existir `global.mapaAbrir`, aparece a aba Map; se existir `global.suciedadDibuja`, a tela ganha a sujeira do jogador.
Testes: `testes/unit/tablet.test.js` e a suíte `tablet` no servidor.

## Disparos ao longe (`disparos_infectados.js`)

Quando soa um disparo longe, até 6 infectados da rua, os mais próximos dele e a 96 blocos ou menos, caminham até lá por 60 segundos no máximo.
Se veem um jogador no caminho, perseguem-no como sempre. Não nasce nenhum, e atrai no máximo um disparo a cada 20 minutos.
Não vão os dos prédios infestados, os chefes nem os que têm nome, e em noite de horda não vai ninguém. Os números estão no alto do script.

## Stages automáticos (`progressao.js`)

Verificados ao entrar no mundo e a cada 2 s.

Testados no servidor de teste (script só de teste, 108 verificações, 0 falhas): receitas com Projeto na bancada e no
padrão do AE2 (planner + Molecular Assembler devolvem o Projeto), receitas originais removidas, kit nas armas T2–T4,
stages KubeJS ↔ FTB Quests, prédios, dias, expedição, cidade, painéis de rádio, elite, miniboss, boss, tier.

| Stage | Como |
|---|---|
| `predios_1/5/15/30` | placar `apoc_predios` do Lost Souls (prédios assombrados limpos). Cada prédio novo: 30% de chance de Projeto |
| `cidade` | jogador num chunk de cidade do Lost Cities (API `LostCities.lostCitiesImp`) |
| `expedicao_1000/2000` | distância horizontal até o spawn do mundo |
| `dia_7/8/14/28/49/70/100/150/200/300/400` | dia do mundo |
| `torre_1`, `torre_3` | clicar em 1 / 3 painéis de rádio (`radiotowers:radio_panel`) diferentes que vieram com a torre (painel colocado por jogador não conta) |
| `airdrop_1` | um airdrop do Radio Towers nasce a até 160 blocos |
| `projeto_1` | ter qualquer Projeto (`#kubejs:projetos`) no inventário (quest "Planta técnica") |
| `aviao` | montado numa aeronave `immersive_aircraft:` (o stage `veiculo` saiu com o Immersive Vehicles na 26.12.5.1) |
| `elite_t1..t5` | matar elite do Champions (tier N dá todos até N) |
| `apoth_afixado` | matar mob com item afixado do Apotheosis |
| `apoth_miniboss` | matar miniboss do Apotheosis (35% de Projeto) |
| `apoth_boss` | matar boss do Apotheosis (Projeto garantido; também dá os dois de cima) |
| `cap0/2/3/5/7/8_ok` | recompensa da quest final do capítulo |
| `lazaro_liberado` | `cap7_ok` + `cap8_ok` |
| `escavadeira` | montar a Escavadeira do IE com o Projeto: Escavadeira no inventário (`lazaro_eventos.js`) |
| `amostra_*` | primeira amostra de tecido de cada classe (`lazaro.js`) |
| `vacina_usada`, `cura_usada` | usar uma Vacina Protótipo / Cura Definitiva |
| `lab_sinal` → `lab_coordenadas` | recompensa da quest Triangulação → bússola + coordenadas do Laboratório Zero |
| `lab_chegou`, `lab_arena`, `paciente_zero` | chegar a 48 blocos do laboratório, entrar na arena, matar o chefe |
| `amanhecer_inicio/1/2/3/ok`, `imune_permanente` | O Último Amanhecer |
| `ng_plus` | ligar o NG+ com o Protocolo Tier 6 |
| `cap9_ok`, `cap10_ok` | quests finais dos capítulos 9 e 10 |

### Chefes e cenas

Nenhum chefe nem minichefe nasce enquanto alguém vê uma cena nem nos 3 minutos seguintes, no servidor inteiro (`chefes_apos_cena.js`).
Contam todas as cenas: a chegada, The Last Watch, o despertar junto ao rádio depois de morrer, The Roster e The Tone.

### Apotheosis no Overworld

A regra `onjoin` do In Control só deixa zumbis/mutantes no Overworld. Dos bosses do Apotheosis 7.4.8 no Overworld
só zumbi e husk passavam; esqueleto, stray, vindicator e bruxa e os minibosses (craig, honeyed_archer,
undead_knight) nasciam e eram negados. Agora (`pack/kubejs/data/apotheosis/`):
- os não-zumbis estão na dimensão `apocalypse:desligado` (não existe, não sorteiam);
- dois minibosses novos de zumbi: **Carniceiro** (zumbi, husk, aldeão zumbi, zombie_player; 1%, ≥16 de vida) e
  **Alfa Mutante** (brute, spitter, split head, undead miner; 2%, ≥24 de vida).

As quests de boss/miniboss/elite pedem os stages, não um tipo de mob.

Os nomes dos chefes saem de `pack/config/apotheosis/names.cfg`: gente de Larkin ("Coach Whitaker the Quiet"), sem as piadas de fábrica
e sem repetir ninguém da história. Só muda o nome; quem já nasceu conserva o seu. O nome é o mesmo nos três idiomas, porque o servidor o guarda no mob.

### Montarias do Improved Mobs

Desligadas: `Phantom Chance` e `Guardian Chance` em 0 (`pack/config/improvedmobs/common.toml`). De fábrica, metade dos infectados
que não chegavam ao jogador chamava um Phantom para voar ou um Guardian para nadar.

## Projetos (blueprints)

Itens `kubejs:projeto_*` (até 16 por pilha). Na receita o Projeto é **catalisador**: volta inteiro
(`keepIngredient`). Também em autocraft do AE2: o padrão de crafting usa o resto da própria receita
(o planner conta o Projeto como resto e o Molecular Assembler devolve ele para a rede, como balde vazio).

| Projeto | Libera | Quest que dá (garantido) | Entra no sorteio a partir de |
|---|---|---|---|
| Armas T2 | Kit de Armeiro T2 (×2) | Engrenagens: Armas tier 1 | início |
| Refinaria | Controlador da Torre de Destilação (TFMG) | Aço e Petróleo: Petróleo cru | início |
| Alto-Forno | Tijolo de Alto-Forno Reforçado (IE, ×3) | Aço e Petróleo: Armas tier 2 | `cap2_ok` |
| Armas T3 | Kit de Armeiro T3 (×2) | Aço e Petróleo: Armas tier 2 | `cap3_ok` |
| Mekanism | Infusor Metalúrgico | Engenharia de Guerra: Armas tier 3 | `cap3_ok` |
| Armas T4 | Kit de Armeiro T4 | Laboratório: Liga reforçada | `cap5_ok` |
| Rede ME | Controlador ME | Laboratório: Liga reforçada | `cap5_ok` |
| Escavadeira | montar a Escavadeira do IE (o Projeto fica no inventário, não é gasto) | Engenharia de Guerra: Sondagem | `cap3_ok` |
| Torre | Monitoring Tower (26.12.6.0, `docs/TORRE.md`) | Fortaleza: Tower blueprint | `cap2_ok` |

Rotas para ninguém travar:
1. **Quest**: cada Projeto é recompensa garantida de uma quest anterior à que pede o item.
2. **Redesenho**: livro e pena no centro + materiais do próprio tier (receita `apocalypse:projetos/redesenho_*`).
3. **Cópia**: Projeto + 6 papéis + tinta + lápis → 2 Projetos.
4. **Sorte**: prédio limpo 30%, miniboss 35%, boss 100%, airdrop (12% de pool), tabela "Projetos" das quests.
   O sorteio pesa 3× os Projetos que o jogador ainda não ganhou.

Kit de Armeiro: cada arma T2/T3/T4 da Gun Smith Table pede 1 kit do tier (108 armas; T1 não pede).
A mesa consome todos os materiais, por isso o Projeto vai no kit e não na arma.

## Gates entre mods (sem Projeto)

- Carcaça de Aço do Mekanism pede componente de aço do IE.
- Inscriber do AE2 pede liga reforçada do Mekanism.
- Controlador ME pede circuito avançado (`#forge:circuits/advanced`).
- Fábricas e instaladores Elite/Ultimate do Mekanism pedem 2 Núcleos Mutantes (no lugar do ouro/diamante;
  a fábrica mantém o conteúdo, receita `mekanism:mek_data`).
- **Iron Furnaces** (26.12.6.0, `iron_furnaces.js`): cobre, ferro, prata, ouro e esmeralda com a receita do mod;
  diamante pede aço (capítulo 3), obsidiana o componente de aço do IE (5), cristal a liga infundida e netherite a liga
  reforçada do Mekanism (7). Augments: Speed = mecanismo de precisão, Generator = dínamo do IE, Factory = Carcaça de
  Aço do Mekanism. Os Upgrades (trocam o forno já colocado) pedem as mesmas peças. O Rainbow Furnace saiu do pack.
- Água purificada do LSO no misturador do Create (água + garrafa + carvão vegetal), para a quest "Água automática".

Da proposta C.3 (26.12.5.0, `projetos.js`):
- **Aviões**: o motor do Immersive Aircraft pede vela do TFMG, 2 lingotes de ferro fundido, caldeira, alto-forno e 2 pistões.
- **Create**: Mechanical Crafter = 2 tubos de elétrons + mecanismo de precisão + Brass Casing + bancada → 2;
  Brass Casing pede chapa de latão (no lugar do lingote) na aplicação em tronco/madeira descascados.
- **AE2**: componentes de 64k e 256k pedem 2 processadores de cálculo + 2 de engenharia.
- **IE**: a Escavadeira só forma com o Projeto: Escavadeira no inventário (evento de formação de multibloco).
Testados no servidor (`zz_teste_lazaro.js`): receitas novas batem, originais removidas, peças do TFMG/IE/AE2 têm
receita, escavadeira cancelada sem Projeto e liberada com ele, crusher não afetado.

## Curva de dificuldade (`dificuldade.js`)

Degraus de 10 dias. Até o dia 150: +10% vida, +5% dano, +0,5 armadura por degrau. Do 150 ao 400:
+4% vida, +2% dano, +0,18 armadura por degrau. Teto no dia 400.

| Dia | Vida | Dano | Armadura | Elite: chance | Tiers 1/2/3/4/5 (%) |
|---|---|---|---|---|---|
| 0 | +0% | +0% | +0 | 1% | 100/0/0/0/0 |
| 30 | +30% | +15% | +1,5 | 8% | 75/25/0/0/0 |
| 60 | +60% | +30% | +3 | 12% | 55/30/15/0/0 |
| 100 | +100% | +50% | +5 | 16% (dia 90) | 45/30/17/8/0 |
| 150 | +150% | +75% | +7,5 | 20% (dia 120) | 40/28/18/10/4 |
| 200 | +170% | +85% | +8,4 | 25% | 30/27/22/14/7 |
| 300 | +210% | +105% | +10,2 | 30% | 25/25/24/16/10 |
| 400 | +250% | +125% | +12 | 30% | 25/25/24/16/10 |

Antes (até 26.12.4) o teto era o dia 150 (+150% / +75% / +7,5).

**Piso por capítulo** (`DIF_PISO_CAPITULO`): o dia usado na curva é `max(dia do mundo, piso)`, pelo maior capítulo
concluído no mundo (`apoc_cap_mundo`): cap. 2 = dia 20, 3 = 40, 5 = 80, 7 = 130, 8 = 170, 9 = 200, 10 = 250.
Quem corre na tecnologia não enfrenta zumbis de dia 30 com armas T4. O HUD mostra o bônus com o piso.

**NG+ (tier 6)**: ligado pelo Protocolo Tier 6 (recompensa do Último Amanhecer). Soma +40% de vida, +20% de dano e
+3 de armadura em cima da curva; elites em 40% (tiers 10/20/25/25/20%). Fica em `apoc_ng_plus` e não desliga.

### The Hordes (`tamanho_por_dia.json`, `tables/default.json`)

Tamanho: 20 no dia 0, +8 a cada 7 dias até 156 (dia 118); depois +4 a cada 7 dias: 160 (125), 200 (195),
260 (300), **300 no dia 370** (teto).
Composição nova: a partir do dia 200 rotten_mutant, mutant_brute, mutant_zombie (Mutant Monsters) e Immortal;
a partir do dia 300 mutant_zombie e mutant_brute do Mutants Zombies e Dead Beard.

### In Control (`phases.json`, `spawner.json`)

Fases novas `apoc_dia120` e `apoc_dia200`:
- dia 120+: brute, rotten mutant, spitter, blister e zombie_player à noite (0,12/s, até 24, 8 por jogador);
- dia 200+: mutantes grandes e Immortal (0,04/s, até 6, 2 por jogador). Teto de hostis 190.

O Zombie Brute só nasce fora da horda desde o dia 21, o mesmo dia em que entra nela (`spawn.json`; o In Control nega
enquanto o dia é menor que `maxdaycount`).

### Armas dos infectados (`armas_dos_infectados.js`)

Quem sai armado continua sendo decidido pelo Improved Mobs (metade dos infectados) e, nos prédios infestados, também pelo
Lost Souls. O script troca só o que eles levam, na rua e nos prédios, conforme o dia. Em % dos armados:

| Desde o dia | Na mão | Dano que a arma soma, em média |
|---|---|---|
| 0 | nada (o Undead Miner conserva a picareta) | — |
| 2 | pá de madeira 25, pá de pedra 30, pé de cabra 30, machado de madeira 15 | 3,2 |
| 10 | pá de pedra 20, pé de cabra 30, machado de madeira 15, machado de pedra 10, pá de ferro 15, picareta de ferro 10 | 4,2 |
| 21 | pé de cabra 25, machado de pedra 15, pá de ferro 20, picareta de ferro 10, faca 15, machado de ferro 15 | 5,3 |
| 42 | pé de cabra 15, pá de ferro 15, picareta de ferro 5, faca 25, machado de ferro 35, pá de diamante 5 | 5,8 |
| 70 | pé de cabra 10, pá de ferro 15, faca 25, machado de ferro 35, pá de diamante 8, machado de diamante 7 | 6,1 |
| 120 | pé de cabra 8, pá de ferro 10, faca 25, machado de ferro 30, pá de diamante 9, machado de diamante 14, pá de netherite 4 | 6,3 |
| 200 | pé de cabra 5, pá de ferro 10, faca 20, machado de ferro 25, pá de diamante 10, machado de diamante 20, pá de netherite 5, machado de netherite 5 | 6,5 |

Antes, o Improved Mobs somava uns 6 em todos os dias, com espadas de diamante e machados de netherite desde o dia 0. Arco,
besta, tridente, dinamite e poções também saíram: o infectado só bate de perto. Na outra mão pode levar escudo; o balde de lava
e o isqueiro saíram. A tabela fica no alto do script (`ARM_DIAS`).
Não se troca o que o infectado recolheu do chão, o que leva um jogador transformado nem, desde o dia 2, a arma dos minibosses
do Apotheosis.

### Primeiro encontro (`primeiro_encontro.js`)

Uma vez por jogador em cada mundo: o primeiro infectado que o persegue a até 7 blocos rosna, e por um segundo nenhum infectado
o fere. Um golpe que chegue antes do rosnado não conta. Fica guardado em `apoc_primeiro` (persistentData do servidor).

## Tier do mundo (`tier_mundo.js`)

`tier = max(tier pelo dia, tier pelo progresso)`.

| Tier | Nome | Sorte | Pelo dia | Pelo progresso (maior capítulo concluído no mundo) |
|---|---|---|---|---|
| 1 | Refúgio | +0 | 0 | — |
| 2 | Fronteira | +2 | 30 | cap. 3 (armas T2) |
| 3 | Ascensão | +4 | 90 | cap. 5 (armas T3) |
| 4 | Cume | +6 | 180 | cap. 7 (Mekanism) |
| 5 | Pináculo | +8 | 300 | cap. 8 (AE2) |
| 6 | Abismo | +10 | — | NG+ ligado (Protocolo Tier 6) |

O progresso do mundo fica em `apoc_cap_mundo` (persistentData do servidor) e nunca desce. Antes o tier subia a
cada 7 dias (tier 5 no dia 28); em mundos antigos o tier pode **cair** ao atualizar até alguém concluir capítulos.
