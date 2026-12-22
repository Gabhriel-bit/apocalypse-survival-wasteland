# Apocalypse Survival

Modpack Minecraft 1.20.1 + Forge 47.4.32 (no CurseForge: "Apocalypse Survival - Wasteland", Project ID 1893414). Release 26.12.3.0 (histórico em `docs/CHANGELOG.md`).

Sobrevivência pós-apocalíptica: cidades em ruínas (The Lost Cities, perfil `wasteland`), hordas a cada 7 dias
(The Hordes), só zumbis e mutantes (In Control bloqueia os outros hostis no Overworld; Rotten Creatures,
Mutants and Zombies, Mutant Monsters, Improved Mobs, Champions), armas TaCZ dependentes da indústria (Create → TFMG → Immersive Engineering → Mekanism/AE2) e veículos
(Immersive Vehicles, Immersive Aircraft).

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `pack/` | Projeto [packwiz](https://packwiz.infra.link/): `pack.toml`, `index.toml`, `mods/*.pw.toml` (projectID/fileID do CurseForge) |
| `pack/config`, `pack/defaultconfigs`, `pack/kubejs` | Overrides do pack (vão para `overrides/` no zip) |
| `scripts/` | Utilitários usados na montagem e no teste (Python); `gen_tiers.py` gera as receitas em tiers das armas e `gen_quests.py` as quests |
| `art/` | Capa do pack (1024×1024) e logo do CurseForge (`apocalypse-survival-logo-400.png`, 400×400) |
| `docs/curseforge/` | Kit de publicação no CurseForge: resumo, descrição, passo a passo e changelogs por versão |
| `docs/CHANGELOG.md`, `docs/TIERS.md`, `docs/RELATORIO-26.12.0.0.md` | Changelog e relatório da primeira release (mods, desvios, teste de servidor, licenças) |
| `tools/`, `test/`, `dist/` | Ignorados no git: binário do packwiz, cache de jars, servidor de teste, zip exportado |

## Como gerar o zip do CurseForge

```sh
# packwiz.exe em tools/ (https://nightly.link/packwiz/packwiz/workflows/go/main/Windows%2064-bit.zip)
cd pack
../tools/packwiz.exe refresh
../tools/packwiz.exe curseforge export -o "../dist/Apocalypse Survival-26.12.3.0.zip"
cd ..
# o packwiz sempre grava "projectID": 0; o CurseForge recusa se não for o ID do projeto
python -I scripts/cf_manifest.py --project-id 1893414 "dist/Apocalypse Survival-26.12.3.0.zip"
```

O zip contém `manifest.json`, `modlist.html` e `overrides/` e pode ser importado no app CurseForge
("Create Custom Profile" → "Import"). Para publicar no CurseForge, siga `docs/curseforge/passo-a-passo.md`;
`scripts/cf_manifest.py` ajusta `author`/`projectID` do manifest de zips já exportados.

## Como testar um servidor local

```sh
python -I scripts/fetch.py pack tools/jarcache          # baixa os jars do CDN do CurseForge e confere sha1
python -I scripts/deps.py tools/jarcache                # confere dependências obrigatórias (mods.toml + jar-in-jar)
python -I scripts/sync_server.py pack tools/jarcache test/server   # copia mods não-client-only + overrides
# instalar o Forge 1.20.1-47.4.32 em test/server (--installServer), aceitar a EULA,
# copiar scripts/start_test_server.sh para test/server e rodá-lo (comandos do console: anexar linhas em test/server/cmds.txt)
```

Mods marcados `side = "client"` (não vão para o servidor): Embeddium, Oculus, ImmediatelyFast, Entity Culling,
Day Count (overlay desligado), Xaero's Minimap, Xaero's World Map, AmbientSounds, Controlling, Searchables.

## Progressão e regras principais

- Horda a cada 7 dias (dias 7, 14, 21…), começa à meia-noite, sem dormir durante a horda. São 6 ondas de
  `20 + 8 × (dia ÷ 7)` zumbis (100 por onda no dia 70, teto 160 por onda), no máximo 250 vivos por jogador;
  em grupo cada onda encolhe 25% por jogador próximo.
- Dificuldade pelo dia do mundo (tabela completa em `docs/CHANGELOG.md`, 26.12.3.0): zumbis e mutantes nascem com
  +10% de vida, +5% de dano e +0,5 de armadura a cada 10 dias (teto no dia 150: +150% / +75% / +7,5),
  elites do Champions de 1% (T1) a 20% (T1–T5), e spawn noturno extra do In Control a partir dos dias 30 e 60.
  - dias 0+: zumbis vanilla + Rotten Creatures; 21+: zombie player e mutações leves (Mutants and Zombies);
    42+: rotten mutant e mutant zombie; 70+: mutant brute, immortal, dead beard.
- Só zumbis: o In Control nega qualquer outro hostil no Overworld (Nether e End vanilla); mutantes grandes só a partir do dia 21; sem phantoms nem patrulhas.
- HUD: minimapa do Xaero no canto superior direito, "Dia N" logo abaixo (KubeJS) e sidebar com "Dia X" / "Próxima horda: dia Y" / bônus atual dos zumbis.
- Teclas padrão sem conflitos via Default Options (`config/defaultoptions/keybindings.txt`); shaders do Oculus em F6/F7.
- Gun Smith Table do TaCZ exige chapas de latão, engrenagens e mecanismo de precisão do Create.
- Armas em 4 tiers (tabela em `docs/TIERS.md`): T1 ferro + latão, T2 aço do TFMG + mecanismos, T3 peças do Immersive Engineering, T4 Mekanism + Núcleo Mutante (drop de mutantes e de noites de horda). Miras fortes e supressores também.
- Munição .308, .338, .50 BMG e .500 exige aço (unificado para o aço do TFMG pelo Almost Unified).
- Apotheosis nas armas (Apotheosis Modern Ragnarok): afixos, sockets e gemas; Dano de projétil multiplica o tiro.
- Arma + poção na bancada = 12 tiros com o efeito da poção (cura instantânea fere zumbis).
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
