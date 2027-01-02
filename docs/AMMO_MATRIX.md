# Round Assembler (gerado por scripts/gen_ammo_matrix.py)

Máquina do pack (Multiblocked2) que fabrica munição com energia. Substitui a antiga Matriz de Munição (26.12.4.0).

- **Receita da máquina**: placa de aço ×4, processador de engenharia (AE2), Gun Smith Table, revestimento de aço
  (Mekanism), mecanismo de precisão (Create) e circuito básico (Mekanism).
- **GUI** (painel escuro de alta tecnologia, com filetes azuis): barra de FE na ponta esquerda, slot do Casing Set em cima do grid 3x3 de materiais, visor e progresso grande no centro e, à direita, a saída em cima dos slots de
  Speed Upgrade (símbolo ">>" no fundo) e Energy Upgrade (símbolo de raio), que somem quando há upgrade no slot. O visor
  diz o estado (parada, trabalhando, sem energia, saída cheia), o progresso, o tempo que falta, a energia guardada e o
  consumo por tick, no idioma do jogador; a luz do título tem a cor do estado.
- **Bloco**: luzes azuis parado, verdes trabalhando. Trabalhando, as balas andam na esteira, também na canaleta da frente, e a
  prensa bate nelas a cada 1,4 s, no ritmo do som. Tudo é textura animada (`ammo_matrix_cinta` com 8 quadros e
  `ammo_matrix_batida` com 14, feitas por `scripts/gen_ammo_matrix_art.py`): a prensa do modelo ligado já está embaixo, e os
  quadros apagam o que ainda não desceu, por isso o modelo usa `cutout_mipped`. Parado ou sem energia, nada se mexe.
- **Como usar**: Casing Set da munição no slot próprio + materiais no grid, em qualquer ordem e em
  qualquer slot = lote de munição. **Um Casing Set é gasto a cada lote**, no começo dele (a máquina é
  reutilizável). O slot aceita até 16.
- **JEI**: categoria própria "Round Assembler" (ícone e catalisador = a máquina), com o mesmo visual da GUI: slot do
  Casing Set, grid com os materiais, seta, saída com a quantidade, barra de energia e tempo/FE por lote.
- **Automação**: funis, pipes e o Pattern Provider do AE2 (padrão de processamento com 1 Casing Set + os
  materiais) inserem por qualquer lado: o Casing Set vai sozinho para o slot próprio (o grid recusa) e
  os materiais para o grid. A saída ejeta sozinha **para baixo** a cada segundo (baú, pipe ou o Pattern Provider,
  que devolve a munição à rede) e também aceita extração por qualquer lado. Montagem típica com AE2: Pattern
  Provider embaixo da máquina (ele insere Casing Set + materiais e recebe a munição de volta). Com funil: funil em
  cima, baú embaixo. Os slots de upgrade não são expostos à automação.

## Energia

Base = **Advanced Crushing Factory do Mekanism sem upgrades** (Mekanism 10.4.16, config do pack):
Crusher usa 50 J/t por processo e 200 ticks por operação; a fábrica avançada roda 5 processos ao mesmo tempo, então
gasta 5 × 50 = 250 J/t. Com 1 FE = 2,5 J (`feConversionRate`), 250 J/t = **100 FE/t**.

Tempo: a velocidade base é a da fábrica reduzida em 40% (× 0,6): 200 ticks / 0,6 = **333 ticks** (16,65 s) por
lote, gastando **33.300 FE por lote**. Buffer: 400.000 FE (cabe o lote mais caro, com 8 Speed Upgrades),
entrada de até 20.000 FE/t por qualquer lado.

## Upgrades

Speed Upgrade e Energy Upgrade **do próprio Mekanism**, até 8 de cada (um slot por tipo), com as fórmulas do
Mekanism (`maxUpgradeMultiplier` = 10):

- ticks = 333 × 10^(−speed/8) (arredondado para baixo)
- FE/t = 100 × 10^((2 × speed − energy)/8)

| Speed | Energy | Ticks por lote | FE/t | FE por lote |
|---|---|---|---|---|
| 0 | 0 | 333 (16,65 s) | 100 | 33.300 |
| 1 | 0 | 249 (12,45 s) | 178 | 44.322 |
| 2 | 0 | 187 (9,35 s) | 316 | 59.092 |
| 4 | 0 | 105 (5,25 s) | 1.000 | 105.000 |
| 8 | 0 | 33 (1,65 s) | 10.000 | 330.000 |
| 0 | 4 | 333 (16,65 s) | 32 | 10.656 |
| 0 | 8 | 333 (16,65 s) | 10 | 3.330 |
| 4 | 4 | 105 (5,25 s) | 316 | 33.180 |
| 8 | 4 | 33 (1,65 s) | 3.162 | 104.346 |
| 8 | 8 | 33 (1,65 s) | 1.000 | 33.000 |

## Casing Sets (32 itens)

Um por munição (TaCZ e Daffa's Arsenal; o LesRaisins não adiciona munição). Nível = tier da primeira arma que usa a
munição (`docs/TIERS.md`): 5 no nível 1, 12 no 2, 11 no 3 e 4 no 4. O desenho é uma bandeja de estojos na cor do
nível (ferro, bronze, latão e chapa pesada). O nome do item está só em `scripts/round_assembler_textos.py`; o id continua
`kubejs:ammo_matrix_recipe_*`, para os mundos que já existem. Na bancada nenhuma usa munição: o corante no centro (código de cor da
munição dentro do nível) torna cada receita única; os outros ingredientes dependem do nível.

| Nível | Formato | Ingredientes | Rende |
|---|---|---|---|
| 1 (ferro) | `BMB / MDM / BMB` | B = botão de madeira, M = lingote de ferro, D = corante do código de cor | 4 |
| 2 (bronze) | `BMB / MDM / BMB` | B = botão de madeira, M = lingote de bronze, D = corante do código de cor | 3 |
| 3 (latão) | `BLB / MDM / B B` | B = botão de madeira, M = lingote de latão, L = processador lógico, D = corante do código de cor | 1 |
| 4 (chapa pesada) | `BCB / MDM /  E ` | B = botão de madeira, M = chapa pesada, C = circuito avançado (Mekanism), E = processador de engenharia, D = corante do código de cor | 1 |

| Munição | Nome | Nível | Item | Ingredientes | Rende |
|---|---|---|---|---|---|
| `tacz:12g` | 12 Gauge | 1 (ferro) | `kubejs:ammo_matrix_recipe_tacz_12g` | 4× botão de madeira, 4× lingote de ferro, 1× corante vermelho | 4 |
| `tacz:22wmr` | .22 Winchester Magnum | 1 (ferro) | `kubejs:ammo_matrix_recipe_tacz_22wmr` | 4× botão de madeira, 4× lingote de ferro, 1× corante laranja | 4 |
| `tacz:45acp` | .45 ACP | 1 (ferro) | `kubejs:ammo_matrix_recipe_tacz_45acp` | 4× botão de madeira, 4× lingote de ferro, 1× corante amarelo | 4 |
| `tacz:762x25` | 7.62x25mm Tokarev | 1 (ferro) | `kubejs:ammo_matrix_recipe_tacz_762x25` | 4× botão de madeira, 4× lingote de ferro, 1× corante verde-limão | 4 |
| `tacz:9mm` | 9mm | 1 (ferro) | `kubejs:ammo_matrix_recipe_tacz_9mm` | 4× botão de madeira, 4× lingote de ferro, 1× corante verde | 4 |
| `daffas_arsenal:939` | BADAG 9x39mm | 2 (bronze) | `kubejs:ammo_matrix_recipe_daffas_939` | 4× botão de madeira, 4× lingote de bronze, 1× corante vermelho | 3 |
| `daffas_arsenal:acp45` | GUNTUR .45 ACP | 2 (bronze) | `kubejs:ammo_matrix_recipe_daffas_acp45` | 4× botão de madeira, 4× lingote de bronze, 1× corante laranja | 3 |
| `daffas_arsenal:daffas_flechette` | GUNTUR Flechette | 2 (bronze) | `kubejs:ammo_matrix_recipe_daffas_daffas_flechette` | 4× botão de madeira, 4× lingote de bronze, 1× corante amarelo | 3 |
| `daffas_arsenal:water` | Daffa's Water | 2 (bronze) | `kubejs:ammo_matrix_recipe_daffas_water` | 4× botão de madeira, 4× lingote de bronze, 1× corante verde-limão | 3 |
| `tacz:300blk` | .300BLK | 2 (bronze) | `kubejs:ammo_matrix_recipe_tacz_300blk` | 4× botão de madeira, 4× lingote de bronze, 1× corante verde | 3 |
| `tacz:46x30` | 4.6mm AP | 2 (bronze) | `kubejs:ammo_matrix_recipe_tacz_46x30` | 4× botão de madeira, 4× lingote de bronze, 1× corante ciano | 3 |
| `tacz:545x39` | 5.45x39mm | 2 (bronze) | `kubejs:ammo_matrix_recipe_tacz_545x39` | 4× botão de madeira, 4× lingote de bronze, 1× corante azul-claro | 3 |
| `tacz:556x45` | 5.56x45mm | 2 (bronze) | `kubejs:ammo_matrix_recipe_tacz_556x45` | 4× botão de madeira, 4× lingote de bronze, 1× corante azul | 3 |
| `tacz:57x28` | 5.7x28mm AP | 2 (bronze) | `kubejs:ammo_matrix_recipe_tacz_57x28` | 4× botão de madeira, 4× lingote de bronze, 1× corante roxo | 3 |
| `tacz:58x42` | 5.8mm DBP87 | 2 (bronze) | `kubejs:ammo_matrix_recipe_tacz_58x42` | 4× botão de madeira, 4× lingote de bronze, 1× corante magenta | 3 |
| `tacz:68x51fury` | 6.8×51mm Fury | 2 (bronze) | `kubejs:ammo_matrix_recipe_tacz_68x51fury` | 4× botão de madeira, 4× lingote de bronze, 1× corante rosa | 3 |
| `tacz:762x39` | 7.62x39mm | 2 (bronze) | `kubejs:ammo_matrix_recipe_tacz_762x39` | 4× botão de madeira, 4× lingote de bronze, 1× corante marrom | 3 |
| `daffas_arsenal:daffas_40mm` | GUNTUR 40mm | 3 (latão) | `kubejs:ammo_matrix_recipe_daffas_daffas_40mm` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante vermelho | 1 |
| `daffas_arsenal:elektrikal` | Daffa's Phone Battery | 3 (latão) | `kubejs:ammo_matrix_recipe_daffas_elektrikal` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante laranja | 1 |
| `tacz:308` | .308 Winchester | 3 (latão) | `kubejs:ammo_matrix_recipe_tacz_308` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante amarelo | 1 |
| `tacz:30_06` | .30-06 Springfield | 3 (latão) | `kubejs:ammo_matrix_recipe_tacz_30_06` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante verde-limão | 1 |
| `tacz:357mag` | .357 Magnum | 3 (latão) | `kubejs:ammo_matrix_recipe_tacz_357mag` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante verde | 1 |
| `tacz:40mm` | 40mm Grenade | 3 (latão) | `kubejs:ammo_matrix_recipe_tacz_40mm` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante ciano | 1 |
| `tacz:45_70` | .45-70 | 3 (latão) | `kubejs:ammo_matrix_recipe_tacz_45_70` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante azul-claro | 1 |
| `tacz:500mag` | .500 Magnum | 3 (latão) | `kubejs:ammo_matrix_recipe_tacz_500mag` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante azul | 1 |
| `tacz:50ae` | .50 AE | 3 (latão) | `kubejs:ammo_matrix_recipe_tacz_50ae` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante roxo | 1 |
| `tacz:762x54` | 7.62x54mm | 3 (latão) | `kubejs:ammo_matrix_recipe_tacz_762x54` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante magenta | 1 |
| `tacz:792x57` | 8mm Mauser | 3 (latão) | `kubejs:ammo_matrix_recipe_tacz_792x57` | 4× botão de madeira, 1× processador lógico, 2× lingote de latão, 1× corante rosa | 1 |
| `daffas_arsenal:500` | GUNTUR .500 Magnum | 4 (chapa pesada) | `kubejs:ammo_matrix_recipe_daffas_500` | 2× botão de madeira, 1× circuito avançado (Mekanism), 2× chapa pesada, 1× processador de engenharia, 1× corante vermelho | 1 |
| `tacz:338` | .338 Lapua | 4 (chapa pesada) | `kubejs:ammo_matrix_recipe_tacz_338` | 2× botão de madeira, 1× circuito avançado (Mekanism), 2× chapa pesada, 1× processador de engenharia, 1× corante laranja | 1 |
| `tacz:50bmg` | .50 BMG | 4 (chapa pesada) | `kubejs:ammo_matrix_recipe_tacz_50bmg` | 2× botão de madeira, 1× circuito avançado (Mekanism), 2× chapa pesada, 1× processador de engenharia, 1× corante amarelo | 1 |
| `tacz:rpg_rocket` | RPG-7 Rocket | 4 (chapa pesada) | `kubejs:ammo_matrix_recipe_tacz_rpg_rocket` | 2× botão de madeira, 1× circuito avançado (Mekanism), 2× chapa pesada, 1× processador de engenharia, 1× corante verde-limão | 1 |

### Custo

Em lingotes de ferro (`VALE` em `scripts/gen_ammo_matrix.py`), antes (papel e lixas, até a 26.12.7.0) e agora. "Por munição" soma
os materiais do lote e é a mediana do nível.

| Nível | Por jogo, antes | Por jogo, agora | Por munição, antes | Por munição, agora | Sobe |
|---|---|---|---|---|---|
| 1 (ferro) | 0,85 | 1,11 | 0,26 | 0,27 | +2% (de +1% a +4%) |
| 2 (bronze) | 0,95 | 1,48 | 0,45 | 0,47 | +3% (de +2% a +30%) |
| 3 (latão) | 2,60 | 4,20 | 0,85 | 0,90 | +6% (de +5% a +11%) |
| 4 (chapa pesada) | 9,60 | 12,10 | 5,26 | 5,50 | +7% (de +3% a +11%) |

Nenhum nível chega antes do que chegava. A própria máquina pede processador do AE2, revestimento de aço do Mekanism (com o infusor,
que também faz o bronze) e mecanismo de precisão do Create (de latão), então o metal dos níveis 1 a 3 já está ao alcance de quem a
monta. Os níveis 3 e 4 continuam presos aos processadores do AE2 e ao circuito avançado, como antes.

## Receitas da máquina

Materiais no grid (qualquer ordem) além do Casing Set (1 por lote). "Custo" é o material que
mais encareceu em relação à Gun Smith Table (100% = igual), o mesmo da antiga Matriz de Munição (sem contar o
Casing Set).

| Munição | Lote | Materiais | Gun Smith Table | Custo |
|---|---|---|---|---|
| `tacz:12g` | 18 | 2× bloco de cobre, 1× monte grande de pólvora (6), 2× lingote de ferro | 18 ← 15× copper, 6× forge:gunpowder, 18× iron | 120% |
| `tacz:22wmr` | 50 | 5× lingote de cobre, 1× pólvora | 100 ← 10× copper, 2× forge:gunpowder | 100% |
| `tacz:45acp` | 30 | 1× bloco de cobre, 1× lingote de cobre, 2× pólvora | 30 ← 10× copper, 2× forge:gunpowder | 100% |
| `tacz:762x25` | 45 | 1× bloco de cobre, 1× lingote de cobre, 2× pólvora | 45 ← 10× copper, 2× forge:gunpowder | 100% |
| `tacz:9mm` | 50 | 1× bloco de cobre, 1× lingote de cobre, 2× pólvora | 50 ← 10× copper, 2× forge:gunpowder | 100% |
| `daffas_arsenal:939` | 20 | 2× bloco de cobre, 2× lingote de cobre, 3× pólvora | 20 ← 20× copper, 3× forge:gunpowder | 100% |
| `daffas_arsenal:acp45` | 50 | 2× bloco de cobre, 4× pólvora | 50 ← 16× copper, 4× forge:gunpowder | 112% |
| `daffas_arsenal:daffas_flechette` | 52 | 2× bloco de ferro, 2× pólvora | 52 ← 15× iron, 2× forge:gunpowder | 120% |
| `daffas_arsenal:water` | 12 | 8× batata | 50 ← 32× potato | 104% |
| `tacz:300blk` | 45 | 2× bloco de cobre, 3× pólvora | 45 ← 15× copper, 3× forge:gunpowder | 120% |
| `tacz:46x30` | 48 | 1× bloco de cobre, 3× lingote de cobre, 2× pólvora | 48 ← 12× copper, 2× forge:gunpowder | 100% |
| `tacz:545x39` | 45 | 1× bloco de cobre, 4× lingote de cobre, 3× pólvora | 45 ← 13× copper, 3× forge:gunpowder | 100% |
| `tacz:556x45` | 45 | 2× bloco de cobre, 3× pólvora | 45 ← 15× copper, 3× forge:gunpowder | 120% |
| `tacz:57x28` | 24 | 1× bloco de cobre, 3× lápis-lazúli, 1× pólvora | 48 ← 15× copper, 5× lapis, 2× forge:gunpowder | 120% |
| `tacz:58x42` | 40 | 2× bloco de cobre, 3× pólvora | 40 ← 15× copper, 3× forge:gunpowder | 120% |
| `tacz:68x51fury` | 40 | 1× bloco de cobre, 6× lingote de cobre, 1× monte grande de pólvora (6) | 40 ← 15× copper, 5× forge:gunpowder | 120% |
| `tacz:762x39` | 35 | 2× bloco de cobre, 3× pólvora | 35 ← 15× copper, 3× forge:gunpowder | 120% |
| `daffas_arsenal:daffas_40mm` | 3 | 2× lingote de ferro, 5× lingote de cobre, 1× monte grande de pólvora (6) | 3 ← 2× iron, 5× copper, 5× forge:gunpowder | 120% |
| `daffas_arsenal:elektrikal` | 50 | 4× redstone, 1× bloco de cobre, 1× bloco de ferro | 50 ← 4× redstone, 8× copper, 8× iron | 112% |
| `tacz:308` | 48 | 1× bloco de aço, 3× lingote de aço, 1× monte grande de pólvora (6), 2× pólvora, 1× lápis-lazúli | 60 ← 15× steel, 10× forge:gunpowder, 1× lapis | 125% |
| `tacz:30_06` | 32 | 2× bloco de cobre, 2× lingote de cobre, 1× monte grande de pólvora (6) | 32 ← 20× copper, 6× forge:gunpowder | 100% |
| `tacz:357mag` | 48 | 3× bloco de cobre, 1× monte grande de pólvora (6) | 48 ← 25× copper, 6× forge:gunpowder | 108% |
| `tacz:40mm` | 6 | 3× lingote de ferro, 1× bloco de cobre, 1× monte grande de pólvora (6), 3× pólvora | 6 ← 3× iron, 9× copper, 9× forge:gunpowder | 100% |
| `tacz:45_70` | 28 | 3× bloco de cobre, 1× monte grande de pólvora (6), 4× lápis-lazúli | 36 ← 30× copper, 7× forge:gunpowder, 5× lapis | 116% |
| `tacz:500mag` | 19 | 2× bloco de aço, 1× monte grande de pólvora (6), 3× lápis-lazúli | 32 ← 30× steel, 10× forge:gunpowder, 5× lapis | 101% |
| `tacz:50ae` | 28 | 3× bloco de cobre, 1× monte grande de pólvora (6), 4× lápis-lazúli | 36 ← 30× copper, 7× forge:gunpowder, 5× lapis | 116% |
| `tacz:762x54` | 60 | 3× bloco de cobre, 1× monte grande de pólvora (6), 2× pólvora | 60 ← 25× copper, 8× forge:gunpowder | 108% |
| `tacz:792x57` | 36 | 2× bloco de cobre, 5× pólvora | 48 ← 20× copper, 6× forge:gunpowder | 120% |
| `daffas_arsenal:500` | 20 | 4× bloco de aço, 4× monte grande de pólvora (6) | 20 ← 30× steel, 20× forge:gunpowder | 120% |
| `tacz:338` | 15 | 1× bloco de aço, 1× lingote de aço, 1× monte grande de pólvora (6), 1× pólvora, 4× lápis-lazúli | 18 ← 12× steel, 8× forge:gunpowder, 4× lapis | 120% |
| `tacz:50bmg` | 7 | 2× bloco de aço, 1× monte grande de pólvora (6), 4× lápis-lazúli, 1× vara de blaze | 24 ← 55× steel, 20× forge:gunpowder, 12× lapis, 1× blaze | 114% (vara de blaze: 1 por lote) |
| `tacz:rpg_rocket` | 1 | 1× lingote de ferro, 1× bloco de cobre, 1× lingote de cobre, 4× pólvora | 3 ← 3× iron, 30× copper, 12× forge:gunpowder | 100% |
