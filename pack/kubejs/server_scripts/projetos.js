// Apocalypse Survival - receitas dos Projetos (blueprints) e gates entre mods (26.12.5.0). Tabela: docs/PROGRESSAO.md.
//
// Projeto = catalisador (keepIngredient): volta inteiro depois da receita, também em padrão de crafting do AE2
// (o Molecular Assembler devolve o "resto" da receita para a rede, igual a balde vazio).
//
// Gates com Projeto:
//   Kit de Armeiro T2/T3/T4 (1 por arma do tier na Gun Smith Table, ver scripts/gen_tiers.py)
//   Controlador da Torre de Destilação do TFMG (o Projeto ocupa o lugar da bússola)
//   Tijolo de Alto-Forno Reforçado do IE (Alto-Forno Avançado)
//   Infusor Metalúrgico do Mekanism (o Projeto ocupa o lugar de uma das fornalhas)
//   Controlador ME do AE2 (o Projeto e um circuito avançado do Mekanism ocupam o lugar de 2 cristais de fluix)
// Dependências cruzadas (sem Projeto):
//   Carcaça de Aço do Mekanism pede componente de aço do IE
//   Inscriber do AE2 pede liga reforçada do Mekanism
//   Fábricas e instaladores Elite/Ultimate do Mekanism pedem 2 Núcleos Mutantes (no lugar do ouro/diamante)
//   Jetpack do Mekanism pede uma pastilha de polônio, que só sai do reator de fissão (o Armored Jetpack e o módulo do MekaSuit partem dele)
//   O mod de compatibilidade entre Mekanism e TFMG trazia outra receita para 22 destes itens, sem Projeto nem Núcleo: saem (semAtalho)
// Custos de automação e veículos (26.12.5.0, feature/boss-final; Immersive Vehicles removido na 26.12.5.1):
//   Motor do Immersive Aircraft: vela de ignição e ferro fundido do TFMG
//   Mechanical Crafter: + mecanismo de precisão (2 por receita, eram 3); Brass Casing: chapa de latão (era lingote)
//   Componentes de célula 64k e 256k do AE2: + 2 processadores de engenharia
//   Escavadeira do IE: Projeto: Escavadeira no inventário ao montar (startup_scripts/lazaro_eventos.js)
// Rotas sem sorte para todo Projeto: "redesenho" (livro + materiais do próprio tier) e cópia (Projeto + papel + tinta).

ServerEvents.recipes(event => {
  const P = id => Item.of('kubejs:projeto_' + id)
  // Ingredient, não string: 'a' + b vira ConsString no Rhino (não é java.lang.String) e o filtro do
  // keepIngredient sai vazio, o que devolvia TODOS os ingredientes da grade (e no Molecular Assembler).
  const keepP = id => Ingredient.of('kubejs:projeto_' + id)

  // só estas 22: com extra_recipes = false voltariam as receitas originais do Mekanism, mais baratas, e quase 90 itens sairiam antes
  const semAtalho = id => event.remove({ id: 'mekanism_tfmg_compat:mekanism/recipes/' + id })

  // ---------- Kits de Armeiro ----------
  event.shaped(Item.of('kubejs:kit_armeiro_t2', 2), [
    'SPS',
    'BAB'
  ], {
    P: keepP('armas_t2'),
    S: '#forge:ingots/steel',
    B: '#forge:plates/brass',
    A: 'create:andesite_alloy'
  }).keepIngredient(keepP('armas_t2')).id('apocalypse:projetos/kit_armeiro_t2')

  event.shaped(Item.of('kubejs:kit_armeiro_t3', 2), [
    'SPS',
    'CTC'
  ], {
    P: keepP('armas_t3'),
    S: '#forge:plates/steel',
    C: 'immersiveengineering:component_steel',
    T: 'immersiveengineering:stick_treated'
  }).keepIngredient(keepP('armas_t3')).id('apocalypse:projetos/kit_armeiro_t3')

  event.shaped('kubejs:kit_armeiro_t4', [
    'SPS',
    'ACA'
  ], {
    P: keepP('armas_t4'),
    S: '#forge:plates/steel',
    A: 'mekanism:alloy_reinforced',
    C: 'immersiveengineering:component_steel'
  }).keepIngredient(keepP('armas_t4')).id('apocalypse:projetos/kit_armeiro_t4')

  // ---------- Gates de máquina ----------
  event.remove({ id: 'tfmg:crafting/kinetics/steel_distillation_controller' })
  event.shaped('tfmg:steel_distillation_controller', [
    'SIS',
    'EPE',
    'MHM'
  ], {
    S: '#forge:plates/lead',
    I: 'tfmg:industrial_pipe',
    E: 'create:electron_tube',
    P: keepP('refinaria'),
    M: 'tfmg:steel_mechanism',
    H: 'tfmg:heavy_machinery_casing'
  }).keepIngredient(keepP('refinaria')).id('apocalypse:projetos/steel_distillation_controller')

  event.remove({ id: 'immersiveengineering:crafting/blastbrick_reinforced' })
  event.shaped(Item.of('immersiveengineering:blastbrick_reinforced', 3), [
    'BBB',
    'SPS'
  ], {
    B: 'immersiveengineering:blastbrick',
    S: '#forge:plates/steel',
    P: keepP('alto_forno')
  }).keepIngredient(keepP('alto_forno')).id('apocalypse:projetos/blastbrick_reinforced')

  event.remove({ id: 'mekanism:metallurgic_infuser' })
  semAtalho('metallurgic_infuser')
  event.shaped('mekanism:metallurgic_infuser', [
    'IFI',
    'RPR',
    'IOI'
  ], {
    I: '#forge:ingots/iron',
    F: 'minecraft:furnace',
    R: '#forge:dusts/redstone',
    P: keepP('mekanism'),
    O: '#forge:ingots/osmium'
  }).keepIngredient(keepP('mekanism')).id('apocalypse:projetos/metallurgic_infuser')

  event.remove({ id: 'ae2:network/blocks/controller' })
  event.shaped('ae2:controller', [
    'aPa',
    'bcb',
    'aCa'
  ], {
    a: 'ae2:smooth_sky_stone_block',
    b: 'ae2:fluix_crystal',
    c: 'ae2:engineering_processor',
    P: keepP('rede_me'),
    C: '#forge:circuits/advanced'
  }).keepIngredient(keepP('rede_me')).id('apocalypse:projetos/ae2_controller')

  // ---------- Dependências cruzadas ----------
  event.remove({ id: 'mekanism:steel_casing' })
  semAtalho('steel_casing')
  event.shaped('mekanism:steel_casing', [
    'SCS',
    'GOG',
    'SCS'
  ], {
    S: '#forge:ingots/steel',
    C: 'immersiveengineering:component_steel',
    G: '#forge:glass/silica',
    O: '#forge:ingots/osmium'
  }).id('apocalypse:gates/mekanism_steel_casing')

  event.remove({ id: 'ae2:network/blocks/inscribers' })
  event.shaped('ae2:inscriber', [
    'aba',
    'cRa',
    'aba'
  ], {
    a: '#forge:ingots/iron',
    b: 'minecraft:sticky_piston',
    c: '#forge:ingots/copper',
    R: 'mekanism:alloy_reinforced'
  }).id('apocalypse:gates/ae2_inscriber')

  // Elite/Ultimate do Mekanism: mesma receita (mek_data, mantém o conteúdo da fábrica), ouro/diamante -> Núcleo
  const FABRICAS = ['combining', 'compressing', 'crushing', 'enriching', 'infusing', 'injecting', 'purifying', 'sawing', 'smelting']
  const NIVEIS = [
    ['elite', 'advanced', 'mekanism:alloys/reinforced', 'forge:circuits/elite'],
    ['ultimate', 'elite', 'mekanism:alloys/atomic', 'forge:circuits/ultimate']
  ]
  NIVEIS.forEach(n => {
    FABRICAS.forEach(f => {
      event.remove({ id: 'mekanism:factory/' + n[0] + '/' + f })
      semAtalho('factory/' + n[0] + '/' + f)
      event.custom({
        type: 'mekanism:mek_data',
        key: {
          A: { tag: n[2] },
          C: { tag: n[3] },
          I: { item: 'kubejs:nucleo_mutante' },
          P: { item: 'mekanism:' + n[1] + '_' + f + '_factory' }
        },
        pattern: ['ACA', 'IPI', 'ACA'],
        result: { item: 'mekanism:' + n[0] + '_' + f + '_factory' }
      }).id('apocalypse:gates/factory_' + n[0] + '_' + f)
    })
    event.remove({ id: 'mekanism:tier_installer/' + n[0] })
    semAtalho('tier_installer/' + n[0])
    event.shaped('mekanism:' + n[0] + '_tier_installer', [
      'ACA',
      'INI',
      'ACA'
    ], {
      A: '#' + n[2],
      C: '#' + n[3],
      I: 'kubejs:nucleo_mutante',
      N: '#minecraft:planks'
    }).id('apocalypse:gates/tier_installer_' + n[0])
  })

  // Jetpack: a grade do Mekanism (mek_data: o gás do tanque passa para ele), com a pastilha no lugar do estanho de baixo
  event.remove({ id: 'mekanism:jetpack' })
  event.custom({
    type: 'mekanism:mek_data',
    key: {
      C: { tag: 'forge:circuits/basic' },
      I: { tag: 'forge:ingots/tin' },
      P: { item: 'mekanism:pellet_polonium' },
      S: { tag: 'forge:ingots/steel' },
      T: { item: 'mekanism:basic_chemical_tank' }
    },
    pattern: ['SCS', 'ITI', ' P '],
    result: { item: 'mekanism:jetpack' }
  }).id('apocalypse:gates/jetpack')

  // ---------- Aviões: peças do TFMG ----------
  event.remove({ id: 'immersive_aircraft:engine' })
  event.shaped('immersive_aircraft:engine', [
    ' S ',
    'PFP',
    'CIC'
  ], {
    S: 'tfmg:spark_plug',
    P: 'minecraft:piston',
    F: 'minecraft:blast_furnace',
    C: 'tfmg:cast_iron_ingot',
    I: 'immersive_aircraft:boiler'
  }).id('apocalypse:gates/aircraft_engine')

  // ---------- Create: automação mais cara ----------
  event.remove({ id: 'create:crafting/kinetics/mechanical_crafter' })
  event.shaped(Item.of('create:mechanical_crafter', 2), [
    'BPB',
    ' C ',
    ' R '
  ], {
    B: 'create:electron_tube',
    P: 'create:precision_mechanism',
    C: 'create:brass_casing',
    R: 'minecraft:crafting_table'
  }).id('apocalypse:gates/mechanical_crafter')
  ;['log', 'wood'].forEach(t => {
    event.remove({ id: 'create:item_application/brass_casing_from_' + t })
    event.custom({
      type: 'create:item_application',
      ingredients: [{ tag: 'forge:stripped_' + t + 's' }, { tag: 'forge:plates/brass' }],
      results: [{ item: 'create:brass_casing' }]
    }).id('apocalypse:gates/brass_casing_from_' + t)
  })

  // ---------- AE2: 64k e 256k pedem processadores de engenharia ----------
  ;[['64k', '16k', '#forge:dusts/glowstone'], ['256k', '64k', 'ae2:sky_dust']].forEach(c => {
    event.remove({ id: 'ae2:network/cells/item_storage_components_cell_' + c[0] + '_part' })
    event.shaped('ae2:cell_component_' + c[0], [
      'aba',
      'cdc',
      'ebe'
    ], {
      a: c[2],
      b: 'ae2:calculation_processor',
      c: 'ae2:cell_component_' + c[1],
      d: 'ae2:quartz_glass',
      e: 'ae2:engineering_processor'
    }).id('apocalypse:gates/ae2_cell_component_' + c[0])
  })

  // ---------- Água na fogueira ----------
  // A quest "Purified water" (Day Zero) manda ferver a garrafa na fornalha ou na fogueira, e o LSO só traz a fornalha.
  // Mesma garrafa de água do LSO, no tempo normal de fogueira. Só água: as outras poções são o mesmo item, com outro NBT.
  event.custom({
    type: 'minecraft:campfire_cooking',
    category: 'misc',
    ingredient: { type: 'forge:partial_nbt', item: 'minecraft:potion', nbt: '{Potion:"minecraft:water"}' },
    result: 'legendarysurvivaloverhaul:purified_water_bottle',
    experience: 0,
    cookingtime: 600
  }).id('apocalypse:sobrevivencia/agua_purificada_fogueira')

  // ---------- Sobrevivência automatizável ----------
  // Água purificada do LSO no misturador do Create, sem calor: o carvão vegetal filtra (quest "Água automática").
  event.custom({
    type: 'create:mixing',
    ingredients: [
      { fluid: 'minecraft:water', amount: 250 },
      { item: 'minecraft:glass_bottle' },
      { item: 'minecraft:charcoal' }
    ],
    results: [{ item: 'legendarysurvivaloverhaul:purified_water_bottle' }]
  }).id('apocalypse:sobrevivencia/agua_purificada_misturador')

  // ---------- Redesenho (sem RNG) e cópia ----------
  const REDESENHO = {
    armas_t2: { S: '#forge:ingots/steel', M: 'tfmg:steel_mechanism', X: 'create:precision_mechanism' },
    armas_t3: { S: '#forge:plates/steel', M: 'immersiveengineering:component_steel', X: 'immersiveengineering:component_electronic' },
    armas_t4: { S: 'mekanism:alloy_reinforced', M: '#forge:circuits/advanced', X: 'kubejs:nucleo_mutante' },
    refinaria: { S: '#forge:plates/lead', M: 'tfmg:steel_mechanism', X: 'tfmg:industrial_pipe' },
    alto_forno: { S: '#forge:plates/steel', M: 'immersiveengineering:blastbrick', X: 'immersiveengineering:component_iron' },
    mekanism: { S: '#forge:ingots/osmium', M: 'minecraft:redstone_block', X: '#forge:ingots/steel' },
    rede_me: { S: 'ae2:fluix_crystal', M: 'ae2:engineering_processor', X: 'ae2:smooth_sky_stone_block' },
    escavadeira: { S: '#forge:plates/steel', M: 'immersiveengineering:component_steel', X: 'immersiveengineering:sheetmetal_steel' },
    torre: { S: '#forge:plates/steel', M: 'tfmg:steel_mechanism', X: 'minecraft:observer' },
    oficina: { S: 'tfmg:steel_ingot', M: 'tfmg:steel_mechanism', X: 'minecraft:piston' },
    reforcador: { S: '#forge:plates/steel', M: 'immersiveengineering:component_steel', X: 'minecraft:iron_bars' }
  }
  Object.keys(REDESENHO).forEach(id => {
    let k = REDESENHO[id]
    event.shaped(P(id), [
      'SMS',
      'XLX',
      'SMS'
    ], {
      S: k.S,
      M: k.M,
      X: k.X,
      L: 'minecraft:writable_book'
    }).id('apocalypse:projetos/redesenho_' + id)
    event.shaped(Item.of('kubejs:projeto_' + id, 2), [
      'pip',
      'pPp',
      'pLp'
    ], {
      p: 'minecraft:paper',
      i: 'minecraft:ink_sac',
      L: '#forge:gems/lapis',
      P: keepP(id)
    }).id('apocalypse:projetos/copia_' + id)
  })
})
