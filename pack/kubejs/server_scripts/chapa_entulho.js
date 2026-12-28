// Apocalypse Survival - chapa de ferro que volta a ser lingote e entulho que vira pedregulho
// Prova: testes/unit/ciclo_ferro_e_pedra.test.js. Toda chapa custa um lingote, então ida e volta não rende nada.

ServerEvents.tags('item', event => {
  ;['full', 'high', 'mid', 'low'].forEach(t => { event.add('apocalypse:rubble', 'apocalypse:rubble_' + t) })
})

ServerEvents.recipes(event => {
  // sem experiência: prensar e fundir a mesma chapa daria níveis de graça
  event.smelting('minecraft:iron_ingot', '#forge:plates/iron').xp(0).cookingTime(200).id('apocalypse:chapa_entulho/iron_ingot_smelting')
  // 2x2: cabe no inventário, sem bancada. Vale misturar os quatro tamanhos
  event.shaped('2x minecraft:cobblestone', ['EE', 'EE'], { E: '#apocalypse:rubble' }).id('apocalypse:chapa_entulho/cobblestone')
})
