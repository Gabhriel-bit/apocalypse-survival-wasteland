# Textos em vários idiomas

O texto do jogador fica em `pack/kubejs/assets/<espaço>/lang/en_us.json`. O inglês é a base; `es_es.json` e `pt_br.json` são as traduções.
O que não tiver tradução aparece em inglês, nunca como chave.

| Parte | Como funciona |
|---|---|
| Quests e tabelas de recompensa | O `.snbt` guarda `{apocalypse.quest.<capítulo>.<quest>.<campo>}`; o FTB Quests troca pelo idioma do jogador. |
| Chat, avisos, descrição de item, JEI | O script usa `Text.translate('apocalypse.<parte>.<chave>')`. |
| Texto que sai de uma tabela do script | Passa por `global.TR(texto)`, que devolve um componente com a chave. |
| Telas próprias (classes, estatísticas, torre) | Passam por `global.TS(texto)`, que devolve o texto no idioma do jogador. |
| Rótulos que o servidor manda já escritos (torre) | Passam por `global.TL(jogador, texto)`: num servidor dedicado `global.TS` não traduz. |

## Ordem para gerar

1. `scripts/gen_quests.py` escreve as quests com o texto em inglês.
2. `python -I scripts/gen_idiomas.py pack/config/ftbquests/quests --todos` troca o texto das quests por chaves e grava o inglês.
3. `node --expose-internals --no-warnings scripts/gen_textos.js pack/kubejs --escribe` faz o mesmo nos scripts e regrava `textos_claves.js`.

Os dois últimos podem rodar de novo sem mudar nada. Script novo pode ser escrito com o texto em inglês direto: o passo 3 cria a chave.
Conflito em um script já convertido: fique com a versão que mudou a lógica e rode o passo 3.

## Conferir

- `python -I scripts/confere_idiomas.py`: chave que falta, valor `%1$s` perdido, cor perdida, texto igual ao inglês.
- `python -I scripts/confere_ingles.py`: português perdido na base em inglês.
- `testes/py/test_idiomas.py`, `testes/unit/idiomas.test.js`, `testes/unit/gen_textos.test.js`.
- `testes/unit/textos_proprios.test.js`: reprova se aparecer um texto próprio do pack sem espanhol ou português.

A última prova olha os nomes e as descrições dos objetos e blocos que os scripts registram, os avisos, dicas e telas dos scripts, os nomes
dos minichefes e todos os espaços de idioma do pack. Se reprovar:

| O que ela diz | O que fazer |
|---|---|
| `sem nome`, `falta`, `sem chave` | Escrever o texto em `en_us.json`, `es_es.json` e `pt_br.json`. |
| `texto fixo`, `sem Text.translate`, `sem global.TR` | Trocar o texto do script por uma chave. |
| `em inglês` | Traduzir. Só vai para a lista `IGUAIS` da prova o que é nome próprio, marca, calibre ou a mesma palavra no outro idioma. |

Ficam fora da prova: os nomes dos outros mods (têm provas próprias), os nomes de pessoas e as mensagens de operador da história
(`PROPIOS` e `INTERNOS` em `scripts/gen_textos.js`), os ícones da tela do Ammo Refill e as peças do modelo da torre, que não existem como objeto.
