// Apocalypse Survival - Iron Furnaces dentro da progressão do pack (26.12.6.0).
//
// Cobre, ferro, prata e ouro ficam com a receita do mod (capítulos 0 a 2). Do diamante para cima, o forno e o
// "Upgrade" (que troca o forno já colocado) pedem peças do capítulo certo, com a mesma receita nos dois:
//   Diamante: aço (capítulo 3)            Cristal: liga infundida do Mekanism (capítulo 7)
//   Obsidiana: componente de aço do IE (5)  Netherite: liga reforçada do Mekanism (7)
//   Esmeralda: receita do mod (8 esmeraldas já são caras no pack)
// Augments: Speed = mecanismo de precisão; Generator = dínamo do IE; Factory = Steel Casing do Mekanism.
// Fora do pack: Rainbow Furnace (50.000 RF/t) e os fornos do Allthemodium (mod ausente).
// Velocidades e geração de energia: config/ironfurnaces-client.toml (o servidor também lê esse arquivo).
ServerEvents.recipes(event => {
  const IF = 'ironfurnaces:'
  const FORA = ['rainbow_core', 'rainbow_plating', 'rainbow_plating_no_silver', 'furnaces/million_furnace']
  FORA.forEach(id => event.remove({ id: IF + id }))

  // [saída, receita original, miolo, padrão, chaves]
  const troca = (saida, original, miolo, padrao, chaves) => {
    event.remove({ id: IF + original })
    event.shaped(IF + saida, padrao, Object.assign({ X: miolo }, chaves)).id('apocalypse:' + original.replace('/', '_'))
  }

  const DIAMANTE = ['DDD', 'SXS', 'DDD']
  const dDiamante = { D: '#forge:gems/diamond', S: '#forge:ingots/steel' }
  troca('diamond_furnace', 'furnaces/diamond_furnace', '#forge:furnaces/gold', DIAMANTE, dDiamante)
  troca('upgrade_diamond', 'upgrades/upgrade_diamond', '#forge:ingots/gold', DIAMANTE, dDiamante)

  const CRISTAL = ['GGG', 'AXA', 'GEG']
  const dCristal = { G: '#forge:glass', A: 'mekanism:alloy_infused', E: 'minecraft:ender_eye' }
  troca('crystal_furnace', 'furnaces/crystal_furnace', '#forge:furnaces/diamond', CRISTAL, dCristal)
  troca('upgrade_crystal', 'upgrades/upgrade_crystal', '#forge:gems/diamond', CRISTAL, dCristal)

  const OBSIDIANA = ['OBO', 'CXC', 'OBO']
  const dObsidiana = { O: '#forge:obsidian', B: '#forge:rods/blaze', C: 'immersiveengineering:component_steel' }
  troca('obsidian_furnace', 'furnaces/obsidian_furnace', '#forge:furnaces/emerald', OBSIDIANA, dObsidiana)
  troca('obsidian_furnace', 'furnaces/obsidian_furnace2', '#forge:furnaces/crystal', OBSIDIANA, dObsidiana)
  troca('upgrade_obsidian', 'upgrades/upgrade_obsidian', '#forge:gems/emerald', OBSIDIANA, dObsidiana)
  troca('upgrade_obsidian2', 'upgrades/upgrade_obsidian2', '#forge:glass', OBSIDIANA, dObsidiana)

  const NETHERITE = ['NRN', 'RXR', 'NSN']
  const dNetherite = { N: 'minecraft:netherite_ingot', R: 'mekanism:alloy_reinforced', S: '#minecraft:soul_fire_base_blocks' }
  troca('netherite_furnace', 'furnaces/netherite_furnace', '#forge:furnaces/obsidian', NETHERITE, dNetherite)
  troca('upgrade_netherite', 'upgrades/upgrade_netherite', 'minecraft:obsidian', NETHERITE, dNetherite)

  const AUGMENT = ['#R#', 'PXP', '#R#']
  const dAugment = { '#': '#forge:stone', P: 'minecraft:paper', R: '#forge:dusts/redstone' }
  troca('augment_speed', 'augments/augment_speed', 'create:precision_mechanism', AUGMENT, dAugment)
  troca('augment_generator', 'augments/augment_generator', 'immersiveengineering:dynamo', AUGMENT, dAugment)
  troca('augment_factory', 'augments/augment_factory', 'mekanism:steel_casing', AUGMENT, dAugment)
})
