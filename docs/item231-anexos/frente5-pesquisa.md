# Frente 5: texturas "militar moderno apocalíptico" (pesquisa)

Data: 24/12/2026. Modpack: Minecraft 1.20.1, Forge 47.4.32. Nada foi alterado no repositório.

## Como verifiquei

**Fontes consultadas:**
- **API do Modrinth:** projeto, versões filtradas por 1.20.1 e Forge, licença e dependências.
- **api.cfwidget.com:** ID do projeto no CurseForge, arquivos, versões, tamanho e data.
- **Páginas do CurseForge** (lidas com WebFetch): licença exibida e texto de permissão.

**Inspeção dos arquivos:**
- Baixei do CDN do CurseForge e do Modrinth os zips e jars citados.
- Os arquivos do LAST DAYS e da Apocalypse Gui têm o mesmo sha1 dos `.pw.toml` do outro worker.
- Inspecionei o conteúdo sem extrair nada no repo: namespaces, `pack.mcmeta`, `mods.toml`, shaders e fontes.
- Montei pranchas de imagem com as texturas reais. Elas estão fora do repo, em `chat-scratch/.../f5img/`.

**Não deu para verificar `allowModDistribution`:**
- A API interna do CurseForge (`www.curseforge.com/api/v1/...`) responde **403 "Forbidden resource"** a qualquer cliente fora do navegador. Usar a API oficial exige chave.
- Onde aparece "dist: sim/não", o valor vem do registro do outro worker na proposta dele (`barreleye/docs/proposta-texturas-apocalipse.md`). **Não reconferi.**
- Para resource packs e mods que entram como **dependência do CF** no `manifest.json`, isso só afeta launchers de terceiros, como o packwiz-installer. O app do CurseForge baixa normalmente.

**Não testei no jogo:** o cliente do dono não foi aberto. O impacto de FPS e VRAM é estimado.

---

## 1. LAST DAYS 32x e Apocalypse Gui (a "Opção A" do outro worker)

### 1.1 LAST DAYS [32x]

| Campo | Valor verificado |
|---|---|
| Projeto | [LAST DAYS [32x]](https://www.curseforge.com/minecraft/texture-packs/last-days), CF **53922**. Membros: thedereksmith, ZeroLevels, ThinkICant. Criado em 2013, 248 mil downloads. |
| Arquivo usado | **4629817** `LAST_DAYS_1_19_X.zip`, de 07/07/2023, tipo **beta**, 35,6 MB (40,8 MB descompactado, 4843 arquivos). sha1 `24c8a60d…` confere com o `last-days.pw.toml`. |
| Versão | **Não há arquivo para 1.20.1.** O mais novo é marcado para 1.19–1.19.4, com `pack_format` 9. Na 1.20.1 aparece o aviso "feito para versão antiga". O outro worker pôs o pack em `incompatibleResourcePacks`, o que está correto. |
| Modrinth | Não existe. |
| Resolução | 32x: 1293 texturas de bloco em 32 px e 7 em 64 px. |
| Licença | **CC BY-NC-SA 4.0** (`LICENSE.txt` dentro do zip). Como dependência do CF, não há redistribuição. Embutir o zip em overrides exigiria crédito, mesma licença e uso não comercial; num pack com recompensas do CF, o "NC" é discutível. dist: sim, segundo o outro worker, não reconferido. |
| Manutenção | Parada desde 2023 para versões novas. Os blocos da 1.20 ficam vanilla: cerejeira, bambu, estante cinzelada, blackstone, end stone e quartzo liso. |

**Conteúdo real do zip:**
- **Blocos:** 1403 texturas.
- **Itens:** 516.
- **Entidades:** 518.
- **GUI:** 64.
- **Sons:** 542, incluindo música.
- **Pasta `optifine/`:** 501 arquivos, entre CTM, CIT, random, emissive, colormap e anim.
- **Shaders:** 92 arquivos, sendo 26 pós-processamento do modo espectador e **1 core shader**, `rendertype_entity_solid.fsh`.
- **Interface:** fonte `ascii.png`, panorama e logo do menu.
- **Idioma:** `en_ld`.

**Estilo:** não é "militar moderno". Ele é **"bunker Fallout / retrofuturista sujo"**:
- **Concreto:** todas as 16 cores viram a **mesma chapa de aço rebitada cinza**. A média de cor vai de 93 a 136 de cinza, com só um leve tom de cor.
- **Terracota:** vira entulho escuro.
- **Construção:** vidro com tela de arame, grade de ferro pesada, alçapão de ferro com volante de escotilha e TNT com faixa de perigo.
- **Itens retrofuturistas:**
  - O lingote de ferro vira **engrenagem**, o diamante vira **célula de energia** e a esmeralda vira algo como uma granada.
  - A maçã vira lata, a picareta de ferro vira broca e as armaduras de ferro e diamante viram "power armor" numerada.
- **Panorama do menu:** corredor de bunker.
- **Logo do menu:** "LAST DAYS" em verde.

**Prós:**
- Cara de "base militar / bunker".
- Os prédios do Lost Cities viram ruína de aço.

**Contras:**
- **As cidades perdem a variedade de cor.** Os prédios coloridos do Lost Cities ficam todos da mesma chapa cinza.
- **O nome dos itens não bate mais com o desenho.** O pt_br continua dizendo "Barra de Ferro" e "Diamante" em cima da engrenagem e da célula de energia. A engrenagem também pode ser confundida com a Cogwheel do Create.
- **O logo do menu passa a dizer "LAST DAYS".** O arquivo `textures/gui/title/minecraft.png` é trocado, e o menu principal deixa de mostrar o nome do pack. **Sugestão:** pôr o nosso logo no pack "Ambiente" ou usar uma tela do FancyMenu (seção 2.3).
- **Fonte global trocada.** O `ascii.png` é uma fonte pixel arredondada, legível. Só que no 1.20.1 o `ascii.png` só mapeia ASCII, então **todas as letras acentuadas do pt-BR** (á, ã, ç, é, õ…) saem do `accented.png` vanilla. Resultado: palavras com acento misturam duas fontes. É só visual.
- **Recursos OptiFine que não funcionam no Forge:** CTM, CIT, `color.properties`, `bettergrass`, `lightmap` e `anim`.
  - O Fusion não lê o formato OptiFine (a documentação do Fusion não cita OptiFine).
  - **O que funciona:** `optifine/random/entity` (variações de vaca, gato, aldeão e outros) e os emissivos `_e`, porque o **ETF** lê os dois.

**Cobertura de blocos de mod:** zero. O zip só tem os namespaces `minecraft` e `realms`.
- **Create, Mekanism, IE, TFMG, AE2, Doomsday, SecurityCraft e Lootr** continuam com a textura própria, que é limpa e quase vanilla. O contraste é forte, sobretudo nas máquinas do Create (casing de andesito e latão "novinhos") ao lado da chapa rebitada.
- **Lootr:** os baús de loot do Lost Cities usam `lootr:textures/chest*.png`. Eles ficam com o baú do Lootr, e só os baús colocados pelo jogador ganham o visual do LAST DAYS.
- **Solução parcial:** CMG Parade Protocol para o Create (2.4) e Our Last Days MegaPack para Lootr, AE2 e metais do Create e do Mekanism (3.1).

**Core shader `rendertype_entity_solid.fsh`:**
- É o vanilla com `discard` quando o alfa vale 0 (transparência em entidade sólida).
- **Embeddium:** não usa esse shader para terreno.
- **Oculus:** com shaderpack ligado, usa o programa próprio. Sem shaderpack, vale o do LAST DAYS.
- **Risco: baixo.** Testar entidades do Create e do TaCZ sem shader, para ver se não aparece buraco.

**Peso:**
- **Disco e RAM:** 35,6 MB de zip. Os sons e as músicas são lidos por streaming.
- **VRAM:** as cerca de 1300 texturas de bloco vanilla passam de 16² para 32² px. São uns 4 MB de pixels a mais no atlas.
- **Quando pesa de verdade:** só se o atlas de blocos do pack (que já é grande, com Create, Mekanism, IE e AE2) **passar para a próxima potência de 2** (por exemplo, 8192×4096 → 8192×8192). Aí são +128 MB de VRAM de uma vez. A estimativa do outro worker (+100 a 200 MB) é o pior caso, não o típico.
- **Como conferir:** no jogo, com F3+T e `/spark` (ou no log "Created: 8192x8192x4 minecraft:textures/atlas/blocks.png-atlas").
- **FPS:** de 0 a −3% (estimado).

### 1.2 Apocalypse Gui

| Campo | Valor verificado |
|---|---|
| Projeto | [Apocalypse Gui [DISCONTINUED]](https://www.curseforge.com/minecraft/texture-packs/apocalypse-gui), CF **1283450**, autor Mozork, 176 mil downloads. Também está no [Modrinth](https://modrinth.com/resourcepack/apocalypse-gui) (slug `apocalypse-gui`), mas lá a última versão é a v19, de 05/10/2025. |
| Arquivo usado | **9314208** `Apocalypse gui 1.20.1 1.0.0.zip`, de 24/10/2026, release, 6,4 MB, `pack_format` 15 (1.20.1 nativo). sha1 `767b5616…` confere. |
| Estado | **O título diz DISCONTINUED.** A 1.0.0 é a versão final: mods novos não vão ganhar suporte. |
| Licença | **All Rights Reserved** (barra lateral do CF e Modrinth). O texto só fala de addons e ports, sem citar modpack. Como dependência do CF, sem redistribuir, pode. **Não pode** entrar em overrides nem ser editado e republicado. dist: não, segundo o outro worker, não reconferido. |
| Resolução | GUI em 2× e 4× em vários arquivos (6,4 MB). |
| Estilo | **Concreto rachado, musgo e sangue, em tom verde-escuro.** É "rústico / sujo / sobrevivência", **não militar moderno**. Ver `f5img/ag_inventory.png`. |

**Cobertura real** (namespaces do zip):
- **Do nosso pack:** vanilla (69 texturas), `curios`, `sophisticatedcore` (backpacks e storage), `tacz` (gun smith table e refit), `legendarysurvivaloverhaul` e `trashslot`.
- **De mods que não temos:** inventorio, inventoryhud, superbwarfare, travelersbackpack, zombie_extreme, zombiekit e outros.
- **Ficam sem tema:** Create, Mekanism, IE, TFMG, AE2, JEI, FTB Quests, Jade, Xaero, Lootr, SecurityCraft e Corpse. A GUI própria desses mods continua clara e vanilla.

**Achado importante, um core shader de texto:** o pack sobrescreve `shaders/core/rendertype_text.fsh` e `rendertype_text_intensity.fsh`. A regra é a seguinte:
- Quando o texto está na GUI (`vertexDistance > 800`) e a cor é exatamente o cinza de rótulo (cerca de 0,248, ou seja, `0x404040` × lightmap), ele vira **quase branco** (`0.988`).

O que isso causa:
- **Bom:** os rótulos ("Inventário", "Fornalha") ficam legíveis no fundo escuro da Apocalypse Gui.
- **Risco 1, GUIs claras ficam ilegíveis:** em GUIs de mod com **fundo claro** que usam o cinza padrão `0x404040` (IE, telas do Mekanism, AE2, Corpse, SecurityCraft e outros), o título fica **branco sobre fundo claro**. **Testar** cada GUI de máquina dos 4 tiers.
- **Risco 2, a regra é frágil:** depende do valor exato do lightmap no brilho máximo. Com outro brilho, com o BadOptimizations (que guarda o lightmap em cache) ou com outro mod que mexa no lightmap, o texto pode não ser convertido e ficar cinza escuro sobre fundo escuro. **Testar** com o Brilho em "Escuro" e em "Claro".
- **Oculus e ImmediatelyFast:** o shader de GUI não passa pelo shaderpack, e o ImmediatelyFast usa os shaders vanilla. Não há conflito conhecido. Não testado.

**Peso:** desprezível (texturas de GUI fora do atlas, cerca de 6 MB).

### 1.3 Ordem e conflitos (Tissou, Ashen, Fusion, Realistic Woods, Better Leaves e Ambiente)

**Regra:** cada **arquivo** vem do pack mais alto da lista que o tiver. Não existe mistura por bloco, só por arquivo (textura, modelo, blockstate e som). Conferi a sobreposição real dos zips:

| Par | Sobreposição real | Quem deve ficar por cima | Observação |
|---|---|---|---|
| TZP 2.7 × LAST DAYS | 79 arquivos: `optifine/random/entity/zombie/zombie2..16.png`, `textures/entity/zombie/*`, sons de zumbi e aldeão zumbi, `emissive.properties` (os dois usam o sufixo `_e`) | **TZP** (topo) | Com o TZP no topo, os zumbis, husks e drowned ficam 100% Tissou, em textura e som. O LAST DAYS ainda muda os outros mobs (vaca, gato, aldeão etc.) com variações pelo ETF. |
| Ambiente (colormaps) × LAST DAYS | `colormap/grass.png` e `foliage.png` | **Ambiente** | Mantém a grama seca do nosso pack. A grama do LAST DAYS é cinza-terra e recebe o tom do colormap. |
| Better Leaves × LAST DAYS | 9 texturas de folha + `models/block/leaves.json` | **LAST DAYS por cima e Better Leaves embaixo** (como o outro worker fez) | Os blockstates do Better Leaves apontam para `betterleaves:block/leaves`, e não para `block/leaves`. **A folha 3D continua.** As texturas de folha passam a ser as do LAST DAYS; testar se as faces extras não viram "caixas" opacas. |
| Ashen 16x × LAST DAYS | Quase todos os blocos vanilla, além da GUI e dos itens | Não usar os dois | Com o Ashen **acima**, ele ganha quase tudo e o LAST DAYS some. Com o Ashen **abaixo**, ele só preenche os 12% que faltam (blocos da 1.20 e a GUI que a Apocalypse Gui não cobre), devolvendo pedaços medievais. **A remoção feita pelo outro worker está certa.** Se quiser preencher os blocos da 1.20, use o **Our Last Days MegaPack** (3.1); o Stay True só como último recurso. |
| Fusion Connected Glass / Blocks / Block Transitions × LAST DAYS | Vidro, andesito polido, estante, grama e areia (vanilla limpo) | Se ficassem acima, apagariam o vidro telado e a pedra suja | **Remover estava certo.** O mod Fusion continua por causa do Mekanism CTM. |
| Realistic Woods × LAST DAYS | Troncos | — | Removido, porque o LAST DAYS cobre os troncos. Correto. |
| Mekanism CTM × LAST DAYS | nenhuma (namespace `mekanism`) | indiferente | — |
| Apocalypse Gui × LAST DAYS | GUI vanilla (inventário, widgets, ícones, containers) | **Apocalypse Gui** | Correto. A GUI 1.19 do LAST DAYS esconde a grade dos slots (prancha `f5img/ld_inventory.png`, com a caixa "Error" e o layout antigo). |

**A ordem do outro worker está correta** (`barreleye/pack/config/defaultoptions/options.txt`, onde o último da lista é o topo): Better Leaves → LAST DAYS → Mekanism CTM → Apocalypse Gui → Ambiente → TZP.

---

## 2. Complementos para reforçar o "militar moderno"

Legenda:
- **Rec.** = recomendado.
- **Opc.** = opcional.
- **Não** = não recomendado.

**Distribuição:** todos são do lado do cliente, salvo indicação. Entram como dependência do CF (`metadata:curseforge`).

### 2.1 GUI e HUD táticos

| Item | ID CF / slug | Arquivo 1.20.1 | Tam. | Licença / modpack | Desempenho | Avaliação |
|---|---|---|---|---|---|---|
| **[Tactical PDA - FTB Quests new Book](https://www.curseforge.com/minecraft/texture-packs/tactical-pda-ftb-quests-new-book)** · [Modrinth](https://modrinth.com/resourcepack/tactical-pda-ftb-quests-new-book) | 1291187 / `tactical-pda-ftb-quests-new-book` | 6678146 `Tactical_PDA_Ftbquests_v1.3.zip` (21/06/2025; formatos 6 a 26) | 0,3 MB | Termos do autor (Cailex): **"You are allowed to include this resource pack in a mod pack or server"**. Proíbe redistribuir o arquivo e publicar versão modificada. | nenhum | **Rec.** O livro de quests do FTB vira um tablet tático 3D com textura animada e emissiva. Só usa o namespace `ftbquests`, sem conflito. Testar com FTB Quests 2001.4.22. |
| [Fallout Jade Theme](https://www.curseforge.com/minecraft/texture-packs/fallout-jade-theme) · [Modrinth](https://modrinth.com/resourcepack/fallout-jade-theme) | 1706546 / `fallout-jade-theme` | 8943169 `Fallout Jade Theme 1.20-1.0.0.zip` (21/09/2026) | 0,1 MB | ARR, sem texto sobre modpack. Como dependência, ok. | nenhum | **Opc.** Tooltip do Jade em verde Pip-Boy, que combina com o LAST DAYS. Usa `assets/jade_fallout/jade_themes` e exige escolher o tema na config do Jade. **Não verifiquei** se o Jade 11.13.4 (1.20.1) lê `jade_themes`; o autor marca o pack para 1.20.1. |
| [Dark Tech UI](https://www.curseforge.com/minecraft/texture-packs/dark-tech-ui) | 1425689 | 7443393 `Dark Tech UI.zip` (10/01/2026) | 0,3 MB | licença não verificada (403) | nenhum | **Não.** Visual "sci-fi escuro", que brigaria com a Apocalypse Gui. 771 downloads. |
| [Tarkovchanin GUI](https://modrinth.com/resourcepack/tarkovchanin-gui) | só Modrinth / `tarkovchanin-gui` | v1, `Tarkovchanin GUI.zip` (25/09/2024, `pack_format` 15) | 5,8 MB | ARR, **só no Modrinth**. Traz **sons tirados do Escape From Tarkov**, que são material com copyright. | GUI em 1820 px: cerca de 13 MB de VRAM por textura grande, e uns 70 MB no total | **Não**, por licença e direitos. Visualmente é o mais "militar moderno" de todos: inventário escuro EFT com silhueta do corpo (`f5img/tk_inventory_s.png`). Fica como referência para uma GUI própria. |
| [undertow's Apocalypse HUD](https://modrinth.com/resourcepack/apocalypse-hud) / [Timeless' Apocalyptic HUD](https://modrinth.com/resourcepack/timeless-apocalyptic-hud) | só Modrinth | v1.0 (`pack_format` 8) / "1.20.1" (`pack_format` 46, mas com o layout `icons.png` + `widgets.png` do 1.20.1) | <0,1 MB | ARR | nenhum | **Não.** Só a hotbar enferrujada, e a Apocalypse Gui já troca `widgets.png` e `icons.png`. |
| [Mandala's GUI Dark](https://modrinth.com/resourcepack/mandalas-gui-dark-mode) + [compat não oficial](https://modrinth.com/resourcepack/unofficial-mandalas-gui-dark-mode-mod-compatibility) | — | — | — | ARR | nenhum | **Não.** É GUI escura limpa e não cobre Create, Mekanism nem IE. Só seria alternativa à Apocalypse Gui se o dono quiser "limpo" em vez de "sujo". |

**Conclusão de GUI:**
- **Não existe no CF um pack de GUI "militar moderno" para 1.20.1 com licença limpa e que cubra os mods técnicos.** Busquei "military", "tactical", "military gui" e "dark gui" no CF e no Modrinth.
- O mais perto com licença ok é **Apocalypse Gui + Tactical PDA**.
- **Se o dono quiser mesmo um visual EFT:** a saída é fazer uma GUI **própria** dentro do pack "Ambiente", com arte nossa. Cobriria `inventory.png`, `generic_54.png`, `widgets.png` e `icons.png`, em cima da Apocalypse Gui.

### 2.2 Fontes

- **Nenhum pack de fonte "militar" ou "stencil" para 1.20.1** apareceu no CF nem no Modrinth (buscas "military font" e "stencil font" sem resultado).
- **O LAST DAYS já troca a fonte global** (1.1).
- **Opção própria:** criar um provider `ttf` (que o 1.20.1 suporta) com uma fonte **OFL** do Google Fonts, como *Black Ops One*, *Saira Stencil One* ou *Stardos Stencil*. A OFL permite embutir no pack próprio.
  - Usar **só como fonte nomeada** (por exemplo `apocalypse:stencil`) em títulos de quests do FTB, no FancyMenu e em textos de KubeJS.
  - **Não usar como fonte global:** TTF fica borrado em tamanho pequeno, e é preciso garantir que a fonte tenha todos os acentos do pt-BR.
- Licença: OFL, ok. Desempenho: desprezível. Esta parte não foi testada.

### 2.3 Telas de carregamento e de menu

| Item | ID CF | Arquivo 1.20.1 Forge | Dependências | Lado | Licença / modpack | Avaliação |
|---|---|---|---|---|---|---|
| [FancyMenu](https://www.curseforge.com/minecraft/mc-mods/fancymenu) · [Modrinth](https://modrinth.com/mod/fancymenu) | 367706 | 10203511 `fancymenu_forge_3.11.2_MC_1.20.1.jar` (10/12/2026), **38,1 MB** | **Konkrete** (CF 410295, `konkrete_forge_1.8.0_MC_1.20-1.20.1.jar` 5028413) e **Melody** (Forge 1.0.3, `melody_forge_1.0.3_MC_1.20.1-1.20.4.jar`; no Modrinth é dependência obrigatória. **Não peguei o fileID do CF da versão Forge.**) | cliente (servidor opcional) | **DSMSL v3.1** (LICENSE.md do GitHub): *"You can use this mod in modpacks, but you must not include its files directly. Instead, list it as a dependency"*. Como dependência do CF, **ok**. | **Opc. (bom).** Menu principal próprio: nosso logo (corrige o "LAST DAYS" no menu), panorama de base militar, botões em estilo stencil e versão do pack. Layouts em `config/fancymenu/` (overrides), com arte própria, sem problema de licença. |
| [Drippy Loading Screen](https://www.curseforge.com/minecraft/mc-mods/drippy-loading-screen) | 511770 | 10238412 `drippyloadingscreen_forge_3.2.1_MC_1.20.1.jar` (12/12/2026), 0,5 MB | FancyMenu, Konkrete, Melody | cliente | DSMSL v3, mesma regra | **Opc.** Tela de carregamento temática. Ela só cobre a tela de recarga do Minecraft: a janela inicial do Forge (FML early window) continua a padrão. |

**Desempenho:**
- **No jogo:** nada.
- **Na abertura:** +1 jar de 38 MB e uns segundos de boot. A RAM extra (+50 a 100 MB) é estimada.

**Compatibilidade:**
- **Uso comum:** os dois são usados em packs de zumbi 1.20.1 com Embeddium e Oculus. A instância local "DeceasedCraft" tem FancyMenu 3.8.1 + Drippy 3.1.0, e a "Biohazard Project Genesis" tem FancyMenu 3.7.0 + Drippy 3.0.12.
- **Default Options:** sem conflito conhecido.

### 2.4 Texturas de blocos de mod com cara militar

| Item | ID CF / slug | Arquivo 1.20.1 | Tam. | Licença | Avaliação |
|---|---|---|---|---|---|
| **[CMG: Parade Protocol](https://www.curseforge.com/minecraft/texture-packs/create-military-grade-parade-protocol)** · [Modrinth](https://modrinth.com/resourcepack/create-military-grade-parade-protocol) | **1262216** / `create-military-grade-parade-protocol` | `CMGPP 2.0.2 forge C6.zip` (21/12/2026, **Create 6**, `pack_format` 15). O fileID do CF não foi obtido: o cfwidget não indexou o projeto. | 1,8 MB | **MIT**, ok | **Rec.** É o complemento que mais resolve a destoância: Create em verde-oliva e aço militar. |

Cobertura do CMG (zip inspecionado, 1481 arquivos):
- **Mods do nosso pack que ele cobre:** `create` (707 arquivos), `createaddition`, `createbigcannons`, `create_dragons_plus`, `create_enchantment_industry`, `sliceanddice` e `legendarysurvivaladdon`.
- **Vanilla:** troca 25 arquivos (alavanca, pistão, tocha de redstone e atril).
- **Mods que não cobre:** TFMG, IE e Mekanism. Ele **usa** algumas texturas do TFMG (com permissão) em canos e tanques, mas o namespace `tfmg` não é retexturizado.

Ordem e impacto do CMG:
- **Posição:** **acima do LAST DAYS**, para a alavanca e o pistão seguirem o estilo do Create.
- **Desempenho:** igual ao do Create vanilla, porque a resolução é a mesma.
- **Compatibilidade:** Fusion e Embeddium ok. Os casings do Create usam CT próprio do Create, e o pack segue o formato do Create (`*_connected.png`).
- **CMG: Steel Signal:** é a variante "metal", do mesmo autor e com o mesmo tamanho. Usar uma ou outra, nunca as duas.

**Mekanism, IE, TFMG e AE2:** não achei pack militar. Para AE2 (e para metais do Create e do Mekanism), o **Our Last Days MegaPack** (3.1) traz retextura no estilo LAST DAYS.

### 2.5 Armaduras e itens camuflados (resource packs)

| Item | ID CF / slug | Arquivo 1.20.1 | Licença | Avaliação |
|---|---|---|---|---|
| [Wasteland Armor Pack](https://www.curseforge.com/minecraft/texture-packs/wasteland-armor-pack) | 974883 | 5108832 `wasteland-armor-1.20.1.zip` (15/02/2024), 0,1 MB | ARR | **Não.** Armadura vanilla em estilo Fallout, coisa que o LAST DAYS já faz. Sobrepõe `textures/models/armor/*` do LAST DAYS. |
| [2D Modern day Military Textures](https://modrinth.com/resourcepack/2d-mdmt) | só Modrinth (CF não verificado) | `2D MdMT(1.20.1)V5.zip`, 0,1 MB | ARR | **Não.** Troca ferramentas e armaduras vanilla por itens militares 2D. Briga com os itens do LAST DAYS e tem só 368 downloads. |
| [Militants](https://modrinth.com/resourcepack/militants) | só Modrinth | `Militants.zip` (`pack_format` **1**) | ARR | **Não.** Pack antigo que troca dezenas de entidades vanilla. |
| [Tactical M4 Bow](https://modrinth.com/resourcepack/tactical-m4-bow) | Modrinth | — | MIT | **Não.** O pack é de TaCZ, e o arco quase não aparece. |

**Conclusão:** para armadura militar de verdade, o caminho é um **mod de conteúdo** (2.9), não um resource pack. As armaduras vanilla quase não aparecem num pack com lrtactical e Apotheosis.

### 2.6 Zumbis "militares" (ETF / EMF)

**Nenhum pack 1.20.1 de "zumbi soldado/militar" para ETF** apareceu no CF nem no Modrinth (buscas "zombie soldier", "military zombie" e "zombie military"). O TZP já tem mais de 1500 skins. **Não verifiquei** quantas são de uniforme.

| Item | ID CF | Arquivo | Licença | Avaliação |
|---|---|---|---|---|
| **[TZP Modded Zombies](https://www.curseforge.com/minecraft/texture-packs/tzp-modded-zombies)** | 1272792 | 6948564 `TZP_Modded_Zombies_v7.zip` (31/08/2025), 1,4 MB | *"Modpack Policy: You are free to use this in your modpacks. Just make sure to mark it as a dependency!"* | **Rec.** Coesão visual, embora não seja militar. Põe os zumbis no estilo Tissou: o **Mutant Zombie (Mutant Monsters)**, os zumbis do **Rotten Creatures** e o cavalo zumbi, todos do nosso pack. Fica logo abaixo do TZP. Funciona com ETF. |
| Azu's Variants Zombie Enhanced / Immersive Zombies Reworked / Resident Evil Zombie Pack | — | — | — | **Não.** Trocam o modelo e a textura do zumbi e brigam com o TZP. O Fresh Animations já está avaliado na proposta anterior. |

**Zumbi militar de verdade:** dá para fazer com conteúdo, de dois jeitos.
- **Recon Omega:** tem a gamerule `ROMA_MOBS_ARMORED`. Com ela, zumbi e husk (e esqueleto, que o pack já bloqueia) nascem com kevlar e ghillie.
- **KubeJS:** equipar zumbis perto de bases militares com peças de LesRaisins Armor ou Modern Mayhem, no `dificuldade.js`.

Os dois casos custam CPU (modelo GeckoLib em cada zumbi; ver 2.9).

### 2.7 Armas do TaCZ (skins militares)

- **O TaCZ 1.2.0 não tem sistema de skin ou camo de arma.** No jar só existe `ClientAttachmentSkinIndex` e `pojo/skin/attachment/AttachmentSkin`, ou seja, skin de **acessório** (mira, cano), definida pelo gunpack.
- **Único "skinpack" encontrado:** [TACZ Test Skinpack](https://modrinth.com/resourcepack/tacz-skinpack-vol.1-test), de teste, com 471 downloads e CC BY-NC-SA. Ele exige o mod "neku skins", que **não verifiquei**. **Não.**
- **Retexturizar as armas:** exigiria editar os gunpacks (Daffa's Arsenal, TaCZ default), com problema de licença e risco de quebrar com updates. **Não recomendado.**

### 2.8 Minimapa (Xaero), céu e neblina

- **Xaero:** não existe moldura "militar". A moldura do minimapa é trocável por resource pack: o [Purpura Skies: Xaero's Minimap Frame](https://modrinth.com/resourcepack/purpura-skies-xaeros-minimap-frame) (MIT) mostra que dá. Já o [Xaero's Vanilla GUI](https://modrinth.com/resourcepack/xaeros-vanilla-gui) só deixa neutro.
- **Opção própria:** uma moldura verde-oliva com grade de coordenadas no pack "Ambiente". Não testado.
- **Céu:** o LAST DAYS troca `environment/sun.png`, `moon_phases.png`, `clouds.png`, `rain.png` e `snow.png`. O Weather2 desenha nuvens e tempestade próprias e não é afetado. A neblina e a poluição ficam com o perfil "céu poluído" do Complementary, que o outro worker já fez, e com o fog do Lost Cities. Nada a acrescentar.
- **Visão noturna temática:** os mods 2.9 com NVG (Modern Mayhem, Fracture Point) fazem isso no gameplay.

### 2.9 Mods de armadura militar moderna (Forge 1.20.1) e uso no loot de base militar

Todos são **conteúdo** (servidor + cliente). Para usar no loot:
- **Itens:** são `ArmorItem` comuns e podem entrar nas loot tables com KubeJS, como já fazemos em `kubejs/data/radiotowers/loot_tables/chests/airdrop_loot.json` e `loot_armas.js`.
- **Receitas:** dá para tirar ou trocar pelo tier com `ServerEvents.recipes`.
- **Apotheosis:** classifica os afixos pela classe do item (`ArmorItem` → armor). Por isso as armaduras GeckoLib devem receber afixos. **Não testado.**
- **TaCZ:** a bala do TaCZ é reduzida pela armadura normal, a não ser que o cartucho tenha `armor_ignore`.

**GeckoLib** ([CF 388172](https://www.curseforge.com/minecraft/mc-mods/geckolib), `geckolib-forge-1.20.1-4.8.6.jar` 9842853, MIT) **não está no pack**. É dependência da maioria dos mods abaixo.

| Mod | ID CF / arquivo 1.20.1 Forge (data) | Dependências obrigatórias (`mods.toml` conferido) | Licença | O que traz | Avaliação |
|---|---|---|---|---|---|
| **[LesRaisins Armor](https://www.curseforge.com/minecraft/mc-mods/lesraisins-armor)** · [Modrinth `lesraisins-armor`](https://modrinth.com/mod/lesraisins-armor) | 1021131 / 7343690 `lrarmor-1.20.1-0.1.4.4.jar` (17/12/2025), 0,9 MB | GeckoLib ≥4.4.4 (Epic Fight opcional) | ARR (dependência do CF ok; dist não verificado) | Armaduras táticas (capacete, colete, plate carrier), em geral decorativas. **Mesmo estúdio do lrtactical**, que já está no pack. 3,5 milhões de downloads. 62 receitas. Sem mobs e sem worldgen. | **Rec. (1ª opção).** Combina com o lrtactical e o TaCZ e é leve. No loot: entra em cofres de base militar e airdrop; dá para tirar as receitas ou passá-las para a bancada do tier 2 ou 3. **Conferir** os valores de proteção (o mod se diz "decorativo"). |
| **[[MM] Modern Mayhem](https://www.curseforge.com/minecraft/mc-mods/mm-modern-mayhem)** · [Modrinth `mm-modern-mayhem`](https://modrinth.com/mod/mm-modern-mayhem) | 1328893 / 8940421 `modern-mayhem-1.20.1-2.0.1.jar` (21/09/2026), 1,7 MB | Curios ≥5.9.1 (já no pack) e GeckoLib ≥4.4.9. Opcionais: TaCZ ≥1.1.5, Chloride e Entity Culling. | "TKG112 Mod License 1.0" (texto não lido) | Kevlar, capacetes, **óculos de visão noturna (PVS-7, PVS-14, GPNVG)**, máscara de gás e **hazmat**, além de uma duffel bag. Sem mobs e sem worldgen. | **Rec. (2ª opção).** O NVG e a hazmat combinam com a noite de horda e com o Mob Senses. No loot: NVG como recompensa rara de base militar ou do Laboratório Zero. **Testar** o NVG com o Oculus ligado (é efeito de tela) e com os overlays do LSO. Ler a licença TKG112 antes. |
| [Fracture Point (Tactical Military Armory)](https://www.curseforge.com/minecraft/mc-mods/fracture-point) · [Modrinth `fracturepoint`](https://modrinth.com/mod/fracturepoint) | 1207137 / 10319485 `fracturepoint-forge-1.20.1-4.2.0.jar` (15/12/2026), 3,1 MB | Curios ≥5.4 e **Pack Engine** ≥1.2.0 ([CF 1570669](https://www.curseforge.com/minecraft/mc-mods/pack-engine), `packengine-forge-1.20.1-1.4.0.jar` 10478989, lib nova de 11/2026). Lambent, JEI e EMI opcionais. | ARR | Mais de 15 conjuntos de armadura, **sistema de placas** (cerâmica e aço) com HUD, visão noturna, térmica e digital, mochilas, **colete que guarda munição do TaCZ**, bancadas próprias (Ballistics Bench, Industrial Press) e materiais (kevlar, resina, polímero). 1,1 milhão de downloads. | **Opc. (o mais completo, o mais arriscado).** É praticamente uma camada de progressão nova, com bancadas e materiais, que precisa ser encaixada nos tiers. A mochila sobrepõe a do Sophisticated e o NVG sobrepõe o do MM. A Pack Engine é muito nova. Bom para um "tier 3 militar" se o dono quiser. |
| [Recon Omega: Military Armor](https://www.curseforge.com/minecraft/mc-mods/recon-omega) · [Modrinth `omega-recon`](https://modrinth.com/mod/omega-recon) | 1317275 / 8312473 `Recon Omega Military Armor 3.3.1 for Forge 1.20.1.jar` (24/06/2026), 2,5 MB | nenhuma | ARR | Kevlar, ghillie, chinguard e um bloco "Armory". Feito em MCreator. Gamerule `ROMA_MOBS_ARMORED`: **zumbis, husks e esqueletos nascem com a armadura.** | **Opc.** Bom para o "zumbi militar" visual, mas a armadura no zumbi aumenta a dificuldade por fora do `dificuldade.js`. Deixar a gamerule **desligada** e equipar pelo KubeJS. Registra uma entidade de exibição, sem spawn natural. |
| [Marbled's Arsenal (Legacy)](https://www.curseforge.com/minecraft/mc-mods/marbleds-arsenal) | 776273 / 7760146 `marbledsarsenal-1.20.1forge-2.4.0.0.jar` (15/03/2026) | GeckoLib ≥4.8.3 e lib `mcore` ≥1.0.3 (Marbled's API; nome exato do projeto no CF não verificado) | ARR | Armaduras modernas e táticas, com 9,7 milhões de downloads. O próprio nome diz "Legacy". | **Opc.** Uma lib a mais e marcado como legado. A instância local "Biohazard" usa junto com o lrarmor. |
| [Miklos' Military Armor](https://www.curseforge.com/minecraft/mc-mods/miklos-military-armor) | 1224291 / 8142125 `mm_armor-1.1.0-forge-1.20.1.jar` (25/05/2026), **19,5 MB** | nenhuma | AFL 3.0 | Uniformes modernos e da Guerra Fria, **787 receitas**, arame farpado e bandeiras nacionais. Feito em MCreator. | **Não.** Pesado, com receitas demais e bandeiras de países que fogem do tema. |
| [Military Armors](https://www.curseforge.com/minecraft/mc-mods/military-armors) | 840918 / 5517211 `militaristic_armor-1.0.0-forge-1.20.1.jar` (09/07/2024) | nenhuma | AFL 3.0 | Camo, deserto e spec-ops, com "aço" e "pano" novos | **Não.** Parado e simples demais. |
| [[TaCZ] ZeroContact](https://modrinth.com/mod/zerocontact) | não achei no CF | GeckoLib, Curios, TaCZ e Architectury | GPL-3.0 | Armadura tática + **classificação de munição** que muda o cálculo de dano do TaCZ | **Não.** Mexe no dano das balas e pode quebrar a regra Apotheosis Modern Ragnarok (afixos e poções nas balas). Também não aparece no CF. |
| [TaCZ Armor Scaling](https://modrinth.com/mod/tacz-armor-scaling) | não achei no CF | TaCZ + **custom-battleroyale** | GPL-3.0 | Configura a redução de dano da armadura contra a bala | **Não.** Dependência estranha (battle royale). |
| [Superb Warfare](https://www.curseforge.com/minecraft/mc-mods/superb-warfare) | 1218165 / 9019882 `superbwarfare-0.8.9.2-mc1.20.1-…-all.jar`, 42 MB | — | GPL-3.0 | Armas, veículos e canhões próprios | **Não.** Sistema de armas paralelo ao TaCZ, que quebraria os 4 tiers e o Apotheosis nas balas. |

**Desempenho das armaduras GeckoLib:**
- **No jogador:** desprezível.
- **Em mobs:** cada zumbi com armadura GeckoLib é um modelo animado a mais por frame. Em horda de 100 a 160 zumbis, isso pode custar de 5 a 15% de FPS (estimado).
- **Recomendação:** equipar no máximo uns 10 a 20% dos zumbis e só perto de bases militares. O Entity Culling ajuda.

---

## 3. Alternativas se o LAST DAYS não combinar

### 3.1 Our Last Days MegaPack (o mais importante desta seção)

| Campo | Valor |
|---|---|
| Projeto | [Our Last Days MegaPack](https://www.curseforge.com/minecraft/texture-packs/our-last-days-megapack), CF **253075**, autor Mrcalzon02, 9,3 mil downloads |
| Arquivo | **5199440** `LAST_DAYS_1_20_1.zip` (21/03/2024, **release**), 46,4 MB (52,7 MB descompactado), **`pack_format` 15 (1.20.1 nativo)** |
| Licença | O CF mostra "Public Domain", e o autor escreve "Use to your hearts content!". **Mas o `LICENSE.txt` dentro do zip continua CC BY-NC-SA** (é um fork do LAST DAYS, e o share-alike vale). Como dependência do CF, ok. dist: não verificado. |
| Diferença para o LAST DAYS 1.19 (diff dos zips) | 1351 texturas de bloco idênticas e 51 alteradas. **+105 blocos da 1.20** (cerejeira, bambu, estante cinzelada e outros). **Retextura de mods:** AE2 (415 arquivos, incluindo GUIs), Lootr (baús e barris, 14), Mekanism (blocos de metal e minério, 25), Create (zinco, industrial iron e dark metal, 7), Waystones, Building Gadgets 2, Ad Astra e Bigger Reactors. A música do menu (`menu1..4`) e os splashes saem. 1 normal e 1 specular, ou seja, "PBR parcial" na prática não existe. |
| Prós | **Resolve três problemas do LAST DAYS 1.19 de uma vez:** o aviso de versão (deixa de precisar de `incompatibleResourcePacks`), os blocos da 1.20 em vanilla e os **baús do Lootr destoantes** (todo loot do Lost Cities). Também alinha AE2, Mekanism e metais do Create ao estilo. |
| Contras | Autor amador ("just for use by me and a few friends"), sem update desde 03/2024 e com poucos downloads. O estilo é o mesmo do LAST DAYS (bunker Fallout), com as mesmas ressalvas de fonte, logo e itens. |
| Avaliação | **Rec. como troca direta do arquivo do LAST DAYS** na Opção A, mantendo a mesma posição na ordem. **A decisão é do dono e do outro worker; esta frente só avalia.** Testar a sobreposição com o TZP, que é a mesma do LAST DAYS. |

### 3.2 Outras alternativas

| Pack | Situação verificada | Avaliação |
|---|---|---|
| **Stay True + Ashen** | Stay True: [CF 353554](https://www.curseforge.com/minecraft/texture-packs/stay-true), `Stay_True_1.20.zip` 4624707, 2 MB, 16x. O autor permite em modpack (dados da proposta anterior). | **Não com o Ashen**, que é o "medieval" que o dono rejeitou. O Stay True sozinho é a Opção B do outro worker: vanilla+, e o clima fica por conta do shader. |
| "Modern Arch" | Não achei pack com esse nome para 1.20.1 no CF nem no Modrinth (não encontrado) | — |
| "Wasteland" / "Post Apocalyptic" / "Zombie Apocalypse Texture Pack" / "Decay" | **Urban Decay RP** (Modrinth `urban-decay`, ARR, 456 downloads): o README diz *"Claude生成サンプル"* (amostra gerada por IA). Tem só 12 blocos e um `font/default.json` com **`"chars": []`**, que pode quebrar a fonte. **UltraTextureWasteland** (CF): é o "RIG_NO7 test", de 0,0 MB. **Thine Apocalypse** (CF 802861): só 1.12.2. **ModernZ** (CF 53807): só 1.5.1. "Zombie Apocalypse Texture Pack" e "Decay": nenhum pack de blocos 1.20.1 encontrado (só traduções e packs de folha). | **Não** (todos) |
| URBAN 128x / Optimum Realism / Patrix / RealSource | Já avaliados pelo outro worker (pesados, limpos, OptiFine ou parte paga) | Nada a acrescentar |

**Conclusão:**
- **Não existe no CF um pack de blocos 1.20.1 com cara de "militar moderno"** (concreto urbano, sacos de areia, camuflado). A família LAST DAYS é a única "pós-apocalíptica completa". Dentro dela, a **MegaPack 1.20.1** é tecnicamente melhor que o arquivo 1.19.
- **O "militar moderno" vem dos complementos:**
  - CMG Parade Protocol no Create.
  - Tactical PDA nas quests.
  - FancyMenu com tela de briefing própria.
  - LesRaisins Armor e Modern Mayhem nos itens e no loot.
  - Logo e moldura próprios no pack "Ambiente".

---

## 4. Ordem sugerida, se os complementos recomendados entrarem

Do topo para baixo. No `options.txt`, a lista fica invertida.

1. Tissou's Zombie Pack 2.7
2. **TZP Modded Zombies v7** (novo)
3. Apocalypse Survival - Ambiente (colormaps; aqui entram o logo, a moldura do Xaero e a fonte stencil, se forem feitos)
4. **Tactical PDA v1.3** (novo, só `ftbquests`)
5. Fallout Jade Theme (opcional, só `jade_fallout`)
6. Apocalypse Gui 1.0.0
7. **CMG: Parade Protocol 2.0.2 forge C6** (novo; acima do LAST DAYS por causa da alavanca, do pistão, da tocha e do atril)
8. [Forge] Mekanism CTM-Fusion 1.1
9. LAST DAYS 32x (ou Our Last Days MegaPack)
10. Motschen's Better Leaves 9.6

**Total:** 6 → 8 ou 9 resource packs.

**Desempenho somado:** o TZP Modded tem 1,4 MB, o Tactical PDA 0,3 MB e o CMG 1,8 MB, todos em 16x. Não muda nada perceptível.

## 5. O que testar no jogo (quando o dono puder)

1. **Atlas de blocos:** linha "Created: …x…x4 minecraft:textures/atlas/blocks.png-atlas" no `latest.log`, com e sem o LAST DAYS, para medir a VRAM real.
2. **Texto da Apocalypse Gui:** títulos das GUIs do IE, Mekanism, AE2, Create, TFMG, Corpse, SecurityCraft e JEI, com o Brilho em 0% e em 100% e com o BadOptimizations ligado.
3. **Folhas:** se as folhas do Better Leaves com textura do LAST DAYS ficam boas.
4. **Fonte:** se as palavras com acento ficam aceitáveis com a fonte do LAST DAYS.
5. **Menu e Lootr:** o logo "LAST DAYS" no menu, e os baús do Lootr com o LAST DAYS 1.19 e com a MegaPack.
6. **Entidades sem shader:** o core shader de entidade do LAST DAYS em entidades do Create e do TaCZ, sem shaderpack.
7. **Mods de armadura** (se entrarem): afixo do Apotheosis em colete GeckoLib, redução de dano da bala do TaCZ, NVG do Modern Mayhem com o Oculus, e uma horda com 20% dos zumbis equipados (spark).

## Fontes

- CurseForge: [LAST DAYS](https://www.curseforge.com/minecraft/texture-packs/last-days), [Apocalypse Gui](https://www.curseforge.com/minecraft/texture-packs/apocalypse-gui), [Our Last Days MegaPack](https://www.curseforge.com/minecraft/texture-packs/our-last-days-megapack), [CMG: Parade Protocol](https://www.curseforge.com/minecraft/texture-packs/create-military-grade-parade-protocol), [Tactical PDA](https://www.curseforge.com/minecraft/texture-packs/tactical-pda-ftb-quests-new-book), [TZP Modded Zombies](https://www.curseforge.com/minecraft/texture-packs/tzp-modded-zombies), [Fallout Jade Theme](https://www.curseforge.com/minecraft/texture-packs/fallout-jade-theme), [Wasteland Armor Pack](https://www.curseforge.com/minecraft/texture-packs/wasteland-armor-pack), [Dark Tech UI](https://www.curseforge.com/minecraft/texture-packs/dark-tech-ui), [Thine Apocalypse](https://www.curseforge.com/minecraft/texture-packs/thine-apocalypse), [FancyMenu](https://www.curseforge.com/minecraft/mc-mods/fancymenu), [Drippy Loading Screen](https://www.curseforge.com/minecraft/mc-mods/drippy-loading-screen), [Fracture Point](https://www.curseforge.com/minecraft/mc-mods/fracture-point), [Superb Warfare](https://www.curseforge.com/minecraft/mc-mods/superb-warfare)
- Modrinth (API v2): apocalypse-gui, create-military-grade-parade-protocol, tactical-pda-ftb-quests-new-book, lesraisins-armor, mm-modern-mayhem, fracturepoint, omega-recon, marbleds-arsenal, miklos-military-armor, military-armors, zerocontact, tacz-armor-scaling, fancymenu, drippy-loading-screen, melody, konkrete, geckolib, tarkovchanin-gui, presence-footsteps-eft, urban-decay, 2d-mdmt, militants, apocalypse-hud, timeless-apocalyptic-hud, xaeros-vanilla-gui, purpura-skies-xaeros-minimap-frame, mandalas-gui-dark-mode
- Licença do FancyMenu: `https://raw.githubusercontent.com/Keksuccino/FancyMenu/master/LICENSE.md`
- Busca web: [GDLauncher, CMG Parade Protocol](https://gdlauncher.com/resourcepacks/curseforge/create-military-grade-parade-protocol), [mc-mod.net, CMG](https://www.mc-mod.net/?p=501562), [resourcepack.net, Last Days](https://resourcepack.net/last-days-resource-pack/)

## Itens não verificados

- `allowModDistribution` de **todos** os itens (API do CF com 403). Os valores "dist" vêm do outro worker.
- O fileID do CF do CMG Parade Protocol 2.0.2 e do Melody Forge 1.0.3.
- O texto da licença "TKG112 Mod License 1.0" (Modern Mayhem).
- O nome do projeto CF da lib `mcore` (Marbled's Arsenal).
- Se o Jade 11.13.4 lê `jade_themes`.
- Se o LesRaisins Armor dá proteção real ou é só decorativo.
- Se o TZP tem skins de zumbi fardado.
- Qualquer coisa "no jogo" (FPS, VRAM, legibilidade). Tudo isso é estimativa.
