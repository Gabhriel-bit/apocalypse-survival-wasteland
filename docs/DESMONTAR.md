# Quebrar e desmontar móveis

| Parte | Onde |
|---|---|
| Lógica | `pack/kubejs/server_scripts/desarme.js` |
| Tabelas: ferramenta, tempo, barulho e material | `pack/kubejs/server_scripts/desarme_datos.js` |
| Textos em três idiomas | `pack/kubejs/assets/apocalypse_salvage/lang/` |
| Móvel → resto e a animação | `ruina_moveis.js` e `ruina_quebra.js`; o que não está lá usa o tipo de `registro_datos.js` ou a tabela `RUA` |
| Revistar | `registro.js` |

## Regras

- **Desmontar:** clique direito com a ferramenta, depois de revistar. De 1 a 16 segundos. Os zumbis ouvem a 8 ou 12 blocos.
- **Quebrar:** como qualquer bloco. Na hora, os zumbis ouvem a 18 blocos e sai pouco material. O que há dentro sempre cai.
- **O que se fabrica nunca rende mais do que custa.** Hoje só o palé se fabrica: custa 4 tábuas e 4 pepitas, o máximo que devolve. Prova: `testes/unit/desmonte_sem_lucro.test.js`.
- **Agachado com a ferramenta:** leva o móvel inteiro. Só os do Doomsday Decoration, que não têm receita.
- Fica um resto no lugar. O resto não dá nada: cada móvel rende uma vez só. Placas, semáforos, lousas e aparelhos pequenos saem sem deixar resto.
- Carros e geradores grandes não se levam inteiros.
- De noite, clicar numa cama serve para dormir, mesmo com a tesoura na mão.
- Sair de perto, levar dano ou trocar de ferramenta corta o trabalho, sem perder o móvel.
- Móvel posto por um jogador: só ele e o time dele quebram ou desmontam.
- Cama, estante e vidro de jogador, ou com Toque Suave: como sempre no Minecraft.
- As torres de rádio não se desmontam.

| Móvel | Ferramenta | Tempo | Desmontar | Quebrar |
|---|---|---|---|---|
| Armário, cômoda, mesa, caixote | Pé de cabra, machado, pá dobrável ou martelo | 3 a 6 s | Tábuas e pregos | Gravetos |
| Sofá, cama | Tesoura | 7 a 9 s | Tecido, molas, tábua | Gravetos |
| Maca, arquivo, estante de metal, carteira | Chave de fenda ou pé de cabra | 5 a 7 s | Pregos; às vezes uma chapa | Pregos |
| Geladeira, fogão, lavadora, servidor | Chave de fenda ou chave inglesa | 8 a 10 s | Chapa e fio; às vezes uma peça | Pregos |
| Gerador, carro abandonado | Chave inglesa; no gerador também chave de fenda, no carro também pé de cabra | 14 a 16 s | Chapas, fio, vidro ou borracha | Pregos |
| Louça de banheiro | Martelo | 4 s | Tijolo | Às vezes tijolo |
| Janela | Chave de fenda | 3 s | Metade das vezes, o vidro | Nada; sem ferramenta, pode cortar a mão |
| Placa de rua, caixa de correio | Chave de fenda ou pé de cabra | 3 s | Pregos; muitas vezes uma chapa | Prego |
| Semáforo, quadro elétrico, exaustor | Chave de fenda | 5 a 6 s | Fio; às vezes chapa e vidro | Pregos |
| Rádio, caixa registradora, cafeteira | Chave de fenda | 4 s | Fio e pregos; raramente uma válvula | Prego |
| Lousa, quadro de cortiça | Chave de fenda ou pé de cabra | 3 s | Tábua | Graveto |
| Moto | Chave de fenda ou pé de cabra | 3 s | Fio e pregos; às vezes chapa e borracha | Prego |
| Caixa de papelão | Mão ou tesoura | 1 s | Papel | Papel |

"Pregos" são pepitas de ferro. O bloco de motor e as peças-chave dos veículos nunca saem daqui.
Uma casa inteira desmontada dá uns 9 lingotes de ferro, 39 tábuas e 7 tecidos, em uns 5 minutos de barulho.

## Para outros scripts

- `global.roturaSonido` e `global.herramientaSonido`: sons, se existirem.
- `global.herramientaMano(player, ferramenta, ticks)`: gesto da mão, se existir.
- `global.oficioLeccion(player, oficio, coisa)`: uma vez por tipo de coisa e por jogador, se existir.

Carpenter e Electrician ganham mais madeira e mais peças, só em móvel que ninguém pôs: ver docs/CLASSES.md.
