# FRENTE 7 — Crítica independente (ferramentas e fluxo de teste automatizado)

Data: 24/12/2026. Nenhum servidor ou cliente foi iniciado. Nada foi alterado no repo.

**Como verifiquei**
- Metadados por `gh api` (repositórios, releases, issues, código nos branches e tags certos), npm registry, PyPI e a API do Modrinth.
- **Bytecode vanilla 1.20.1** (`test/server/libraries/.../server-1.20.1-20230612.114412-srg.jar`, com `javap` do JDK 21): `PlaceCommand`, `RconClient` e `RconThread`. Lang vanilla (`en_us.json` do `-extra.jar`) e lang do Forge 47.4.32 (`universal.jar`).
- **Jar do KubeJS 2001.6.5** do servidor de teste: `MinecraftServerKJS`. Código do KubeJS no branch `2001`.
- **spark** no commit `8c253ae` do master. É o último commit antes de 05/09/2023, data do 1.10.53-forge no Modrinth.
- **Chunky** no commit `ec71a86` (06/05/2024, data do 1.3.146).
- **Forge** `ForgeGameTestHooks` no branch `1.20.1`.
- Arquivos do repo e do `test/server` (somente leitura).

---

## 1. Tabela de vereditos

| # | Item | Veredito | Verificação / motivo |
|---|---|---|---|
| 1 | Servidor dedicado + driver Python (`teste_servidor.py`) | **APROVADO COM RESSALVA** | A ideia é correta e roda nas duas shells (Python + `Popen`). O **esboço tem bugs que impedem o funcionamento** (ver §3): chaves `rcon.port`/`rcon.password` erradas, RCON acessado antes de subir, `stop` sem tratamento e spark via RCON. |
| 2 | Cliente RCON próprio (stdlib) | **APROVADO COM RESSALVA** | Confirmado no bytecode: o bind é no `server-ip` (vazio → `0.0.0.0`), e um tipo desconhecido responde `Unknown request <hex>`, então a sentinela funciona. **Mas o `RconClient.run()` lê até 1460 bytes e encerra a conexão se o tamanho lido ≠ tamanho do pacote + 4** (`if (len != read-4) return`). Mandar comando e sentinela coladas (como no esboço) pode juntar os dois num `read` e derrubar a conexão. Correção: enviar a sentinela só **depois** de receber o 1º pacote da resposta. |
| 3 | `mcrcon` (PyPI) 0.7.0 | REJEITADO (como dependência) | Confirmado: 0.7.0, 30/07/2021, MIT, parado. |
| 4 | `rcon` (conqp) 2.4.9 | REJEITADO | Confirmado: GPLv3, repositório **arquivado**, última versão 05/11/2024. |
| 5 | `mcipc` 2.4.2 | REJEITADO | Confirmado: GPLv3, 22/08/2022. |
| 6 | `aio-mc-rcon` | **APROVADO COM RESSALVA** (alternativa) | O pesquisador marcou como NV. Existe no PyPI: **3.5.0, 18/09/2026, MIT**, ativo. É assíncrono (asyncio). O cliente próprio continua mais simples. |
| 7 | `mcrcon` CLI (Tiiffi) v0.7.2 | APROVADO (uso manual) | Confirmado: Zlib, 30/10/2021, tem `mcrcon-0.7.2-windows-x86-64.zip`, 1114 estrelas. |
| 8 | Autoteste KubeJS `zz_selftest.js` em `test-kit/` | **APROVADO COM RESSALVA** | As APIs usadas existem no 1.20.1/2001: `ServerEvents.loaded`, `getLootData()`, `LootTable.EMPTY`, `Registries.STRUCTURE`, `getStructureManager().get()` e a pasta `structures/` do 1.20.1. Os IDs de exemplo existem no repo: `radiotowers:radiotower` e `_2` no `structure_set`, `kubejs:vacina_prototipo` em `lazaro_itens.js`, `laboratorio_zero.nbt`. Ressalvas: não foi executado; trocar o `forEach` com `function` por laço `for` com `var` só se o Rhino reclamar; o comando deve devolver 1 ou 0 **e** logar a linha, porque o RCON só vê o que é síncrono. |
| 9 | `/apoctest ...` existente (fora do git) | **APROVADO COM RESSALVA** | Confirmado no arquivo (247 linhas). **`apoctest kill minecraft:zombie - 200` não faz parse**: `tipo` usa `Arguments.STRING` = `StringArgumentType.string()` (confirmado em `ArgumentTypeWrappers` 2001), e sem aspas o `:` não é aceito. Use `apoctest kill "minecraft:zombie" - 200`. Versionar o script em `test-kit/` está certo. |
| 10 | `/ammomatrix_teste receitas` | APROVADO | Confirmado em `pack/kubejs/server_scripts/ammo_matrix_maquina.js:88`. |
| 11 | Linha de resumo do KubeJS `Loaded N/N KubeJS <tipo> scripts in X s with E errors and W warnings` | **APROVADO COM RESSALVA** | A string foi confirmada no código (`ScriptManager.java:229`, branch 2001) e no log real (`Loaded 12/12 ... with 0 errors and 0 warnings`). **Ela é emitida antes de as receitas serem processadas**: no `logs/kubejs/server.log` real, `Failed to parse recipe 'mekanismtools:steel/tools/paxel...'` aparece **depois** da linha "0 warnings". Ela só conta erros de carga de script. Os erros de receita e de handlers de evento precisam ser contados pelas linhas `[ERROR]`/`[WARN]` do `server.log`. |
| 12 | `Reloaded with no KubeJS errors!` | APROVADO COM RESSALVA | Existe no jar (`MinecraftServerKJS.kjs$afterResourcesLoaded`, via `kjs$tell`). Só sai depois de um `/reload`, e condicionado às `CommonProperties`. Não serve como sinal de boot. |
| 13 | `kubejs errors server` como critério de FALHA | **REJEITADO como critério** (ok como informativo) | Confirmado no código: devolve `No errors or warnings found!` só se `errors` **e** `warnings` estiverem vazios. Senão chama `getPlayerOrException()` e falha no console/RCON. Como conta *warnings*, o aviso conhecido do paxel do Mekanism Tools já dá FALHA falsa. |
| 14 | `kubejs export` / `dump_registry` / `list_tag` / `reload server_scripts` | APROVADO COM RESSALVA | Os subcomandos existem (`KubeJSCommands.java` 2001). O `export` **dispara um `/reload` completo** e só responde `Done! Export in local/kubejs/export` depois, de forma assíncrona, então via RCON a resposta se perde. Espere o arquivo `local/kubejs/export/index.json`. As opções do `dev.properties` citadas existem todas (`DevProperties`). |
| 15 | spark 1.10.53: `tps`, `healthreport --memory`, `tickmonitor --threshold-tick`, `profiler ... --save-to-file` | **APROVADO COM RESSALVA (importante)** | Sintaxes confirmadas no código de 09/2023: aliases `tps`/`cpu` e `healthreport`/`health`/`ht`, flags `--memory`/`--network`, `--threshold`/`--threshold-tick`/`--without-gc`, `--save-to-file`. **Todo comando do spark roda em `executeAsync`** (`SparkPlatform.java:332`), e `tps`/`healthreport` respondem com `replyPrefixed` (só para quem chamou). Via RCON a resposta chega depois de o `runCommand` voltar e **se perde**: o buffer do `RconConsoleSource` é limpo no próximo comando. **Mande os comandos do spark pelo stdin do servidor** (fonte = console, que vai para o `latest.log`) e leia o log. O `tickmonitor` usa `broadcastPrefixed` e já vai para o log. |
| 16 | Chunky 1.3.146 (`world`/`center`/`radius`/`start`, `Task finished ...`) | APROVADO | Confirmado no commit de 06/05/2024: `task_done` = `Task finished for %s. Processed: %s chunks (%s%%), Total time: %s:%s:%s`, `task_update` = `Task running for %s. ...`, `format_start_confirm` (pede `confirm`). O console do Chunky no Forge é `server.createCommandSourceStack()`, então tudo vai para o log. A regex do driver casa. |
| 17 | `forge tps` | APROVADO | Formato confirmado na lang do Forge 47.4.32: `Overall: Mean tick time: {0} ms. Mean TPS: {1}` e `Dim {0} ({1}): ...`. É **síncrono**, então funciona via RCON. É a melhor fonte de TPS e MSPT para o driver. |
| 18 | `forceload add -64 -64 63 63` | APROVADO | Confirmado: `Marked %s chunks in %s from %s to %s to be force loaded`. |
| 19 | `locate structure radiotowers:radiotower` | APROVADO | Confirmado: `The nearest %s is at %s (%s blocks away)` / `Could not find a structure of type ...`. |
| 20 | `place structure radiotowers:radiotower 2000 80 2000` | **APROVADO COM RESSALVA** | Confirmado no bytecode: `place structure` **ignora o bioma** (o predicado devolve sempre `true`), mas chama `checkLoaded` → em (2000, 2000) sem forceload dá `That position is not loaded`. Faça `forceload add 1936 1936 2063 2063` antes, ou use coordenadas dentro da área carregada. O Y é ignorado. Sucesso = `Generated structure "..."`. |
| 21 | `place template apocalypse:laboratorio_zero 3000 60 3000 => Placed` | **REJEITADO como escrito** | 1) A mensagem de sucesso é **`Loaded template "%s" at %s, %s, %s`**, não "Placed": a regex sempre falharia. 2) Também chama `checkLoaded`, então a área tem de estar carregada (o laboratório é grande: carregue toda a caixa). Falhas: `There is no template with id "..."` / `Failed to place template`. |
| 22 | `setblock` + `loot insert ... loot radiotowers:chests/airdrop_loot` + `data get` | APROVADO COM RESSALVA | Sintaxe e mensagens confirmadas: `Dropped %s items` / `Dropped %s %s` (1 item), e a regex `Dropped [1-9]` cobre as duas. A tabela inexistente é `LootTable.EMPTY`. Ressalva: o `setblock` sobre um baú igual falha ("Could not set the block") e os itens antigos ficam. Para repetir 10×, faça `setblock ... air` antes. |
| 23 | `summon zombie 0 -59 0 {NoAI:1b}` + `loot spawn ... kill` | APROVADO COM RESSALVA | Sintaxe ok. Y=-59 fica dentro de deepslate: o zumbi sufoca e pode morrer antes do `loot`. Use `fill` para abrir espaço ou Y alto com `Invulnerable:1b`. A observação de que o loot de armas é via `EntityEvents.death` e precisa do `/apoctest kill` está correta (`loot_armas.js:192`). |
| 24 | "Se o In Control bloqueia `summon`" (NV na pesquisa) | Respondido pelo crítico | `pack/config/incontrol/spawn.json` tem a regra 4 `{"when":"onjoin","hostile":true,"result":"deny"}`, que vem depois da lista de zumbis permitidos. O `summon` dispara `EntityJoinLevelEvent`, então **`summon minecraft:skeleton` deve ser negado**. Teste válido da regra *onjoin* (não da regra de spawn natural): `summon minecraft:skeleton 0 100 0` → `execute if entity @e[type=minecraft:skeleton]` ⇒ esperado `Test failed`. |
| 25 | Regras de spawn natural / hordas exigem jogador | APROVADO | Correto: o spawn natural exige jogador a menos de 128 blocos. `pauseEventServer = true` confirmado em `hordes-common.toml:69`. |
| 26 | In Control / Lost Cities: subcomandos | APROVADO (sem uso no fluxo) | As classes `CmdDebug`/`CmdReload`/`CmdList` e `CommandLocate`/`CommandStats`/`CommandMap` existem nos branches 1.20. A versão 9.7.0 exata não foi conferida. |
| 27 | HeadlessMC | **APROVADO COM RESSALVA (opcional)** | Confirmado: MIT, 439 estrelas, push em 24/12/2026, 2.10.0 (13/07/2026) com `.exe` Windows, e **3.0.0-RC9 (16/11/2026) marcado como "latest", não como pré-release**. O jar 3.x roda em Java 25 (getting-started.md); o `.exe` nativo dispensa. As propriedades **mudam entre versões** (ver Correções). **O Create 6.0.8 traz o Flywheel 1.0.5 embutido** (`META-INF/jarjar/flywheel-forge-1.20.1-1.0.5.jar`) e não dá para removê-lo: o comportamento com o LWJGL stub é desconhecido e pode inviabilizar o teste de cliente. |
| 28 | mc-runtime-test (Action 5.1.0) + mc-runtime-test-mod `1.20.1-latest` | APROVADO COM RESSALVA | Confirmado: Action 5.1.0 de 13/12/2026, MIT. Release `1.20.1-latest` (12/10/2026) com `mc-runtime-test-1.20.1-forge-latest.jar`. As propriedades `McRuntimeGameTest`, `...CloseAnyScreen`, `...FastWorld` e `McRuntimeGameCloseCreateWorldScreen` foram confirmadas em `McRuntimeTest.java`. A Action usa HeadlessMC **3.0.0-RC9** por padrão e tem passo de bootstrap para **Windows** também. Mesma ressalva do Flywheel/Embeddium. |
| 29 | hmc-specifics | REJEITADO para 1.20.1 | Confirmado em `docs/specifics.md`: `1.20.1-1.20.4 ❌`. |
| 30 | Cliente headless como "jogador" via `--quickPlayMultiplayer` | APROVADO COM RESSALVA (experimental) | Plausível (Quick Play desde 1.20), mas nada verificado com este pack. Depende do item 27 (Flywheel). |
| 31 | WSL2 + Xvfb + llvmpipe | APROVADO COM RESSALVA (experimental) | Viável em tese: a Action usa `xvfb-run ... -Dhmc.xvfb.check=true` (propriedade da 3.x). É lento, não foi testado e exige baixar o jogo dentro do WSL. |
| 32 | mineflayer + minecraft-protocol-forge | REJEITADO | Concordo. Confirmado: npm `1.0.0` (**publicado em 13/02/2016**, não em 2022), `forgeHandshake3.js` só no git (package.json diz 1.2.0, mas **não há release nem tag 1.2.0**; a única tag é `v1.0.0`). A issue #42 (TaCZ) está aberta desde 02/06/2025. |
| 33 | Baritone | REJEITADO | Concordo com o veredito, mas **a v1.10.8 é para 1.20.5/1.20.6**. Para 1.20/1.20.1 é a **v1.10.5** (notas das releases). |
| 34 | Forge GameTest | REJEITADO | Confirmado: `!FMLLoader.isProduction() && (...)` no branch 1.20.1. |
| 35 | yuniko-software/minecraft-mcp-server | REJEITADO | Confirmado: README "Currently supports Minecraft version 1.21.11", npm 1.2.0, Apache-2.0. |
| 36 | FundamentalLabs / Kevin-Liu-01 / CaYatur / SomExE | REJEITADO | Não conferi um por um. Todos usam mineflayer, e por isso caem pelo mesmo motivo do item 32. |
| 37 | MinecraftCodeFoundary/Minecraft-MCP-Server | REJEITADO (como dependência) | Confirmado: 12 estrelas, **4 commits**, último push 13/02/2026, `minecraft-rcon-mcp` **não está no PyPI**. A dependência `aio-mc-rcon` existe. Serve só como referência para o `run_command_with_log`. |
| 38 | SkyToti / Faneraiy14 / Arkteus / scotteratigan / deemkeen | REJEITADO | SkyToti tem 0 estrelas (confirmado). Imaturos. |
| 39 | lolifamily/Minecraft-MCP | REJEITADO | Confirmado no README: nós suportados 1.18.2, 1.20.6 e 26.1.2. Não tem 1.20.1. |
| 40 | InventivetalentDev/minecraft-mcp | REJEITADO | Plugin Paper + Fabric, não serve para Forge. |
| 41 | langyo/minecraft-mod-mcp | APROVADO COM RESSALVA (só instância de teste) | Confirmado: release v0.4.40 (04/12/2026) com `minecraft-mcp-1.20.1-forge-v0.4.40.jar`, npm 0.4.40 "MIT OR Apache-2.0", 45 estrelas, ativo. O comando `claude mcp add -s user ...` está na doc. Ressalvas: prefira **`-s local`** a `-s user` (user vale para todas as sessões do dono); a ponte HTTP em `127.0.0.1:9876` com `execute_command` controla o jogo, então nunca na instância do CurseForge; compatibilidade com os 124 mods não verificada; exige render real. |
| 42 | MCP RCON próprio (~40 linhas, FastMCP) | APROVADO COM RESSALVA (opcional) | `mcp` não está instalado (verificado). O `site-packages` do `C:\Python313` é gravável, então `pip install "mcp[cli]"` funciona com `python -I`. Herda as ressalvas dos itens 2 e 15 (sentinela, spark via stdin). |
| 43 | "Não atrapalhar o dono" (prioridade, Firewall, checar processos) | APROVADO COM RESSALVA | `BELOW_NORMAL_PRIORITY_CLASS` existe no `subprocess` do Windows. O `server-ip=127.0.0.1` vale também para o RCON (confirmado). Mas prioridade **não limita RAM, disco nem cache**: o pregen do Chunky satura todos os núcleos. Aplique a checagem do "dono jogando" **também ao pregen**, não só ao cliente, e/ou limite com `-XX:ActiveProcessorCount=4`. O `curseforge_aberto()` do `debug_instancia.py` (branch `origin/hotfix/26.12.5.1`) só procura `javaw.exe` pelo nome, o que é grosseiro. O filtro por `CommandLine` contendo o caminho da instância, proposto na pesquisa, é melhor. |

---

## 2. Correções à pesquisa (afirmações erradas ou imprecisas)

1. **`place template ... => Placed`**: errado. A lang vanilla 1.20.1 tem `commands.place.template.success = "Loaded template \"%s\" at %s, %s, %s"`. Regex correta: `Loaded template`.
2. **`place structure`/`place template` em (2000, 2000) e (3000, 3000)**: os dois falham com `That position is not loaded`, porque `PlaceCommand.checkLoaded` é chamado em feature, structure e template (bytecode). O NV "se ignora o bioma" tem resposta: **ignora**.
3. **Driver, `props()`**: `rcon_port` vira `rcon-port` e `rcon_password` vira `rcon-password`. As chaves reais são **`rcon.port`** e **`rcon.password`** (conferido no `test/server/server.properties`). Do jeito que está, o RCON fica sem senha e o servidor loga `No rcon password set in server.properties, rcon disabled!` (string confirmada no `RconThread`).
4. **Sentinela RCON "colada"**: o vanilla encerra a conexão se um `read` trouxer mais de um pacote. Envie a sentinela só depois do primeiro pacote de resposta (o servidor processa um pacote por vez e manda todos os blocos de 4096 antes de ler o próximo).
5. **spark via RCON**: não funciona de forma confiável, porque os comandos são assíncronos e `reply` vai só para o remetente. A pesquisa marcou `spark tps`/`healthreport` como saída de texto útil via RCON e propôs amostrar `spark tps` a cada 30 s pelo RCON. Isso deve ir pelo **stdin** do processo, lendo o `latest.log`. Para TPS/MSPT síncrono via RCON, use `forge tps`.
6. **`kubejs errors server` "sem erros = No errors or warnings found!"**: correto, mas conta *warnings* também. Como critério de FALHA dá falso positivo com avisos já conhecidos.
7. **Linha `Loaded N/N ... with 0 errors`**: não é "a contagem confiável" de erros do KubeJS. Ela sai antes das receitas e não inclui erros de receita nem de handlers (prova no `server.log` real).
8. **`apoctest kill minecraft:zombie - 200`**: não faz parse (`StringArgumentType.string()` não aceita `:` sem aspas). Use `"minecraft:zombie"`.
9. **HeadlessMC: propriedades misturadas entre versões.** Na **2.10**: `-lwjgl`, `hmc.check.xvfb`, `hmc.mcdir`, `hmc.gamedir`, `hmc.offline`. Na **3.x**: `--headless` (doc atual), `hmc.xvfb.check`, `hmc.files.mc`, `hmc.files.game`. A pesquisa recomenda o jar 2.10 mas cita `-Dhmc.xvfb.check=true`, que é da 3.x. O próprio autor, na issue #208, cita `hmc.check.xvfb` (2.3.1).
10. **"Estável: 2.10.0; 3.0.0-RC9 release candidate"**: no GitHub o RC9 **não** é pré-release e é o "latest". A Action 5.1.0 usa `hmc-version: 3.0.0-RC9` por padrão. Para seguir o caminho testado pela Action, use o **`headlessmc-launcher-windows-x64.exe` do RC9** (sem Java 25), não o jar 2.10.
11. **"A Action é para Linux/GitHub"**: a `action.yml` 5.1 tem o passo "Bootstrap HeadlessMc (Windows)". Continua sendo uma Action, mas os passos funcionam no Windows.
12. **Issue #208**: é de **Fabric** 1.20.1 (Temurin 17, GitHub Actions), não de Forge. A conclusão (Embeddium não roda com o LWJGL patchado) provavelmente vale para o Forge, mas é inferência.
13. **Lista de mods a remover no headless**: falta dizer que o **Flywheel vem dentro do Create 6.0.8** (jar-in-jar) e não pode ser removido. Se o Flywheel não aceitar o GL stub, o teste de cliente headless no Windows morre.
14. **minecraft-protocol-forge**: o npm 1.0.0 é de **2016**, não de 2022. A "release 1.2.0 de 03/2026" não existe como release nem como tag, é só a versão do `package.json`.
15. **Baritone v1.10.8 = 1.20.1**: errado. É 1.20.5/1.20.6. A linha 1.20/1.20.1 é a **v1.10.5**.
16. **`aio-mcrcon` [NV]**: o nome no PyPI é `aio-mc-rcon` (3.5.0, MIT, 09/2026).
17. **langyo/minecraft-mod-mcp, licença**: GitHub detecta Apache-2.0 e o npm declara "MIT OR Apache-2.0". Não há conflito (dual), só imprecisão.
18. **`Reloaded with no KubeJS errors!` "[V] latest.log"**: não aparece no `latest.log` atual do servidor de teste. Só sai após `/reload`. Existe no jar, mas não vale como sinal de boot.

---

## 3. Riscos

**Bugs do esboço do driver (bloqueantes)**
- **R1 `props()`**: RCON desligado (Correção 3).
- **R2 RCON antes do listener**: a conexão é aberta logo após o `Done (`. O listener do RCON sobe **depois** do "Done" ("Starting remote control listener"). Sem retry, o `ConnectionRefusedError` não é tratado. Precisa de laço de retry de ~30 s.
- **R3 sentinela colada**: conexão encerrada de forma intermitente (Correção 4).
- **R4 `r.cmd("stop")`**: o servidor fecha o socket sem responder, o `_rx` lança `ConnectionError`, o script morre antes de escrever o relatório e o Java fica sem `wait`. Mande `stop` pelo stdin (`proc.stdin.write(b"stop\n")`) ou envolva em `try`.
- **R5 spark e `kubejs export`**: saídas assíncronas se perdem via RCON. Comandos com saída assíncrona devem ir pelo stdin, lendo o log a partir de um offset.

**Bateria**
- **R6 falsos negativos e positivos**: `Placed` (template), áreas não carregadas, `apoctest kill` sem aspas, `kubejs errors server` com warnings e zumbi sufocando em Y=-59.

**Cobertura**
- **R7 cobertura enganosa do KubeJS**: confiar na linha "0 errors" deixa passar receitas e handlers quebrados. Conte `[ERROR]` e `[WARN]` do `logs/kubejs/server.log` contra a lista `CONHECIDOS`.
- **R8 cliente headless pode ser inviável**: Flywheel embutido no Create, Embeddium/Oculus removidos e 124 mods nunca testados com LWJGL stub. Trate a Etapa 6 como experimento, não como parte do fluxo, até alguém provar que um boot passa.

**Impacto no dono e no ambiente**
- **R9 o dono jogando**:
  - O pregen (`@chunky 500`, cerca de 3.900 chunks) e o `-Xmx6G` concorrem com a instância dele, mesmo em `BELOW_NORMAL`.
  - Aplique a checagem do processo do CurseForge também ao pregen, ou reduza o raio e os núcleos.
  - **Nunca** apontar HeadlessMC ou minecraft-mod-mcp para a pasta da instância do CurseForge.
  - Não registrar MCP com `-s user`.
- **R10 estado compartilhado**:
  - O driver reescreve o `server.properties` do `test/server` do checkout principal. Sem lockfile e sem restauração, dois workers ou um teste manual do dono colidem.
  - Prefira um `server.properties` próprio por execução (copiar o diretório para `test/server-<run>` ou gerar o arquivo e restaurar no `finally`).
- **R11 `sync_server.py` apagando `config`**: correto para reprodutibilidade (hoje é `copytree(dirs_exist_ok=True)`, confirmado). Mas também apaga configs geradas por mods que não estão em `pack/config`; elas são regeneradas, o que é aceitável. **Não** apague `config` do `test/server` enquanto o servidor estiver rodando (lockfile).

**Windows**
- **R12 shells**: o `grep MISSING` da Etapa 1 só roda no Git Bash; no PowerShell use `Select-String MISSING` ou faça o `deps.py` sair com código ≠ 0. O `cmd /c rmdir` funciona, mas `shutil.rmtree` é mais simples. O `java` do PATH é o 21.0.8 (confirmado), adequado ao Forge 47.

**Licenças**
- **R13**: nada disso vai no zip do pack (`test-kit/` fica fora de `pack/`), então GPL/LGPL (spark, Chunky, KubeJS, Baritone) não importa para redistribuição. Os jars de teste (mc-runtime-test MIT, minecraft-mod-mcp MIT/Apache) **não** podem entrar em `pack/mods`.

---

## 4. Ajustes recomendados ao fluxo (sugestão do crítico)

**Bateria corrigida** (`=>` = regex esperada; `!` = enviar por **stdin** e ler o log desde o offset):
```
apoc_selftest                                        => .           # e conferir "SELFTEST OK" no log
forceload add -64 -64 63 63                          => Marked
forceload add 1936 1936 2063 2063                    => Marked
forceload add 2960 2960 3071 3071                    => Marked      # ajustar ao tamanho do laboratorio_zero
locate structure radiotowers:radiotower              => The nearest
place structure radiotowers:radiotower 2000 80 2000  => Generated structure
place template apocalypse:laboratorio_zero 3000 60 3000 => Loaded template
setblock 0 -60 0 minecraft:air
setblock 0 -60 0 minecraft:chest                     => Changed the block
loot insert 0 -60 0 loot radiotowers:chests/airdrop_loot => Dropped [1-9]
data get block 0 -60 0 Items                         => Items
summon minecraft:skeleton 0 100 0
execute if entity @e[type=minecraft:skeleton]        => Test failed # regra onjoin do In Control
apoctest receitas
apoctest kill "minecraft:zombie" - 200
ammomatrix_teste receitas
forge tps                                            => Mean TPS
! spark healthreport --memory
@chunky 500
forge tps                                            => Mean TPS
! spark tps
```
O `stop` também vai pelo stdin.

**`Rcon.cmd` seguro:**
1. Enviar o comando e receber o 1º pacote.
2. Só então enviar o tipo 0 (sentinela).
3. Acumular os pacotes com o id do comando até chegar o id da sentinela.

**Critério de FALHA do KubeJS:** linhas `[ERROR]` em `logs/kubejs/{startup,server}.log` não cobertas por `CONHECIDOS`, mais `errors > 0` na linha de resumo. Os `[WARN]` vão para AVISO.
