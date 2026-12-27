// Apocalypse Survival - JEI da Mineração infinita (CobbleGen + Create). Tabela: docs/COBBLEGEN.md.
JEIEvents.information(event => {
  const geral = [
    Text.translate('apocalypse.jei.infinite_mining_a_plain_stone_generator'),
    Text.translate('apocalypse.jei.the_block_under_the_generated_block'),
    Text.translate('apocalypse.jei.the_stones_become_sediment_in_the')
  ]
  event.addItem('#kubejs:sedimentos', geral)
  ;['minecraft:iron_block', 'create:brass_block', 'tfmg:steel_block', 'immersiveengineering:storage_steel', 'mekanism:block_osmium'].forEach(b => {
    event.addItem(b, [Text.translate('apocalypse.jei.also_a_stone_generator_modifier_cobblegen')])
  })
})
