# Loot por tipo de prédio (gerado por scripts/gen_loot_estruturas.py)

Item 231, fases A e B. Cada baú rola os pools do tipo; cada pool sorteia um **grupo** (ou nada: "já saqueado") e o
grupo sorteia **um item**. Itens com portão só saem se a condição valer para quem abre o baú (Lootr: cada
jogador tem o seu baú) ou para o dia do mundo. O Apotheosis ainda aplica afixo e gema nas tabelas `chests/`.

Portões: `dN` = dia N do mundo; `capN` = capítulo N concluído (tag `capN_ok`). Armas e munição seguem
`docs/TIERS.md` e `docs/AMMO_MATRIX.md`: T1 livre, T2 `cap3`, T3 `cap5` + dia 180, T4 nunca em baú.

## Tipos

| Tipo | Pools (rolagens: grupo peso, ..., vazio) |
|---|---|
| `casa` | 2–4×: comida_lixo 4, comida_enlatada 2, agua 3, medico_basico 2, ferramentas 2, sucata_t1 2, papelada 1, vazio 3 ; 1×: municao_t1 4, armas_t1 1, vazio 36 ; 1×: raro 1, vazio 40 |
| `apartamento` | 2–4×: comida_lixo 4, comida_enlatada 2, agua 3, papelada 2, sucata_t1 2, medico_basico 1, ferramentas 1, vazio 4 ; 1×: municao_t1 3, raro 1, bloco_motor 1, vazio 30 |
| `porao` | 2–3×: sucata_t1 4, ferramentas 3, pecas_t2 2, combustivel 1, comida_enlatada 1, vazio 3 ; 1×: municao_t1 3, explosivos 1, raro 1, vazio 20 |
| `escritorio` | 2–3×: papelada 5, eletronica 2, comida_lixo 2, agua 1, medico_basico 1, vazio 3 ; 1×: raro 2, vazio 30 |
| `cofre` | 1–3×: papelada 2, eletronica 2, municao_t1 2, medico_avancado 1, vazio 1 ; 1×: raro 1, armas_t1 1, vazio 4 |
| `mercado` | 2–5×: comida_enlatada 4, comida_lixo 4, agua 3, medico_basico 1, vazio 6 |
| `loja` | 1–3×: ferramentas 2, protecao 2, papelada 1, eletronica 1, vazio 3 ; 1×: raro 1, vazio 20 |
| `fabrica` | 2–4×: sucata_t1 4, pecas_t2 3, ferramentas 2, combustivel 2, eletronica 1, pecas_t3 1, vazio 3 ; 1×: veiculo 3, bloco_motor 2, injecao 1, raro 1, vazio 30 |
| `oficina` | 2–3×: ferramentas 3, sucata_t1 2, pecas_t2 2, veiculo 3, combustivel 1, vazio 2 ; 1×: bloco_motor 2, vazio 12 |
| `laboratorio` | 2–3×: eletronica 4, medico_avancado 3, medico_basico 2, hazmat 1, pecas_t2 1, vazio 3 ; 1×: pecas_t3 2, raro 2, injecao 3, avionica 4, vazio 30 |
| `hospital` | 2–3×: insumos 5, medico_avancado 3, medico_basico 2, hazmat 1, vazio 3 ; 1×: raro 2, vazio 39 |
| `posto` | 2–3×: combustivel 4, comida_lixo 3, ferramentas 2, agua 2, sucata_t1 1, vazio 3 ; 1×: veiculo 3, bloco_motor 1, municao_t1 1, radio 1, vazio 29 |
| `restaurante` | 2–4×: comida_enlatada 4, comida_lixo 3, agua 3, vazio 3 |
| `tunel` | 2–3×: ferramentas 3, sucata_t1 3, comida_lixo 1, combustivel 1, vazio 2 ; 1×: municao_t1 3, explosivos 1, vazio 10 |
| `esconderijo` | 2–3×: municao_t1 3, medico_basico 2, comida_enlatada 2, racao 1, ferramentas 1, explosivos 1, vazio 1 ; 1×: armas_t1 1, raro 1, vazio 8 |
| `militar` | 3–5×: municao_t1 4, municao_t2 3, explosivos 2, protecao 2, medico_avancado 2, comida_enlatada 1, racao 2, vazio 2 ; 1–2×: armas_t1 3, armas_t2 2, municao_t3 1, armas_t3 1, veiculo 2, pecas_t3 1, raro 2, rotor 1, injecao 1, avionica 1, radio 1, vazio 9 |
| `delegacia` | 2–4×: municao_t1 4, municao_t2 1, protecao 3, medico_basico 2, explosivos 1, comida_enlatada 1, papelada 1, vazio 3 ; 1×: armas_t1 3, armas_t2 1, raro 1, radio 1, vazio 19 |
| `destroco` | 2–3×: veiculo 4, sucata_t1 3, combustivel 2, comida_enlatada 2, medico_basico 1, vazio 3 ; 1×: avionica 3, rotor 1, bloco_motor 1, raro 1, vazio 20 |

## Grupos

| Grupo | Itens (peso, quantidade, portão) |
|---|---|
| `comida_lixo` | minecraft:bread (3, 1–2), minecraft:cookie (3, 2–6), create:bar_of_chocolate (2, 1–2), create:sweet_roll (1, 1–2), minecraft:dried_kelp (2, 3–8), minecraft:apple (2, 1–3), minecraft:potato (2, 1–4), minecraft:carrot (2, 1–4), minecraft:sugar (1, 1–4) |
| `comida_enlatada` | condensed_milk (3, 1–2), minecraft:baked_potato (3, 2–5), minecraft:cooked_beef (2, 1–3), minecraft:cooked_porkchop (2, 1–3), minecraft:cooked_chicken (2, 1–3), minecraft:honey_bottle (1, 1–2), minecraft:pumpkin_pie (2, 1–2), rationcraft:canned_beef (2, 1), rationcraft:canned_pork (2, 1), rationcraft:canned_fish (2, 1), rationcraft:canned_whole_chicken (1, 1), rationcraft:canned_potato (2, 1), rationcraft:canned_carrots (2, 1), rationcraft:canned_beets (1, 1), rationcraft:canned_mushrooms (1, 1), rationcraft:canned_bread (1, 1), rationcraft:canned_borscht (1, 1), rationcraft:canned_apple_slices (1, 1), rationcraft:canned_melon (1, 1), rationcraft:corned_beef (1, 1), rationcraft:can_of_condensed_milk (1, 1) |
| `racao` | rationcraft:ration_pack (2, 1), rationcraft:hardtack (3, 2–4), rationcraft:package_of_hardtack (1, 1), rationcraft:dry_sausage (2, 1–2), rationcraft:salted_pork (2, 1–2), rationcraft:scho_ka_kola (2, 1), rationcraft:corned_beef (2, 1), rationcraft:instant_coffee (1, 1–3), rationcraft:tea_bag (1, 1–3) |
| `agua` | legendarysurvivaloverhaul:purified_water_bottle (5, 1–3), legendarysurvivaloverhaul:canteen (1, 1), legendarysurvivaloverhaul:apple_juice (2, 1–2), legendarysurvivaloverhaul:carrot_juice (1, 1–2), legendarysurvivaloverhaul:melon_juice (1, 1–2) |
| `medico_basico` | legendarysurvivaloverhaul:bandage (5, 1–3), legendarysurvivaloverhaul:plaster (4, 1–3), legendarysurvivaloverhaul:healing_herbs (3, 1–3), ibuprofen (2, 1), vaseline (2, 1), goldenstar (1, 1) |
| `insumos` | minecraft:glass_bottle (4, 1–3), immersiveengineering:hemp_fiber (3, 1–4), tfmg:synthetic_string (2, 1–3), minecraft:white_wool (2, 1–2), create:clipboard (2, 1), minecraft:paper (2, 2–6), rationcraft:iron_cup (1, 1) |
| `medico_avancado` | legendarysurvivaloverhaul:tonic (3, 1), amoxycillin (3, 1), carfak (2, 1), poção de cura (2, 1), legendarysurvivaloverhaul:morphine (2, 1, d14), legendarysurvivaloverhaul:medkit (1, 1, d14), blood_pack (1, 1, d14), ai2 (1, 1, d30|cap2), surv12 (1, 1, d30|cap2), cms (1, 1, d30|cap2) |
| `ferramentas` | minecraft:iron_pickaxe (2, 1), minecraft:iron_axe (2, 1), minecraft:iron_shovel (2, 1), create:wrench (1, 1), tfmg:screwdriver (1, 1), immersiveengineering:hammer (1, 1), immersiveengineering:wirecutter (1, 1), minecraft:shears (1, 1), minecraft:flint_and_steel (1, 1), minecraft:torch (3, 4–12) |
| `sucata_t1` | minecraft:iron_ingot (4, 1–4), minecraft:iron_nugget (4, 3–9), minecraft:copper_ingot (3, 2–6), create:andesite_alloy (3, 1–4), create:iron_sheet (2, 1–3), create:brass_sheet (1, 1–2), minecraft:gunpowder (2, 1–4), minecraft:string (2, 1–4), minecraft:leather (1, 1–3) |
| `pecas_t2` | tfmg:steel_ingot (4, 1–3, d14|cap2), tfmg:steel_mechanism (2, 1, d40|cap2), create:precision_mechanism (2, 1, d40|cap2), create:electron_tube (2, 1–2), immersiveengineering:component_iron (3, 1–2), tfmg:plastic_sheet (2, 1–3), tfmg:rubber_sheet (2, 1–3), tfmg:spark_plug (1, 1) |
| `pecas_t3` | tfmg:heavy_plate (5, 1–2, d40|cap3), immersiveengineering:component_steel (3, 1–2, d40|cap3), immersiveengineering:gunpart_barrel (1, 1, cap5), immersiveengineering:component_electronic (1, 1, cap5) |
| `municao_t1` | tacz:9mm (4, 10–30), tacz:45acp (3, 8–20), tacz:12g (3, 4–12), tacz:22wmr (2, 10–30), tacz:762x25 (1, 8–20) |
| `municao_t2` | tacz:556x45 (3, 10–30, cap3), tacz:762x39 (3, 10–30, cap3), tacz:545x39 (2, 10–30, cap3), tacz:300blk (1, 10–25, cap3), tacz:57x28 (1, 10–30, cap3), tacz:46x30 (1, 10–30, cap3), tacz:58x42 (1, 10–30, cap3), daffas_arsenal:939 (1, 8–20, cap3), daffas_arsenal:acp45 (1, 8–20, cap3) |
| `municao_t3` | tacz:308 (2, 5–15, cap5+d180), tacz:30_06 (1, 5–12, cap5+d180), tacz:357mag (2, 6–14, cap5+d180), tacz:50ae (1, 4–10, cap5+d180), tacz:45_70 (1, 4–10, cap5+d180), tacz:762x54 (1, 5–12, cap5+d180), tacz:792x57 (1, 5–12, cap5+d180), tacz:500mag (1, 3–6, cap5+d180) |
| `armas_t1` | tacz:glock_17 (3, 1), tacz:m1911 (3, 1), tacz:cz75 (2, 1), tacz:m9a4 (2, 1), tacz:taurus943 (1, 1), tacz:db_short (2, 1), tacz:m870 (1, 1), tacz:m1897 (1, 1) |
| `armas_t2` | tacz:ak47 (2, 1, cap3), tacz:m4a1 (2, 1, cap3), tacz:m16a1 (1, 1, cap3), tacz:hk_mp5a5 (2, 1, cap3), tacz:ump45 (2, 1, cap3), tacz:uzi (2, 1, cap3), daffas_arsenal:aks74u (1, 1, cap3), daffas_arsenal:mp5k (1, 1, cap3) |
| `armas_t3` | tacz:mk14 (1, 1, cap5+d180), tacz:scar_h (1, 1, cap5+d180), tacz:fn_fal (1, 1, cap5+d180), tacz:hk_g3 (1, 1, cap5+d180) |
| `explosivos` | molotov (3, 1–2), smoke_grenade (3, 1–2), flash_grenade (2, 1), m67 (1, 1, d30), rgn (1, 1, d30), tfmg:thermite_grenade (1, 1, d90) |
| `protecao` | minecraft:chainmail_helmet (2, 1), minecraft:chainmail_chestplate (2, 1), minecraft:iron_helmet (1, 1), minecraft:iron_chestplate (1, 1), minecraft:shield (2, 1), tfmg:steel_helmet (1, 1), immersiveengineering:armor_steel_chestplate (1, 1, d30) |
| `hazmat` | mekanism:hazmat_mask (1, 1), mekanism:hazmat_gown (1, 1), mekanism:hazmat_pants (1, 1), mekanism:hazmat_boots (1, 1) |
| `combustivel` | tfmg:gasoline_bucket (3, 1), tfmg:diesel_bucket (3, 1), tfmg:kerosene_bucket (1, 1), tfmg:lpg_bucket (1, 1), minecraft:coal (3, 2–6), minecraft:charcoal (2, 2–6) |
| `veiculo` | immersive_aircraft:propeller (2, 1), immersive_aircraft:sail (2, 1), immersive_aircraft:hull (2, 1), immersive_aircraft:engine (1, 1), immersive_aircraft:boiler (1, 1), tfmg:spark_plug (2, 1–2), tfmg:engine_cylinder (1, 1), kubejs:pneu_usado (3, 1–2), car:repair_kit (1, 1), car:canister (1, 1) |
| `bloco_motor` | kubejs:bloco_motor_sucateado (1, 1) |
| `injecao` | kubejs:modulo_injecao (1, 1) |
| `rotor` | kubejs:kit_rotor_militar (1, 1) |
| `avionica` | kubejs:painel_avionica (1, 1), kubejs:painel_danificado (2, 1) |
| `radio` | nolandoapocalypse:radio (1, 1) |
| `papelada` | minecraft:paper (4, 2–8), minecraft:book (2, 1–3), minecraft:writable_book (1, 1), minecraft:map (1, 1), minecraft:compass (1, 1), minecraft:clock (1, 1), securitycraft:keycard_lv1 (1, 1) |
| `eletronica` | minecraft:redstone (3, 2–8), create:electron_tube (2, 1–2), mekanism:basic_control_circuit (1, 1, d30|cap2), immersiveengineering:component_electronic (1, 1, cap5) |
| `projetos` | kubejs:projeto_armas_t2 (3, 1), kubejs:projeto_refinaria (2, 1), kubejs:projeto_alto_forno (2, 1, cap2), kubejs:projeto_torre (2, 1, cap2), kubejs:projeto_armas_t3 (2, 1, cap3), kubejs:projeto_mekanism (1, 1, cap3), kubejs:projeto_escavadeira (1, 1, cap3), kubejs:projeto_oficina (1, 1, cap3), kubejs:projeto_reforcador (1, 1, cap3), kubejs:projeto_armas_t4 (1, 1, cap5), kubejs:projeto_rede_me (1, 1, cap5) |
| `raro` | legendarysurvivaloverhaul:heart_fragment (6, 1), kubejs:projeto_armas_t2 (2, 1), kubejs:projeto_refinaria (2, 1), kubejs:projeto_alto_forno (2, 1, cap2), kubejs:projeto_armas_t3 (1, 1, cap3), kubejs:projeto_mekanism (1, 1, cap3), kubejs:projeto_escavadeira (1, 1, cap3), kubejs:projeto_oficina (1, 1, cap3), kubejs:projeto_reforcador (1, 1, cap3), kubejs:projeto_armas_t4 (1, 1, cap5), kubejs:projeto_rede_me (1, 1, cap5) |

## De onde vem cada tipo

| Tabela original | Tipo |
|---|---|
| `big_lost_city:chests/tier_1` | casa |
| `big_lost_city:chests/tier_2` | apartamento |
| `big_lost_city:chests/tier_3` | fabrica |
| `big_lost_city:chests/tier_4` | militar |
| `cinchsabandonedhouses:chests/abandoned_birch_forest_house` | casa |
| `cinchsabandonedhouses:chests/abandoned_birch_forest_house_basement_2` | casa |
| `cinchsabandonedhouses:chests/abandoned_brick_house` | casa |
| `cinchsabandonedhouses:chests/abandoned_farm_house` | casa |
| `cinchsabandonedhouses:chests/abandoned_furnace_house` | casa |
| `cinchsabandonedhouses:chests/abandoned_house_basic` | casa |
| `cinchsabandonedhouses:chests/abandoned_masons_house` | casa |
| `cinchsabandonedhouses:chests/abandoned_taiga_house` | casa |
| `lcmt:chests/center_advanced_components` | laboratorio |
| `lcmt:chests/center_basic_components` | laboratorio |
| `lcmt:chests/factory_barrel_fuel` | posto |
| `lcmt:chests/factory_barrel_metal` | fabrica |
| `lcmt:chests/factory_barrel_raw_ores` | fabrica |
| `lcmt:chests/factory_barrel_valuables` | fabrica |
| `lcmt:chests/factory_maintenance_kit` | oficina |
| `lcmt:chests/library_books` | escritorio |
| `lcmt:chests/shopping_food_basic` | mercado |
| `lcmt:chests/shopping_valuables` | loja |
| `lcmt:chests/shopping_vending_machine` | mercado |
| `lcmt:chests/town_office_supplies` | escritorio |
| `lcmt:chests/town_valuables` | cofre |
| `lostcities:chests/lostcitychest` | apartamento |
| `lostcities:chests/raildungeonchest` | tunel |
| `nolandoapocalypse:chests/commondistrict_common` | casa |
| `nolandoapocalypse:chests/commondistrict_rare` | cofre |
| `nolandoapocalypse:chests/commondistrict_uncommon` | loja |
| `nolandoapocalypse:chests/commonschool` | escritorio |
| `nolandoapocalypse:chests/crashedairplanecommon` | destroco |
| `nolandoapocalypse:chests/crashedairplaneuncommon` | destroco |
| `nolandoapocalypse:chests/epicferriswheel` | esconderijo |
| `nolandoapocalypse:chests/epicschool` | laboratorio |
| `nolandoapocalypse:chests/generalbuildings_common` | posto |
| `nolandoapocalypse:chests/legendaryschool` | cofre |
| `nolandoapocalypse:chests/mirazadcommon` | casa |
| `nolandoapocalypse:chests/mirazadrare` | cofre |
| `nolandoapocalypse:chests/mirazaduncommon` | apartamento |
| `nolandoapocalypse:chests/prison_common` | delegacia |
| `nolandoapocalypse:chests/prison_uncommon` | delegacia |
| `nolandoapocalypse:chests/stonebrookcommon` | casa |
| `nolandoapocalypse:chests/stonebrookgunstore` | delegacia |
| `nolandoapocalypse:chests/stonebrookhospital` | hospital |
| `nolandoapocalypse:chests/stonebrooklegendary` | esconderijo |
| `nolandoapocalypse:chests/stonebrookrare` | cofre |
| `nolandoapocalypse:chests/stonebrookuncommon` | apartamento |
| `nolandoapocalypse:chests/uncommonferriswheel` | casa |
| `nolandoapocalypse:chests/uncommonschool` | escritorio |
| `nolandoapocalypse:chests/westwoodcommon` | casa |
| `nolandoapocalypse:chests/westwoodrare` | cofre |
| `nolandoapocalypse:chests/westwooduncommon` | apartamento |
| `radiotowers:airdrop_loot_easy` | radiotowers:chests/airdrop_loot |
| `radiotowers:airdrop_loot_hard` | radiotowers:chests/airdrop_loot |
| `radiotowers:airdrop_loot_medium` | radiotowers:chests/airdrop_loot |
| `radiotowers:radio_tower_overrun_loot` | militar |
| `structory:extra/copper` | porao |
| `structory:harvest/graveyard` | casa |
| `structory:harvest/graveyard2` | casa |
| `structory:harvest/manor2/loot` | casa |
| `structory:harvest/manor2/treasure` | esconderijo |
| `structory:harvest/old_manor/common` | casa |
| `structory:harvest/old_manor/treasure` | esconderijo |
| `structory:library/high` | escritorio |
| `structory:library/junk` | escritorio |
| `structory:library/low` | escritorio |
| `structory:mood/badlands` | casa |
| `structory:mood/cave` | porao |
| `structory:mood/desert` | casa |
| `structory:mood/farmer` | casa |
| `structory:mood/fisherman` | casa |
| `structory:mood/grassy` | casa |
| `structory:mood/jungle` | casa |
| `structory:mood/mangrove` | casa |
| `structory:mood/miner` | porao |
| `structory:mood/mushroom` | casa |
| `structory:mood/ocean` | casa |
| `structory:mood/snowy` | casa |
| `structory:mood/taiga` | casa |
| `structory:outcast/bandit/desert` | esconderijo |
| `structory:outcast/bandit/desert_copper` | esconderijo |
| `structory:outcast/boat/loot` | casa |
| `structory:outcast/farm_ruin` | casa |
| `structory:outcast/generic/bandit` | esconderijo |
| `structory:outcast/generic/miner` | porao |
| `structory:outcast/low` | casa |
| `structory:outcast/mine/loot` | porao |
| `structory:outcast/ruin/ruin` | casa |
| `structory:outcast/settlement` | casa |
| `structory:ruin/ruin` | casa |
| `structory:ruin/swamp/loot` | casa |
| `structory:ruin/taiga/illager_high` | esconderijo |
| `structory:ruin/taiga/illager_low` | casa |
| `structory:ruin/taiga/illager_treasure` | esconderijo |
| `structory:ruin/taiga/loot` | casa |
| `nolandoapocalypse:chests/additional_tacz_loot_ammo_common` | (vazia: GLM do Nolando sem efeito) |
| `nolandoapocalypse:chests/additional_tacz_loot_ammo_uncommon` | (vazia: GLM do Nolando sem efeito) |
| `nolandoapocalypse:chests/additional_tacz_loot_ammo_rare` | (vazia: GLM do Nolando sem efeito) |
| `nolandoapocalypse:chests/additional_tacz_loot_gun_common` | (vazia: GLM do Nolando sem efeito) |
| `nolandoapocalypse:chests/additional_tacz_loot_gun_uncommon` | (vazia: GLM do Nolando sem efeito) |
| `nolandoapocalypse:chests/additional_tacz_loot_gun_rare` | (vazia: GLM do Nolando sem efeito) |
| `nolandoapocalypse:chests/additional_marbledsfirstaid_loot` | (vazia: GLM do Nolando sem efeito) |
| `nolandoapocalypse:chests/additional_marbledsfirstaid_loot_generic` | (vazia: GLM do Nolando sem efeito) |
| `nolandoapocalypse:blocks/ammo_pile` (bloco) | grupo `municao_t1` × 1 |
| `nolandoapocalypse:blocks/first_aid_box` (bloco) | grupo `medico_basico` × 2 |
| `nolandoapocalypse:blocks/weapon_crate` (bloco) | grupo `armas_t1` × 1 |

**Lost Cities** (`lostcities/lostcities/conditions/chestloot.json`, vale para o LC e o LCMT):

| Contexto | Tipo | Fator |
|---|---|---|
| qualquer baú (reserva) | apartamento | 1 |
| range=8,100 | escritorio | 100 |
| cellar=True | porao | 1000 |
| inpart=rail_dungeon1 | tunel | 100000 |
| inpart=rail_dungeon2 | tunel | 100000 |
| inpart=lcmt:highway/gas_station_1 | posto | 100000 |
| inpart=lcmt:highway/restaurant_main_1 | restaurante | 100000 |
| inpart=lcmt:cabin/cabin | casa | 100000 |
