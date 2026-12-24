# Torre de Monitoramento (26.12.6.0)

Torre de defesa de base: um bloco com **4 suportes laterais (N, E, S, W: norte, leste, sul, oeste)**, cada um com uma arma do TaCZ que o
jogador coloca na GUI. A torre gasta **FE** o tempo todo, usa a **munição da própria arma** (balas soltas ou Ammo
Box) e atira **sozinha** em mobs hostis no setor de cada face. Nunca atira em jogador, pet, aldeão ou animal
passivo, nem através de blocos. Proposta aprovada: `docs/proposta-torre-monitoramento.md`.

Feita como as outras máquinas do pack (sem jar novo): **Multiblocked2 + KubeJS + geradores Python**.

| Arquivo | O que faz |
|---|---|
| `ldlib/assets/mbd2/machine/torre_monitoramento.sm` | máquina do MBD2: slots, FE, GUI fixa (gerado por `scripts/gen_torre_sm.py`) |
| `kubejs/startup_scripts/torre_monitoramento.js` | constantes (`global.TORRE`), itens de upgrade, peças do modelo, parte dinâmica da GUI, travas de segurança |
| `kubejs/server_scripts/torre_monitoramento.js` | varredura, mira, disparo, munição, energia, dono, receitas, `/torre_info` |
| `kubejs/client_scripts/torre_monitoramento.js` | desenho (base, cúpula, garfos, LEDs e a arma de cada face), animação de mira, recuo e som |
| `scripts/gen_torre_art.py` | texturas, modelos das peças, chips de upgrade (32x32), textura da GUI e ícones dos botões (`gui/torre_icones.png`, em 2x) |

## Player guide (English)

The whole tower is in English in game (also with the game in Portuguese): items, screen, face states, tooltips,
the Blueprint, the quests and the JEI page.

**Monitoring Tower.** Defends your base on its own against zombies and mutants. Put up to **4 TaCZ guns** in it
(one per face: **N, E, S, W**), ammo for those guns in the **Ammo** slots and power (**FE**) from the top or the
bottom. Each face covers 90° horizontally; a block placed against a face obstructs it, and the tower never
shoots through blocks. It never aims at players, pets or animals. Only the owner (whoever placed it) and their
FTB team can open or break it.

**Screen.**
- Top right: master switch (green check = **On**, red "no" sign = **Off**). Each face row has its own switch.
- Face row: letter, gun slot, state (*Ready, Aiming, Firing, Reloading, No ammo, Obstructed, Face off, No power,
  Not accepted, Tower off, Preparing, Gun jammed*) and magazine/reserve (`25/30 + 103`).
- **AI:** target priority (*Nearest, Strongest, Fastest, Armored*), only with the AI Targeting upgrade.
- **RS:** redstone control (*Any*: ignores redstone; *High*: works only with a signal; *Low*: only without one).
- Target filters: **Zombie, Mutant, Other** (other hostile mobs) and **Named** (also shoots name-tagged mobs).
- Info box: tower state, current target (name, health, distance, face) and power use.

**Upgrades** (one slot per type):

| Item | Effect |
|---|---|
| Tower Upgrade Board | blank board, base of the upgrades |
| Tower Upgrade: Range I / II / III | radius 24 / 32 / 40 blocks (base 16); +5 FE/t idle per level |
| Tower Upgrade: Efficiency I / II / III | saves 15% / 30% / 45% of the bullets when reloading (stacks with Bullet Saver, 75% cap) |
| Tower Upgrade: AI Targeting | unlocks the target priority (chapter 7, Mekanism) |

**Blueprint: Monitoring Tower** comes from the quest "Tower blueprint" (Fortress chapter), the blueprint table
and airdrops; it is not consumed by the recipe.

## Como funciona

- **Faces e setor.** Cada face cobre ±45° na horizontal, de 60° para cima a 35° para baixo, a partir do pivô do
  suporte. O suporte gira 180°/s; a face só atira com a mira a até 3° do alvo.
- **Face obstruída.** Bloco com colisão encostado na lateral (inclusive cabo, cano, vidro) desliga a face:
  não detecta nem atira ("Obstructed", LED vermelho). Energia e itens entram **só por cima e por baixo**.
- **Linha de visão.** Raycast de bloco (colisão) do pivô até o peito e até os olhos do alvo; vidro e folhas
  bloqueiam. A face também não atira se houver um protegido (jogador, pet, aldeão, passivo) na linha de fogo;
  depois de 2 s sem linha de fogo ela troca de alvo.
- **Alvos.** Só `Enemy` (hostil). Nunca: jogador, mob com dono (lobo, gato...), aldeão, passivo, mob com nome
  (opcional na GUI). Filtro na GUI: zumbis, mutantes, outros hostis, com nome.
- **Varredura** a cada 10 ticks (fase diferente por torre) e até 8 raycasts por face; o alvo travado é revalidado a
  cada 5 ticks. Torre ociosa (sem alvo, sem recarga, armas em repouso) não faz nada fora da varredura.
- **Disparo de verdade do TaCZ.** Cada face tem um `FakePlayer` ("[Torre]", nome interno, não aparece) que segura a **mesma pilha** do slot.
  A torre o posiciona na boca do cano, aponta e chama `IGunOperator.shoot`: a bala é a da arma (dano, dispersão
  de mira, penetração, efeitos), passa pelos eventos do TaCZ e do Apotheosis Modern Ragnarok e gasta durabilidade
  (TACZ: Durability) como na mão do jogador. Recarga e ferrolho seguem os tempos da arma (o FakePlayer não
  "tica", então a torre conta o tempo). Os atributos da arma (afixos, gemas) valem no atirador.
- **Recusadas na v1:** armas explosivas (RPG, lança-granadas: "Not accepted") e armas que usam munição de
  inventário/dummy.
- **Mobs não miram no atirador falso** (`LivingChangeTargetEvent`) e uma trava no `EntityHurtByGunEvent$Pre`
  cancela qualquer dano da torre num protegido.

## GUI

**Tudo em inglês** (pedido do dono, 26.12.6.0): os textos ficam fixos no código e nas chaves `*.torre*` de
`en_us.json` **e** `pt_br.json` (as duas em inglês), então o jogo mostra inglês mesmo com o idioma em pt_br.

Tela de 256x256 medida para a fonte do pack (resource pack Last Days: letras de 7 px, mais largas que as do
vanilla), sem nada sobreposto: cabeçalho com o título e o **liga/desliga geral**; 4 linhas de face (letra, slot da
arma, estado, pente/reserva e o **liga/desliga da face**); à direita os painéis **Ammo** (3x3) e **Upgrades** (IA,
Alcance, Eficiência), com o título dentro de um cabeçalho; botões **AI** (prioridade, só com o upgrade) e **RS**
(Any / High / Low); os 4 filtros (Zombie, Mutant, Other, Named) com mini-ícone; caixa de informações (estado,
alvo, energia) e o inventário.

Os liga/desliga são como o botão do Ammo Refill Card: quadrados, ícone de **check verde** (ligado) ou de
**proibido** (desligado), com base de aço em gradiente, brilho, sombra e borda amarela com o mouse em cima.
Tooltip: título **On** (verde) / **Off** (vermelho), uma linha de descrição e **Click: turn on/off**. Os ícones
ficam em `textures/gui/torre_icones.png` em 2x (32 px de textura para 16 px de GUI). Os slots de upgrade imitam
os chips (fundo de placa na cor do tipo, faixa colorida, contatos dourados) e mostram a silhueta apagada do chip
quando vazios.

**Chips de upgrade** (32x32): placa de circuito com bisel e sombra, conector de contatos dourados, trilhas, vias e
componentes SMD, chip central preto com pinos, reflexo e o emblema do tipo brilhando (mira = Alcance, bala =
Eficiência, olho = IA), cor por tipo (azul, verde, roxo; a placa base é cinza-esverdeada com o soquete vazio) e a
marca **I / II / III** (ou **AI**) numa plaquinha no canto.

**Dono:** quem coloca vira dono. Só o dono e o time dele (FTB Teams) abrem a GUI ou quebram a torre; admin (op)
no criativo também.

## Energia, munição e upgrades

| | Valor |
|---|---|
| Buffer | 100.000 FE (entrada até 5.000 FE/t, por cima/baixo) |
| Espera | 10 FE/t (+5 FE/t por nível de Alcance) |
| Combate | 40 FE/t |
| Por tiro | 100 FE |

| Upgrade | Efeito | Receita |
|---|---|---|
| Alcance (Range) I / II / III | +8 / +16 / +24 blocos (base 16) | luneta + vidro; Mk I + 2 componentes eletrônicos + luneta; Mk II + processador de engenharia + circuito avançado |
| Eficiência (Efficiency) I / II / III | 15% / 30% / 45% das balas da recarga não saem do estoque | pólvora + mecanismo de aço; Mk I + 2 componentes de aço + componente eletrônico; Mk II + 2 ligas reforçadas + circuito avançado |
| IA (AI Targeting) | libera a prioridade: Nearest / Strongest / Fastest / Armored | placa + 2 circuitos avançados + liga infundida + núcleo mutante (capítulo 7, Mekanism) |

A Eficiência é aplicada na recarga (probabilística por bala), até 75%. Para um upgrade novo do mesmo tipo basta o
item e uma entrada em `global.TORRE.UPGRADES`; um tipo novo pede também um slot no `.sm`.

**Receita da torre** (bancada, `apocalypse:torre/torre_monitoramento`): chapa de aço, observador e chapa em cima;
mecanismo de aço, **Blueprint: Monitoring Tower** (`kubejs:projeto_torre`, não é gasto) e mecanismo de aço no
meio; chapa, mecanismo de precisão e chapa embaixo. O projeto vem da quest "Tower blueprint" (Fortaleza, depois
da 1ª arma), da tabela de projetos e do airdrop.

## Diagnóstico

`/torre_info <x y z>` (op): estado de cada face, arma, alvo, mira, reserva de munição, último resultado do TaCZ,
energia, upgrades e dono.

## Testes (servidor dedicado + cliente, 24/12/2026)

Roteiro em `tools/teste_server/kubejs/server_scripts/zz_teste_torre.js` (fora do git, `/torre_teste ...`).

- **Cenário** (`montar`): torre com Glock (N), M4A1 com afixos (L), escopeta db_long (S) e RPG-7 (O); Alcance Mk I,
  Eficiência Mk I e IA. Em 30 s: matou 2 zumbis, 1 husk e o zumbi mutante (150 de vida); **0 acertos** em lobo
  domesticado, aldeão, vaca, no zumbi atrás do aldeão, no zumbi atrás da parede e no zumbi fora do alcance; RPG-7
  "Não aceita". Munição e durabilidade (`Damage`) gastas na pilha da arma.
- **Face obstruída** (`obstruir`): pedra encostada na face O e cabo universal do Mekanism na face L: as duas ficam
  "Obstruída" e não atiram.
- **Afixos do Apotheosis Modern Ragnarok** (`afixos`, M4A1 ancient contra um zumbi de 2000 de vida e 10 de
  armadura): **funcionaram** crítico (`crit_chance`/`crit_damage`, 7,0 → 13,3 em ~28% dos tiros), **sangramento**
  (`attributeslib:bleeding`, com o dano do sangramento), **fragilizar** (`sundering`), **ferida grave**
  (`grievous`) e **dano de fogo** (`fire_damage` → efeito `fire_dot`). Não medidos: `armor_squash` (sem efeito
  visível no teste), `life_steal` (o atirador falso não perde vida) e `eldritch` (só com mira ADS do jogador; não
  apareceu). Gemas não foram testadas.
- **Desempenho**: 20 torres ociosas ≈ 0,03 ms/tick cada; 20 torres em combate total (80 armas atirando, ~110
  acertos/s) 8,8 ms/tick, servidor a 20 TPS.
- **Cliente** (entrando no servidor dedicado): as 4 armas aparecem nos suportes com o modelo 3D do TaCZ, apontam
  para fora da própria face e giram para o alvo; LEDs por estado; GUI com estado de cada face, munição, upgrades,
  botões e energia; quem coloca vira dono e outro jogador recebe "Esta torre é de ..." ao tentar abrir.

### Teste 2 (inglês, layout e botões novos; servidor dedicado + cliente, 24/12/2026)

- Com o jogo em **pt_br**, tudo da torre aparece em inglês: título, estados das faces (*Ready, Firing, Face off,
  Not accepted*...), botões, tooltips, caixa de informações, nomes e tooltips dos itens, o Blueprint, a página do
  JEI e a mensagem de recusa ao dono ("This tower belongs to ...").
- Layout sem sobreposição na fonte do pack (GUI escala 3, 1600x900): liga/desliga dentro do cabeçalho, títulos
  Ammo/Upgrades com folga, filtros sem encostar, alvo longo cortado (`Target: Big Long N. ♥992 · 8.2 m · E`).
- Tooltips no formato do Ammo Refill Card: **On**/**Off** colorido, descrição e "Click: turn on/off"; AI e RS
  listam as opções com a atual marcada. Face e filtro desligados mostram o ícone de proibido.
- A trava de segurança segue valendo: um zumbi atrás do aldeão do cenário (face E) não é alvo; no alto, acima da
  linha do aldeão, a face E atira ("Firing", "IN COMBAT").

### Achados do teste (Rhino/KubeJS deste pack)

- O The Hordes (`pauseEventServer = true`) congela o mundo sem jogador online: a torre também para (não é bug).
- `Math.PI` é `undefined`; `Vec3.x()`/`.x` não resolvem (use `vec.get(Axis)`); `setYRot`/`setXRot` e o `moveTo`
  de 5 argumentos não existem (use `setRotation` do KubeJS); `level.getGameTime()` não existe (use
  `server.getTickCount()`); `level.dimension()`/`entity.level()` dão "not a function" (use `getDimension()`,
  `getLevel()`); `getUUID()` → `getUuid()`.
- `LabelWidget(x, y, texto)` e `SoundPlayManager.playClientSound(..., SoundData, ...)` são ambíguos no Rhino.
- O texto de `LabelWidget` passa por `String.format`: `%` vira "Format error" (use `%%`).
- `new ResourceTexture('ns:caminho')` é ambíguo (String | ResourceLocation): use o construtor de 5 argumentos com
  um `ResourceLocation` pronto.
- `widget.setHoverTooltips(listaJava)` cai na sobrecarga `Component...` do KubeJS, que junta tudo numa linha só:
  preencha `widget.getTooltipTexts()` direto (uma linha por `Component`).
