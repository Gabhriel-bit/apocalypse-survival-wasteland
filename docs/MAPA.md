# Mapa, zonas de risco e estruturas (item 231, fase A — 26.12.5.1)

Proposta completa em `docs/proposta-item231-mapa-exploracao.md`. Esta é a parte que já está no pack. Nenhum mod
novo; só configs, datapack (`kubejs/data`) e KubeJS.

## Zonas de risco

A distância conta a partir de **(0,0)** e é "quadrada": o maior entre |x| e |z| (o mesmo formato da caixa do In
Control). Só vale no Overworld.

| Zona | Distância | Vida × | Dano × | Elite | In Control |
|---|---|---|---|---|---|
| Z0 Abrigo | 0–399 | 0,80 | 0,80 | — | metade dos spawns naturais de zumbi é negada (`random 0.5`) |
| Z1 Subúrbio | 400–1.199 | 1,00 | 1,00 | — | normal |
| Z2 Cidade | 1.200–2.499 | 1,15 | 1,10 | +5 p.p. | normal |
| Z3 Zona vermelha | 2.500+ | 1,35 | 1,20 | +10 p.p. e tier +1 | normal |

- **Vida e dano**: multiplicam o que o dia já deu (`(1 + bônus do dia) × zona`). Ex.: dia 100 em Z3 = vida
  (1 + 1,0) × 1,35 = 2,7× a base. Na Z0, no começo do jogo, o zumbi fica abaixo do normal (0,8×).
- **Elite**: a chance do dia (`DIF_ELITES`) mais a da zona; na Z3 o tier sorteado sobe 1 (até 5).
- **Hordas**: os zumbis do The Hordes (`hordes:*`) não entram na regra de −50% da Z0 (a horda continua cheia), mas
  recebem o multiplicador da zona como qualquer zumbi.
- O zumbi guarda a zona em que nasceu em `persistentData.apoc_dif_zona`.

**Como mudar** (o dono ainda vai decidir o tamanho da Z0):
1. `kubejs/server_scripts/dificuldade.js`, constante `DIF_ZONAS` no topo: distância máxima, vida, dano, elite e tier
   de cada zona.
2. Se mudar a Z0, mude também `config/incontrol/areas.json` (`dimx` e `dimz` = a distância da Z0; a caixa vai de
   −dimx a +dimx). O autoteste (`apoc_selftest`) falha se os dois não baterem.
3. Para tirar o −50% da Z0: apague a regra com `"area": "apoc_z0"` em `config/incontrol/spawn.json` (a 2ª).

## Estruturas: só zumbis

| Mod | O que mudou | Arquivo |
|---|---|---|
| Lost Cities (+ LCMT) | spawners das cidades: zumbi, husk, zumbi aldeão e crawler (antes zumbi/esqueleto/aranha e blaze/bruxa) | `kubejs/data/lostcities/lostcities/conditions/easymobs.json`, `hardmobs.json` |
| Structory | aldeões, illagers, bruxa e creeper das ruínas e assentamentos: pools vazios | `kubejs/data/structory/worldgen/template_pool/entities/...` |
| Structory | mansão (`old_manor`) e ruína da floresta densa: os spawners de aranha viram ar (processor `minecraft:rule` no pool); o pool da aranha solta ficou vazio | `.../harvest/manor/main.json`, `ruin.json`, `harvest/old_manor/spider.json` |
| Qualquer mod e o vanilla | spawner que não é de zumbi (masmorra, mina abandonada, spawners de pillager embaixo da terra) vira spawner de zumbi quando o chunk carrega; vale também para mundos existentes | `kubejs/startup_scripts/spawners_zumbi.js` |
| Big Lost City | os spawners já eram de zumbi; os 2 creepers fixos do armazém (`warehouselt.nbt`) são barrados pela regra `onjoin` do In Control (hostil que não é zumbi não entra) | — |

Sobra (aceito na fase A): aranhas fixas no telhado da mansão do Structory (`roof1-3.nbt`) e o golem/aldeões do
assentamento grande também são entidades dentro da estrutura. As aranhas são barradas pelo In Control; aldeões e
golem não são hostis e continuam aparecendo no `outcast_villager` grande.

Mudanças de estrutura e de spawner valem só em **chunks novos** (mundo novo ou área ainda não explorada).

## Loot por tipo de prédio

Tabelas e grupos em `docs/LOOT_ESTRUTURAS.md` (gerado por `scripts/gen_loot_estruturas.py`). Resumo:

- 14 tipos (`apocalypse:chests/<tipo>`): casa, apartamento, porão, escritório, cofre, mercado, loja, fábrica,
  laboratório, posto, restaurante, túnel, esconderijo e militar.
- As tabelas de Lost Cities, LCMT, Big Lost City, Structory, Cinch's e Radio Towers foram trocadas por uma referência
  ao tipo certo. Saíram totem, maçã encantada e diamante.
- Lost Cities: `conditions/chestloot.json` roteia por part/andar/porão (posto, restaurante e cabana do LCMT, túnel de
  trem, porão, andares altos = escritório; o resto = apartamento).
- Portões: arma e munição T2 só com o capítulo 3; T3 com o capítulo 5 **e** dia 180; T4 nunca em baú. Remédios fortes
  e granadas por dia. Projetos com a mesma regra do `progressao.js`. O fragmento de coração do LSO está no grupo raro.
- Loot muda nos baús ainda não abertos (cada jogador tem o seu, pelo Lootr); não precisa de mundo novo.

## Sons, baús e logo

- **Sound Physics Remastered** (`config/sound_physics_remastered/soundphysics.properties`): 20 raios de reverb, 3
  quicadas, 10 raios de oclusão, distância 2,0 e processamento até 128 blocos. `sound_rates.properties`: no máximo
  2–4 gemidos/passos de zumbi por tick com reverb (o resto toca sem o efeito).
- **Presence Footsteps** (`config/presencefootsteps/userconfig.json`): volume 65 e no máximo 20 entidades com passos.
- **AmbientSounds**: sem mudança (volume 1).
- **Lootr** (`config/lootr-client.toml`): `vanilla_textures = true`, os baús de loot usam a textura do resource
  pack. Perde-se o aviso visual de "já aberto".
- **Logo do menu**: `minecraft.png` 1024×256 próprio no pack "Apocalypse Survival - Ambiente" (gerado por
  `scripts/gen_logo.py`), sem o "Java Edition".
  Desde a 26.12.5.1 o pack "Apocalypse Survival - Menu" (`scripts/gen_menu.py`), no topo da ordem, vence este logo, que
  fica de reserva se o Menu for desligado.

## Outros

- **Immersive Aircraft** (`config/immersive_aircraft.json`, arquivo completo com `"version": 1`): só gasolina
  (16.000), diesel (12.000) e querosene (24.000) do TFMG; `acceptVanillaFuel` desligado (nada de carvão, lava ou pó
  de blaze).
- **Simple Hearts** (`kubejs/data/minecraft/loot_tables/entities/zombie.json`): coração e pedaço de coração podre só
  caem quando o jogador mata o zumbi (`killed_by_player`).

## Fase B: Nolando Apocalypse, veículos e muralha (item 231)

### Estruturas do Nolando Apocalypse 1.1.4

| Set (`kubejs/data/nolandoapocalypse/worldgen/structure_set`) | Estruturas | Espaçamento / separação (chunks) | Original |
|---|---|---|---|
| `stonecities` | Stonebrook (peso 7), Westwood (1): cidades grandes | 140 / 90 | 110 / 78 |
| `commondistrict` | distrito de casas | 120 / 80 | 95 / 85 |
| `mirazad` | vila | 120 / 80 | 85 / 66 |
| `school` | escola (11 spawners) | 130 / 80 | 121 / 60 |
| `prison` | presídio (18 spawners) | 160 / 100 | 110 / 65 |
| `ferris_wheel` | roda-gigante | 160 / 100 | 110 / 65 |
| `generic_structures` | posto, delegacia, avião caído, estande de tiro | 48 / 28 | 60 / 40 |

- Os 55 spawners são todos de `minecraft:zombie`. O `forge/structure_modifier/modded_zombies.json` (que punha mobs do
  nolandozombies, mod que não está no pack) virou `forge:none`.
- As 11 estruturas estão no `avoidStructures` do Lost Cities (`defaultconfigs/lostcities-server.toml`): a cidade não
  gera prédio no chunk da estrutura.
- Loot: as 26 tabelas de baú apontam para os tipos do pack (ver `docs/LOOT_ESTRUTURAS.md`); as 8 tabelas dos GLMs
  ficaram vazias; caixote de armas, pilha de munição e kit de primeiros socorros soltam arma T1, munição T1 e item
  médico.

### Peças-chave de veículo (só loot)

| Peça | Onde | Chance aproximada por baú |
|---|---|---|
| Bloco de Motor Sucateado | `oficina` (kit de manutenção da fábrica do LCMT), `fabrica`, `posto`, `apartamento`, `destroco` | 14% / 5% / 3% / 3% / 4% |
| Módulo de Injeção Eletrônica | `laboratorio`, `militar`, `fabrica` | 7% / 4% / 3% |
| Kit de Rotor Militar | `militar` (torre de rádio, Big Lost City tier 4), airdrop, `destroco`; elites T3+ 2%, minibosses 15% | 4% / 6% / 4% |
| Painel de Aviônica (Danificado ×2) | airdrop, `laboratorio`, `militar`, `destroco` | 5% (+10%) / 3% (+6%) / ... |

Nenhuma das quatro tem receita (o selftest confere todas as receitas do servidor). O Painel Danificado conserta na
bancada com circuito avançado + 2 componentes eletrônicos do IE.

### Muralha

Just Barricades com `zombie_break_chance = 0.01` (um zumbi encostado tira uma camada a cada ~5 s; 4 camadas) e
graveto para consertar. O reforçador do SecurityCraft só reforça portas, alçapões, portões de cerca e grades de ferro.

## O papel e o mundo

O papel do jogador só mostra o que existe. O que o próprio jogo espalha (prisão, escola, parque de diversões e bairros soltos do Nolando
Apocalypse) é lido do mundo antes de ser impresso, em `valle_datos.js` (`VD_SUELTAS`).

O papel muda quando alguém que leva uma folha vê a mudança de perto (`mapa_cambios.js`): ponte cortada, prédio ou posto caído, zona limpa
(20 mortos e um minuto de calma; vence em três dias), prédio infestado
que já ficou limpo e a própria cama. A história anota gente que se mudou com
`global.mapaAnota(jogador, 'moved', x, z)`.

Os achados de estrada têm o lugar decidido em `a_valle_hallazgos.js`, junto com o resto do vale: sempre os mesmos para um mesmo mundo, um a cada
120 a 420 blocos onde o terreno deixa. Nas estradas de terra ficam um a cada 160 a 460 blocos, e só os que cabem no campo ao lado. Quem ocupa a pista só vai em trecho reto; os outros vão também ao lado de um trecho em diagonal. O script nivela
o chão e coloca a estrutura quando alguém chega perto. Sem `global.ACHADOS_DE_ESTRADA`, nada é colocado.

O trem de carga parado (`global.TREM_DE_CARGA`) ocupa um trecho reto da via, a mais de 260 blocos da estação de Vandermark, sem estrada nem água por
perto. A via fica a nível nesse trecho. A escolha usa a altura já suavizada da via e tenta até 12 trechos, do mais plano ao mais apertado, sem passar do que o vagão sabe
aterrar (7 blocos) ou cavar (13); se nenhum serve, o mundo fica sem trem e o registro do servidor diz. O lugar sai em `VD.r.tren`: `x` e `z` do trilho sob a frente da locomotiva, `y` do trilho e `g`, para onde ela olha
(0 norte, 1 leste, 2 sul, 3 oeste). Cada vagão entra quando alguém chega perto. Sem as peças, ou num mundo já criado, não há trem.

A rua, a autoestrada e o caminho do vale só limpam nove ou dez blocos de ar por cima do asfalto. Se a árvore do chunk vizinho já tinha crescido ali, o pé
some e a copa fica flutuando: `valle_copas.js` olha uma vez cada chunk com rua, quando alguém chega a oito chunks, e tira o que não se apoia em nada.

A beira das estradas diz em que região se está, oito blocos para cada lado (`VG_ORILLA` em `a_valle_region.js`, colocada por `valle_ruta.js`):

| Região | Chão | Plantas | Objetos |
|---|---|---|---|
| Larkin | terra de horta | capim alto, flores, fileiras de frutíferas | placa da Route 9, poste inclinado |
| Vandermark | escória e cascalho | quase nada | árvores mortas, postes quebrados |
| Landing | lama e areia da cheia | samambaias | postes e placas no chão |
| Cinder Gap | pó de carvão e pedra partida | mato seco | tocos cortados, tocos de poste |
| Ridge | gramado e musgo | cerca viva sem poda | placas de evacuação |

Fora da pista, da água, das cidades e do que já foi construído. Os objetos são os de `objetos_de_rua.js`; a lista de pedaços em
`a_objetos_partes.js` é gerada e um teste a compara com o registro.

Teste sem abrir o jogo: `node --test testes/unit/mapa_e_mundo.test.js`.
Para o trem: `node --test testes/unit/lugar_do_trem.test.js`.

Quem mudar um vagão (`structures/freight`) ou um achado de estrada (`structures/route`) roda depois `python scripts/gen_pecas_giradas.py`:
`place template` não gira o `facing` dos blocos do pack, então cada desenho que os usa tem uma cópia por giro (`_g1`, `_g2`, `_g3`).

## Onde se nasce

Um mundo novo começa na praça de Larkin (`VD_INICIO_EN_LARKIN`, em `valle_datos.js`). Se a semente não deu lugar para a praça, começa onde o
jogo escolher. Nos dois casos `inicio_seguro.js` passa o ponto para o chão firme mais próximo, a céu aberto, sem água, lava nem queda, e põe
`spawnRadius` em 0. Vale também para renascer sem cama. Quem chega pela primeira vez ou renasce sem cama não encontra um monstro ao lado;
chefes e gente da história não são tocados. Num mundo já criado o ponto de início não muda.

A missão da torre de rádio promete uma perto do início:

- Em Larkin ela fica sempre num terreno baldio, no pedaço mais plano. As naturais que cairiam em cima da cidade são anuladas. A torre que o
  mod acrescenta não serve ali: ele aceita qualquer piso firme, também a rua ou um telhado.
- Fora de Larkin, se a natural mais próxima está a menos de 160 blocos, ela é a do início e o Radio Towers não põe outra; se não está, ele põe a dele.
- A missão pede a estrutura `radiotowers:radiotower`. Usar o painel de qualquer torre que o jogador não montou também a completa (`progressao.js`).

As torres do Apotheosis ficam a mais de 8 chunks de uma torre de rádio.
