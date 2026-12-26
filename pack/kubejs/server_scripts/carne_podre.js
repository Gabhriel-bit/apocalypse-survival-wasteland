// Apocalypse Survival - o que fazer com a carne podre (26.12.7.0)
// 13 receitas aprovadas pelo dono: bancada, fornalha, Create, Immersive Engineering e Mekanism.
// As que já existiam continuam onde estavam: Spider Eye (receitas.js) e Cultura Viral (lazaro_receitas.js).
// Teste: test-kit/kubejs/server_scripts/zz_selftest_carne.js (monta cada máquina e deixa rodar).

ServerEvents.recipes(event => {
  const CARNE = 'minecraft:rotten_flesh'
  const carnes = n => {
    let l = []
    for (let i = 0; i < n; i++) l.push({ item: CARNE })
    return l
  }

  // ---------- Fornalha (serve também para os fornos do Iron Furnaces) ----------
  event.smelting('minecraft:leather', CARNE).xp(0.1).cookingTime(200).id('apocalypse:carne_podre/leather_smelting')

  // ---------- Bancada ----------
  // O Mixer do Create também executa receitas sem forma da bancada. Sem o final "_manual_only" (o Create pula essas
  // receitas nas máquinas dele), 3 carnes na bacia virariam farinha de osso antes de completar a slimeball e a
  // pólvora, e empatariam com o Spider Eye.
  event.shapeless('2x minecraft:bone_meal', [CARNE, CARNE, CARNE]).id('apocalypse:carne_podre/bone_meal_manual_only')
  event.shapeless('2x minecraft:candle', [CARNE, CARNE, 'minecraft:string']).id('apocalypse:carne_podre/candle')
  event.shapeless('2x minecraft:torch', [CARNE, 'minecraft:stick']).id('apocalypse:carne_podre/torch')

  // ---------- Create ----------
  event.custom({
    type: 'create:milling',
    ingredients: carnes(1),
    processingTime: 100,
    results: [{ item: 'minecraft:string', chance: 0.5 }]
  }).id('apocalypse:carne_podre/string_milling')
  event.custom({
    type: 'create:crushing',
    ingredients: carnes(1),
    processingTime: 100,
    results: [{ item: 'minecraft:bone_meal' }, { item: 'minecraft:bone', chance: 0.25 }]
  }).id('apocalypse:carne_podre/bone_meal_crushing')
  event.custom({
    type: 'create:mixing',
    heatRequirement: 'heated',
    ingredients: carnes(4).concat([{ fluid: 'minecraft:water', amount: 250 }]),
    results: [{ item: 'minecraft:slime_ball', count: 2 }]
  }).id('apocalypse:carne_podre/slime_ball_mixing')
  event.custom({
    type: 'create:mixing',
    ingredients: carnes(8).concat([{ item: 'minecraft:charcoal' }, { tag: 'forge:dusts/sulfur' }]),
    results: [{ item: 'minecraft:gunpowder', count: 2 }]
  }).id('apocalypse:carne_podre/gunpowder_mixing')

  // ---------- Immersive Engineering (tempo e energia iguais aos das receitas do mod) ----------
  event.custom({
    type: 'immersiveengineering:coke_oven',
    input: { base_ingredient: { item: CARNE }, count: 4 },
    result: { item: 'minecraft:charcoal' },
    creosote: 250,
    time: 900
  }).id('apocalypse:carne_podre/charcoal_coke_oven')
  event.custom({
    type: 'immersiveengineering:squeezer',
    input: { item: CARNE },
    fluid: { fluid: 'immersiveengineering:plantoil', amount: 60 },
    energy: 6400
  }).id('apocalypse:carne_podre/plantoil_squeezer')
  event.custom({
    type: 'immersiveengineering:fermenter',
    input: { item: CARNE },
    fluid: { fluid: 'immersiveengineering:ethanol', amount: 60 },
    energy: 6400
  }).id('apocalypse:carne_podre/ethanol_fermenter')

  // ---------- Mekanism ----------
  event.custom({
    type: 'mekanism:crushing',
    input: { ingredient: { item: CARNE } },
    output: { item: 'mekanism:bio_fuel', count: 2 }
  }).id('apocalypse:carne_podre/bio_fuel_crushing')
  event.custom({
    type: 'mekanism:injecting',
    itemInput: { ingredient: { item: CARNE } },
    chemicalInput: { amount: 1, gas: 'mekanism:hydrogen_chloride' },
    output: { item: 'minecraft:leather', count: 2 }
  }).id('apocalypse:carne_podre/leather_injecting')
})
