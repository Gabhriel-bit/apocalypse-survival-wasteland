// Apocalypse Survival - ajustes de receitas

ServerEvents.recipes(event => {
  // ---------- TaCZ: Gun Smith Table exige latão e peças do Create ----------
  event.remove({ id: 'tacz:gun_smith_table' })
  event.shaped('tacz:gun_smith_table', [
    'SSS',
    'GMG',
    'I I'
  ], {
    S: 'create:brass_sheet',
    G: 'create:cogwheel',
    M: 'create:precision_mechanism',
    I: '#forge:ingots/iron'
  }).id('apocalypse:tacz/gun_smith_table')

  // ---------- TaCZ: munição pesada (.308, .338, .50 BMG) exige aço (TFMG) ----------
  // Receitas da Gun Smith Table (gunpack padrão): cobre -> aço
  const heavy = {
    '308':   { steel: 15, gunpowder: 10, lapis: 1,  extra: null,              count: 60 },
    '338':   { steel: 12, gunpowder: 8,  lapis: 4,  extra: null,              count: 18 },
    '50bmg': { steel: 55, gunpowder: 20, lapis: 12, extra: 'forge:rods/blaze', count: 24 }
  }
  Object.keys(heavy).forEach(cal => {
    const h = heavy[cal]
    event.remove({ id: 'tacz:ammo/' + cal })
    const mats = [
      { item: { tag: 'forge:ingots/steel' }, count: h.steel },
      { item: { tag: 'forge:gunpowder' }, count: h.gunpowder },
      { item: { tag: 'forge:gems/lapis' }, count: h.lapis }
    ]
    if (h.extra) mats.push({ item: { tag: h.extra } })
    event.custom({
      type: 'tacz:gun_smith_table_crafting',
      materials: mats,
      result: { type: 'ammo', group: cal == '308' ? 'ifp_rifle_cartridges' : 'lc_specialized', id: 'tacz:' + cal, count: h.count }
    }).id('apocalypse:tacz/ammo_' + cal)
  })

  // Create: TaCZ Automation - estojos das munições pesadas exigem aço
  event.remove({ id: 'createtaczauto:casing_308_recipe' })
  event.remove({ id: 'createtaczauto:casing_338_lapuarecipe' })
  event.remove({ id: 'createtaczauto:casing_50_bmg_recipe' })
  event.custom({
    type: 'create:compacting',
    ingredients: [{ tag: 'forge:ingots/steel' }, { item: 'create:brass_nugget' }, { item: 'create:brass_nugget' }],
    results: [{ item: 'createtaczauto:casing_308', count: 6 }]
  }).id('apocalypse:createtaczauto/casing_308')
  event.custom({
    type: 'create:compacting',
    ingredients: [{ tag: 'forge:ingots/steel' }, { item: 'create:brass_nugget' }, { item: 'create:brass_nugget' }, { item: 'create:brass_nugget' }],
    results: [{ item: 'createtaczauto:casing_338_lapua', count: 6 }]
  }).id('apocalypse:createtaczauto/casing_338_lapua')
  event.custom({
    type: 'create:compacting',
    ingredients: [{ tag: 'forge:ingots/steel' }, { tag: 'forge:ingots/steel' }, { item: 'createtaczauto:hardened_brass_sheet' }, { item: 'createtaczauto:hardened_brass_sheet' }],
    results: [{ item: 'createtaczauto:casing_50_bmg' }]
  }).id('apocalypse:createtaczauto/casing_50_bmg')

  // ---------- Legendary Survival Overhaul: sem heart containers (o pack usa Simple Hearts) ----------
  event.remove({ output: 'legendarysurvivaloverhaul:heart_container' })

  // diagnóstico: quantas receitas da gun smith table foram carregadas
  let n = 0
  event.forEachRecipe({ type: 'tacz:gun_smith_table_crafting' }, r => { n++ })
  console.info('[Apocalypse] receitas tacz:gun_smith_table_crafting: ' + n)
})
