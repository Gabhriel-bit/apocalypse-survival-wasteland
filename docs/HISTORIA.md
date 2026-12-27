# História: "The Seventh Night"

Dez atos, 149 passos e seis decisões, por cima do que o pack já tem. **Revela a trama.**

## Como funciona para quem joga

- A história espera: nenhum passo tem prazo, e quem sai para construir retoma de onde parou. Dá para jogar sem tocar nela.
- O progresso é do grupo (FTB Teams). O que se vê no mundo (quem está vivo, que forno solta fumaça) é do mundo, e vale a primeira decisão.
- Cada passo marca sozinho a sua quest no capítulo "The Seventh Night" do livro.
- Os textos estão em inglês, espanhol e português.

## Arquivos

| Arquivo | O que é |
|---|---|
| `server_scripts/historia_motor.js` | Motor: condições, passos, decisões, guardado. Não conhece o Minecraft |
| `server_scripts/historia_lugares.js` | Lugares, pessoas e marcas. Só dados |
| `server_scripts/historia_actos.js` | Os dez atos. Só dados |
| `server_scripts/historia_libro.js` | Gerado: a quest de cada passo |
| `server_scripts/historia_mundo.js` | Ponte com o jogo: onde fica cada coisa, cliques, sons, papéis, livro, comando `/historia` (operador) |
| `client_scripts/historia_cliente.js` | Legendas, papéis, fitas, decisões e créditos |
| `startup_scripts/historia_de_pie.js` | O desenho das pessoas de pé (`HL.DE_PIE` em `historia_lugares.js`): suporte de armadura com a etiqueta `apoc_standing` |
| `startup_scripts/historia_itens.js` | A fita, o desenho das legendas e o corte das hordas depois do final |
| `config/ftbquests/quests/chapters/historia.snbt` | Gerado: o capítulo |
| `scripts/historia/dialogos.txt`, `misiones.txt` | Os textos nos três idiomas |

Depende de `lazaro.js` (capítulos 9 e 10), `equipe_progresso.js` (grupo), do mapa do vale e dos textos `apocalypse.story.*`. As cenas são opcionais: sem elas aparece a legenda.

## Mudar e testar

```
python scripts/historia/hace.py            # textos -> lang; avisa se falta algum
node scripts/historia/genera.js            # capítulo do livro
node scripts/historia/recorre.js           # joga a história inteira sem abrir o jogo
python -I scripts/historia/obras.py MODS   # pessoas e marcas têm onde ficar, longe de spawners
node --test testes/unit/historia.test.js       # tudo isso e as regras soltas, em 15 s
```

`gen_quests.py` não apaga o capítulo da história. Guardado do mundo: `persistentData`, chave `apoc_historia`.
