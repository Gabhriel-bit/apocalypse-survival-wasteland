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
| `kubejs/client_scripts/torre_monitoramento.js` | desenho (base, cúpula, garfos, hastes, LEDs e a arma de cada face), medida da arma, animação de mira, recuo, som e clarão, e a textura das partículas do bloco |
| `scripts/gen_torre_art.py` | texturas, modelos das peças, chips de upgrade (32x32), textura da GUI e ícones dos botões (`gui/torre_icones.png`, em 2x) |

## Player guide (English)

Items, screen, face states, tooltips, tower messages, the Blueprint, the quests and the JEI page are in English, Spanish
and Portuguese and follow the player's language. "Monitoring Tower" and "Blueprint" stay as names in the three languages.
This guide uses the English texts.

**Monitoring Tower.** Defends your base on its own against zombies and mutants. Put up to **4 TaCZ guns** in it
(one per face: **N, E, S, W**), ammo for those guns in the **Ammo** slots and power (**FE**) from the top or the
bottom. Each face covers 120° horizontally, so neighbor faces overlap and both fire on the diagonals. Guns tilt up to
90° down at any distance, and 60° up, or 90° up for mobs within 5 blocks of the tower horizontally; a block
placed against a face obstructs it, and the tower never shoots through blocks. It never aims at players, pets or animals. Only the owner (whoever placed it) and their
FTB team can open or break it.

**Screen.**
- Top right: master switch (green check = **On**, red "no" sign = **Off**). Each face row has its own switch.
- Face row: letter, gun slot, state (*Ready, Aiming, Firing, Reloading, No ammo, Obstructed, Face off, No power,
  Not accepted, Tower off, Preparing, Clearing jam, Broken, Repairing*) and magazine/reserve (`25/30 + 103`).
- **Ammo:** 4 slots, one under the other; each holds up to **3 stacks** of one ammo type (192 loose 9 mm rounds,
  90 of .338...). The number next to the slot is the total. Hoppers, pipes and AE2 insert from the top or bottom.
- Jammed guns (TACZ: Durability) are cleared and reloaded on their own; with no target the tower tops up the
  magazine. Guns with overheat do not heat up or lock while mounted (back to normal when taken out).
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
| Tower Upgrade: Auto Repair | repairs the mounted guns with FE, only the durability lost in the tower: 100 FE per point, 4 points/s per gun, keeps 2,000 FE for firing. A worn-out gun fires again by itself after 20 points, about 5 s (chapter 5, Immersive Engineering) |

The upgrade column shows, next to each slot, what it does now: AI *On*, the range (`40 m`), the bullets saved
(`-45%`) and the repair state (*Fixing*, *Idle*, *No FE*).

**Blueprint: Monitoring Tower** comes from the quest "Tower blueprint" (Fortress chapter), the blueprint table
and airdrops; it is not consumed by the recipe.

## Como funciona

- **Faces e setor.** Cada face cobre ±60° na horizontal (`TORRE.ARCO`), de 60° para cima a 90° para baixo, a
  partir do pivô do suporte. Alvo a até 5 blocos do centro na horizontal tem regra própria: ver *Perto da torre*. Os setores vizinhos se sobrepõem em 30°: a diagonal exata entre duas faces é coberta
  pelas duas. Com ±45° ela ficava de fora (ponto cego do teste-2): o pivô fica 0,56 bloco fora do centro, então um
  mob na diagonal do bloco está a mais de 45° das duas faces. O bloco do canto (diagonal) não obstrui face nenhuma;
  ele só tira a linha de visão do que estiver atrás dele. O suporte gira 180°/s; a face só atira com a mira a até 3° do alvo.
- **Perto da torre** (`TORRE.PERTO`, 26.12.8.0). Alvo a até 5 blocos do centro na horizontal, 5 inclusive: a arma inclina
  até 90° também para cima. Com mais de 60° para cima ou de 35° para baixo, o lado do alvo é medido do centro do bloco, não do
  pivô, e a até 1 bloco do centro qualquer face com arma o pega. O alvo já travado só sai dessa regra a 5,5 blocos, ou 5° aquém
  dessas inclinações, para quem anda em cima da linha não travar e soltar. Alvo a menos de 0,15 bloco da vertical da arma: ela
  aponta reto e não gira.
- **Torre no alto** (26.12.8.0). Para baixo a inclinação vai até 90° em qualquer distância, com o lado do alvo medido do pivô, como no
  mesmo nível. Não sobra faixa sem tiro no chão: o limite passa a ser só o alcance. Zumbi no chão, em blocos do centro:

  | Base da torre | Sem Range | Range I | Range II | Range III |
  |---|---|---|---|---|
  | a 5 blocos do chão | 15,0 | 23,4 | 31,5 | 39,6 |
  | a 10 | 12,1 | 21,6 | 30,2 | 38,6 |
  | a 15 | 4,0 | 18,3 | 28,0 | 36,9 |
  | a 20 | não alcança | 12,5 | 24,6 | 34,3 |

  - **Linha de visão (`TORRE.BAIXO`):** com mais de 35° para baixo ou de 60° para cima conta só a linha até o peito, que é onde a bala
    vai. Com menos, vale peito ou olhos, como sempre foi.
  - **O que a própria torre tapa:** mob bem em cima do centro com os pés a menos de 3,8 blocos da base da torre, e o mesmo para
    baixo sem coluna (pés a menos de 5,2 abaixo). Uma base larga embaixo da torre também tapa o pé dela:
    no teto de uma sala de 7 x 7, no meio ou num poste de três blocos, ela não vê quem está encostado na parede; na borda do teto,
    acerta quem está logo abaixo dela.
    Direto no meio desse teto, a 4 blocos do chão, a borda só deixa ver o peito de quem está a mais de 20 blocos; no poste de três, a
    mais de 6 (contas, para zumbi em frente a uma face).
- **Face obstruída.** Bloco com colisão encostado na lateral (inclusive cabo, cano, vidro) desliga a face:
  não detecta nem atira ("Obstructed", LED vermelho). Energia e itens entram **só por cima e por baixo**.
- **Linha de visão.** Raycast de bloco (colisão) do pivô até o peito e até os olhos do alvo; vidro e folhas
  bloqueiam. A face também não atira se houver um protegido (jogador, pet, aldeão, passivo) na linha de fogo;
  depois de 2 s sem linha de fogo ela troca de alvo.
- **Alvos.** Só `Enemy` (hostil). Nunca: jogador, mob com dono (lobo, gato...), aldeão, passivo, mob com nome
  (opcional na GUI). Filtro na GUI: zumbis, mutantes, outros hostis, com nome.
- **Varredura** a cada 10 ticks (fase diferente por torre) e até 8 raycasts por face, do alvo de maior prioridade para o de menor; se nenhum dos 8
  está à vista, a varredura seguinte olha os 8 seguintes (uma horda embaixo do teto não esconde os outros). O alvo travado é revalidado a
  cada 5 ticks. Torre ociosa (sem alvo, sem recarga, armas em repouso) não faz nada fora da varredura.
- **Disparo de verdade do TaCZ.** Cada face tem um `FakePlayer` ("[Torre]", nome interno, não aparece) que segura a **mesma pilha** do slot.
  A torre o posiciona na boca do cano, aponta e chama `IGunOperator.shoot`: a bala é a da arma (dano, dispersão
  de mira, penetração, efeitos), passa pelos eventos do TaCZ e do Apotheosis Modern Ragnarok e gasta durabilidade
  (TACZ: Durability) como na mão do jogador. Recarga e ferrolho seguem os tempos da arma (o FakePlayer não
  "tica", então a torre conta o tempo). Os atributos da arma (afixos, gemas) valem no atirador.
- **O atirador é posto parado antes de cada tiro.** A bala do TaCZ soma a velocidade de quem atira. O infectado de elite com o afixo
  *Knocking* (Champions) empurra quem o fere, e o `FakePlayer` não tem tick que gaste o empurrão: guardava uns 10 blocos/tick para
  sempre, e toda bala saía até uns 20° fora. A face gastava munição e arma sem ferir mais ninguém, mesmo com outro alvo ou com a torre
  recolocada, até o servidor fechar. O coice de algumas armas (`recoil_push`) somava do mesmo jeito. `setDeltaMovement(0)` resolve.
- **Alvo colado na torre.** A boca do cano ficava dentro dele, e a bala que nasce dentro de um corpo nunca o acerta. `tmsSaida` vê se o
  corpo do alvo cobre o pivô ou a linha até a boca; nesse caso a bala sai da beira de cima do bloco, se dali até o peito não houver
  nada no caminho. Nos outros casos nada muda.
- **Arma emperrada** (TACZ: Durability marca `Jammed` na arma e cancela o tiro): a face fica *Clearing jam* por meia
  recarga da arma (mín. 1 s), tira a marca (o mesmo que o `UnjamPacket` do mod) e, se o pente estiver em 1/4 ou
  menos, recarrega. Antes a face ficava "Gun jammed" para sempre (teste-2, MG338 em 1/75).
- **Arma gasta até o fim.** O TaCZ responde que o tiro saiu, e só depois o TACZ: Durability cancela a bala. Ele cancela com o dano da
  arma **igual** ao máximo dela (1000 no fuzil e na metralhadora, 800 na pistola, 1200 na submetralhadora...) e a opção `FireOnZero`
  desligada nos dados da arma; com um ponto a menos ela ainda atira, e a munição no pente não conta. `tmsGasta` faz essa mesma
  pergunta ao mod antes de tudo: a face larga o alvo, volta ao repouso, não recarrega nem gasta nada e mostra *Broken*. Com Auto
  Repair e desgaste ganho na torre, mostra *Repairing* e volta a atirar sozinha depois de 20 pontos reparados (`TORRE.REPARO.volta`,
  uns 5 s), ou antes, se não houver mais o que reparar: sem essa folga ela daria um tiro por ponto. As outras faces não mudam.
- **Desenho da arma** (26.12.8.0, só no cliente; mira, linha de visão e origem da bala não mudam).
  - **Afastar da torre:** nivelada, a arma fica onde sempre ficou. Inclinada, o garfo avança da placa o que aquela arma precisa para o
    carregador, a caixa de munição ou a mira não entrarem no bloco, no máximo 0,6 bloco, com uma haste (`torre_peca_haste`) até a
    placa. A conta vem da própria arma (`tmcPontos`): o modelo do TaCZ é desenhado uma vez para uma lista de pontos, com os acessórios
    que tem, e `tmcTabela` tira dali o avanço a cada 5°. Leva uns 30 ms por combinação de arma e acessórios, uma vez só.
  - **Som, recuo e clarão:** um de cada por bala que saiu. O servidor avisa cada uma (`gunFirePost` do TaCZ, que só vem depois de
    a bala nascer) pelo `TORRE.CANAL_TIRO`, a até 48 blocos. Antes o som e o recuo seguiam a cadência de fábrica enquanto a face
    dizia *Firing*, e passavam do número de tiros.
  - **Clarão:** sai do ponto mais à frente da arma desenhada, com silenciador se houver. O cliente cria o fogo e a fumaça, que
    duram 4 e 6 ticks. O Weather2 empurra toda partícula a céu aberto, e mais forte no alto: as de antes viviam até 2 s e saíam
    voando.
  - **Borda da tela:** o MBD2 só desenha a máquina quando a caixa `renderingBox` do `.sm` está na tela, e sem ela vale o bloco. A da
    torre tem 3,5 blocos para cada lado do centro (`DESENHO` em `scripts/gen_torre_sm.py`).
- **Partículas do bloco** (quebrar, bater, correr, cair): o renderizador customizado do MBD2 não diz qual é a textura delas, e saía a
  roxa e preta. `tmcParticulas` põe no lugar uma cópia dele que responde com a textura do corpo da torre.
- **Recarga tática:** sem alvo e com o pente incompleto, a face recarrega (antes só recarregava no pente vazio).
- **Superaquecimento** (MG338, Migraine 3, RPD, Minigun...): o calor e a trava ficam na pilha da arma; a torre zera
  os dois antes e depois de cada tiro (`IGun.setHeatAmount`/`setOverheatLocked`). Fora da torre a arma volta ao
  normal (o FakePlayer não "tica", então o calor nunca esfriava e a arma travava).
- **Recusadas na v1:** armas explosivas (RPG, lança-granadas: "Not accepted") e armas que usam munição de
  inventário/dummy.
- **Mobs não miram no atirador falso** (`LivingChangeTargetEvent`) e uma trava no `EntityHurtByGunEvent$Pre`
  cancela qualquer dano da torre num protegido.

## GUI

**Nos três idiomas** (decisão do dono, 26.12.8.0; substitui o "tudo em inglês" da 26.12.6.0). O inglês continua sendo a
base e não mudou. Em espanhol e português a tela, os objetos, as dicas, o JEI e os avisos usam os textos de `lang/es_es.json`
e `lang/pt_br.json`: `apocalypse.torre.*` em `assets/apocalypse`, `gui.kubejs.torre.*` e `item.kubejs.upgrade_torre_*` em
`assets/kubejs`. "Monitoring Tower" fica como nome próprio.

- Botões e dicas são desenhados no cliente e passam por `global.TS`.
- Os rótulos (estado, alvo, energia, letra da face, coluna de melhorias) o servidor manda já escritos. Por isso passam por
  `global.TL(jogador, texto)` e `global.TK(jogador, chave)` (`startup_scripts/textos.js`), que usam o idioma que o jogador
  informou ao servidor. O nome do mob na linha do alvo vem do servidor: num servidor dedicado ele sai em inglês.
- As letras das faces são N, E, S, W em inglês, N, E, S, O em espanhol e N, L, S, O em português.
- `testes/unit/torre_textos.test.js` mede cada texto com a fonte do pack e reprova se um não couber ou ficar em inglês. Alguns textos
  são mais curtos que a frase completa por causa do espaço: *Reparación/Reparo* na linha de estado, *Etiqueta* no filtro
  de nome em espanhol, *Repara* e *Espera* na coluna de melhorias e *Balas* no título da munição em espanhol.

Tela de 288x256 medida para a fonte do LAST DAYS, que saiu na 26.12.6.0 (letras de 7 px, mais largas que as do
vanilla), sem nada sobreposto: cabeçalho com o título e o **liga/desliga geral**; 4 linhas de face (letra, slot da
arma, estado, pente/reserva e o **liga/desliga da face**); à direita duas colunas de 4 slots, **Ammo** e
**Upgrades** (IA, Alcance, Eficiência, Reparo), com o título num cabeçalho e, à direita de cada slot, um nicho
escuro com o número de balas do grupo / o estado do upgrade (o número do Minecraft não é desenhado em cima das
balas: `SlotWidget.setItemHook` devolve a pilha com 1 só para o desenho); botões **AI** (prioridade, só com o upgrade) e **RS**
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
Eficiência, olho = IA, chave de boca = Auto Repair), cor por tipo (azul, verde, roxo, laranja; a placa base é
cinza-esverdeada com o soquete vazio) e a marca **I / II / III** (ou **AI** / **AR**) numa plaquinha no canto.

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

| Auto Repair | repara 1 ponto a cada 5 ticks por arma (4/s), 100 FE por ponto, só com 2.000 FE de folga; nunca além do desgaste ganho na torre | placa + bigorna + 2 componentes eletrônicos do IE + mecanismo de aço (capítulo 5) |

**Desgaste da torre.** Cada arma guarda na NBT (`TorreDesgaste`) quanto perdeu de durabilidade montada numa torre: a
face compara o dano da arma tick a tick (antes do reparo, que roda primeiro no tick) e soma o aumento. O valor é
sempre limitado ao dano atual (se o jogador consertou a arma fora, ele cai junto). O Auto Repair só desconta desse
valor: o desgaste do uso do jogador fora da torre nunca é reparado. Em fogo automático contínuo (~5 pontos/s) o
reparo (4/s) fica um pouco atrás e alcança quando a torre para.

**Munição em grupos.** Trait `municao` (4 slots visíveis, funil/pipe/AE2 por cima e por baixo) e `municao_extra`
(8 escondidos, sem automação): o grupo g é o visível g e os escondidos g e g+4, um tipo de munição por grupo. A cada
5 ticks a torre arruma: o visível fica com no máximo meia pilha (32 de 9 mm, 15 de .338) enquanto os escondidos têm
espaço, então o funil sempre acha lugar no slot visível até o grupo ter 3 pilhas; pilha de outro tipo vai para um
grupo do mesmo tipo ou vazio (sem lugar, cai em cima da torre); torre antiga de 9 slots é migrada do mesmo jeito.
As pilhas do TaCZ variam por calibre (.338 = 30, .308 = 48, 7,62x39 = 60, 9 mm = 64), então "3 pilhas" é 3x o
tamanho do calibre.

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

### Teste 2 (antes da tradução: inglês, layout e botões novos; servidor dedicado + cliente, 24/12/2026)

- Com o jogo em **pt_br**, tudo da torre aparece em inglês: título, estados das faces (*Ready, Firing, Face off,
  Not accepted*...), botões, tooltips, caixa de informações, nomes e tooltips dos itens, o Blueprint, a página do
  JEI e a mensagem de recusa ao dono ("This tower belongs to ...").
- Layout sem sobreposição na fonte do pack (GUI escala 3, 1600x900): liga/desliga dentro do cabeçalho, títulos
  Ammo/Upgrades com folga, filtros sem encostar, alvo longo cortado (`Target: Big Long N. ♥992 · 8.2 m · E`).
- Tooltips no formato do Ammo Refill Card: **On**/**Off** colorido, descrição e "Click: turn on/off"; AI e RS
  listam as opções com a atual marcada. Face e filtro desligados mostram o ícone de proibido.
- A trava de segurança segue valendo: um zumbi atrás do aldeão do cenário (face E) não é alvo; no alto, acima da
  linha do aldeão, a face E atira ("Firing", "IN COMBAT").

### Teste 3 (travamento, overheat, diagonal, Ammo e Auto Repair; servidor dedicado + cliente, 24/12/2026)

- **Arma emperrada** (`/torre_teste armas`: MG338 com 1/75 e `Jammed`, Glock emperrada): *Clearing jam* por ~3 s,
  depois *Reloading* (pente em 1/4 ou menos) e *Firing*. Antes ficava "Gun jammed" para sempre. Testadas MG338,
  Migraine 3, RPD, Glock 17 e M4A1.
- **Recarga tática:** MG338 em 46/75 sem alvo recarregou sozinha quando o funil trouxe balas (46 → 70 → 75).
- **Superaquecimento:** MG338 59 tiros (fora da torre trava em 42), Migraine 3 81 tiros (trava em 42), RPD 84
  tiros (trava em 63), todas com calor 0/500 e sem trava. Antes o FakePlayer nunca esfriava a arma.
- **Diagonal:** zumbi exatamente na diagonal, a 4 e a 14 blocos, nas 4 diagonais: as duas faces vizinhas miram e
  acertam (ex.: NE a 4: N 17 + E 17; NW a 14: N 19 + W 7). Com a face N bloqueada só a E atira no NE; um pilar no
  canto diagonal tira a linha de visão do que está atrás dele e não obstrui as faces E e S.
- **Ammo:** 4 grupos de até 3 pilhas (180 de 5,56 = 3 x 60; 90 de .338 = 3 x 30); funil por cima enche o slot
  visível e a torre passa o excedente para os escondidos a cada 5 ticks, também sem FE; o número fica ao lado do
  slot e o ícone sem o número por cima.
- **Auto Repair:** MG338 com 100 de dano de fora: a torre gasta, guarda o desgaste e repara até voltar a 100, nunca
  abaixo. Em combate: *Fixing* e "Auto Repair: N pts left" na GUI. Desgaste simulado de 40 pontos com a torre
  parada: reparado em ~10 s (4 pontos/s).
- **Desempenho:** 20 torres em combate (80 armas, ~185 acertos/s) 12,1 ms/tick (antes 8,8 ms com ~110 acertos/s:
  agora as armas não param por trava nem calor); 20 torres ociosas ≈ 0,06 ms/tick cada. A arrumação da munição só
  roda quando um slot visível muda (pilha ou quantidade), mais uma passada a cada 5 s.
- **Achados:** `ItemStack.getTag()` não existe no Rhino do KubeJS (é `getNbt()`); o reparo roda antes das faces no
  tick e precisa contar o desgaste do último tiro antes de reparar (senão o tiro some da conta); depois de um
  `/reload` o FakePlayer (reaproveitado pela `FakePlayerFactory`) já segura a arma e a face não reequipava ("Not
  accepted"): agora cada face marca `f.eq`.
- **Não testado em jogo:** migrar uma torre do teste-2 com 9 slots de munição (o código move os slots 4 a 8 para os
  grupos ou derruba em cima da torre, mas o mundo de teste não tinha uma torre antiga).

### Teste 4 (inclinação até 90°; servidor dedicado, 01/01/2027)

Suíte `torre_angulo` (`testes/integracao/kubejs/server_scripts/zz_int_87f_torre_angulo.js`), 53 de 53, uma Glock por face, 10 s por
caso, zumbis com 1000 de vida. Tiros e acertos:

| Caso | Tiros | Acertos |
|---|---|---|
| coluna de 10, em frente, a 6 / 9 / 13 blocos (13 com Range I: já passa dos 16) | 33 / 32 / 34 | 33 / 32 / 34 |
| coluna de 10, na diagonal, a 6 / 9 / 13 blocos (a 13, só uma face armada) | 68 / 70 / 32 | 68 / 68 / 32 |
| coluna de 15, Range III, a 12 / 20 blocos | 32 / 35 | 31 / 35 |
| a 7 blocos, 49° para baixo | 32 | 32 |
| a 7 blocos, 63° para cima | 0 | 0 |
| em cima e embaixo, no centro e a 4 blocos | 306 | 306 |
| pedra ou vaca no caminho, torre no alto, zumbi a 9 blocos | 0 | 0 |
| anda do pé da coluna até 15 blocos e volta, a 2,4 blocos/s | 38 | 37 |

O alvo que anda até 15 blocos, o que vai e volta nos 5 blocos e o que vai e volta nos 35° na beira do setor não foram soltos nenhuma vez.
Retirada a pedra ou a vaca, ela passa a acertar.

### Teste 5 (arma gasta, um som por tiro, bala que não feria; servidor dedicado e um cliente, 01/01/2027)

Suíte `torre_gasta` (`zz_int_87g_torre_gasta.js`): 16 torres ao mesmo tempo, 50 s. "Antes" é a versão de antes desta correção.

| Caso | Antes | Agora |
|---|---|---|
| AK-47 com 990 de 1000, atira até o fim | 10 balas, 240 avisos de tiro, *Firing* até o fim | 10 balas, 10 avisos, *Broken* |
| AK-47 posta já gasta | 0 balas, 245 avisos, 53.900 FE a mais que a espera | 0 balas, 0 avisos, só a energia de espera, *Broken* |
| Glock com 797 de 800 | 3 balas, 249 avisos | 3 balas, 3 avisos, *Broken* |
| rajada (M16A4), avisos por bala | 36 de 106 | 151 de 151 |

No cliente, em 10 s, tiros / sons / recuos / clarões: Glock 34, AKM 39, MG338 49 e AWP 9, os quatro números iguais em cada arma.

Suíte `torre_presa` (`zz_int_87h_torre_presa.js`), tiros e acertos em 10 s:

| Caso | Antes do PR #417 | Antes desta correção | Agora |
|---|---|---|---|
| alvo a 6 blocos | 34 / 34 | 34 / 34 | 33 / 33 |
| o mesmo, depois do empurrão do *Knocking* | 34 / 0 | 35 / 0 | 33 / 33 |
| torre a 3 blocos do chão, alvo a 9, depois do empurrão | 34 / 0 | 34 / 0 | 34 / 34 |
| zumbi colado | 0 / 0 | 34 / 0 | 34 / 33 |
| zumbi a meio bloco | 34 / 34 | 34 / 34 | 33 / 33 |

Horda natural no cliente, 180 torres postas: antes, 185 faces presas atirando sem ferir e 52% das balas no alvo; agora, nenhuma e 96%.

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
