# Proposta: recarga automática das Ammo Boxes e Ammo Refill Card (AE2), para a 26.12.5.0

**Implementado na 26.12.5.0 com mudanças do dono** (ver `docs/AMMO_REFILL.md`): sem o Carregador (opção A) e sem a opção B; no lugar, recarga na bancada (2x2 do inventário ou mesa). O card ficou como proposto, com botão liga/desliga no padrão do AE2. Texto abaixo é a proposta original. Imagens em `dist/preview-ammo-refill/` (geradas por `scripts/preview_ammo_refill.py`).

## Resumo para o dono

**Recomendação:**
1. **Ammo Storage do próprio TaCZ.** Ensinar numa quest o bloco que já existe no pack, sem esforço.
2. **Carregador de Ammo Box**, uma máquina nova no estilo da Ammo Matrix, no capítulo 5. Ela enche as boxes sozinha, por funil ou cano.
3. **Ammo Refill Card**, um upgrade do Wireless Terminal do AE2, no capítulo 8. Ele mantém as boxes do inventário cheias puxando da rede ME. Não precisa de mod novo: tudo é feito com KubeJS e com o que o pack já tem (AE2 15.4.12, Multiblocked2, AE Infinity Booster).

**Esforço estimado: 4–5 dias de trabalho.**

| Parte | Esforço |
|---|---|
| Quest do Ammo Storage | 0,5 h |
| Carregador | ~1 dia |
| Card: refil, alcance, energia e aviso | 1,5–2 dias |
| Card: tela de configuração | ~1 dia |
| Card: pedido de autocraft (opcional) | 0,5–1 dia |

Inclui testes no servidor de teste e quests.

**Riscos:**
- O registro do card como upgrade "de verdade" do AE2 é feito pelo KubeJS. Isso precisa ser confirmado no teste, mas há plano B.
- O pedido de autocraft pelo Rhino é a parte mais frágil. Por isso fica opcional e pode sair numa segunda etapa.

## Como a Ammo Box do TaCZ funciona (lido do código do TaCZ 1.2.0)

- **Item e NBT.** O item é `tacz:ammo_box` e a NBT tem:
  - `AmmoId`: o calibre, por exemplo `tacz:9mm`. Ausente quando a box está vazia.
  - `AmmoCount`: as balas.
  - `Level`: 0 = ferro, 1 = ouro, 2 = diamante.
  - `Creative` / `AllTypeCreative`: as boxes criativas.
- **Capacidade:** pilha do calibre × `AmmoBoxStackSize` (3, padrão do TaCZ; o pack não muda) × (nível + 1). Ou seja, ferro = 3 pilhas, ouro = 6, diamante = 9:

  | Calibre (pilha) | Ferro | Ouro | Diamante |
  |---|---|---|---|
  | 9 mm, 5.56x45, 7.62x39, .45 ACP (60) | 180 | 360 | 540 |
  | .308, .50 AE (48) | 144 | 288 | 432 |
  | 12g, .30-06 (36) | 108 | 216 | 324 |
  | .338, .50 BMG (30) | 90 | 180 | 270 |
  | 40 mm, foguete RPG (6) | 18 | 36 | 54 |

- **Box vazia.** Quando a box esvazia, o TaCZ apaga o `AmmoId`, e ela aceita qualquer calibre de novo. A arma recarrega direto das boxes do inventário.
- **Ammo Storage, que já está no pack.** O TaCZ 1.2.0 traz os blocos Iron/Gold/Diamond Ammo Storage: 27 tipos de munição, 216/432/864 pilhas. Receita do de ferro: 8 blocos de ferro.
  - Aceitam munição por funil e cano.
  - Clique direito com a box enche a box com o calibre dela.
  - Shift + clique direito descarrega a box no bloco.
  - Nenhuma quest ensina isso hoje. É recarga quase automática: a Ammo Matrix ou um cano enche o Ammo Storage, e o jogador só clica com a box.

## 1. Recarga automática fora do AE2

### Opção A (recomendada): Carregador de Ammo Box. Imagem: `04_carregador_ammo_box.png`

É uma máquina do Multiblocked2 com a mesma GUI preta e amarela da Ammo Matrix. A lógica roda num `MBDMachineEvents.onTick` do KubeJS, que já é o caminho usado pela Ammo Matrix.

- **Slots:**
  - Entrada da box: 1 slot, só `tacz:ammo_box` não criativa.
  - Buffer de munição: 3x3, só `tacz:ammo`.
  - Saída: 1 slot.
  - Speed/Energy Upgrade do Mekanism na aba da esquerda, como na Ammo Matrix.
  - Funil, cano e esteira entram por qualquer lado. A saída sai por baixo.
- **Funcionamento:** a cada 10 ticks, a máquina passa até 60 balas (uma pilha) do calibre da box do buffer para a box. Custo: 2 FE por bala, com buffer de 20.000 FE.
  - **Box vazia:** pega o calibre da primeira bala do buffer, como o TaCZ faz na mão.
  - **Box de outro calibre:** se o calibre dela não aparecer no buffer em 5 s, vai para a saída sem mudar. Assim a máquina não trava e um funil devolve a box para o baú.
  - **Box cheia:** vai para a saída.
- **Montagem típica:** saída da Ammo Matrix ou Ammo Storage → cano → buffer. Baú de boxes → funil → entrada. Saída → funil → baú. O jogador só troca boxes vazias por cheias no baú.
- **Receita (capítulo 5, Engenharia de Guerra):** bancada 3x3:

  ```
  P C P
  H A H
  P K P
  ```

  - P = `immersiveengineering:plate_steel`
  - C = `immersiveengineering:circuit_board`
  - H = `minecraft:hopper`
  - A = `tacz:ammo_storage`
  - K = `immersiveengineering:component_steel`

  No capítulo 5 já há FE (geradores do IE) e as armas T3, que gastam muita munição. Entra uma quest opcional no capítulo 5.

### Opção B: slot de box na Ammo Matrix

Um slot extra na Ammo Matrix. Cada lote pronto vai direto para a box no slot, se for do mesmo calibre ou se a box estiver vazia; senão, vai para a saída normal.

- Menos blocos, mas só serve para quem já tem a Ammo Matrix (capítulos 7–8).
- Mexe na GUI e no gerador da máquina.
- Esforço de 0,5–1 dia. Não recomendo agora: o Carregador cobre isso e chega antes na progressão.

### Opção 0: Ammo Storage do TaCZ (já existe)

Só uma quest no capítulo 2. Ela pede um Iron Ammo Storage e explica o clique com a box e o shift + clique. É o primeiro degrau, antes do Carregador.

## 2. Ammo Refill Card (AE2)

Imagens: `01_card_icone.png`, `02_card_tela_configuracao.png` e `03_inventario_antes_depois.png`. A textura 16x16 é `ammo_refill_card.png`.

### Onde vai e como funciona

- **Upgrade do terminal.** É um upgrade do **Wireless Terminal** e do **Wireless Crafting Terminal** do AE2, com no máximo 1. O terminal do AE2 15 tem 2 slots de upgrade, e hoje só o Energy Card usa.
- **Registro.** O card é registrado no AE2 com `Upgrades.add(card, terminal, 1)` no startup do KubeJS. O item é criado como `UpgradeCardItem` do AE2 (`Upgrades.createUpgradeCardItem` via `createCustom`), então ganha o tooltip e o slot de upgrade como os outros cards.
- **Ciclo do servidor.** A cada 2 s, para cada jogador com um terminal com o card no inventário, o servidor:
  1. Pega a rede ligada ao terminal (`WirelessTerminalItem.getLinkedGrid`).
  2. Confere o alcance usando o `rangeCheck` do próprio AE2. Assim valem os Wireless Boosters e os cards do **AE Infinity Booster**, que já está no pack: alcance infinito, e o Dimension Card para outra dimensão.
  3. Para cada Ammo Box escolhida abaixo do disparo, puxa da rede ME a munição do mesmo calibre até o alvo e grava no `AmmoCount` da box.
  4. Mostra a mensagem na barra de ação, por exemplo "Ammo Refill: +503 5.56x45 e +348 9mm (rede ME)", com o som de depositar munição.
- **Alcance:** o do Wireless Access Point.
  - 16 blocos sem booster, mais com Wireless Booster.
  - Sem limite com o Infinity Booster Card.
  - Em outra dimensão com o Dimension Card.
  - Fora do alcance, não faz nada, e a tela mostra "Fora de alcance".
- **Energia:**
  - Da rede: o custo normal de extração do AE2.
  - Da bateria do terminal: 50 AE por refil + 1 AE por bala. Uma Diamond Ammo Box de 9 mm cheia do zero custa ~590 AE. A bateria padrão do terminal (1,6 M AE) dá ~2.700 refis desses, e o Energy Card aumenta isso.
  - Sem energia, para e avisa.

### Configuração (tela no estilo AE2)

A tela abre com Shift + clique direito no terminal que tem o card, ou com clique direito com o card na mão.

É um menu de baú do KubeJS (`player.openChestGUI`, 9x6, cada ícone é um botão). O fundo no estilo AE2 é desenhado por cima pelo título, com uma fonte do resource pack, só nesta tela. Os slots sem uso ficam escondidos. As opções:

1. **Estado:** ligado/desligado e quais boxes o card cuida:
   - inventário + hotbar (padrão);
   - só a hotbar;
   - só as boxes do calibre da arma na mão.
2. **Recarga:** recarrega quando a box cai abaixo de 10, 25 (padrão), 50 ou 75%. Assim não puxa da rede a cada tiro.
3. **Encher:** até 50, 75 ou 100% (padrão).
4. **Reserva:** nunca deixa a rede com menos que 0, 64, 256 ou 1.024 balas do calibre. Sobra para as torres e para os outros jogadores.
5. **Calibres:** lista de até 6 calibres permitidos. Põe com a bala no cursor e tira com um clique. Lista vazia = todos.
   - Box vazia, sem `AmmoId`, recebe o calibre da arma na mão. Se não houver arma, fica parada.
6. **Sem munição:**
   - aviso na barra de ação ("Ammo Refill: sem 9mm na rede ME"), com som, no máximo a cada 30 s;
   - opcionalmente, pede o autocraft se houver padrão na rede. Pede no máximo um job por calibre e 1 box de quantidade, com intervalo de 60 s. O pedido é feito pela API do AE2 (`ICraftingService.beginCraftingCalculation` → `submitJob`).

A configuração fica na NBT do próprio card, dentro do terminal, e vai junto se o terminal mudar de mão.

### Receita e tier

O card entra no **capítulo 8 (A Rede)**, depois da quest "Sem fio" (Wireless Access Point e terminal). Quest opcional: "Refil automático". Receita, bancada 3x3:

```
. R .
P A E
. S .
```

- R = `ae2:wireless_receiver`
- P = `ae2:calculation_processor`
- A = `ae2:advanced_card`
- E = `ae2:engineering_processor`
- S = `tacz:ammo_storage`

### Mods novos?

Não precisa. Também avaliei o AE2WTLib (Wireless Universal Terminal). A função "Restock" dele só repõe pilhas soltas na hotbar: não entra na NBT da box, então não resolve. Seria um mod a mais com dependências, só para pôr o card num terminal universal. Não recomendo agora.

## Pontos para o dono decidir

- Carregador no capítulo 5 (recomendado) ou no 3 (TFMG, mais cedo, mas com menos FE disponível).
- Card com autocraft já na primeira entrega, ou primeiro só o aviso.
- Se o card também deve encher as boxes guardadas em mochilas da Sophisticated Backpacks. Fica fora por padrão: só inventário e hotbar.
