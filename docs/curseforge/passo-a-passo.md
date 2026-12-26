# Publicar o Apocalypse Survival - Wasteland no CurseForge: passo a passo

Tudo o que é para colar está em `docs/curseforge/`. Os zips estão em `dist/` e já foram verificados (veja "Verificação dos zips" no fim).
Regras conferidas em 21/12/2026 nas páginas de suporte do CurseForge:
- [Moderation Policies](https://support.curseforge.com/en/support/solutions/articles/9000197279), atualizada em 22/10/2026;
- [Exporting a Modpack for CurseForge Project Submission](https://support.curseforge.com/support/solutions/articles/9000197908);
- [Creating and Submitting a Project](https://support.curseforge.com/en/support/solutions/articles/9000197241-creating-and-submitting-a-project);
- [File & Project Types](https://support.curseforge.com/support/solutions/articles/9000197242);
- [System Rejection Messages](https://support.curseforge.com/en/support/solutions/articles/9000205250).

## Nome do projeto: Apocalypse Survival - Wasteland

O projeto foi criado como **Apocalypse Survival - Wasteland**, com **Project ID 1893414**.
- O nome "Apocalypse Survival" sozinho já é usado por outro projeto no CurseForge (`curseforge.com/minecraft/modpacks/apocalypse-survival`, de 2020, para 1.12.2), e nome repetido é recusado.
- O CurseForge não aceitou ":" no nome, por isso ficou o hífen.
- Slug provável: `apocalypse-survival-wasteland`.
- O `projectID` de todos os zips é `1893414` (veja "Verificação dos zips").
- Os zips continuam com `"name": "Apocalypse Survival"` no `manifest.json`, e isso está certo.
  - A documentação do CurseForge só confere o `projectID` do manifest contra o projeto ("Invalid manifest: References Project ID X, should be Y"). Nada exige que o `name` seja igual ao nome do projeto.
  - A política também não permite editar o manifest à toa ("Edits to the manifest that the CurseForge App generates for a modpack are not allowed"). Por isso o `name` não foi alterado.
  - Quem instala pelo app recebe o perfil com o nome do projeto.

## 1. Criar o projeto

1. Entre em <https://authors.curseforge.com> (se for a primeira vez, aceite os termos de autor).
2. **Create Project** → Game: **Minecraft** → Project Type / Class: **Modpacks**.
3. Preencha:

| Campo | O que colocar |
|---|---|
| Name | `Apocalypse Survival - Wasteland` |
| Summary | a linha **EN** de `docs/curseforge/resumo.txt` (200 caracteres; o CurseForge pede inglês primeiro e só uma frase) |
| Description | o conteúdo de `docs/curseforge/descricao.md`. Troque o editor para **Markdown** antes de colar. O inglês vem primeiro e o português depois, como a política exige. |
| Main category | **Hardcore** |
| Additional categories (até 4) | **Tech**, **Combat / PvP**, **Horror**, **Quests** |
| License | **MIT** (veja abaixo) |
| Logo | `art/apocalypse-survival-logo-400.png` |

**Categorias.** A lista real de categorias de modpack em 21/12/2026 é:
- Adventure and RPG, Combat / PvP, Expert, Exploration, Extra Large, FTB Official Pack, Hardcore, Horror;
- Magic, Map Based, Mini Game, Multiplayer, Quests, RLCraft, Sci-Fi, Skyblock, Small / Light, Tech, Vanilla+.

Por que as sugeridas:
- **Hardcore** como principal: dificuldade que sobe com o dia, hordas, sobrevivência com sede e temperatura.
- **Tech**: Create, TFMG, IE, Mekanism e AE2 são a progressão.
- **Combat / PvP**: armas TaCZ e Apotheosis.
- **Horror**: apocalipse zumbi.
- **Quests**: capítulos do FTB Quests.
- Se preferir trocar uma delas: **Exploration** (Lost Cities, aviões) ou **Multiplayer** (hordas escaladas por grupo).
- A página de suporte avisa que categorias sem relação com o pack podem fazer a moderação devolver o projeto.

**Licença.** A licença vale só para os arquivos próprios do pack: configs, scripts KubeJS e quests. Os mods continuam com as licenças dos autores e são baixados do CurseForge, não redistribuídos.
- **MIT** deixa qualquer um reaproveitar as configs e os scripts dando crédito. É a escolha mais comum para modpacks.
- Se não quiser permitir reuso, escolha **All Rights Reserved**.
- A política do CurseForge não exige uma licença específica para o projeto.

**Logo.** A política atual diz: "All avatars need to be 400x400 pixels" (outro artigo diz "equal dimensions, at least 400x400"). A logo também não pode ser cor sólida, NSFW ou imagem com copyright, e não pode ser webp (bug conhecido).
- `art/apocalypse-survival-cover.png` é 1024×1024 e 1,6 MB. É quadrada, mas não tem 400×400.
- Por isso foi gerada `art/apocalypse-survival-logo-400.png`: 400×400, PNG, 381 KB, mesma arte redimensionada. Use esta.
- A capa grande pode ir como imagem extra na aba de imagens do projeto (opcional).

4. Salve. O projeto só vai para a moderação junto com o primeiro arquivo enviado.

## 2. Enviar os 4 zips, em ordem

Em **Projects → (seu projeto) → Files → Upload file**. Envie **um por vez e nesta ordem**:

| # | Arquivo (`dist/`) | Display Name | Release Type | Changelog |
|---|---|---|---|---|
| 1 | `Apocalypse Survival-26.12.0.0.zip` | `Apocalypse Survival 26.12.0.0` | **Beta** | `docs/curseforge/changelogs/26.12.0.0.md` |
| 2 | `Apocalypse Survival-26.12.1.0.zip` | `Apocalypse Survival 26.12.1.0` | **Beta** | `docs/curseforge/changelogs/26.12.1.0.md` |
| 3 | `Apocalypse Survival-26.12.2.0.zip` | `Apocalypse Survival 26.12.2.0` | **Beta** | `docs/curseforge/changelogs/26.12.2.0.md` |
| 4 | `Apocalypse Survival-26.12.3.0.zip` | `Apocalypse Survival 26.12.3.0` | **Beta** | `docs/curseforge/changelogs/26.12.3.0.md` |

Para cada arquivo:
- **Game Version:** `1.20.1`.
- **Modloader:** se o formulário pedir, `Forge`.
- **Changelog:** escolha o formato **Markdown** e cole o `.md` correspondente.
- **Related Projects:** não mexa. O formulário mostra a lista copiada da versão anterior, mas o CurseForge refaz a lista
  pelo `manifest.json` quando aprova o arquivo (visto na 26.12.6.0: 137 de 137 certos). Depois da aprovação, confira:
  1. `python -I scripts/gen_curseforge.py` grava a lista certa em `docs/curseforge/projetos-relacionados.md`;
  2. abra o arquivo em `authors.curseforge.com/#/projects/1893414/files/<ID>`, rode no console
     `copy([...document.querySelectorAll('table tr')].map(r => [...r.querySelectorAll('a')].pop()?.href).filter(Boolean).join('\n'))`
     e salve o resultado num `.txt`;
  3. `python -I scripts/gen_curseforge.py --compara <arquivo.txt>` diz o que tirar e o que pôr.
- **Release Options:** publicar automaticamente depois da moderação.

**Por que nessa ordem.** O app e o site tratam como "latest" o arquivo mais recente. Enviando 26.12.0.0 → 26.12.3.0, a 26.12.3.0 fica por último e vira a versão instalada por padrão.
- Se um arquivo antigo for recusado e reenviado depois da 26.12.3.0, ele passa a ser o mais recente.
- Nesse caso, arquive esse arquivo depois de aprovado ou reenvie a 26.12.3.0 por último.
- Para evitar isso, você pode esperar a 26.12.0.0 ser aprovada (é ela que leva o projeto à moderação) antes de enviar as outras três.

**Por que Beta em todas.**
- Todas as versões da série 26.12.* são beta: o pack ainda está em desenvolvimento e pode mudar entre versões.
- No app, Release sincroniza para todos; Beta e Alpha só aparecem para quem ligou essas opções. Quem não ativou Beta
  pode não ver essas versões no "Change Version". É o custo de marcá-las corretamente como beta.
- A 26.12.3.0 continua sendo a recomendada entre as quatro, e a ordem de envio garante que ela fica como latest.
- Versões futuras da série 26.12.* também vão como **Beta**.

## 3. Depois de aprovado

- A moderação marca cada arquivo como "Under Review" e depois aprova, devolve ou recusa. A política não informa prazo.
- Para usar o **⋮ → Change Version** no app, o perfil precisa ser instalado a partir do projeto publicado (Browse Modpacks → seu pack → Install).
  - O perfil que você criou importando o zip não fica ligado ao projeto.
  - Para levar o mundo, copie a pasta `saves/<mundo>` do perfil antigo para o novo (botão ⋮ → Open Folder nos dois).
- Mudou mod, resource pack ou shader? Rode `python -I scripts/gen_curseforge.py` e cole a descrição nova na aba Description.
- Futuras versões: siga o README e envie o zip novo com o changelog da versão.
  - O README faz packwiz refresh, curseforge export e depois `scripts/cf_manifest.py --project-id 1893414`.
  - O `author` já sai preenchido do `pack.toml`. O packwiz sempre grava `"projectID": 0` e não tem opção para mudar isso, por isso o passo do script é obrigatório.

## 4. Se a moderação recusar

| Mensagem | O que fazer |
|---|---|
| `Invalid manifest: References Project ID X, should be 1893414` | O zip saiu sem o passo do script (o packwiz grava 0). Rode `python -I scripts/cf_manifest.py --project-id 1893414 "dist/Apocalypse Survival-26.12.X.0.zip"` e reenvie. O script só troca esse campo. |
| Pedido para exportar pelo app ("Modpacks must be created with the CurseForge App") | Os zips foram feitos com o packwiz e têm o mesmo formato do export do app (`manifest.json` + `overrides/`, sem pasta raiz), formato usado por vários packs publicados. Se mesmo assim pedirem: no app, Import do zip → ⋮ → Share Profile → .zip, marcando só `config`, `defaultconfigs` e `kubejs`. Não marque `options.txt`, `saves`, `logs`, `crash-reports` nem `mods`. |
| Descrição insuficiente ou categoria errada | Ajuste o texto ou as categorias e reenvie para revisão. |

## Verificação dos zips (feita em 21/12/2026)

| Zip | Mods | Overrides | SHA-256 |
|---|---|---|---|
| 26.12.0.0 | 78 | 37 arquivos | `eb45126185e9b700bab1ac34cc0fb95305ddcbd40263e75a12d920072a747112` |
| 26.12.1.0 | 83 | 41 arquivos | `612497dae48b438e4a66724b776adf72c0a2c81943f0bcb2ea59caa82c4fc838` |
| 26.12.2.0 | 88 | 51 arquivos | `bc1631637ca34ea5972d0d898870de40bada8ace1516b484787897d69344a6d5` |
| 26.12.3.0 | 88 | 56 arquivos | `82637668d1f901fe73d582cc055c66b636fb9ebc34fe07b3b9853dc810950f28` |

**O que foi conferido em cada zip:**
- `manifest.json` válido: `minecraftModpack` v1, Minecraft `1.20.1`, `forge-47.4.32` primário, `name`, `version` igual ao nome do arquivo e `overrides`.
- Todo item de `files` tem `projectID`/`fileID` inteiros e `required: true`, sem projeto repetido.
- Na raiz há só `manifest.json`, `modlist.html` e `overrides/`.
- Nenhum `.jar` em `overrides/`, nem logs, saves, `options.txt`, caches, `.git`, `__MACOSX` ou `.DS_Store`. Só configs, defaultconfigs, KubeJS e quests.
- Todos os 90 projetos e 90 arquivos citados nas quatro versões existem no CurseForge, estão aprovados e disponíveis, são da categoria Mods e o arquivo é para 1.20.1.

**Corrigido nos manifests:**
- `author` estava vazio (o `pack.toml` não tinha autor) e agora é `Gabhriel_Silveira`.
- `projectID` estava `0` (padrão do packwiz) e agora é `1893414`, o ID do projeto. A recusa "References Project ID X, should be Y" compara esse campo com o projeto.
- Nada mais mudou nos zips: o conteúdo de `overrides/`, a lista de mods e a versão são os mesmos.
- Para usar outro nome de autor (ex.: seu usuário do CurseForge), rode `python -I scripts/cf_manifest.py --author NOME dist/*.zip` e ajuste `author` em `pack/pack.toml`.

**Mods com distribuição por terceiros bloqueada (`allowModDistribution = false`):**
- **Entity Culling** (tr7zw, só cliente) e **Structory** (botanydev), nas quatro versões.
- Isso **não afeta** o app CurseForge nem a moderação: o app baixa esses mods normalmente.
- Só quem importar o pack num launcher de terceiros (Prism, MultiMC, ATLauncher etc.) terá de baixar esses dois jars à mão.
- Nenhum mod foi trocado.
