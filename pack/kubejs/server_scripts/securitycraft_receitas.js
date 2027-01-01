// Apocalypse Survival - SecurityCraft (item 231, fase B): reforçador travado e receitas sem blocos reforçados.
// A poda do mapa de reforço está em startup_scripts/securitycraft_reforcador.js.
//
// Reforçador nível 1: aço do IE (chapa e componente) + Projeto: Reforçador (catalisador, não é gasto).
// Níveis 2 e 3 partem do nível anterior (antes podiam ser feitos direto e furavam o portão).
// Receitas que pediam bloco reforçado que não dá mais para fazer (sentinela, câmera, teclado, IMS, lentes...)
// passam a pedir o bloco comum. As grades e o alçapão de ferro reforçados continuam (o reforçador ainda faz).

const SC_RECEITA_TROCA = [
  'acacia_planks', 'bamboo_planks', 'birch_planks', 'cherry_planks', 'dark_oak_planks', 'jungle_planks',
  'mangrove_planks', 'oak_planks', 'spruce_planks', 'black_stained_glass', 'blackstone_slab', 'cobbled_deepslate_slab',
  'cobblestone_slab', 'crystal_quartz_block', 'diamond_block', 'dispenser', 'emerald_block', 'glass', 'glass_pane',
  'hopper', 'iron_block', 'obsidian', 'pink_stained_glass', 'piston', 'redstone_block', 'redstone_lamp', 'smooth_stone',
  'stone_button', 'stone_slab',
  'black_stained_glass_pane', 'blue_stained_glass_pane', 'brown_stained_glass_pane', 'cyan_stained_glass_pane',
  'gray_stained_glass_pane', 'green_stained_glass_pane', 'light_blue_stained_glass_pane', 'light_gray_stained_glass_pane',
  'lime_stained_glass_pane', 'magenta_stained_glass_pane', 'orange_stained_glass_pane', 'pink_stained_glass_pane',
  'purple_stained_glass_pane', 'red_stained_glass_pane', 'white_stained_glass_pane', 'yellow_stained_glass_pane'
]

ServerEvents.loaded(event => {
  if (global.scPodaReforcador) global.scPodaReforcador('servidor')
})

ServerEvents.recipes(event => {
  const keepP = Ingredient.of('kubejs:projeto_reforcador')
  const IRB = Java.loadClass('net.geforcemods.securitycraft.api.IReinforcedBlock')
  const REG = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
  const RL = Java.loadClass('net.minecraft.resources.ResourceLocation')

  // bloco comum de cada reforçado (pelo mapa inverso do próprio SecurityCraft; o crystal quartz é do SC)
  SC_RECEITA_TROCA.forEach(n => {
    let rid = 'securitycraft:reinforced_' + n
    let rb = REG.BLOCKS.getValue(new RL(rid))
    let vb = rb == null ? null : IRB.SECURITYCRAFT_TO_VANILLA.get(rb)
    let alvo = vb == null ? null : String(REG.BLOCKS.getKey(vb))
    if (alvo == null || alvo == 'minecraft:air') {
      console.warn('[Apocalypse] SecurityCraft: sem bloco comum para ' + rid)
      return
    }
    event.replaceInput({ mod: 'securitycraft', not: { output: /^securitycraft:reinforced_/ } }, rid, alvo)
  })

  // o leitor de cartões pedia pedra reforçada, que não dá mais para fazer, e os cartões não serviam para nada. Só ele muda
  event.replaceInput({ id: 'securitycraft:keycard_reader' }, '#securitycraft:reinforced/stone_crafting_materials', '#minecraft:stone_crafting_materials')

  event.remove({ id: 'securitycraft:universal_block_reinforcer_lvl1' })
  event.shaped('securitycraft:universal_block_reinforcer_lvl1', [
    'CSG',
    'RLS',
    'XR '
  ], {
    C: 'immersiveengineering:component_steel',
    S: '#forge:plates/steel',
    G: '#forge:glass/colorless',
    R: '#forge:dusts/redstone',
    L: 'securitycraft:laser_block',
    X: keepP
  }).keepIngredient(keepP).id('apocalypse:securitycraft/reforcador_1')

  event.remove({ id: 'securitycraft:universal_block_reinforcer_lvl2' })
  event.shapeless('securitycraft:universal_block_reinforcer_lvl2', [
    'securitycraft:universal_block_reinforcer_lvl1', 'minecraft:diamond_block', 'minecraft:black_stained_glass',
    'immersiveengineering:component_steel'
  ]).id('apocalypse:securitycraft/reforcador_2')

  event.remove({ id: 'securitycraft:universal_block_reinforcer_lvl3' })
  event.shapeless('securitycraft:universal_block_reinforcer_lvl3', [
    'securitycraft:universal_block_reinforcer_lvl2', 'minecraft:emerald_block', 'minecraft:pink_stained_glass',
    'kubejs:nucleo_mutante'
  ]).id('apocalypse:securitycraft/reforcador_3')
})
