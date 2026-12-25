# Proposta: mapa, exploração, veículos por peças, sons e texturas (item 231)

Fase 1: pesquisa e proposta. Nada foi alterado em `pack/`, não houve commit nem PR, e nada foi enviado ao CurseForge.

Data: 24/12/2026. Base: o estado do repo com o MTS já removido (branch `feature/remover-immersive-vehicles`, 124 mods).
- **Atenção:** `hotfix/26.12.5.1` e `release/26.12.6.0` ainda têm os 4 mods do MTS (128). A implementação deve partir de uma base que já tenha o merge da remoção.

## Como foi feito

O pedido foi dividido em 7 frentes. Cada frente teve um subagente pesquisador e, depois, um **crítico independente**, que refez as verificações sem confiar no pesquisador.

**O que os críticos conferiram:**
- **Arquivos:** versão 1.20.1 Forge, ID e arquivo no CurseForge/Modrinth.
- **Compatibilidade:** dependências e conflitos com o pack e com as regras dele.
- **Licença:** `allowModDistribution` (lido pela api.curse.tools nas frentes 2 e 5).
- **Desempenho e afirmações técnicas:** conferidos nos jars, descompilando classes e no código-fonte.

**Regra de entrada:** só entra nesta proposta o que o crítico aprovou, com ou sem ressalva. O que foi rejeitado está listado com o motivo.

**Anexos:** os 14 arquivos completos (pesquisa e crítica de cada frente) estão em `docs/item231-anexos/`. Os IDs, os caminhos e os trechos de código vêm de lá.

**Limites:**
- Nada foi testado em jogo. O dono estava jogando, e nenhum cliente ou servidor foi aberto.
- Os números de FPS, TPS e VRAM são estimativas.
- Os comportamentos marcados "testar" precisam do servidor de teste da seção 7.

---

## Resumo para o dono

**Bugs que já estão no pack hoje** (dá para corrigir sem mod novo):
1. **Aviões não usam combustível do TFMG.**
   - **Hoje:** o Immersive Aircraft voa com carvão, madeira, lava e pó de blaze, porque o pack não tem a config dele.
   - **Errado na descrição do CurseForge:** a frase "Planes run on TFMG gasoline… Lava is not a fuel".
   - **Correção:** `config/immersive_aircraft.json` **completo**, com `"version": 1`. Sem esse campo, o mod apaga o arquivo e grava o padrão por cima.
2. **As cidades têm spawners de esqueleto, aranha, blaze e bruxa.**
   - **Origem:** `easymobs`/`hardmobs` do Lost Cities. Há ainda 3 spawners de aranha no Structory, além de illagers, aldeões e creeper nas estruturas dele, e 2 creepers fixos no Big Lost City.
   - **Hoje:** o In Control nega todos eles, mas o spawner fica girando o mob, quebrando a imersão.
   - **Correção:** só datapack.
3. **O loot das cidades é incoerente.**
   - **Baús vazios:** cerca de 61% dos baús de prédio simples nascem vazios (`chestWithoutLootChance` 0,4 + `buildingWithoutLootChance` 0,35).
   - **Tabelas sorteadas:** o resto sorteia umas 33 tabelas vanilla (end city, mansão, pirâmide…).
   - **Por tipo de prédio:** ainda não existe loot por tipo.
   - **Outros mods:** Cinch, Structory, Big Lost City e a torre de rádio dão totem, maçã encantada e diamante.

**O desenho proposto**, o melhor de cada jogo:
- **Project Zomboid:** loot coerente com o prédio (farmácia = remédio, posto = combustível, delegacia = pistola e munição leve).
- **DayZ:** quanto mais longe de (0,0), mais perigo e melhor loot; a base militar fica longe.
- **7 Days to Die:** o loot e os inimigos melhoram com o dia do mundo, e o veículo é montado com peças achadas.

**Mods novos recomendados.**
- **Núcleo:**

  | Para quê | Mods |
  |---|---|
  | Estruturas | Nolando Apocalypse (posto, delegacia, avião caído, prisão, escola, cidadezinhas) |
  | Carros | Ultimate Car Mod |
  | Helicópteros | Civilian Aviation + SnAssets Particles |
  | Som | Sound Culling e Ambience Mini |
  | Texturas | CMG: Parade Protocol e Tactical PDA (resource packs) |

  - O Ultimate Car Mod depende do seu aval (pergunta 1).
- **Opcionais:**
  - Rationcraft + Voidless Framework (comida enlatada);
  - Just Barricades;
  - ExtraSounds Next, Camera Overhaul e EnhancedVisuals;
  - LootJS (fase 2).

**Mods atuais:**
- **Remover:** Day Count, TaCZ JS (com o seu aval) e Create Enchantment Industry + Create: Dragons Plus.
  - O CEI tem o Affix Augmentor e o Blaze Composer, que sobem e compõem os afixos do Apotheosis nas armas TaCZ. Isso fura o tier do mundo.
- **Remover depois de teste:** TxniLib.
- **Rebalancear:** Simple Hearts (o drop sai sem o jogador matar, o que abre farm passiva).
- **Decidir:** SecurityCraft (bloco inquebrável para zumbis).

**Texturas:** a Opção A (LAST DAYS + Apocalypse Gui) não é "militar moderno". É bunker retrofuturista sujo, estilo Fallout.
- **Serve como base**, com três consertos baratos:
  - um logo próprio no pack "Ambiente" (o logo do LAST DAYS sai achatado no 1.20.1);
  - o CMG por cima, que deixa o Create com cara militar;
  - `vanilla_textures` no Lootr, para os baús de loot usarem a textura do LAST DAYS.

**Teste automatizado:** servidor dedicado headless, com um driver Python novo, RCON e um autoteste em KubeJS. Nenhum MCP pronto serve para Forge 1.20.1 modded. Mineflayer e GameTest são inviáveis.

**Ordem sugerida:** três fases, da mais barata para a mais cara (seção 8.1).
- **Fase A:** só configs e datapack.
- **Fase B:** mods leves.
- **Fase C:** prédios próprios do Lost Cities. São 60–100 h segundo o crítico.

---

## 1. Lista de mods proposta (com veredito do crítico)

Os IDs são do CurseForge, no formato projeto / arquivo.
- **Pode entrar no manifest:** todos os mods abaixo estão no CurseForge, então entram por referência no zip, mesmo os ARR.
- **"dist false":** são itens com `allowModDistribution = false`. Funcionam no app do CurseForge; em launchers de terceiros exigem download manual.

### 1.1 Estruturas e mapa

| Mod | Versão 1.20.1 Forge | Link | Propósito para o jogador | Dependências | Veredito do crítico |
|---|---|---|---|---|---|
| **Nolando Apocalypse** | 1.1.4, `nolandoapocalypse-1.1.4-1.20.1.jar` (1325949 / 9451605, 05/11/2026), ARR | [CF](https://www.curseforge.com/projects/1325949) | POIs que faltam: posto, delegacia, avião caído, estande de tiro, prisão, escola, roda-gigante e cidadezinhas com loja de armas e hospital. São 55 spawners, todos de zumbi | nenhuma | **APROVADO COM RESSALVA.** Três correções obrigatórias: (1) sobrescrever `data/nolandoapocalypse/forge/structure_modifier/modded_zombies.json` com `{"type":"forge:none"}`, senão **todo spawn natural** em stonebrook, westwood, commondistrict e school vira Mutant Zombie depois do dia 20; (2) as armas TaCZ inteiras entram por **Global Loot Modifier**: sobrescrever as 6 tabelas `chests/additional_tacz_loot_*` mais `blocks/weapon_crate` e `blocks/ammo_pile` (11 weapon_crates soltam armas até m249/scar_h). **Nunca** usar `replace:true` no `global_loot_modifiers.json`, porque apagaria os GLMs do Apotheosis e do Lootr; (3) pôr as estruturas grandes no `avoidStructures` do Lost Cities. O log vai ter ruído: GLM inexistente e tabelas `marbledsfirstaid` |
| **LootJS** (fase 2) | 2.13.1, `lootjs-forge-1.20.1-2.13.1.jar` (570630 / 7551186), LGPL-3.0 | [CF](https://www.curseforge.com/projects/570630) | Loot que muda pela distância de (0,0) e pelo prédio infestado do Lost Souls, sem duplicar tabelas | KubeJS ≥2001.6.4-build.120 (o pack atende) | **APROVADO** |
| Underground Bunkers (opcional) | 1.0.5 (961418 / 5727027), ARR | CF | Bunker militar raro | nenhuma | **RESSALVA.** O "esqueleto" é só uma caveira decorativa. Traz 7 celas SCP com entidades de mods ausentes (aviso no log) e loot de diamante. Não recomendo agora |
| Lost Radar (opcional) | 1.1.0 beta (1274451 / 7288294), MIT | CF | Radar que acha prédios por categoria | **McJtyLib** (novo) | **RESSALVA.** A receita usa ender pearl (enderman negado) e as categorias padrão só cobrem o LC base. Não recomendo agora |

**Rejeitados:**
- **[TaCZ] Military Structures:** só no Modrinth e exige Superb Warfare e Simple Enemy, com soldados humanos.
- **ChaosZPack:** 11 dependências e a própria página diz "Not compatible with Lost Cities Modern Tweaks".
- **Abandoned Urban:** spawners de cave spider, stray, esqueleto, vindicator e bruxa.
- **LC²H:** End-of-Life em 26/12/2026.
- **Towns and Towers, Dungeons and Taverns, Repurposed Structures, YUNG's:** illagers, aranhas, esqueletos e tema fantasia.
- **Mods de estrada:** só ligam vilas, e o pack evita vilas.
- **TACZ Loot:** armas inteiras.
- **Biomas:** não adicionar mod. O Terralith reduz as cidades (relevo fora da faixa de altura do LC); Regions Unexplored e BOP pesam e fogem do tema.

### 1.2 Loot e comida

| Mod | Versão | Link | Propósito | Dependências | Veredito |
|---|---|---|---|---|---|
| **Rationcraft** | 1.3.7, `rationcraft-1.3.7-forge-1.20.1.jar` (303156 / 6915131), dist true | [CF](https://www.curseforge.com/projects/303156) | Latas de quase toda comida, hardtack e salsicha seca: comida não perecível para mercado e base militar | **Voidless Framework** 1.3.4 (1071808), dist true | **APROVADO COM RESSALVA.** Tem GLM que põe latas em igloo, mineshaft, stronghold e vila. As bebidas não hidratam no LSO sem datapack `legendarysurvivaloverhaul/thirst/consumables` |
| **Survival Instinct** (candidato grande, decisão sua) | 1.0.2 (1242915 / 7357198, 20/12/2025), dist true | [CF](https://www.curseforge.com/projects/1242915) | 14 estruturas (farmácia, posto, mini mercado, campo militar, bombeiros, loja de ferragens, casas), enlatados, água, MRE e 17 tabelas de loot temáticas. Sem mobs | nenhuma | **APROVADO COM RESSALVA PESADA.** Armaduras acima da netherite (Exo Heavy 27/4, Juggernaut 23/3); bandagem dá Regeneração II (ignora o LSO); bomba caseira quebra blocos; nailgun fora do TaCZ; minérios steellium e enxofre em todos os biomas; alumínio sem tag (o Almost Unified não junta); estruturas com spacing curto que podem cortar cidades; MCreator, sem update há 1 ano. Só entra com um script KubeJS de saneamento e as 17 tabelas sobrescritas |
| MRE: Military Rations | 2.0.0 (1806834 / 9625783), MIT | CF | 1 item, MRE | nenhuma | **RESSALVA:** redundante com Rationcraft ou SI |

**Rejeitados:**
- **Duplicam o Legendary Survival Overhaul** (sede, temperatura e dano por membro já ligados): First Aid, Tough As Nails, jay medical (este nem está no CF).
- **Cura geral que ignora o LSO:** Zoni's War Supplies e Medical Remedies.
- **Moeda em todo zumbi:** Zombie Siege.
- **Só no Modrinth:** Cans mod e MREs (este também abandonado).
- **Farmer's Delight e Provisioner's Delight:** aprovados tecnicamente, mas só fazem sentido se você quiser cozinha (ver 2.3).

### 1.3 Veículos e helicópteros

| Mod | Versão | Link | Propósito | Dependências | Veredito |
|---|---|---|---|---|---|
| **Ultimate Car Mod** | 1.0.45 beta, `car` (267458 / 7141961, 23/10/2025), ARR | [CF](https://www.curseforge.com/projects/267458) | Carro montado por peças numa oficina: carroceria, motor, rodas, tanque e bateria. Aceita gasolina e diesel do TFMG. A SUV com `big_wheel` sobe bloco inteiro | nenhuma | **APROVADO COM RESSALVA** (seção 4). Desligar `car.horn_flee`: a buzina faz **todo Monster** fugir num raio de 15 blocos, um exploit contra hordas. Remapear R e H, que conflitam com recarregar e inspecionar do TaCZ. Config de combustível em `defaultconfigs/car/fuel.toml`, com `efficiency` inteiro. A 1.20.1 está parada desde 10/2025. **Depende do seu aval** (você acabou de tirar o MTS) |
| **Civilian Aviation** | 1.0.3, `civilian_aviation-1.0.3-1.20.1-forge.jar` (1543732 / 9276186, 21/10/2026), ARR | [CF](https://www.curseforge.com/projects/1543732) | Helicópteros de verdade como add-on do Immersive Aircraft: Dragonfly (Bell 47) e Ranger (Bell 206). Usam as peças e o combustível do IA | Immersive Aircraft ≥1.1.0 (o pack tem 1.5.0), **SnAssets Particles** | **APROVADO COM RESSALVA.** O Dragonfly tem **4 receitas** (uma por cor), e o Ranger 14. A remoção tem de ser por regex (`/^civilian_aviation:bell47g.*/`, `/^civilian_aviation:bell206_.*/`), senão a peça-chave fica furada. Pesa ~31 MB de assets |
| **SnAssets Library – Particles** | 1.0.3 (1627038 / 9265781), ARR | CF | Dependência do Civilian Aviation | — | **APROVADO.** Só recursos, custo nulo. Usar o arquivo do CF (o Modrinth só tem a 1.0.1) |
| Immersive Aircraft (já no pack) | 1.5.0 | — | Aviões, girodino (a músculo) e quadricóptero | — | **Manter**, e corrigir a config de combustível |
| iaie (IA × IE) | 1.2 | CF | Barril do IE como tanque | — | **Opcional, não recomendo:** com `defaultRequire: 1`, se o mixin falhar o jogo não abre |

**Rejeitados:**
- **Superb Warfare:** armas próprias concorrendo com o TaCZ, mob hostil `senpai` com spawn natural, veículos a FE e minérios.
- **Valkyrien Skies 2 + Eureka + Clockwork:** física pesada, Clockwork beta, e foge do "achar e montar".
- **Create Aeronautics:** só 1.21.1.
- **Simple Planes:** parado desde 07/2024; fica como plano B.
- **MrCrayfish Vehicle Unofficial:** port de terceiros, combustível próprio.
- **Ultimate Plane Mod:** alpha de 2023, exige o UCM.
- **Archer's Helicopter, Limitless Vehicle, DragN's, Warium:** sem crafting de sobrevivência, ou veículo bélico pronto.

### 1.4 Sons, música e imersão

| Mod / recurso | Versão | Link | Propósito | Dependências | Veredito |
|---|---|---|---|---|---|
| **Sound Culling** | 2.1.0 (1548142 / 9240903), MIT, cliente | [CF](https://www.curseforge.com/projects/1548142) | Abafa os sons repetidos do "coro" de 160+ zumbis, para não estourar os 247 canais | nenhuma | **APROVADO COM RESSALVA:** criar a regra `NEVER_CULL` para `ambientsounds:*`, `tacz:*` e os sons de horda; preset `balanced` (o `performance` corta gemidos que são pista de perigo). Projeto novo, de um autor só |
| **Ambience Mini** | 2.7.12, `AmbienceMini-1.20.1-2.7.12.jar` (1311926 / 9322889), lados both | [CF](https://www.curseforge.com/projects/1311926) | Música dinâmica: explorar, noite, combate (`$combatant_count`), e horda por flag global ligada pelo KubeJS (`/ambience_mini flag update horda ...`). Toca MP3, OGG e FLAC com fonte própria, fora dos canais do MC | nenhuma | **APROVADO COM RESSALVA:** a ordem das regras é de cima para baixo até o primeiro `play`: **horda → combate → noite → explorar**. Não detecta cidades do Lost Cities. Projeto pequeno |
| True Adaptive Music (alternativa) | 2.10 (1208639 / 9769864) | CF | Música por scoreboard e blocos próximos | Kotlin for Forge (no pack) | **RESSALVA:** scoreboard só por jogador e só na mudança; bug do `NotEqual` confirmado. Não instalar junto com o Ambience Mini |
| RSLS (só se precisar) | 1.2.3 (646146 / 9696113), MIT, cliente | CF | Sobe o limite de 247 canais para 4095 | — | **RESSALVA:** só se o F3 mostrar `Sounds: 247/247` na horda. Issues abertas de música sumindo |
| **ExtraSounds Next** | 1.5.6 (946784 / 8593116), MIT, cliente | CF | Sons de inventário, hotbar, drop e chat | — | **RESSALVA:** cosmética (sem som com mochila aberta) |
| **Camera Overhaul** | 2.1.2 (423602 / 8979484), GPL-3, cliente | CF | Câmera inclina ao andar, virar e cair | Cloth Config (no pack) | **RESSALVA:** zerar os fatores verticais (pitch), senão a mira do TaCZ sai do alvo |
| **EnhancedVisuals** | 1.8.36 (255389 / 10405817) | CF | Sangue e rachaduras na tela, batimento com pouca vida | CreativeCore **2.12.44 exata** (a do pack) | **RESSALVA:** atualizar junto com a CreativeCore; post-shaders podem dar tela preta com RP que mexa em `shaders/post` e não foram testados com o Oculus |
| Drip Sounds (opcional) | 0.6.4 (448311 / 10264144) | CF | Gotas em cavernas e prédios | Cloth Config | **APROVADO** |
| Visuality: Reforged (opcional) | 2.2.0 (704256 / 8558855) | CF | Partículas de impacto | — | **APROVADO** |
| Cool Rain Reforged, Distant Thunders/Delayed Thunder, Gentler Weather Sounds, Enhanced Audio: Ambience | — | CF | Clima | — | **RESSALVA:** o Weather2 tem chuva e raio próprios; testar antes. Não usar Distant e Delayed juntos |
| **Músicas e SFX livres** | — | — | Trilha e sirenes | — | **APROVADO:** HoliznaCC0 (CC0, conferir o artista em cada faixa), OpenGameArt CC0 (EmptyCity; Post-Apocalyptic Morning/Afternoon/Night; The World Fell Silent; Abandoned Planet; Tension; Ruined City Theme), Freesound #157463 "Air Raid Siren" (CC0). **Com crédito obrigatório:** Scott Buckley e Freesound CC-BY 4.0 → manter um `CREDITOS_AUDIO.md` |

**Rejeitados:**
- **Música:** Music Triggers (alpha parado, bugs abertos) e Reactive Music (jar de 295 MB de música fantasia).
- **Armas:** TaCZ Tweaks e TaCZ Extras mexem na colisão das balas, justamente onde o Apotheosis Modern Ragnarok aplica afixos e poções. Também: o Tweaks é alpha e exige YACL; o Extras foi testado só no TaCZ 1.1.x. O REAL Weapon Recoil and Sound muda o recuo e o balanço dos tiers.
- **Ambiente:** Dynamic Surroundings Rebirth (sobrepõe Weather2, PF e AmbientSounds), Sounds/IMB11 (só Modrinth, YACL), Euphonium (exige Sinytra Connector), Auditory e Charmonium (sem Forge 1.20.1).
- **Imersão:** First-person Model (quebra o render da arma do TaCZ) e Better Respawn.
- **Áudio de outros jogos** (No More Room in Hell, EFT) e Sonniss/Pixabay: direitos.
- **Freesound #534672:** saiu do ar.

### 1.5 Texturas e visual

| Item | Versão | Link | Propósito | Dependências | Veredito |
|---|---|---|---|---|---|
| **CMG: Parade Protocol** (resource pack) | 2.0.2, `CMGPP-2.0.2-forge-C6.zip` (1262216 / 10496276), MIT, dist true | [CF](https://www.curseforge.com/projects/1262216) | Create e addons com cara militar: 707 texturas do Create, mais Crafts & Additions, CBC e Slice & Dice | — | **APROVADO.** Vai acima do LAST DAYS. Não cobre TFMG, IE nem Mekanism |
| **Tactical PDA** (RP) | v1.3 (1291187 / 6678146), dist true; o autor permite em modpack | CF | O livro do FTB Quests vira um tablet tático 3D animado | — | **RESSALVA:** o brilho emissivo não funciona no Forge (só OptiFine). Renomeia o livro para "PDA" só em inglês: dar o nome pt_br no lang do pack |
| **TZP Modded Zombies** (RP) | v7 (1272792 / 6948564), **dist false** | CF | Mutant Zombie e Rotten Creatures no estilo do Tissou | — | **RESSALVA:** só como dependência do CF. Sufixo emissivo diferente (`_emissive` × `_e`); testar os olhos |
| FancyMenu + Drippy Loading Screen (opcional) | FancyMenu 3.11.2 (367706 / 10203511) + Drippy 3.2.1 (511770 / 10238412) + Konkrete (410295 / 5028413) + Melody (938643 / 5109692) | CF | Menu e tela de carregamento próprios | 3 libs novas, só cliente | **APROVADO.** Recomendo antes o logo próprio no pack Ambiente (1 arquivo) |
| **[MM] Modern Mayhem** (só loot de base militar) | 2.0.1 (1328893 / 8940421), dist true | CF | Plate carriers, rigs, NVG, térmico, hazmat e mochilas táticas. Só 3 receitas, o resto só sai de loot. Encaixa no "achar na base militar" | **GeckoLib** 4.8.6 (388172 / 9842853, novo), Curios | **RESSALVA:** o plate carrier no Curios **soma** com o peitoral (+7 de proteção); fixar "True Darkness" em VANILLA; NVG e térmico com post-shader, testar com o Oculus; as mochilas podem brigar com o slot `back` |
| LesRaisins Armor | 0.1.4.4 (1021131 / 7343690) | CF | Armaduras táticas | GeckoLib | **RESSALVA:** **não** é decorativa (o conjunto Defender soma 24, mais que a netherite) e tem 62 receitas com itens vanilla. Só com override de `data/lrarmor/armor_data/*.json` e receitas travadas por tier. Prefiro o MM |
| Our Last Days MegaPack | 1.20.1 (253075 / 5199440) | CF | O mesmo estilo do LAST DAYS, nativo da 1.20.1, cobrindo AE2, Lootr, Mekanism e um pouco do Create | — | **RESSALVA, não recomendo no manifest:** é um fork **não autorizado** do LAST DAYS publicado como "Public Domain", e pode ser removido por DMCA (aí o fileID some e a instalação quebra). Plano B apenas |

**Rejeitados:**
- **Direitos:** Tarkovchanin GUI e Presence Footsteps EFT (sons do Escape From Tarkov, fora do CF).
- **Quebram as balas ou os tiers do TaCZ:** Superb Warfare e [TaCZ] ZeroContact. O ZeroContact está no CF, ao contrário do que a pesquisa disse, mas a rejeição técnica fica.
- **Urban Decay:** só no Modrinth, ARR e amador.
- **Não existe:** pack de fonte militar, skins de zumbi militar, camuflagem para as armas do TaCZ (o 1.2.0 só tem skin de acessório) e tema militar para o Xaero.

### 1.6 Lacunas de jogabilidade e updates

| Item | Versão | Propósito | Veredito |
|---|---|---|---|
| **Just Barricades** | 1.0.0 (1275383 / 6587146), MIT | Barricadas com vida em camadas, que zumbis quebram e o jogador conserta. Alternativa "à la 7DTD" ao bloco inquebrável do SecurityCraft | **RESSALVA:** uma só versão e um só autor. Calibrar `zombie_break_chance` com hordas de 160–300 e testar com a quebra de blocos do Improved Mobs |
| Simple Voice Chat | 2.6.28 beta (416089 / 10250537) | Voz por proximidade em servidor. O Mob Senses já integra: zumbis ouvem a voz | **RESSALVA:** só serve em servidor (porta UDP 24454) |
| Spoiled | 2.2.2 (364918 / 8665655), MIT | Comida estraga (enlatado vira o item valioso) | **RESSALVA:** NBT de validade pode fragmentar o AE2 e as mochilas, e mexe em baús de loot. Testar com o Lootr |
| ModernFix 5.29.0 / Collective 9.8 | 10532219 / 10554874 | Updates | **APROVADO** |
| Fusion 1.3.18.1 | 10557449 | Update | **APROVADO, mas sem ganho** (a correção é para um mod que não está no pack) |
| **Apotheosis Modern Ragnarok 8.1.1** | 10544485, `…tacz1.2.0_hotfix-8.1.1.jar` | Update | **RESSALVA:** **não** corrige `clip_expansion` nem `magnum` (os JSON são idênticos). Traz o afixo novo `background_reload` (recarrega a arma no coldre) e sobe o gunsmithlib embutido de 7.0.1 para 7.3.0, que é a ponte de afixos, gemas e poções para as balas. Testar bala com poção, gema e afixo antes de subir |

---

## 2. Mods atuais: manter / remover / substituir

A tabela completa dos 124 mods (papel para o jogador, uso em quests e KubeJS, quem exige cada biblioteca) está em `docs/item231-anexos/frente6-pesquisa.md`, seção 3. Os vereditos abaixo já incorporam a crítica.

**Resultado:** nenhum mod atual tem substituto melhor em 1.20.1 Forge.

### 2.1 Manter (o eixo do pack)

| Grupo | Mods | Papel |
|---|---|---|
| Mundo | The Lost Cities, Lost Cities Modern Tweaks (ativo: sobrescreve o worldstyle `standard` do perfil), Big Lost City, Lost Souls (prédios infestados → stages), Cinch's, Structory, Radio Towers, Lootr | Exploração urbana, POIs e loot por jogador |
| Mobs e dificuldade | The Hordes, In Control, Improved Mobs, Champions, Mutant Monsters, Mutants and Zombies, Rotten Creatures, Mob Senses, Let Me Despawn | Não são três sistemas de elite: o **Improved Mobs é a IA**, o **Champions é a elite frequente** e o **Apotheosis é o chefe raro com loot** |
| Armas | TaCZ, Daffa's Arsenal, lrtactical, TaCZ Durability, Create TaCZ Automation, AMR, Create Big Cannons (defesa fixa, outra escala) | Tiers T1–T4 e afixos nas balas |
| Indústria | Create, TFMG, IE, Mekanism (+ Generators, compat TFMG), AE2 (+ WTLib, AppMek, ExtendedAE, Infinity Booster), Crafts & Additions, Multiblocked2, CobbleGen, Almost Unified | É o eixo dos 4 tiers; não sobra |
| Sobrevivência | Legendary Survival Overhaul (sede, temperatura, **dano por membro e medicina**), Serene Seasons, Corpse, Sophisticated, FTB Ultimine, Tree Harvester, Immersive Aircraft | — |
| Campanha e QoL | KubeJS, FTB Quests e Teams, JEI, Jade, Xaero ×2, Controlling, Inventory Sorter, Default Options | — |
| Desempenho | ModernFix, FerriteCore, AllTheLeaks, Packet Fixer, Clumps, Fast×3, Chunky, spark, Embeddium, Oculus (+ Flywheel compat), Options API, Chloride, BadOptimizations, Dynamic FPS, ImmediatelyFast, Entity Culling, Dynamic Lights, ETF, Fusion | — |
| Bibliotecas | todas as exigidas (ver anexo) | — |
| **Mekanism Tools** | manter | O compat Mekanism×TFMG reescreve 7 receitas dele com aço do TFMG (não está solto) |

### 2.2 Remover

| Mod | Por quê |
|---|---|
| **Day Count** | Overlay desligado; o "Dia N" vem do KubeJS. Apagar também `config/daycount-client.toml` e a linha da descrição |
| **Create: Enchantment Industry + Create: Dragons Plus** | Fora das quests e do KubeJS. O CEI 2.5.4b tem o **Affix Augmentor** (sobe afixos do Apotheosis com nether star), o **Blaze Composer** (compõe afixos com templates) e a Printer (copia livros). Isso passa por cima da curva do `tier_mundo.js` nas armas TaCZ. O Dragons Plus só existe por causa do CEI. Se você quiser manter o CEI, remover essas receitas no KubeJS |
| **TaCZ JS** (com o seu aval, foi pedido seu na 26.12.0.0) | Nenhum script usa: os eventos são `ForgeEvents.onEvent('com.tacz…')` e `Java.loadClass` direto |
| **TxniLib** (depois de teste) | Nenhum código a usa, mas o Modrinth a lista como dependência do Sodium Dynamic Lights. Abrir um cliente sem ela antes |

### 2.3 Decidir (perguntas da seção 8)

| Mod | Situação | Recomendação |
|---|---|---|
| **Doomsday Decoration** | 1.144 blocos sem receita e sem uso em estrutura nenhuma | **Manter se** a fase C (prédios próprios do LC) for adiante: os props dele (`policecar_*`, `medical_bed`, `weapon_rack*`, `sandbag*`, `hesco`, `cashregister`) mobiliam delegacia, hospital e quartel. Senão, remover |
| **Create Slice & Dice + Kotlin for Forge** | Sem o Farmer's Delight o Slicer tem **zero** receitas. A quest "Cozinha automática" é pré-requisito de "Água automática" | Remover os dois (com a música no Ambience Mini, ninguém mais precisa do Kotlin), editando a dependência no `gen_quests.py`. Ou trazer Farmer's Delight + Provisioner's Delight (enlatados), se você quiser cozinha |
| **Simple Hearts** | Sobrescreve a loot table do zumbi vanilla **sem `killed_by_player`**: 1,8% de rotten heart e 3,6% de heart piece. São uns 2–3,6 corações podres por horda (não "dezenas"), e o coração permanente pede 2 netherite | Refazer `kubejs/data/minecraft/loot_tables/entities/zombie.json` com `killed_by_player`, contra a farm passiva com sentinela, mina e canhão |
| **SecurityCraft** | O reforçador universal deixa blocos inquebráveis para zumbis (a quest da Fortaleza anuncia isso; é escolha sua). Anula a quebra de blocos do Improved Mobs e a pressão da horda | Manter as minas, a sentinela e as câmeras. Travar o reforçador atrás de aço IE + Projeto, ou limitá-lo a portas e grades, e oferecer Just Barricades como muralha quebrável |
| **Presence Footsteps / Sound Physics / Weather2** | PF é beta de 2024 (único build Forge 1.20.1); o Weather2 1.20.1 está parado desde 04/2024 | Manter com as configs da seção 6 e medir numa horda. Tirar só se o spark mostrar custo |
| **Ferro fundido CBC × TFMG** | `cast_iron` não está no Almost Unified (plausível duplicar) | Conferir no JEI e adicionar ao `unify.json` |

---

## 3. Plano de mapa

### 3.1 Princípios

1. **O motor continua sendo o Lost Cities.** Ele já tem quase tudo, mas o pack não usa:
   - escala de cidade pela distância (`citySpawnDistance1/2`, `citySpawnMultiplier1/2`, interpolação linear, confirmada no código);
   - prédio por distância nos seletores do citystyle (`minSpawnDistance`, `maxSpawnDistance`, `feather`);
   - loot por prédio, part, andar e porão (`conditions`);
   - postos e restaurantes de beira de estrada (`scattered` com `nearhighway`).
2. **Uma origem só para as zonas: (0,0).** O Lost Cities mede de (0,0). O `minspawndist` do In Control e o `getSharedSpawnPos()` medem do spawn, que pode ficar centenas de blocos fora se 0,0 for água.
   - **No KubeJS:** calcular a distância a partir de (0,0).
   - **No In Control:** usar `area` em `areas.json` (coordenadas absolutas), e não `minspawndist`.
3. **Corrigir primeiro o que existe** (fase A), depois acrescentar.
4. **Worldgen só muda em chunks novos.** Mudanças de estrutura e de perfil exigem **mundo novo**. Mudanças de loot table valem para baús ainda não abertos (por jogador, no Lootr).

### 3.2 Zonas de risco

| Zona | Distância de (0,0) | Cidades (perfil LC) | Estruturas típicas | Zumbis | Elites (`dificuldade.js`) | Loot |
|---|---|---|---|---|---|---|
| **Z0 Abrigo** | 0–400 | nenhuma (`citySpawnMultiplier1` = 0 em 400) | Cinch's, cabana do LCMT, torre de rádio da quest | −50% (In Control `area` + `random 0.5`; **excluir `hordes:*`**) | sem bônus | comida, ferramentas, T1 baixo |
| **Z1 Subúrbio** | 400–1.200 | vilarejos (fator subindo) | posto e restaurante de estrada (LCMT), Nolando `generic_structures` (posto, delegacia, avião caído, estande), carros e tendas do Big Lost City, casas | normal | regra do dia | T1, munição leve, remédio básico, combustível |
| **Z2 Cidade** | 1.200–2.500 | cidades normais | mercado/shopping (`lcmt:shopping*`), fábrica, prefeitura/banco, centro de pesquisa, escola e prisão (Nolando), farmácia e delegacia (fase C) | +30%, spawns extras `incity` | +5 p.p. | T2 (portão de capítulo), peças de oficina, medicina |
| **Z3 Zona vermelha** | 2.500+ | metrópoles (`citySpawnMultiplier2` = 1,0; altura pelo citystyle) | base militar e heliponto (fase C, como multibuilding urbano), arranha-céus e usina do Big Lost City, Laboratório Zero (3.500–4.000, já no `lazaro.js`) | +60%, mutantes no limite do dia | +10 p.p. e tier +1 | T3 (raro), peças-chave de veículo, armaduras do MM |

**Como implementar (todas as chaves foram confirmadas pelos críticos):**
- **Perfil `apocalipse.json`:**
  - `"citySpawnDistance1": 400, "citySpawnMultiplier1": 0.0, "citySpawnDistance2": 2500, "citySpawnMultiplier2": 1.0`;
  - `scatteredChanceMultiplier` 1,5.
  - O pesquisador sugeriu 1,5 no multiplicador; o crítico prefere 1,0, porque a faixa documentada é de 0 a 1.
- **Prédio por distância:** seletor do citystyle, por exemplo `{ "factor":0.3, "value":"apocalypse:base_militar", "minSpawnDistance":2500, "feather":300 }`.
  - O `feather` **antecipa** a aparição: aqui o prédio começa em 2.200.
  - **`scattered` não aceita distância.** Base militar e heliponto longe do spawn só dão de duas formas: como multibuilding dentro de cidade, ou colocados por script, como o Laboratório Zero.
- **In Control:**
  - `spawn.json` com `area` para a Z0.
  - `spawner.json` com `"and": { "incity": true }`. O `incity` direto em `conditions` dá erro.
  - `multibuilding` para prédios 2×2. O `building` compara o prédio do chunk, e para o namespace `lostcities` vem sem prefixo.
- **`dificuldade.js`:** multiplicador de zona (vida, dano e chance de elite) calculado de (0,0).
  - **Valores propostos:** Z0 0,8/0,8/+0; Z1 1/1/+0; Z2 1,15/1,1/+5 p.p.; Z3 1,35/1,2/+10 p.p.
  - **Centro de cidade:** dá para somar +1 zona via `LostCities.lostCitiesImp.getLostInfo(level).getChunkInfo(cx,cz)`, que já é usado no `progressao.js`.
- **Improved Mobs:** **não** trocar para `DISTANCESPAWN`, porque substituiria o modo por dia.

### 3.3 Correções de worldgen da fase A (só datapack em `kubejs/data`)

1. **Spawners das cidades.** Duas opções:
   - sobrescrever `lostcities:conditions/easymobs` e `hardmobs` com zumbi, husk, crawler e brute;
   - ou usar `generateSpawners: false` no perfil, já que os zumbis vêm do `spawner.json`.
2. **`lostcities:conditions/chestloot`:** trocar o sorteio vanilla pelas tabelas `apocalypse:chests/*` (seção 3.5). **Toda condição precisa de uma entrada que passe em qualquer contexto**, senão dá NPE na geração do chunk.
3. **Structory:**
   - sobrescrever os pools `structory:entities/villager/outcast_1`, `outcast_desert`, `outcast_settlement` e `structory:entities/random_illager` com `minecraft:empty_pool_element`;
   - para as aranhas, trocar a entidade dos 3 NBT com spawner (`harvest/manor/large1`, `large2`, `harvest/manor2/spider_spawner`), ou tirar `old_manor` e `dense_forest_ruin` do set.
4. **Loot dos outros mods:** sobrescrever o de Big Lost City (`tier_1..4`), Structory, Cinch's e radiotowers. Tirar totem, maçã encantada e diamante e usar os pools do pack.
5. **`avoidStructures` do `lostcities-server.toml`:** acrescentar `nolandoapocalypse:stonebrook`, `westwood`, `commondistrict`, `mirazad`, `prison` e `school`. Se o Survival Instinct entrar, também as estruturas dele. São IDs exatos, sem tags.

### 3.4 Raridade (`structure_set`, spacing/separation em chunks)

| Estrutura | Atual | Proposto | Motivo |
|---|---|---|---|
| Radio Towers | 34/22 | manter | Quest do cap. 1 |
| Cinch's `abandoned_house` | 35/15 | 30/12 | Loot de início |
| Structory `outcast_villager` | 44/14 | 50/20 (manter `salt` 420), com os pools corrigidos | — |
| Structory `old_manor` | 42/16 | 60/30 (ou tirar) | Aranhas |
| Structory ruínas | 30/10, 23/10, 30/16 | manter, com o pool de illagers vazio | — |
| Big Lost City carros | 45/25 | 36/20 (testar visual nas rodovias) | Mais carros abandonados |
| Big Lost City arranha-céus (6 sets) | 80/40–60 | 120/80 | Arranha-céu solto no mato quebra o design |
| Big Lost City casas, loja e armazém | 70–80/45–55 | 60/40 | POIs de Z1 |
| Big Lost City usina | 75/55 | 100/70 | POI raro |
| Big Lost City roda-gigante | 55/35 | 90/60 | Decoração |
| Nolando `generic_structures` | 60/40 | 48/28 | POIs de beira de estrada |
| Nolando `stonecities` | 110/78 | 140/90 | Cidadezinha jigsaw; o LC já faz as cidades |
| Nolando `commondistrict` / `mirazad` / `school` | 95/85 / 85/66 / 121/60 | 120/80 / 120/80 / 130/80 | — |
| Nolando `prison` / `ferris_wheel` | 110/65 | 160/100 | Alto risco, alto loot |
| Laboratório Zero | script (3.500–4.000) | manter | — |

### 3.5 Loot por tipo de estrutura

**Ferramenta** (sem mod novo na fase A):
- tabelas `apocalypse:chests/<tipo>` criadas com `ServerEvents.chestLootTables` (`addChest`);
- sobrescrita das tabelas dos outros mods pelo mesmo ID;
- conditions do Lost Cities roteando por prédio, part e andar.

**Armadilhas confirmadas pelos críticos:**
- **ID com `chests/`:** no `modify` do evento de baú o ID vai **sem** `chests/`. Com `lcmt:chests/x`, ele cria uma tabela fantasia, em silêncio. As tabelas da torre de rádio ficam fora de `chests/` e usam `ServerEvents.genericLootTables`.
- **Item inválido:** o `addItem` com ID inválido some sem erro. Validar no carregamento, como o `lootValida()`.
- **Condição "ou":** é `minecraft:any_of`. **`minecraft:alternative` não existe no 1.20.1**: a tabela não carrega.
- **Prédios espalhados:** posto, restaurante e cabana não têm prédio no contexto, então o `inbuilding` nunca casa. Usar `inpart` (`lcmt:highway/gas_station_1`, `lcmt:highway/restaurant_main_1`, `lcmt:cabin/cabin`).
- **Andar do baú:**
  - o LC trunca o andar: o 1º porão conta como `floor 0`, e `cellar` só pega do 2º porão para baixo;
  - `top` é o telhado, não o último andar;
  - para o andar de cima, usar `range`.
- **Peso do rótulo:** o LC não tem negação, então a entrada genérica passa junto. Para o rótulo ganhar de verdade, usar fallback com `factor` 0,01 e entradas específicas com fator 100+.
- **Sorte:** o peso é `weight + quality × sorte`, e a sorte vai até +10 (tier 6 do NG+). O peso de `empty` não escala: em sorte alta o "já saqueado" encolhe.
- **Apotheosis:** ele aplica afixo (30%) e gema (20%) em **qualquer** tabela `.*chests.*`, inclusive as novas. Contar isso no balanço.
- **Fragmento de coração:** ao trocar o `chestloot`, pôr `legendarysurvivaloverhaul:heart_fragment` num pool raro. Hoje ele vem pelo GLM do LSO nas tabelas vanilla que somem.

**Portões de progressão:**
- **Por dia:** `minecraft:time_check` com `value: {min: N*24000}`, sem `period`. É a mesma fonte do dia do pack (dayTime do overworld).
- **Por capítulo:** `entity_properties` com Tags (os stages são tags do jogador). Sem jogador (um funil, por exemplo), o item com portão não sai.
- **Combinação:** `any_of`, para que o que vier primeiro libere.

**Pools reutilizáveis** (`apocalypse:pools/<nome>`; itens, IDs e pesos detalhados no anexo `frente2-pesquisa.md` §5.2, corrigidos pela crítica):

| Pool | Conteúdo | Portão |
|---|---|---|
| `comida_lixo`, `comida_basica`, `comida_enlatada`, `agua` | vanilla, Create (chocolate, sweet roll), LSO (água purificada, sucos, cantil), leite condensado do lrtactical; com mod: latas do Rationcraft | — |
| `medico_basico` | LSO bandage, plaster, healing_herbs; lrtactical ibuprofeno, vaselina, goldenstar (`lrtactical:consumable` + `ConsumableId`) | — |
| `medico_avancado` | tonic, amoxicilina, morphine, CAR, medkit, poção de cura, AI-2, Surv12, CMS, bolsa de sangue | morphine/medkit D14; Surv12, CMS e AI-2 D30 ou `cap2_ok` |
| `ferramentas` | ferro com `set_damage` 0,2–0,7, chave do Create, chave de fenda do TFMG, martelo e alicate do IE | — |
| `sucata_t1` | ferro, cobre, liga de andesito, chapa de ferro, **chapa de latão (peso baixo)**, pólvora | — |
| `pecas_t2` | aço TFMG, mecanismos, tubo de elétron, componente de ferro IE, plástico/borracha | D30 ou `cap2_ok` |
| `pecas_t3` | heavy plate, componente de aço IE; **`gunpart_barrel` e `component_electronic` só com `cap5_ok`** | D90 + `cap3_ok`, só Z3 |
| `municao_t1/t2/t3` | `tacz:ammo` + `AmmoId`. O tier vem do **`docs/AMMO_MATRIX.md`** (`tacz:500mag` é T3; incluir `762x25`, `68x51fury`, `daffas_arsenal:water`, `elektrikal`). Funciona como tier mínimo, porque há calibres compartilhados | o mesmo da arma |
| `armas_t1` | pistolas e espingardas T1, sempre descarregadas (copiar o NBT de uma arma da bancada; `GunFireMode` varia) | — |
| `armas_t2` | ak47, m4a1, m16a1, mp5a5, ump45, uzi + `daffas_arsenal:aks74u`/`mp5k` | **`cap3_ok`** (não `cap2_ok`), só Z3 |
| `armas_t3` | mk14, scar_h, m1014, m700, svd | D180 **e** `cap5_ok`, só Z3+, peso ≤ 2% |
| **T4** | **nunca em baú** (só elites, bosses, Laboratório Zero e airdrop) | — |
| `explosivos` | molotov, fumaça, flash, M67/RGN (D30), termite do TFMG (D90). Sem C4 (WIP) | — |
| `protecao` | cota de malha, ferro, escudo, capacete de aço do TFMG, peitoral de aço do IE (D30), hazmat do Mekanism; Modern Mayhem só na base militar | — |
| `combustivel` | baldes de gasolina, diesel, querosene, GLP e óleo do TFMG; `immersiveengineering:jerrycan` com `{Fluid:{FluidName:"tfmg:gasoline",Amount:N}}` (D30) | — |
| `veiculo` | peças do IA, vela e cilindro do TFMG, **peças-chave da seção 4** | — |
| `papelada` | papel, livro, mapa, bússola, keycards do SecurityCraft | — |
| `raro_projeto` | `kubejs:projeto_*` com a regra do `progressao.js` (alto_forno `cap2_ok`; refinaria, escavadeira, armas_t3 e mekanism `cap3_ok`; armas_t4 e rede_me `cap5_ok`) | — |

**Tipo de prédio → loot:**

| Tipo | Fontes (o que sobrescrever ou rotear) | Conteúdo principal |
|---|---|---|
| Supermercado / loja | `lcmt:shopping_food_basic`, `shopping_vending_machine` | enlatada 2–4, básica 1–3, água 1–2, lixo; `empty` alto (saqueado) |
| Farmácia | rótulo no térreo de `lostcities:building7/8` (fase A); prédio próprio (fase C) | médico básico 2–4, avançado 0–1, água |
| Hospital | `lcmt:center*` (cleanroom) por enquanto; prédio próprio (fase C) | médico 2–3, avançado 1–2, hazmat, eletrônica |
| Delegacia | Nolando `police_station`; prédio próprio (fase C) | munição T1 1–2, arma T1 0–1 (contra `empty` alto), proteção, fumaça e flash, keycards, taser do SecurityCraft |
| Base militar | Big Lost City `tier_4`, `radiotowers:radio_tower_overrun_loot`, airdrop; quartel próprio (fase C) | munição T1–T2, explosivos, proteção (Modern Mayhem), MRE e latas, médico avançado, **peças-chave de veículo**, Projeto raro; Z3: arma T2, munição T3, pólvora do CBC |
| Posto de gasolina | `lcmt:highway/gas_station_1` (`inpart`), Nolando `gas_station` | combustível 1–2, ferramentas, salgadinho e chocolate, **Pneu Usado e Bloco de Motor** |
| Casa | Cinch's, Structory, `lcmt:cabin/cabin`, Big Lost City `tier_1` | comida básica, ferramentas, água, médico básico, munição T1 1/10, espingarda "do avô" 1/40 |
| Apartamento | `chestloot` com `isbuilding` | comida, água, papelada, sucata; porão → peças |
| Fábrica | `lcmt:factory_*` (`factory_maintenance_kit`, `factory_barrel_fuel`, `valuables`) | sucata T1, peças T2/T3, combustível, **Bloco de Motor Sucateado** |
| Escritório / prefeitura | `lcmt:town_office_supplies`, `town_valuables` | papelada, keycards, Projeto raro no cofre |
| Laboratório / centro | `lcmt:center_basic_components`, `center_advanced_components` | eletrônica T2/T3, médico avançado, hazmat, **Módulo de Injeção e Painel de Aviônica** |
| Restaurante | `lcmt:highway/restaurant_main_1` (`inpart`) | comida |
| Túnel de trem | `inpart: rail_dungeon*` | ferramentas, sucata, munição T1 |

**Fase 2 (LootJS):**
- bônus por zona (posição do baú a partir de (0,0)): Z2 +1 rolagem; Z3 +1 rolagem + pool raro;
- bônus em prédio infestado do Lost Souls (`LostSoulData.getSoulData`).

As tabelas devem ser **geradas por script** (`scripts/gen_loot_estruturas.py`, no estilo do `gen_tiers.py`). O script lê `TIERS.md` e `AMMO_MATRIX.md` e **falha** se uma arma ou calibre de tier N aparecer sem o portão N.

### 3.6 Prédios temáticos próprios (fase C)

Dá para fazer por datapack (os assets do LC são registros dinâmicos e carregam de `kubejs/data/apocalypse/lostcities/...` ao abrir o mundo).

**Ferramentas:**
- **Modo de edição:** `/lostcities editpart`, `exportpart <arquivo>` (grava com nome livre), `createpart` e `createbuilding`.
- **Cuidado com `/lostcities update`:** ele **mantém o ID original** e substitui o prédio no mundo todo. Para criar prédios novos, use `exportpart` ou renomeie.

**Ordem sugerida, um por versão:** farmácia (1×1) → delegacia (2×1) → hospital (2×2, 4–8 andares) → quartel/base militar (multibuilding urbano com `minSpawnDistance` 2.500) → heliponto.
- **Mobília:** blocos do Doomsday Decoration.
- **Loot:** cada prédio com sua `condition` (`"loot":"apocalypse:<tipo>_loot"`), com fallback.
- **Infestação:** entradas no Lost Souls (`excludedBuildings` e as listas dele) para infestar mais a delegacia e o quartel.
- **Spawner de "zumbi policial":** precisa de entrada de paleta **só com `tag`**, porque o `mob` ignora `tag`.
- **Esforço:** 60–100 h para os cinco prédios (estimativa do crítico; a do pesquisador, 40–70 h, era otimista).

---

## 4. Plano de veículos e helicópteros por peças

### 4.1 Por que não o MTS, e o que entra

O commit de remoção não diz o motivo. As evidências apontam para:
- ~148 MB de jars;
- modelos faltando no Trin Civil Pack;
- shaders do MTS incompletos;
- conflito declarado com o Dynamic Lights numa classe do Embeddium;
- veículos invisíveis (existe até um mod só para corrigir isso);
- uma bancada por tipo de peça, além de muitas teclas.

**O que entra:**
- **Ultimate Car Mod**, que monta por peças;
- **Civilian Aviation + SnAssets Particles**, os helicópteros;
- o **Immersive Aircraft** continua.

**Total:** +3 mods, ~35 MB, contra ~148 MB do MTS.
- Nenhum deles adiciona mob nem mexe em armas, projéteis ou afixos.
- As armas montadas das aeronaves usam pólvora ou TNT.

### 4.2 Peças

Legenda: 🔧 fabricada · 📦 só loot · ⚙️ fabricada a partir de peça de loot.

**Terrestre (UCM), capítulo 4 "Estradas Mortas", depois de Combustíveis:**

| Peça | Origem | Receita / fonte |
|---|---|---|
| Oficina (`car:car_workshop` + `car_workshop_outter`) | 🔧 + Projeto | aço TFMG + `tfmg:steel_mechanism` + **Projeto: Oficina Mecânica** (catalisador, mesma regra dos Projetos atuais) |
| Carroceria de madeira | 🔧 | original (o "carro de lata velha") |
| Carroceria SUV, esporte e transporte | 🔧 | `tfmg:heavy_plate` + chapas de aço. **A SUV só aceita `big_wheel`, que sobe bloco inteiro: é o veículo da wasteland** |
| Rodas | 🔧 / 📦 | `tfmg:rubber_sheet` + chapa de aço, ou **Pneu Usado** (`kubejs:pneu_usado`, posto e oficina) |
| Tanque | 🔧 | chapa de aço + `tfmg:steel_fluid_tank` |
| Bateria | 🔧 | `tfmg:lead_sheet` + `tfmg:capacitor_item` + ácido sulfúrico |
| **Motor 3 cilindros** | ⚙️ | **Bloco de Motor Sucateado** 📦 + 3 `tfmg:engine_cylinder` + 3 `spark_plug` + `crankshaft` (mechanical crafting) |
| **Motor 6 cilindros** | ⚙️ | 2× motor 3 cil + **Módulo de Injeção Eletrônica** 📦 + `tfmg:turbo` |
| **Motor de caminhão** | ⚙️ | Bloco de Motor + 4 `tfmg:diesel_engine_cylinder` + `transmission` + Módulo de Injeção |

- O UCM **não** permite fluido por motor: o "só diesel no caminhão" não existe.
- A montagem exige 1 carroceria, todas as rodas dela, exatamente 1 motor e no máximo 1 placa, 1 para-choque e 1 contêiner.

**Aéreo:** aviões no cap. 4, helicóptero leve no cap. 5 (IE), Ranger no cap. 7 (Mekanism).

| Peça | Origem | Receita / fonte |
|---|---|---|
| Casco, hélice, canos reforçados, motor do IA | 🔧 | alumínio do TFMG, `tfmg:screw`, `steel_pipe` (o motor já pede vela e ferro fundido do TFMG) |
| Hélice reforçada | 🔧 | hélice + 2 `immersiveengineering:component_steel` |
| **Kit de Rotor Militar** (`kubejs:kit_rotor_militar`) | 📦 | torre de rádio tomada, airdrop, Big Lost City `tier_4`, elite T3+, miniboss; **1 garantido na quest "Asas giratórias"** |
| **Painel de Aviônica** | 📦 (+ conserto) | airdrop, `lcmt:center_advanced_components`, Big Lost City `tier_3–4`. O **Painel Danificado** (3× mais comum) + `#forge:circuits/advanced` + 2 `component_electronic` conserta |
| Dragonfly (`civilian_aviation:bell47g*`, 4 cores) | ⚙️ | **Kit de Rotor** + motor + 2 hélices + canos + casco + chapas de aço |
| Ranger (`civilian_aviation:bell206_*`, 14 cores) | ⚙️ | Dragonfly + **Painel de Aviônica** + hélice reforçada + 2 componentes de aço |
| Quadricóptero / girodino | 🔧 | o quadricóptero ganha `tfmg:circuit_board` (drone de obra); o girodino continua a músculo (voo barato do início) |

**Anti-trava e anti-atalho:**
- As 4 peças-chave **não têm receita**: não saem de crushing, centrífuga, AE2 nem Ultimine.
- Cada uma tem pelo menos 3 fontes, mais 1 garantida por quest, e o painel tem rota de conserto.
- Com o Lootr, cada jogador tem o seu baú.
- A aeronave quebrada volta como item, e o carro tem kit de reparo, então a peça fica presa no veículo.

**Raridade inicial** (ajustar jogando):
- **Bloco de Motor:** ~12% em `factory_maintenance_kit`, 6% no barril de combustível da fábrica, 3% em `lostcitychest`.
- **Módulo de Injeção:** ~8% em `center_advanced_components`, 5% no Big Lost City tier 3–4.
- **Kit de Rotor:** ~10% na torre tomada, 6% no airdrop, 4% no Big Lost City tier 4, 2% em elite T3+, 15% em miniboss.
- **Painel de Aviônica:** ~5% no airdrop, 4% no centro avançado.

### 4.3 Combustível

**Immersive Aircraft** (vale também para o Civilian Aviation):
- versionar `pack/config/immersive_aircraft.json` **inteiro**, com `"version": 1` e `"name": "immersive_aircraft"`;
- `acceptVanillaFuel: false`;
- `fuelList` com `tfmg:kerosene_bucket` 24000, `tfmg:gasoline_bucket` 16000 e `tfmg:diesel_bucket` 12000 (o carvão dá 1600), sem `blaze_powder`.
- O slot aceita qualquer item da lista (`FuelSlot.mayPlace`), e o balde vazio volta.
- **Teste obrigatório:** depois do primeiro boot, o arquivo continua com a lista.

**Ultimate Car Mod:**
- `pack/defaultconfigs/car/fuel.toml`:
  ```toml
  ["car:bio_diesel"]
  efficiency = 100
  ["tfmg:gasoline"]
  efficiency = 100
  ["tfmg:diesel"]
  efficiency = 120
  ```
- Tag de fluido `car:gas_station` += `tfmg:gasoline` e `tfmg:diesel`, para a bomba aceitar e ser enchida por cano do Create.
- Remover a cadeia de biodiesel do UCM (`car:oilmill`, `backmix_reactor`, `blastfurnace`, `generator`, `split_tank`, `fluid_extractor`, `canola_oil`, `methanol`).
- Mundos que abriram com o UCM **antes** de existir o `defaultconfigs/car/fuel.toml` ficam só com biodiesel.

### 4.4 Integração

- **`progressao.js`:**
  - religar o stage `veiculo` (entidade `car:car`);
  - o stage `aviao` aceita `immersive_aircraft:` ou `civilian_aviation:`;
  - stage novo `helicoptero`.
- **Quests do capítulo 4**, com chaves novas no `gen_quests.py`: Oficina mecânica, Primeiro motor, Pé na estrada, Posto de combustível e Asas giratórias, mais o Ranger no cap. 7.
- **Teclas:** remapear o UCM em `defaultoptions/keybindings.txt` (por exemplo, ligar em K e buzina em B).
- **Design:** zumbi morto por atropelamento não solta o loot do `loot_armas.js` (o atacante é o carro). É bom contra farm, mas precisa ser documentado.
- **Descrição do CurseForge:** corrigir a frase do combustível (linha 45 em todas as branches; também a linha 212 na branch de remoção).

---

## 5. Plano de sons e texturas

### 5.1 Sons

1. **Configs, sem mod novo** (seção 6): SPR, `sound_rates`, Presence Footsteps e AmbientSounds.
2. **Sound Culling**, com `NEVER_CULL` para ambiente, TaCZ e horda.
3. **Ambience Mini** com uma pasta `ambience_music/` nos overrides.
   - **Faixas:** CC0 e CC-BY.
   - **Regras:**
     ```
     when (@in_game) begin
       horda → combate ($combatant_count >= N) → noite → explorar
     end
     ```
   - **Ligação com a horda:** o KubeJS faz `ambience_mini flag create horda` uma vez, e `flag update horda` no início (dia%7==0, tick 18000) e no fim (24000).
4. **Resource pack próprio** (o "Ambiente" ou um novo):
   - **Regiões e features do AmbientSounds** via `assets/ambientsounds/basic/...`:
     - **Cidade morta:** blockgroup de concreto, vidro, barras e blocos do LC/Doomsday, com céu aberto. Sons de vento entre prédios, metal rangendo, porta batendo e alarme de carro distante.
     - **Vento em altura.**
     - **Rádio perto das torres.**
   - **Sons de evento** tocados por `playsound` no KubeJS: sirene distante e coro de gemidos no início da horda, rádio de emergência.
   - O `low-count` da feature "cidade" precisa ser calibrado em jogo.
5. **Imersão leve:** ExtraSounds Next, Camera Overhaul (sem pitch) e EnhancedVisuals (testar com o Oculus e com o LAST DAYS).
6. **Só se o F3 mostrar saturação:** RSLS.
7. **Armas:** manter os gun packs. O SPR já dá reverb e oclusão aos tiros, e o Mob Senses trata a "audição". Não há pack de som de arma limpo para o TaCZ 1.2.0.

### 5.2 Texturas: a Opção A combina com "militar moderno"?

**Não exatamente.** O LAST DAYS é "bunker Fallout retrofuturista sujo".

**O que ele muda:**
- **Concreto:** as 16 cores viram chapa rebitada com matiz fraco, e as cidades perdem variedade de cor.
- **Itens:** o lingote de ferro vira engrenagem e o diamante vira célula, mas o nome pt_br continua o mesmo.
- **Fonte:** ela muda, e as letras acentuadas saem na fonte vanilla, ficando misturadas.
- **Logo do menu:** sai **achatado** no 1.20.1, porque o arquivo segue o layout da 1.19.
- **Mods:** não cobre nenhum. Create, Mekanism, IE, TFMG, AE2 e os baús do Lootr destoam.

**O que está certo no trabalho do outro worker:**
- **Ordem dos packs**, do topo para baixo: TZP → Ambiente → Apocalypse Gui → Mekanism CTM → LAST DAYS → Better Leaves.
- **Remoções:** Ashen, os três packs do Fusion e o Realistic Woods.
- **Licença:** como dependência do CF, a licença do LAST DAYS não pesa (dist true).

**Apocalypse Gui:**
- **Estado:** marcada **DISCONTINUED**, ARR e **dist false**. Só pode ir como dependência do CF.
- **Shader de texto:** deixa títulos brancos em GUIs claras de mod. Testar IE, Mekanism, AE2, Create, TFMG, JEI, Corpse, SecurityCraft e FTB Quests.

**Complementos recomendados**, sem mudar a Opção A:
1. **Logo próprio:** `minecraft.png` 1024×256 no pack Ambiente, que fica acima do LAST DAYS. Resolve o logo achatado.
2. **CMG: Parade Protocol**, acima do LAST DAYS: Create com cara militar.
3. **Lootr `vanilla_textures = true`:** baús de loot com a textura do LAST DAYS. Perde o aviso visual de "já aberto".
4. **Tactical PDA:** livro de quests vira tablet tático.
5. **TZP Modded Zombies:** mutantes e Rotten Creatures no estilo Tissou.
6. **Opcional:** FancyMenu + Drippy para menu e loading próprios.
7. **Militar "de verdade" no mundo:** vem do **conteúdo**, não da textura. Bases militares e a delegacia (seção 3), e equipamento do **Modern Mayhem** só no loot da base militar.

**Ordem final sugerida**, do topo para baixo:
1. TZP 2.7
2. TZP Modded
3. Ambiente (colormaps e logo)
4. Tactical PDA
5. Apocalypse Gui
6. CMG
7. Mekanism CTM
8. LAST DAYS
9. Better Leaves

**Plano B** se o LAST DAYS, beta de 2023, ou a Apocalypse Gui sumirem do CF:
- manter os sha1 nos `.pw.toml`;
- não depender da MegaPack, um fork não autorizado.

**Quem atualiza o pack:** o Default Options só aplica o `options.txt` na primeira abertura. O changelog deve explicar como ativar os packs novos.

---

## 6. Configs principais a aplicar (por mod)

| Mod | Arquivo | O que mudar |
|---|---|---|
| **Immersive Aircraft** | `config/immersive_aircraft.json` (arquivo completo, `"version": 1`) | `acceptVanillaFuel: false`; `fuelList` com os baldes do TFMG (seção 4.3) |
| **Ultimate Car Mod** | `defaultconfigs/car/fuel.toml`, config de servidor do UCM, `defaultoptions/keybindings.txt` | combustível TFMG; `car.horn_flee = false`; remapear R e H; tag `car:gas_station` (KubeJS `ServerEvents.tags('fluid')`) |
| **Lost Cities** | `config/lostcities/profiles/apocalipse.json` | `citySpawnDistance1` 400 / `citySpawnMultiplier1` 0; `citySpawnDistance2` 2500 / `citySpawnMultiplier2` 1.0; `scatteredChanceMultiplier` 1.5; opcional `generateSpawners: false` |
| Lost Cities | `defaultconfigs/lostcities-server.toml` | `avoidStructures` += estruturas grandes do Nolando (e do SI, se entrar) |
| Lost Cities (datapack) | `kubejs/data/lostcities/lostcities/conditions/{easymobs,hardmobs,chestloot}.json`, citystyle/worldstyle próprios | spawners só de zumbi; loot por prédio com fallback; seletores por distância |
| **In Control** | `config/incontrol/spawn.json`, `spawner.json`, `areas.json` | Z0 com `area`, −50% (excluir `hordes:*`); spawns extras com `"and":{"incity":true}`; `multibuilding` |
| **KubeJS** | `server_scripts/dificuldade.js`, novo `loot_estruturas.js`, `veiculos.js`, `startup_scripts/veiculos_itens.js`, `ambientacao.js` | zona por (0,0); tabelas `apocalypse:chests/*`; peças-chave e receitas; flag da horda e `playsound` |
| **Nolando Apocalypse** (datapack) | `kubejs/data/nolandoapocalypse/...` | `forge/structure_modifier/modded_zombies.json` → `forge:none`; `loot_tables/chests/additional_tacz_loot_*`, `blocks/weapon_crate`, `blocks/ammo_pile` sobrescritas; `structure_set` (3.4) |
| **Structory / Big Lost City / Cinch's / Radio Towers** (datapack) | `kubejs/data/<ns>/...` | pools de aldeão e illager vazios; spawners de aranha; loot sem totem e maçã encantada; `structure_set` |
| **Lootr** | config do Lootr | `vanilla_textures = true` (opcional) |
| **Sound Physics Remastered** | `config/sound_physics_remastered/soundphysics.properties` | `environment_evaluation_ray_count` 16–24; `ray_bounces` 3; `max_occlusion_rays` 8–12; `sound_distance_allowance` 2.0 (afeta também o servidor integrado); `max_sound_processing_distance` 128 |
| SPR | `sound_rates.properties` | `minecraft:entity.zombie.ambient=3`, `zombie.step=4`, `husk.*` 3–4, `drowned.ambient=2`, `attack_*_door=2`; `tacz:*` = -1. Acima do limite o som continua tocando, só sem o processamento do SPR: economiza CPU, não canais |
| **Presence Footsteps** | `config/presencefootsteps/userconfig.json` | `maxSteppingEntities` 16–24 (o que realmente reduz); volume 60–70 |
| **AmbientSounds** | `config/ambientsounds-client.json` + RP | manter `volume` 1; menos pássaros e mais vento; `scanStepAmount` só se o spark mostrar custo |
| **Sound Culling** | config do mod | preset `balanced`; `NEVER_CULL` para `ambientsounds:*`, `tacz:*` e os sons de horda |
| **Camera Overhaul** | `cameraoverhaul.toml` | fatores verticais (pitch) = 0; roll leve |
| **Modern Mayhem** (se entrar) | config de servidor | `DARKNESS_MODE = VANILLA`; itens só via loot |
| **Simple Hearts** | `kubejs/data/minecraft/loot_tables/entities/zombie.json` | com `killed_by_player` |
| **Apotheosis Modern Ragnarok** (se subir para 8.1.1) | `kubejs/data/apotheosis_modern_ragnarok/affixes/all_gun/special/background_reload.json` | desligar, se não quiser o afixo |
| **Xaero's Minimap** | `xaerohud.txt` / config | opcional: desligar o radar de hostis (entrega a posição dos zumbis e briga com o Mob Senses) |
| **Almost Unified** | `config/almostunified/unify.json` | conferir `cast_iron` (TFMG × CBC) |
| **Hidratação LSO** (se entrar o Rationcraft ou o SI) | `kubejs/data/<ns>/legendarysurvivaloverhaul/thirst/consumables/<item>.json` | `[{"hydration":N,"saturation":F}]` para as bebidas |

---

## 7. Ferramenta e fluxo de teste recomendado

**Conclusão:** servidor dedicado headless, com um driver Python só de stdlib, RCON próprio e um autoteste em KubeJS. Nenhum MCP pronto serve:
- yuniko e os outros via mineflayer: só 1.21.x e vanilla;
- mineflayer com Forge: o handshake FML3 só existe no git (o npm é de 2016) e há um bug aberto com o TaCZ;
- Forge GameTest: desligado em produção no 1.20.1;
- Baritone: v1.10.5 para 1.20.1, mas não ajuda num servidor modded.

### 7.1 Fluxo

**Pré-condições:**
- Python 3.13 e Java 21.0.8.
- Forge 47.4.32 instalado em `test/server` do checkout principal. As worktrees não têm `test/` nem `tools/`: usar o caminho absoluto, ou criar `test/server-<run>` por execução para não colidir com outro worker.

**Etapas:**
1. **Jars e dependências:**
   - `python -I scripts/fetch.py pack tools/jarcache`;
   - `python -I scripts/deps.py tools/jarcache`, que deve sair com código ≠ 0 se faltar algo (no PowerShell não há `grep`).
2. **Sincronizar:** `sync_server.py`.
   - **Melhoria:** apagar `kubejs/` e `config/` do servidor antes de copiar (hoje scripts que saíram do pack continuam no servidor de teste) e copiar o `test-kit/`.
   - **Lockfile:** não apagar com o servidor rodando.
3. **Boot** pelo driver novo `scripts/teste_servidor.py`:
   - **Mundo:** mundo novo com seed fixa, `server-ip=127.0.0.1`, `enable-rcon=true`, **`rcon.port` / `rcon.password`** (com ponto; o esboço da pesquisa usava hífen e desligava o RCON) e senha aleatória.
   - **Espera:** timeout de 300 s esperando `Done (`, depois retry de ~30 s até o listener do RCON subir (ele sobe **depois** do "Done").
   - **Processo:** `BELOW_NORMAL_PRIORITY_CLASS` e `-XX:ActiveProcessorCount=4`.
4. **Bateria de comandos.**
   - **Por RCON**, só comandos síncronos. A sentinela vai **depois** do 1º pacote de resposta, senão o vanilla fecha a conexão.
   - **Por stdin, lendo o `latest.log`** (marcados com `!` abaixo): comandos assíncronos, como spark e `kubejs export`.
   ```
   apoc_selftest                                        => .   (e "SELFTEST OK" no log)
   forceload add -64 -64 63 63                          => Marked
   forceload add 1936 1936 2063 2063                    => Marked
   locate structure radiotowers:radiotower              => The nearest
   place structure radiotowers:radiotower 2000 80 2000  => Generated structure
   place template apocalypse:laboratorio_zero 3000 60 3000 => Loaded template   (forceload da caixa antes)
   setblock 0 -60 0 minecraft:air
   setblock 0 -60 0 minecraft:chest                     => Changed the block
   loot insert 0 -60 0 loot radiotowers:chests/airdrop_loot => Dropped [1-9]
   data get block 0 -60 0 Items                         => Items
   summon minecraft:skeleton 0 100 0
   execute if entity @e[type=minecraft:skeleton]        => Test failed   (regra onjoin do In Control)
   apoctest receitas
   apoctest kill "minecraft:zombie" - 200               (com aspas)
   ammomatrix_teste receitas
   forge tps                                            => Mean TPS
   ! spark healthreport --memory
   @chunky 500  (world/center/radius/start; espera "Task finished for")
   forge tps                                            => Mean TPS
   ! spark tps
   ```
   - **Para cada tabela nova:** repetir o bloco `setblock air` / `chest` / `loot insert` / `data get`.
   - **Para cada estrutura nova:** `place structure` dentro de área com `forceload`.
5. **Relatório:**
   - `stop` **pelo stdin**: via RCON o socket fecha e o script morre antes do relatório.
   - Esperar o processo terminar e reler `latest.log` e `logs/kubejs/{startup,server}.log`.
   - Classificar com a lista `CONHECIDOS` do `debug_instancia.py` mais regex: crash, dependência faltando, mixin, receita, loot, worldgen e `Can't keep up`.
   - **FALHA:** `[ERROR]` do KubeJS fora de `CONHECIDOS`. **Não** usar a linha `Loaded N/N … 0 errors`, que sai antes das receitas, nem `kubejs errors server`, que conta warnings.
   - Gravar `test/reports/<versão>-<data>.{md,json}` com boot, pregen, cps, MSPT, heap e erros por categoria. Comparar com o último. Código de saída 0 se não houver falha.
6. **Opcional e experimental:** cliente sem janela com o **HeadlessMC** (`headlessmc-launcher-windows-x64.exe` 3.0.0-RC9, que é o "latest", não pré-release) mais o `mc-runtime-test-1.20.1-forge-latest.jar`.
   - **Limite:** o Embeddium não roda com o LWJGL stub, e o **Flywheel vem dentro do Create e não sai**. Pode ser inviável.
   - **Uso:** tratar como experimento até um boot passar, sempre numa instância isolada e **nunca** com o dono jogando.

**Autoteste KubeJS** (`test-kit/kubejs/server_scripts/zz_selftest.js`, fora de `pack/`):
- **O que confere:** mods carregados, itens, loot tables (`!= LootTable.EMPTY`), receitas, estruturas e templates.
- **Saída:** loga `SELFTEST OK/FAIL` e expõe `/apoc_selftest` (esboço no anexo `frente7-pesquisa.md` §6.2).
- **Listas de IDs:** geradas por script a partir de `kubejs/`, `data/` e das quests.
- **Itens próprios deste item 231 a verificar:**
  - nenhuma receita produz `civilian_aviation:bell47g*` sem o kit de rotor;
  - as tabelas `lcmt:chests/...` contêm as peças;
  - `config/immersive_aircraft.json` mantém a `fuelList` depois do boot;
  - nenhuma arma ou calibre de tier N fica sem o portão N.

**O que o servidor não testa sem jogador:**
- spawn natural e hordas (`pauseEventServer=true`);
- comandos do Lost Cities;
- `kubejs errors`.

Para isso: sessão do dono com `debug_instancia.py`, ou o cliente headless como jogador (`--quickPlayMultiplayer`, experimental).

### 7.2 MCP (opcional)

- **Não é necessário.**
- **RCON interativo para o agente:** um MCP local de ~40 linhas (FastMCP). Registrar com `claude mcp add apoc-rcon -s local ...`; **nunca** `-s user`.
- **`langyo/minecraft-mod-mcp`:** tem build Forge 1.20.1 e controla o cliente. Só numa instância de teste, com o dono fora do jogo.
- **Libs RCON:** cliente próprio ou `aio-mc-rcon` 3.5.0 (MIT). Evitar `mcrcon` do PyPI (parado) e `rcon`/`mcipc` (GPL, arquivado).

---

## 8. Riscos e perguntas para o dono

### 8.1 Fases sugeridas

| Fase | Conteúdo | Mods novos | Mundo novo? |
|---|---|---|---|
| **A: correções e configs** | combustível do IA; spawners e chestloot do LC; pools e loot de Structory, Big Lost City, Cinch's e radiotowers; tabelas por tipo de prédio (KubeJS); zonas em `dificuldade.js` e In Control; configs de som; Lootr `vanilla_textures`; logo próprio; Simple Hearts; remover Day Count e CEI + Dragons Plus; teste automatizado (driver + selftest) | 0 | spawners e perfil sim; loot não |
| **B: conteúdo leve** | Nolando Apocalypse (com os 3 consertos); Sound Culling; Ambience Mini + trilha CC0; RP de ambiente e horda; CMG; Tactical PDA; TZP Modded; UCM + Civilian Aviation + SnAssets e peças-chave (se aprovado); Rationcraft + Voidless; Just Barricades; ExtraSounds, Camera Overhaul e EnhancedVisuals | 8–14 | sim (estruturas) |
| **C: prédios e extras** | prédios próprios do LC (farmácia → delegacia → hospital → base militar → heliponto); LootJS (bônus por zona e prédio infestado); Modern Mayhem só no loot militar; Survival Instinct, se aprovado, com saneamento | 1–4 | sim |

### 8.2 Riscos

1. **Crash de worldgen:** uma condição do LC sem entrada válida num contexto dá NPE ao gerar o chunk. Gerar as condições por script, sempre com fallback, e testar com Chunky num mundo novo.
2. **Erros silenciosos**, sem crash nem log:
   - ID de loot com `chests/` duplicado;
   - item inválido no `addItem`;
   - receitas por cor do Civilian Aviation;
   - config do IA sem `version`.

   O selftest precisa cobrir todos eles.
3. **Nolando sem os consertos:** Mutant Zombie em massa nas cidades dele depois do dia 20 e armas T3 no início.
4. **Furar os tiers:**
   - `armas_t2` com `cap2_ok`;
   - `gunpart_barrel` antes do `cap5_ok`;
   - Survival Instinct, LesRaisins Armor ou Modern Mayhem sem balanceamento (armadura acima da netherite somada a afixos do Apotheosis encosta no teto de 30);
   - CEI subindo afixos.
5. **Regras do pack:**
   - nenhum mod aprovado adiciona mob hostil;
   - TaCZ Tweaks, TaCZ Extras e ZeroContact (que mexem na bala) ficaram de fora;
   - o AMR 8.1.1 troca o gunsmithlib e só sobe depois de testar poção, gema e afixo nas balas.
6. **Hordas × desempenho:**
   - canais de som, Presence Footsteps e SPR na horda;
   - GeckoLib, se zumbis forem equipados com Modern Mayhem;
   - Weather2.

   Medir com spark numa horda real (dia 7) antes da release.
7. **Projetos frágeis no manifest:**
   - Apocalypse Gui (DISCONTINUED) e LAST DAYS (beta de 2023);
   - Sound Culling, Ambience Mini e Just Barricades: um autor só;
   - UCM parado desde 10/2025.

   Um fileID apagado quebra a instalação: ter plano B.
8. **Mundos existentes:**
   - estruturas, spawners e perfil só valem em chunks novos;
   - as tabelas novas valem para baús ainda não abertos;
   - `acceptVanillaFuel: false` deixa os aviões já abastecidos voarem até acabar o combustível;
   - o `fuel.toml` do UCM fica preso ao primeiro boot.

   Tudo isso precisa estar no changelog.
9. **`allowModDistribution`:**
   - **false:** Apocalypse Gui, TZP Modded e Wasteland Armor (fora da proposta);
   - **não lido** em alguns mods das frentes 1, 3 e 4.

   No app do CF não importa. Em launchers de terceiros exige download manual.
10. **Licença de áudio:** só CC0 e CC-BY com crédito; nada NC, ND ou SA. Conferir a página de cada faixa no dia de incluir.
11. **Teste sem atrapalhar o dono:** o pregen satura a CPU. Checar se a instância do CurseForge está aberta (pela `CommandLine` do `javaw.exe`) antes de qualquer pregen ou cliente.

### 8.3 Perguntas para o dono

1. **Carros de volta?** O Ultimate Car Mod é bem mais leve que o MTS (2,6 MB), monta por peças e roda com gasolina e diesel do TFMG. Topa trazer veículo terrestre de novo, ou fica só no ar (aviões e helicópteros)?
2. **Comida e conteúdo de sobrevivência:** qual destas?
   - (a) só os itens que já existem;
   - (b) Rationcraft, leve;
   - (c) Survival Instinct, muito conteúdo e estruturas, mas exige saneamento pesado: armaduras, bomba, nailgun, cura e minérios;
   - (d) Farmer's Delight + Provisioner's Delight, com cozinha, o que dá função ao Slice & Dice.
3. **SecurityCraft:** o bloco reforçado continua inquebrável para zumbis, ou fica atrás de aço do IE e limitado a portas e grades, com o Just Barricades como muralha quebrável?
4. **Remoções:** posso tirar Day Count, TaCZ JS, CEI + Dragons Plus e TxniLib (depois de teste)? E o Slice & Dice + Kotlin for Forge, editando a quest "Cozinha automática"?
5. **Prédios próprios do Lost Cities (fase C, 60–100 h):** vale o investimento, entregando um prédio por versão? Se não, o Doomsday Decoration pode sair.
6. **Equipamento militar:** quer Modern Mayhem (plate carrier, NVG, hazmat) **só no loot** da base militar?
7. **Texturas:** aceita o estilo "bunker retrofuturista" do LAST DAYS com os complementos (logo próprio, CMG, Lootr `vanilla_textures`, Tactical PDA)? Ou prefere procurar outra base mais "militar moderno"? Nenhuma alternativa melhor e estável foi encontrada.
8. **Música:** ok incluir faixas CC0/CC-BY no zip (alguns MB) e uma tela ou arquivo de créditos?
9. **AMR 8.1.1:** quer o afixo novo `background_reload`, que recarrega a arma no coldre e tira a tensão de recarregar sob pressão?
10. **Mundo novo:** as mudanças de mapa só aparecem em mundo novo, ou em chunks nunca gerados. Planeja começar um mundo novo nessa versão?
11. **Zona inicial:** a Z0 (400 blocos sem cidade e com metade dos zumbis) agrada? Ou prefere começar já perto de uma cidade?

---

## Anexos

`docs/item231-anexos/`, com pesquisa e crítica de cada frente:

| Frente | Pesquisa | Crítica |
|---|---|---|
| 1. Estruturas, mapa e worldgen | `frente1-pesquisa.md` | `frente1-critica.md` |
| 2. Loot por estrutura e comida | `frente2-pesquisa.md` | `frente2-critica.md` |
| 3. Veículos e helicópteros | `frente3-pesquisa.md` | `frente3-critica.md` |
| 4. Sons e imersão | `frente4-pesquisa.md` | `frente4-critica.md` |
| 5. Texturas | `frente5-pesquisa.md` | `frente5-critica.md` |
| 6. Auditoria dos mods | `frente6-pesquisa.md` | `frente6-critica.md` |
| 7. Teste automatizado | `frente7-pesquisa.md` | `frente7-critica.md` |

Quando a pesquisa e a crítica divergem, **vale a crítica**. Este relatório já incorpora as correções.
