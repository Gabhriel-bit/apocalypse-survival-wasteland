# Proposta: texturas mais realistas e desempenho (26.12.5.0)

Pedido do dono: "adicione mais texturas no mundo, deixe mais realistas, baixe mods para melhorar o desempenho do game também".

Isto é só proposta. Nada foi adicionado em `pack/`, nada foi publicado e não houve commit.

Base: `origin/feature/boss-final` (9071ad8), 111 mods, Forge 47.4.32.

As versões, IDs, dependências e lados abaixo vêm das APIs do CurseForge e do Modrinth, consultadas em 22/12/2026.

O impacto no FPS é **estimado**, pela descrição dos mods e pela experiência comum com packs de Create. Não foi medido: o cliente não foi aberto, porque o dono está jogando.

## Resumo para o dono

**Recomendação.**
- **Mundo mais realista e sujo:** sem pack pesado. A base é o **Ashen 16x**, de cores escuras e lavadas, mais realista e com cara de abandono.
- **Por cima do Ashen:**
  - Realistic Woods (troncos).
  - Better Leaves (folhagem 3D).
  - Texturas conectadas e transição natural entre grama, terra e areia, com o **Fusion** e os packs oficiais dele.
  - Texturas conectadas dos multiblocos do Mekanism.
- **Tissou's:** continua no topo da lista.
- **Shaders:** dois, desligados por padrão. **MakeUp Ultra Fast** (leve) e **Complementary Unbound** (pesado). Junto vai o **Iris & Oculus Flywheel Compat**, para o Create não derrubar o FPS com shader ligado.
- **Desempenho, 11 mods leves e de baixo risco:**
  - Chloride, BadOptimizations, Dynamic FPS e AllTheLeaks.
  - Packet Fixer, Clumps e Let Me Despawn (+ Almanac Lib).
  - FastSuite, FastWorkbench e FastFurnace.
  - Chunky (pré-geração no servidor).
- **Config:** ajustes em `defaultoptions`, no Chloride e no Flywheel, e `recommendedRam` de 8 GB no manifest.

**Total:** 111 → **125 mods** (+14). Resource packs: 1 → **8**. Shader packs: 0 → **2** (desligados).

**Fica de fora por risco ou por não servir no Forge:**
- **Risco:** Canary, Saturn, Starlight, Distant Horizons e Particle Rain.
- **Não serve no Forge sem pesar:** Continuity, BetterGrassify e mods de céu customizado.

**Opcionais para decidir:** Fresh Animations + EMF (zumbis animados; custam CPU em horda), EnhancedVisuals, Falling Leaves, Visuality e Flerovium.

## 1. Inventário atual

### Mods de render e desempenho que já estão no pack

| Mod | Versão (jar) | Lado | Observação |
|---|---|---|---|
| Embeddium | 0.3.31+mc1.20.1 | cliente | Motor de render (port do Sodium). Base de Oculus, Dynamic Lights e Options API. |
| Oculus | 1.8.0 | cliente | Shaders. Hoje o pack não traz nenhum shader pack e não tem `config/oculus.properties`. |
| Sodium/Embeddium Options API | 2.2.0 | cliente | Menu de vídeo em abas. |
| Sodium/Embeddium Dynamic Lights | 2.0.2 (+ TxniLib 2.1.0) | cliente | Luz de tocha na mão. |
| ModernFix | 5.28.14 | ambos | Memória e carregamento. Config padrão: não há arquivo no pack. |
| FerriteCore | 6.0.1 | ambos | Memória. |
| Entity Culling | 1.12.3 | cliente | Não desenha entidades e block entities escondidas. Config padrão. |
| ImmediatelyFast | 1.5.6 | cliente | HUD, texto e itens. |
| [ETF] Entity Texture Features | 7.2.11 | cliente | Lê as texturas aleatórias do Tissou's. Não há EMF no pack. |
| spark | 1.10.53 | ambos | Profiler. |
| Create 6.0.8 (Flywheel 1.0 embutido) | 6.0.8 | ambos | Render instanciado das peças do Create. Não há `flywheel-client.toml` no pack. |

### Visual e ambiente que já estão no pack

- **Weather2 2.8.3:** nuvens, tempestades e tornados próprios. Isso exclui mods de nuvem e de chuva.
- **Serene Seasons:** cores de estação.
- **Som:** Sound Physics Remastered 1.5.1, AmbientSounds 6.4.1 e Presence Footsteps 1.9.1-beta.1.
- **Não estão no pack:** Canary, Radium, Saturn, nenhum mod de textura conectada (CTM/Fusion/Continuity), nenhum shader pack, EMF e Fresh Animations.

### Resource packs

- **Único:** Tissou's Zombie Pack 2.7 (`TZP_1.20.1_2.7.zip`, CF 312822 / arquivo 4750306, cliente).
- **O que ele muda:** só zumbis, aldeões zumbis, husks e drowned, com 1500+ skins e sons.
- **Posição:** o autor pede que fique em primeiro (no topo) da lista.

### `config/defaultoptions/options.txt`

Tem só `guiScale:3` e `resourcePacks:["vanilla","mod_resources","file/TZP_1.20.1_2.7.zip"]`. O último da lista é o de maior prioridade, então o TZP está no topo.

Não há padrão de distância, de gráficos nem de partículas: vale o que o Minecraft e o Embeddium decidem.

### Memória

A descrição do CurseForge pede **8 GB** (mínimo 6 GB; 8 GB ou mais com shaders). O manifest exportado não tem `recommendedRam`.

## 2. Texturas mais realistas (pós-apocalíptico)

Sobre licença: tudo abaixo entra como **dependência do CurseForge** (`metadata:curseforge`, igual ao TZP). O zip não é redistribuído, então a licença só importa para quem baixa por fora do app do CF.

Os itens com "dist: não" (`allowModDistribution = false`) funcionam no app do CF. Já o packwiz-installer e outros launchers não baixam esses itens sozinhos. Como são todos de cliente, o servidor não é afetado.

### 2.1 Pack de texturas base (blocos do mundo)

| Pack | Res. | Versão / arquivo (CF id) | Tamanho | FPS | Licença p/ modpack | Recomendação |
|---|---|---|---|---|---|---|
| [Ashen 16x](https://www.curseforge.com/minecraft/texture-packs/ashen-16x) | 16x | `Ashen_16x.zip` (864112 / 9240777) | 10 MB | nenhum | Permite incluir em modpack, menos com link monetizado. dist: sim. | **Recomendado** |
| [Stay True](https://www.curseforge.com/minecraft/texture-packs/stay-true) | 16x | `Stay_True_1.20.zip` (353554 / 4624707) | 2 MB | nenhum | Autor permite em modpack. dist: sim. | Opcional (alternativa mais "vanilla+") |
| [Patrix 32x](https://www.curseforge.com/minecraft/texture-packs/patrix-32x) basic | 32x | `Patrix_1.20_32x_basic.zip` (785390 / 4833616) | 51 MB | médio (VRAM ×4, o autor diz que é bem mais pesado que outros 32x) | dist: sim | **Não recomendado** |
| [Faithful 32x](https://www.curseforge.com/minecraft/texture-packs/faithful-32x) | 32x | (436482) | — | baixo | dist: sim | Não recomendado (limpo demais para o tema) |

**Por que o Ashen:**
- É escuro, de cores lavadas e com mais detalhe por bloco. Concreto, tijolo de pedra, vidro e grade de ferro ficam com cara de desgaste.
- As ruas e prédios do Lost Cities são feitos de blocos vanilla, então a cidade inteira muda.
- Fica em 16x, com custo zero de FPS.
- Variações de mob só aparecem com ETF, que já está no pack.

**Por que não o Patrix:** a variação e a randomização dele dependem de OptiFine ou Continuity. No Forge isso exige o Sinytra Connector, como explico em 2.2. Sem eles, sobra só a textura 32x, pesada e repetitiva.

**Compatibilidade:**
- **Create, IE, Mekanism, TaCZ, Doomsday Decoration e veículos:** usam textura própria e não mudam.
- **Mistura de estilo:** o Ashen tem um addon "Ashen 16x Mod Compatibility". Não avaliei se cobre Create, IE ou Mekanism, por isso ele não entra na lista.
- **Weather2:** não é afetado.

### 2.2 Texturas conectadas

| Item | Versão / arquivo (CF id) | Lado | Dependências | FPS | Recomendação |
|---|---|---|---|---|---|
| [Fusion (Connected Textures)](https://www.curseforge.com/minecraft/mc-mods/fusion-connected-textures) · [Modrinth](https://modrinth.com/mod/fusion-connected-textures) | 1.3.18, `fusion-1.3.18-forge-mc1.20.1.jar` (854949 / 10397087) | cliente | nenhuma | desprezível (só no bake dos modelos) | **Recomendado** |
| [Fusion Connected Glass](https://www.curseforge.com/minecraft/texture-packs/fusion-connected-glass) (RP) | v1.0.1 (1315459 / 7051090) | cliente | Fusion | nenhum | **Recomendado** |
| [Fusion Connected Blocks](https://www.curseforge.com/minecraft/texture-packs/fusion-connected-blocks) (RP) | v1.1.0 (1315458 / 8546884) | cliente | Fusion | nenhum | **Recomendado** |
| [Fusion Block Transitions](https://www.curseforge.com/minecraft/texture-packs/fusion-block-transitions) (RP) | v1.0.3 (1315457 / 7051085) | cliente | Fusion | nenhum | **Recomendado**: transição natural entre grama, terra, areia e lama. É o ganho mais visível no terreno. |
| [Mekanism CTM w/ Fusion](https://www.curseforge.com/minecraft/texture-packs/mekanism-ctm-w-fusion) (RP) | `[Forge] Mekanism CTM-Fusion 1.1.zip` (959102 / 7906176) | cliente | Fusion 1.2.3+, Mekanism | nenhum | **Recomendado**: os multiblocos do Mekanism (caldeira, turbina, tanque) ficam conectados. dist: não. |
| [ConnectedTexturesMod (CTM)](https://www.curseforge.com/minecraft/mc-mods/ctm) | 1.1.10 (267602 / 5983309) | cliente | — | baixo | Não recomendado: o Fusion cobre os mesmos casos e tem mais packs. Os dois juntos duplicam o trabalho. |
| [Continuity](https://modrinth.com/mod/continuity) (formato OptiFine) | 3.0.0+1.20.1.forge | cliente | **Sinytra Connector + Forgified Fabric API** | — | **Não recomendado**: colocar a camada Fabric num pack de 111 mods Forge é risco alto de crash. |

Compatibilidade:
- **Embeddium e Oculus:** o Fusion funciona com os dois.
- **Create:** usa textura conectada própria (casings) e não depende do Fusion.
- **ModernFix:** manter `dynamic_resources` desligado, que é o padrão. Esse modo costuma quebrar mods de textura conectada.

### 2.3 Folhagem, grama e madeira

| Item | Versão / arquivo (CF id) | Lado | Dependências | FPS | Recomendação |
|---|---|---|---|---|---|
| [Motschen's Better Leaves](https://www.curseforge.com/minecraft/texture-packs/motschens-better-leaves) (RP) | `Better-Leaves-9.6.zip` (380969 / 8882877) | cliente | nenhuma | baixo a médio em floresta (mais faces por folha). O "leaves culling" do Chloride corta os planos extras. | **Recomendado** |
| [Realistic Woods](https://www.curseforge.com/minecraft/texture-packs/realistic-woods) (RP) | `Realistic Woods - 1.1.zip` (1007509 / 7451279) | cliente | nenhuma | nenhum | **Recomendado** (troncos realistas, 16x). O autor permite em modpack do CF e do Modrinth. |
| [Better Foliage Renewed](https://www.curseforge.com/minecraft/mc-mods/better-foliage-renewed) | 5.0.2 (470013 / 4923669) | cliente | — | médio a alto | Não recomendado: sem atualização desde 12/2023 e risco de render com Embeddium 0.3.31. |
| [BetterGrassify](https://modrinth.com/mod/bettergrassify) | 1.4.4+forge.1.20.1 | cliente | **Forgified Fabric API** | baixo | Não recomendado, pela mesma razão do Continuity. O Block Transitions já resolve a borda da grama. |
| [Cull Leaves](https://www.curseforge.com/minecraft/mc-mods/cull-leaves) | 4.1.1 (+ MidnightLib) | cliente | MidnightLib | ganho | Não precisa: o Chloride já faz leaf culling. |

### 2.4 Céu, nuvens, água, chuva e partículas

- **Céu:** nenhum mod de céu customizado roda no Forge 1.20.1 com Embeddium. O Nicer Skies é só Fabric, o Nuit não tem Forge 1.20.1 e o Dramatic Skys exige OptiFine ou FabricSkyBoxes. **Não recomendado.** O céu melhora com shader, e o Chloride dá controle de neblina e céu.
- **Nuvens e chuva:** o Weather2 já desenha nuvens, chuva e tempestade. **Particle Rain, Pretty Rain e Better Clouds: não recomendados**, porque desenham por cima do Weather2.
- **Água:** sem mod. Fica bonita com shader.
- **Partículas e efeitos (opcionais):**

| Item | Versão / arquivo (CF id) | Lado | Dependências | FPS | Recomendação |
|---|---|---|---|---|---|
| [Falling Leaves](https://www.curseforge.com/minecraft/mc-mods/falling-leaves-forge) | 2.1.2 (463155 / 6241090) | cliente | — | baixo | Opcional |
| [Visuality: Reforged](https://www.curseforge.com/minecraft/mc-mods/visuality-reforged) | 2.2.0 (704256 / 8558855) | cliente | — | baixo | Opcional (partículas em golpes, água e minério brilhante) |
| [EnhancedVisuals](https://www.curseforge.com/minecraft/mc-mods/enhancedvisuals) | 1.8.36 (255389 / 10405817) | ambos | CreativeCore (já no pack) | baixo | Opcional. Combina com o tema: sangue na tela, batimento com vida baixa, efeito de explosão. Testar junto com os overlays do Legendary Survival Overhaul. |
| [Subtle Effects](https://www.curseforge.com/minecraft/mc-mods/subtle-effects) | 1.15.3 (1023913 / 10026590) | cliente (servidor opcional) | **Fzzy Config** (+ Kotlin for Forge, já no pack) | baixo | Opcional. dist: não. |
| [Not Enough Animations](https://www.curseforge.com/minecraft/mc-mods/not-enough-animations) | 1.12.8 | cliente | — | baixo | Não recomendado: mexe nos braços em 3ª pessoa e briga com as poses de arma do TaCZ. |

### 2.5 Zumbis animados (opcional, decisão do dono)

| Item | Versão / arquivo (CF id) | Lado | Dependências | FPS | Recomendação |
|---|---|---|---|---|---|
| [EMF Entity Model Features](https://www.curseforge.com/minecraft/mc-mods/entity-model-features) · [Modrinth](https://modrinth.com/mod/entity-model-features) | 3.3.17, `entity_model_features-3.3.17-1.20.1-forge.jar` (844662 / 10460877) | cliente | ETF (7.2.11 já no pack, mesma data de build) | sozinho, nenhum | Opcional (só serve junto com o Fresh Animations) |
| [Fresh Animations](https://www.curseforge.com/minecraft/texture-packs/fresh-animations) (RP) | `FreshAnimations_v1.11.2_1.20.zip` (453763 / 9394023) | cliente | EMF + ETF | **médio em horda**: a animação é calculada por entidade no CPU. Com 50+ zumbis da The Hordes, pode custar 10–20% de FPS. | Opcional. dist: não. |

- **Tissou's com o Fresh Animations:** o TZP só traz texturas, no layout vanilla. Elas aparecem por cima do modelo animado do Fresh Animations.
- **Ordem:** o TZP fica acima do Fresh Animations, para os zumbis do Tissou's ganharem a animação.
- **A testar:** detalhe de olho e boca do Fresh Animations com skin do Tissou's.
- **Outros mobs:** Mutant Monsters, Rotten Creatures e Mutants and Zombies têm modelos próprios e não mudam.

### 2.6 Shaders (desligados por padrão)

| Item | Versão / arquivo (CF id) | Peso | FPS (estimado) | Recomendação |
|---|---|---|---|---|
| [MakeUp - Ultra Fast](https://www.curseforge.com/minecraft/shaders/makeup-ultra-fast-shader) | 9.6b, `MakeUp-UltraFast-9.6b.zip` (431203 / 9878238) | 0,4 MB | **leve**: −10 a −25% | **Recomendado** (leve) |
| [Complementary Unbound](https://www.curseforge.com/minecraft/shaders/complementary-unbound) | r5.10.1, `ComplementaryUnbound_r5.10.1.zip` (385587 / 10018768) | 0,5 MB | **pesado**: −40 a −60% em GPU média | **Recomendado** (pesado) |
| [Complementary Reimagined](https://www.curseforge.com/minecraft/shaders/complementary-reimagined) | r5.10.1 (627557 / 10018745) | 0,5 MB | médio | Alternativa ao Unbound se o dono preferir o visual mais vanilla |
| [BSL](https://www.curseforge.com/minecraft/shaders/bsl-shaders) | v10.1.10 (322506) | — | pesado | Não precisa (o Complementary deriva dele) |
| [Iris & Oculus Flywheel Compat](https://www.curseforge.com/minecraft/mc-mods/iris-flywheel-compat) · [Modrinth](https://modrinth.com/mod/iris-flw-compat) | 2.0.3, `oculus-flywheel-compat-Forge-2.0.3.jar` (659897 / 6694861) | 0,1 MB | **ganho grande** com shader ligado perto de máquinas do Create | **Recomendado** |
| [Ocuwheel](https://www.curseforge.com/minecraft/mc-mods/ocuwheel-oculus-flywheel-compat) | 1.0.2 (1655478 / 8989714) | — | igual | Plano B, se o Flywheel Compat der problema. Cita exatamente Create 6.0.8 + Oculus 1.8.0. Não usar os dois juntos. |

**Por que o Flywheel Compat:**
- Com shader ligado, o Flywheel 1.0 (dentro do Create 6) desliga o render instanciado e passa a desenhar engrenagens, eixos e contraptions pela CPU.
- Numa base de Create isso derruba o FPS.
- O Flywheel Compat mantém o instanciamento com o Oculus. Sem shader ele não faz nada, e por isso é seguro deixar sempre.
- A versão Forge 1.20.1 é a 2.0.3 ("fully supports Create 6.0"). Ele depende só do Oculus.

**Desligado por padrão:**
- Criar `config/oculus.properties` com `enableShaders=false`.
- Quem quiser liga em Opções → Vídeo → Shader Packs.

**Distribuição:**
- Os dois shaders ("dist: sim") entram como dependência do CF na pasta `shaderpacks/`.
- **Conferir no 1º export se o packwiz põe shader no `manifest.json`.** Se não puser, deixamos só o link na descrição.

**Riscos de shader (testar):**
- **Weather2:** nuvens e tornados são partículas próprias e podem ficar sem luz ou translúcidas demais com alguns shaders.
- **TaCZ:** miras holográficas, escopos e muzzle flash podem escurecer em alguns shaders.
- **Lost Cities e Create:** sem problema conhecido.

### 2.7 Ordem final dos resource packs

Em `options.txt` o último é o de maior prioridade:

```
resourcePacks:["vanilla","mod_resources","file/Ashen_16x.zip","file/Realistic Woods - 1.1.zip","file/Better-Leaves-9.6.zip","file/Fusion Connected Glass v1.0.1 for Minecraft 1.20-1.21.8.zip","file/Fusion Connected Blocks v1.1.0 for Minecraft 1.20-26.2.zip","file/Fusion Block Transitions v1.0.3 for Minecraft 1.20-1.21.8.zip","file/[Forge] Mekanism CTM-Fusion 1.1.zip","file/TZP_1.20.1_2.7.zip"]
```

- **Tissou's:** continua no topo. Ele só cobre zumbis e não briga com os packs de bloco.
- **Ashen:** se trouxer textura de zumbi, perde para o TZP.
- **Fresh Animations:** se entrar, fica logo abaixo do TZP.
- **Nomes dos arquivos:** conferir com o nome real do arquivo que o packwiz baixar.
- **Quem já joga:** o defaultoptions só vale na primeira abertura. Quem já tem `options.txt` precisa ativar os packs na mão, e isso vai no changelog.

## 3. Desempenho

### 3.1 Recomendados

| Mod | Versão / arquivo (CF id) | Lado | Dependências | Impacto estimado | Conflitos e cuidados |
|---|---|---|---|---|---|
| [(Sodium) Chloride](https://www.curseforge.com/minecraft/mc-mods/chloride) · [Modrinth](https://modrinth.com/mod/chloride) | FORGE-mc1.20.1-v2.0.3, `chloride-FORGE-mc1.20.1-v2.0.3.jar` (931925 / 10289803) | cliente | Embeddium | **+10–30%** em cidade cheia: culling por distância de entidade e block entity, leaf culling e toggles de animação e partícula. Também traz neblina e céu. | Incompatível com Embeddium Extra, Sodium Extras e Cubes Without Borders (nenhum está no pack). Convive com o Entity Culling (método diferente). Testar o menu com o Sodium Options API. Deixar "Fast Chests" **desligado** por causa do Lootr. Ver a tecla de zoom contra o TaCZ. |
| [BadOptimizations](https://www.curseforge.com/minecraft/mc-mods/badoptimizations) · [Modrinth](https://modrinth.com/mod/badoptimizations) | 3.0.1, `BadOptimizations-3.0.1-1.20.1.jar` (949555 / 9858836) | cliente | — | +3–8% no tick do cliente (lightmap em cache, cor do céu, debug) | Nenhum conhecido. |
| [Dynamic FPS](https://www.curseforge.com/minecraft/mc-mods/dynamic-fps) · [Modrinth](https://modrinth.com/mod/dynamic-fps) | 3.11.4, `dynamic-fps-3.11.4+minecraft-1.20.0-forge.jar` (335493 / 7546908) | cliente | Cloth Config (opcional; sem ele a config é por arquivo) | Corta CPU e GPU com o jogo minimizado ou parado | Configurar para não silenciar o som em segundo plano (a horda chega com o jogo minimizado). |
| [AllTheLeaks](https://www.curseforge.com/minecraft/mc-mods/alltheleaks) | 1.1.6, `alltheleaks-1.1.6-1.20.1-forge.jar` (1091339 / 9640602) | ambos | — | Menos vazamento de memória em sessão longa (feito pela equipe do ATM para packs grandes) | Nenhum conhecido. O Memory Leak Fix não tem arquivo 1.20.1 no CF. |
| [Packet Fixer](https://www.curseforge.com/minecraft/mc-mods/packet-fixer) · [Modrinth](https://modrinth.com/mod/packet-fixer) | 3.3.2, `packetfixer-3.3.2-1.18-1.20.4-merged.jar` (689467 / 7872374) | ambos | — | Evita kick por pacote grande (FTB Quests, gun packs do TaCZ, AE2) | Nenhum. Não precisa do Connectivity junto (sobreposição; ele exige Cupboard). |
| [Clumps](https://www.curseforge.com/minecraft/mc-mods/clumps) · [Modrinth](https://modrinth.com/mod/clumps) | 12.0.0.4, `Clumps-forge-1.20.1-12.0.0.4.jar` (256717 / 5278538) | ambos | — | Junta o XP de horda num orbe só: menos entidade e menos lag depois da horda | Nenhum conhecido com Apotheosis. |
| [Let Me Despawn](https://www.curseforge.com/minecraft/mc-mods/let-me-despawn) · [Modrinth](https://modrinth.com/mod/lmd) | 1.26.11.1, `letmedespawn-forge-1.20.1-1.26.11.1.jar` (663477 / 9415973) | ambos (servidor obrigatório) | **Almanac Lib** 1.26.11.1, `almanac-forge-1.20.1-1.26.11.1.jar` (1115285 / 9415971) | Grande em mundo antigo: zumbi que pegou item do chão deixa de ficar para sempre (ele larga o item ao sumir) | Combina com o Improved Mobs (mob pega e equipa item). **Testar:** o Lázaro e os lacaios são persistentes por flag, não por item, e devem continuar. Mobs com name tag continuam. |
| [FastSuite](https://www.curseforge.com/minecraft/mc-mods/fastsuite) · [Modrinth](https://modrinth.com/mod/fastsuite) | 5.1.2, `FastSuite-1.20.1-5.1.2.jar` (475117 / 7527943) | ambos | Placebo (8.6.3 no pack) | Busca de receita mais rápida em todas as máquinas (Create, IE, Mekanism, TFMG) | Usado com KubeJS, Create e Mekanism em packs grandes (ATM9). Testar uma receita KubeJS de cada máquina. |
| [FastWorkbench](https://www.curseforge.com/minecraft/mc-mods/fastworkbench) | 8.0.4 (288885 / 5101229) | ambos | Placebo | Shift-click na bancada sem travar | Testar a recarga da Ammo Box na bancada (receita KubeJS da 26.12.5.0). |
| [FastFurnace](https://www.curseforge.com/minecraft/mc-mods/fastfurnace) | 8.0.2 (299540 / 5181098) | ambos | Placebo | Fornalha sem buscar receita todo tick | Nenhum. |
| [Chunky](https://www.curseforge.com/minecraft/mc-mods/chunky-pregenerator-forge) · [Modrinth](https://modrinth.com/mod/chunky) | 1.3.146, `Chunky-1.3.146.jar` (485681 / 5320028) | ambos (uso no servidor) | — | Pré-gera o Lost Cities: tira o lag de geração de cidade quando se explora | Só roda por comando (`/chunky radius 2000`, `/chunky start`). Parado, não custa nada. |

### 3.2 Opcionais (testar antes)

| Mod | Versão (CF id) | Lado | Dependências | Impacto | Por que só opcional |
|---|---|---|---|---|---|
| [Flerovium](https://www.curseforge.com/minecraft/mc-mods/flerovium) | 1.2.19 (1142875 / 8284677) | cliente | Embeddium | Render de item, entidade e partícula +30–50% (segundo o autor) | Usa backface culling e LOD de item. Pode deixar faces sumidas nos modelos de arma do TaCZ e dos veículos (MTS/Immersive Aircraft). Testar em 1ª e 3ª pessoa e com item no chão. |
| [Particle Core](https://www.curseforge.com/minecraft/mc-mods/particle-core) | 0.3.3 (985426 / 7581036) | cliente | Fzzy Config, Kotlin for Forge | Culling de partícula (tiro, explosão do CBC) | Mais uma lib (Fzzy Config). As partículas do Weather2 usam render próprio e não ganham nada. |
| [Gnetum](https://www.curseforge.com/minecraft/mc-mods/gnetum) | 2.5.2 (1220460 / 9643834) | cliente | — | HUD em várias passadas: ajuda com Xaero, LSO, DayCount e HUD do TaCZ | O HUD pode ficar atrasado (munição, mira). Testar em combate. |
| [Redirected](https://www.curseforge.com/minecraft/mc-mods/redirected) | 2.0.1 (1191845 / 10299792) | ambos | — | Menos alocação de memória | Ganho pequeno. Seguro, mas o pack já tem ModernFix e FerriteCore. |
| [AI Improvements](https://www.curseforge.com/minecraft/mc-mods/ai-improvements) | 0.5.2 (233019 / 4578262) | servidor | — | Menos custo de IA com muitos mobs | Tira goals vanilla (olhar o jogador, olhar em volta). Pode mudar o comportamento que o Mob Senses e o Improved Mobs esperam. Testar uma horda. |
| [Structure Layout Optimizer](https://www.curseforge.com/minecraft/mc-mods/structure-layout-optimizer) | 1.0.12 (1087831 / 9619239) | servidor | Resourceful Config | Geração de jigsaw mais rápida | O Lost Cities não é jigsaw. Ajuda só Structory, Cinch's e Radio Towers. |
| [Remove Reloading Screen](https://www.curseforge.com/minecraft/mc-mods/rrls) | 4.0.6.1 (833233 / 5423270) | cliente | — | F3+T e troca de resource pack em segundo plano | Útil com mais packs. Às vezes briga com tela de loading de mods. |
| [Ksyxis](https://www.curseforge.com/minecraft/mc-mods/ksyxis) | 1.4.6 (537533 / 9102078) | ambos | — | Mundo abre mais rápido | Não carrega os spawn chunks. Qualquer coisa do Create ou do AE2 no spawn para quando ninguém está perto. |
| [Model Gap Fix](https://www.curseforge.com/minecraft/mc-mods/model-gap-fix) | 1.15 (676136 / 5200949) | cliente | — | Visual (tira frestas de item) | Ganho só estético. |

### 3.3 Não recomendados

| Mod | Motivo |
|---|---|
| [Canary](https://www.curseforge.com/minecraft/mc-mods/canary) 0.3.3 (port do Lithium) | Parado desde 02/2024. Mexe em IA, hopper, colisão e POI. Em pack com Create, Mekanism, IE, AE2 e The Hordes o risco de bug sutil não compensa o ganho. É incompatível com o Radium. |
| Radium Reforged 0.12.4 | Mesma linha do Canary, também parado (09/2024). |
| [Saturn](https://www.curseforge.com/minecraft/mc-mods/saturn) 0.1.3 | Parado desde 02/2024. Ganho de memória pequeno e coberto por ModernFix e FerriteCore. |
| Starlight (Forge) 1.1.2 | Desde a 1.20 o motor de luz do vanilla já foi reescrito. O próprio autor não recomenda Starlight na 1.20+. |
| [Distant Horizons](https://www.curseforge.com/minecraft/mc-mods/distant-horizons) 3.4.1 | Bonito, mas pesado em CPU e disco. Os LODs do Lost Cities são gerados à parte. Não combina com horda. |
| ServerCore (Forge) 1.5.2 | Só servidor e dist: não. Mexe em mob cap e distância dinâmica, que brigam com The Hordes e In Control. Pode ser usado no dedicado do dono por fora do pack. |
| Krypton Reno / Krypton Reforged | Otimização de rede com histórico de quebrar mods com pacote customizado. |
| AsyncParticles | Ainda é alpha. |
| Noisiumed / Fast Noise | Otimizam ruído vanilla, mas o terreno da cidade vem do Lost Cities. Fast Noise também é incompatível com anti-xray. |
| Embeddium (Rubidium) Extra | Sobrepõe o Chloride e é incompatível com ele. |

### 3.4 Conflitos conhecidos com o que já está no pack

- **Embeddium × Oculus × Create (Flywheel 1.0):**
  - Embeddium 0.3.31 e Oculus 1.8.0 são as últimas para 1.20.1 e funcionam juntos.
  - O Flywheel 1.0 roda com o Embeddium sem patch.
  - O único problema é o Flywheel desligar o instanciamento com shader, e o Iris & Oculus Flywheel Compat resolve isso.
- **ModernFix × KubeJS:** funcionam juntos com a config padrão, que é a do pack. Não ligar `mixin.perf.dynamic_resources`: ele quebra textura conectada (Fusion) e alguns assets de mod.
- **Canary × Create:** fora da proposta (3.3).
- **Entity Culling × veículos e Weather2:** o Entity Culling ignora entidades com hitbox muito grande (`hitboxLimit` = 50). Se um veículo do MTS ou um avião piscar, pôr o id em `entityWhitelist` do `config/entityculling.json`.
- **Chloride × TaCZ (alcance):**
  - Não ativar culling por distância de **monstros** abaixo da distância de render. O sniper do TaCZ (.338 e .50 BMG) acerta longe, e o zumbi precisa aparecer.
  - Culling por distância só para block entities (48–64 blocos) e entidades decorativas (moldura, armor stand e pintura, 32–48).
  - Whitelist `create:all` para as contraptions não sumirem.

### 3.5 Ajustes de config propostos

**`config/defaultoptions/options.txt`** (só vale na primeira abertura):
```
renderDistance:10
simulationDistance:8
graphicsMode:1
entityDistanceScaling:1.0
biomeBlendRadius:1
maxFps:120
```
- **Fancy:** é preciso para o Better Leaves aparecer em 3D.
- **Distância de render:** 10 chunks é um meio-termo para Create e Lost Cities com 8 GB.
- **Distância de entidade:** fica 1.0 por causa do alcance das armas.

**Chloride** (`config/` do Chloride, gerado na 1ª abertura; o nome exato do arquivo deve ser conferido):
- **Distância:**
  - Culling de block entities: 64 blocos.
  - Entidades decorativas: 48.
  - Monstros: sem culling.
  - Whitelist: `create:all`, `lootr:all` e `tacz:all`.
- **Leaves culling:** nível médio.
- **Fast Chests:** desligado.

**Flywheel** (`config/flywheel-client.toml`, gerado pelo Create 6):
- **`backend`:** deixar no padrão, que escolhe indirect ou instancing pela GPU.
- **`limitUpdates`:** `true`.
- **PC fraco ou vídeo integrado:** se bugar, orientar no FAQ a trocar para `flywheel:instancing`.
- Os nomes das chaves devem ser conferidos no arquivo gerado antes de pôr no pack.

**Oculus** (`config/oculus.properties`): `enableShaders=false` e `shaderPack=MakeUp-UltraFast-9.6b.zip`. Assim, quem ligar já começa pelo leve.

**Dynamic FPS:** FPS em segundo plano 15, sem cortar o som.

**Servidor** (`server.properties` do dedicado; não vai no pack):
- `view-distance=8` e `simulation-distance=6`.
- `entity-broadcast-range-percentage=100`, de novo por causa das armas.
- Pré-gerar com o Chunky um raio de 2000 blocos em volta do spawn antes de abrir para jogadores.

**Memória:**
- **Manifest:** pôr `"recommendedRam": 8192` dentro de `minecraft` no `manifest.json`. Pode ser uma opção nova no `scripts/cf_manifest.py`, já que o packwiz não gera esse campo. O app do CF usa esse valor como sugestão de RAM.
- **Descrição:** 8 GB recomendado, 6 GB mínimo e **10 GB com shader pesado + Fresh Animations**. Não passar de 12 GB, porque mais heap só aumenta a pausa do GC.
- **Servidor:** 6–8 GB, com as flags de G1 do Aikar (`-XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200 -XX:+UnlockExperimentalVMOptions -XX:+DisableExplicitGC -XX:+AlwaysPreTouch -XX:G1NewSizePercent=30 -XX:G1MaxNewSizePercent=40 -XX:G1HeapRegionSize=8M -XX:G1ReservePercent=20 -XX:InitiatingHeapOccupancyPercent=15`).

## 4. Lista recomendada e total

### Mods novos recomendados (14)

| # | Categoria | Mod | Versão | Lado |
|---|---|---|---|---|
| 1 | Desempenho (cliente) | Chloride | FORGE-mc1.20.1-v2.0.3 | cliente |
| 2 | Desempenho (cliente) | BadOptimizations | 3.0.1 | cliente |
| 3 | Desempenho (cliente) | Dynamic FPS | 3.11.4 | cliente |
| 4 | Desempenho (memória) | AllTheLeaks | 1.1.6 | ambos |
| 5 | Desempenho (rede) | Packet Fixer | 3.3.2 | ambos |
| 6 | Desempenho (entidades) | Clumps | 12.0.0.4 | ambos |
| 7 | Desempenho (entidades) | Let Me Despawn | 1.26.11.1 | ambos |
| 8 | Biblioteca | Almanac Lib (dependência do 7) | 1.26.11.1 | ambos |
| 9 | Desempenho (receitas) | FastSuite | 5.1.2 | ambos |
| 10 | Desempenho (receitas) | FastWorkbench | 8.0.4 | ambos |
| 11 | Desempenho (receitas) | FastFurnace | 8.0.2 | ambos |
| 12 | Desempenho (servidor) | Chunky | 1.3.146 | ambos |
| 13 | Visual | Fusion (Connected Textures) | 1.3.18 | cliente |
| 14 | Visual / shaders | Iris & Oculus Flywheel Compat | 2.0.3 | cliente |

**Mods: 111 → 125.**

### Resource packs (1 → 8)

1. Ashen 16x
2. Realistic Woods 1.1
3. Motschen's Better Leaves 9.6
4. Fusion Connected Glass 1.0.1
5. Fusion Connected Blocks 1.1.0
6. Fusion Block Transitions 1.0.3
7. Mekanism CTM w/ Fusion [Forge] 1.1
8. Tissou's Zombie Pack 2.7 (já está no pack; continua no topo)

### Shader packs (0 → 2, desligados)

MakeUp Ultra Fast 9.6b (leve) e Complementary Unbound r5.10.1 (pesado).

### Pacotes opcionais, se o dono quiser

| Pacote | O que entra | Mods a mais |
|---|---|---|
| Zumbis animados | EMF + Fresh Animations (RP) | +1 → 126 |
| Efeitos de tela | EnhancedVisuals | +1 |
| Partículas leves | Falling Leaves + Visuality: Reforged | +2 |
| Mais FPS, com teste do TaCZ | Flerovium | +1 |

Com todos os opcionais: **130 mods**.

## 5. Como testar depois da aprovação

Sem abrir o cliente do dono.

1. Adicionar com `packwiz cf add` numa branch própria, depois que o outro worker liberar a `feature/boss-final`.
2. **Mods de servidor:** subir o servidor de teste (`scripts/start_test_server.sh`) numa porta livre. Conferir boot sem erro de mixin e `/spark profiler --timeout 120 --save-to-file` durante uma horda forçada.
3. **No cliente (quando o dono puder), conferir:**
   - Menu de vídeo do Chloride com o Options API.
   - Fusion no vidro do Lost Cities e nos multiblocos do Mekanism.
   - Better Leaves na floresta.
   - Tissou's no topo.
   - Shader MakeUp e depois Unbound perto de uma base de Create (com e sem o Flywheel Compat).
   - Mira do TaCZ com shader.
   - Nuvens e tornado do Weather2 com shader.
4. **Let Me Despawn:** conferir que o Lázaro e os lacaios não somem e que zumbi com item some.
