# Cinemáticas (26.12.8.0)

Cenas feitas dentro do jogo, sem mod novo: KubeJS desenha um palco 3D próprio por cima da imagem. Os textos são em inglês, com
tradução para espanhol e português conforme o idioma do jogo. Este é o motor, com a primeira cena.

| Cena | Quando | Duração |
|---|---|---|
| *The Last Watch* | na primeira meia-noite, para todos ao mesmo tempo | 36 s |

- Segurar ESPAÇO 1 segundo pula. Pular é de cada um: os outros continuam vendo.
- Uma vez por jogador; se for cortada no meio volta a aparecer, até 2 vezes.
- Quem já jogava antes de instalar (mais de 1 minuto no mundo) ou entra depois da primeira noite não vê.

## Proteção

Enquanto olha, o jogador não leva dano, não é alvo, não recebe efeito nocivo, não queima nem é empurrado, e continua protegido por
mais 5 segundos. Zumbis que chegam perto somem, menos os que têm nome, os que nunca somem e os que estão perto de outro jogador que
luta. A cena só começa com ele no chão, fora de luta, de veículo e de fogo. Se o cliente não responde, o servidor o solta sozinho.
Nada do inventário nem do modo de jogo muda; se o jogo fechar no meio, não há o que restaurar.

## Larkin

O cenário é montado com os blocos dos mods instalados, lidos no jogo na hora: nada deles é copiado. Se um bloco
falta, a cena segue sem ele.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `startup_scripts/cine_motor.js` | shaders, eventos e proteção |
| `startup_scripts/cine_paso.js` | andar sem patinar: `global.cineActor` |
| `client_scripts/cine_dibujo.js` | malhas, blocos e modelos do pack, desenho pela GPU |
| `client_scripts/cine_abertura.js` | tela, câmera, som, legendas e *The Last Watch* |
| `server_scripts/cine.js` | quando, para quem, relógio e proteção |
| `assets/kubejs/cine/*_textos.json` | segundo em que cada texto entra e sai |
| `assets/apocalypse_cine/lang/` | o que os textos dizem |

`CINEA.RITMO` (em `cine_abertura.js`) muda a duração da saída dos olhos: 1 = 4 segundos.

## Para outros scripts

- `global.cineOcupado(player)`: olha uma cena ou ela está para começar.
- `global.cineSolo(player, 'nome')`: pede uma cena de um só jogador; devolve `false` se não existe ou se ele já olha outra.
- Cena nova: no cliente, `CINE_CENAS.nome = () => roteiro`; no servidor, a duração em `CINES.SOLO.nome`, ou `CINES.LIBRE.nome` se
  não tira o controle. `/cine <nome>` aparece sozinho.

## Comandos (operador)

`/cine opening`: ver de novo. `/cine everyone`: *The Last Watch* para todos.

## Testes

- `node --test testes/unit/cine.test.js`: regras, câmera, textos, medidas e som, sem abrir o jogo (uns 15 segundos).
- `testes/integracao/kubejs/server_scripts/zz_int_75_cine.js`: jogadores conectados num servidor de verdade.
