# Cinemáticas (26.12.8.0)

Seis cenas feitas dentro do jogo, sem mod novo: KubeJS desenha um palco 3D próprio por cima da imagem. Os textos são em inglês,
com tradução para espanhol e português conforme o idioma do jogo.

| Cena | Quando | Duração |
|---|---|---|
| Ônibus | primeira entrada num mundo; cada jogador escolhe um entre nove personagens | a que ele quiser |
| Thursday | ao descer do ônibus, diante do painel da rádio | 24 s |
| *Five-Thirty* | em seguida: acorda sentado na grama de Larkin | 33 s |
| *The Last Watch* | na primeira meia-noite, para todos ao mesmo tempo | 36 s |
| *The Tone* | na primeira noite de horda de cada um, às 18000; não tira o controle | 8 s |
| *The Roster* | quando a história pede, no ato 8 | 16 s |

- Segurar ESPAÇO 1 segundo pula. No ônibus, ESC troca a caminhada por cortes, mas é preciso escolher.
- Quem já jogava antes de instalar (mais de 1 minuto no mundo) não vê nada disso.
- Quem entra num mundo que já passou da primeira noite vê o ônibus e o despertar, sem *The Last Watch*.
- A classe se escolhe só no ônibus, com o nome dela escrito na ficha: Marksman, Medic, Miner, Scavenger e Athlete, com os mesmos
  bônus e itens de sempre (docs/CLASSES.md). Os 3 pontos de extras se gastam ali mesmo, numa segunda passagem, antes de descer: a classe
  e os pontos são gravados juntos, ou nada é gravado. Nenhuma outra tela pergunta a classe.
- O Retraining Manual abre a mesma passagem, sem a viagem (`CINE_BOLETO`): classe, extras e confirmar. ESC fecha sem gastá-lo.
- Ex-con, carpenter, electrician e diner cook aparecem, mas ainda não têm classe e não podem ser escolhidos: a ficha diz que a classe não está pronta e que nada no
  jogo a libera.
- Conquistas, missões e receitas que chegam durante uma cena ficam guardadas e aparecem um segundo e meio depois dela (`cAvisos`).
- Dois jogadores podem escolher a mesma pessoa. Quem sai ou morre antes de confirmar vê o ônibus de novo. Escolher não tem limite de
  tempo: enquanto isso ele não leva dano nem sente fome ou sede, e os outros jogadores do servidor seguem jogando.
- ESC pula a caminhada e deixa nos assentos; apertado outra vez abre o menu do jogo, e ao fechá-lo o ônibus continua no mesmo assento.
- Mundo antigo: quem já tem classe não vê o ônibus. Quem jogava sem classe escolhe nele e volta para onde estava, sem prólogo nem Larkin.
- Se o cliente não avisa que carregou, o servidor começa aos 5 segundos e repete o pedido a cada 10 até a cena aparecer. Sem shaders, com
  erro ou se a cena não carrega em 30 segundos (`CINEA.CARGA`), o ônibus aparece parado: uma imagem por assento (`omnibus_quieto_0..8.png`).

## Proteção

Enquanto olha, o jogador não leva dano, não é alvo, não recebe efeito nocivo, não queima nem é empurrado, e continua protegido por
mais 5 segundos. Zumbis que chegam perto somem, menos os que têm nome, os que nunca somem e os que estão perto de outro jogador que
luta. A cena só começa com ele no chão, fora de luta, de veículo e de fogo. Se o cliente não responde, o servidor o solta sozinho.
Nada do inventário nem do modo de jogo muda; se o jogo fechar no meio, não há o que restaurar.

Depois de acordar na parada, cada jogador novo tem 3 minutos em que nenhum infectado nasce nem entra a menos de 40 blocos dali
(`parada_segura.js`; os dois números estão no começo do arquivo). O tempo só anda com ele conectado e fora de cena, e o lugar não o
acompanha. Ficam os que perseguem outro jogador, a horda de outro, os que têm nome, os que nunca somem e os da história.

## A viagem de ônibus

Os nove respiram, piscam, se olham e se seguram com a mão livre na curva; papéis, correias e malas acompanham as curvas e os buracos.
Lá fora chove e a estrada enche aos poucos: carros e duas ambulâncias que saem do vale, placas, uma entrada com cancela e um cervo. Quem
fica uns segundos quieto diante de alguém vê a câmera dar uma olhada pela janela; qualquer tecla a solta. De onde a câmera olha em cada assento está em `BUS_JANELA`: é o vão medido com as figuras de verdade, para ninguém ficar colado na câmera (`testes/unit/apoio_onibus.js`). O relógio dessa viagem está em
`BUSV` (`cine_omnibus_guion.js`), e quem olha o quê, em `BUSM`: nunca mais de quatro cabeças ao mesmo tempo.

Há duas qualidades. A máxima tem foco, poeira, reflexos e a luz de fora entrando pelas janelas. Se com a janela do jogo na frente a imagem
fica abaixo de 28 quadros por segundo, passa sozinha à leve, com as mesmas pessoas e os mesmos acontecimentos.
Malas, mochila, urso, jornal, rádio e xícara são os modelos dos mods instalados (`bus_cosas.json`); o que não existir não se desenha.

## Thursday e Five-Thirty

Quem joga é o operador de plantão: vê o painel da rádio com os próprios olhos, e a história sai escrita na tela dele. O painel é o de
*The Last Watch* sem o papel das semanas nem o microfone (`CPRO_FORA`). A regra é não passar 3 segundos sem algo que se mova ou se leia,
e que se entenda sem som: por isso ali o que se ouve está sempre escrito, mesmo com as legendas do jogo desligadas. Se o lugar do
despertar ainda não carregou, a espera acontece aos 19,4 s, com o painel à vista e o cursor piscando, no máximo 12 segundos.
Sem shaders ficam os mesmos textos sobre preto, com a luz que pisca.

O despertar termina de olhos fechados: June e Odell se afastam, e ao abrir os olhos já é o mundo. Enquanto a cena desenha as pessoas de
pé, as do mundo esperam escondidas (`global.cdMide`, lido por `historia_de_pie.js`); isso acaba quando os olhos se fecham.

## The Tone

O mundo se cala, tocam quatro notas e aparece o aviso da rede. Na nota grave os infectados a menos de 28 blocos freiam 1 segundo, viram
juntos para o jogador e vão atrás dele. Não há proteção: anda, luta e se protege como sempre. Quem está morto ou em outra cena não a
gasta. Criaturas com a etiqueta `apoc_standing` ficam fora.

## The Roster

Só texto, sem shader: passam os 36 postos da rede com a hora de entrada e de saída, e um deles não tem saída. Depois vem a ficha de
quem joga, com o nome dele. Nada a dispara sozinha: `global.cineSolo(player, 'roster')`.

## O despertar junto ao rádio

6 segundos depois de morrer: abre os olhos no chão de uma cabana, com o rádio aceso ao lado e os sulcos de quem o arrastou. Diz o nome
de quem joga, a cidade em que está e a hora; longe das cidades, só a hora. A morte pede com `global.cineSolo(player, 'radio')`.

## Larkin

O cenário é montado com os blocos dos mods instalados, lidos no jogo na hora: nada deles é copiado. Se o mundo tem a parada de
Larkin (`global.valleLugares`), o despertar acontece nela, com o mundo de verdade como fundo; senão, no cenário.

O terreno planta árvores em cima do lote, diferentes em cada mundo. `valle_parada.js` as tira antes de alguém chegar, mas não nos mundos
em que já se viveu ali nem se o terreno em volta ainda não existe. Por isso o lugar e o olhar são escolhidos na hora (`clarPuesto`):
primeiro o quinto lugar da fila 3, virado para a torre; se um tronco ou uma copa tapa a vista, vira até 30 graus ou olha para a rua
do outro lado; se nem assim há 10 blocos livres, ou se há copa em cima, vai para o corredor mais próximo entre as filas. Cada jogador
recebe um lugar diferente, nunca uma das 47 marcas que têm gente de pie. Os números estão em `CLARV`.

## Sons da viagem

A hora de cada som sai de `BUSV` (`cine_omnibus_guion.js`), a mesma tabela que move a imagem: mudar um carro, um buraco ou uma curva
muda o som junto. Volume, tom e lado estão em `BUSO`; `busSuena(a, b)` diz o que começa entre dois segundos de estrada. Com eles o
motor toca a 60 %. Na versão parada e sem shader ficam só o motor e a chuva, porque a estrada não se vê. Ao escolher não passa mais
ninguém, e a chuva segue até o prólogo.

| Som | De onde vem | Licença |
|---|---|---|
| `bus_auto`, `bus_camion`, `bus_ambulancia` | próprios, síntese por código, sem gravação de ninguém | do pack |
| chuva no teto | AmbientSounds, `weather/rain1` e `rain2` | LGPL-3.0; só o nome, o arquivo fica no mod |
| tubo que falha | Immersive Engineering, `spark0` a `spark2` | Blu's License of Common Sense; só o nome |
| interferência | RadioTowers, `fm-radio-static-82334`, o primeiro segundo | o mod não declara; só o nome |
| buraco, malas, correias, galope | Minecraft | só o nome |

Nenhum arquivo de mod nem do jogo está no repositório. Se um desses mods sair do pack, o som dele deixa de tocar e a cena segue igual.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `startup_scripts/cine_motor.js` | shaders, eventos e proteção |
| `startup_scripts/cine_paso.js` | andar sem patinar: `global.cineActor` |
| `client_scripts/cine_dibujo.js` | malhas, blocos e modelos do pack, desenho pela GPU |
| `client_scripts/cine_abertura.js` | tela, câmera, som, legendas e *The Last Watch* |
| `client_scripts/cine_omnibus.js`, `cine_omnibus_guion.js` | ônibus: ficha e teclas; câmera e gestos |
| `client_scripts/cine_prologo.js`, `cine_despertar.js` | Thursday e *Five-Thirty* |
| `client_scripts/cine_tono.js`, `server_scripts/cine_tono.js` | *The Tone* |
| `client_scripts/cine_roster.js`, `server_scripts/cine_roster.js` | *The Roster* |
| `client_scripts/cine_radio.js`, `server_scripts/cine_radio.js` | o despertar junto ao rádio |
| `server_scripts/cine.js` | quando, para quem, relógio e proteção |
| `server_scripts/cine_omnibus.js`, `cine_larkin.js` | escolha e classe; lugar em Larkin |
| `server_scripts/parada_segura.js` | os primeiros minutos na parada, sem infectados perto |
| `assets/kubejs/cine/*_textos.json` | segundo em que cada texto entra e sai |
| `assets/apocalypse_cine/lang/` | o que os textos dizem |

`CINEA.RITMO` (em `cine_abertura.js`) muda a duração da saída dos olhos: 1 = 4 segundos.

## Para outros scripts

- `global.cineOcupado(player)`: olha uma cena ou ela está para começar. `global.cinePersonaje(player)`: id escolhido ou `''`.
- `global.cineSolo(player, 'nome')`: pede uma cena de um só jogador; devolve `false` se não existe ou se ele já olha outra.
- Cena nova: no cliente, `CINE_CENAS.nome = () => roteiro`; no servidor, a duração em `CINES.SOLO`.

## Comandos (operador)

`/cine opening`, `/cine bus`, `/cine tone`, `/cine roster`, `/cine radio`: ver de novo. `/cine everyone`: *The Last Watch* para todos.

## Testes

- `node --test testes/unit/cine.test.js`: regras, câmera, textos, medidas e som, sem abrir o jogo (uns 15 segundos).
- `testes/integracao/kubejs/server_scripts/zz_int_75_cine.js`, `zz_int_76_onibus.js` e `zz_int_77_tono.js`: jogadores conectados num servidor de verdade.
