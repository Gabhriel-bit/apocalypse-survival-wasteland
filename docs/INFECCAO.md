# Infecção: efeito, visual 3D no jogador e borda da tela (26.12.7.0)

Pedido do dono (26/12/2026): o efeito de infecção aparecia como `effect.hordes.infected` com ícone faltando; corrigir e
fazer uma modelagem 3D para o jogador parecer infectado. Sem mod novo e sem ID mudado.

| Parte | Arquivo |
|---|---|
| Nome, ícone, sons e texturas do The Hordes | `pack/config/hordes/assets/hordes/` |
| Desenho no cliente (corpo, primeira pessoa, borda, partículas) | `pack/kubejs/startup_scripts/infeccao.js` |
| Peças em relevo (gerado) | `pack/kubejs/startup_scripts/infeccao_modelo.js` |
| Fase de cada jogador para todos | `pack/kubejs/server_scripts/infeccao.js` → `client_scripts/infeccao.js` |
| Texturas (geradas) | `pack/kubejs/assets/kubejs/textures/entity/infeccao/`, `textures/gui/infeccao_borda.png` |
| Gerador, com prévia fora do jogo | `scripts/gen_infeccao.py` (`--previa PASTA --skin SKIN.png`) |
| Visual original do mod desligado | `pack/config/hordes-client.toml` (`playerInfectionVisuals = false`) |

## Por que o nome e o ícone faltavam

O The Hordes não lê nome, ícone, sons nem texturas de dentro do próprio jar: guarda tudo em `config_defaults/` e copia
para `config/hordes/` na primeira vez que o jogo abre. O pack já traz `config/hordes/` com `data_version: -1` (para o mod
não apagar as tabelas de horda do pack), e com esse valor a cópia nunca acontece. A pasta do pack só tinha `data/`; faltava
`assets/`. Não era o resource pack nem o shader.

O pack agora traz `assets/` completo (arquivos do mod, licença LGPL 2.1). Voltaram junto:
- os nomes "Infected" e "Infection Immunity", as mensagens de morte e a dica "Cures infection";
- o uivo da horda e o som de infecção, que estavam mudos;
- a textura do zumbi que nasce do jogador morto e dos illagers zumbis;
- a página de curas no JEI.

São nossos (gerados pelo script), no lugar dos do mod: os ícones de infecção e de imunidade e o fundo da página do JEI.

Ao atualizar o The Hordes, comparar `config_defaults/assets` do jar novo com esta pasta.

## Fases

As regras continuam as do mod (`config/hordes-common.toml`): 4 fases de 5 min, encurtadas em 5% a cada cura com Maçã
Dourada comum (a encantada, a Vacina Protótipo e a Cura Definitiva não encurtam); fome desde a 1ª, e mais a cada fase;
lentidão a partir da 2ª; no fim da 4ª, morte. O nível do efeito é a fase: Infected, II, III e IV.

Quem morre infectado deixa um corpo do Corpse com tudo dentro, como em qualquer outra morte. O padrão do mod
(`infectionSpawnsZombiePlayers = true`) troca o corpo por um zumbi que anda com os itens, sem cópia: se ele cair na lava, some
tudo. O pack desliga isso desde a 26.12.7.0. Zombie players continuam nas hordas e na luta do Patient Zero.

| Fase | No corpo | Tela | Partículas |
|---|---|---|---|
| 1 | mordida em relevo e veias saltadas no braço direito | — | — |
| 2 | veias nos dois braços, no pescoço e no peito; pele esverdeada no rosto e nos braços | — | — |
| 3 | cortes e crateras com costelas à mostra no tronco, bochecha rasgada com dentes, olhos amarelados | borda leve | poucas |
| 4 | placas de pele podre, pústulas em relevo, osso do braço à mostra, olhos brilhando no escuro | borda mais forte | mais |

O visual some ao curar, ao morrer e no espectador.

## Como funciona

- `EntityRenderersEvent$AddLayers` põe uma camada (JavaAdapter do Rhino) nos renderizadores clássico e slim. Cada membro
  tem peças (`ModelPart`) que copiam a pose do membro, então seguem andar, agachar, nadar e a mira do TaCZ.
- **Roupa da skin:** se a skin tem a camada de cima desenhada (capuz, casaco, mangas), o script lê a textura uma vez e
  desloca o relevo para fora dela. A pintura vai na pele e, recortada no formato da roupa, também sobre a roupa. Sem isso,
  uma skin de capuz esconderia tudo e uma manga curta ficaria com uma película em volta do braço.
- **Armadura:** as peças altas do membro coberto somem; as baixas cabem debaixo da armadura.
- **Primeira pessoa:** `RenderArmEvent`, que o Forge dispara dentro de `PlayerRenderer.renderRightHand/LeftHand`, o mesmo
  método que o vanilla, o TaCZ e o Create usam.
- **Outros jogadores:** o vanilla só manda os efeitos ao próprio dono. O servidor lê a fase a cada 5 ticks e, quando algo
  muda ou alguém entra, manda a lista inteira de infectados para todos (canal `apoc_infeccao`).
- **Desempenho:** sem infectado, uma comparação por jogador desenhado. Além de 28 blocos só a pintura; no passo de sombra
  do shader, nada. Medido no cliente de teste (26/12/2026, fase 4 a 3 blocos, tempo de quadro): com shader, 2,4 ms sem
  infecção, 2,9 ms com um infectado e 6,8 ms com oito; sem shader, 1,2, 1,5 e 3,2 ms.
- Se algo falhar, o erro sai uma vez no log do KubeJS (`[Apocalypse] infeccao: ...`) e só aquela parte desliga.

## Espirais em primeira pessoa

O The Hordes aplica `hordes:infected` com partículas visíveis, e o jogo solta as espirais de poção na cor do efeito (vermelho
escuro, `0x440002`). Em primeira pessoa elas nascem na frente da câmera e, com shader, deixam um rastro de quadrados. O script
tira a infecção da cor que o cliente usa, só para o próprio jogador e só em primeira pessoa:

- os outros efeitos continuam com as espirais deles;
- em terceira pessoa, e para os outros jogadores, tudo fica como antes;
- o servidor não muda: o efeito, os tempos e a cura são os mesmos.

O aviso para quem se infecta é o coração da interface (`startup_scripts/coracao_hud.js`), que muda de desenho desde a fase 1, mais o
som do contágio. A borda da tela só aparece nas fases 3 e 4.

## Limites conhecidos

- Com armadura completa sobram à vista só os olhos (fases 3 e 4) e o que a armadura deixar aberto.
- Na fase 1 a mordida fica só no braço direito. Com a AK na mão, em primeira pessoa, quem aparece é o braço esquerdo:
  ali as veias começam na fase 2.

## Testar

`/effect give @s hordes:infected 300 0` até `3` (fase 1 a 4). O amplificador menor não substitui o maior: antes de voltar
uma fase, `/effect clear @s hordes:infected`.
