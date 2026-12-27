// Carros da rua já revistados: da mesma classe do mod, para baterem igual ao original. Um bloco comum do KubeJS não serve,
// porque o mod só monta as caixas de colisão dos seus. Os 24 sedãs não estão aqui: o mod já os traz com a porta aberta.
// Aqui nada usa console.error: no arranque, um único erro impede o jogo de abrir. Se um carro não puder ser registrado, fica
// fora de AUTOS_OK e registro.js o deixa com o aspecto de sempre.
global.AUTOS_REVISADOS = [
  'discardbluecar_1', 'discardkhakicar_1', 'discardwhitecar_1', 'discardkhakicar_2', 'discardgreencar_2', 'discardblackpickuptruck',
  'discardbrownpickuptruck', 'discardredpickuptruck', 'discardwhitepickuptruck', 'discardbluepickuptruck', 'discardgreenpickuptruck',
  'discardgreypickuptruck', 'discardblackjeep_1', 'discardbluejeep_1', 'discardbrownjeep_1', 'discardgreenjeep_1', 'discardgreyjeep_1',
  'discard_white_jeep_1', 'discardredjeep_1', 'blackpickuptruck', 'bluepickuptruck', 'brownpickuptruck', 'greenpickuptruck', 'greypickuptruck',
  'redpickuptruck', 'whitepickuptruck', 'black_jeep_1', 'blue_jeep_1', 'brown_jeep_1', 'green_jeep_1', 'grey_jeep_1', 'red_jeep_1', 'white_jeep_1',
  'ambulance_1', 'blackvan_1', 'bluevan_1', 'greenvan_1', 'greyvan_1', 'redvan_1', 'whitevan_1', 'yellowvan_1', 'discard_bluevan_1',
  'discard_redvan_1', 'discardblackvan_1', 'discardwhitevan_1', 'discardyellowvan_1', 'discardgreyvan_1', 'discardgreenvan_1', 'blackvan_2',
  'bluevan_2', 'greenvan_2', 'greyvan_2', 'redvan_2', 'whitevan_2', 'yellowvan_2', 'discard_bluevan_2', 'discard_redvan_2', 'discardblackvan_2',
  'discardgreenvan_2', 'discardwhitevan_2', 'discardyellowvan_2', 'discardgreyvan_2', 'black_jeep_2', 'blue_jeep_2', 'brown_jeep_2', 'green_jeep_2',
  'grey_jeep_2', 'red_jeep_2', 'white_jeep_2', 'discard_white_jeep_2', 'discardblackjeep_2', 'discardbluejeep_2', 'discardbrownjeep_2',
  'discardgreenjeep_2', 'discardgreyjeep_2', 'discardredjeep_2', 'blackstationwagon', 'bluestationwagon', 'greentravelcar', 'greywagon',
  'khakistationwagon', 'redstationwagon', 'whitestationwagon', 'discardblackstationwagon', 'discardbluestationwagon', 'discardgreenstationwagon',
  'discardgreystationwagon', 'discardkhakistationwagon', 'discardredstationwagon', 'discardwhitestationwagon', 'policecar_1', 'policecar_2',
  'policecar_3', 'policecar_4', 'discardpolicecar_1', 'discardpolicecar_2', 'discardpolicecar_3', 'discardpolicecar_4', 'taxi_2', 'green_hummer_1',
  'green_hummer_3', 'green_hummer_5', 'green_hummer_7', 'green_hummer_9', 'khaki_hummer_1', 'khaki_hummer_3', 'khaki_hummer_5', 'khaki_hummer_7',
  'khaki_hummer_9', 'white_hummer_1', 'white_hummer_3', 'white_hummer_5', 'white_hummer_7', 'white_hummer_9', 'ambulance_2', 'ambulance_3',
  'motorcycle', 'motorcycle_2', 'motorcycle_3', 'motorcycle_4', 'motorcycle_5', 'motorcycle_6', 'motorcycle_7', 'forklifttruck'
]
global.AUTOS_OK = {}
StartupEvents.registry('block', event => {
  const RaBloco = Java.loadClass('net.minecraft.world.level.block.Block')
  const RaBlocos = Java.loadClass('net.minecraft.world.level.block.Blocks')
  const RaProp = Java.loadClass('net.minecraft.world.level.block.state.BlockBehaviour$Properties')
  const RaReg = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
  const RaId = Java.loadClass('net.minecraft.resources.ResourceLocation')
  let RaClasse = null, RaCampo = null
  try {
    RaClasse = Java.loadClass('com.raiiiden.doomsday_decoration.block.VehicleDecoBlock')
    RaCampo = Java.loadClass('org.apache.commons.lang3.reflect.FieldUtils')
  } catch (e) { console.warn('[Apocalypse] carros revistados: sem a classe do mod: ' + e); return }
  // o bloco só é montado na hora de registrar: até lá os do mod já existem
  let monta = n => {
    try {
      let o = RaReg.BLOCKS.getValue(new RaId('doomsday_decoration', n))
      if (o instanceof RaClasse) {
        let b = new RaClasse(RaProp.copy(o), RaCampo.readField(o, 'shape', true), true, 0, false)
        global.AUTOS_OK[n] = true
        return b
      }
      console.warn('[Apocalypse] carro revistado sem original: ' + n)
    } catch (e) { console.warn('[Apocalypse] carro revistado ' + n + ': ' + e) }
    return new RaBloco(RaProp.copy(RaBlocos.STONE))
  }
  global.AUTOS_REVISADOS.forEach(n => { event.createCustom('apocalypse:searched_' + n, () => monta(n)) })
})
