// Apocalypse Survival - páginas de informação do JEI do Round Assembler (aba "Information" ao apertar U/R no item).
// Números: base de ammo_matrix_receitas.js (333 ticks, 100 FE/t) e upgrades de ammo_matrix_maquina.js.
JEIEvents.information(event => {
  event.addItem('kubejs:ammo_matrix', [
    'Round Assembler: makes ammo with power (FE).',
    'Put a Round Assembler Recipe in the recipe slot and the materials in the 3x3 grid, in any order. Each batch uses 1 Round Assembler Recipe.',
    'Without upgrades: 16.65 s per batch at 100 FE/t (33,300 FE). The left tab holds up to 8 Speed Upgrades (faster, uses more power) and 8 Energy Upgrades (uses less power) from Mekanism.',
    'Hoppers, pipes and the AE2 Pattern Provider can feed it from any side: the recipe goes to its own slot. Ammo comes out at the bottom.'
  ])
  event.addItem('#kubejs:ammo_matrix_recipes', [
    'Round Assembler Recipe: tells the Round Assembler which ammo to make. It goes in the recipe slot of the machine and one is used per batch.',
    'Made on the crafting table with paper and wooden buttons; higher tiers also need Create sandpaper, AE2 processors and the Mekanism advanced circuit.',
    'The dye in the center is the color code of the ammo within its tier (see the item tooltip).'
  ])
})
