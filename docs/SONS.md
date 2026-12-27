# Sons de armas, fornos e quebra

207 arquivos OGG mono, 2,1 MB, no espaço `apocalypse_sons`. **Ninguém os ouviu ainda:** foram revistos por medida (volume, cortes, estalos, ruído de fundo).

## Quando soam

| Grupo | Arquivos | Quando | O som do jogo ou do mod |
|---|---|---|---|
| Armas de golpe | 84 | No ar, num corpo, num bloco que não cede, ao quebrar | Sai: nunca soam os dois. No ar o jogo não faz som |
| Fornos | 15 | Acende, trabalha em volta contínua, apaga | O estalo cala enquanto o novo toca |
| Quebrar | 84 | `ruina_quebra.js`: batida, racha, quebra e os restos no chão | Não havia |
| Ferramentas | 24 | Esperam o desmonte de móveis, que chama `global.herramientaSonido` | Não havia |

Material de cada arma: `ITEM`, `FIM` e `LR` em `startup_scripts/sons_armas.js`. Para uma arma nova, uma linha basta.

| Forno | Som |
|---|---|
| Comum | fogão a lenha |
| Cobre, ferro, prata | fundição |
| Ouro | gás |
| Diamante, esmeralda, cristal | elétrico |
| Obsidiana, netherite | arco |

O alto-forno, o defumador e os fornos do Mekanism e do Immersive ficam com o som deles.

## Ainda sem quem os toque

- 24 de ferramentas: o desmonte de móveis.
- `melee.chain.break` e `melee.saw.break` (6 arquivos): nenhuma corrente ou serra do pack se gasta ao bater. Esperam as armas improvisadas.

`testes/unit/sons.test.js` reprova se um som ficar sem gatilho e fora desta lista.

## Desempenho

- Nada roda por tick. As armas só respondem a golpes; os fornos conhecidos por perto são olhados a cada meio segundo, e sem forno nada roda.
- Limites: 12 golpes a cada 4 ticks no servidor e um a cada 3 ticks por jogador; 8 sons de quebra a cada 5 ticks; três fornos ao mesmo tempo.
- O tom varia em cada som, e cada forno tem o seu.
- Três falhas num script e o som do jogo volta.

## Licenças

- 102 feitos por nós, por síntese, sem gravação: armas de golpe (84), fornos (15) e a queda de tecido (3).
- 105 misturam gravações CC0 1.0 com camadas próprias. Licença lida na página de cada original em 26/12/2026. Todas foram modificadas: recorte, tom, mistura e volume.

| N.º | Original | Autor | Página |
|---|---|---|---|
| 1 | Rip tear cardboard box slowly (364738) | newagesoup | https://freesound.org/people/newagesoup/sounds/364738/ |
| 2 | Quick rip tear cardboard box (364739) | newagesoup | https://freesound.org/people/newagesoup/sounds/364739/ |
| 3 | Equip item handle cardboard box (364736) | newagesoup | https://freesound.org/people/newagesoup/sounds/364736/ |
| 4 | 75 CC0 breaking / falling / hit sfx | rubberduck | https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx |
| 5 | Ceramic cup shatters on tile floor (524999) | geraldfiebig | https://freesound.org/people/geraldfiebig/sounds/524999/ |
| 6 | Plate Break 1 (565642) | jc.sg | https://freesound.org/people/jc.sg/sounds/565642/ |
| 7 | Tile Breaking (583310) | Fission9 | https://freesound.org/people/Fission9/sounds/583310/ |
| 8 | Cloth Rip Uneven Long (591525) | Rudmer_Rotteveel | https://freesound.org/people/Rudmer_Rotteveel/sounds/591525/ |
| 9 | Cloth Rip Even Long (591527) | Rudmer_Rotteveel | https://freesound.org/people/Rudmer_Rotteveel/sounds/591527/ |
| 10 | Clothes, fabric, tear, rip, bedsheet (627626) | ValentinPetiteau | https://freesound.org/people/ValentinPetiteau/sounds/627626/ |
| 11 | Ripping Fabric (573701) | MWsfx | https://freesound.org/people/MWsfx/sounds/573701/ |
| 12 | 100 CC0 metal and wood SFX | rubberduck | https://opengameart.org/content/100-cc0-metal-and-wood-sfx |
| 13 | 35 wooden cracks/hits/destructions | Independent.nu | https://opengameart.org/content/35-wooden-crackshitsdestructions |
| 14 | Hand Saw Sawing Wood (383725) | deleted_user_7146007 | https://freesound.org/people/deleted_user_7146007/sounds/383725/ |
| 15 | Clothes, fabric, cut down, scissors (627627) | ValentinPetiteau | https://freesound.org/people/ValentinPetiteau/sounds/627627/ |
| 16 | Tools Ratchet (181634) | CapsLok | https://freesound.org/people/CapsLok/sounds/181634/ |
| 17 | Ratchet socket wrench tool (551497) | AlaskaRobotics | https://freesound.org/people/AlaskaRobotics/sounds/551497/ |

| Som | Origem |
|---|---|
| `melee/*` | síntese própria |
| `furnace/*` | síntese própria |
| `breaking/cardboard/break` | n.º 1, n.º 2 |
| `breaking/cardboard/crack` | n.º 2 |
| `breaking/cardboard/fall` | n.º 3 |
| `breaking/cardboard/hit` | n.º 3 |
| `breaking/ceramic/break` | n.º 4, n.º 5, n.º 6, n.º 7 |
| `breaking/ceramic/crack` | n.º 4 |
| `breaking/ceramic/fall` | n.º 4 |
| `breaking/ceramic/hit` | n.º 4 |
| `breaking/cloth/break` | n.º 8, n.º 9, n.º 10 |
| `breaking/cloth/crack` | n.º 11 |
| `breaking/cloth/fall` | síntese própria |
| `breaking/cloth/hit` | n.º 10 |
| `breaking/device/break` | n.º 4, n.º 12 |
| `breaking/device/crack` | n.º 12 |
| `breaking/device/fall` | n.º 4, n.º 12 |
| `breaking/device/hit` | n.º 4, n.º 12 |
| `breaking/glass/break` | n.º 4 |
| `breaking/glass/crack` | n.º 4 |
| `breaking/glass/fall` | n.º 4 |
| `breaking/glass/hit` | n.º 4 |
| `breaking/metal/break` | n.º 4, n.º 12 |
| `breaking/metal/crack` | n.º 12 |
| `breaking/metal/fall` | n.º 4, n.º 12 |
| `breaking/metal/hit` | n.º 12 |
| `breaking/wood/break` | n.º 4, n.º 12, n.º 13 |
| `breaking/wood/crack` | n.º 12 |
| `breaking/wood/fall` | n.º 12 |
| `breaking/wood/hit` | n.º 12 |
| `tool/crowbar` | n.º 12, n.º 13 |
| `tool/hammer` | n.º 12 |
| `tool/saw` | n.º 14 |
| `tool/scissors` | n.º 15 |
| `tool/screwdriver` | n.º 16 |
| `tool/wrench` | n.º 12, n.º 17 |

## O que falta ouvir no jogo

- Bater num zumbi, numa parede e no ar com espada, picareta, pé de cabra, ferramenta de pedra e de madeira, e o bastão, a adaga e o karambit. Um som só por golpe.
- Gastar uma arma até quebrar.
- Minerar com a ferramenta certa: continua o som do jogo.
- Os cinco tipos de forno: acender, trabalhar um minuto sem emenda, apagar. Quatro fornos juntos. Sair e voltar ao mundo.
- Quebrar móveis de madeira, vidro e metal.
- Dois jogadores: cada um ouve o golpe do outro uma vez.
- Volume contra os zumbis, as armas de fogo e a música.
