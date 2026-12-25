# Frente 3: veículos e helicópteros montados por peças (pesquisa)

Data: 24/12/2026. Fase de pesquisa: nada foi alterado no repo.
Fontes: APIs do Modrinth (`api.modrinth.com/v2`), cfwidget (`api.cfwidget.com`, espelho dos dados do CurseForge), páginas do CurseForge e **inspeção dos jars**. Baixei cada jar numa pasta isolada (`%TEMP%/f3dl/<mod>`) e li `mods.toml`, `data/` e as strings das classes, sem executar nada. Também li a instância local do dono (`%USERPROFILE%\curseforge\minecraft\Instances\Apocalypse Survival`: config e `latest.log`).
Legenda: **[V]** verificado no jar ou na API · **[NV]** não verificado (precisa de teste no servidor ou de consulta manual).

---

## 0. Resumo e recomendação

| Papel | Mod | Por quê |
|---|---|---|
| Carros, caminhonete e caminhão | **Ultimate Car Mod** (henkelmax, `car`) | É o único que já monta o carro por peças, na Oficina (Car Workshop): carroceria, motor, rodas, tanque, para-choque e placa. Usa combustível líquido configurável (lista de fluidos e eficiência, mais tag da bomba). São 2,6 MB, sem mobs e sem dependências. Os atropelamentos causam dano (`car.damage_entities`). |
| Aviões (já está no pack) | **Immersive Aircraft 1.5.0** | Continua. O combustível vira TFMG pela config `fuelList` (ver o achado A). |
| Helicópteros | **Civilian Aviation 1.0.3** (add-on do IA) | Tem dois helicópteros de verdade: **Dragonfly** (Bell 47G) e **Ranger** (Bell 206). As receitas usam peças do IA (motor, hélice, casco, canos reforçados), o sistema de combustível é o do IA, e a receita é `crafting_shaped` comum, fácil de trocar por KubeJS. |
| (opcional) Combustível em barril | Immersive Aircraft x Immersive Engineering (`iaie`) | Faz os aviões queimarem fluido de um barril de metal do IE (tag `iaie:fuel`). **Não é necessário**: a rota pela config do IA resolve. |

**Não recomendo:**
- Superb Warfare: armas próprias concorrendo com o TaCZ, um mob hostil próprio, veículos movidos a FE e já prontos por "blueprint", e embute Rhino, Flywheel e Ponder no jar.
- Valkyrien Skies 2 + Eureka/Clockwork: física pesada, Clockwork em beta aberto, mais uma dependência (Kelvin), e não é "achar peças".
- Simple Planes: parado desde 07/2024.
- MrCrayfish's Vehicle Unofficial: port de terceiros, sem receita de helicóptero e só com fuelium.
- Archer's Helicopter: beta sem receitas de sobrevivência.
- Create Aeronautics: só existe para 1.21.1.

**Desenho em uma frase:** as peças comuns (carroceria, rodas, tanque, casco, hélice) são **fabricadas** no tier TFMG. As **peças-chave** só vêm de **loot**:
- Bloco de Motor Sucateado: oficina e posto.
- Módulo de Injeção: centros técnicos e cidade grande.
- Kit de Rotor Militar e Painel de Aviônica: torre de rádio tomada, airdrop e elites.

Cada peça-chave tem pelo menos 3 fontes e uma quest que dá 1 garantida, seguindo a regra "ninguém trava" do `docs/PROGRESSAO.md`. Combustível: baldes de gasolina, diesel e querosene do TFMG no IA (`fuelList`) e fluidos do TFMG no UCM (config `fuel` + tag `car:gas_station`).

---

## 1. Achados no pack e na instância (importantes)

### A. Hoje os aviões NÃO queimam combustível do TFMG [V]
- Não existe `pack/config/immersive_aircraft.json` em nenhuma branch (`main`, `hotfix/26.12.5.1`, `release/26.12.6.0`).
- A config da instância está no padrão: `"acceptVanillaFuel": true` e `"fuelList": {"minecraft:blaze_powder": 1200}`.
- O código do IA (`immersive_aircraft/util/Utils`, `EngineVehicle`) aceita **só itens**: a `fuelList` (ID do item → ticks) e, com `acceptVanillaFuel`, o tempo de queima de fornalha do Forge (`ForgeHooks.getBurnTime`).
- Os baldes do TFMG não têm tempo de queima (o jar do TFMG só define burn time para coque e fossilstone).
- **Resultado:** os aviões voam com carvão, madeira e **balde de lava** (fornalha = 20000 ticks).
- A descrição do CurseForge (`docs/curseforge/descricao.md`, linhas 45 e 216) diz "Planes run on TFMG gasoline, diesel and kerosene. Lava is not a fuel". **Isso não é verdade para o IA.** Era verdade só para o MTS, via `mtsconfig.json`, que já saiu.
- O `EngineVehicle` usa `getCraftingRemainingItem`: um balde gasto volta como balde vazio [V nas strings da classe; NV em jogo].

**Correção proposta (independente da Frente 3):** criar `pack/config/immersive_aircraft.json` com `acceptVanillaFuel: false` e `fuelList` com `tfmg:gasoline_bucket`, `tfmg:diesel_bucket` e `tfmg:kerosene_bucket` (ver a seção 6.4).

### B. Prováveis motivos da saída do MTS (o commit `70556bd` não diz o motivo; inferido por evidências)
1. **Peso:** os 4 jars somavam ~148 MB (MTS 6,9 MB, Official Pack V30 71 MB, Trin Civil Pack 60 MB, Trin Parts 10 MB) [V, tamanhos na instância]. Isso pesa no tempo de carga e na RAM, num pack que recomenda 8 GB.
2. **Erros e avisos no log** (`latest.log` da instância) [V]:
   - `MTSERROR` de compatibilidade legada (`Could not do model-based legacy compats on mtsofficialpack:engineamci4`, `For input string: "roller2"`);
   - modelos de item faltando no Trin Civil Pack (`FileNotFoundException: mts:models/item/iv_tcp_v3_civil...`);
   - shaders próprios do MTS sem uniforms (`mts_entity_lights could not find uniform Light0_Direction`);
   - **`Mod(s) [mts, sodium_dynamic_lights] are modifying Embeddium class LightDataAccess, which may cause instability`**;
   - `Picking on: [ENTITY] mts:builder_existing gave null item`.
3. **Problemas de render conhecidos:** existe até um mod à parte, "[MTS] IV Render Fix", para veículos que ficam invisíveis depois de teleporte ou recarga de chunk.
4. **UX:** cada tipo de peça tem a sua bancada, a montagem é com chave inglesa, há muitos atalhos de teclado (num pack que já briga por teclas com o TaCZ), bomba de combustível própria e 3 arquivos de config criados no primeiro uso, com aviso no chat. As 4 quests de veículos (oficina, bancos e chave, dirigir, posto) mostram a quantidade de passos.
5. **Escopo:** o MTS e os packs trazem armas e decoração próprias, fora do eixo TaCZ e indústria.

### C. Onde encaixar o loot (tabelas que existem nos mods do pack) [V nos jars]

| Tema da peça | Tabela de loot | Estrutura |
|---|---|---|
| Oficina | `lcmt:chests/factory_maintenance_kit` | Lost Cities Modern Tweaks (fábrica) |
| Posto / combustível | `lcmt:chests/factory_barrel_fuel` | LCMT (barril de combustível) |
| Componentes eletrônicos | `lcmt:chests/center_basic_components`, `lcmt:chests/center_advanced_components` | LCMT (centro técnico) |
| Cidade grande | `big_lost_city:chests/tier_1..tier_4` | Big Lost City |
| Base militar | `radiotowers:radio_tower_overrun_loot`, `radiotowers:chests/airdrop_loot` (sobrescrita no pack), `radiotowers:airdrop_loot_hard` | Radio Towers & Airdrops |
| Genérico de cidade | `lostcities:chests/lostcitychest`, `lostcities:chests/raildungeonchest` | The Lost Cities |
| Casas | `cinchsabandonedhouses:chests/*` | Cinch's |

[NV] Não confirmei que os prédios do LCMT (39 buildings, citystyles próprios) aparecem com o perfil `apocalipse` (`worldStyle: standard`). Antes de depender das tabelas `lcmt:*`, testar com `/locate` ou com um voo de reconhecimento.
Não existe "aeroporto" nem "base militar" de verdade no worldgen atual. O papel militar fica com a torre de rádio tomada e os airdrops. Um "hangar" ou "posto" próprio exigiria criar prédios no Lost Cities (ver os riscos).

---

## 2. Tabela comparativa

| Mod | 1.20.1 Forge | Última versão | Peças nativas | Helicóptero | Combustível externo | Peso | Veredito |
|---|---|---|---|---|---|---|---|
| Ultimate Car Mod | sim | 1.0.45 (23/10/2025) | **sim** (Oficina) | não | **sim** (config + tag) | 2,6 MB | **usar** |
| Immersive Aircraft | sim (no pack) | 1.5.0 (12/09/2026) | parcial (peças → receita) | quadricóptero e girodino | **sim** (`fuelList`, por item) | 2,4 MB | **manter** |
| Civilian Aviation | sim | 1.0.3 (21–26/10/2026) | parcial (peças do IA) | **sim** (2) | o do IA | 31 MB | **usar** |
| IA x IE (`iaie`) | sim | 1.2 (05/08/2026) | — | — | sim (fluido no barril IE) | 32 KB | opcional |
| Superb Warfare | sim | 0.8.9.2 (30/09/2026) | sim (mesa + blueprints) | sim (AH-6, Mi-28) | não (FE) | 42 MB | não |
| Valkyrien Skies 2 | sim | 2.4.11 (10/04/2026) | construção por blocos | só com addons | — | 28 MB | não |
| Eureka | sim | 1.7.0 (17/12/2026) | blocos | não (dirigível) | — | 0,6 MB | não |
| Clockwork (VS) | sim | 0.5.7.2 (28/11/2026), beta | blocos | propulsores | — | 11 MB | não |
| Create Aeronautics | **não** (só 1.21.1) | — | — | — | — | — | inviável |
| Simple Planes | sim | 5.3.3 (16/07/2024) | parcial (mesa + motor) | sim | sim (datapack) | 0,9 MB | reserva |
| MrCrayfish's Vehicle Unofficial | sim | 1.20.1.20260413 | sim (estação + motor + rodas) | entidade existe, sem receita | só fuelium [NV] | 4,6 MB | não |
| Archer's Helicopter (acheli) | sim | 0.0.2-BETA (28/03/2025) | não | sim | não | — | não |
| Limitless Vehicle | sim | 0.6.3 (29/11/2026) | datapacks | depende dos packs | [NV] | — | não |
| DragN's Valiant Vehicles | sim | 1.5 (05/04/2026) | não (carro pronto) | não | [NV] | — | não |
| Warium + Valkyrien Warium | sim | 1.3.12 / 1.2.0 | — | — | querosene própria | — | não (bélico, VS) |

---

## 3. Fichas

### 3.1 Ultimate Car Mod
- **Slug:** CF `ultimate-car-mod` (id **267458**), Modrinth `ultimate-car-mod` (DCPUF5Rv). Autor: henkelmax. modId `car`.
- **Arquivo 1.20.1 Forge:**
  - `car-forge-1.20.1-1.0.45.jar`, CF fileId **7141961**, 23/10/2025, tipo **beta** no CF [V];
  - o projeto foi atualizado em 18/12/2026, mas só para versões novas do MC; o ramo 1.20.1 está parado desde 10/2025.
- **Dependências:** Forge ≥47 e MC 1.20.1. JEI, The One Probe e Jade são opcionais [V mods.toml]. **Lado:** ambos.
- **Licença:** "All rights reserved" [V mods.toml]. Está no CF, então o modpack do CF referencia por projectID/fileID sem redistribuir. `allowModDistribution` [NV]: a API do CF bloqueou (403); isso só afeta launchers de terceiros.
- **Sistema de peças** [V nas classes `entity/car/parts/Part*`]:
  - a montagem é na **Oficina** (multibloco 3×3: `car:car_workshop` no centro e 8 `car:car_workshop_outter`);
  - as peças entram na GUI e o carro "nasce";
  - peças: carroceria (`car:<madeira>_body`, `car:big_<madeira>_body`, `car:<cor>_sport_body`, `car:<cor>_suv_body`, `car:<cor>_transporter_body`), motor (`car:engine_3_cylinder`, `car:engine_6_cylinder`, `car:engine_truck`), rodas (`car:wheel`, `car:big_wheel`), tanque (`car:small_tank`, `medium_tank`, `large_tank`), para-choque (`car:<madeira>_bumper`), porta-placa (`car:<metal>_license_plate_holder`) e contêiner (`car:<cor>_container`, `car:<cor>_tank_container`);
  - extras: `car:battery`, `car:key` (receita especial `car:crafting_special_key`), `car:repair_kit`, `car:canister` (galão), `car:gas_station` (bomba);
  - [NV] a regra exata de "peças obrigatórias por carroceria" (4 ou 6 rodas, tanque, motor) precisa de teste em jogo.
- **Receitas:** `crafting_shaped` comuns com ID `car:<nome>` (ex.: `car:engine_3_cylinder` = 3 sílex + 3 pistões de motor + 3 blocos de ferro; `car:wheel` = 4 lã preta + ferro) [V]. Trocar por KubeJS é direto (`event.remove({id:'car:engine_3_cylinder'})`).
  - Tipos próprios: `car:blast_furnace`, `car:oil_mill` e `car:energy_fluid_producer` (cadeia do biodiesel; dá para remover).
- **Combustível** [V nas strings de `ServerConfig` e `FuelConfig`]:
  - `machines.gas_station.valid_fuels` aceita tag (padrão `#car:gas_station` = `car:bio_diesel`) → basta adicionar os fluidos do TFMG à tag de fluido `car:gas_station` por KubeJS;
  - config dinâmica `fuel` (`FuelConfig`: fluido → eficiência; padrão `car:bio_diesel`) → adicionar `tfmg:gasoline` e `tfmg:diesel`. [NV] O nome e o local exatos do arquivo (provavelmente `serverconfig` do mundo, gerado na 1ª carga) e se ele é copiado de `defaultconfigs/` precisam de teste;
  - outras chaves úteis: `car.road_blocks.blocks` e `#car:drivable_blocks` (onde o carro anda na velocidade cheia; incluir `tfmg:asphalt` e o asfalto e concreto das estradas do Lost Cities), `car.offroad_speed_modifier`, `car.onroad_speed_modifier`, `car.damage_entities`, `car.collide_with_entities`, `car.horn_flee` (a buzina espanta mobs), `car.use_battery`, eficiência e velocidade por peça.
- **Mobs:** nenhum. Adiciona a profissão de aldeão `gas_station_attendant` (tem textura de zumbi-aldeão), sem spawn próprio [V].
- **Problemas conhecidos:**
  - não achei bug relatado com Embeddium, Oculus ou Create 6 [NV, nada encontrado em busca];
  - o carro sobe laje e rampa, mas provavelmente não sobe bloco inteiro [NV] → no wasteland com escombros ele rende mais em estradas e highways;
  - o barulho do motor pode atrair zumbis com o Mob Senses [NV; bom para o tema].

### 3.2 Immersive Aircraft (já no pack)
- CF `immersive-aircraft` (**666014**), arquivo `immersive_aircraft-1.5.0+1.20.1-forge.jar` fileId **8865821** (12/09/2026). Modrinth x3HZvrj6. Licença **GPL-3.0** [V]. Ambos os lados. Sem dependências obrigatórias (Ad Astra é opcional).
- **Aeronaves** [V em `data/immersive_aircraft/aircraft`]:
  - `biplane`, `bamboo_hopper`, `airship`, `cargo_airship`, `warship`;
  - **`quadrocopter`**: rotorcraft com motor e slot de combustível ("Perfect for building, and that's about it", lento; é um mini-helicóptero de obra);
  - **`gyrodyne`**: rotorcraft movido a músculo, **sem combustível** ("Muscle-powered copter").
  - **Não há helicóptero "de verdade"** no IA base; quem traz é o Civilian Aviation.
- **Peças e receitas** (todas `minecraft:crafting_shaped`, ID `immersive_aircraft:<nome>`) [V]:
  - casco `hull` = toras + ferro;
  - motor `engine` = já trocado no pack (vela e ferro fundido do TFMG);
  - hélice `propeller` = 5 de ferro;
  - caldeira `boiler` = cobre + fornalha;
  - vela `sail` = tapete + linha;
  - upgrades: `enhanced_propeller`, `eco_engine`, `nether_engine`, `steel_boiler`, `industrial_gears`, `sturdy_pipes`, `gyroscope`, `gyroscope_dials`, `gyroscope_hud`, `hull_reinforcement`, `improved_landing_gear`;
  - armas: `rotary_cannon`, `bomb_bay`, `heavy_crossbow`, `telescope`;
  - montagem: `biplane` = 3 cascos + motor + hélice; `quadrocopter` = motor + 4 hélices + 4 bambus; `gyrodyne` = 2 velas + 2 cascos + hélice.
- **Combustível:** config `config/immersive_aircraft.json` → `fuelList` (item → ticks) e `acceptVanillaFuel` [V]. Sem fluido. Para fluido existe o add-on `iaie` (3.4).
- **Outras opções da config:** `dropAircraft` (a aeronave quebrada vira item, então o kit não se perde), `weaponsAreDestructive`, `enableCrashExplosion`, `validDimensions`.

### 3.3 Civilian Aviation – Immersive Aircraft
- CF `civilian-aviation` (**1543732**), arquivo **"Civilian Aviation - 1.0.3 - 1.20.1 - Forge"**, fileId **9276186**, 21/10/2026 [V na página de arquivos do CF]. Modrinth `civilian-aviation` (`civilian_aviation-1.0.3-1.20.1-forge.jar`, 26/10/2026). Autores: Mr_Mulle e VellEagle.
- **Dependências obrigatórias** [V mods.toml]:
  - `immersive_aircraft` [1.1.0,), então o 1.5.0 serve;
  - `snassets_particles` [1.0.0,): **SnAssets Library – Particles**, CF 1627038, `snassets_particles-1.0.3.jar` fileId 9265781 (20/10/2026), multi-loader.
- **Lado:** ambos. **Licença:** All Rights Reserved; está no CF, então pode ser referenciado. `allowModDistribution` [NV].
- **Conteúdo** [V]:
  - helicópteros **`civilian_aviation:bell47g`** (Dragonfly, + variantes `_black/_blue/_olive`) e **`bell206_*`** (Ranger, 14 cores);
  - aviões `skyhawk`, `comanche`, `e500` (Eclipse), `vulcanair`, `trimotor`, `pzlp11` (Talon), `pzl37los` (Elk bomber);
  - armas `gunm1919`, `gunobserver`, `basicbomb_hardpoint`; `paint_spray`.
- **Receitas** (94, `minecraft:crafting_shaped`):
  - `bell47g` = 2 hélices + motor + canos reforçados + casco + ferro + lã;
  - `bell206_<cor>` = **`#civilian_aviation:bell47g`** + hélice reforçada + casco + 2 baús + ferro + lã (o Ranger é upgrade do Dragonfly);
  - `skyhawk` = biplano + ferro + lã.
  - Trocar: `event.remove({output:'civilian_aviation:bell47g'})` e `event.remove({id:/civilian_aviation:bell206_.*/})`.
- **Ficha do Ranger** [V]: `fuel 0.75`, slots `boiler` (combustível do IA), `booster` e 6 de upgrade, 5 assentos, inventário 5×4 + 2×(4×4).
- **Entidades:** `civilian_aviation:*`. **Atenção:** o stage `aviao` do `progressao.js` só olha o prefixo `immersive_aircraft:` e precisa incluir `civilian_aviation:`.
- **Problemas conhecidos:** nada encontrado [NV]. São 31 MB (modelos e texturas de 70+ variantes de cor). Dá para esconder as variantes no JEI.

### 3.4 Immersive Aircraft x Immersive Engineering (opcional)
- CF `immersive-aircraft-x-immersive-engineering` (**1516454**), `iaie-1.2-1.20.1.jar` fileId **8581145** (05/08/2026). Modrinth lcVSP8hB. GPL-3.0. Ambos os lados. O 1.2 não declara dependências (o 1.0/1.1 pediam IA + IE).
- **Mecanismo** [V nas classes]:
  - mixins em `EngineVehicle` e `Utils` do IA;
  - itens com tag `iaie:fuel_tanks` (padrão `immersiveengineering:metal_barrel`) e NBT `tank{FluidName,Amount}` entram no slot de combustível;
  - fluidos com tag `iaie:fuel` (padrão `#immersiveengineering:drill_fuel`) queimam;
  - config `config/iaie-common.toml`: `disableSolidFuel` (padrão true) e `biodieselFuelTick`.
- **Risco:** o 1.2 saiu **antes** do IA 1.5.0 (12/09/2026); os mixins com o 1.5.0 estão [NV]. Pela UX (encher o barril, quebrar, pôr no avião), prefiro a rota pela `fuelList`.

### 3.5 Superb Warfare (SBW)
- CF `superb-warfare` (**1218165**), `superbwarfare-0.8.9.2-mc1.20.1-65d985a64-all.jar` fileId **9019882** (30/09/2026). Modrinth Cd3DYqzn. **GPL-3.0** [V].
- **Dependências:**
  - Kotlin for Forge (obrigatório no Modrinth; já está no pack);
  - `simplebedrockmodel` ≥2.5.1 (embutido);
  - **incompatível** com "Iris/Oculus & GeckoLib Compat" (`geckoanimfix`; o pack não tem).
  - **Jar-in-jar** [V]: Ponder 1.0.91, Flywheel 1.0.5, GeckoLib 4.4.6, Curios 5.14.1, Cloth Config 11.1.106, **rhino-1.8.1-SNAPSHOT**, simplebedrockmodel 2.5.1. O Flywheel e o Ponder disputam versão com o Create 6.0.8; o Rhino embutido ao lado do Rhino do KubeJS precisa de teste [NV].
- **Conteúdo** [V]:
  - 45 armas próprias e 45 veículos: AH-6 e Mi-28 (helicópteros), A-10, AC-130, tanques (M1A2, T-90A, ZTZ-99A…), BMP-2, Bradley, LAV, picape "Sodayo", caminhão, lanchas, drone;
  - minérios próprios (galena, scheelita, prata) por biome modifier;
  - **mobs com spawn natural:** `superbwarfare:senpai` (peso 20, grupos de 4) e `superbwarfare:steel_coil`;
  - loot modifiers globais que injetam blueprints nos baús vanilla.
- **Veículos:**
  - montados na `superbwarfare:vehicle_assembling_table`, receita `superbwarfare:vehicle_assembling` com módulos (ex.: AH-6 = 3 blocos de aço + módulo de armamento leve + bateria média + hélice grande + hélice + motor grande);
  - **movidos a energia FE** (`MaxEnergy`, `EnergyCostRate`), recarregados na `charging_station`. Para usar o TFMG seria preciso gerador → FE → estação.
- **Por que não:**
  1. duplica o eixo de armas: as armas do SBW não passam pelo Apotheosis Modern Ragnarok nem pelos tiers e Kits de Armeiro, e seria preciso remover ~470 receitas;
  2. traz um mob hostil próprio (dá para negar no In Control, mas é mais um item na lista);
  3. veículos militares fortes (tanque, A-10) desequilibram as hordas;
  4. explosões e destruição de terreno pesam no servidor;
  5. não usa o combustível do TFMG;
  6. o jar-in-jar arrisca conflito com Create e KubeJS.
- Os helicópteros AH-6 e Mi-28 são ótimos visualmente, mas o custo de integração não compensa.

### 3.6 Valkyrien Skies 2 + Eureka + Clockwork
- **VS2:** CF `valkyrien-skies` (258371), `valkyrienskies-120-2.4.11.jar` fileId 7906689 (10/04/2026). Licença Apache-2.0 (mods.toml) / LGPL-3.0 (Modrinth). Create opcional `[6.0.6,)`, então aceita o **6.0.8** [V]. Pede Kotlin for Forge.
- **Eureka:** CF `eureka-ships` (654384), 1.6.3 no CF (24/04/2026); 1.7.0 só no Modrinth (17/12/2026), com `valkyrienskies [2.4.10,2.4.13)` [V]. Apache-2.0.
- **Clockwork** (Modrinth `create-clockwork`, modId `vs_clockwork`): 0.5.7.2 (28/11/2026). Pede VS ≥2.4.8, **Create ≥6.0.7**, **Kelvin ≥0.5.2** e Architectury [V]. Apache-2.0. **Open Beta**, segundo o próprio autor.
  - Atenção: o slug `clockwork` no CF (596411) é **outro mod**, inspirado em Arcane.
- **Por que não:**
  - os veículos são construídos com blocos (é "montar", mas não por peças achadas);
  - física num thread próprio, com custo alto de servidor;
  - histórico de problemas de render com shaders e de interação com contraptions e entidades [NV no 2.4.11];
  - a curva de aprendizado é enorme;
  - não aproveita o combustível do TFMG sem mais addons.
- Seria outra frente ("construir embarcações"), não "achar e montar".

### 3.7 Create Aeronautics / "Create Simulated" / Sable
- O Modrinth `create-aeronautics` (licença própria "Simulated Project License") e o Sable **não têm versão 1.20.1 Forge** [V na API]. O slug `create-simulated` não existe. Inviável no 1.20.1.

### 3.8 Simple Planes (reserva)
- CF `simple-planes` (388908), `simpleplanes-1.20.1-5.3.3.jar` (16/07/2024); Modrinth 5.3.0. LGPL-3.0. Sem dependências.
- Tem `helicopter` (receita `simpleplanes:plane_workbench` com madeira) e motores furnace, liquid e electric.
- **Combustível líquido por datapack** [V]: `data/<ns>/plane_liquid_fuels/*.json` com `{"fluid":"tfmg:gasoline","burn_time_per_mb":34}`.
- Bom encaixe técnico, mas o ramo 1.20.1 está **parado há 2,5 anos** e as aeronaves são de madeira (estética fraca para o tema). Fica como plano B se o Civilian Aviation falhar.

### 3.9 Outros verificados
- **MrCrayfish's Vehicle Unofficial:**
  - CF 1511699, `Vehicle-Unofficial-1.20.1.20260413.jar` fileId 7921233; GPL-3.0; pede Framework ≥0.7.15;
  - estação de trabalho (`vehicle:workstation`, ex.: off-roader = 128 lingotes de ferro + painéis…), motores e rodas como itens;
  - as entidades `CompactHelicopter` e `Sofacopter` existem, mas **não há receita de helicóptero** [V];
  - combustível: fuelium próprio (não confirmei aceitação por tag [NV]);
  - port de terceiros (bay4lly), parado desde 04/2026.
- **Archer's Helicopter (acheli):** só beta 0.0.2 (03/2025), ARR. O autor diz que **ainda não tem crafting de sobrevivência** (vem por ovo de spawn).
- **Ultimate Plane Mod** (henkelmax): 1.20.1 só em alpha 1.0.8 (12/2023).
- **Limitless Vehicle (`ywzj_vehicle`):** 0.6.3, GPL; motor genérico guiado por datapacks com modelos Bedrock; os veículos vêm de packs separados. Imaturo para a nossa necessidade.
- **DragN's Valiant Vehicles:** carros prontos por crafting, sem peças.
- **Warium / Valkyrien Warium:** bélico e dependente de VS.
- **Add-ons do IA também verificados:**
  - Man of Many Planes 0.2.1 (CF 984493, CC-BY-NC-SA, aviões temáticos de Create);
  - Aviator Dreams Reloaded 1.2.8;
  - IA: Better Engines (`ia_engines` 3.0.2, pede Compressed Fuel e Architectury);
  - Create: Wrencheable Planes.
  - Nenhum traz helicóptero além do Civilian Aviation.
- **"Create: Aviate - Fuel Compatibility"** (mesmo autor do Civilian Aviation; liga combustíveis do TFMG ao "Create: Aviate"): não encontrei versão 1.20.1 [NV].
- **"CrashLand", "MCH port", "PTRLib":** não achei nenhum projeto 1.20.1 Forge com esses nomes no Modrinth nem no CF [NV, só busca por nome].

---

## 4. Desenho proposto

### 4.1 Mods
- **Entram:**
  - Ultimate Car Mod 1.0.45 (CF 267458/7141961);
  - Civilian Aviation 1.0.3 (CF 1543732/9276186) + SnAssets Library Particles 1.0.3 (CF 1627038/9265781).
- **Fica:** Immersive Aircraft 1.5.0.
- **Opcional:** `iaie` 1.2 (só se o dono quiser o barril do IE como tanque).
- **Total:** +3 mods (124 → 127), ~37 MB, contra ~148 MB do MTS.

### 4.2 Árvore de peças

Legenda: 🔧 fabricada · 📦 só loot · ⚙️ fabricada a partir de uma peça de loot

**Terrestre (UCM), capítulo 4 "Estradas Mortas" (depois de Combustíveis, cap. 3)**

| Peça (item) | Origem | Receita proposta / fonte |
|---|---|---|
| Oficina (`car:car_workshop` + `car_workshop_outter`) | 🔧 + Projeto | Aço TFMG + `tfmg:steel_mechanism` + **Projeto: Oficina Mecânica** (catalisador; rota de redesenho igual aos outros Projetos) |
| Carroceria de madeira (`car:*_body`) | 🔧 | como no original (carro "de lata velha", início) |
| Carroceria SUV / esporte / transporte | 🔧 | concreto + `tfmg:heavy_plate` + `#forge:plates/steel` |
| Rodas (`car:wheel`, `car:big_wheel`) | 🔧 / 📦 | `tfmg:rubber_sheet` ×4 + `#forge:plates/steel`; ou **Pneu Usado** (`kubejs:pneu_usado`, loot de oficina e posto) + aro |
| Tanque (`car:small/medium/large_tank`) | 🔧 | `#forge:plates/steel` + `tfmg:steel_fluid_tank` (o grande pede `tfmg:heavy_plate`) |
| Bateria (`car:battery`) | 🔧 | `tfmg:lead_sheet` + `tfmg:capacitor_item` + enchimento de `tfmg:sulfuric_acid` (bateria chumbo-ácido) |
| **Motor 3 cilindros** | ⚙️ | **Bloco de Motor Sucateado** 📦 + `tfmg:engine_cylinder` ×3 + `tfmg:spark_plug` ×3 + `tfmg:crankshaft` (mechanical crafting) |
| **Motor 6 cilindros** | ⚙️ | 2× motor 3 cil + **Módulo de Injeção Eletrônica** 📦 + `tfmg:turbo` |
| **Motor de caminhão** | ⚙️ | Bloco de Motor Sucateado + `tfmg:diesel_engine_cylinder` ×4 + `tfmg:transmission` + Módulo de Injeção |
| Galão (`car:canister`), bomba (`car:gas_station`) | 🔧 | aço TFMG; a bomba pede `tfmg:steel_mechanism` |
| Kit de reparo | 🔧 | como no original + `tfmg:screw` |

**Aéreo (IA + Civilian Aviation): aviões no cap. 4, helicóptero leve no cap. 5 (IE), Ranger no cap. 7 (Mekanism)**

| Peça | Origem | Receita / fonte |
|---|---|---|
| Casco (`immersive_aircraft:hull`) | 🔧 | `tfmg:aluminum_sheet` ×3 + toras tratadas do IE ou toras comuns + `tfmg:screw` |
| Hélice (`propeller`) | 🔧 | `tfmg:aluminum_sheet` ×4 + `create:shaft` |
| Hélice reforçada (`enhanced_propeller`) | 🔧 | hélice + `immersiveengineering:component_steel` ×2 |
| Motor (`engine`) | 🔧 | **já existe** (vela e ferro fundido do TFMG); proposta: + `tfmg:engine_cylinder` |
| Canos reforçados (`sturdy_pipes`) | 🔧 | `tfmg:steel_pipe` / `#forge:plates/steel` |
| **Kit de Rotor Militar** (`kubejs:kit_rotor_militar`) | 📦 | torre de rádio tomada, airdrop (pool própria), Big Lost City tier 4, elite tier ≥3, miniboss; 1 garantido na quest "Asas giratórias" |
| **Painel de Aviônica** (`kubejs:painel_avionica`) | 📦 (+ 🔧 de reparo) | airdrop, `lcmt:center_advanced_components`, Big Lost City tier 3–4; **Painel de Aviônica Danificado** 📦 mais comum + `#forge:circuits/advanced` + `immersiveengineering:component_electronic` ×2 conserta |
| Dragonfly (`civilian_aviation:bell47g`) | ⚙️ | **Kit de Rotor Militar** + motor + 2 hélices + canos reforçados + casco + chapas de aço |
| Ranger (`civilian_aviation:bell206_*`) | ⚙️ | Dragonfly + **Painel de Aviônica** + hélice reforçada + `immersiveengineering:component_steel` ×2 + 2 baús |
| Quadricóptero | 🔧 | como hoje + `tfmg:circuit_board` (fica como "drone de obra") |
| Girodino (sem combustível) | 🔧 | sugerir 2 velas de `tfmg:synthetic_leather`; mantém o voo barato a músculo no começo |
| Upgrades eletrônicos (`gyroscope_hud`, `gyroscope_dials`) | ⚙️ | pedem Painel de Aviônica Danificado |

**Como impedir que se fabrique tudo sem explorar**
1. As 4 peças-chave (Bloco de Motor Sucateado, Módulo de Injeção, Kit de Rotor Militar, Painel de Aviônica) **não têm receita**. Não saem de crushing, centrífuga, AE2 nem Ultimine. O tooltip diz onde achar.
2. O loot fica em estruturas temáticas (oficina, posto, centro técnico, torre militar, airdrop). Com o Lootr cada jogador tem o seu baú, então ninguém "rouba" a peça do outro.
3. **Anti-trava:**
   - cada peça-chave tem ≥3 fontes (estrutura + airdrop + elite ou miniboss);
   - a quest do capítulo dá 1 garantida;
   - o Projeto: Oficina Mecânica segue a regra dos Projetos (quest + redesenho + cópia);
   - o Painel de Aviônica tem rota de conserto (danificado + circuitos).
4. **Sem farm de peça:** a aeronave quebrada volta como item (`dropAircraft: true`, padrão); o carro do UCM tem kit de reparo. A peça-chave fica "presa" no veículo e o jogador cuida dele.
5. **Peso de raridade:**
   - Bloco de Motor: ~12% em `factory_maintenance_kit`, 6% em `factory_barrel_fuel`, 3% em `lostcitychest`;
   - Módulo de Injeção: ~8% em `center_advanced_components`, 5% em Big Lost City tier 3–4;
   - Kit de Rotor: ~10% em `radio_tower_overrun_loot`, 6% no airdrop, 4% em Big Lost City tier 4, 2% elite T3+, 15% miniboss;
   - Painel de Aviônica: ~5% airdrop, 4% `center_advanced_components`; o danificado é 3×.
   - Ajustar depois de jogar.

### 4.3 Combustível (TFMG)
- **Aviões e helicópteros (IA e Civilian Aviation):** `fuelList` com os baldes do TFMG; `acceptVanillaFuel: false` (fim do carvão e do balde de lava); tirar o `blaze_powder`.
  - Sugestão inicial: querosene 24000, gasolina 16000, diesel 12000 ticks por balde (carvão = 1600).
  - Querosene é o "combustível de aviação" e rende mais.
- **Carros (UCM):**
  - config `fuel`: `tfmg:gasoline` 1.0, `tfmg:diesel` 1.2 (ou só diesel nos motores de caminhão, se o UCM permitir por motor [NV]);
  - tag de fluido `car:gas_station` += gasolina e diesel do TFMG, para a bomba aceitar e se poder enchê-la com canos do Create;
  - remover as receitas da cadeia de biodiesel do UCM (`car:oilmill`, `car:backmix_reactor`, `car:blastfurnace`, `car:generator`, `car:split_tank`, `car:fluid_extractor`, `car:canola_oil`, `car:methanol`).
- [NV] Os IDs dos fluidos "flowing" do TFMG para a tag (provavelmente `tfmg:flowing_gasoline`). Conferir com `/kubejs dump_registry fluid` ou no JEI.

---

## 5. Integração com o que já existe
- `progressao.js`:
  - religar o stage `veiculo` com o prefixo `car:` (entidade `car:car`) [V];
  - o stage `aviao` deve aceitar `immersive_aircraft:` **ou** `civilian_aviation:`;
  - novo stage `helicoptero` (entidade começa com `civilian_aviation:bell` ou é `immersive_aircraft:quadrocopter`).
- **Quests (capítulo 4)** voltam com:
  - Oficina mecânica (Projeto), Primeiro motor (peça de loot), Pé na estrada, Posto de combustível (bomba + gasolina TFMG);
  - Asas giratórias (Kit de Rotor, dá 1 garantido), Ranger (cap. 7).
  - Usar chaves novas no `gen_quests.py` para não colidir com os IDs removidos.
- `docs/curseforge/descricao.md`: corrigir a frase do combustível (achado A).
- **In Control:** o UCM não adiciona mob. O Civilian Aviation não adiciona mob [V, só aeronaves e armas].
- **TaCZ / Apotheosis:** nenhum dos três mexe em armas, projéteis ou afixos (as armas do IA e do Civilian Aviation são montadas na aeronave e usam pólvora ou TNT).

---

## 6. Exemplos KubeJS (validar no servidor de teste; sintaxe KubeJS 6 / Rhino, `var` dentro de funções)

### 6.1 Itens (startup_scripts/veiculos_itens.js)
```js
StartupEvents.registry('item', event => {
  var peca = function (id, nome, raridade, onde) {
    event.create(id).displayName(nome).rarity(raridade).maxStackSize(16)
      .tag('kubejs:pecas_veiculo')
      .tooltip('§7Peça recuperada, não dá para fabricar.')
      .tooltip('§bOnde achar: §f' + onde)
  }
  peca('bloco_motor_sucata', 'Bloco de Motor Sucateado', 'uncommon', 'oficinas e postos das cidades')
  peca('modulo_injecao', 'Módulo de Injeção Eletrônica', 'rare', 'centros técnicos e arranha-céus')
  peca('kit_rotor_militar', 'Kit de Rotor Militar', 'epic', 'torres de rádio tomadas, airdrops, elites')
  peca('painel_avionica', 'Painel de Aviônica', 'epic', 'airdrops e centros técnicos')
  peca('painel_avionica_danificado', 'Painel de Aviônica Danificado', 'rare', 'airdrops e centros técnicos (conserte na bancada)')
  peca('pneu_usado', 'Pneu Usado', 'common', 'oficinas, postos, casas abandonadas')
  // Projeto novo, seguindo o padrão de progressao_itens.js (tag kubejs:projetos, catalisador)
  event.create('projeto_oficina').displayName('Projeto: Oficina Mecânica').maxStackSize(16).rarity('uncommon')
    .tag('kubejs:projetos').tooltip('§bLibera: §fOficina do Ultimate Car Mod')
})
```

### 6.2 Receitas (server_scripts/veiculos.js)
```js
ServerEvents.recipes(event => {
  // --- UCM: motores a partir de peça de loot (mechanical crafting do Create, como JSON: o pack não usa KubeJS Create)
  event.remove({ id: 'car:engine_3_cylinder' })
  event.custom({
    type: 'create:mechanical_crafting',
    pattern: ['SCS', 'CBC', 'SKS'],
    key: {
      S: { item: 'tfmg:spark_plug' }, C: { item: 'tfmg:engine_cylinder' },
      B: { item: 'kubejs:bloco_motor_sucata' }, K: { item: 'tfmg:crankshaft' }
    },
    result: { item: 'car:engine_3_cylinder' },
    acceptMirrored: false
  }).id('apocalypse:veiculos/motor_3_cilindros')

  event.remove({ id: 'car:engine_6_cylinder' })
  event.shaped('car:engine_6_cylinder', ['ETE', ' M '], {
    E: 'car:engine_3_cylinder', T: 'tfmg:turbo', M: 'kubejs:modulo_injecao'
  }).id('apocalypse:veiculos/motor_6_cilindros')

  event.remove({ id: 'car:engine_truck' })
  event.shaped('car:engine_truck', ['DDD', 'TBT', 'DMD'], {
    D: 'tfmg:diesel_engine_cylinder', T: 'tfmg:transmission',
    B: 'kubejs:bloco_motor_sucata', M: 'kubejs:modulo_injecao'
  }).id('apocalypse:veiculos/motor_caminhao')

  event.remove({ id: 'car:wheel' })
  event.shaped('car:wheel', [' R ', 'RPR', ' R '], { R: 'tfmg:rubber_sheet', P: '#forge:plates/steel' })
    .id('apocalypse:veiculos/roda')
  event.shapeless('car:wheel', ['kubejs:pneu_usado', '#forge:plates/iron']).id('apocalypse:veiculos/roda_pneu_usado')

  // Oficina com Projeto catalisador (mesmo padrão do projetos.js)
  var keepOf = Ingredient.of('kubejs:projeto_oficina')
  event.remove({ id: 'car:car_workshop' })
  event.shaped('car:car_workshop', ['SPS', 'MXM', 'SSS'], {
    S: '#forge:ingots/steel', P: keepOf, M: 'tfmg:steel_mechanism', X: 'minecraft:piston'
  }).keepIngredient(keepOf).id('apocalypse:projetos/oficina_ucm')

  // Cadeia de biodiesel do UCM fora: o combustível é do TFMG
  ;['oilmill', 'backmix_reactor', 'blastfurnace', 'generator', 'split_tank', 'fluid_extractor',
    'canola_oil', 'methanol'].forEach(function (n) { event.remove({ id: 'car:' + n }) })

  // --- IA: peças comuns no tier TFMG
  event.remove({ id: 'immersive_aircraft:propeller' })
  event.shaped('immersive_aircraft:propeller', ['A A', ' S ', 'A A'], { A: 'tfmg:aluminum_sheet', S: 'create:shaft' })
    .id('apocalypse:veiculos/helice')
  event.remove({ id: 'immersive_aircraft:hull' })
  event.shaped('immersive_aircraft:hull', ['LLL', 'AXA', 'LLL'], { L: '#minecraft:logs', A: 'tfmg:aluminum_sheet', X: 'tfmg:screw' })
    .id('apocalypse:veiculos/casco')

  // --- Civilian Aviation: helicópteros com peça-chave de loot
  event.remove({ output: 'civilian_aviation:bell47g' })
  event.shaped('civilian_aviation:bell47g', ['PKP', 'ESI', 'HII'], {
    P: 'immersive_aircraft:propeller', K: 'kubejs:kit_rotor_militar', E: 'immersive_aircraft:engine',
    S: 'immersive_aircraft:sturdy_pipes', H: 'immersive_aircraft:hull', I: '#forge:plates/steel'
  }).id('apocalypse:veiculos/helicoptero_dragonfly')

  // Ranger: troca a receita de cada cor (bell206_<cor>), mantendo o Dragonfly como base
  event.forEachRecipe({ type: 'minecraft:crafting_shaped', output: /civilian_aviation:bell206_.*/ }, function (r) {
    var out = r.originalRecipeResult.id
    event.remove({ id: r.getId() })
    event.shaped(out, ['WEW', 'CBC', 'AHA'], {
      W: 'minecraft:white_wool', E: 'immersive_aircraft:enhanced_propeller', C: 'immersiveengineering:component_steel',
      B: '#civilian_aviation:bell47g', A: 'kubejs:painel_avionica', H: 'immersive_aircraft:hull'
    }).id('apocalypse:veiculos/ranger_' + out.split(':')[1])
  })
  // (simplificação se forEachRecipe der trabalho: remover por regex e recriar a partir de uma lista fixa de cores)

  // Conserto do Painel de Aviônica (rota sem sorte)
  event.shapeless('kubejs:painel_avionica', ['kubejs:painel_avionica_danificado', '#forge:circuits/advanced',
    'immersiveengineering:component_electronic', 'immersiveengineering:component_electronic'])
    .id('apocalypse:veiculos/conserto_avionica')
})
```

### 6.3 Loot (server_scripts/veiculos_loot.js)
```js
// KubeJS 6: modifica as tabelas sem sobrescrever o JSON inteiro. [NV] confirmar a API exata (addPool/addItem/addEmpty).
ServerEvents.chestLootTables(event => {
  var pool = function (tabela, itens) {
    event.modify(tabela, function (t) {
      t.addPool(function (p) {
        p.rolls = 1
        itens.forEach(function (i) { p.addItem(i[0], i[1]) })
        p.addEmpty(100)
      })
    })
  }
  pool('lcmt:chests/factory_maintenance_kit', [['kubejs:bloco_motor_sucata', 14], ['kubejs:pneu_usado', 25]])
  pool('lcmt:chests/factory_barrel_fuel', [['kubejs:bloco_motor_sucata', 6], ['kubejs:pneu_usado', 15], ['tfmg:gasoline_bucket', 10]])
  pool('lcmt:chests/center_advanced_components', [['kubejs:modulo_injecao', 9], ['kubejs:painel_avionica_danificado', 12], ['kubejs:painel_avionica', 4]])
  pool('big_lost_city:chests/tier_4', [['kubejs:kit_rotor_militar', 5], ['kubejs:modulo_injecao', 6], ['kubejs:painel_avionica', 4]])
  pool('radiotowers:radio_tower_overrun_loot', [['kubejs:kit_rotor_militar', 12], ['kubejs:painel_avionica_danificado', 10]])
  pool('lostcities:chests/lostcitychest', [['kubejs:bloco_motor_sucata', 3], ['kubejs:pneu_usado', 8]])
})
// O airdrop já tem JSON próprio (kubejs/data/radiotowers/loot_tables/chests/airdrop_loot.json): acrescentar uma pool ali.
// Elites e minibosses: somar ao loot_armas.js e progressao.js (mesmo ponto onde sai o Projeto).
```

### 6.4 Configs
`pack/config/immersive_aircraft.json` (trecho; o resto fica como o padrão gerado):
```json
{
  "acceptVanillaFuel": false,
  "fuelList": {
    "tfmg:kerosene_bucket": 24000,
    "tfmg:gasoline_bucket": 16000,
    "tfmg:diesel_bucket": 12000
  }
}
```
[NV] Confirmar em jogo que o slot "boiler" aceita o balde e devolve o balde vazio. As strings mostram `getCraftingRemainingItem` no `EngineVehicle`.

Tags (server_scripts/tags.js):
```js
ServerEvents.tags('fluid', event => {
  event.add('car:gas_station', ['tfmg:gasoline', 'tfmg:diesel'])   // + flowing [NV ID]
})
ServerEvents.tags('block', event => {
  event.add('car:drivable_blocks', ['tfmg:asphalt', 'tfmg:asphalt_slab'])  // + blocos de rua do Lost Cities [NV quais]
})
```
UCM: na config dinâmica `fuel`, adicionar `tfmg:gasoline=1.0` e `tfmg:diesel=1.2` [NV arquivo e formato]. Na config de servidor do UCM: `car.damage_entities=true`, `car.offroad_speed_modifier` mais alto que o padrão (o mapa é quase todo fora de estrada).

---

## 7. Riscos
1. **Combustível do IA por balde** [NV em jogo]: se o slot não aceitar o balde, há dois caminhos. (a) `iaie` com o barril do IE; o risco é o mixin com o IA 1.5.0. (b) Um item KubeJS "Galão de Querosene" cheio no spout do Create (`create:filling`) e listado na `fuelList` (ele é consumido, não devolve o galão).
2. **Config `fuel` do UCM:** é uma config "dinâmica" (corelib do henkelmax), não uma ForgeConfig comum. Pode morar no mundo e não ser copiada de `defaultconfigs/`. Testar no `scripts/start_test_server.sh`; se for preciso, gerar o arquivo no primeiro load por script.
3. **UCM 1.20.1 parado desde 10/2025 e marcado "beta" no CF.** É estável e simples, mas não terá correções novas no 1.20.1.
4. **Terreno:** o carro do UCM provavelmente não sobe bloco inteiro [NV]. No wasteland e nas ruínas ele vale nas highways e ruas, e o avião ou helicóptero vale no resto. Ajustar a expectativa nas quests.
5. **Tabelas do LCMT podem não aparecer no perfil `apocalipse`** [NV]. Nesse caso, mover o peso para `lostcities:chests/lostcitychest`, Big Lost City e airdrop.
6. **Civilian Aviation:** 31 MB e 70+ variantes de cor (poluem o JEI; esconder por KubeJS ou JEI). Licença ARR: não colocar o jar em overrides, só referenciar pelo CF.
7. **Mundos existentes:** as quests do cap. 4 mudam de novo. Usar chaves novas no `gen_quests.py`.
8. **Ruído e atração:** o motor do carro e as hélices podem atrair zumbis com o Mob Senses e o Sound Physics [NV]. Tematicamente é bom, mas testar o tamanho das hordas atraídas.
9. **Multiplayer:** a chave do UCM (`car:key`) tranca o carro. As aeronaves do IA não têm tranca; o `dropAircraft` devolve o item a quem quebra.
10. **Desempenho:** os carros e aeronaves são entidades simples (sem física de blocos). Não espero impacto relevante, mas medir com o spark num teste de 4 jogadores com veículos [NV].
11. **Coisas que não deu para verificar via API:** `allowModDistribution` de todos (a API do CF devolveu 403). Só importa para launchers fora do CF; o pack é distribuído pelo CF.

## 8. Próximos passos sugeridos (quando sair da fase de pesquisa)
1. Servidor de teste com UCM, Civilian Aviation e SnAssets:
   - ver se o carregamento e o log ficam limpos (Embeddium e Oculus no cliente);
   - confirmar o balde do TFMG no IA;
   - confirmar a config `fuel` do UCM e as tags;
   - `/locate` das estruturas do LCMT.
2. Implementar o `veiculos_itens.js`, o `veiculos.js` e o `veiculos_loot.js`, a config do IA e as tags.
3. Quests do cap. 4 e stages; corrigir a descrição do CurseForge (achado A).
4. Teste de regras com script `zz_teste_*` (receitas originais removidas, peças-chave sem receita, loot presente).
