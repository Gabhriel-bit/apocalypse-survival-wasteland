// Integração: mesas de 75 cm dos prédios e o que está em cima delas (startup_scripts/moveis_medida.js).

const MOV_BAIXOS = 'book bookpile bookpile_2 bottle bottle_2 calendar_2 carton_3 cashregister centrifuge chalk classroomchairs classroomdesk coffee coffee_machine crt crt_3 cup cup_2 desk desk_2 desk_3 drug folder_1 folder_2 globe jar kettle knapsack laboratoryreport measuringbottle microphone_2 microscope microwaveoven newspaper oldtv oldtv_3 pan phone plate radio recordingmachine scale table tablelamp tablelamp_3 tablelamp_4 teddybear testtuberack toolbox trophy wireless ziptopcan'.split(' ')
const MOV_Vazio = Java.loadClass('net.minecraft.world.phys.shapes.CollisionContext').empty()

function movAlto(c, x, y, z) {
  var p = new INT_BlockPos(x, y, z), f = c.level.getBlockState(p).getShape(c.level, p, MOV_Vazio)
  return f.isEmpty() ? 0 : Number(f.bounds().maxY)
}

intSuite('moveis', c => [
  [0, () => {
    intPlataforma(c.server, 0, 200, 0, 14)
    var falta = MOV_BAIXOS.filter(n => String(Block.getBlock('apocalypse:low_' + n).idLocation) != 'apocalypse:low_' + n)
    c.igual('todos os móveis baixos existem', falta.join(','), '')
    c.server.runCommandSilent('setblock 0 200 0 apocalypse:low_table')
    c.server.runCommandSilent('setblock 0 201 0 apocalypse:low_cup')
    c.server.runCommandSilent('setblock 4 200 0 doomsday_decoration:table')
  }],
  [2, () => {
    c.ok('a mesa dos prédios tem 75 cm', Math.abs(movAlto(c, 0, 200, 0) - 0.75) < 0.01, movAlto(c, 0, 200, 0))      // um décimo de pixel a mais, para o tampo não piscar
    c.igual('a mesa que o jogador coloca continua com 1 m', movAlto(c, 4, 200, 0), 1)
    c.ok('o copo desce até a mesa', movAlto(c, 0, 201, 0) < 0.3, movAlto(c, 0, 201, 0))
    intLimpa(c.level, 0, 200, 0, 14)
    c.level.destroyBlock(new INT_BlockPos(0, 201, 0), true)
    c.level.destroyBlock(new INT_BlockPos(0, 200, 0), true)
  }],
  [2, () => {
    var chao = intItensNoChao(c.level, 0, 200, 0, 6)
    c.igual('quebrada, devolve a mesa e o copo normais, um de cada', JSON.stringify([chao['doomsday_decoration:table'], chao['doomsday_decoration:cup'], Object.keys(chao).length]), '[1,1,2]')
    // todos os outros: cada um devolve o seu
    intLimpa(c.level, 0, 200, 0, 14)
    MOV_BAIXOS.forEach((n, i) => { var x = i % 13 * 2 - 12, z = Math.floor(i / 13) * 3 - 6; c.server.runCommandSilent('setblock ' + x + ' 200 ' + z + ' apocalypse:low_' + n); c.level.destroyBlock(new INT_BlockPos(x, 200, z), true) })
  }],
  [2, () => {
    var chao = intItensNoChao(c.level, 0, 200, 0, 16)
    c.igual('cada móvel baixo devolve o seu normal', MOV_BAIXOS.filter(n => chao['doomsday_decoration:' + n] != 1).join(','), '')
    intLimpa(c.level, 0, 200, 0, 16)
    c.server.runCommandSilent('fill -14 199 -14 14 201 14 air')
  }]
])
