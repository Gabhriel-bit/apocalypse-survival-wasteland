# Frente 3: veículos e helicópteros (crítica independente)

Data: 24/12/2026. Só leitura: nada foi alterado no repo.

**Fontes:**
- API do Modrinth e cfwidget (espelho do CurseForge; a API do CF devolveu 403 também para mim);
- código no GitHub: `henkelmax/ultimate-car-mod` (branch `outdated/1.20.1`, `mod_version=1.20.1-1.0.45`), `henkelmax/corelib` (`forge/1.20.1`) e `Luke100000/ImmersiveAircraft` (`1.20.1`);
- jars baixados em `%LOCALAPPDATA%\Temp\crit3\dl\<mod>`, lidos sem executar;
- `javap` (JDK 21) nos jars de KubeJS 2001.6.5, IA 1.5.0, TFMG 1.0.2f e Create 6.0.8 da instância local;
- o repo (todas as branches).

Legenda: **[C]** conferido por mim · **[NV]** não verificado (precisa de jogo ou servidor).

---

## 1. Tabela de vereditos

| Item | Veredito | Resumo |
|---|---|---|
| **Ultimate Car Mod** 1.0.45 (CF 267458 / file 7141961, beta, 23/10/2025) | **APROVADO COM RESSALVA** | Versão, dependências (nenhuma obrigatória), licença ARR (fica no CF) e sistema de peças conferidos [C]. Aceita fluidos de outros mods [C no código]. Ressalvas: (1) o formato da config `fuel` da pesquisa está errado (ver C3); (2) desligar `car.horn_flee`, porque a buzina faz os **Monster** fugirem num raio de 15 blocos, o que é um exploit contra hordas; (3) as teclas R e H conflitam com o TaCZ; (4) o atropelamento não conta como morte por jogador. |
| **Immersive Aircraft** 1.5.0 (já no pack) + `pack/config/immersive_aircraft.json` | **APROVADO COM RESSALVA** | O achado A procede [C]. O balde de mod funciona na `fuelList` [C no código]. Ressalva **crítica**: o JSON precisa ter `"version": 1` (e `"name"`); sem isso o IA **descarta o arquivo inteiro** e grava o padrão por cima. O "trecho" da seção 6.4 da pesquisa seria apagado em silêncio. |
| **Civilian Aviation** 1.0.3 (CF 1543732 / file 9276186, 21/10/2026) | **APROVADO COM RESSALVA** | Existe, é add-on do IA, aceita o 1.5.0 (`immersive_aircraft [1.1.0,)`) e as 55 classes do IA que ele referencia existem no jar 1.5.0 [C]. Ressalva **crítica**: o Dragonfly tem **4 receitas independentes** (`bell47g`, `bell47g_black`, `bell47g_blue`, `bell47g_olive`). O script da pesquisa só remove a base, e as 3 cores continuam fabricáveis sem o Kit de Rotor, o que fura a peça-chave. Também: ARR, só referenciar pelo CF; 31,4 MB de assets. |
| **SnAssets Library – Particles** 1.0.3 (CF 1627038 / file 9265781, 20/10/2026) | **APROVADO** | Dependência obrigatória do CA [C, `mods.toml`]. É um mod **só de recursos** (`lowcodefml`, 0 classes, ~0,6 MB), então tem custo nulo. O Modrinth só tem a 1.0.1; usar o arquivo do CF. ARR, mas está no CF. |
| **IA x IE** (`iaie` 1.2, CF 1516454 / 8581145) | **APROVADO COM RESSALVA (opcional, não recomendo agora)** | Os mixins miram `Utils.getFuelTime`, `EngineVehicle.refuel` e `getFuelUtilization`, e os três existem no jar do IA 1.5.0 [C]. Mas `defaultRequire: 1` derruba o jogo se a injeção falhar [NV]. A rota pela `fuelList` resolve sem ele. |
| **Superb Warfare** 0.8.9.2 | **REJEITADO** (rejeição justa) | O que conferi [C]: armas próprias; 44 receitas `vehicle_assembling`; veículos a FE (`MaxEnergy`/`EnergyCostRate` no `ah_6.json`); spawn natural de `superbwarfare:senpai` (peso 20, grupos de 4) em quase todos os biomas; minérios em `#is_overworld`; loot modifiers globais. **Porém o motivo 6 da pesquisa está errado** (ver C9). |
| **Valkyrien Skies 2** 2.4.11 / **Eureka** 1.6.3 (CF), 1.7.0 (MR) / **Clockwork** 0.5.7.2 | **REJEITADO** (justo) | Versões e datas conferidas [C]. Clockwork pede 3 dependências (Modrinth). Fogem do "achar e montar por peças". |
| **Create Aeronautics** / Sable | **REJEITADO** (justo) | Só existe para 1.21.1 NeoForge [C]. |
| **Simple Planes** 5.3.3 (CF 388908, 16/07/2024) | **REJEITADO / reserva** (justo) | Versão, LGPL-3.0, receita `helicopter` e `data/simpleplanes/plane_liquid_fuels/` conferidos [C]. O ramo 1.20.1 está parado desde 07/2024. Plano B aceitável. |
| **MrCrayfish's Vehicle Unofficial** (CF 1511699 / 7921233) | **REJEITADO** (justo) | Versão e data conferidas [C]. A falta de receita de helicóptero eu não reconferi, mas a rejeição se sustenta sem isso (port de terceiros, fuelium). |
| **Ultimate Plane Mod** | **REJEITADO** (justo) | 1.20.1 só em **alpha** 1.0.8 (12/2023) [C]. Detalhe que a pesquisa não citou: ele **exige o UCM** como dependência. |
| Archer's Helicopter, Limitless Vehicle (0.6.3 [C]), DragN's Valiant Vehicles, Warium | **REJEITADO** | Archer's, DragN e Warium eu não reverifiquei. Os motivos (beta sem crafting, carro pronto, bélico/VS) bastam e nenhum deles é candidato. |
| **Exemplos KubeJS** (seção 6) | **APROVADO COM RESSALVA** | Itens, receitas e tags são plausíveis no KubeJS 2001.6.5. **O script de loot (6.3) não funciona como escrito** (ver C5). A receita do Dragonfly fura a regra (ver C4). A config do UCM está no formato errado (ver C3). |

---

## 2. Correções à pesquisa

### C1. Immersive Aircraft: a config parcial seria apagada (crítico)
- No IA 1.5.0, `JsonConfig.loadOrCreate` (conferido no jar com `javap` e no fonte) faz `if (config.version != getVersion()) config = defaultConfig; config.save();`, com `getVersion()` = 1.
- O "trecho" da seção 6.4 não tem `"version"`, então vale 0, e o arquivo é **trocado pelo padrão** (carvão, lava e `blaze_powder` voltam).
- Se faltar `"name"`, o Gson usa o construtor `Config()` (name = `"default"`), e o `save()` grava `config/default.json`.
- **Correção:** versionar o arquivo **completo**, como o gerado na instância (`config/immersive_aircraft.json`, que já tem `"version": 1` e `"name": "immersive_aircraft"`), mudando só `acceptVanillaFuel` e `fuelList`.

O resto do achado A está **certo** [C]:
- `Utils.getFuelTime` olha a `fuelList` (ID do item → ticks) e, com `acceptVanillaFuel`, o tempo de queima do Forge;
- `FuelSlot.mayPlace` usa a mesma função, então o slot aceita **qualquer item listado**, inclusive `tfmg:*_bucket`;
- `refuel` põe `getCraftingRemainingItem` no slot quando a pilha acaba (o balde volta; [NV] em jogo, mas é o comportamento padrão de balde do Registrate);
- o jar do TFMG 1.0.2f só define burn time em `CoalCokeItem`, `CoalCokeBlockItem` e `FossilstoneItem` [C]. Hoje os aviões voam com carvão e com balde de lava.

Como o `mayPlace` também roda no cliente, a config precisa estar igual nos dois lados. Os overrides já resolvem isso.

### C2. Linha da descrição
- A frase falsa está na linha 45 em todas as branches.
- A segunda ocorrência está na linha **212** (não 216), e só existe na `feature/remover-immersive-vehicles`: "Aviões: Immersive Aircraft movido a gasolina, diesel e querosene do TFMG".
- O commit `70556bd` (remoção do MTS) só existe nessa branch; `hotfix/26.12.5.1` ainda não o contém.

### C3. Config de combustível do UCM: local e formato resolvidos (a pesquisa deixou [NV] e errou o formato)
- `Main`: `registerDynamicConfig(SERVER, "car", "fuel", FuelConfig.class)`.
- corelib `CommonRegistry` (forge/1.20.1): o arquivo é `<mundo>/serverconfig/car/fuel.toml`, criado no `ServerAboutToStartEvent` a partir de `<jogo>/defaultconfigs/car/fuel.toml`, quando este existe (nightconfig `defaultData`).
  - Então **`pack/defaultconfigs/car/fuel.toml` funciona**: vale para mundos novos e para mundos antigos na primeira carga com o UCM.
  - Mundos em que o arquivo já existe não são atualizados.
- **Formato:** cada fluido é uma seção com `efficiency` **inteiro** (0..32767). O padrão é `car:bio_diesel` = **100**, e não `1.0`/`1.2` como na pesquisa:
  ```toml
  ["car:bio_diesel"]
  efficiency = 100
  ["tfmg:gasoline"]
  efficiency = 100
  ["tfmg:diesel"]
  efficiency = 120
  ```
  - Se o arquivo default existir, o `setDefaults()` não roda: liste tudo o que deve valer.
  - Recomendo gerar uma vez no servidor de teste e copiar.
- **Semântica** (`EntityGenericCar.getEfficiency`): ticks por mB = `ceil(eficiência_carroceria × eficiência_motor × efficiency)`. Valor maior = carro mais econômico.
- **Não existe restrição de fluido por motor.** O "só diesel no motor de caminhão" da pesquisa não é possível pela config.
- O carro aceita qualquer fluido com efficiency > 0 (`isValidFuel`). A bomba (`car:gas_station`) aceita o que estiver em `machines.gas_station.valid_fuels` (padrão `#car:gas_station`), por isso a tag é necessária.
  - O próprio autor confirmou que fluido externo funciona: issue #159, "Works perfectly fine".
- As IDs de fluido do TFMG são `tfmg:gasoline`, `tfmg:diesel` e `tfmg:kerosene` [C no lang].
- Os fluidos "flowing" **não** precisam entrar na tag: FluidStack em cano e tanque sempre usa o fluido fonte.

### C4. Civilian Aviation: as cores do Dragonfly furam a peça-chave (crítico)
- O jar tem 93 receitas (não 94), todas `crafting_shaped`.
- `bell47g_black`, `bell47g_blue` e `bell47g_olive` têm receita própria e completa (hélice, motor, canos reforçados, casco e ferro), **sem** passar pela base.
- A tag `civilian_aviation:bell47g` (usada pelos 14 Rangers) contém as 4 cores.
- **Correção:**
  ```js
  event.remove({ id: /^civilian_aviation:bell47g.*/ })
  ;['bell47g', 'bell47g_black', 'bell47g_blue', 'bell47g_olive'].forEach(function (id) { /* recriar cada uma com o kit_rotor_militar */ })
  ```
  Outra opção: recriar só a base e deixar a cor para a `paint_spray` [NV se ela troca a variante].
- Os Rangers: `event.remove({ id: /^civilian_aviation:bell206_.*/ })` (o ID da receita é igual ao do item). São 14 cores, entre elas `bell206_police` com padrão próprio.

### C5. O loot KubeJS (6.3) não faz nada como escrito (crítico)
A API existe [C, `javap`]: `LootEventJS.modify(ResourceLocation, Consumer<LootBuilder>)`, `LootBuilder.addPool`, `LootBuilderPool.addItem(ItemStack, int)`, `addEmpty(int)`, campo público `rolls` (NumberProvider, com type wrapper registrado no `BuiltinKubeJSPlugin`) e `setUniformRolls`.

O problema está no caminho:
- `modify` **acrescenta o diretório do evento** (`namespace:getDirectory() + "/" + path`, e para `chestLootTables` o diretório é `"chests"`).
- `pool('lcmt:chests/factory_maintenance_kit', …)` procura `lcmt:chests/chests/factory_maintenance_kit`. Como `LootBuilder(null)` não falha, ele **cria uma tabela fantasma, sem erro no log**, e a tabela real fica intacta.
- Correção no `chestLootTables`: passar **sem** `chests/` (`'lcmt:factory_maintenance_kit'`, `'big_lost_city:tier_4'`, `'lostcities:lostcitychest'`).
- `radiotowers:radio_tower_overrun_loot` e `radiotowers:airdrop_loot_hard` ficam **na raiz** de `loot_tables/` [C no jar]. O evento de baú não alcança essas tabelas: usar `ServerEvents.genericLootTables`.
  - O `modify` reescreve o `type` para o tipo do evento (`minecraft:generic`). Esse tipo aceita todos os parâmetros, então deve funcionar [NV].
- As tabelas citadas existem [C]: `lcmt:chests/{factory_maintenance_kit, factory_barrel_fuel, center_basic_components, center_advanced_components}`, `big_lost_city:chests/tier_1..4`, `lostcities:chests/{lostcitychest, raildungeonchest}` e `radiotowers:chests/airdrop_loot`.

### C6. UCM: afirmações a ajustar
- **Terreno:** a roda comum tem step 0,5, mas a `big_wheel` tem step **1,0** e sobe bloco inteiro [C, `PartRegistry`]. A carroceria SUV só aceita `big_wheel` (`PartBodySUV.canFitWheel`). A SUV é o veículo de wasteland: vale sugerir isso nas quests.
- **Regras de montagem** [C, `PartBody.validate`]:
  - 1 carroceria;
  - exatamente o número de rodas da carroceria;
  - exatamente 1 motor;
  - no máximo 1 placa, 1 para-choque e 1 contêiner.
- **Buzina:** `car.horn_flee` faz fugir **toda entidade `Monster`** num raio de 15 blocos (`EntityCarBase`), não só animais. Num pack de hordas é exploit: usar `car.horn_flee=false` na config do servidor.
- **Atropelamento:** com velocidade acima de 0,35, o dano é `velocidade×10`, e o DamageSource tem o **carro** como atacante.
  - `loot_armas.js` sai com `if (event.source.player == null) return`, então zumbi morto por carro **não solta arma nem Projeto** e não dá XP.
  - É aceitável (até bom contra farm), mas precisa constar no design.
  - `car.collide_with_entities` é `false` por padrão.
- **Teclas** (padrão UCM [C]):
  - W/A/S/D; GUI = **I**; ligar = **R**; buzina = **H**; centralizar = Espaço;
  - o TaCZ da instância usa **R** (recarregar) e **H** (inspecionar). No Forge, as duas ações disparam juntas;
  - remapear o UCM em `pack/config/defaultoptions/keybindings.txt` (ex.: ligar em K, buzina em B).
- **Receita do motor** [C]: `engine_3_cylinder` = 3 sílex + 3 `car:engine_piston` + 3 blocos de ferro. A Oficina = 6 ferro + pistão, mais 8 `car_workshop_outter`. Os IDs de remoção da cadeia de biodiesel (`car:oilmill`, `backmix_reactor`, `blastfurnace`, `generator`, `split_tank`, `fluid_extractor`, `canola_oil`, `methanol`) existem.
- **Versão:** a 1.0.45 (beta) corrige bugs da bomba de combustível ("gas station with price not being able to fuel cars"), então é a escolha certa, apesar do rótulo beta. O último release estável é a 1.0.42.
- **Mixins:** só `VillagerEntityMixin`, `GuiMixin` e `SoundOptionsScreenMixin`. Nada de render do Embeddium. Nenhuma issue no GitHub cita Embeddium, Oculus ou Rubidium.

### C7. Civilian Aviation: detalhes
- Jar-in-jar só com a biblioteca mXparser 5.2.1.
- Sem spawn, worldgen ou loot modifier.
- Ficha do Ranger conferida (`fuel 0.75`, boiler, booster, 6 upgrades, inventário 5×4 + 2×4×4).
- O nome do arquivo no CF é `civilian_aviation-1.0.3-1.20.1-forge.jar`.
- Peso total da proposta: UCM 2,6 + CA 31,4 + SnAssets ~0,6 ≈ **35 MB** (a pesquisa diz ~37).

### C8. IA: receitas e aeronaves conferidas
Conferidas [C]: `hull` (6 toras + 3 ferro), `propeller` (5 ferro), `biplane`, `quadrocopter`, `gyrodyne` (sem slot de boiler: "Muscle-powered copter"), `sturdy_pipes`, `enhanced_propeller`. As afirmações da pesquisa batem.

### C9. Superb Warfare: o motivo 6 está errado (o veredito não muda)
- O jar-in-jar traz Flywheel **1.0.5** e Ponder **1.0.91**, **as mesmas versões** que o Create 6.0.8 embute [C, `META-INF/jarjar/metadata.json` dos dois]. Não há disputa de versão.
- O "rhino-1.8.1-SNAPSHOT" é o Mozilla Rhino **realocado** (`org.mozillaa.*`, grupo `org.ywzj`). Não colide com o Rhino do KubeJS (`dev.latvian.mods.rhino`).
- Os motivos 1 a 5 bastam para rejeitar.

### C10. Exemplos KubeJS: o que está certo
- **6.1, itens:** o padrão é idêntico ao do `progressao_itens.js` (`rarity('uncommon')`, `.tag`, `.tooltip`). Falta `.texture(...)`: sem textura o item fica roxo e preto. Gerar a arte como em `scripts/gen_projetos_art.py`.
- **6.2, receitas:**
  - `event.custom({type:'create:mechanical_crafting', …, result:{item:…}, acceptMirrored:false})` bate com o formato do Create 6.0.8 1.20.1 [C, `crushing_wheel.json`];
  - `keepIngredient(Ingredient.of(...))` segue o cuidado com ConsString do `projetos.js`;
  - `forEachRecipe` é síncrono no 2001.6.5 [C, bytecode: `recipeStream().forEach`], e chamar `remove`/`shaped` dentro é seguro;
  - `getOriginalRecipeResult()` e `getId()` existem.
  - Todos os itens do TFMG citados existem no jar 1.0.2f [C]: `spark_plug`, `engine_cylinder`, `crankshaft`, `turbo`, `diesel_engine_cylinder`, `transmission`, `rubber_sheet`, `heavy_plate`, `steel_fluid_tank`, `lead_sheet`, `capacitor_item`, `aluminum_sheet`, `screw`, `steel_pipe`, `circuit_board`, `synthetic_leather`, `asphalt`, `asphalt_slab`, `steel_mechanism`, `cast_iron_ingot` e os 3 baldes.
- **Tags:** `ServerEvents.tags('fluid'|'block', …)` está correto. A lista `car.road_blocks.blocks` já lê `#car:drivable_blocks`.

---

## 3. Riscos

1. **Peça-chave furada** (C4) e **loot que não entra** (C5): os dois erros são silenciosos, sem crash nem log. O teste `zz_teste_*` proposto precisa checar:
   - que nenhuma receita produz `civilian_aviation:bell47g*` sem `kubejs:kit_rotor_militar`;
   - que as tabelas `lcmt:chests/...` contêm as peças (ex.: `/loot` ou inspecionar o JSON via `LootDataManager`).
2. **Config do IA apagada** (C1). Depois do primeiro start, testar que `config/immersive_aircraft.json` mantém a `fuelList` do TFMG.
3. **`fuel.toml` do UCM por mundo:** se o dono abrir um mundo com o UCM **antes** de o `defaultconfigs/car/fuel.toml` existir, o arquivo do mundo nasce só com biodiesel e não é atualizado depois. Documentar ou, no pior caso, corrigir com script.
4. **Exploits contra hordas:** buzina (`horn_flee`) e atropelamento. Medir o dano real contra zumbis com bônus de dia (Champions e Improved Mobs). Com `collide_with_entities=false` os zumbis atravessam o carro e atacam o motorista [NV].
5. **Conflito de teclas R/H** com o TaCZ (C6). Remapear nos `defaultoptions`.
6. **Mundos existentes:** a mudança de `acceptVanillaFuel` para `false` deixa aviões já abastecidos com carvão funcionando até acabar o combustível, mas o reabastecimento passa a exigir TFMG. Avisar no changelog.
7. **Tabelas do LCMT** no perfil `apocalipse` [NV]. Se os prédios do LCMT não aparecem no worldgen atual, as peças "de oficina" ficam sem fonte de estrutura, e o anti-trava passa a depender do airdrop e da quest.
8. **Desempenho:** UCM e CA são entidades simples, sem física de blocos. O custo maior é de assets no cliente (CA ~31 MB de texturas e modelos de 90 variantes no atlas). Medir VRAM e RAM com 8 GB e shader [NV].
9. **allowModDistribution** [NV para todos]: a API do CF dá 403. UCM, CA e SnAssets são ARR, então **só referenciar no manifest, nunca em overrides**.
10. **`iaie`** (se usado): `defaultRequire: 1` no mixin. Se a injeção falhar com o IA 1.5.0, o jogo não abre.
