# W.I.T.H.E.R. War Drone (o Wither como robô voador)

Pedido do dono (25/12/2026): liberar a invocação do Wither e o Wither Skeleton, invocar com itens que combinam com o
pack, dar drops de tier 3 e 4 do Mekanism e de fabricação de armas e munição, e fazer o Wither ser um robô voador.
Sem mod novo. Todo texto que o jogador lê sai no idioma dele: inglês, espanhol ou português.

| Parte | Arquivo |
|---|---|
| Bloco do núcleo, dano e desenho do robô | `pack/kubejs/startup_scripts/drone_wither.js` |
| Modelo (gerado) | `pack/kubejs/startup_scripts/drone_wither_modelo.js` |
| Invocação, receitas, escala por dia | `pack/kubejs/server_scripts/drone_wither.js` |
| Página do JEI | `pack/kubejs/client_scripts/drone_wither.js` |
| Drops | `pack/kubejs/data/minecraft/loot_tables/entities/wither.json` |
| Nome, legendas, mensagens de morte, sons, texturas de reserva | `pack/resourcepacks/Apocalypse Survival - Ambiente/assets/minecraft/` |
| Gerador do modelo e das texturas | `scripts/gen_drone_wither.py` (`--previa PASTA` desenha fora do jogo) |
| Quests "War Drone Core" e "Rotors Turning" | `scripts/gen_quests.py` (capítulo 7, opcionais) |
| Autoteste | `test-kit/kubejs/server_scripts/zz_selftest_drone.js` |

## O que bloqueava

- **Wither**: a regra `onjoin` "só zumbis" do In Control tirava o Wither do Overworld e da dimensão do Lost Cities.
  O `minecraft:wither` entrou nas duas listas de exceção de `config/incontrol/spawn.json`.
- **Wither Skeleton**: não estava bloqueado no Nether (as regras só valem no Overworld e no Lost Cities), e a fortaleza
  continua com ele na lista de spawn. Nada mudou: ele nasce só na fortaleza do Nether e segue barrado no Overworld,
  junto com esqueleto, aranha, creeper, blaze e enderman. O autoteste confere os dois lados.

## Invocação

Célula 3x3 deitada no chão (o esqueleto de um quadricóptero), com o **W.I.T.H.E.R. Drone Core** em cima do centro:

```
F S F     F = Encased Fan (Create): os 4 rotores
S C S     S = bloco de aço de qualquer mod
F S F     C = Steel Casing (Mekanism), com o núcleo em cima
```

Receita do núcleo (bancada), com duas rotas para o "cérebro" (B):

```
P E P     P = chapa de aço            E = circuito elite
K B K     K = Kit de Armeiro T4       B = Wither Skeleton Skull OU circuito ultimate
N T N     N = Núcleo Mutante          T = Turbine Engine (TFMG)
```

- Kit T4, circuito elite e turbina põem a luta no fim do meio do jogo (capítulo 7). O Núcleo Mutante pede caçar
  mutantes. Quem não quer ir ao Nether troca o crânio pelo circuito ultimate.
- Se faltar bloco, a mensagem na tela diz o que falta; depois é só clicar no núcleo com o botão direito.
- O jeito vanilla (areia das almas e 3 crânios) não funciona, nem com ejetor: a tag
  `minecraft:wither_summon_base_blocks` fica vazia.
- A partida leva 11 s e termina com a explosão vanilla. O drone quebra blocos: ligar longe da base.

## Luta

- Vida e armadura seguem a curva por dia dos zumbis (`difBonusAtual`), sem o bônus de zona.
- **Blindagem reativa**: no máximo 15 de dano por segundo, somando tudo. Sem isso, as armas do pack matavam os 300 de
  vida em uns 2 segundos. Com 300 de vida, a luta leva pelo menos 20 s. Ajuste em `WD_TETO_SEGUNDO`.
- IA, tiros e escudo abaixo de metade da vida são os do Wither vanilla.

## Drops

A **Nether Star** vem do código do jogo e continua garantida. A tabela soma, em toda morte:

| Item | Quantidade |
|---|---|
| Circuito elite / ultimate | 2–4 / 1–2 |
| Liga reforçada / atômica | 4–8 / 2–4 |
| Upgrade de velocidade ou energia | 2 sorteios de 1–2 |
| Tier Installer elite (75%) ou ultimate (25%) | 35% de chance |
| Kit de Armeiro T3 / T4 | 1–2 / 1 |
| Peças de arma do Immersive Engineering (cano, percussor, tambor, componente de aço) | 2 sorteios |
| Large Gunpowder Pile (Create TaCZ Automation) | 6–10 |
| Casing Set (jogo de estojos) do Round Assembler, `kubejs:ammo_matrix_recipe_*` (.50 BMG, .338, foguete RPG ou .500) | 2–4 de um tipo |
| Cápsulas (.50 BMG, .338 ou RPG) | 1 tipo |

Bônus: mais 1 sorteio a partir do dia 100, outro no dia 200 e mais 2 no dia 300.

## Desenho do robô

- O evento `RegisterRenderers` do Forge troca o renderizador do Wither por um `EntityRenderer` criado com o
  `JavaAdapter` do Rhino. Os métodos usam o nome SRG (`m_7392_` = render, `m_5478_` = getTextureLocation).
- A cabeça mira o alvo principal e cada torreta mira o alvo da sua cabeça lateral do Wither. Os rotores aceleram na
  partida, as luzes falham com pouca vida e o robô cai girando ao morrer.
- O casco se inclina para onde voa e a cabeça desconta essa inclinação. Os ângulos dos rotores e das luzes são somados quadro a
  quadro (`wdVoo`): multiplicar o relógio pela velocidade faz o ângulo saltar quando a velocidade muda.
- Se a criação falhar, volta o modelo vanilla com a textura de reserva de metal do pack Ambiente.
- Modelo e texturas são próprios (gerados por script). Os sons só apontam para sons do jogo e de mods que o pack já tem.
