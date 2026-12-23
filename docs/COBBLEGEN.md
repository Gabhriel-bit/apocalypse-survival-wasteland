# Mineração infinita (CobbleGen + Create)

Gerado por `scripts/gen_cobblegen.py` (a mesma fonte gera `config/cobblegen.json5`, `kubejs/server_scripts/cobblegen.js`
e as texturas). Mod: **CobbleGen 5.4.12+1.20.1** (CurseForge 581293, arquivo 9826853, cliente e servidor: o servidor manda
a config para o JEI do cliente).

## Como funciona

1. **Gerador de pedra comum** (lava + água; também o de pedra lisa e o de basalto: lava encostando em gelo azul). O CobbleGen
   troca o bloco gerado conforme o **bloco embaixo** dele (o "modificador"). Sem modificador sai só pedregulho/pedra/basalto;
   no gerador de basalto o bloco embaixo é o solo de almas (T0) ou o modificador do tier no lugar dele.
2. **Quebrar automático:** broca mecânica (Create) no bloco gerado.
3. **Crushing wheels** transformam cada pedra num **sedimento** (1 + 10% de chance de outro).
4. **Bulk Washing** (ventilador encapsulado soprando através de água) lava o sedimento: sai pepita, pó ou **minério moído**
   (`create:crushed_raw_*`). O minério moído segue a cadeia normal: lavar de novo (pepitas), fundir, ou Mekanism.

Minérios nunca saem direto do gerador. As chances são baixas: é uma fonte **infinita e automática de meio de jogo**,
mais lenta que minerar ou processar minério no Mekanism. Os raros (diamante, esmeralda, urânio) só saem do tier 5.

## Tiers (bloco embaixo do bloco gerado)

| Tier | Modificador | Capítulo | Gerador de pedregulho | Gerador de pedra | Gerador de basalto |
|---|---|---|---|---|---|
| T0 | sem modificador | 2 · Engrenagens | cobblestone 100% | stone 100% | basalt 100% |
| T1 | `minecraft:iron_block` (Bloco de ferro) | 2 · Engrenagens | cobblestone 40%, andesite 15%, diorite 15%, granite 15%, tuff 15% | stone 40%, andesite 20%, diorite 20%, granite 20% | basalt 100% |
| T2 | `create:brass_block` (Bloco de latão) | 2 · Engrenagens (latão) | cobblestone 25%, cobbled_deepslate 30%, tuff 15%, granite 10%, diorite 10%, andesite 10% | stone 40%, deepslate 30%, tuff 30% | basalt 100% |
| T3 | `tfmg:steel_block` (Bloco de aço (TFMG)) | 3 · Aço e Petróleo | cobbled_deepslate 35%, calcite 30%, tuff 15%, cobblestone 20% | deepslate 40%, calcite 30%, tuff 30% | basalt 100% |
| T4 | `immersiveengineering:storage_steel` (Bloco de aço (IE)) | 5 · Engenharia de Guerra | blackstone 30%, cobbled_deepslate 25%, calcite 25%, tuff 20% | deepslate 35%, calcite 35%, blackstone 30% | basalt 50%, blackstone 50% |
| T5 | `mekanism:block_osmium` (Bloco de ósmio) | 7 · Laboratório | end_stone 35%, blackstone 25%, cobbled_deepslate 25%, calcite 15% | end_stone 35%, deepslate 25%, calcite 20%, blackstone 20% | basalt 30%, blackstone 40%, end_stone 30% |

## Sedimentos novos (Crushing wheels → Bulk Washing)

| Sedimento | Vem de (crushing wheels) | A partir de | Lavagem: saída (chance por item) |
|---|---|---|---|
| Cinza basáltica (`kubejs:cinza_basaltica`) | `minecraft:basalt`, `minecraft:smooth_basalt` | T0 (gerador de basalto) | `tfmg:sulfur_dust` 15%, `tfmg:nitrate_dust` 10%, `minecraft:coal` 10%, `minecraft:iron_nugget` 8% |
| Cascalho profundo (`kubejs:cascalho_profundo`) | `minecraft:cobbled_deepslate`, `minecraft:deepslate` | T2 (latão) | `minecraft:redstone` 15%, `minecraft:coal` 12%, `minecraft:lapis_lazuli` 8%, `create:crushed_raw_iron` 5%, `create:crushed_raw_copper` 5%, `create:crushed_raw_zinc` 4% |
| Pó calcário (`kubejs:po_calcario`) | `minecraft:calcite` | T3 (aço TFMG) | `minecraft:bone_meal` 20%, `tfmg:bauxite_powder` 8%, `create:crushed_raw_lead` 6%, `create:crushed_raw_nickel` 5%, `create:crushed_raw_aluminum` 4%, `tfmg:crushed_raw_lithium` 3% |
| Areia negra (`kubejs:areia_negra`) | `minecraft:blackstone` | T4 (aço IE) | `minecraft:glowstone_dust` 10%, `ae2:certus_quartz_dust` 10%, `minecraft:quartz` 6%, `create:crushed_raw_tin` 6%, `create:crushed_raw_silver` 5%, `create:crushed_raw_gold` 4% |
| Pó de pedra do Fim (`kubejs:po_do_fim`) | `minecraft:end_stone` | T5 (ósmio) | `create:crushed_raw_osmium` 6%, `minecraft:lapis_lazuli` 5%, `ae2:certus_quartz_dust` 5%, `create:crushed_raw_uranium` 2%, `minecraft:diamond` 0,8%, `minecraft:emerald` 0,6% |

## Receitas do próprio Create usadas na cadeia (sem mudança)

| Entrada | Processo | Saída (chance) | Tier |
|---|---|---|---|
| `minecraft:cobblestone` | Moagem (millstone ou crushing wheels) | `minecraft:gravel` 100% | T0 |
| `minecraft:gravel` | Lavagem | `minecraft:flint` 25%, `minecraft:iron_nugget` 12,5% | T0 |
| `minecraft:gravel` | Crushing wheels | `minecraft:sand` 100%, `minecraft:flint` 10%, `minecraft:clay_ball` 5% | T0 |
| `minecraft:sand` | Lavagem | `minecraft:clay_ball` 25% | T0 |
| `minecraft:granite` | Moagem | `minecraft:red_sand` 100% | T1 |
| `minecraft:red_sand` | Lavagem | 3x `minecraft:gold_nugget` 12,5%, `minecraft:dead_bush` 5% | T1 |
| `minecraft:tuff` | Crushing wheels | `minecraft:flint` 25%, `minecraft:iron_nugget` 10%, `create:copper_nugget` 10%, `create:zinc_nugget` 10%, `minecraft:gold_nugget` 10% | T1 |
| `minecraft:diorite` | Crushing wheels | `minecraft:quartz` 25% | T1 |
| `minecraft:andesite` | Moagem | `minecraft:cobblestone` 100% | T1 |
| `create:crushed_raw_*` | Lavagem | pepitas do metal (9x crushed = 1 lingote em pepitas, mais bônus) 100% | — |

## Onde sai cada material básico

| Material | Fonte mais barata | Tier |
|---|---|---|
| Ferro | cascalho (lavagem): pepita 12,5%; tufo; cascalho profundo (moído 5%) | T0 |
| Pederneira, argila | cascalho e areia (lavagem) | T0 |
| Enxofre, nitrato (pólvora), carvão | cinza basáltica (lavagem) | T0 (basalto) |
| Ouro | areia vermelha do granito (lavagem, 3 pepitas 12,5%); tufo | T1 |
| Cobre, zinco | tufo (crushing wheels, pepitas 10%); cascalho profundo (moído) | T1 |
| Quartzo do Nether | diorito (crushing wheels 25%); areia negra | T1 |
| Redstone, lápis, carvão | cascalho profundo (lavagem) | T2 |
| Chumbo, níquel, alumínio, lítio, bauxita | pó calcário (lavagem) | T3 |
| Estanho, prata, glowstone, certus, ouro moído | areia negra (lavagem) | T4 |
| Ósmio, urânio, diamante, esmeralda | pó de pedra do Fim (lavagem) | T5 |

## Dicas

- O modificador é o bloco **logo abaixo** do bloco gerado (não da lava nem da água).
- Uma linha: gerador → broca → esteira → crushing wheels → esteira passando na frente de um ventilador com água → funil/baú.
  O minério moído (`crushed_raw_*`) pode voltar para outro ventilador com água (pepitas) ou ir para a fornalha/Mekanism.
- O JEI mostra os geradores do CobbleGen (com o modificador) e as receitas de Crushing e Bulk Washing; os sedimentos têm
  página de informação (tecla U).
- Os sedimentos só saem das crushing wheels. A millstone continua fazendo cascalho e areia vermelha, não aceita
  basalto, deepslate nem pedra-negra, e na calcita faz só a receita do próprio Create (farinha de osso 75%).
- Mudar a escada: edite `scripts/gen_cobblegen.py` e rode `PYTHONPATH=/tmp/pylib python scripts/gen_cobblegen.py`.
