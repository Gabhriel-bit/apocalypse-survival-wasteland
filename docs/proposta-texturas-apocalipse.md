# Proposta: texturas com cara de apocalipse, não medieval (26.12.6.0)

Pedido do dono: "as texturas estão mais para o tema medieval do que apocalíptico, configure outra opção de texturas".

Isto é só proposta: nada foi mudado em `pack/` e não houve commit. Base: `origin/main` (35ff35d, 26.12.5.0).

**Imagens** (fora do git), em `dist/preview-texturas-apocalipse/`:
- `01_texturas_lado_a_lado.png`: 16 blocos de cada pack, com as texturas reais tiradas dos zips.
- `02_fachada_mockup.png`: a mesma parede (tijolo, concreto, vidro, grade, porta de ferro) desenhada com cada pack.
- `03_gui_inventario.png`: o inventário em cada pack.
- `pagina_<opção>_<pack>_N`: prints das páginas do CurseForge. São imagens dos autores e quase sempre usam shader.

As pranchas não têm shader nem luz e servem só para comparar textura.

## Resumo para o dono

**A cara medieval vem do Ashen 16x.** O próprio pack se descreve como *"A 16px, medieval-fantasy take on Minecraft"*. Ele troca 98% dos blocos e a GUI inteira (moldura de pedra entalhada), além de itens, portas e madeira.

**Os outros 8 não são medievais:**
- Realistic Woods, Better Leaves, os 3 packs do Fusion e o Mekanism CTM são neutros.
- O "Ambiente" (grama seca) e o Tissou's já são do tema.

**Recomendação: Opção A, "Cidade morta".**
- **LAST DAYS 32x** no lugar do Ashen. É o único pack completo com tema pós-apocalíptico: concreto vira chapa rebitada, o vidro ganha tela de arame, a madeira fica escura e podre e a pedra fica suja.
- **Apocalypse Gui** no lugar da GUI de pedra: concreto manchado de sangue e musgo. Ela cobre o vanilla, o TaCZ, o Legendary Survival e o Sophisticated.
- **Perfil do Complementary ajustado:** mais neblina e mais perto, céu e nuvens cor de fumaça, cores mais lavadas.
- **Desempenho:** praticamente o mesmo de hoje (−0 a −5% por ser 32x).

**Alternativas:**
- **B, a mais leve:** tira só o Ashen e põe o Stay True, um 16x quase vanilla. O clima vem do shader (poeira gerada e normais) e do Ambiente.
- **C, a mais pesada e realista:** RealSource 64x com PBR e POM. Fica realista, mas "limpo"; a sujeira vem do shader. Custa −15 a −30% de FPS a mais.

## 1. O que é medieval no conjunto atual

| Pack (ordem atual, do topo) | Cara | Fica? |
|---|---|---|
| Tissou's Zombie Pack 2.7 | apocalipse (zumbis) | fica em todas as opções, sempre no topo |
| Apocalypse Survival - Ambiente (grama e folha secas) | apocalipse | fica em todas |
| [Forge] Mekanism CTM-Fusion 1.1 | neutro (só Mekanism) | fica em todas |
| Fusion Block Transitions 1.0.3 | neutro, estilo vanilla | fica na B. Sai na A e na C, porque desenha grama e areia vanilla por cima do pack base. |
| Fusion Connected Blocks 1.1.0 | neutro, estilo vanilla | fica na B. Sai na A e na C, porque troca andesito polido, estante etc. por versões vanilla limpas. |
| Fusion Connected Glass 1.0.1 | neutro, vidro vanilla limpo | fica na B. Sai na A e na C, porque apaga o vidro sujo e telado do pack base. |
| Better Leaves 9.6 | neutro (folha 3D) | fica, mas na A e na C vai para **baixo** do pack base. A folha 3D continua e a cor da folha passa a ser a do pack. |
| Realistic Woods 1.1 | realista, neutro | fica na B. Sai na A e na C, porque o pack base já cobre os troncos. |
| **Ashen 16x** | **medieval-fantasia** (blocos, GUI, itens, portas) | **sai em todas** |

## 2. Pesquisa: packs 1.20.1 com tema pós-apocalíptico, urbano ou realista

Busca no CurseForge e no Modrinth por: post apocalyptic, apocalypse, ruins, urban, decay, grunge, gritty, dirty, wasteland, fallout, dark, horror, realistic, PBR e outros termos. Os dados vêm da API em 24/12/2026.

**O CurseForge não tem um pack de blocos pós-apocalíptico completo feito para 1.20.1.** O mais perto é o LAST DAYS. Os outros resultados se dividem assim:
- **Packs de mod:** Undead Revamped, Fallout armor.
- **Packs de GUI:** Apocalypse Gui, Fancy Hotbar.
- **Packs de som.**
- **Packs realistas "limpos".**

| Pack | Res. | 1.20.1 | Cobertura dos blocos vanilla | Licença / modpack | Resultado |
|---|---|---|---|---|---|
| [LAST DAYS](https://www.curseforge.com/minecraft/texture-packs/last-days) (53922 / arquivo 4629817 `LAST_DAYS_1_19_X.zip`, 34 MB) | 32x | arquivo de 1.19 (pack_format 9); carrega na 1.20.1 com o aviso "feito para versão antiga" | 88% (825 de 928) | CC BY-NC-SA, dist: sim | **base da A** |
| [Apocalypse Gui](https://www.curseforge.com/minecraft/texture-packs/apocalypse-gui) (1283450 / 9314208, 6 MB) | 16x | sim | GUI vanilla + TaCZ, LSO, Sophisticated, Curios, Inventory HUD | ARR. O autor proíbe redistribuir o arquivo, mas como dependência do CF pode. dist: não. | **GUI da A** (e opcional na B e na C) |
| [Stay True](https://www.curseforge.com/minecraft/texture-packs/stay-true) (353554 / 4624707, 2 MB) | 16x | sim | 40% (o resto fica vanilla) | Autor permite em modpack, dist: sim | **base da B** |
| [RealSource REALISTIC JAVA](https://www.curseforge.com/minecraft/texture-packs/realsource-realistic-java-pack) LOW (1240402 / 10122930, 20 MB) | 64x | sim | 79% | dist: sim | **base da C** |
| [Patrix 32x](https://www.curseforge.com/minecraft/texture-packs/patrix-32x) basic | 32x | sim | 90% | dist: sim | **descartado.** A pedra sem Continuity mostra a textura-aviso "ENABLE CONNECT TEXTURE" (ver prancha 01). O Continuity não roda no nosso Forge sem a camada Fabric. |
| [Prime's HD Free](https://www.curseforge.com/minecraft/texture-packs/primes-hd-textures) | 32x | sim (2023) | 53% | dist: sim | descartado: é vanilla em HD, sem tema |
| [PrettyRealistic Free](https://www.curseforge.com/minecraft/texture-packs/prettyrealistic-pbr) | 32x | sim | 55% ("~50% pronto", diz o autor) | dist: sim | descartado: incompleto, mistura com vanilla |
| URBAN 128x+ / Optimum Realism 64x+ | 128x+ | sim | — | dist: não / parte paga | descartado: pesado demais para Create + hordas |
| Penumbra (grunge), Parallax PBR, Seraphic PBR | 16–64x | — | — | ARR, **só no Modrinth** | descartados: o CF não aceita e a licença não deixa embutir |
| Dark Atmosphere and Dreadful Skies | — | sim | só céu e névoa | dist: não | descartado: exige o mod Polytone, e com shader ligado o Complementary manda no céu |
| Fancy Hotbar: Apocalypse style | — | sim | hotbar | dist: não | descartado: exige o mod Fancy Hotbar |

### Detalhes do LAST DAYS

O que muda:
- **Blocos:** troca concreto (vira chapa rebitada), vidro (com tela de arame), madeira, pedra e terra.
- **Mobs:** 518 texturas, entre aldeões, cavalos, gatos e outros.
- **Sons:** 542 arquivos, incluindo música do jogo e sons de mobs.
- **Idioma:** acrescenta um idioma próprio (`en_ld`), sem mexer no pt_br.

Como convive com o resto:
- **Tissou's:** fica acima e continua mandando nos zumbis (textura e som).
- **Recursos de OptiFine:** CTM e texturas aleatórias de blocos não funcionam no Forge. Ele continua bonito sem eles, como mostram as pranchas.
- **Blocos novos da 1.20:** bambu, cerejeira e mangue ficam vanilla.
- **GUI:** ele traz uma tela verde de terminal, estilo Pip-Boy. Ela esconde a grade dos slots do inventário, por isso a A põe a Apocalypse Gui por cima.

### Compatibilidade das três bases com o pack

| | LAST DAYS (A) | Stay True (B) | RealSource (C) |
|---|---|---|---|
| Lost Cities (prédios vanilla) | **muda a cidade inteira**: tijolo, concreto, vidro e grade com cara de ruína | quase vanilla | realista e limpo |
| Create, IE, Mekanism, TaCZ, Doomsday, MTS | não mexe (textura própria dos mods) | idem | idem |
| Complementary (Oculus) | Integrated PBR+ (o padrão) | Integrated PBR+ com "Coated Textures" (poeira) e "Generated Normals" | **labPBR** (`RP_MODE=3`) + POM: normal e specular do pack |
| MakeUp Ultra Fast | ok | ok | ok (sem PBR) |
| Weather2 | ok | ok | ok |
| Fusion (Mekanism CTM) | ok | ok | ok |

## 3. Ajuste do shader (perfil `ComplementaryUnbound_r5.10.1.zip.txt`)

Hoje o perfil já tem algumas coisas boas: nuvens cinza, chuva pesada, sem arco-íris e água turva.

Ele também tem dois valores ao contrário do que o tema pede:
- **`ATM_FOG_MULT=0.80`:** está **abaixo** do padrão do shader (0.95). Ou seja, hoje há menos neblina que o normal.
- **`T_SATURATION`:** a saturação ainda está alta para um mundo morto.

Proposta "céu poluído", usando só opções que existem no r5.10.1 (conferidas no `common.glsl` do shader):

| Opção | Hoje | Proposta | Efeito |
|---|---|---|---|
| `ATM_FOG_MULT` | 0.80 | **0.95** (máximo) | mais neblina de altitude |
| `ATM_FOG_DISTANCE` | 70 | **45** | a neblina começa mais perto: cidade sumindo na fumaça |
| `T_SATURATION` / `T_VIBRANCE` | 0.80 / 0.85 | **0.65 / 0.70** | cor lavada |
| `ATM_NOON_R/G/B` | 0.95 / 0.90 / 0.90 | **1.10 / 0.95 / 0.75** | céu de meio-dia amarelado, de poeira e fumaça |
| `ATM_MORNING_R/G/B` | 1.00 / 0.90 / 0.75 | **1.10 / 0.85 / 0.60** | nascer do sol cor de ferrugem |
| `CLOUD_R/G/B` | 75 / 75 / 80 | **85 / 80 / 65** | nuvem cinza-marrom de fuligem |
| `LIGHT_NOON_I` | 0.85 | **0.80** | sol mais fraco atrás da poluição |
| `RAIN_PUDDLES` | 0 | **1** (poças na chuva) | rua molhada. Custo baixo a médio; usa os reflexos, que já estão ligados. |
| `COATED_TEXTURES` + `COATED_TEXTURE_MULT=140` | off | **só na B** | o shader gera poeira por cima das texturas. Na A não precisa: o LAST DAYS já é sujo. |
| `GENERATED_NORMALS` | off | **só na B** | relevo gerado nas texturas 16x |
| `RP_MODE` | 1 | **3 só na C** | lê o PBR do RealSource |
| `LIGHTSHAFT_SMOKE` | off | **opcional na C** | fumaça volumétrica nos raios de sol. O shader avisa que pesa muito. |

O MakeUp Ultra Fast (alternativa leve) não muda.

## 4. As três opções

A ordem vai do **topo** (maior prioridade) para baixo. No `options.txt` a lista fica invertida: o último é o topo.

### Opção A: "Cidade morta" (recomendada)

| # | Pack | Situação |
|---|---|---|
| 1 | Tissou's Zombie Pack 2.7 | fica |
| 2 | Apocalypse Survival - Ambiente | fica |
| 3 | **Apocalypse Gui** 1.0.0 | **entra** |
| 4 | [Forge] Mekanism CTM-Fusion 1.1 | fica |
| 5 | **LAST DAYS 32x** | **entra** (no lugar do Ashen) |
| 6 | Better Leaves 9.6 | fica, abaixo do LAST DAYS |

- **Saem:** Ashen 16x, Realistic Woods, Fusion Connected Glass, Fusion Connected Blocks e Fusion Block Transitions.
- **Resource packs:** 9 → 6. Mods: sem mudança (o mod Fusion fica por causa do Mekanism CTM).
- **Shader:** perfil "céu poluído" da seção 3, sem Coated e sem Generated Normals.
- **Desempenho:**
  - Blocos em 32x usam ~4× a VRAM do atlas de blocos (+100 a 200 MB de VRAM). Em FPS, −0 a −5%.
  - Sair 3 packs do Fusion compensa um pouco. A RAM recomendada continua 8 GB.
- **Riscos:**
  - O arquivo do LAST DAYS é de 1.19. O `options.txt` precisa dele também em `incompatibleResourcePacks`, senão o Minecraft o tira da lista na primeira abertura.
  - É preciso conferir se o `packwiz cf add` aceita o arquivo de 1.19 e se o CurseForge aceita no manifest. Se não aceitar, o plano B é a Opção B: a licença CC BY-NC-SA até permitiria embutir com crédito, mas o "NC" num pack com recompensas do CF é discutível, e eu não faria.
  - O LAST DAYS troca músicas e sons de mobs. Os zumbis continuam do Tissou's. Se o dono não gostar das músicas, dá para desligar com um pack nosso de poucos KB que restaura os `sounds.json`.
  - Better Leaves abaixo dele: conferir no jogo se a folha 3D continua.

### Opção B: "Vanilla gasto" (mais leve)

| # | Pack | Situação |
|---|---|---|
| 1 | Tissou's Zombie Pack 2.7 | fica |
| 2 | Apocalypse Survival - Ambiente | fica |
| 3 | Apocalypse Gui 1.0.0 | **entra** (opcional; tira a GUI medieval sem custo) |
| 4 | [Forge] Mekanism CTM-Fusion 1.1 | fica |
| 5 | Fusion Block Transitions / Connected Blocks / Connected Glass | ficam |
| 6 | Better Leaves 9.6 | fica |
| 7 | Realistic Woods 1.1 | fica |
| 8 | **Stay True 16x** | **entra** (no lugar do Ashen) |

- **Sai:** Ashen 16x. Resource packs: 9 → 9 (ou 8 sem a Apocalypse Gui).
- **Shader:** perfil da seção 3 **com** Coated Textures (poeira) e Generated Normals.
- **Desempenho:** igual ou melhor que hoje. O Stay True tem 2 MB, em 16x. Coated e Generated Normals custam −3 a −5% com o shader ligado.
- **Ponto fraco:** a textura em si fica "vanilla bonito". O tema vem do shader, das cores secas e do Tissou's. Com o shader desligado, o mundo parece vanilla.

### Opção C: "Realista sujo" (mais pesada)

| # | Pack | Situação |
|---|---|---|
| 1 | Tissou's Zombie Pack 2.7 | fica |
| 2 | Apocalypse Survival - Ambiente | fica |
| 3 | Apocalypse Gui 1.0.0 | **entra** |
| 4 | [Forge] Mekanism CTM-Fusion 1.1 | fica |
| 5 | **RealSource REALISTIC JAVA 3.7 LOW (64x)** | **entra** (no lugar do Ashen) |
| 6 | Better Leaves 9.6 | fica, abaixo |

- **Saem:** Ashen, Realistic Woods e os 3 Fusion de blocos. Resource packs: 9 → 6.
- **Shader:** perfil da seção 3 + `RP_MODE=3` (labPBR), POM ligado (padrão) e, se quiser, `LIGHTSHAFT_SMOKE`.
- **Desempenho:**
  - O 64x com POM e PBR custa −15 a −30% de FPS **a mais**, e −40% ou mais com a fumaça volumétrica.
  - Usa +300 a 500 MB de VRAM. Recomendar 10 GB de RAM e GPU dedicada de 6 GB ou mais.
  - Com o shader desligado, o 64x continua pesando na memória.
- **Ponto fraco:** é realista, mas "novo e limpo". Tijolo, concreto e madeira parecem de construção recente, e a ruína fica por conta do shader e do Lost Cities.

### Comparação rápida

| | Atual | **A (recomendada)** | B (leve) | C (pesada) |
|---|---|---|---|---|
| Cara | medieval-fantasia | **ruína pós-apocalíptica** | vanilla gasto (o shader faz o clima) | realista limpo + shader sujo |
| Base | Ashen 16x | LAST DAYS 32x | Stay True 16x | RealSource 64x PBR |
| GUI | pedra entalhada | concreto, sangue e musgo | concreto, sangue e musgo (opcional) | concreto, sangue e musgo |
| Resource packs ativos | 9 | 6 | 9 | 6 |
| FPS vs hoje (estimado) | — | −0 a −5% | 0 a −5% | −15 a −30% (ou pior com fumaça) |
| RAM recomendada | 8 GB | 8 GB | 8 GB | 10 GB |
| Risco | — | arquivo 1.19 (aviso de versão, `incompatibleResourcePacks`) | nenhum | GPU fraca sofre |

## 5. Etapa 2 (depois da aprovação)

1. Criar `release/26.12.6.0` a partir da `main`, se não existir. Depois criar `feature/texturas-apocalipse` a partir dela.
2. Usar `packwiz cf add` / `remove` nos resource packs da opção escolhida. Atualizar `defaultoptions/options.txt`: `resourcePacks` e, na A, `incompatibleResourcePacks`.
3. Atualizar o perfil do Complementary.
4. Atualizar o changelog e a descrição do CF. Avisar quem já joga: o defaultoptions só vale na primeira abertura, e os outros trocam os packs em Opções → Pacotes de recursos.
5. Gerar o zip de teste em `dist/`. Testar no servidor de teste: boot e quests, sem cliente.
6. Abrir o PR para `release/26.12.6.0`. Nada vai para o CurseForge.

O script das pranchas vai para `scripts/preview_texturas_apocalipse.py` junto com a implementação.
