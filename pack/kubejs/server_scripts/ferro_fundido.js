// Apocalypse Survival - Cast Iron Ingot do TFMG (Create: The Factory Must Grow) sem Blaze Burner
// A receita original (Compacting do Create com calor: 1 lingote de ferro + 1 carvão) depende do Blaze Burner, e o blaze
// só existe nas fortalezas do Nether. Estas duas receitas dão o mesmo lingote sem calor, um pouco mais caras:
// - Mixing do Create sem calor (cedo): 1 lingote de ferro + 2 carvões (ou carvão vegetal) + 1 areia. A areia faz o
//   papel do silício do ferro fundido e deixa a combinação diferente da do aço do Create Big Cannons (Mixing aquecido
//   com 2 ferros + 1 carvão), para a bacia não ficar em dúvida entre as duas.
// - Metallurgic Infuser do Mekanism (meio do jogo): 1 pó de ferro + 20 de carbono. Com lingote de ferro não dá: lingote
//   + carbono já é o Enriched Iron do Mekanism.
// Bloco e pepitas de Cast Iron continuam com as receitas do TFMG (9 lingotes <-> 1 bloco, 1 lingote <-> 9 pepitas).

ServerEvents.recipes(event => {
  event.custom({
    type: 'create:mixing',
    ingredients: [
      { tag: 'forge:ingots/iron' },
      { tag: 'minecraft:coals' },
      { tag: 'minecraft:coals' },
      { tag: 'forge:sand' }
    ],
    processingTime: 200,
    results: [{ item: 'tfmg:cast_iron_ingot' }]
  }).id('apocalypse:tfmg/cast_iron_ingot_mixing')

  event.custom({
    type: 'mekanism:metallurgic_infusing',
    chemicalInput: { amount: 20, tag: 'mekanism:carbon' },
    itemInput: { ingredient: { tag: 'forge:dusts/iron' } },
    output: { item: 'tfmg:cast_iron_ingot' }
  }).id('apocalypse:tfmg/cast_iron_ingot_infusing')
})
