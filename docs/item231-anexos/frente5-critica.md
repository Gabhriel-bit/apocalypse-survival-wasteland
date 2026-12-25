# Frente 5: crítica da pesquisa de texturas "militar moderno"

Data: 24/12/2026. Crítico independente. O repositório foi só lido.

## Como verifiquei

**Arquivos baixados por mim** do CDN do CurseForge, numa pasta temporária vazia (`%TEMP%\f5crit_dl`):
- LAST DAYS 4629817 e Apocalypse Gui 9314208. O sha1 confere com os `.pw.toml` do outro worker.
- MegaPack 5199440, CMG 10496276, Tactical PDA 6678146 e TZP Modded 6948564.
- FancyMenu 10203511, Drippy 10238412, lrarmor 7343690 e Modern Mayhem 8940421.
- Para comparar: Lootr 0.7.36.95, AE2 15.4.12 e FTB Quests 2001.4.22, que são os do pack. Também o `1.20.1.jar` vanilla da instalação local.

**Fontes consultadas:**
- **Arquivos e IDs do CF:** api.cfwidget.com.
- **`allowModDistribution`:** api.curse.tools (`/v1/mods/<id>`). Ela devolve o objeto oficial do CF e resolve o item "não verificado" da pesquisa.
- **Modrinth:** API v2.
- **Páginas do CF** (WebFetch): LAST DAYS, Apocalypse Gui e MegaPack.

**Branch do outro worker** (`feature/texturas-apocalipse`, commits 369d5b0 e 17196cd):
- `options.txt` = `resourcePacks:[…,"file/Better-Leaves-9.6.zip","file/LAST_DAYS_1_19_X.zip","file/[Forge] Mekanism CTM-Fusion 1.1.zip","file/Apocalypse gui 1.20.1 1.0.0.zip","file/Apocalypse Survival - Ambiente","file/TZP_1.20.1_2.7.zip"]`.
- `incompatibleResourcePacks:["file/LAST_DAYS_1_19_X.zip"]`.
- Bate com o que a pesquisa descreve.

## Tabela de vereditos

| Item | Verificado | Veredito |
|---|---|---|
| **LAST DAYS 32x** (CF 53922, arquivo 4629817) | `LAST_DAYS_1_19_X.zip`, 07/07/2023, **beta**, só 1.19–1.19.4, `pack_format` 9. **allowModDistribution = true**. O `LICENSE.txt` diz CC BY-NC-SA 4.0, mas a barra do CF diz **CC BY-NC 3.0**. 4843 arquivos. Namespaces `minecraft`, `realms` e `lore` (um .docx de 1,6 MB). | **APROVADO COM RESSALVA** (é a Opção A, só avaliada). Como dependência do CF não há redistribuição, então o NC/SA não pesa. **Ressalvas:** logo do menu quebrado no 1.20.1 (ver Correções); baús do Lootr fora do estilo; fonte mista com acentos. |
| **Apocalypse Gui** (CF 1283450, arquivo 9314208) | Título "[DISCONTINUED]". 1.0.0 de 24/10/2026, release, `pack_format` 15. **ARR, allowModDistribution = false.** Core shaders `rendertype_text.fsh` e `rendertype_text_intensity.fsh` conferidos. | **APROVADO COM RESSALVA.** Só pode ir como dependência do CF (nunca em overrides). Launchers fora do app do CF exigem download manual. **Testar** a legibilidade nas GUIs claras de mod. Risco de o autor apagar o projeto descontinuado. |
| **Our Last Days MegaPack** (CF 253075, arquivo 5199440) | `LAST_DAYS_1_20_1.zip`, 21/03/2024, release, só 1.20.1, `pack_format` 15. allowModDistribution = true. Cobre **AE2** (392 PNGs, todos existem no AE2 15.4.12 com mesma proporção), **Lootr** (chest, chest_opened, barris, shulker; falta `chest_trapped`), **Mekanism** (25 blocos de metal e minério) e **Create** (7: zinco, industrial iron, dark metal). | **APROVADO COM RESSALVA.** Tecnicamente melhor que o arquivo 1.19. **Mas** a página admite que o autor "did not originally make the pack" e "not endorsed by the original author". Ele publica como "Public Domain" um derivado de obra CC BY-NC(-SA), o que a licença não permite. Há risco de remoção (DMCA), e aí o manifest quebra. O logo ("OURLAST") também não segue o layout 1.20. |
| **CMG: Parade Protocol** (CF 1262216) | **Arquivo 10496276 `CMGPP-2.0.2-forge-C6.zip`**, 21/12/2026, 1.20.1, `pack_format` 15, MIT, allowModDistribution = true. Cobre do nosso pack: `create` (707), `createaddition`, `createbigcannons`, `create_enchantment_industry`, `create_dragons_plus` e `sliceanddice`. Não cobre `tfmg`, IE nem Mekanism. Mexe em 18 arquivos `minecraft` (alavanca, pistão, tocha de redstone, atril, comparador, repetidor). | **APROVADO.** Por cima do LAST DAYS. |
| **Tactical PDA** (CF 1291187, arquivo 6678146) | v1.3, 21/06/2025, formatos 6 a 26, allowModDistribution = true. Termos: *"You are allowed to include this resource pack in a mod pack or server"*, sem redistribuir. Só namespace `ftbquests`: troca `models/item/book.json` (modelo 3D do Blockbench) e `textures/item/book.png`, que **existem no FTB Quests 2001.4.22**. | **APROVADO COM RESSALVA.** Serve para o livro do FTB Quests. A animação funciona (vanilla `.mcmeta`), mas o **brilho emissivo não**, porque usa `optifine/emissive.properties` e CIT em item, que o ETF não lê. Também traz um `lang/en_us.json` que renomeia o livro para "PDA", só em inglês. |
| **TZP Modded Zombies** (CF 1272792, arquivo 6948564) | v7, 31/08/2025, 1.19.2 e 1.20.1. **allowModDistribution = false.** Do nosso pack cobre `mutantmonsters` (Mutant Zombie 2..5, ETF random), `rottencreatures` (todos os zumbis) e `minecraft` (cavalo zumbi). O resto é de mods que não temos. | **APROVADO COM RESSALVA.** Só como dependência do CF. Usa o sufixo emissivo `_emissive`, enquanto TZP e LAST DAYS usam `_e`, e o `minecraft/optifine/emissive.properties` do TZP 2.7, que fica por cima, ganha. **Testar** se os olhos brilhantes do cavalo zumbi e do Mutant aparecem. |
| **FancyMenu** (CF 367706, arquivo 10203511) | 3.11.2, 10/12/2026, Forge 1.20.1, 38,1 MB, DSMSL v3.1, allowModDistribution = true. No `mods.toml`: **Konkrete ≥1.6.1 obrigatória** e **Melody ≥1.0.0 obrigatória (CLIENT)**. Konkrete: CF 410295, arquivo **5028413** `konkrete_forge_1.8.0_MC_1.20-1.20.1.jar`. Melody: CF **938643**, arquivo **5109692** `melody_forge_1.0.3_MC_1.20.1-1.20.4.jar` (MIT). Ambas allowModDistribution = true e são as últimas para Forge 1.20.1. | **APROVADO** (opcional). Lado cliente. |
| **Drippy Loading Screen** (CF 511770, arquivo 10238412) | 3.2.1, 12/12/2026. Exige **FancyMenu ≥3.11.1** e Konkrete; o Melody vem por tabela. DSMSL v3.1, allowModDistribution = true. No Modrinth, `server_side = unsupported`. | **APROVADO** (opcional). Só cliente. Não troca a janela inicial do Forge. |
| **LesRaisins Armor** (CF 1021131, arquivo 7343690) | 0.1.4.4, 17/12/2025, Forge 1.20.1, ARR, allowModDistribution = true. Exige **GeckoLib ≥4.4.4**, que **não está no pack** (CF 388172, arquivo 9842853 4.8.6, MIT, dist true). Epic Fight é opcional. Sem entidades, worldgen ou loot. **62 receitas shaped** com itens vanilla. | **APROVADO COM RESSALVA.** A armadura **não é decorativa**: os valores ficam em `data/lrarmor/armor_data/*.json`. Exemplo: o conjunto Defender soma 24 de armadura, acima da netherite (20), e tem bônus de conjunto com 4 peças. Antes de entrar, é obrigatório sobrescrever esses JSONs (dá para fazer pelo `kubejs/data`) e tirar ou travar as 62 receitas por tier. |
| **[MM] Modern Mayhem** (CF 1328893, arquivo 8940421) | 2.0.1, 21/09/2026, Forge/NeoForge 1.20.1, allowModDistribution = true. Licença "TKG112 Mod License 1.0" no Modrinth e "All Rights Reserved" no `mods.toml`. Exige **Curios ≥5.9.1** (o pack tem 5.14.1) e **GeckoLib ≥4.4.9**. TaCZ, Chloride e Entity Culling são opcionais. Sem worldgen nem spawn. **Só 3 receitas** (fósforo): o resto só sai de loot ou do criativo. | **APROVADO COM RESSALVA.** Bom para loot raro. **Exige balanceamento** (ver Riscos): plate carrier no slot Curios `body` com proteção 7, que **soma** com o peitoral; mochilas de até 27 slots; e um sistema "True Darkness" próprio que mexe no lightmap. O visor noturno e o térmico usam post-shader vanilla (`assets/mm/shaders/post/night-vision.json`): **testar com o Oculus**. |
| Tarkovchanin GUI | Só no Modrinth (busca "tarkov" no CF não acha). ARR na etiqueta, mas o Q&A do autor permite editar e republicar com crédito. Sons **tirados do EFT** e mira removida. | **REJEITADO** pelo conteúdo de terceiros (Battlestate) e por não estar no CF. A mira removida também atrapalha com o TaCZ. |
| Presence Footsteps: EFT | Só no Modrinth, v1 (1.20 a 1.20.5). Depende do Presence Footsteps do Fabric (o pack usa o port Forge). O autor: *"Every sound is taken directly from … Escape From Tarkov … I do not own any of these sounds."* | **REJEITADO** (direitos e fora do CF). A pesquisa só citou na lista de fontes, sem avaliar. |
| Superb Warfare | CF 1218165, arquivo 9019882 0.8.9.2, allowModDistribution = true, GPL-3.0. | **REJEITADO.** Correto: é um sistema de armas e veículos paralelo ao TaCZ. |
| [TaCZ] ZeroContact | **Está no CF:** 1581744, arquivos 8285706 e 9485928 para Forge 1.20.1, allowModDistribution = true. GPL-3.0, beta. | **REJEITADO.** Correto pelo motivo técnico: troca o cálculo bala × armadura do TaCZ e põe em risco o Apotheosis Modern Ragnarok. Mas a afirmação "não aparece no CF" está errada. |
| Urban Decay RP | Modrinth v6 (16/06/2026), ARR, 456 downloads, README em japonês ("x12 blocos"). O zip real tem **128 texturas de bloco**. O `font/default.json` tem `"chars": []`. | **REJEITADO** (só Modrinth, ARR, amador). |
| Wasteland Armor, Dark Tech UI, Fallout Jade Theme, Fracture Point, Pack Engine, Recon Omega, Marbled's, Military Armors, Stay True | IDs e arquivos conferem no CF. Dist: Wasteland false, os outros true. | Sem objeção às avaliações da pesquisa. Não aprofundei conteúdo nem gamerules. |
| **Sugestão do crítico: config do Lootr `vanilla_textures`** | Existe no Lootr 0.7.36 (`ConfigManager`): *"set to true to use vanilla textures instead of Lootr special textures. Note: this will prevent previously opened chests from rendering differently"*. | **Opcional.** Com ela ligada, os baús de loot do Lost Cities usam a textura vanilla, que vira a do LAST DAYS, sem precisar da MegaPack. A perda é o aviso visual de "já aberto". |
| **Sugestão do crítico: logo próprio no "Ambiente"** | Vanilla 1.20.1: `gui/title/minecraft.png` = 1024×256 (layout 256×64) e `edition.png` = 512×64. | **Recomendado**, mais simples que o FancyMenu. Um `minecraft.png` 1024×256 com o nosso logo no pack Ambiente, que está acima do LAST DAYS. |

## Correções à pesquisa

### Arte do menu, texturas e GUI

1. **O logo do LAST DAYS não aparece como "LAST DAYS em verde": aparece achatado.**
   - **Como o arquivo é:** o `minecraft.png` do zip tem 1024×1024 e usa o layout da 1.19 (duas metades: "LAST" e "DAYS", além de "MINECRAFT" e "REALMS" mais abaixo).
   - **Como a 1.20.1 lê:** usa uma faixa única, com textura de 256×64 e região de 256×44. Prova: o vanilla tem 1024×256.
   - **Resultado:** o menu desenha os 68,75% de cima da imagem espremidos em 256×44, com LAST, DAYS e MINECRAFT empilhados e deformados.
   - **MegaPack:** o logo dela ("OURLAST", também 1024×1024) tem o mesmo problema.
   - **Conserto:** logo próprio no Ambiente (ver as sugestões).
   - **Outro arquivo trocado:** o LAST DAYS também troca o `mojangstudios.png` (logo da tela de carregamento).
2. **Concreto:** não é "a mesma chapa" no sentido de arquivo. São 16 PNGs diferentes com o mesmo desenho de chapa rebitada e matiz fraco: o vermelho fica marrom-rosado e o lime, verde-acinzentado. A conclusão de "perde variedade de cor" vale, mas as cores ainda se distinguem.
3. **Lingote e diamante:** confirmados. O lingote de ferro vira engrenagem enferrujada e o diamante vira tubo ou célula verde-água.
4. **Fonte:** confirmado. O `ascii.png` tem 256×256 (2×). No 1.20.1, **todas** as letras pt-BR acentuadas testadas (á ã â ç é ê í ó õ ô ú Á Ã Ç É) vêm do `accented.png` vanilla, então a fonte fica mista.
5. **Licença do LAST DAYS:** a barra do CF mostra "CC BY-NC 3.0 Unported" e o `LICENSE.txt` diz BY-NC-SA 4.0. Não muda nada para uso como dependência.
6. **"dist: não reconferido":** agora está reconferido, todos via api.curse.tools.
   - **true:** LAST DAYS, MegaPack, CMG, Tactical PDA, FancyMenu, Drippy, Konkrete, Melody, GeckoLib, lrarmor e MM.
   - **false:** Apocalypse Gui, TZP Modded e Wasteland Armor.
7. **Apocalypse Gui, "Do nosso pack":** `trashslot` **não** está no pack (não há Trash Slot em `pack/mods`). A cobertura real do nosso pack é: vanilla, `curios`, `sophisticatedcore`, `tacz`, `legendarysurvivaloverhaul` e `entity_features` (a tela de config do ETF).
8. **Risco 2 do shader de texto (brilho e BadOptimizations):** é exagerado.
   - **Por quê:** na luz máxima, o texel do lightmap 1.20.1 é sempre 252/255 (cerca de 0,988). O valor é limitado a 1 e depois puxado 4% em direção a 0,75, e a curva do Brilho em 1,0 dá 1,0.
   - **Conta:** 0x40/255 × 0,988 = 0,2480, dentro da janela do shader, com qualquer Brilho.
   - **O BadOptimizations** só guarda em cache e não muda os valores.
   - **O risco real** vem de mod que altere o `LightTexture`, como o "True Darkness" do Modern Mayhem, se for ligado.
   - **O Risco 1 continua válido:** em GUI clara com rótulo `0x404040`, o texto fica branco.

### Arquivos e cobertura

9. **CMG:** o cfwidget **indexa** o projeto. O arquivo é **10496276**, com nome `CMGPP-2.0.2-forge-C6.zip` (com hífens, não com espaços).
10. **CMG, `legendarysurvivaladdon`:** **não** é o nosso Legendary Survival Overhaul (namespace `legendarysurvivaloverhaul`). Não conta como cobertura.
11. **Melody:** o fileID que faltava é **5109692** (CF 938643). O Melody é obrigatório só no cliente (`side=CLIENT`).
12. **MegaPack, números do diff:** contei 1253 texturas de bloco idênticas, 49 alteradas e 100 novas. A pesquisa diz 1351, 51 e +105. A ordem de grandeza bate.
13. **Tactical PDA, "emissiva":** o brilho não funciona no Forge. Fica o modelo 3D com tela animada.

### Mods de armadura e ZeroContact

14. **LesRaisins Armor, "em geral decorativas":** está errado. Tem armadura e resistência reais, configuráveis por datapack, e bônus de conjunto.
15. **Modern Mayhem:**
    - **Licença:** o jar diz "All Rights Reserved", o Modrinth diz TKG112. O CF permite distribuição.
    - **O que traz além do listado:** mochilas t1 a t3 (Curios `back`, até 3×9), plate carriers e rigs com `supplies_ammo` (munição para o TaCZ), joelheiras e slots novos do Curios (`knees`, `facewear`, `earwear`).
    - **Slots em mobs:** o `curios/entities/mm.json` dá esses slots também a `minecraft:zombie` e `minecraft:skeleton`.
    - **"Duffel bag":** existe, como bloco.
16. **ZeroContact:** está no CF (1581744), ao contrário do que a pesquisa afirma. A rejeição continua de pé.

### Itens rejeitados

17. **Urban Decay:** o zip tem 128 texturas de bloco, não 12 (o número 12 vem do README). E o `font/default.json` com `chars: []` provavelmente **não** quebra a fonte, porque providers de fonte se somam entre packs. A rejeição continua por outros motivos.
18. **Tarkovchanin:**
    - **Licença:** o autor permite reupload com crédito. O impedimento são os sons do EFT e a ausência no CF.
    - **VRAM:** "13 MB de VRAM por textura" não foi reconferido.

## Riscos

### Opção A (LAST DAYS + Apocalypse Gui)

1. **Manifest × projetos frágeis.** Três peças podem sumir do CF, e um fileID apagado faz a instalação do pack falhar:
   - a **Apocalypse Gui**, que está DISCONTINUED;
   - a **MegaPack**, um fork sem autorização;
   - o **LAST DAYS**, um beta de 2023.

   **Ação:** guardar o sha1 (já está nos `.pw.toml`) e ter a Opção B pronta.
2. **allowModDistribution = false** (Apocalypse Gui, TZP Modded). No app do CF funciona. No packwiz-installer, no Prism e no servidor, exige baixar à mão. Para resource pack só de cliente, isso não afeta o servidor.
3. **Texto branco em GUI clara** (shader da Apocalypse Gui). Testar Mekanism, IE, AE2, Create, TFMG, JEI, Corpse, SecurityCraft e FTB Quests. Se a MegaPack entrar, as GUIs do AE2 ficam escuras e isso pode até ajudar.
4. **Logo e menu.** Sem o conserto, o menu mostra o logo deformado do LAST DAYS. É um ajuste de 1 arquivo no pack Ambiente.
5. **Quem atualiza o pack não recebe a nova lista de resource packs.** O Default Options só aplica o `options.txt` na primeira abertura. O changelog deve explicar como ativar.

### Mods de armadura

6. **Armaduras e balanceamento.** Com lrarmor e MM juntos, um jogador pode somar:
   - armadura cheia, mais plate carrier (Curios, +7 de proteção e +2 de resistência), mais afixos do Apotheosis;
   - isso encosta no teto de 30 de armadura e anula o `dificuldade.js` contra zumbis corpo a corpo.

   **Ações:**
   - sobrescrever `data/lrarmor/armor_data/*.json`;
   - conferir se o content pack do MM (`modernmayhem/default_pack/data/mm/modernmayhem/...`) aceita override por datapack (não verificado);
   - entregar só por loot de base militar ou airdrop, com raridade por dia.
7. **Mochilas e munição do MM.** As mochilas sobrepõem o Sophisticated Backpacks (o slot `back` do Curios pode brigar). O "supplies_ammo" muda a logística de munição do TaCZ. Se não for desejado, tirar os itens do loot ou bloqueá-los.
8. **"True Darkness" do MM.** Tem config de servidor (`DARKNESS_MODE`, com VANILLA, DARKNESS e BLACKNESS, mais `OVERRIDE_CLIENT_CONFIG_OPTIONS`). **Fixar em VANILLA**, a não ser que seja uma decisão de design. Fora do VANILLA, ele mexe no lightmap, no Mob Senses e no shader de texto da Apocalypse Gui.
9. **GeckoLib novo no pack.** Não há custo com armadura só no jogador. Com zumbis equipados pelo KubeJS (a ideia de "zumbi militar"), cada modelo GeckoLib pesa em horda de 160. A estimativa de −5 a −15% da pesquisa é plausível, mas não foi medida.

### Detalhes de textura e licença

10. **Emissivos.** Há três sufixos de três packs: `_e` (TZP e LAST DAYS), `_emissive` (TZP Modded) e o arquivo `minecraft/optifine/emissive.properties`, que vem só do pack mais alto. Testar no jogo se o ETF junta os sufixos.
11. **Licença do Ambiente.** O `lily_pad.json` do Ambiente é um ajuste trivial do modelo vanilla (partícula e `tintindex`), sem arte do LAST DAYS. Não cria obra derivada.
