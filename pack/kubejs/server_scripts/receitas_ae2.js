// Apocalypse Survival - receitas do AE2 e dos addons (ExtendedAE, AE Infinity Booster)
// ExtendedAE fica com as receitas do mod (inscriber/processadores do AE2, já é tech de meio/fim).

ServerEvents.recipes(event => {
  // ---------- Matriz de Munição (munição no autocraft do AE2) ----------
  // Exige a Gun Smith Table (Create: latão + mecanismo de precisão) e processadores do AE2.
  // As receitas de munição com a matriz são geradas em municao_ae2.js (scripts/gen_municao_ae2.py).
  event.shaped('kubejs:matriz_municao', [
    'SCS',
    'EGE',
    'SPS'
  ], {
    S: '#forge:plates/steel',
    C: 'ae2:calculation_processor',
    E: 'ae2:engineering_processor',
    G: 'tacz:gun_smith_table',
    P: 'create:precision_mechanism'
  }).id('apocalypse:ae2/matriz_municao')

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
