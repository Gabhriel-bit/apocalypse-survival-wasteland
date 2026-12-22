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
| Fonte do fundo da tela | `pack/kubejs/assets/kubejs/font/ammo_refill.json` + `textures/font/ammo_refill_gui.png` |
| Texturas (card, fundo, botões, valores) | `scripts/gen_ammo_refill_art.py` (usa `scripts/preview_ammo_refill.py`) |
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
  registrado com `Upgrades.add(card, terminal, 1, "gui.ae2.WirelessTerminals")` para `ae2:wireless_terminal` e
  `ae2:wireless_crafting_terminal`. O plano B (item comum) não foi necessário.
- **Onde fica a configuração:** na NBT `AmmoRefill` do card, dentro da lista `upgrades` do terminal. Ela é lida e
  gravada direto na NBT do terminal.
- **Ciclo** (`arCiclo(player)`, a cada 40 ticks, para cada jogador vivo):
  1. Acha o primeiro terminal com o card: inventário 0–35, depois a mão secundária.
  2. Lista as boxes elegíveis conforme o modo, a lista de calibres e o disparo.
  3. Pega a rede com `getLinkedGrid` e checa o alcance com `new WirelessTerminalMenuHost(...).rangeCheck()`. Os mixins
     do AE Infinity Booster valem.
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

### Tela

- `player.openChestGUI` com 6 linhas e título fixo. O título é o glifo `` da fonte `kubejs:ammo_refill`, um
  bitmap 176x222 com ascent 13 depois de um espaço de −8 px, e cobre o fundo do baú. Os itens são desenhados por cima
  do título, então ficam visíveis.
- Reabrir com o mesmo título só troca os dados. O cursor não pula.
- **Inventário:** o `openChestGUI` tira o inventário do jogador até a tela fechar. `arDevolverInventario` devolve tudo
  na hora (pelo `server.restoreInventories()`), e a parte de baixo da tela é só uma cópia, sem movimentar itens.
  Clicar numa bala, box ou arma da cópia põe o calibre na lista.
- **Linhas da tela:**

  | Linha | Conteúdo |
  |---|---|
  | 0 | Botão liga/desliga do AE2 (`kubejs:ar_ligado` / `kubejs:ar_desligado`, montado com o fundo `TOOLBAR_BUTTON_BACKGROUND` e os ícones `VALID`/`INVALID` de `ae2:textures/guis/states.png`), o modo e o estado da rede (OK / FORA / --) |
  | 1–3 | Recarga, Encher e Reserva: [−] valor [+]. Os valores são itens com texto 3x5 (`kubejs:ar_v_*`) |
  | 4 | Até 6 calibres. Clique tira da lista |
  | 5 | Aviso e autocraft |

- Os itens de interface têm a tag `kubejs:ammo_refill_ui` e ficam escondidos no JEI e no criativo.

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

A textura do card, o fundo da tela (painel `ae2:textures/guis/background.png`) e o botão liga/desliga derivam das
texturas do Applied Energistics 2, licenciadas como CC BY-NC-SA 3.0. Créditos ao time do AE2
(github.com/AppliedEnergistics/Applied-Energistics-2).

## Para conferir no jogo (sem cliente de teste)

- O alinhamento do fundo da tela com os slots: o glifo deve cobrir exatamente o baú, em GUI Scale 2 e 3.
- Os itens de valor (3x5 px) precisam ser legíveis.
- O botão liga/desliga e os tooltips.
- O card no slot de upgrade do terminal, com o tooltip "Compatível com" do AE2.
- A receita de exemplo e as páginas de informação no JEI.
- As mensagens com o nome traduzido do calibre.
- A recarga na bancada com o resultado mostrado pelo servidor. No cliente o resultado previsto é a box sem NBT por
  um instante, como em toda receita com `modifyResult`.
