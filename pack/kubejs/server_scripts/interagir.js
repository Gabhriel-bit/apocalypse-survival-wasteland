// "[O] Interact": com uma arma na mão, o TaCZ mostra este texto e usa a tecla para tocar o que está na mira.
//
// O GunsmithLib (dentro do Apotheosis Modern Ragnarok) adivinha o que se pode tocar: todo bloco cuja classe troca a função `use`. Chapas do Immersive
// Engineering, cercas, escadas, concreto e todos os blocos do KubeJS trocam, mas só respondem a uma ferramenta ou a nada. A lista de bloqueio do TaCZ
// (tacz:interact_key/blacklist) vale mais que o palpite, então aqui entra nela o que não responde a um clique com arma na mão.
//
// Num móvel ou carro o bloco não diz se ainda há o que revistar: o cliente pergunta (client_scripts/interagir.js) e quem responde é intEstado.
// Dentro de função chamada várias vezes é var, não const/let (Rhino).

const INT_FALSO = {}, INT_BOM = {}
// classes que trocam `use` e não fazem nada com uma arma na mão: só respondem a balde, martelo, tesoura, corda, comida, outro bloco igual...
;[
  ['net.minecraft.world.level.block.', 'FenceBlock StairBlock CandleBlock AbstractCauldronBlock CampfireBlock BeehiveBlock PumpkinBlock TntBlock RespawnAnchorBlock ComposterBlock RedStoneOreBlock RedStoneWireBlock FletchingTableBlock LightBlock'],
  ['blusunrize.immersiveengineering.common.blocks.', 'IEBaseBlock FakeLightBlock cloth.StripCurtainBlock cloth.BalloonBlock cloth.ShaderBannerBlock generic.ConnectorBlock metal.ElectricLanternBlock metal.FeedthroughBlock metal.PostTransformerBlock metal.RazorWireBlock metal.StructuralArmBlock metal.TransformerBlock metal.FloodlightBlock metal.ChuteBlock'],
  ['dev.latvian.mods.kubejs.block.custom.', 'BasicBlockJS'],
  ['mekanism.common.block.', 'prefab.BlockBase transmitter.BlockTransmitter'],
  ['com.simibubi.create.content.', 'contraptions.bearing.SailBlock contraptions.piston.PistonExtensionPoleBlock decoration.MetalLadderBlock decoration.copycat.CopycatBlock decoration.copycat.CopycatPanelBlock decoration.copycat.CopycatStepBlock decoration.girder.GirderBlock decoration.steamWhistle.WhistleBlock decoration.steamWhistle.WhistleExtenderBlock fluids.pipes.AxisPipeBlock fluids.pipes.FluidPipeBlock kinetics.drill.DrillBlock kinetics.gantry.GantryShaftBlock kinetics.simpleRelays.CogWheelBlock kinetics.simpleRelays.ShaftBlock kinetics.steamEngine.PoweredShaftBlock kinetics.steamEngine.SteamEngineBlock kinetics.waterwheel.LargeWaterWheelBlock kinetics.waterwheel.WaterWheelBlock kinetics.waterwheel.WaterWheelStructuralBlock trains.bogey.AbstractBogeyBlock trains.track.TrackBlock'],
  ['com.drmangotea.tfmg.content.', 'decoration.concrete.SimpleConcreteloggedBlock decoration.concrete.RebarPillarBlock decoration.concrete.RebarStairsBlock decoration.cogs.TFMGCogWheelBlock decoration.pipes.TFMGPipeBlock decoration.pipes.TFMGGlassPipeBlock electricity.connection.tube.CableTubeBlock electricity.connection.copycat_cable.CopycatCableBlock electricity.utilities.diode.ElectricDiodeBlock electricity.utilities.potentiometer.PotentiometerBlock'],
  ['net.geforcemods.securitycraft.blocks.', 'ElectrifiedIronFenceBlock ElectrifiedIronFenceGateBlock reinforced.ReinforcedStairsBlock reinforced.BaseIronTrapDoorBlock']
].forEach(g => g[1].split(' ').forEach(c => { INT_FALSO[g[0] + c] = 1 }))
// filhas de uma classe de cima que voltam a trocar `use` e respondem de verdade: máquinas, tanques, alçapão com senha
;[
  'blusunrize.immersiveengineering.common.blocks.IEEntityBlock', 'mekanism.common.block.BlockRadioactiveWasteBarrel', 'mekanism.common.block.basic.BlockBin',
  'mekanism.common.block.basic.BlockFluidTank', 'mekanism.common.block.basic.BlockLogisticalSorter', 'mekanism.common.block.basic.BlockStructuralGlass',
  'mekanism.common.block.prefab.BlockBasicMultiblock', 'mekanism.common.block.prefab.BlockTile', 'mekanism.generators.common.block.turbine.BlockTurbineRotor',
  'dev.shadowsoffire.apotheosis.village.fletching.ApothFletchingBlock', 'net.geforcemods.securitycraft.blocks.KeypadTrapDoorBlock'
].forEach(c => { INT_BOM[c] = 1 })
// blocos do KubeJS que um script atende seja qual for o item na mão
const INT_ATENDE = /^apocalypse:engineer_note|^kubejs:war_drone_core$/
// animais que só aceitam comida, e bichos que só aceitam uma ferramenta
const INT_BICHOS = 'axolotl bee chicken cod cow creeper dolphin fox frog goat hoglin iron_golem mooshroom ocelot panda piglin polar_bear pufferfish rabbit salmon sheep sniffer snow_golem tadpole tropical_fish turtle zombie_villager'
const INT_PERGUNTA = 'apocalypse:interact_ask'                       // blocos em que o cliente pergunta antes de mostrar

// sobe pelas classes até a primeira conhecida. null = nenhuma: fica como o mod decidir
function intClasse(c) {
  for (var n; c != null; c = c.getSuperclass()) { n = String(c.getName()); if (INT_BOM[n]) return false; if (INT_FALSO[n]) return true }
  return null
}
// porta e alçapão de ferro só abrem com redstone
function intSoRedstone(o, J) {
  try {
    if (o instanceof J.Porta) return !o.type().canOpenByHand()
    if (o instanceof J.Alcapao) return !J.FU.readField(o, 'f_271458_', true).canOpenByHand()
  } catch (e) { console.warn('[interagir] porta: ' + e) }
  return false
}
function intListas(blocos, J) {
  var r = { nao: [], sim: [], pergunta: ['minecraft:iron_door', REG_CELDA] }, R = global.REGISTRO, movel = {}, visto = {}, i
  for (i in R.TIPO) if (!REG_CAMA.test(i)) movel[i] = 1                                // a cama sempre serve para dormir
  for (i in global.REG_ABIERTO) if (!REG_CAMA.test(i)) movel[i] = 1
  blocos.forEach(q => {
    var id = q[0], o = q[1], c, n
    if (movel[id]) { r.sim.push(id); r.pergunta.push(id); return }
    if (INT_ATENDE.test(id)) { r.sim.push(id); return }
    if (id == 'minecraft:iron_door') return                                            // algumas têm chave: também se pergunta
    c = o.getClass(); n = String(c.getName())
    if (visto[n] === undefined) visto[n] = intClasse(c)
    if (visto[n] || intSoRedstone(o, J)) r.nao.push(id)
  })
  return r
}
ServerEvents.tags('block', event => {
  var F = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').BLOCKS, blocos = []
  F.getKeys().forEach(k => { blocos.push([String(k), F.getValue(k)]) })
  var l = intListas(blocos, { Porta: Java.loadClass('net.minecraft.world.level.block.DoorBlock'), Alcapao: Java.loadClass('net.minecraft.world.level.block.TrapDoorBlock'), FU: Java.loadClass('org.apache.commons.lang3.reflect.FieldUtils') })
  event.add('tacz:interact_key/blacklist', l.nao)
  event.add('tacz:interact_key/whitelist', l.sim)
  event.add(INT_PERGUNTA, l.pergunta)
  global.INT_CONTA = { nao: l.nao.length, sim: l.sim.length, pergunta: l.pergunta.length }
})
ServerEvents.tags('entity_type', event => { event.add('tacz:interact_key/blacklist', INT_BICHOS.split(' ').map(n => 'minecraft:' + n)) })

// 'sim' = há o que fazer; 'vazio' = já revistado e sem nada dentro; 'nao' = não responde. As mesmas perguntas, na mesma ordem, do clique em registro.js.
// Só lê: não guarda nada nem decide o saque
function intEstado(player, bloco) {
  if (String(bloco.id) == 'minecraft:iron_door') return hwPuerta(bloco.level, bloco.x, bloco.y, bloco.z) ? 'sim' : 'nao'
  var b = regPe(bloco, player), id = String(b.id), tipo = global.REGISTRO.TIPO[id], k = regChave(b.level, b.x, b.y, b.z), g = regGuarda(player.server)
  var u = String(player.uuid), marca, resto = q => global.REG.vivos[q] || g.contains(q) ? 'sim' : 'vazio'
  if (id == 'minecraft:chiseled_bookshelf' && /slot_\d_occupied=true/.test(String(b.blockState))) return 'sim'      // tem livros: dá para tirar um
  if (!tipo) return global.REG_ABIERTO[id] ? resto(k) : 'nao'
  marca = global.REGISTRO.ABRE[id] ? 'v' + k : regMarca(tipo, id, k, u)      // com versão aberta, 'v' é de um mundo antigo: o clique também responde "já revistado"
  if (g.contains(marca)) return resto(tipo == 'pista' ? k + '#' + u : k)
  return regEhDeJogador(b.level, b.x, b.y, b.z, id) ? 'nao' : 'sim'
}
NetworkEvents.dataReceived('apoc_interagir', event => {
  var p = event.player, d = event.data, x = Number(d.getInt('x')), y = Number(d.getInt('y')), z = Number(d.getInt('z')), dx = p.x - x, dy = p.y - y, dz = p.z - z
  if (dx * dx + dy * dy + dz * dz > 100) return                       // só o que está ao alcance: não carrega chunk nem conta o que há longe
  try { p.sendData('apoc_interagir', { x: x, y: y, z: z, e: intEstado(p, p.level.getBlock(x, y, z)) }) } catch (e) { if (!global.INT_ERRO) { global.INT_ERRO = true; console.error('[interagir] ' + e) } }
})
