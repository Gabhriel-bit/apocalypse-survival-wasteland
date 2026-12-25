# Proposta: Torre de Monitoramento (turret de defesa da base)

Status: **proposta para aprovação do dono**. Nada foi implementado ainda. Release alvo: `release/26.12.6.0`
(branch `feature/torre-monitoramento`, sem PR até a aprovação).

Base técnica conferida nos jars do pack: Multiblocked2 1.0.40 + LDLib 1.0.52.a, KubeJS 2001.6.5, TaCZ 1.2.0-hotfix2,
TaCZ JS 1.5.0, Apotheosis 7.4.8 + Apotheosis Modern Ragnarok 8.0.1 (afixos das armas), tacz-durability.

## 0. Decisão de base: como o "mod próprio" é feito

O pack não tem nenhum `.jar` próprio: as máquinas do pack (Ammo Matrix, Amuleto de Alerta, Ammo Refill Card)
são **Multiblocked2 + KubeJS**, com o projeto da máquina (`.sm`) e as texturas gerados por scripts Python
versionados. Proponho seguir o mesmo padrão:

| Parte | Arquivo |
|---|---|
| Bloco, slots, energia, GUI | `pack/ldlib/assets/mbd2/machine/torre_monitoramento.sm` (gerado por `scripts/gen_torre_sm.py`) |
| Itens de upgrade, registro do render | `pack/kubejs/startup_scripts/torre_monitoramento.js` |
| Varredura, mira, disparo, upgrades, receitas | `pack/kubejs/server_scripts/torre_monitoramento.js` |
| Render da arma e animações, JEI | `pack/kubejs/client_scripts/torre_monitoramento.js` |
| Modelo e texturas | `scripts/gen_torre_art.py` |
| Documentação | `docs/TORRE.md`, `docs/CHANGELOG.md` |
| Quests | `scripts/gen_quests.py` (capítulo 6, Fortaleza) |

Por que não um `.jar` Java: o pack não tem build Java, o CurseForge não aceita jars que não estão hospedados lá
dentro do zip do modpack (seria preciso publicar o mod como projeto separado), e o dono aprova cada mod novo. Tudo
que a torre precisa já existe no MBD2 (bloco com GUI, slots, FE, tick no servidor, dados sincronizados com o
cliente e render customizado por script), então não entra mod novo.

## 1. Visão geral: bloco, modelo, suportes e a arma

Um bloco 1×1 com tudo dentro dele:

```
 Vista de cima                         Vista de lado

            N                                 ___
        ┌───╥───┐                            (◎◎◎)        cúpula do sensor (gira devagar
        │   ║   │  ← suporte N:          ┌───┴───┴───┐     quando a torre está ativa)
   O ═══╡  (◎)  ╞═══ L   arma com o  ═══╡▪   ███   ▪╞═══  suportes laterais (pivô) com a arma
        │   ║   │        cano para fora  │  ● ● ● ●  │     LEDs de estado (um por face)
        └───╨───┘                        └───────────┘
            S                              ▲ cabo FE / funil / pipe por baixo ou por cima
```

- **Base**: caixa de aço escuro com faixas amarelas (mesma linguagem visual da Ammo Matrix), cúpula de sensor em
  cima e um LED por face.
- **4 suportes laterais** (N, L, S, O, pela bússola do mundo): cada um é um garfo com pivô no meio da face. A arma
  anexada àquele lado aparece no garfo com o **modelo 3D da própria arma do TaCZ** (inclusive miras, carregadores e
  canos acoplados, porque é o mesmo item), em escala ~0,6 e com o cano para fora.
- **Rotação**: cada arma gira sozinha no seu setor: **±45° na horizontal** a partir da face (as 4 faces juntas
  cobrem 360°) e **−35° a +60° na vertical**. A rotação tem velocidade limitada (~180°/s), então a arma vira de
  verdade até o alvo antes de atirar; só atira quando está alinhada (≤ 3°).
- **Disparo**: recuo do cano (a arma recua ~1 px por 2 ticks e volta), clarão na boca, fumaça, o som de tiro da
  própria arma e partícula de cápsula ejetada.
- **Ociosa** (ligada, sem alvo): as armas fazem uma patrulha lenta de ±20° e a cúpula gira.
- **Sem energia / desligada**: armas caídas (−20°), cúpula parada, LEDs apagados.
- **LED de cada face**: verde = livre, vermelho = obstruída, amarelo = sem munição, azul = recarregando,
  apagado = desligada ou sem arma.

Como é desenhado: o MBD2 tem um renderizador customizado que chama uma função de script no cliente
(`CUSTOM_RENDER`). O servidor manda para o cliente só o estado (ângulo de cada face, alvo, último disparo) pelos
dados sincronizados da máquina (`CUSTOM_DATA_UPDATE`), e o cliente interpola a rotação a cada quadro. Plano B, se o
render por script ficar pesado ou instável: entidades `item_display` do vanilla (uma por face) giradas pelo
servidor, com interpolação do próprio jogo.

## 2. Interface (GUI da máquina)

Clique direito abre a tela (LDLib, estilo preto e amarelo da Ammo Matrix). Mockup:

```
┌────────────────────────────────────────────────────────────────────────────┐
│ TORRE DE MONITORAMENTO                          ● ATIVA          [⏻ Ligada] │
├────┬───────────────────────────────────────────────────┬───────────────────┤
│ ▓▓ │               ┌─[N]────────────────┐              │ MUNIÇÃO           │
│ ▓▓ │               │ [arma]  ● Livre    │              │ [▣][▣][▣]         │
│ ▓▓ │               │ 9mm  ▮▮▮▮▯  17/20  │              │ [▣][▣][ ]         │
│ ▓▓ │               └──────[ON]──────────┘              │ [ ][ ][ ]         │
│ ▓▓ │ ┌─[O]────────────────┐ .-------. ┌─[L]───────────────┐               │
│ ▓▓ │ │ [arma] ■ Obstruída │ | RADAR | │ [arma] ▲ Sem mun. │ UPGRADES      │
│ ▓▓ │ │ 12g  ▯▯▯▯▯   0/6   │ | · ✚ · | │ .45  ▯▯▯▯▯   0/7  │ [IA][ALC][EFI]│
│ ▓▓ │ └──────[OFF]─────────┘ '-------' └──────[ON]─────────┘               │
│ FE │               ┌─[S]────────────────┐              │ [⚙ Configurar]    │
│    │               │ [arma]  ◉ Atirando │              │                   │
│    │               │ 5.56 ▮▮▯▯▯  12/30  │              │                   │
│    │               └──────[ON]──────────┘              │                   │
├────┴───────────────────────────────────────────────────┴───────────────────┤
│ ALVO: Mutant Zombie   ♥ 74/150   12,4 m   face S       Alcance: 24 m        │
│ ⚡ 85.000 / 100.000 FE   −42 FE/t                       Prioridade: Mais vida │
├────────────────────────────────────────────────────────────────────────────┤
│ Inventário do jogador (3×9 + barra)                                         │
└────────────────────────────────────────────────────────────────────────────┘

 Aba "⚙ Configurar" (abre na lateral, como a aba de upgrades da Ammo Matrix):
 ┌──────────────────────────────┐
 │ PRIORIDADE DE ALVO (IA)      │   sem o upgrade de IA: travado em "Mais próximo"
 │  ( ) Mais próximo            │
 │  (•) Mais vida               │
 │  ( ) Mais rápido             │
 │  ( ) Mais armadura           │
 │ ALVOS                        │
 │  [✔] Zumbis   [✔] Mutantes   │
 │  [✔] Outros hostis           │
 │  [ ] Ignorar mobs com nome   │
 │ REDSTONE  [Ignorar ▸]        │   Ignorar / Liga com sinal / Desliga com sinal
 └──────────────────────────────┘
```

- **4 slots de arma**, um por face, em cruz (como a torre vista de cima). Só aceitam armas do TaCZ (inclui Daffa's
  Arsenal). Embaixo de cada slot: estado da face, calibre, barra e número de balas no carregador e o botão
  ON/OFF da face.
- **Estados da face**: Livre, Atirando, Recarregando, Sem munição, Obstruída, Sem arma, Desligada, Sem energia.
- **Munição**: 9 slots compartilhados (balas soltas `tacz:ammo` e Ammo Box `tacz:ammo_box`, inclusive a criativa).
- **Upgrades**: 3 slots dedicados (IA, Alcance, Eficiência), no padrão da Ammo Matrix (um slot por tipo).
- **Barra de FE** vertical à esquerda, com o consumo atual no texto de baixo.
- **Alvo atual**: nome, vida, distância e face que está atirando.
- **Radar** (opcional, posso deixar para uma segunda etapa): círculo com pontos dos hostis no alcance e os setores
  das faces obstruídas em vermelho.

## 3. Como configurar cada coisa

| O quê | Onde | Como |
|---|---|---|
| Prioridade de alvo | aba ⚙ | Botões de opção. Sem o upgrade de IA fica em "Mais próximo"; com ele dá para escolher Mais vida (vida atual), Mais rápido (velocidade de movimento) ou Mais armadura (pontos de armadura). Empate = o mais próximo. |
| Alcance | slot ALC | Raio base 16 blocos; Alcance Mk I/II/III = 24/32/40. |
| Eficiência | slot EFI | Chance de a bala não ser gasta: Mk I/II/III = 15%/30%/45% (soma com o afixo Bullet Saver do Apotheosis, teto 75%). |
| Ligar/desligar a torre | botão ⏻ ou redstone | Desligada não gasta energia. |
| Ligar/desligar cada face | botão ON/OFF de cada face | Uma face desligada não detecta nem atira (ex.: lado virado para a vila/casa). |
| Filtros de alvo | aba ⚙ | Zumbis / Mutantes / Outros hostis; opção de ignorar mobs com etiqueta de nome. |
| Redstone | aba ⚙ | Ignorar / Liga com sinal / Desliga com sinal. |

Regra fixa (não configurável): a torre **nunca** mira nem fere jogadores, animais domesticados (pets), mobs
passivos, aldeões, golems e montarias. Só são alvo mobs hostis (`Enemy`), que no pack são zumbis e mutantes.

Estrutura para upgrades futuros: cada upgrade é uma entrada numa tabela do script
(`{item, tipo, nível, alcance, economia, FE/t extra, ...}`) e uma tag de item por tipo. Um upgrade novo parecido
(ex.: Cadência, Economia de energia, Mira preditiva) é item + entrada na tabela + um slot na aba de upgrades.

## 4. Energia e munição

**Energia (Forge Energy)**: buffer de 100.000 FE, entrada até 5.000 FE/t. Aceita qualquer cabo/gerador FE do pack:
Create Crafts & Additions (alternador, conectores), Mekanism (cabos universais), Immersive Engineering
(conectores/geradores).

| Situação | Consumo (proposto, ajustável) |
|---|---|
| Desligada | 0 |
| Em espera (varrendo) | 10 FE/t (+5 FE/t por nível de Alcance) |
| Em combate | 40 FE/t + 100 FE por disparo |
| Exemplo: 4 faces com fuzil de ~800 RPM atirando juntas | ~310 FE/t enquanto dura o combate |

Sem energia suficiente para o próximo disparo, a face não atira.

**Munição**: cada face usa o calibre da arma dela (lido do TaCZ, o mesmo que aparece na arma). A torre carrega o
carregador da arma com as balas dos slots de munição (soltas ou de Ammo Box) e **respeita a capacidade do
carregador e o tempo de recarga da arma** (estado "Recarregando"). Faces com o mesmo calibre dividem as balas.

**Por onde entra**: energia e itens entram **por cima e por baixo** (funil, pipe, interface/export bus do AE2,
saída da Ammo Matrix). As faces laterais são dos suportes: um bloco encostado numa face lateral (inclusive cabo)
**obstrui** aquela face, por regra (ver 6). Montagem típica: torre em cima de um pilar, cabo e funil por baixo.

## 5. Receitas e progressão (rascunho)

A torre entra no meio de jogo (capítulo 3, Aço e Petróleo / armas T2), quando já existe FE do Create Crafts &
Additions. A força dela cresce com a arma que o jogador coloca (T1 → T4), então acompanha os dias sozinha; os
upgrades vão ficando caros conforme o capítulo.

| Item | Capítulo | Receita proposta |
|---|---|---|
| **Projeto: Torre de Monitoramento** | sorteio a partir do `cap2_ok` | as 4 origens de todo Projeto (quest, prédio limpo, airdrop, boss) + redesenho sem sorte |
| **Torre de Monitoramento** | 3 | `POP / MCM / PRP`: P = placa de aço, O = observador, M = mecanismo de aço (TFMG), C = mecanismo de precisão (Create), R = bloco de redstone; Projeto como catalisador (volta inteiro) |
| **Placa de Upgrade da Torre** (base) | 3 | 4 placas de latão, 1 mecanismo de precisão, 4 redstone → 2 placas |
| Eficiência Mk I | 3 | placa + 2 mecanismos de aço + 2 pólvora |
| Alcance Mk I | 3 | placa + luneta + 2 vidros |
| Eficiência Mk II / Alcance Mk II | 5 (IE) | Mk I + 2 componentes de aço / 2 componentes eletrônicos do IE |
| **IA (Monitoramento)** | 7 (Mekanism) | placa + 2 circuitos avançados + liga infundida + 1 Núcleo Mutante |
| Eficiência Mk III / Alcance Mk III | 7–8 | Mk II + 2 ligas reforçadas / 1 processador de engenharia (AE2) |

Quests novas no capítulo 6 (Fortaleza): "Sentinela" (fazer a torre), "Olhos no escuro" (IA), "Muralha de aço"
(4 faces armadas). Os ids exatos dos itens são conferidos no JEI antes de fechar.

## 6. Limitações técnicas previstas

**Integração com o TaCZ (como a arma atira)**: cada torre tem um "atirador falso" do servidor (FakePlayer
`[Torre]`) que segura a arma da face, fica na posição do suporte, olha para o alvo e chama o **disparo do próprio
TaCZ** (`IGunOperator.shoot`). Assim saem as **balas de verdade do TaCZ**, com o dano, cadência, dispersão,
penetração, headshot, acessórios e munição da arma, e os eventos do TaCZ (`EntityHurtByGunEvent`) acontecem
normalmente.

**Apotheosis nas balas**: como quem atira "segura" a arma, os afixos que agem no acerto devem funcionar (efeitos
de poção nas balas `RatedPotionAffix`, Armor Squash, explosão no headshot, Magical Shot, Bullet Saver). Os
atributos da arma e das gemas (dano %, crítico etc.) precisam ser aplicados à mão no atirador falso, porque ele
não "tica" como um jogador; está previsto. Não funcionam: afixos que dependem de mirar (ADS), como AdsPotionAffix,
e qualquer bônus do jogador (armadura, Curios, atributos pessoais). **Preciso validar em jogo** antes de prometer
cada afixo; o que não funcionar fica listado no `docs/TORRE.md`.

**Linha de visão**:
- Face com bloco sólido encostado = obstruída (não detecta nem atira para aquele lado).
- Cada disparo só sai com raycast livre do cano até o alvo (`ClipContext`, colisão de blocos); não atira através
  de parede. Vidro e folhas bloqueiam (seguro por padrão).
- Antes de cada tiro, confere se não há jogador, pet ou passivo na linha de fogo; e, como segunda trava, o dano
  de bala do atirador da torre em qualquer coisa que não seja alvo válido é cancelado no evento do TaCZ.

**Pontaria**: as balas do TaCZ são projéteis físicos; alvo rápido pode ser errado. A torre usa a dispersão de
mira (ADS) da arma. Mira preditiva pode virar um bônus do upgrade de IA.

**Desempenho**: varredura a cada 10 ticks (0,5 s) por torre, com deslocamento por posição para as torres não
varrerem no mesmo tick; alvo travado enquanto válido (revalida a linha de visão a cada 5 ticks); busca só na caixa
do alcance e no máximo 8 raycasts por varredura; torre em chunk descarregado não roda; o cliente só desenha torres
a até 64 blocos. Teste previsto: servidor dedicado + cliente, 20 torres atirando numa horda, medindo com o spark.

**Outros**:
- Kill do atirador falso conta como kill de jogador para drop e XP, mas não dá stages/quests a ninguém.
- O tacz-durability gasta a durabilidade da arma também na torre (ver pergunta 3).
- Lançadores explosivos (RPG, 40 mm) destroem o entorno e fariam a torre se ferir; proponho recusar na v1.
- Render por script no cliente: risco de desempenho com muitas torres na tela; existe o plano B (`item_display`).
- O modelo 3D da arma do TaCZ em bloco (contexto "fixo") precisa ser conferido no protótipo; se o TaCZ não desenhar
  bem nesse contexto, a arma aparece no modelo de chão.

## 7. Perguntas em aberto para o dono

1. Aprova fazer em MBD2 + KubeJS (padrão do pack, sem `.jar` novo) em vez de um mod Java?
2. Progressão: torre no capítulo 3 com Projeto, IA só no Mekanism (capítulo 7). Está bom ou quer a IA antes?
3. A arma na torre gasta durabilidade (tacz-durability) como na mão, menos ou nada?
4. Quem pode abrir e quebrar a torre: qualquer um, ou só o dono e o time dele (FTB Teams)?
5. Lançadores explosivos: recusar na v1 (proposta) ou aceitar sem quebrar blocos?
6. Recarga: respeitar carregador e tempo de recarga da arma (proposta) ou alimentar direto, sem recarga?
7. Radar na GUI agora ou numa segunda etapa?
8. Números de energia, alcance e eficiência da tabela estão bons como ponto de partida?
