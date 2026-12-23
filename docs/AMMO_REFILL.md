# Recarga da Ammo Box e Ammo Refill Card (26.12.5.0)

Proposta original: `docs/proposta-ammo-refill.md`. O dono trocou o Carregador de Ammo Box (opção A) por uma receita
simples na bancada e manteve o card como proposto, com um botão liga/desliga no padrão do AE2.

## Arquivos

| Parte | Arquivo |
|---|---|
| Receita de recarga na bancada | `pack/kubejs/server_scripts/ammo_box_receita.js` |
| Card: item e registro no AE2 | `pack/kubejs/startup_scripts/ammo_refill.js` |
| Card: ciclo, autocraft, tela, receita | `pack/kubejs/server_scripts/ammo_refill.js` |
| JEI e tooltip | `pack/kubejs/client_scripts/ammo_refill_jei.js` |
| Fonte do fundo da tela | `pack/kubejs/assets/kubejs/font/ammo_refill.json` + `textures/font/ammo_refill_gui_{ok,fora,sem,mao}.png` |
| Texturas (card, fundos da HUD, itens de interface) | `scripts/gen_ammo_refill_art.py` (usa `scripts/preview_ammo_refill.py`) |
| Prévias da HUD (antes x depois, GUI 2 e 3) | `scripts/preview_hud_moderna.py` → `dist/preview-ammo-refill/hud-moderna/` |
| Quests | `scripts/gen_quests.py`: `engrenagens/ammo_box`, `engrenagens/ammo_storage`, `a_rede/refil` |
| Teste de servidor | `test/server/kubejs/server_scripts/zz_teste_ammo_refill.js` (`/kubejs custom_command teste_ammo_refill`) |

## Recarga na bancada

- Receita sem forma: `tacz:ammo_box` + 1 a 8 `tacz:ammo` (ids `kubejs:ammo_box_recarga_1` … `_8`, mais
  `kubejs:ammo_box_recarga_exemplo`, a única que aparece no JEI).
- `modifyResult` calcula o plano. A receita não dá resultado quando:
  - a box é criativa;
  - há calibres misturados;
  - a bala é de calibre diferente do da box;
  - a box está cheia;
  - o menu não é a mesa de trabalho nem o 2x2 do inventário.
- Box vazia (sem `AmmoId` ou `tacz:empty`) recebe o calibre das balas. A capacidade é a do TaCZ:
  `pilha × AmmoBoxStackSize (3) × (Level + 1)`. O resultado é uma cópia da box com `AmmoId` e `AmmoCount` novos, então
  `Level`, cor e o resto da NBT ficam.
- **O que não cabe fica na bancada.** O vanilla (`ResultSlot.onTake`) pede os restos à receita e depois tira 1 item
  de cada slot. A ação de ingrediente `kubejs:ammo_box_recarga` roda no primeiro slot com bala e deixa cada pilha com
  `sobra + 1`; o vanilla tira 1 e fica só a sobra. Shift + clique funciona igual (a box sai na primeira vez e a
  receita para).
- A ação é registrada com `Ingredient.registerCustomIngredientAction` **dentro** do `ServerEvents.recipes`. O KubeJS
  limpa o mapa das ações a cada carga de receitas, e um `MAP.put` direto guarda a função JS sem convertê-la.
- Também existe a recarga do próprio TaCZ: clique direito com a box em cima de uma pilha de munição no inventário. O
  Ammo Storage do TaCZ também recarrega (quest opcional no capítulo 2).

## Ammo Refill Card

- Item `kubejs:ammo_refill_card`. É um `UpgradeCardItem` do AE2 (`Upgrades.createUpgradeCardItem` via `createCustom`),
  registrado com `Upgrades.add(card, terminal, 1, "gui.ae2.WirelessTerminals")` para `ae2:wireless_terminal` e, pelo
  `UpgradeHelper.addUpgradeToAllTerminals(card, 1)` do AE2WTLib, para o Wireless Universal Terminal
  (`ae2wtlib:wireless_universal_terminal`), o `ae2:wireless_crafting_terminal` e os terminais sem fio de padrões
  (`ae2wtlib:wireless_pattern_access_terminal` e `wireless_pattern_encoding_terminal`). Sem o AE2WTLib, o registro volta
  a ser direto no Wireless Crafting Terminal. O plano B (item comum) não foi necessário.
- **Universal Terminal:** o WUT guarda os upgrades na mesma lista `upgrades` da NBT (2 slots por terminal instalado);
  o card vale para o WUT inteiro, qualquer que seja o terminal aberto.
- **Onde fica a configuração:** na NBT `AmmoRefill` do card, dentro da lista `upgrades` do terminal. Ela é lida e
  gravada direto na NBT do terminal.
- **Ciclo** (`arCiclo(player)`, a cada 40 ticks, para cada jogador vivo):
  1. Acha o primeiro terminal com o card: inventário 0–35, depois a mão secundária, depois os slots do Curios
     (`CuriosApi.getCuriosInventory(player)`). O AE2WTLib marca os terminais sem fio com a tag `curios:curio`, e o pack
     dá ao jogador o slot genérico `curio` em `pack/kubejs/data/apocalypse/curios/entities/terminal_sem_fio.json`
     (nenhum outro mod do pack o liga).
  2. Lista as boxes elegíveis conforme o modo, a lista de calibres e o disparo.
  3. Pega a rede com `getLinkedGrid` e checa o alcance com `new WirelessTerminalMenuHost(...).rangeCheck()`. Os mixins
     do AE Infinity Booster valem. Nos terminais do AE2WTLib, o Quantum Bridge Card ligado a uma Quantum Network
     Bridge também conta como alcance (`ItemWT.getQuantumBridge`).
  4. Lê o estoque exato de cada variante de `tacz:ammo` com `extract(SIMULATE)`, porque o cache do AE2 só atualiza
     no tick seguinte.
  5. Extrai com `StorageHelper.poweredExtraction` (energia da rede) e grava na box.
  6. Gasta 50 + n AE da bateria do terminal.
- **Estados do ciclo:** `semcard`, `desligado`, `nada`, `semrede`, `fora`, `semenergia`, `ok`. Fora de alcance ou sem
  rede, o ciclo não faz nada.
- **Sem munição:** quando a rede está vazia ou na reserva:
  - Aviso vermelho na barra de ação, com som, no máximo a cada 30 s por jogador.
  - Com o autocraft ligado, `beginCraftingCalculation(..., CRAFT_LESS)` para a quantidade que falta na box, no máximo
    1 pedido por calibre a cada 60 s. O cálculo é conferido nos ticks seguintes e enviado com `submitJob`. A mensagem
    diz se o pedido foi feito ou se faltam materiais.

### Tela (HUD moderna)

- `player.openChestGUI` com 6 linhas. O título é um glifo da fonte `kubejs:ammo_refill` (bitmap 176x222, ascent 13,
  depois de um espaço de −8 px) que cobre o fundo do baú. Os itens são desenhados por cima do título, então ficam
  visíveis.
- **Tema escuro** com o amarelo da Ammo Matrix (`#F5C518`) só no que está escolhido. Há um fundo por estado da rede
  (o selo faz parte do fundo):

  | Estado | Glifo | Selo |
  |---|---|---|
  | `ok` | `U+E000` | Rede OK (verde) |
  | `fora` | `U+E002` | Fora de alcance (âmbar) |
  | `sem` | `U+E003` | Sem rede (vermelho) |
  | `mao` | `U+E004` | Sem terminal (vermelho; card na mão, cabeçalho "CARD NA MÃO") |

- Reabrir com o mesmo título só troca os dados, e o cursor não pula. Se o estado da rede mudar entre dois cliques, o
  título muda e a tela reabre.
- **Poços:** os quadrados das opções e do inventário são semitransparentes sobre o cinza do slot do vanilla. Assim o
  realce do mouse continua aparecendo, mesmo com o título desenhado depois dele.
- **Inventário:** o `openChestGUI` tira o inventário do jogador até a tela fechar. `arDevolverInventario` devolve tudo
  na hora (pelo `server.restoreInventories()`), e a parte de baixo da tela é só uma cópia, sem movimentar itens.
  Clicar numa bala, box ou arma da cópia põe o calibre na lista. O rótulo "Inventário" do vanilla fica numa aba cinza.
- **Layout** (slot `(coluna, linha)` da parte de cima):

  | Linha | Conteúdo |
  |---|---|
  | 0 | c0 liga/desliga (botão do AE2: `TOOLBAR_BUTTON_BACKGROUND` + `VALID`/`INVALID` de `ae2:textures/guis/states.png`), c1 aviso (sino), c2 autocraft (martelo do AE2); desligado = ícone apagado + selo "proibido". c3..c8: selo do estado da rede (tooltip com a bateria do terminal) |
  | 1 | Boxes: controle segmentado (c3 tudo, c4 hotbar, c5 arma) |
  | 2 | Recarga: paradas 10, 25, 50 e 75% (c3..c6) |
  | 3 | Encher: paradas 50, 75 e 100% (c3..c5) |
  | 4 | Reserva: paradas 0, 64, 256 e 1k balas (c3..c6) |
  | 5 | Até 6 calibres (chips). Clique tira da lista; "+" = calibre livre |

  Nas barras, o clique numa parada escolhe o valor direto. A escolhida fica amarela, e as de baixo mostram o nível.
- **Itens de interface** (23, `kubejs:ar_*`, tag `kubejs:ammo_refill_ui`, escondidos no JEI e no criativo):
  `ar_vazio` (transparente, só tooltip), `ar_power_on/off`, `ar_aviso_on/off`, `ar_craft_on/off`,
  `ar_modo_{tudo,hotbar,arma}`, `ar_sel_{t10,t25,t50,t75,f50,f75,f100,r0,r64,r256,r1024}`, `ar_nivel` e `ar_livre`.
  A lista é a mesma em `scripts/gen_ammo_refill_art.py` (`UI_ITENS`), em `startup_scripts/ammo_refill.js` e no teste.

### Receita e quests

- **Receita** (bancada):
  ```
   R
  PAE
   S
  ```
  R = `ae2:wireless_receiver`, P = `ae2:calculation_processor`, A = `ae2:advanced_card`,
  E = `ae2:engineering_processor`, S = `tacz:ammo_storage`.
- **Quests:**
  - Capítulo 2, depois de "Munição em escala": "Recarga na bancada" e "Ammo Storage" (opcional).
  - Capítulo 8, depois de "Sem fio": "Refil automático" (opcional).

## Licença das texturas

A textura do card e os botões da tela (liga/desliga, aviso e autocraft: fundo, ícones `VALID`/`INVALID` e martelo de
`ae2:textures/guis/states.png`) derivam das texturas do Applied Energistics 2, licenciadas como CC BY-NC-SA 3.0. Créditos ao time do AE2
(github.com/AppliedEnergistics/Applied-Energistics-2).

## Para conferir no jogo (sem cliente de teste)

- O alinhamento do fundo da tela com os slots: o glifo deve cobrir exatamente o baú, em GUI Scale 2 e 3.
- Os itens por cima do fundo e o realce do mouse nos poços (opções e inventário).
- Os números das paradas e o texto do selo, nítidos em GUI Scale 2 e 3.
- O rótulo "Inventário" do vanilla dentro da aba cinza (em inglês, "Inventory").
- Os botões do AE2 e os tooltips.
- O card no slot de upgrade do terminal, com o tooltip "Compatível com" do AE2.
- O card no Wireless Universal Terminal (aba de upgrades), Shift + clique direito com o WUT abrindo a tela, e o WUT no
  slot Curio recarregando as boxes.
