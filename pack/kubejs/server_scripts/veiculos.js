// Apocalypse Survival - veículos (item 231, fase B): Ultimate Car Mod e helicópteros do Civilian Aviation.
// Proposta: docs/proposta-item231-mapa-exploracao.md, seção 4. Itens: startup_scripts/veiculos_itens.js.
//
// Carro (UCM), capítulo 4: oficina com Projeto: Oficina Mecânica (catalisador), carroceria de madeira livre,
// SUV/esporte/transporte com chapa pesada e aço, rodas de borracha (ou Pneu Usado), tanque com tanque de aço do TFMG,
// bateria de chumbo, motores na Mechanical Crafter a partir do Bloco de Motor Sucateado e do Módulo de Injeção (loot).
// Combustível: gasolina e diesel do TFMG (defaultconfigs/car/fuel.toml + tag car:gas_station abaixo).
// A cadeia de biodiesel do UCM (prensa, reatores, gerador, cabos) sai: o combustível vem da refinaria do TFMG.
//
// Helicópteros (Civilian Aviation), capítulos 5 e 7: Dragonfly pede o Kit de Rotor Militar; Ranger pede o Dragonfly,
// o Painel de Aviônica e a hélice reforçada. O Painel Danificado conserta com circuito avançado + 2 eletrônicos.
// As 4 peças-chave não têm receita (nem crushing, centrífuga ou AE2): só loot (scripts/gen_loot_estruturas.py),
// airdrop, elites T3+ e minibosses (abaixo) e 1 kit garantido na quest "Asas giratórias".

const VEIC_CORES = ['white', 'orange', 'magenta', 'light_blue', 'yellow', 'lime', 'pink', 'gray', 'light_gray', 'cyan',
  'purple', 'blue', 'brown', 'green', 'red', 'black']

// lã do Dragonfly (bell47g) e do Ranger (bell206) por variante: [X, Y] do padrão original
const VEIC_DRAGONFLY = { bell47g: 'red_wool', bell47g_black: 'black_wool', bell47g_blue: 'blue_wool', bell47g_olive: 'green_wool' }
const VEIC_RANGER = {
  black: ['black_wool', 'black_wool'], blackstripe: ['black_wool', 'white_wool'], blank: ['white_wool', 'white_wool'],
  blue: ['blue_wool', 'blue_wool'], brown: ['brown_wool', 'brown_wool'], gray: ['gray_wool', 'gray_wool'],
  green: ['lime_wool', 'lime_wool'], olive: ['green_wool', 'green_wool'], orange: ['orange_wool', 'orange_wool'],
  police: ['orange_wool', 'blue_wool'], red: ['red_wool', 'red_wool'], seagreen: ['white_wool', 'green_wool'],
  skyblue: ['light_blue_wool', 'light_blue_wool'], yellow: ['yellow_wool', 'yellow_wool']
}

ServerEvents.tags('fluid', event => {
  // bomba de combustível do UCM (machines.gas_station.valid_fuels = #car:gas_station)
  event.add('car:gas_station', ['tfmg:gasoline', 'tfmg:diesel'])
})

ServerEvents.recipes(event => {
  const keepP = id => Ingredient.of('kubejs:projeto_' + id)
  const mc = (saida, padrao, chave, id) => {
    let key = {}
    Object.keys(chave).forEach(k => {
      let v = chave[k]
      key[k] = v.charAt(0) == '#' ? { tag: v.substring(1) } : { item: v }
    })
    event.custom({ type: 'create:mechanical_crafting', pattern: padrao, key: key, result: { item: saida }, acceptMirrored: false })
      .id('apocalypse:veiculos/' + id)
  }

  // ---------- UCM: fora a cadeia de biodiesel ----------
  ;['oilmill', 'backmix_reactor', 'blastfurnace', 'generator', 'split_tank', 'fluid_extractor', 'canola_oil', 'methanol',
    'cable', 'cable_insulator', 'dynamo', 'fluid_pipe'].forEach(r => event.remove({ id: 'car:' + r }))

  // ---------- oficina (Projeto: Oficina Mecânica) ----------
  event.remove({ id: 'car:car_workshop' })
  event.shaped('car:car_workshop', [
    'SMS',
    'PXP',
    'SSS'
  ], {
    S: 'tfmg:steel_ingot',
    M: 'tfmg:steel_mechanism',
    P: 'minecraft:piston',
    X: keepP('oficina')
  }).keepIngredient(keepP('oficina')).id('apocalypse:veiculos/car_workshop')
  event.remove({ id: 'car:car_workshop_outter' })
  event.shaped(Item.of('car:car_workshop_outter', 2), [
    'SIS',
    'I I',
    'SIS'
  ], { S: 'tfmg:steel_ingot', I: '#forge:ingots/iron' }).id('apocalypse:veiculos/car_workshop_outter')

  // ---------- carrocerias de metal ----------
  // o original é só concreto da cor; aqui chapa de aço (P), chapa pesada do TFMG (H, só a SUV) e o corante (D)
  const VEIC_CARROCERIA = { suv: ['HH ', 'PDP', 'PPP'], sport: ['   ', 'PD ', 'PPP'], transporter: ['PP ', 'PD ', 'PPP'] }
  VEIC_CORES.forEach(c => {
    Object.keys(VEIC_CARROCERIA).forEach(t => {
      event.remove({ id: 'car:' + c + '_' + t + '_body' })
      let chave = { P: '#forge:plates/steel', D: 'minecraft:' + c + '_dye' }
      if (t == 'suv') chave.H = 'tfmg:heavy_plate'
      event.shaped('car:' + c + '_' + t + '_body', VEIC_CARROCERIA[t], chave).id('apocalypse:veiculos/' + c + '_' + t + '_body')
    })
  })

  // ---------- rodas, tanques e bateria ----------
  event.remove({ id: 'car:wheel' })
  event.shaped('car:wheel', [' R ', 'RPR', ' R '], { R: 'tfmg:rubber_sheet', P: '#forge:plates/steel' })
    .id('apocalypse:veiculos/wheel')
  event.shapeless('car:wheel', ['kubejs:pneu_usado', '#forge:plates/steel']).id('apocalypse:veiculos/wheel_pneu_usado')
  event.remove({ id: 'car:big_wheel' })
  event.shaped('car:big_wheel', ['RRR', 'RPR', 'RRR'], { R: 'tfmg:rubber_sheet', P: '#forge:plates/steel' })
    .id('apocalypse:veiculos/big_wheel')
  event.shaped('car:big_wheel', [' U ', 'UPU', ' U '], { U: 'kubejs:pneu_usado', P: '#forge:plates/steel' })
    .id('apocalypse:veiculos/big_wheel_pneu_usado')
  event.remove({ id: 'car:tank' })
  event.shaped('car:tank', ['PTP'], { P: '#forge:plates/steel', T: 'tfmg:steel_fluid_tank' }).id('apocalypse:veiculos/tank')
  event.remove({ id: 'car:battery' })
  event.shaped('car:battery', ['C C', 'LAL', 'LLL'], {
    C: 'tfmg:capacitor_item', L: 'tfmg:lead_sheet', A: 'tfmg:sulfuric_acid_bucket'
  }).id('apocalypse:veiculos/battery')

  // ---------- motores (Mechanical Crafter, a partir das peças de loot) ----------
  ;['engine_3_cylinder', 'engine_6_cylinder', 'engine_truck'].forEach(r => event.remove({ id: 'car:' + r }))
  mc('car:engine_3_cylinder', [
    'CCC',
    'SBS',
    ' K '
  ], { C: 'tfmg:engine_cylinder', S: 'tfmg:spark_plug', B: 'kubejs:bloco_motor_sucateado', K: 'tfmg:crankshaft' }, 'engine_3_cylinder')
  mc('car:engine_6_cylinder', [
    'EIE',
    ' T '
  ], { E: 'car:engine_3_cylinder', I: 'kubejs:modulo_injecao', T: 'tfmg:turbo' }, 'engine_6_cylinder')
  mc('car:engine_truck', [
    'DDDD',
    'IBBT',
    ' KK '
  ], {
    D: 'tfmg:diesel_engine_cylinder', I: 'kubejs:modulo_injecao', B: 'kubejs:bloco_motor_sucateado',
    T: 'tfmg:transmission', K: 'tfmg:crankshaft'
  }, 'engine_truck')

  // ---------- Immersive Aircraft: peças de alumínio e aço do TFMG ----------
  event.replaceInput({ id: 'immersive_aircraft:hull' }, 'minecraft:iron_ingot', 'tfmg:aluminum_sheet')
  event.replaceInput({ id: 'immersive_aircraft:propeller' }, 'minecraft:iron_ingot', 'tfmg:aluminum_sheet')
  event.replaceInput({ id: 'immersive_aircraft:sturdy_pipes' }, 'minecraft:iron_ingot', 'tfmg:steel_pipe')
  event.remove({ id: 'immersive_aircraft:enhanced_propeller' })
  event.shaped('immersive_aircraft:enhanced_propeller', ['AC ', ' P ', ' CA'], {
    A: 'tfmg:aluminum_sheet', C: 'immersiveengineering:component_steel', P: 'immersive_aircraft:propeller'
  }).id('apocalypse:veiculos/enhanced_propeller')

  // Gyrodyne: o da missão do capítulo 4. Casco, hélice e vela saem no primeiro dia, e o motor aparece em baú; o que o segura é o Projeto:
  // Oficina Mecânica (baú só com o capítulo 3 feito; refazê-lo pede 2 mecanismos de aço). Volta inteiro, como na oficina
  event.remove({ id: 'immersive_aircraft:gyrodyne' })
  event.shaped('immersive_aircraft:gyrodyne', [
    ' S ',
    'HPH',
    'MSX'
  ], {
    S: 'immersive_aircraft:sail', H: 'immersive_aircraft:hull', P: 'immersive_aircraft:propeller',
    M: 'tfmg:steel_mechanism', X: keepP('oficina')
  }).keepIngredient(keepP('oficina')).id('apocalypse:veiculos/gyrodyne')

  // ---------- helicópteros ----------
  event.remove({ id: /^civilian_aviation:bell47g/ })
  event.remove({ id: /^civilian_aviation:bell206_/ })
  Object.keys(VEIC_DRAGONFLY).forEach(v => {
    event.shaped('civilian_aviation:' + v, [
      'PWK',
      'ESP',
      'HCC'
    ], {
      P: 'immersive_aircraft:propeller', W: 'minecraft:' + VEIC_DRAGONFLY[v], K: 'kubejs:kit_rotor_militar',
      E: 'immersive_aircraft:engine', S: 'immersive_aircraft:sturdy_pipes', H: 'immersive_aircraft:hull',
      C: '#forge:plates/steel'
    }).id('apocalypse:veiculos/' + v)
  })
  Object.keys(VEIC_RANGER).forEach(v => {
    let l = VEIC_RANGER[v]
    event.shaped('civilian_aviation:bell206_' + v, [
      'XEY',
      'SLS',
      'AHP'
    ], {
      X: 'minecraft:' + l[0], Y: 'minecraft:' + l[1], E: 'immersive_aircraft:enhanced_propeller',
      S: 'immersiveengineering:component_steel', L: '#civilian_aviation:bell47g', A: 'kubejs:painel_avionica',
      H: 'immersive_aircraft:hull', P: '#forge:plates/steel'
    }).id('apocalypse:veiculos/bell206_' + v)
  })
  event.shapeless('kubejs:painel_avionica', [
    'kubejs:painel_danificado', '#forge:circuits/advanced', 'immersiveengineering:component_electronic',
    'immersiveengineering:component_electronic'
  ]).id('apocalypse:veiculos/conserto_painel')
})

// ---------- peças-chave de mobs: Kit de Rotor (elite tier 3+ 2%, miniboss 15%) ----------
const VEIC_ROTOR_ELITE = 0.02
const VEIC_ROTOR_MINIBOSS = 0.15

EntityEvents.death(event => {
  let entity = event.entity
  if (entity.level.isClientSide()) return
  if (event.source.player == null) return
  veicDropMob(entity)
})

function veicDropMob(entity) {
  let chance = 0
  let fd = lootForgeData(entity)
  if (fd != null && (fd.contains('apoth.miniboss') || fd.contains('apoth.boss'))) chance = VEIC_ROTOR_MINIBOSS
  else if (lootTierChampion(entity) >= 3) chance = VEIC_ROTOR_ELITE
  if (chance > 0 && Math.random() < chance) {
    entity.block.popItem(Item.of('kubejs:kit_rotor_militar'))
    return true
  }
  return false
}
