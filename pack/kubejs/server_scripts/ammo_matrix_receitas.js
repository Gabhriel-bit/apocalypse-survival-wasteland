// GERADO por scripts/gen_ammo_matrix.py — não edite à mão; ajuste o gerador e rode de novo.
// Round Assembler (máquina do Multiblocked2, tipo de receita kubejs:ammo_matrix; ver ammo_matrix_maquina.js):
// - P: receita de bancada de cada Round Assembler Recipe (papel + botões de madeira; níveis altos com lixas do Create,
//   processadores do AE2 e circuito avançado do Mekanism) com 1 corante no centro: o código de cor da munição no
//   nível, que torna cada receita única (teste: comando /ammomatrix_teste receitas). Nenhuma usa munição.
// - M: receita da máquina. A Round Assembler Recipe é a 1ª entrada (slot de receita) e é consumida a cada lote; os
//   materiais (os mesmos da antiga Matriz de Munição, 100-125% da Gun Smith Table) entram no grid em qualquer ordem.
//   Base: 100 FE/t (Advanced Crushing Factory sem upgrades) por 333 ticks (upgrades: ammo_matrix_maquina.js).
// Tabelas em docs/AMMO_MATRIX.md.

ServerEvents.recipes(event => {
  const PADROES = {"1": [["BPB", "PDP", "BPB"], {"B": "#minecraft:wooden_buttons", "P": "minecraft:paper"}], "2": [["BPB", "SDS", "BPB"], {"B": "#minecraft:wooden_buttons", "P": "minecraft:paper", "S": "create:sand_paper"}], "3": [["BLB", "RDR", "BPB"], {"B": "#minecraft:wooden_buttons", "P": "minecraft:paper", "R": "create:red_sand_paper", "L": "ae2:logic_processor"}], "4": [["BCB", "RDR", "PEP"], {"B": "#minecraft:wooden_buttons", "P": "minecraft:paper", "R": "create:red_sand_paper", "C": "#forge:circuits/advanced", "E": "ae2:engineering_processor"}]}
  const P = (item, nivel, ammo, corante) => {
    const [shape, keys] = PADROES[nivel]
    const k = Object.assign({}, keys)
    k.D = corante
    event.shaped(item, shape, k).id('apocalypse:ammo_matrix/receita/' + ammo.replace(':', '/'))
  }
  const M = (ammo, item, count, ings) => {
    event.recipes.kubejs.ammo_matrix()
      .duration(333)
      // 1ª entrada = Round Assembler Recipe (slot de receita no JEI: @item_import_0), depois os materiais (@item_import_1..)
      .inputItems(item)
      .inputItems(ings)
      .perTick(true).inputFE(100).perTick(false)
      // strongNBT: o outputItems do MBD2 converte ItemStack em Ingredient e perderia o NBT (sairia tacz:ammo sem AmmoId)
      .outputItems(Item.of('tacz:ammo', '{AmmoId:"' + ammo + '"}').strongNBT().withCount(count))
      // id no namespace da categoria (kubejs:ammo_matrix): o JEI não acrescenta "Recipe By" ao tooltip da saída
      .id('kubejs:ammo_matrix/' + ammo.replace(':', '/'))
  }
  P("kubejs:ammo_matrix_recipe_tacz_12g", 1, "tacz:12g", "minecraft:red_dye")
  P("kubejs:ammo_matrix_recipe_tacz_22wmr", 1, "tacz:22wmr", "minecraft:orange_dye")
  P("kubejs:ammo_matrix_recipe_tacz_45acp", 1, "tacz:45acp", "minecraft:yellow_dye")
  P("kubejs:ammo_matrix_recipe_tacz_762x25", 1, "tacz:762x25", "minecraft:lime_dye")
  P("kubejs:ammo_matrix_recipe_tacz_9mm", 1, "tacz:9mm", "minecraft:green_dye")
  P("kubejs:ammo_matrix_recipe_daffas_939", 2, "daffas_arsenal:939", "minecraft:red_dye")
  P("kubejs:ammo_matrix_recipe_daffas_acp45", 2, "daffas_arsenal:acp45", "minecraft:orange_dye")
  P("kubejs:ammo_matrix_recipe_daffas_daffas_flechette", 2, "daffas_arsenal:daffas_flechette", "minecraft:yellow_dye")
  P("kubejs:ammo_matrix_recipe_daffas_water", 2, "daffas_arsenal:water", "minecraft:lime_dye")
  P("kubejs:ammo_matrix_recipe_tacz_300blk", 2, "tacz:300blk", "minecraft:green_dye")
  P("kubejs:ammo_matrix_recipe_tacz_46x30", 2, "tacz:46x30", "minecraft:cyan_dye")
  P("kubejs:ammo_matrix_recipe_tacz_545x39", 2, "tacz:545x39", "minecraft:light_blue_dye")
  P("kubejs:ammo_matrix_recipe_tacz_556x45", 2, "tacz:556x45", "minecraft:blue_dye")
  P("kubejs:ammo_matrix_recipe_tacz_57x28", 2, "tacz:57x28", "minecraft:purple_dye")
  P("kubejs:ammo_matrix_recipe_tacz_58x42", 2, "tacz:58x42", "minecraft:magenta_dye")
  P("kubejs:ammo_matrix_recipe_tacz_68x51fury", 2, "tacz:68x51fury", "minecraft:pink_dye")
  P("kubejs:ammo_matrix_recipe_tacz_762x39", 2, "tacz:762x39", "minecraft:brown_dye")
  P("kubejs:ammo_matrix_recipe_daffas_daffas_40mm", 3, "daffas_arsenal:daffas_40mm", "minecraft:red_dye")
  P("kubejs:ammo_matrix_recipe_daffas_elektrikal", 3, "daffas_arsenal:elektrikal", "minecraft:orange_dye")
  P("kubejs:ammo_matrix_recipe_tacz_308", 3, "tacz:308", "minecraft:yellow_dye")
  P("kubejs:ammo_matrix_recipe_tacz_30_06", 3, "tacz:30_06", "minecraft:lime_dye")
  P("kubejs:ammo_matrix_recipe_tacz_357mag", 3, "tacz:357mag", "minecraft:green_dye")
  P("kubejs:ammo_matrix_recipe_tacz_40mm", 3, "tacz:40mm", "minecraft:cyan_dye")
  P("kubejs:ammo_matrix_recipe_tacz_45_70", 3, "tacz:45_70", "minecraft:light_blue_dye")
  P("kubejs:ammo_matrix_recipe_tacz_500mag", 3, "tacz:500mag", "minecraft:blue_dye")
  P("kubejs:ammo_matrix_recipe_tacz_50ae", 3, "tacz:50ae", "minecraft:purple_dye")
  P("kubejs:ammo_matrix_recipe_tacz_762x54", 3, "tacz:762x54", "minecraft:magenta_dye")
  P("kubejs:ammo_matrix_recipe_tacz_792x57", 3, "tacz:792x57", "minecraft:pink_dye")
  P("kubejs:ammo_matrix_recipe_daffas_500", 4, "daffas_arsenal:500", "minecraft:red_dye")
  P("kubejs:ammo_matrix_recipe_tacz_338", 4, "tacz:338", "minecraft:orange_dye")
  P("kubejs:ammo_matrix_recipe_tacz_50bmg", 4, "tacz:50bmg", "minecraft:yellow_dye")
  P("kubejs:ammo_matrix_recipe_tacz_rpg_rocket", 4, "tacz:rpg_rocket", "minecraft:lime_dye")

  M("tacz:12g", "kubejs:ammo_matrix_recipe_tacz_12g", 18, ["2x #forge:storage_blocks/copper", "1x createtaczauto:large_gunpowder_pile", "2x #forge:ingots/iron"])
  M("tacz:22wmr", "kubejs:ammo_matrix_recipe_tacz_22wmr", 50, ["5x #forge:ingots/copper", "1x #forge:gunpowder"])
  M("tacz:45acp", "kubejs:ammo_matrix_recipe_tacz_45acp", 30, ["1x #forge:storage_blocks/copper", "1x #forge:ingots/copper", "2x #forge:gunpowder"])
  M("tacz:762x25", "kubejs:ammo_matrix_recipe_tacz_762x25", 45, ["1x #forge:storage_blocks/copper", "1x #forge:ingots/copper", "2x #forge:gunpowder"])
  M("tacz:9mm", "kubejs:ammo_matrix_recipe_tacz_9mm", 50, ["1x #forge:storage_blocks/copper", "1x #forge:ingots/copper", "2x #forge:gunpowder"])
  M("daffas_arsenal:939", "kubejs:ammo_matrix_recipe_daffas_939", 20, ["2x #forge:storage_blocks/copper", "2x #forge:ingots/copper", "3x #forge:gunpowder"])
  M("daffas_arsenal:acp45", "kubejs:ammo_matrix_recipe_daffas_acp45", 50, ["2x #forge:storage_blocks/copper", "4x #forge:gunpowder"])
  M("daffas_arsenal:daffas_flechette", "kubejs:ammo_matrix_recipe_daffas_daffas_flechette", 52, ["2x #forge:storage_blocks/iron", "2x #forge:gunpowder"])
  M("daffas_arsenal:water", "kubejs:ammo_matrix_recipe_daffas_water", 12, ["8x #forge:crops/potato"])
  M("tacz:300blk", "kubejs:ammo_matrix_recipe_tacz_300blk", 45, ["2x #forge:storage_blocks/copper", "3x #forge:gunpowder"])
  M("tacz:46x30", "kubejs:ammo_matrix_recipe_tacz_46x30", 48, ["1x #forge:storage_blocks/copper", "3x #forge:ingots/copper", "2x #forge:gunpowder"])
  M("tacz:545x39", "kubejs:ammo_matrix_recipe_tacz_545x39", 45, ["1x #forge:storage_blocks/copper", "4x #forge:ingots/copper", "3x #forge:gunpowder"])
  M("tacz:556x45", "kubejs:ammo_matrix_recipe_tacz_556x45", 45, ["2x #forge:storage_blocks/copper", "3x #forge:gunpowder"])
  M("tacz:57x28", "kubejs:ammo_matrix_recipe_tacz_57x28", 24, ["1x #forge:storage_blocks/copper", "3x #forge:gems/lapis", "1x #forge:gunpowder"])
  M("tacz:58x42", "kubejs:ammo_matrix_recipe_tacz_58x42", 40, ["2x #forge:storage_blocks/copper", "3x #forge:gunpowder"])
  M("tacz:68x51fury", "kubejs:ammo_matrix_recipe_tacz_68x51fury", 40, ["1x #forge:storage_blocks/copper", "6x #forge:ingots/copper", "1x createtaczauto:large_gunpowder_pile"])
  M("tacz:762x39", "kubejs:ammo_matrix_recipe_tacz_762x39", 35, ["2x #forge:storage_blocks/copper", "3x #forge:gunpowder"])
  M("daffas_arsenal:daffas_40mm", "kubejs:ammo_matrix_recipe_daffas_daffas_40mm", 3, ["2x #forge:ingots/iron", "5x #forge:ingots/copper", "1x createtaczauto:large_gunpowder_pile"])
  M("daffas_arsenal:elektrikal", "kubejs:ammo_matrix_recipe_daffas_elektrikal", 50, ["4x #forge:dusts/redstone", "1x #forge:storage_blocks/copper", "1x #forge:storage_blocks/iron"])
  M("tacz:308", "kubejs:ammo_matrix_recipe_tacz_308", 48, ["1x #forge:storage_blocks/steel", "3x #forge:ingots/steel", "1x createtaczauto:large_gunpowder_pile", "2x #forge:gunpowder", "1x #forge:gems/lapis"])
  M("tacz:30_06", "kubejs:ammo_matrix_recipe_tacz_30_06", 32, ["2x #forge:storage_blocks/copper", "2x #forge:ingots/copper", "1x createtaczauto:large_gunpowder_pile"])
  M("tacz:357mag", "kubejs:ammo_matrix_recipe_tacz_357mag", 48, ["3x #forge:storage_blocks/copper", "1x createtaczauto:large_gunpowder_pile"])
  M("tacz:40mm", "kubejs:ammo_matrix_recipe_tacz_40mm", 6, ["3x #forge:ingots/iron", "1x #forge:storage_blocks/copper", "1x createtaczauto:large_gunpowder_pile", "3x #forge:gunpowder"])
  M("tacz:45_70", "kubejs:ammo_matrix_recipe_tacz_45_70", 28, ["3x #forge:storage_blocks/copper", "1x createtaczauto:large_gunpowder_pile", "4x #forge:gems/lapis"])
  M("tacz:500mag", "kubejs:ammo_matrix_recipe_tacz_500mag", 19, ["2x #forge:storage_blocks/steel", "1x createtaczauto:large_gunpowder_pile", "3x #forge:gems/lapis"])
  M("tacz:50ae", "kubejs:ammo_matrix_recipe_tacz_50ae", 28, ["3x #forge:storage_blocks/copper", "1x createtaczauto:large_gunpowder_pile", "4x #forge:gems/lapis"])
  M("tacz:762x54", "kubejs:ammo_matrix_recipe_tacz_762x54", 60, ["3x #forge:storage_blocks/copper", "1x createtaczauto:large_gunpowder_pile", "2x #forge:gunpowder"])
  M("tacz:792x57", "kubejs:ammo_matrix_recipe_tacz_792x57", 36, ["2x #forge:storage_blocks/copper", "5x #forge:gunpowder"])
  M("daffas_arsenal:500", "kubejs:ammo_matrix_recipe_daffas_500", 20, ["4x #forge:storage_blocks/steel", "4x createtaczauto:large_gunpowder_pile"])
  M("tacz:338", "kubejs:ammo_matrix_recipe_tacz_338", 15, ["1x #forge:storage_blocks/steel", "1x #forge:ingots/steel", "1x createtaczauto:large_gunpowder_pile", "1x #forge:gunpowder", "4x #forge:gems/lapis"])
  M("tacz:50bmg", "kubejs:ammo_matrix_recipe_tacz_50bmg", 7, ["2x #forge:storage_blocks/steel", "1x createtaczauto:large_gunpowder_pile", "4x #forge:gems/lapis", "1x #forge:rods/blaze"])
  M("tacz:rpg_rocket", "kubejs:ammo_matrix_recipe_tacz_rpg_rocket", 1, ["1x #forge:ingots/iron", "1x #forge:storage_blocks/copper", "1x #forge:ingots/copper", "4x #forge:gunpowder"])
  console.info('[Apocalypse] Round Assembler: 32 Round Assembler Recipes e 32 receitas da máquina')
})
