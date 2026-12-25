# FRENTE 7 — Ferramentas e fluxo de teste automatizado (pesquisa)

Data: 24/12/2026. Pack: Apocalypse Survival 1.20.1 / Forge 47.4.32 (~124 mods). Fase de pesquisa, sem nenhuma alteração no repo.

Legenda: **[V]** = conferido nesta pesquisa (código-fonte, API do GitHub/npm/PyPI, arquivos locais); **[NV]** = não verificado, tirado de documentação ou dedução, precisa de teste prático. **Nenhum servidor nem cliente foi iniciado nesta pesquisa**, então nenhum comando de jogo foi executado neste pack.

---

## 0. Resumo executivo

| Ferramenta | Veredito | Por quê |
|---|---|---|
| Servidor dedicado + parse de log (o que já existe) | **Base do fluxo.** Precisa de um driver em Python | `start_test_server.sh` funciona, mas não tem timeout, não detecta "Done", não classifica erros e depende de `tail -f` no Git Bash |
| RCON (cliente próprio em Python, só biblioteca padrão) | **Recomendado** | Resposta síncrona por comando. O protocolo tem ~40 linhas e evita dependências GPL ou abandonadas |
| Autoteste em KubeJS (`/apoctest`, `SELFTEST`) | **Recomendado**, já existe parcialmente | `test/server/kubejs/server_scripts/zz_teste.js` (fora do git) já tem `/apoctest loot|kill|tier|ae2|receitas|nbt` |
| spark + Chunky (já no pack) | **Recomendado** | `spark tps`, `spark healthreport --memory`, `spark tickmonitor` e `chunky ...` têm saída em texto no console |
| HeadlessMC + mc-runtime-test (cliente sem janela) | **Opcional, com limitações sérias** | Funciona com Forge 1.20.1, mas o modo `-lwjgl` não roda Embeddium/Oculus. No Windows não há Xvfb (só no WSL2). O hmc-specifics **não tem build 1.20.1** |
| mineflayer / minecraft-protocol-forge / Baritone | **Não viável** para este pack | O handshake FML3 só existe no git, e o npm está parado na 1.0.0 de 2022. Há bug aberto justamente com TaCZ (#42), e registries modded quebram o mineflayer |
| Forge GameTest | **Não compensa** | No Forge 1.20.1 o GameTest fica desligado em produção (`!FMLLoader.isProduction()`) **[V]**. Exigiria um mod próprio em ambiente userdev |
| MCPs de Minecraft | **Nenhum é necessário.** Opcional: RCON-MCP pequeno, ou o `langyo/minecraft-mod-mcp` para o cliente | Os MCPs via mineflayer (yuniko etc.) não falam Forge nem 1.20.1. Os via RCON funcionam com qualquer servidor, mas são imaturos (0 a 12 estrelas) |

---

## 1. O que já existe (estado atual) e o que melhorar

### 1.1 Inventário [V]
- `scripts/fetch.py pack <cache>`: baixa os jars do CDN do CurseForge (`mediafilez`/`edge.forgecdn.net`) pelo file-id do `.pw.toml` e confere o sha1.
- `scripts/deps.py <dir_jars>`: lê o `mods.toml` e os jar-in-jar e marca `<<< MISSING`.
- `scripts/sync_server.py pack <cache> <srv>`: apaga `srv/mods`, copia os jars com `side != client` e copia `config`, `defaultconfigs`, `kubejs` e `ldlib` com `copytree(dirs_exist_ok=True)`.
- `scripts/start_test_server.sh` (vai copiado para `test/server`): `tail -f cmds.txt | java @user_jvm_args.txt @libraries/.../win_args.txt nogui > console.log`.
- `scripts/debug_instancia.py`: **não está no branch atual** (`Gabhriel-bit/modpack-task-update-3`). Está no commit `2c42fc5`, nos branches `feature/debug-logs`, `feature/caution-charm` e `origin/hotfix/26.12.5.1`. Tem a lista `CONHECIDOS` (regex → gravidade/origem/nota), que vale reaproveitar no parse do log do servidor.
- Servidor de teste real em `C:\Users\Gabriel\Documents\modpacks\apocalypse-survival\test\server` (checkout principal, fora do git):
  - Java 21.0.8 (`java -version` conferido) e `-Xms4G -Xmx6G`; 81 jars.
  - `server.properties`: `enable-rcon=false`, `online-mode=false`, `level-seed=` vazio, `view-distance=8`.
  - `local/kubejs/dev.properties` com `logErroringRecipes=true`.
  - `kubejs/server_scripts/zz_teste.js` (247 linhas, **só no servidor de teste, não versionado**): comando `/apoctest loot|kill <tipo> <extra> <n>|nbt|tier|receitas|ae2` com FakePlayer, Apotheosis, Champions e AE2, que loga `[TESTE] ...`.
  - No pack, `ammo_matrix_maquina.js` registra `/ammomatrix_teste receitas` (FakePlayerFactory + CraftingMenu).
- **Worktrees não têm `test/` nem `tools/`**: estão só no checkout principal. Workers em worktree precisam do caminho absoluto ou de um diretório próprio.
- Máquina: 63 GB de RAM, RTX 4070 + iGPU AMD, WSL2 com Ubuntu instalado e rodando, Node 22, Python 3.13 e Claude Code 2.1.340. Não há `uv`/`uvx`.

### 1.2 Problemas e melhorias
1. **Sem timeout nem detecção de fim de boot.** Hoje alguém precisa olhar o `console.log`. Falta um driver que inicie o Java, espere `Done (` ou um erro fatal, aplique o timeout e saia com código.
2. **`tail -f cmds.txt | java`** só funciona no Git Bash e deixa o `tail` órfão quando o Java morre. O `Popen(stdin=PIPE)` do Python resolve isso nas duas shells.
3. **`sync_server.py` não remove scripts apagados**: `copytree(dirs_exist_ok=True)` deixa no servidor de teste os `.js`/configs que saíram do pack, e o teste roda com um estado que o jogador não tem. Proposta: apagar `kubejs/{server_scripts,startup_scripts,client_scripts,data,assets}` e `config` antes de copiar, e depois copiar os scripts só de teste de uma pasta versionada (ex.: `test-kit/kubejs/server_scripts/zz_*.js`).
4. **Os testes `zz_teste.js` não estão no git**, então podem se perder e cada worker não os tem. Recomendo versionar em `test-kit/` (fora de `pack/`, para não ir no zip) e fazer o `sync_server.py` copiá-los.
5. **Mundo e seed:** usar `level-seed` fixo e `level-name` novo por execução (ex.: `world_ci`, apagado antes) para o worldgen ser reproduzível e o resultado não depender de mundo antigo. O servidor tem hoje `world`, `world_26.12.2.0` e `world_26.12.3.0`.
6. **Portas e concorrência:** dois workers podem rodar ao mesmo tempo. O driver deve escolher porta livre (game e RCON), usar `server-ip=127.0.0.1` (também evita o pop-up do Firewall do Windows na tela do dono) e manter um lockfile por diretório de servidor.
7. **Não atrapalhar o dono:** rodar o Java com `BELOW_NORMAL_PRIORITY_CLASS` e `-Xmx6G`. A memória é folgada (63 GB).
8. **Parse do log com classificação** (crash / NOVO / quebra / desempenho / ruído), reaproveitando `CONHECIDOS` do `debug_instancia.py` e acrescentando os padrões do servidor (seção 1.3).
9. **`/kubejs errors server` via console ou RCON** só serve como sinal binário [V, código do KubeJS 2001]. Sem erros, responde `No errors or warnings found!`. Com erros, chama `getPlayerOrException()` e falha porque não há jogador. A contagem confiável é a linha do log (abaixo).

### 1.3 Regex de log recomendadas
Formatos reais [V] no `test/server/logs/latest.log`: `[22dez.2026 01:01:58.201] [Worker-Main-11/ERROR] [logger/]: msg`. No `console.log`: `[01:02:02] [Server thread/INFO] [minecraft/DedicatedServer]: Done (2.312s)! For help, type "help"`. No `logs/kubejs/server.log`: `[01:01:58] [WARN] Failed to parse recipe ...`.

| Categoria | Regex (Python) | Onde |
|---|---|---|
| Boot ok | `Done \((\d+[.,]\d+)s\)! For help` | console.log / latest.log [V] |
| Crash/fatal | `---- Minecraft Crash Report ----\|Exception in server tick loop\|Encountered an unexpected exception\|Failed to start the minecraft server\|Mod loading has failed\|LoadingFailedException\|Failed to load datapacks, can't proceed` | latest.log + `crash-reports/` [NV, strings conhecidas do vanilla/Forge] |
| Dependência faltando | `Missing or unsupported mandatory dependencies\|Mod ID: '([^']+)', Requested by: '([^']+)'.*Actual version: '\[MISSING\]'` | latest.log [NV] |
| Mixin | `Mixin apply (for mod \S+ )?failed\|MixinApplyError\|InvalidInjectionException\|Critical injection failure\|MixinTransformerError` | latest.log [NV] |
| KubeJS (resumo) | `Loaded (\d+)/(\d+) KubeJS (server\|startup) scripts in [\d.]+ s with (\d+) errors and (\d+) warnings` | logs/kubejs/*.log [V: "Loaded 12/12 ... with 0 errors and 0 warnings"] |
| KubeJS (reload) | `Reloaded with no KubeJS errors!` (OK); qualquer outra variante = falha | latest.log [V] |
| KubeJS (linhas) | `^\[[\d:]+\] \[(ERROR\|WARN)\] (.*)` | logs/kubejs/server.log, startup.log [V] |
| Receitas | `Failed to parse recipe\|Parsing error loading recipe\|Couldn't parse data file\|Error parsing recipe` | latest.log / kubejs [V parcial] |
| Loot/tags | `Couldn't parse element loot_tables:\|Couldn't parse loot table\|loot table element validation problem\|Couldn't read tag list\|Couldn't load tag` | latest.log [V parcial] |
| Worldgen/datapack | `Unbound values in registry\|Missing referenced\|Failed to parse .*worldgen\|Feature order cycle\|Detected setBlock in a far chunk` | latest.log [NV, exceto setBlock V] |
| Desempenho | `Can't keep up! Is the server overloaded\? Running (\d+)ms or (\d+) ticks behind` | latest.log [V string] |
| Watchdog | `A single server tick took [\d.]+ seconds \(should be max 0.05\)\|ServerHangWatchdog` | latest.log [NV] |
| Autoteste | `\[TESTE\] .*\|SELFTEST (OK\|FAIL).*` | latest.log / kubejs/server.log (convenção própria) |

Regra do relatório: **FALHA** = boot não chegou a `Done` dentro do timeout, crash, dependência faltando, KubeJS com `errors > 0`, `SELFTEST FAIL` ou qualquer linha ERROR que não case com `CONHECIDOS` ("NOVO"). **AVISO** = `Can't keep up` fora do pregen e WARN novos.

---

## 2. RCON

### 2.1 Bibliotecas e ferramentas [V metadados]
| Opção | Versão / data | Licença | Comentário |
|---|---|---|---|
| **Cliente próprio (stdlib `socket`+`struct`)** | — | do repo | Recomendado: ~40 linhas, sem dependência e com suporte a respostas em vários pacotes (truque do pacote sentinela) |
| `mcrcon` (PyPI, uncaught-exceptions) | 0.7.0, 2021-07-30 | MIT | Parado desde 2021. Lê um pacote só, então trunca respostas acima de 4096 bytes |
| `rcon` (PyPI, conqp) | 2.4.9, 2024-11 | GPLv3 | Repositório **arquivado** (2025). GPL |
| `mcipc` (conqp) | 2.4.2, 2022 | GPLv3 | Parado |
| `aio-mcrcon` | — | — | Usado pelo minecraft-rcon-mcp. Não consultei os metadados (a consulta ao PyPI falhou) [NV] |
| `mcrcon` CLI (Tiiffi) | v0.7.2, 2021-10-30, tem zip Windows x64 | Zlib | Bom para uso manual (`mcrcon -H 127.0.0.1 -P 25575 -p SENHA "spark tps"`) |

Configuração do `server.properties` do teste: `enable-rcon=true`, `rcon.port=<livre>`, `rcon.password=<aleatória por execução>`, `server-ip=127.0.0.1`, `broadcast-rcon-to-ops=false`. **[NV]** que o RCON do 1.20.1 faz bind no `server-ip` (lembro do código vanilla, mas não conferi).

Detalhes do protocolo vanilla (de memória do código do `RconClient`, **[NV]**): a autenticação (type 3) responde com o mesmo id, ou -1 se a senha estiver errada. O comando (type 2) roda no thread do servidor e responde em blocos de 4096 bytes. Um tipo desconhecido responde `Unknown request <hex>` com o mesmo id, e isso serve de sentinela de fim de resposta.

**Limite importante:** o RCON só devolve o que o comando manda para a *source* (`sendSuccess`/`sendSystemMessage`). Mensagens assíncronas (progresso do Chunky, resultado de profiler, `console.info` do KubeJS) vão para o **log**. O padrão certo é "comando via RCON + ler o log a partir do offset anterior", como faz a ferramenta `run_command_with_log` do minecraft-rcon-mcp.

### 2.2 Bateria de comandos útil (sem jogador conectado)
Todos são vanilla 1.20.1 ou de mods do pack. Sintaxe vanilla **[V conhecimento]**; mods conforme indicado.

| Objetivo | Comando | Sucesso esperado |
|---|---|---|
| Carregar uma área fixa | `forceload add -64 -64 63 63` | `Marked ... chunks` |
| Estrutura do pack existe e gera | `locate structure radiotowers:radiotower` | `The nearest radiotowers:radiotower is at [x, ~, z] (N blocks away)`; falha: `Could not find a structure of type ...` |
| Colocar estrutura (crash de gen, peças faltando) | `place structure radiotowers:radiotower 2000 80 2000` | `Generated structure ...`; falha: `Failed to place structure` [NV: se ignora o bioma] |
| Template do boss | `place template apocalypse:laboratorio_zero 3000 60 3000` | `Placed template ...`; o arquivo `kubejs/data/apocalypse/structures/laboratorio_zero.nbt` é **template**, não structure [V] |
| Loot table de baú | `setblock 0 -60 0 minecraft:chest` → `loot insert 0 -60 0 loot radiotowers:chests/airdrop_loot` → `data get block 0 -60 0 Items` | `Dropped N items` + a lista NBT dos itens (validar IDs). Tabela inexistente = vazia (0 itens), então rodar 10x e falhar se sempre der 0 |
| Loot de mob (tabela JSON) | `summon minecraft:zombie 0 -59 0 {NoAI:1b}` → `loot spawn 0 -59 0 kill @e[type=minecraft:zombie,limit=1,sort=nearest]` | Só testa a tabela JSON. **O loot de armas do pack é via `EntityEvents.death` com jogador** [V `loot_armas.js`], então use `/apoctest kill ...` (FakePlayer) |
| KubeJS | `kubejs reload server_scripts` e depois ler `logs/kubejs/server.log` | Linha `Loaded N/N ... with 0 errors` [V] |
| KubeJS (binário) | `kubejs errors server` | `No errors or warnings found!` [V código] |
| KubeJS dump | `kubejs export` | Grava `local/kubejs/export/` (registries/*.json, errors.log, warnings.log, mods.json, index.json) [V código `DataExport`] |
| Registry | `kubejs dump_registry minecraft:worldgen/structure` | Lista longa via RCON (vários pacotes). Prefira `kubejs export` |
| Tags | `kubejs list_tag minecraft:item forge:ingots/steel` | [V comando existe] |
| Stages | `kubejs stages list <jogador>` | Precisa de jogador |
| Autoteste do pack | `apoctest receitas`, `apoctest kill <tipo> - 200`, `apoctest tier`, `ammomatrix_teste receitas` | Linhas `[TESTE] ...` no log [V scripts] |
| TPS (Forge) | `forge tps` | `Overall: Mean tick time: X ms. Mean TPS: Y` [NV formato exato] |
| TPS (spark) | `spark tps` | `TPS from last 5s, 10s, 1m, 5m, 15m:` + `Tick durations (min/med/95%ile/max ms)` [V comando] |
| Memória | `spark healthreport --memory` (aliases `health`, `ht` na 1.10.x) | Heap e non-heap em texto [V código de 2023] |
| Ticks lentos | `spark tickmonitor --threshold-tick 100` | Loga ticks > 100 ms [V doc] |
| Profiler sem upload | `spark profiler start --thread *` … `spark profiler stop --save-to-file` | Arquivo `.sparkprofile` salvo localmente (pasta de config do spark, caminho exato [NV]). **Sem `--save-to-file` ele faz upload para spark.lucko.me**, o que não queremos |
| In Control | `incontrol debug` (liga o log de decisões de spawn), `incontrol reload` | Subcomandos [V branch 1.20 atual; NV na 9.7.0]. `incontrol list`/`showmobs` respondem só a jogador |
| Lost Cities | `lostcities locate|stats|map|debug` | **Todos exigem jogador** (`getPlayerOrException`) [V código 1.20] |
| Pregen | ver §7 | — |

**Limitação estrutural [V lógica do vanilla]:** sem jogador conectado **não há spawn natural**, porque o spawn exige jogador a menos de 128 blocos. A horda do The Hordes também não acontece (`pauseEventServer = true` em `config/hordes-common.toml` [V]). Para testar as regras do In Control (só zumbis) e a horda é preciso um **jogador real**: cliente HeadlessMC conectado (§3.4) ou o dono. Um `summon` de esqueleto não prova a regra de spawn natural. Se o In Control também bloqueia `summon` depende do evento usado [NV].

---

## 3. HeadlessMC (cliente sem janela)

### 3.1 Projeto [V]
- Repositório **headlesshq/headlessmc** (o antigo 3arthqu4ke/headlessmc redireciona), licença MIT, 439 estrelas, push em 24/12/2026.
- **Estável: 2.10.0 (13/07/2026)**: `headlessmc-launcher-2.10.0.jar` (Java ≥ 8), `headlessmc-launcher-windows-x64.exe` (GraalVM, sem Java), `headlessmc-lwjgl-2.10.0.jar`.
- **3.0.0-RC9 (16/11/2026)**, release candidate: o jar exige **Java 25** (a máquina só tem 21; o `.exe` nativo dispensa Java). Traz `launch --packwiz <pack> client|server`, `--dry-run` e `--offline`.
- Suporta Forge, NeoForge e Fabric. O modo headless `-lwjgl` reescreve a LWJGL para não renderizar nada (stubs).
- **Contas:** "Offline accounts can only be used to run the game headlessly in CI/CD". O autor diz (issue #208) que **com conta offline o LWJGL patchado é forçado**, exceto com `hmc.xvfb.check=true` rodando sob Xvfb.

### 3.2 Limitações relevantes para o pack [V issues]
- **Embeddium não roda com o LWJGL patchado** (issue #208, "Failed to create fence object" no 1.20.1). O autor considera impraticável e recomenda Xvfb. **Xvfb não existe no Windows**: só no WSL2, que está instalado aqui.
- Consequência: no Windows, em headless, é preciso **tirar** Embeddium, Oculus, Iris/Oculus Flywheel compat, Sodium Options API, Dynamic Lights (sodium_dynamic_lights) e provavelmente ImmediatelyFast. O Flywheel do Create com GL stub é [NV].
- O que dá para testar assim: carregamento de todos os mods no lado cliente (mixins de cliente, KubeJS `client_scripts`, `startup_scripts` no cliente), parse de resource packs, modelos e texturas (avisos de `Missing textures`/`FileNotFoundException models/`), entrar num mundo singleplayer e sair. **Não testa render real, shaders, Oculus, overlays nem desempenho de FPS.**
- **hmc-specifics** (os comandos `gui`, `click`, `msg`, `/`, `quit` pelo terminal) **não tem build para 1.20.1–1.20.4** (tabela da doc [V]). Então não há "dirigir o cliente por comando" no 1.20.1.
- Render real sem atrapalhar o dono: WSL2 + Xvfb + Mesa (llvmpipe, GL 4.5 em software) + `--offline` + `-Dhmc.xvfb.check=true` [NV: lento e não testado]. Com janela real no Windows, ela apareceria no desktop do dono, o que não é aceitável enquanto ele joga.

### 3.3 mc-runtime-test [V]
- **headlesshq/mc-runtime-test** (GitHub Action, MIT, 5.1.0 de 13/12/2026) e **headlesshq/mc-runtime-test-mod** (MIT). A release `1.20.1-latest` tem **`mc-runtime-test-1.20.1-forge-latest.jar`**. A tabela diz que Forge 1.20.1–1.20.6 é suportado.
- O mod entra num mundo singleplayer, espera os chunks carregarem, sai e **sinaliza sucesso ou falha pelo código de saída**. Propriedades [V código]: `-DMcRuntimeGameTest=false` (só carga de mundo), `-DMcRuntimeGameTestCloseAnyScreen=true` (fecha telas como FTB Quests e Patchouli), `-DMcRuntimeGameTestFastWorld=true` e `-DMcRuntimeGameCloseCreateWorldScreen=true`.
- A Action é para Linux/GitHub. Localmente dá para reproduzir os passos dela: `headlessmc.jar version install forge 1.20.1` → copiar o jar do mod para `run/mods` → `options.txt` com `onboardAccessibility:false` e `pauseOnLostFocus:false` → `launch -lwjgl --offline forge 1.20.1` [sintaxe da Action 5.x; com o 2.10 a forma é `launch forge:1.20.1 -lwjgl` + offline, flag exata NV].
- Fixar o Forge 47.4.32: o HMC instala o Forge "latest" de 1.20.1 se não for especificado (sintaxe para build exato [NV]). Alternativa segura: `java -jar forge-1.20.1-47.4.32-installer.jar --installClient <mcdir>` (precisa de `launcher_profiles.json` vazio no diretório) e depois `launch forge-1.20.1-47.4.32` pelo id da versão.
- Isolamento: usar `hmc.mcdir`/`hmc.gamedir` apontando para `test/client/` (nunca para a instância do CurseForge) e `hmc.java.versions=C:/Program Files/Java/jdk-21/bin/java` (caminho exato do JDK [NV]).

### 3.4 Uso interessante: jogador real para testes de servidor [NV]
O 1.20.1 aceita os argumentos de Quick Play (`--quickPlayMultiplayer 127.0.0.1:<porta>`; o Quick Play entrou na 1.20). Então dá para subir um **cliente headless com o pack inteiro** (menos os mods de render), conectado ao servidor de teste (`online-mode=false`). Isso dá ao servidor um jogador real com handshake Forge completo: spawn natural (In Control), horda do The Hordes, `lostcities stats`, stages do KubeJS. Ele é comandado por RCON com `execute as <nick> ...`, `tp`, `time set` e `kill`, e encerrado com `kick` + kill do processo. É o substituto realista do mineflayer.

### 3.5 Regra do dono
Antes de qualquer cliente: checar processos (`Get-CimInstance Win32_Process` com `javaw.exe` cujo CommandLine contém `Apocalypse Survival`, ou `curseforge_aberto()` do `debug_instancia.py`). Se o dono está jogando, **pular** os testes de cliente. O cliente headless não usa a instância dele, mas consome CPU e RAM e a regra é clara.

---

## 4. Bots (mineflayer, Baritone)

- **mineflayer** (PrismarineJS, MIT, push em 12/2026) e **mineflayer-pathfinder** (MIT, 11/2026) estão vivos, mas são clientes vanilla [V].
- **minecraft-protocol-forge** [V]: o npm está em **1.0.0 (2022)**, com suporte só a `FML|HS` (1.12). O `forgeHandshake3.js` (FML3, usado pelo 1.20.1) existe **só no git** (release 1.2.0 de 03/2026, não publicada no npm). Licença do pacote: BSD-3-Clause no npm, sem licença no repositório. **Issue aberta #42: "does not connect to the server with the installed mod on the TACZ weapon"** (servidor 1.20.1 + TaCZ, `NumberFormatException` no handshake). É exatamente o caso deste pack.
- Mesmo passando o handshake, o mineflayer usa o minecraft-data vanilla: blocos e entidades modded (Doomsday Decoration, TFMG, Lost Souls etc.) vêm com IDs de registry fora da paleta vanilla, e o pathfinder e o parse de chunks ficam inconsistentes. **Veredito: não viável. Não gastar tempo.**
- "Bypass" de verificação do cliente no servidor Forge: não achei mod confiável para 1.20.1. E um cliente vanilla receberia blocos e entidades que não conhece de qualquer forma. **Não viável.**
- **Baritone** (cabaletta, LGPL-3.0): v1.10.8 (09/2026) tem `baritone-standalone-forge-1.10.8.jar` [V; que essa linha 1.10.x é a de 1.20.1 é NV]. É mod de **cliente**: só serviria junto com o cliente headless da §3.4, para andar até coordenadas (`#goto`). Mas sem hmc-specifics no 1.20.1 não há como mandar comandos de chat ao cliente. Teleporte via RCON resolve 100% do que precisamos. **Não recomendado.**

---

## 5. MCPs de Minecraft para agentes

| Projeto | Licença / atividade | Como fala com o jogo | Forge 1.20.1 modded? | Ferramentas |
|---|---|---|---|---|
| yuniko-software/minecraft-mcp-server (npm `minecraft-mcp-server` 1.2.0) | Apache-2.0, 857 estrelas, push 04/2026 | mineflayer | **Não**: README diz "Currently supports Minecraft version 1.21.11", vanilla/LAN | mover, construir, minerar, chat |
| FundamentalLabs/minecraft-mcp, Kevin-Liu-01, CaYatur, SomExE… | MIT | mineflayer | **Não** (mesmo motivo) | bot |
| **MinecraftCodeFoundary/Minecraft-MCP-Server** (`minecraft-rcon-mcp`) | MIT, 12 estrelas, 4 commits, 02/2026; **não está no PyPI** apesar do README | RCON (`aio_mc_rcon`) + leitura de log | **Sim** (RCON é vanilla) | `run_command`, `run_command_with_log`, `read_server_log`, `check_plugin_status` |
| SkyToti/minecraft-rcon-mcp | MIT, 0 estrelas, 11/2026 | RCON com allowlist, tickets e confirmação humana | Sim | `run_command`, `confirm_command`… (foco em segurança) |
| Faneraiy14, Arkteus, scotteratigan, deemkeen (`*-rcon-mcp`) | MIT/—, 0 estrelas | RCON | Sim | Básicas |
| **langyo/minecraft-mod-mcp** (npm `minecraft-mod-mcp` 0.4.40, 04/12/2026) | MIT OR Apache-2.0, 45 estrelas, ativo | **Mod no cliente** (HTTP em 127.0.0.1:9876) + ponte stdio npx | **Sim**: release com `minecraft-mcp-1.20.1-forge-v0.4.40.jar` [V] | `screenshot`, `get_screen_buttons`, `click`, `type_text`, `execute_command`, `get_player_info`, `launch_minecraft`, `launch_server`, `serve`, `create_offline_account`… |
| lolifamily/Minecraft-MCP | MIT, 15 estrelas | Mod in-process com `execute_code` (Java) | Só 1.18.2/1.20.6/26.x (sem 1.20.1) [V README] | `execute_code`, `run_command`, `take_screenshot` |
| InventivetalentDev/minecraft-mcp | MIT, 17 estrelas | Plugin Paper + mod Fabric 26.1.2 | **Não** | logs, reflection, screenshot |

**Recomendação**
1. **Não depender de MCP para o fluxo automático.** O driver Python (§8) é determinístico, roda pelo Bash do Claude Code e gera relatório e código de saída. Um MCP só ajuda em exploração interativa ("rode `locate` e me diga").
2. Se quiserem RCON interativo para o agente: o mais simples e confiável é um **MCP local de ~40 linhas no próprio repo** (SDK `mcp` do Python, FastMCP), reaproveitando o cliente RCON do driver, com as ferramentas `rcon(cmd)`, `log_desde(marca, filtro)` e `status()`. Isso evita depender de projeto de 4 commits. Plug:
   ```
   pip install "mcp[cli]"
   claude mcp add apoc-rcon -s local -e RCON_PORT=25575 -e RCON_PASSWORD=<senha> -e SERVER_DIR="C:/Users/Gabriel/Documents/modpacks/apocalypse-survival/test/server" -- python -I C:/…/scripts/mcp_rcon.py
   ```
   (sintaxe `claude mcp add [-s local|user|project] [-e K=V] <nome> -- <comando> <args>` conferida com `claude mcp add --help` [V]).
   Alternativa de terceiros (não testada): `pip install git+https://github.com/MinecraftCodeFoundary/Minecraft-MCP-Server` e depois `claude mcp add minecraft-rcon -e RCON_HOST=127.0.0.1 -e RCON_PORT=25575 -e RCON_PASSWORD=<senha> -e SERVER_DIR=<dir> -- minecraft-rcon-mcp`.
3. Para o **cliente** (GUI, HUD, overlays, texturas da "Opção A"): `langyo/minecraft-mod-mcp` tem build Forge 1.20.1 e dá screenshots ao agente. Mas exige um cliente com render real (janela ou WSL+Xvfb). Então **só quando o dono não estiver jogando** e numa instância de teste separada, nunca na do CurseForge. Plug: `claude mcp add -s user minecraft-mod-mcp -- npx -y minecraft-mod-mcp` [V doc AI-TOOLS.md]. O jar do mod vai só na instância de teste, **nunca no pack**. Compatibilidade com os 124 mods [NV].

---

## 6. Testes dentro do jogo

### 6.1 Forge GameTest: não recomendado
Código do Forge 1.20.1 [V, `ForgeGameTestHooks`]: `isGametestEnabled() = !FMLLoader.isProduction() && (IS_RUNNING_IN_IDE || isGametestServer() || Boolean.getBoolean("forge.enableGameTest"))`. **Em produção (servidor instalado pelo installer) o GameTest fica desligado** mesmo com `-Dforge.enableGameTest=true`. Seria preciso um mod próprio (ForgeGradle/MDK) com os 124 mods como dependências em userdev, ou um mixin hack como o que o mc-runtime-test usa. Custo de dias, para pouco ganho além do KubeJS.

### 6.2 Autoteste em KubeJS: recomendado
Já há precedentes [V]: `/apoctest ...` (fora do git) e `/ammomatrix_teste receitas` (no pack), e `loot_armas.js` tem `lootValida()` em `ServerEvents.loaded` (`console.error` para item inexistente). Proposta:
- Arquivo **só de teste** `test-kit/kubejs/server_scripts/zz_selftest.js`, copiado pelo `sync_server.py` e nunca em `pack/`.
- Roda em `ServerEvents.loaded` (o evento existe no 2001 [V]) e também por comando (`/apoc_selftest`), logando `SELFTEST OK <n>` ou `SELFTEST FAIL <tipo> <id>`.
- Esboço [NV, não executado; Rhino: usar `var` dentro de funções]:
```js
// SÓ NO SERVIDOR DE TESTE. Confere que o que o pack referencia existe depois do carregamento.
var $RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
var $Registries = Java.loadClass('net.minecraft.core.registries.Registries')
var $LootTable = Java.loadClass('net.minecraft.world.level.storage.loot.LootTable')
var ST = {
  itens: ['tacz:modern_kinetic_gun', 'kubejs:vacina_prototipo', 'tfmg:steel_ingot'],
  loot: ['radiotowers:chests/airdrop_loot'],
  receitas: [],                     // ids de receitas criadas pelos scripts (ex.: 'apocalypse:...')
  estruturas: ['radiotowers:radiotower', 'radiotowers:radiotower_2'],
  templates: ['apocalypse:laboratorio_zero'],
  mods: ['tacz', 'apotheosis', 'lostcities', 'incontrol', 'kubejs', 'spark', 'chunky']
}
function stRodar(server) {
  var f = [], n = 0
  ST.mods.forEach(function (m) { n++; if (!Platform.isLoaded(m)) f.push('mod ' + m) })
  ST.itens.forEach(function (id) { n++; if (Item.of(id).isEmpty()) f.push('item ' + id) })
  var loot = server.getLootData()
  ST.loot.forEach(function (id) { n++; if (loot.getLootTable(new $RL(id)).equals($LootTable.EMPTY)) f.push('loot ' + id) })
  var rm = server.getRecipeManager()
  ST.receitas.forEach(function (id) { n++; if (!rm.byKey(new $RL(id)).isPresent()) f.push('receita ' + id) })
  var reg = server.registryAccess().registryOrThrow($Registries.STRUCTURE)
  ST.estruturas.forEach(function (id) { n++; if (!reg.containsKey(new $RL(id))) f.push('estrutura ' + id) })
  ST.templates.forEach(function (id) { n++; if (!server.getStructureManager().get(new $RL(id)).isPresent()) f.push('template ' + id) })
  f.forEach(function (x) { console.error('SELFTEST FAIL ' + x) })
  console.info(f.length ? 'SELFTEST FAIL ' + f.length + '/' + n : 'SELFTEST OK ' + n)
  return f.length
}
ServerEvents.loaded(function (e) { stRodar(e.server) })
ServerEvents.commandRegistry(function (e) {
  e.register(e.commands.literal('apoc_selftest').requires(function (s) { return s.hasPermission(2) })
    .executes(function (c) { return stRodar(c.source.server) == 0 ? 1 : 0 }))
})
```
- As listas `ST.*` podem ser **geradas** por um script Python a partir do repo: IDs citados em `kubejs/server_scripts/*.js`, `kubejs/data/**` e quests FTB (`config/ftbquests/quests/**/*.snbt`, campos `item:`). Isso pega item renomeado ou removido por update de mod, que é o erro mais comum.
- Loot de armas e dificuldade: manter e versionar `/apoctest kill <tipo> - <n>`, que mata com FakePlayer e mede a taxa de drop, e `/apoctest tier`.

### 6.3 Comandos KubeJS 2001 úteis [V código `KubeJSCommands.java`, branch 2001]
`kubejs errors startup|server|client`, `kubejs reload config|startup_scripts|server_scripts|client_scripts|textures|lang`, `kubejs export [pack_zips|pack_folders]`, `kubejs list_tag <registry> [tag]`, `kubejs dump_registry <registry>`, `kubejs stages add|remove|clear|list <player>`, e (precisam de jogador) `kubejs hand|inventory|hotbar|output_recipes|input_recipes|check_recipe_conflicts`. `local/kubejs/dev.properties` do teste: ligar `logErroringRecipes`, `logInvalidRecipeHandlers`, `logSkippedRecipes`, `logSkippedTags` e `alwaysCaptureErrors` (o `debug_instancia.py` já faz isso na instância do dono).

---

## 7. Desempenho: spark, Chunky e memória

- **spark 1.10.53** (no pack, `side = both` [V]). Comandos da época [V código de 2023]: `spark tps` (alias `cpu`), `spark healthreport [--memory] [--network]` (aliases `health`, `ht`), `spark profiler start [--timeout s] [--thread *] [--only-ticks-over ms] [--interval ms] [--alloc]`, `spark profiler stop [--comment] [--save-to-file]`, `spark tickmonitor`, `spark gc` e `spark heapdump`. Sem `--save-to-file` o profiler **faz upload** para spark.lucko.me; usar sempre `--save-to-file`. O `.sparkprofile` é protobuf e um agente não lê; fica guardado para o humano. Para o agente, as métricas em texto bastam: TPS 5s/1m, MSPT mediano/p95/máx, heap.
- **Chunky 1.3.146** (no pack [V]). Sequência: `chunky world minecraft:overworld` → `chunky center 0 0` → `chunky radius 500` (raio 500 blocos = quadrado de 1000 × 1000 ≈ 3.900 chunks) → `chunky start` (se houver tarefa antiga, `chunky confirm` ou `chunky cancel`). Mensagens no log [V `lang/en.json` do master; NV para a 1.3.146]: `Task running for %s. Processed: %s chunks (%s%%), ETA: %s, Rate: %s cps, ...` e no fim `Task finished for %s. Processed: %s chunks (%s%%), Total time: H:M:S`. O driver espera `Task finished`, registra o tempo total e o cps médio, e durante a geração amostra `spark tps` a cada 30 s. `Can't keep up` durante o pregen é esperado; contar à parte.
- Depois do pregen: contar no log os erros de worldgen (`Detected setBlock in a far chunk`, exceções em `Worker-Main-*`), rodar `locate structure` das estruturas do pack e `spark healthreport --memory`.
- Memória: `spark healthreport --memory` antes e depois do boot, do pregen e do `/apoctest`. Opcionalmente, adicionar ao `user_jvm_args.txt` do teste `-Xlog:gc*:file=logs/gc.log:time,uptime` para ter pausas de GC e heap pós-GC. O processo (RSS) se mede com `Get-Process java`. Referência anterior [V `RELATORIO-26.12.0.0.md`, 70 mods]: TPS 20, tick mediano 0,2 ms, heap 1,3 GB/6 GB ocioso, boot 40,9 s.
- Para comparar entre versões: guardar `test/reports/<versão>-<data>.json` com boot_s, pregen_s, cps, mspt_med/p95, heap_mb e contagem de erros por categoria. O relatório mostra a diferença contra o último.

---

## 8. Fluxo recomendado para os próximos workers

Pré-condições: Python 3.13, Java 21 (`java -version` = 21.0.8 [V]), Forge 47.4.32 já instalado em `test/server` do checkout principal. Se o worker estiver numa worktree, usar `SRV="C:/Users/Gabriel/Documents/modpacks/apocalypse-survival/test/server"` e `CACHE=".../tools/jarcache"`, ou montar um servidor próprio `test/server-<nome>` para não colidir.

**Etapa 1. Jars e dependências**
```
python -I scripts/fetch.py pack tools/jarcache
python -I scripts/deps.py tools/jarcache | grep MISSING      # nada = ok
```
**Etapa 2. Sincronizar o servidor** (com a melhoria de limpar `kubejs/*` e `config` antes e copiar `test-kit/` depois)
```
python -I scripts/sync_server.py pack tools/jarcache test/server
```
**Etapa 3. Boot com timeout e parse** (driver novo, esboço abaixo)
```
python -I scripts/teste_servidor.py --srv test/server --timeout-boot 300 --mundo-novo --seed 12345 --relatorio test/reports/ultimo.md
```
**Etapa 4. Bateria RCON** (dentro do driver; lista em `test-kit/bateria.txt`, uma linha por comando, com regex de sucesso opcional após `=>`)
```
apoc_selftest                                   => SELFTEST OK
kubejs errors server                            => No errors or warnings found
forceload add -64 -64 63 63                     => Marked
locate structure radiotowers:radiotower         => The nearest
place structure radiotowers:radiotower 2000 80 2000 => Generated
place template apocalypse:laboratorio_zero 3000 60 3000 => Placed
setblock 0 -60 0 minecraft:chest
loot insert 0 -60 0 loot radiotowers:chests/airdrop_loot => Dropped [1-9]
data get block 0 -60 0 Items                    => Items
apoctest receitas
apoctest kill minecraft:zombie - 200
ammomatrix_teste receitas
spark tps
spark healthreport --memory
@chunky 500                                     # macro do driver: world/center/radius/start + espera "Task finished"
spark tps
```
**Etapa 5. Relatório.** `stop` via RCON, espera o processo terminar (timeout 120 s, depois kill), relê `latest.log` e `logs/kubejs/*.log` desde o início, classifica com `CONHECIDOS` + regex da §1.3 e grava Markdown + JSON. Código de saída 0 se não houver FALHA.

**Etapa 6 (opcional; só se o dono não estiver jogando). Cliente headless.**
HeadlessMC 2.10.0 jar + Forge 47.4.32 num `test/client` isolado, com os mods do pack menos os de render que dependem do Embeddium, mais `mc-runtime-test-1.20.1-forge-latest.jar`. Rodar com `-DMcRuntimeGameTest=false -DMcRuntimeGameTestCloseAnyScreen=true` e julgar pelo código de saída e pelo `latest.log` do cliente (mesmo parser + padrões de cliente do `debug_instancia.py`). Variante da §3.4 (`--quickPlayMultiplayer`) para ter um jogador no servidor e testar spawns e hordas. Render real só via WSL2 + Xvfb (experimental).

### Esboço do driver `scripts/teste_servidor.py` [NV: não executado]
```python
"""Sobe o servidor de teste, espera o boot, roda a bateria por RCON, para e gera relatório. Só stdlib."""
import argparse, os, re, secrets, socket, struct, subprocess, sys, time
from pathlib import Path

FATAL = re.compile(r"---- Minecraft Crash Report ----|Exception in server tick loop|Failed to start the minecraft server|"
                   r"Mod loading has failed|Missing or unsupported mandatory dependencies|Failed to load datapacks")
DONE = re.compile(r"Done \((\d+[.,]\d+)s\)! For help")
ERRO = re.compile(r"/(ERROR|FATAL)\]|Mixin apply.*failed|InvalidInjectionException|Can't keep up!")
KJS = re.compile(r"Loaded (\d+)/(\d+) KubeJS (server|startup) scripts .* with (\d+) errors and (\d+) warnings")

class Rcon:
    def __init__(s, port, pw, host="127.0.0.1"):
        s.k = socket.create_connection((host, port), timeout=600); s.i = 0
        s._tx(3, pw)
        if s._rx()[0] == -1: raise RuntimeError("RCON: senha recusada")
    def _tx(s, t, body):
        s.i += 1; d = struct.pack("<ii", s.i, t) + body.encode() + b"\0\0"
        s.k.sendall(struct.pack("<i", len(d)) + d); return s.i
    def _n(s, n):
        b = b""
        while len(b) < n:
            c = s.k.recv(n - len(b))
            if not c: raise ConnectionError("RCON fechou")
            b += c
        return b
    def _rx(s):
        d = s._n(struct.unpack("<i", s._n(4))[0]); rid, _ = struct.unpack("<ii", d[:8])
        return rid, d[8:-2].decode("utf-8", "replace")
    def cmd(s, c):
        a = s._tx(2, c); fim = s._tx(0, "")          # sentinela: o servidor responde "Unknown request 0"
        out = []
        while True:
            rid, txt = s._rx()
            if rid == fim: return "".join(out)
            if rid == a: out.append(txt)

def porta_livre():
    with socket.socket() as k: k.bind(("127.0.0.1", 0)); return k.getsockname()[1]

def props(srv, **kv):
    p = srv / "server.properties"; linhas = p.read_text(encoding="utf-8").splitlines()
    ks = {k.replace("_", "-"): str(v) for k, v in kv.items()}
    out = [f"{l.split('=',1)[0]}={ks.pop(l.split('=',1)[0])}" if l.split("=",1)[0] in ks else l for l in linhas]
    p.write_text("\n".join(out + [f"{k}={v}" for k, v in ks.items()]) + "\n", encoding="utf-8")

def esperar(log, rx, timeout, proc, ini=0):
    t0 = time.time()
    while time.time() - t0 < timeout:
        if proc.poll() is not None: return None, "processo terminou"
        txt = log.read_text(encoding="utf-8", errors="replace")[ini:] if log.exists() else ""
        if (m := FATAL.search(txt)): return None, m.group(0)
        if (m := rx.search(txt)): return m, None
        time.sleep(2)
    return None, f"timeout {timeout}s"

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--srv", required=True); ap.add_argument("--timeout-boot", type=int, default=300)
    ap.add_argument("--bateria", default="test-kit/bateria.txt"); ap.add_argument("--seed", default="12345")
    ap.add_argument("--mundo-novo", action="store_true"); ap.add_argument("--relatorio", default="relatorio-teste.md")
    a = ap.parse_args(); srv = Path(a.srv).resolve(); senha = secrets.token_hex(8); prc = porta_livre()
    props(srv, server_ip="127.0.0.1", server_port=porta_livre(), enable_rcon="true", rcon_port=prc, rcon_password=senha,
          level_seed=a.seed, level_name="world_ci" if a.mundo_novo else "world", broadcast_rcon_to_ops="false")
    if a.mundo_novo: subprocess.run(["cmd", "/c", "rmdir", "/s", "/q", str(srv / "world_ci")], capture_output=True)
    args = ["java", "@user_jvm_args.txt", "@libraries/net/minecraftforge/forge/1.20.1-47.4.32/win_args.txt", "nogui"]
    con = open(srv / "console.log", "w", encoding="utf-8")
    t0 = time.time()
    proc = subprocess.Popen(args, cwd=srv, stdin=subprocess.PIPE, stdout=con, stderr=subprocess.STDOUT,
                            creationflags=getattr(subprocess, "BELOW_NORMAL_PRIORITY_CLASS", 0))
    res = {"boot": None, "falhas": [], "cmds": []}
    m, err = esperar(srv / "console.log", DONE, a.timeout_boot, proc)
    if not m:
        res["falhas"].append(f"boot: {err}")
    else:
        res["boot"] = round(time.time() - t0, 1)
        r = Rcon(prc, senha)
        for linha in Path(a.bateria).read_text(encoding="utf-8").splitlines():
            linha = linha.split("#")[0].strip()
            if not linha: continue
            c, _, esp = (x.strip() for x in linha.partition("=>"))
            if c.startswith("@chunky"):
                ini = len((srv / "logs/latest.log").read_text(encoding="utf-8", errors="replace"))
                for x in ("chunky world minecraft:overworld", "chunky center 0 0", f"chunky radius {c.split()[1]}", "chunky start"):
                    r.cmd(x)
                m2, e2 = esperar(srv / "logs/latest.log", re.compile(r"Task finished for .*Total time: [\d:]+"), 3600, proc, ini)
                res["cmds"].append((c, m2.group(0) if m2 else e2, bool(m2)));  continue
            out = r.cmd(c); ok = (re.search(esp, out) is not None) if esp else True
            res["cmds"].append((c, out[:500], ok))
            if not ok: res["falhas"].append(f"cmd: {c} -> {out[:200]}")
        r.cmd("stop")
    try: proc.wait(180)
    except subprocess.TimeoutExpired: proc.kill(); res["falhas"].append("stop: kill forçado")
    log = (srv / "logs/latest.log").read_text(encoding="utf-8", errors="replace")
    for k in ("server", "startup"):
        kl = srv / f"logs/kubejs/{k}.log"
        for mm in KJS.finditer(kl.read_text(encoding="utf-8", errors="replace") if kl.exists() else ""):
            if int(mm.group(4)): res["falhas"].append(f"kubejs {k}: {mm.group(4)} erros")
    erros = [l for l in log.splitlines() if ERRO.search(l)]   # TODO: classificar com CONHECIDOS do debug_instancia.py
    rel = [f"# Teste de servidor ({time.strftime('%Y-%m-%d %H:%M')})", f"- Boot: {res['boot']} s",
           f"- FALHAS: {len(res['falhas'])}", *[f"  - {f}" for f in res["falhas"]], "", "## Comandos",
           *[f"- {'OK' if ok else 'FALHA'} `{c}`: {o[:200]!r}" for c, o, ok in res["cmds"]], "",
           f"## Linhas ERROR/WARN relevantes ({len(erros)})", *[f"    {l[:300]}" for l in erros[:200]]]
    Path(a.relatorio).write_text("\n".join(rel) + "\n", encoding="utf-8")
    sys.exit(1 if res["falhas"] else 0)

if __name__ == "__main__":
    main()
```
Pontos que o worker precisa completar ou validar:
- Importar `CONHECIDOS` do `debug_instancia.py` (trazer o arquivo do branch `hotfix/26.12.5.1` ou extrair as regras para um módulo comum) para separar NOVO de ruído.
- Ler o `latest.log` por offset em vez de reler tudo (fica grande no pregen).
- Restaurar o `server.properties` no fim (ou gerar um próprio por execução).
- Lockfile por diretório de servidor.
- O caminho do `win_args.txt` está certo [V: existe em `test/server/libraries/net/minecraftforge/forge/1.20.1-47.4.32/`].
- Testar o truque da sentinela RCON no Forge 1.20.1 [NV].

---

## 9. O que não foi verificado (resumo)
- Nenhum comando de jogo foi executado neste pack. As sintaxes vêm do código-fonte (KubeJS 2001, spark de 2023, Lost Cities e In Control nos branches 1.20 atuais, Forge 1.20.1) ou de conhecimento do vanilla.
- Formato exato de `forge tps`, os padrões de mixin e dependência faltando no 1.20.1, o bind do RCON no `server-ip` e a sentinela "Unknown request".
- Strings do Chunky 1.3.146 (conferidas no master) e o caminho do `.sparkprofile` salvo.
- HeadlessMC com este pack: sintaxe para fixar o Forge 47.4.32, flag offline do 2.10, comportamento do Flywheel e do resto dos mods com GL stub, Quick Play no 1.20.1 e a rota WSL2 + Xvfb + llvmpipe.
- Se o In Control bloqueia `summon`. Se `place structure` ignora o bioma.
- `langyo/minecraft-mod-mcp` e `MinecraftCodeFoundary/Minecraft-MCP-Server` não foram instalados nem testados.
- Baritone 1.10.8 = linha 1.20.1 (provável, não conferido).
- O esboço do `zz_selftest.js` e o do driver Python não foram executados.

## 10. Fontes principais
- https://github.com/headlesshq/headlessmc (docs: launch.md, configuration.md, specifics.md, servers.md; issues #208 e #367)
- https://github.com/headlesshq/mc-runtime-test e https://github.com/headlesshq/mc-runtime-test-mod (`McRuntimeTest.java`, release `1.20.1-latest`)
- https://github.com/PrismarineJS/node-minecraft-protocol-forge (issue #42) e https://www.npmjs.com/package/minecraft-protocol-forge
- https://github.com/KubeJS-Mods/KubeJS/tree/2001 (`KubeJSCommands.java`, `DataExport.java`, `ServerEvents.java`)
- https://github.com/lucko/spark (`HealthModule.java`/`SamplerModule.java` em 2023) e https://spark.lucko.me/docs/Command-Usage
- https://github.com/MinecraftForge/MinecraftForge/blob/1.20.1/src/main/java/net/minecraftforge/gametest/ForgeGameTestHooks.java
- https://github.com/McJtyMods/LostCities (1.20, `commands/`) e https://github.com/McJtyMods/InControl (1.20, `commands/`)
- https://github.com/pop4959/Chunky (`lang/en.json`)
- https://github.com/langyo/minecraft-mod-mcp (+ `docs/guides/en/AI-TOOLS.md`), https://github.com/yuniko-software/minecraft-mcp-server, https://github.com/MinecraftCodeFoundary/Minecraft-MCP-Server, https://github.com/SkyToti/minecraft-rcon-mcp, https://github.com/lolifamily/Minecraft-MCP, https://github.com/InventivetalentDev/minecraft-mcp
- https://github.com/Tiiffi/mcrcon, https://pypi.org/project/mcrcon/, https://pypi.org/project/rcon/, https://github.com/cabaletta/baritone
