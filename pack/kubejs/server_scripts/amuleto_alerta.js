// Apocalypse Survival - receita do Amuleto de Alerta (26.12.6.0). Item e lógica: startup_scripts/amuleto_alerta.js.
// Capítulo 2 (Engrenagens): pede a prensa (chapas de cobre) e a primeira válvula eletrônica do Create (quartzo rosa
// polido com lixa + chapa de ferro). Fica ao alcance na primeira semana, antes da 1ª horda se o jogador correr.

ServerEvents.recipes(event => {
  event.shaped('kubejs:amuleto_alerta', [
    ' S ',
    'CTC',
    ' R '
  ], {
    S: 'minecraft:string',
    C: 'create:copper_sheet',
    T: 'create:electron_tube',
    R: 'minecraft:redstone'
  }).id('apocalypse:amuleto_alerta')
})
