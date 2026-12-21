# Apocalypse Survival

Modpack Minecraft 1.20.1 + Forge 47.4.32. Release 26.12.1.0 (histórico em `docs/CHANGELOG.md`).

Sobrevivência pós-apocalíptica: cidades em ruínas (The Lost Cities, perfil `wasteland`), hordas a cada 7 dias
(The Hordes), mobs que escalam com o tempo (Improved Mobs, Born in Chaos, Rotten Creatures, Mutant Monsters,
Champions), armas TaCZ dependentes da indústria (Create → TFMG → Immersive Engineering → Mekanism/AE2) e veículos
(Immersive Vehicles, Immersive Aircraft).

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `pack/` | Projeto [packwiz](https://packwiz.infra.link/): `pack.toml`, `index.toml`, `mods/*.pw.toml` (projectID/fileID do CurseForge) |
| `pack/config`, `pack/defaultconfigs`, `pack/kubejs` | Overrides do pack (vão para `overrides/` no zip) |
| `scripts/` | Utilitários usados na montagem e no teste (Python) |
| `docs/CHANGELOG.md`, `docs/RELATORIO-26.12.0.0.md` | Changelog e relatório da primeira release (mods, desvios, teste de servidor, licenças) |
| `tools/`, `test/`, `dist/` | Ignorados no git: binário do packwiz, cache de jars, servidor de teste, zip exportado |

## Como gerar o zip do CurseForge

```sh
# packwiz.exe em tools/ (https://nightly.link/packwiz/packwiz/workflows/go/main/Windows%2064-bit.zip)
cd pack
../tools/packwiz.exe refresh
../tools/packwiz.exe curseforge export -o "../dist/Apocalypse Survival-26.12.1.0.zip"
```

O zip contém `manifest.json`, `modlist.html` e `overrides/` e pode ser importado no app CurseForge
("Create Custom Profile" → "Import").

## Como testar um servidor local

```sh
python -I scripts/fetch.py pack tools/jarcache          # baixa os jars do CDN do CurseForge e confere sha1
python -I scripts/deps.py tools/jarcache                # confere dependências obrigatórias (mods.toml + jar-in-jar)
python -I scripts/sync_server.py pack tools/jarcache test/server   # copia mods não-client-only + overrides
# instalar o Forge 1.20.1-47.4.32 em test/server (--installServer), aceitar a EULA,
# copiar scripts/start_test_server.sh para test/server e rodá-lo (comandos do console: anexar linhas em test/server/cmds.txt)
```

Mods marcados `side = "client"` (não vão para o servidor): Embeddium, Oculus, ImmediatelyFast, Entity Culling,
Day Count, Xaero's Minimap, Xaero's World Map, AmbientSounds, Controlling, Searchables.

## Progressão e regras principais

- Horda a cada 7 dias (dias 7, 14, 21…), começa à meia-noite, sem dormir durante a horda.
  - dias 7–14: zumbis vanilla + Rotten Creatures; 21+: Born in Chaos; 42+: alguns Mutant Monsters; 70+: todos.
- HUD: Day Count no canto superior esquerdo ("Dia: N") e sidebar com "Dia X" / "Próxima horda: dia Y".
- Gun Smith Table do TaCZ exige chapas de latão, engrenagens e mecanismo de precisão do Create.
- Munição .308, .338 e .50 BMG exige aço (unificado para o aço do TFMG pelo Almost Unified).
- Veículos rodam com gasolina, diesel e querosene do TFMG (sem lava).
- Corte de árvore (Tree Harvester): com machado, quebrar um tronco derruba a árvore, as folhas somem e a muda é replantada; agachado corta só um tronco.
- FTB Ultimine: até 64 blocos com custo de fome; troncos ficam fora do Ultimine (são do Tree Harvester).

## Versões

O pack usa o esquema `AA.MM.X.Y`:

- `AA.MM`: ano e mês da release (`26.12` = dezembro de 2026);
- `X`: release de conteúdo dentro do mês (mods, mecânicas, balanceamento), começando em 0;
- `Y`: correção sem conteúdo novo (configs, hashes, empacotamento), começando em 0.

Cada versão tem a tag `vAA.MM.X.Y` e uma Release no GitHub com o zip do CurseForge anexado.

## Licença

MIT (`LICENSE`) para os arquivos deste repositório: configs, scripts, KubeJS, quests, docs e arte. Os mods não
ficam no repositório; o pack só referencia os arquivos publicados no CurseForge, cada um com a própria licença.
