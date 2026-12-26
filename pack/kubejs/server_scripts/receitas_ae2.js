// Apocalypse Survival - receitas do AE2 e dos addons (ExtendedAE, AE Infinity Booster)
// ExtendedAE fica com as receitas do mod (inscriber/processadores do AE2, já é tech de meio/fim).

ServerEvents.recipes(event => {
  // A antiga Matriz de Munição virou a máquina Round Assembler (ammo_matrix_maquina.js).

  // ---------- AE Infinity Booster: cartões no tier 4 do pack ----------
  // Original: 3 wireless boosters + nether star + 3 netherite (cartão de alcance infinito) e
  // 4 cartões infinitos + 4 nether stars (cartão de dimensão). No pack: ligas do Mekanism, Núcleo Mutante
  // e singularidade entrelaçada do AE2 (o cartão de dimensão liga redes entre dimensões).
  event.remove({ id: 'aeinfinitybooster:infinity_card' })
  event.shaped('aeinfinitybooster:infinity_card', [
    'ERE',
    'RNR',
    'AAA'
  ], {
    E: 'minecraft:ender_eye',
    R: 'ae2:wireless_booster',
    N: 'kubejs:nucleo_mutante',
    A: 'mekanism:alloy_reinforced'
  }).id('apocalypse:ae2/infinity_card')

  event.remove({ id: 'aeinfinitybooster:dimension_card' })
  event.shaped('aeinfinitybooster:dimension_card', [
    'AQA',
    'INI',
    'AQA'
  ], {
    A: 'mekanism:alloy_atomic',
    Q: 'ae2:quantum_entangled_singularity',
    I: 'aeinfinitybooster:infinity_card',
    N: 'minecraft:nether_star'
  }).id('apocalypse:ae2/dimension_card')
})
