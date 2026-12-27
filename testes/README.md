# Provas do pack

`python scripts/testar.py` roda tudo o que está aqui em poucos segundos, sem abrir o jogo. Precisa do Python 3.11 ou mais novo e do Node.

| Pasta | O que prova |
|---|---|
| `unit/` | a lógica dos scripts do KubeJS, no Node. `ambiente.js` lê os scripts direto de `pack/kubejs` e troca as classes do jogo por imitações |
| `py/` | os arquivos do pack: JSON, livro de quests, modelos e texturas citados, geradores |
| `junto/escopo.js` | variável usada fora do bloco em que nasceu: o Node aceita, o KubeJS quebra só com o jogo aberto |

`test_modelos` só corre com os mods baixados em `tools/jarcache`: precisa dos arquivos dos mods. Nas outras máquinas aparece como pulada.

O que elas não provam: receitas carregadas, mobs, redes e telas de verdade. Isso é com o servidor de teste (`docs/TESTE_SERVIDOR.md`) e com o jogo.

## Ao corrigir um erro

Escreva primeiro a prova que falha com o erro. Depois corrija e veja a prova passar.

## Ao escrever uma prova nova

- Um arquivo por tema: `unit/<tema>.test.js` ou `py/test_<tema>.py`. O comando acha sozinho.
- No KubeJS várias coisas quebram só no jogo, porque ele usa o Rhino e não o Node. Passar aqui não garante que passe lá.
- `unit/historia_ciclo.test.js` roda os scripts da história no Rhino do pack, com jogadores em Java. Precisa de Java e do Rhino em `tools/jarcache` ou numa pasta de teste; `APOC_FERRAMENTAS` aponta para outra worktree que os tenha. Sem eles, essa prova é pulada e a mesma verificação roda só no Node.
- O `pack/index.toml` só fica certo depois do `packwiz refresh`, no fechamento da versão. Por isso ele só é conferido com `--indice`.
