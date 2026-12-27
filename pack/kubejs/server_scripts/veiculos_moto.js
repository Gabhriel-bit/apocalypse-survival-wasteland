// Quadro da moto (startup_scripts/vehiculos_moto.js): chapa de aço, couro do banco e um corante. O resto da moto sai da mesma oficina dos carros:
// motor de 3 cilindros, duas rodas grandes e um tanque. A cor vai no NBT e é a mesma das motos paradas na rua; sem cor, é a branca.
const VMO_CORES = { white: '', red: '2', brown: '3', blue: '4', green: '5', gray: '6', black: '7' }
ServerEvents.recipes(event => {
  Object.keys(VMO_CORES).forEach(c => {
    event.shaped(VMO_CORES[c] ? Item.of('kubejs:motorcycle_frame', '{cor:"' + VMO_CORES[c] + '"}') : 'kubejs:motorcycle_frame', ['L P', 'PDP'], {
      P: '#forge:plates/steel', L: 'minecraft:leather', D: 'minecraft:' + c + '_dye'
    }).id('apocalypse:veiculos/motorcycle_frame_' + c)
  })
})
