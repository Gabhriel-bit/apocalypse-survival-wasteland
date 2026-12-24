# Modo debug e análise dos logs

`scripts/debug_instancia.py` liga um modo debug **só na instância local** do CurseForge (nada vai para o pack
publicado) e lê os logs depois de jogar, separando o que é erro novo do que já é conhecido.

```sh
python -I scripts/debug_instancia.py            # analisa a última sessão (latest.log, KubeJS, crash reports)
python -I scripts/debug_instancia.py analisar --saida relatorio.md
python -I scripts/debug_instancia.py analisar --log "<instância>/logs/2026-12-24-1.log.gz"   # sessão antiga
python -I scripts/debug_instancia.py analisar --todos   # lista também o ruído conhecido
python -I scripts/debug_instancia.py status     # o que está ligado agora
python -I scripts/debug_instancia.py ligar      # liga o debug (vale na próxima vez que o jogo abrir)
python -I scripts/debug_instancia.py desligar   # volta como estava antes do "ligar"
```

A instância é achada sozinha (`%USERPROFILE%\curseforge\minecraft\Instances\*` com o projeto 1893414 ou nome
"Apocalypse Survival", a jogada mais recentemente). Para outra: `--instancia "<pasta da instância>"`.

## O que o "ligar" muda

| O quê | Onde | Para quê |
|---|---|---|
| Argumento da JVM `-Dlog4j.configurationFile=<curseforge>\minecraft\apocalypse-debug\log4j2-debug.xml` | `javaArgsOverride` em `<instância>\minecraftinstance.json` e na lista de instâncias do CurseForge (`%LOCALAPPDATA%\Overwolf\Curse\GameInstances\MinecraftGameInstance.json`) — é o campo "Argumentos Java" das opções do perfil | O CurseForge passa o log4j do vanilla, que só grava `latest.log` sem o nome do logger. O arquivo novo é o `log4j2.xml` do próprio Forge (copiado do `fmlloader` da instância): `latest.log` passa a mostrar qual mod escreveu cada linha e aparece `logs\debug.log` (nível DEBUG, até 200 MB, 5 cópias `.gz`). O CurseForge coloca os argumentos do perfil depois do dele, então este vence. |
| `debugInfo`, `alwaysCaptureErrors`, `logSkippedRecipes`, `logSkippedTags` = `true` | `<instância>\local\kubejs\dev.properties` | KubeJS com mais detalhe nos `logs\kubejs\*.log`: stack trace completo dos erros de script, receitas e tags puladas. |

O estado anterior fica em `<instância>\apocalypse-debug-estado.json`; o `desligar` restaura os dois arquivos e apaga
o `log4j2-debug.xml`. Para desligar à mão: apagar o argumento em CurseForge → perfil → ⋯ → Opções do perfil →
Argumentos Java e voltar as quatro chaves do `dev.properties` para `false`.

Com o CurseForge aberto ele pode regravar o perfil com o valor antigo ao fechar o jogo. O `status` mostra o valor
nos dois arquivos; se o argumento sumir, rode `ligar` de novo com o CurseForge fechado ou cole o argumento no campo
"Argumentos Java" do perfil. (Também existe a opção global do CurseForge "Create debug log" para Forge, que faz o
mesmo para todas as instâncias.)

## Como ler o relatório

- **Crashes**: `crash-reports\crash-*.txt` (descrição, exceção e jars no topo) e `hs_err_pid*.log` (crash da JVM).
- **Erros NOVOS**: tudo de nível ERROR que não casa com a lista de conhecidos — é o que precisa de investigação.
- **Erros conhecidos**: com gravidade (`quebra` = algo do pack não funciona, `desempenho`, `ruído` = não afeta o
  jogo), origem e o que foi feito.
- **Avisos não catalogados**: WARN novos, agrupados (números trocados por N).
- **KubeJS**: resumo de carga de cada `*.log` e os ERROR/WARN dos scripts.

Ao investigar um erro novo, acrescente o padrão em `CONHECIDOS` no script (regex, gravidade, origem, nota) para que
as próximas análises já mostrem a explicação.
