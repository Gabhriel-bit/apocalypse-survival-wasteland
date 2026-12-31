# Apocalypse Survival: Wasteland

> **Versão beta.** Todas as versões da série 26.12.* (26.12.0.0 em diante) são **beta**: o pack ainda está em
> desenvolvimento, e conteúdo, receitas e balanceamento podem mudar entre versões. Faça backup dos mundos antes de atualizar.
> As Releases do GitHub dessas versões ficam marcadas como pre-release.

CurseForge: <https://www.curseforge.com/projects/1893414> · Releases com o zip de cada versão: <https://github.com/Gabhriel-bit/apocalypse-survival-wasteland/releases>

Modpack Minecraft 1.20.1 + Forge 47.4.32 (no CurseForge: "Apocalypse Survival - Wasteland", Project ID 1893414). Release 26.12.8.0 (histórico em `docs/CHANGELOG.md`).

Sobrevivência pós-apocalíptica: cidades em ruínas (The Lost Cities, perfil `wasteland`), hordas a cada 7 dias
(The Hordes), só zumbis e mutantes (In Control bloqueia os outros hostis no Overworld; Rotten Creatures,
Mutants and Zombies, Mutant Monsters, Improved Mobs, Champions), armas TaCZ dependentes da indústria (Create → TFMG → Immersive Engineering → Mekanism/AE2) e aviões
(Immersive Aircraft).

## Estrutura

| Caminho | Conteúdo |
|---|---|
| `pack/` | Projeto [packwiz](https://packwiz.infra.link/): `pack.toml`, `index.toml`, `mods/*.pw.toml` (projectID/fileID do CurseForge) |
| `pack/config`, `pack/defaultconfigs`, `pack/kubejs`, `pack/ldlib` | Overrides do pack (`ldlib/` = projetos de máquina do Multiblocked2) (vão para `overrides/` no zip) |
| `scripts/` | Utilitários usados na montagem e no teste (Python); `gen_tiers.py` gera as receitas em tiers das armas, `gen_ammo_matrix.py` as do Round Assembler (com `gen_ammo_matrix_sm.py`, máquina do MBD2, e `gen_ammo_matrix_art.py`, texturas) e `gen_quests.py` as quests; `confere_ingles.py` acha português que sobrou no jogo; `gen_curseforge.py` atualiza a descrição e os projetos relacionados do CurseForge; `debug_instancia.py` liga o modo debug da instância local e analisa os logs depois de jogar (`docs/DEBUG.md`) |
| `art/` | Capa do pack (1024×1024) e logo do CurseForge (`apocalypse-survival-logo-400.png`, 400×400) |
| `docs/curseforge/` | Kit de publicação no CurseForge: resumo, descrição, passo a passo e changelogs por versão |
| `docs/CHANGELOG.md`, `docs/TIERS.md`, `docs/LOOT.md`, `docs/AMMO_MATRIX.md`, `docs/RELATORIO-26.12.0.0.md` | Changelog e relatório da primeira release (mods, desvios, teste de servidor, licenças) |
| `tools/`, `test/`, `dist/` | Ignorados no git: binário do packwiz, cache de jars, servidor de teste, zip exportado |

## Como gerar o zip do CurseForge

```sh
# packwiz.exe em tools/ (https://nightly.link/packwiz/packwiz/workflows/go/main/Windows%2064-bit.zip)
cd pack
../tools/packwiz.exe refresh
../tools/packwiz.exe curseforge export -o "../dist/Apocalypse Survival-26.12.8.0.zip"
cd ..
# o packwiz sempre grava "projectID": 0; o CurseForge recusa se não for o ID do projeto
python -I scripts/cf_manifest.py --project-id 1893414 --recommended-ram 8192 "dist/Apocalypse Survival-26.12.8.0.zip"
```

O zip contém `manifest.json`, `modlist.html` e `overrides/` e pode ser importado no app CurseForge
("Create Custom Profile" → "Import"). Para publicar no CurseForge, siga `docs/curseforge/passo-a-passo.md`;
`scripts/cf_manifest.py` ajusta `author`/`projectID`/`recommendedRam` do manifest de zips já exportados.

## Como testar um servidor local

```sh
python -I scripts/fetch.py pack tools/jarcache          # baixa os jars do CDN do CurseForge e confere sha1
python -I scripts/deps.py tools/jarcache                # confere dependências obrigatórias (mods.toml + jar-in-jar)
python -I scripts/sync_server.py pack tools/jarcache test/server   # copia mods não-client-only + overrides
# instalar o Forge 1.20.1-47.4.32 em test/server (--installServer), aceitar a EULA,
# copiar scripts/start_test_server.sh para test/server e rodá-lo (comandos do console: anexar linhas em test/server/cmds.txt)
```

Mods marcados `side = "client"` (não vão para o servidor): (Sodium) Chloride, AmbientSounds 6, BadOptimizations,
Controlling, Dynamic FPS, Embeddium, Entity Culling Fabric/Forge, Fusion (Connected Textures), ImmediatelyFast, Iris &
Oculus Flywheel Compat, Not Enough Animations, Oculus, Presence Footsteps (Forge), Searchables, Sodium/Embeddium Dynamic Lights,
Sodium/Embeddium Options API, Sound Culling, Sound Physics Remastered, Xaero's Minimap, Xaero's World Map, [ETF]
Entity Texture Features - [Fabric & Forge].

## Progressão e regras principais

- Horda a cada 7 dias (dias 7, 14, 21…), começa à meia-noite, sem dormir durante a horda. São 6 ondas: 28
  zumbis por onda no dia 7, 100 no dia 70, 200 no dia 196 e 300 (teto) a partir do dia 371, no máximo 250 vivos por jogador;
  em grupo cada onda encolhe 25% por jogador próximo.
- Dificuldade pelo dia do mundo (tabela completa em `docs/PROGRESSAO.md`): zumbis e mutantes nascem com
  +10% de vida, +5% de dano e +0,5 de armadura a cada 10 dias até o dia 150, e mais devagar até o teto no dia 400 (+250% / +125% / +12),
  elites do Champions de 1% (T1) a 30% (T1–T5), e spawn noturno extra do In Control a partir dos dias 30, 60, 120 e 200.
  - dias 0+: zumbis vanilla + Rotten Creatures; 21+: zombie player e mutações leves (Mutants and Zombies);
    42+: rotten mutant e mutant zombie; 70+: mutant brute, immortal, dead beard.
- Só zumbis: o In Control nega qualquer outro hostil no Overworld (Nether e End vanilla); mutantes grandes só a partir do dia 21; sem phantoms nem patrulhas.
- HUD: minimapa do Xaero no canto superior direito, "Day N" logo abaixo (KubeJS) e um painel à direita (KubeJS Painter, escala 0,7) com "Day X" / "Next horde: day Y" / bônus atual dos zumbis / dificuldade do Improved Mobs / tier do mundo.
  O painel Caution / Noise / Light do Mob Senses (canto superior esquerdo, escala 0,6) só aparece com o
  **Caution Charm** (`kubejs:amuleto_alerta`) num slot Charm do Curios; o item aceita afixos e gemas do Apotheosis.
- Tier do mundo (Apotheosis): o maior entre o tier pelo dia (30, 90, 180, 300) e o tier pelo progresso no livro (capítulos 3, 5, 7 e 8): Haven, Frontier, Ascent, Summit, Pinnacle, e Abyss no NG+;
  cada tier dá +2 de sorte a todos os jogadores, e a sorte puxa a raridade de afixos, gemas e bosses do Apotheosis 7.x
  (`kubejs/server_scripts/tier_mundo.js`; o Apotheosis 7.4.8 não tem World Tiers nativos).
- Loot de armas: monstros mortos por jogador dropam materiais das receitas T1–T4; quanto mais forte o mob (mutante grande,
  elite do Champions, miniboss/boss do Apotheosis), mais avançado o loot (tabela em `docs/LOOT.md`).
- Teclas padrão sem conflitos via Default Options (`config/defaultoptions/keybindings.txt`); shaders do Oculus em F6/F7.
- Gun Smith Table do TaCZ exige chapas de latão, engrenagens e mecanismo de precisão do Create.
- Armas em 4 tiers (tabela em `docs/TIERS.md`): T1 ferro + latão, T2 aço do TFMG + mecanismos, T3 peças do Immersive Engineering, T4 Mekanism + Mutant Core (drop de mutantes e de noites de horda). Miras fortes e supressores também.
- Munição .308, .338, .50 BMG e .500 exige aço (unificado para o aço do TFMG pelo Almost Unified).
- Munição com energia: a máquina **Round Assembler** (Multiblocked2) fabrica munição com FE a partir de uma
  Round Assembler Recipe (uma por munição, consumida a cada lote) + materiais em qualquer ordem num grid 3x3; aceita Speed e
  Energy Upgrades do Mekanism e é automatizável por funis/pipes e pelo Pattern Provider do AE2. Receitas e conta de
  energia em `docs/AMMO_MATRIX.md` (geradas por `scripts/gen_ammo_matrix.py`). ExtendedAE e AE Infinity Booster (cartão de dimensão) no pack.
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

## Fluxo de release

Cada versão nova entra em `main` por pull request:

1. Criar a branch `release/<versão>` a partir de `main` (ex.: `release/26.12.4.0`).
2. Fazer as mudanças do pack, subir `version` em `pack/pack.toml`, rodar `packwiz refresh` e escrever
   `docs/CHANGELOG.md` e `docs/curseforge/changelogs/<versão>.md`.
3. Gerar o zip em `dist/` (seção "Como gerar o zip do CurseForge"); ele fica fora do git.
4. Abrir a PR para `main` com título `<versão>` e descrição do que foi feito (base: o changelog) e fazer o merge
   com merge commit.
5. Criar a tag `v<versão>` no merge e a Release do GitHub com título `<versão>`, o changelog da versão como texto
   e o zip anexado, marcada como pre-release (todas as versões 26.12.* são beta).
6. Enviar o mesmo zip ao CurseForge (`docs/curseforge/passo-a-passo.md`).

```sh
git switch -c release/26.12.8.0 origin/main
# ... mudanças, commits ...
git push -u origin release/26.12.8.0
gh pr create --base main --title "26.12.8.0" --body-file descricao-da-pr.md
gh pr merge --merge
gh release create v26.12.8.0 --target main --title "26.12.8.0" --prerelease \
  --notes-file docs/curseforge/changelogs/26.12.8.0.md "dist/Apocalypse Survival-26.12.8.0.zip"
```

## Licença

MIT (`LICENSE`) para os arquivos deste repositório: configs, scripts, KubeJS, quests, docs e arte. Os mods não
ficam no repositório; o pack só referencia os arquivos publicados no CurseForge, cada um com a própria licença.
