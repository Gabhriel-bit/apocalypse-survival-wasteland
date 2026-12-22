// Apocalypse Survival - receitas do Projeto Lázaro (capítulos 9 e 10). Cadeia em docs/LAZARO.md.
//
//   Kit de Coleta (HDPE, tesoura, frascos, circuito) -> 6 amostras (mutantes abatidos, lazaro.js)
//   Painel de Amostras: Misturador do Create (bacia, sem calor), 2 de cada uma das 6 amostras + HDPE + 2 frascos
//   Câmara de Injeção Química: Painel + cloreto de hidrogênio -> 4 Soros Brutos
//   Câmara de Reação Pressurizada: Soro + água + oxigênio -> Antígeno Lázaro (+ hidrogênio)
//   Combinador: Antígeno + 2 frascos -> 2 Vacinas Protótipo
// Depois do Paciente Zero (Amostra-Mãe = catalisador, keepIngredient, funciona em autocraft do AE2):
//   Cultura Viral: Amostra-Mãe + 7 carnes podres + Núcleo Mutante -> 4 culturas
//   Câmara de Injeção Química: Cultura + cloreto de hidrogênio -> 2 Soros Brutos
//   Cura Definitiva: Amostra-Mãe + 4 Antígenos + 2 HDPE + 2 circuitos elite -> 4 doses (128 doses = 32 crafts)

ServerEvents.recipes(event => {
  event.shaped('kubejs:kit_coleta', [
    'PSP',
    'GCG',
    'PPP'
  ], {
    P: 'mekanism:hdpe_sheet',
    S: 'minecraft:shears',
    G: 'minecraft:glass_bottle',
    C: '#forge:circuits/basic'
  }).id('apocalypse:lazaro/kit_coleta')

  // 15 itens não cabem na bancada: Misturador do Create (bacia, sem calor); automatizável
  let painel = []
  ;['rastejante', 'cuspidor', 'bolhoso', 'cabeca_partida', 'brutamontes', 'gigante'].forEach(a => {
    painel.push({ item: 'kubejs:amostra_' + a })
    painel.push({ item: 'kubejs:amostra_' + a })
  })
  painel.push({ item: 'mekanism:hdpe_sheet' })
  painel.push({ item: 'minecraft:glass_bottle' })
  painel.push({ item: 'minecraft:glass_bottle' })
  event.custom({
    type: 'create:mixing',
    ingredients: painel,
    results: [{ item: 'kubejs:painel_amostras' }],
    processingTime: 200
  }).id('apocalypse:lazaro/painel_amostras')

  event.custom({
    type: 'mekanism:injecting',
    itemInput: { ingredient: { item: 'kubejs:painel_amostras' } },
    chemicalInput: { amount: 2, gas: 'mekanism:hydrogen_chloride' },
    output: { item: 'kubejs:soro_bruto', count: 4 }
  }).id('apocalypse:lazaro/soro_do_painel')

  event.custom({
    type: 'mekanism:reaction',
    duration: 200,
    itemInput: { ingredient: { item: 'kubejs:soro_bruto' } },
    fluidInput: { amount: 250, tag: 'minecraft:water' },
    gasInput: { amount: 200, gas: 'mekanism:oxygen' },
    itemOutput: { item: 'kubejs:antigeno_lazaro' },
    gasOutput: { amount: 100, gas: 'mekanism:hydrogen' }
  }).id('apocalypse:lazaro/antigeno')

  event.custom({
    type: 'mekanism:combining',
    mainInput: { ingredient: { item: 'kubejs:antigeno_lazaro' } },
    extraInput: { amount: 2, ingredient: { item: 'minecraft:glass_bottle' } },
    output: { item: 'kubejs:vacina_prototipo', count: 2 }
  }).id('apocalypse:lazaro/vacina_prototipo')

  event.shaped(Item.of('kubejs:cultura_viral', 4), [
    'RRR',
    'RMR',
    'RNR'
  ], {
    R: 'minecraft:rotten_flesh',
    M: 'kubejs:amostra_mae',
    N: 'kubejs:nucleo_mutante'
  }).keepIngredient('kubejs:amostra_mae').id('apocalypse:lazaro/cultura_viral')

  event.custom({
    type: 'mekanism:injecting',
    itemInput: { ingredient: { item: 'kubejs:cultura_viral' } },
    chemicalInput: { amount: 1, gas: 'mekanism:hydrogen_chloride' },
    output: { item: 'kubejs:soro_bruto', count: 2 }
  }).id('apocalypse:lazaro/soro_da_cultura')

  event.shaped(Item.of('kubejs:cura_definitiva', 4), [
    'AHA',
    'CMC',
    'AHA'
  ], {
    A: 'kubejs:antigeno_lazaro',
    H: 'mekanism:hdpe_sheet',
    C: '#forge:circuits/elite',
    M: 'kubejs:amostra_mae'
  }).keepIngredient('kubejs:amostra_mae').id('apocalypse:lazaro/cura_definitiva')

  // reposição do sinalizador (a quest dá um; ninguém fica travado se perder)
  event.shaped('kubejs:sinalizador_amanhecer', [
    'CTC',
    'CRC',
    'CTC'
  ], {
    C: 'kubejs:cura_definitiva',
    T: 'minecraft:redstone_torch',
    R: 'minecraft:lightning_rod'
  }).id('apocalypse:lazaro/sinalizador_amanhecer')
})
