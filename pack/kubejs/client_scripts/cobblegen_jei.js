// Apocalypse Survival - JEI da Mineração infinita (CobbleGen + Create). Tabela: docs/COBBLEGEN.md.
JEIEvents.information(event => {
  const geral = [
    'Infinite mining: a plain stone generator (lava + water) + mechanical drill + crushing wheels + fan with water.',
    'The block UNDER the generated block changes what comes out (CobbleGen): nothing = cobblestone; iron = + andesite, diorite, granite, tuff; brass = + deepslate; TFMG steel = + calcite; IE steel = + blackstone; osmium = + end stone.',
    'The stones become sediment in the crushing wheels; washed sediment (Bulk Washing) gives nuggets, dusts and crushed ore. The generators show up in the CobbleGen category of JEI.'
  ]
  event.addItem('#kubejs:sedimentos', geral)
  ;['minecraft:iron_block', 'create:brass_block', 'tfmg:steel_block', 'immersiveengineering:storage_steel', 'mekanism:block_osmium'].forEach(b => {
    event.addItem(b, ['Also a stone generator modifier (CobbleGen): put it under the generated block. See Infinite Mining in the quest book.'])
  })
})
