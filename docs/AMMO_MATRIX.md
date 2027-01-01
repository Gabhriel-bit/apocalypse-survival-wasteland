# Round Assembler (gerado por scripts/gen_ammo_matrix.py)

Máquina do pack (Multiblocked2) que fabrica munição com energia. Substitui a antiga Matriz de Munição (26.12.4.0).

- **Receita da máquina**: placa de aço ×4, processador de engenharia (AE2), Gun Smith Table, revestimento de aço
  (Mekanism), mecanismo de precisão (Create) e circuito básico (Mekanism).
- **GUI** (painel escuro de alta tecnologia, com filetes azuis): barra de FE na ponta esquerda, slot da Round Assembler
  Recipe em cima do grid 3x3 de materiais, visor e progresso grande no centro e, à direita, a saída em cima dos slots de
  Speed Upgrade (símbolo ">>" no fundo) e Energy Upgrade (símbolo de raio), que somem quando há upgrade no slot. O visor
  diz o estado (parada, trabalhando, sem energia, saída cheia), o progresso, o tempo que falta, a energia guardada e o
  consumo por tick, no idioma do jogador; a luz do título tem a cor do estado.
- **Bloco**: luzes azuis parado, verdes trabalhando. Trabalhando, as balas andam na esteira, também na canaleta da frente, e a
  prensa bate nelas a cada 1,4 s, no ritmo do som. Tudo é textura animada (`ammo_matrix_cinta` com 8 quadros e
  `ammo_matrix_batida` com 14, feitas por `scripts/gen_ammo_matrix_art.py`): a prensa do modelo ligado já está embaixo, e os
  quadros apagam o que ainda não desceu, por isso o modelo usa `cutout_mipped`. Parado ou sem energia, nada se mexe.
- **Como usar**: Round Assembler Recipe da munição no slot de receita + materiais no grid, em qualquer ordem e em
  qualquer slot = lote de munição. **A Round Assembler Recipe é consumida a cada lote** (a máquina é reutilizável; a
  receita é um componente do craft). O slot de receita aceita até 16.
- **JEI**: categoria própria "Round Assembler" (ícone e catalisador = a máquina), com o mesmo visual da GUI: slot da
  receita (consumida), grid com os materiais, seta, saída com a quantidade, barra de energia e tempo/FE por lote.
- **Automação**: funis, pipes e o Pattern Provider do AE2 (padrão de processamento com 1 Round Assembler Recipe + os
  materiais) inserem por qualquer lado: a Round Assembler Recipe vai sozinha para o slot de receita (o grid recusa) e
  os materiais para o grid. A saída ejeta sozinha **para baixo** a cada segundo (baú, pipe ou o Pattern Provider,
  que devolve a munição à rede) e também aceita extração por qualquer lado. Montagem típica com AE2: Pattern
  Provider embaixo da máquina (ele insere receita + materiais e recebe a munição de volta). Com funil: funil em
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

## Round Assembler Recipes (32 itens)

Uma por munição (TaCZ e Daffa's Arsenal; o LesRaisins não adiciona munição). Nível = tier da primeira arma que usa a
munição (`docs/TIERS.md`): nível 1 = papel (5), 2 = lixa (12), 3 = lixa vermelha (11), 4 = lixa azul (4).
Todas têm um ponto vermelho no centro. Na bancada nenhuma usa munição: o corante no centro (código de cor da
munição dentro do nível) torna cada receita única; os outros ingredientes dependem do nível.

| Nível | Formato | Ingredientes |
|---|---|---|
| 1 (papel) | `BPB / PDP / BPB` | B = botão de madeira, P = papel, D = corante do código de cor |
| 2 (lixa) | `BPB / SDS / BPB` | B = botão de madeira, P = papel, S = lixa, D = corante do código de cor |
| 3 (lixa vermelha) | `BLB / RDR / BPB` | B = botão de madeira, P = papel, R = lixa vermelha, L = processador lógico, D = corante do código de cor |
| 4 (lixa azul) | `BCB / RDR / PEP` | B = botão de madeira, P = papel, R = lixa vermelha, C = circuito avançado (Mekanism), E = processador de engenharia, D = corante do código de cor |

| Munição | Nome | Nível | Item | Ingredientes |
|---|---|---|---|---|
| `tacz:12g` | 12 Gauge | 1 (papel) | `kubejs:ammo_matrix_recipe_tacz_12g` | 4× botão de madeira, 4× papel, 1× corante vermelho |
| `tacz:22wmr` | .22 Winchester Magnum | 1 (papel) | `kubejs:ammo_matrix_recipe_tacz_22wmr` | 4× botão de madeira, 4× papel, 1× corante laranja |
| `tacz:45acp` | .45 ACP | 1 (papel) | `kubejs:ammo_matrix_recipe_tacz_45acp` | 4× botão de madeira, 4× papel, 1× corante amarelo |
| `tacz:762x25` | 7.62x25mm Tokarev | 1 (papel) | `kubejs:ammo_matrix_recipe_tacz_762x25` | 4× botão de madeira, 4× papel, 1× corante verde-limão |
| `tacz:9mm` | 9mm | 1 (papel) | `kubejs:ammo_matrix_recipe_tacz_9mm` | 4× botão de madeira, 4× papel, 1× corante verde |
| `daffas_arsenal:939` | BADAG 9x39mm | 2 (lixa) | `kubejs:ammo_matrix_recipe_daffas_939` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante vermelho |
| `daffas_arsenal:acp45` | GUNTUR .45 ACP | 2 (lixa) | `kubejs:ammo_matrix_recipe_daffas_acp45` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante laranja |
| `daffas_arsenal:daffas_flechette` | GUNTUR Flechette | 2 (lixa) | `kubejs:ammo_matrix_recipe_daffas_daffas_flechette` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante amarelo |
| `daffas_arsenal:water` | Daffa's Water | 2 (lixa) | `kubejs:ammo_matrix_recipe_daffas_water` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante verde-limão |
| `tacz:300blk` | .300BLK | 2 (lixa) | `kubejs:ammo_matrix_recipe_tacz_300blk` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante verde |
| `tacz:46x30` | 4.6mm AP | 2 (lixa) | `kubejs:ammo_matrix_recipe_tacz_46x30` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante ciano |
| `tacz:545x39` | 5.45x39mm | 2 (lixa) | `kubejs:ammo_matrix_recipe_tacz_545x39` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante azul-claro |
| `tacz:556x45` | 5.56x45mm | 2 (lixa) | `kubejs:ammo_matrix_recipe_tacz_556x45` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante azul |
| `tacz:57x28` | 5.7x28mm AP | 2 (lixa) | `kubejs:ammo_matrix_recipe_tacz_57x28` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante roxo |
| `tacz:58x42` | 5.8mm DBP87 | 2 (lixa) | `kubejs:ammo_matrix_recipe_tacz_58x42` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante magenta |
| `tacz:68x51fury` | 6.8×51mm Fury | 2 (lixa) | `kubejs:ammo_matrix_recipe_tacz_68x51fury` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante rosa |
| `tacz:762x39` | 7.62x39mm | 2 (lixa) | `kubejs:ammo_matrix_recipe_tacz_762x39` | 4× botão de madeira, 2× papel, 2× lixa, 1× corante marrom |
| `daffas_arsenal:daffas_40mm` | GUNTUR 40mm | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_daffas_daffas_40mm` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante vermelho |
| `daffas_arsenal:elektrikal` | Daffa's Phone Battery | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_daffas_elektrikal` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante laranja |
| `tacz:308` | .308 Winchester | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_tacz_308` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante amarelo |
| `tacz:30_06` | .30-06 Springfield | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_tacz_30_06` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante verde-limão |
| `tacz:357mag` | .357 Magnum | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_tacz_357mag` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante verde |
| `tacz:40mm` | 40mm Grenade | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_tacz_40mm` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante ciano |
| `tacz:45_70` | .45-70 | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_tacz_45_70` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante azul-claro |
| `tacz:500mag` | .500 Magnum | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_tacz_500mag` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante azul |
| `tacz:50ae` | .50 AE | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_tacz_50ae` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante roxo |
| `tacz:762x54` | 7.62x54mm | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_tacz_762x54` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante magenta |
| `tacz:792x57` | 8mm Mauser | 3 (lixa vermelha) | `kubejs:ammo_matrix_recipe_tacz_792x57` | 4× botão de madeira, 1× processador lógico, 2× lixa vermelha, 1× papel, 1× corante rosa |
| `daffas_arsenal:500` | GUNTUR .500 Magnum | 4 (lixa azul) | `kubejs:ammo_matrix_recipe_daffas_500` | 2× botão de madeira, 1× circuito avançado (Mekanism), 2× lixa vermelha, 2× papel, 1× processador de engenharia, 1× corante vermelho |
| `tacz:338` | .338 Lapua | 4 (lixa azul) | `kubejs:ammo_matrix_recipe_tacz_338` | 2× botão de madeira, 1× circuito avançado (Mekanism), 2× lixa vermelha, 2× papel, 1× processador de engenharia, 1× corante laranja |
| `tacz:50bmg` | .50 BMG | 4 (lixa azul) | `kubejs:ammo_matrix_recipe_tacz_50bmg` | 2× botão de madeira, 1× circuito avançado (Mekanism), 2× lixa vermelha, 2× papel, 1× processador de engenharia, 1× corante amarelo |
| `tacz:rpg_rocket` | RPG-7 Rocket | 4 (lixa azul) | `kubejs:ammo_matrix_recipe_tacz_rpg_rocket` | 2× botão de madeira, 1× circuito avançado (Mekanism), 2× lixa vermelha, 2× papel, 1× processador de engenharia, 1× corante verde-limão |

## Receitas da máquina

Materiais no grid (qualquer ordem) além da Round Assembler Recipe (1 por lote, consumida). "Custo" é o material que
mais encareceu em relação à Gun Smith Table (100% = igual), o mesmo da antiga Matriz de Munição (sem contar a
Round Assembler Recipe).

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
