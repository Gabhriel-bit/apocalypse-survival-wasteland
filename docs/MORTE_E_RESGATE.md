# Queda, resgate e morte (guardado para a próxima versão)

O desenho e o protótipo foram aprovados, mas isto **não entra na 26.12.8.0**: muda a dificuldade e mexe na morte e no inventário de todos os jogadores, e ainda falta prova. Na 26.12.8.0 a morte continua como está na release. Não há PR aberto.

## O que faz
- Sem vida, o jogador cai por 45 segundos, e um companheiro o levanta em 4.
- Quem morre acorda na última rádio com fusível; sem ela, na cama; sem cama, em Larkin.
- O casaco e a mochila ficam onde ele caiu, e só o dono abre a mochila.
- `/deathmode story`, `survivor` ou `final`, só para operadores.

## O que aconteceu
| Quando | Resultado da suíte `muerte` no servidor | Causa das falhas |
|---|---|---|
| 27/12, 07:58 | 43 de 59 | 12 eram da própria prova. 4 eram do rádio, que contava como aceso estando apagado |
| 27/12, 14:47 | 63 de 66 | As 3 eram do agarrão: uma chamada de `setLookAt` que o KubeJS não sabe escolher cortava a função a cada tick e deixava o jogador parado |

## O que mudou depois da última corrida no servidor
- `76e421454`: `setLookAt` com cinco números, e um erro no agarrão já não deixa o jogador preso.
- `21c8dc43e`: o agarrão saiu deste ramo para `feature/agarre-de-frente` (PR #324). Aqui ficaram `global.mtCaido`, `global.mtProtegido` e `global.mtQuieto`, e as chamadas a `global.agaDe` e `global.agaSuelta`, que só valem se o outro arquivo existir.
- Mudaram `muerte.js`, `muerte_regla.js`, `muerte_cliente.js` e a suíte. As provas de lógica passam. **A suíte de servidor não voltou a correr.**

## O que falta provar
1. Juntar a release atual e correr `python scripts/testar.py`.
2. Suíte `muerte` (`zz_int_83_morte.js`) no servidor, com dois jogadores.
3. No jogo, onde nunca foi visto:
   - Um cai e o outro levanta, com a postura no chão vista pelos dois.
   - Tratar-se sozinho com duas bandagens, e agachar para se entregar.
   - Anotar o nome na rádio com fusível, morrer e acordar ao lado dela.
   - Voltar pelas coisas antes e depois de 5 minutos, com o morto usando o casaco.
4. Que nada do inventário se perca: sair do jogo caído, morrer duas vezes seguidas, morrer em outra dimensão.
5. Com o agarrão (#324) e com a cena do rádio (#252) juntos.

## O que falta fazer
- A tela de despertar própria.
