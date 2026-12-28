// SÓ NO SERVIDOR DE TESTE. Neve sem buracos: no inverno a neve do jogo pousa também em laje, escada e entulho; baú, porta e papel ficam como estavam;
// no calor tudo derrete e nenhum bloco de baixo se perde. Um chunk em quatro quadrantes, cada um de um material. Linhas "[NEVE]".
const NEV_Pergunta = Java.loadClass('sereneseasons.season.SeasonHooks')
const NEV_Altura = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING
const NEV_Blocos = Java.loadClass('net.minecraft.world.level.block.Blocks')
const NEV = { X: 2352, Y: 65, Z: 1920 }
const NEV_Q = [['pedra', 'minecraft:stone', 0, 0], ['laje', 'minecraft:smooth_stone_slab[type=bottom]', 8, 0], ['escada', 'minecraft:stone_brick_stairs[facing=east,half=bottom]', 0, 8], ['entulho', 'apocalypse:rubble_mid', 8, 8]]
// casas que a neve não pode tomar, já dentro do quadrante de pedra
const NEV_FORA = [['minecraft:chest', 1, 1], ['minecraft:oak_door[half=lower]', 3, 3], ['doomsday_decoration:newspaper', 5, 1], ['minecraft:dead_bush', 6, 6], ['apocalypse:rubble_low', 1, 6]]

intSuite('neve', c => {
  var cmd = q => c.server.runCommandSilent(q), v = c.v, l = c.level, p = [], casa = (x, y, z) => new INT_BlockPos(NEV.X + x, NEV.Y + y, NEV.Z + z)
  var nome = q => String(l.getBlockState(q).getBlock().getDescriptionId()).replace('block.', '').replace('.', ':'), id = s => s.split('[')[0]
  // altura da neve sobre o chão de cada material: na pedra a casa y = 0; nos outros há um bloco baixo em y = 0 e a neve cai em y = 1
  var conta = () => { var r = {}; NEV_Q.forEach((q, k) => { r[q[0]] = 0; for (var x = 0; x < 8; x++) for (var z = 0; z < 8; z++) if (nome(casa(q[2] + x, k ? 1 : 0, q[3] + z)) == 'minecraft:snow') r[q[0]]++ }); return r }
  var intactos = () => { var n = 0; NEV_Q.forEach((q, k) => { for (var x = 0; x < 8; x++) for (var z = 0; z < 8; z++) if (nome(casa(q[2] + x, k ? 0 : -1, q[3] + z)) == id(q[1])) n++ }); return n }
  p.push([0, () => {
    var a = NEV.X, y = NEV.Y, z = NEV.Z
    cmd('forceload add ' + a + ' ' + z); cmd('fill ' + a + ' ' + (y - 2) + ' ' + z + ' ' + (a + 15) + ' ' + (y - 1) + ' ' + (z + 15) + ' stone'); cmd('fill ' + a + ' ' + y + ' ' + z + ' ' + (a + 15) + ' ' + (y + 60) + ' ' + (z + 15) + ' air')
    cmd('fillbiome ' + a + ' ' + (y - 4) + ' ' + z + ' ' + (a + 15) + ' ' + (y + 16) + ' ' + (z + 15) + ' minecraft:plains')
    NEV_Q.forEach((q, k) => { if (k) cmd('fill ' + (a + q[2]) + ' ' + y + ' ' + (z + q[3]) + ' ' + (a + q[2] + 7) + ' ' + y + ' ' + (z + q[3] + 7) + ' ' + q[1]) })
    NEV_FORA.forEach(f => cmd('setblock ' + (a + f[1]) + ' ' + y + ' ' + (z + f[2]) + ' ' + f[0])); cmd('setblock ' + (a + 3) + ' ' + (y + 1) + ' ' + (z + 3) + ' minecraft:oak_door[half=upper]')
    cmd('item replace block ' + (a + 1) + ' ' + y + ' ' + (z + 1) + ' container.0 with minecraft:apple 5')
    intBot(c.server, 'neve', NEV.X + 8, NEV.Y + 1, NEV.Z + 20); cmd('time set 6000')
  }])
  p.push([20, () => { cmd('season set mid_winter'); cmd('weather clear') }])
  p.push([20, () => {
    // a mesma pergunta que o jogo faz ao nevar, uma vez em cada coluna
    for (var x = 0; x < 16; x++) for (var z = 0; z < 16; z++) { var q = l.getHeightmapPos(NEV_Altura, casa(x, 0, z)); if (NEV_Pergunta.shouldSnowHook(l.getBiome(q).value(), l, q)) l.setBlockAndUpdate(q, NEV_Blocos.SNOW.defaultBlockState()) }
  }])
  p.push([20, () => {
    v.cheio = conta(); console.info('[NEVE] caiu: ' + JSON.stringify(v.cheio))
    c.igual('laje coberta', v.cheio.laje, 64); c.igual('escada coberta', v.cheio.escada, 64); c.igual('entulho coberto', v.cheio.entulho, 64); c.igual('na pedra só faltam as casas ocupadas', v.cheio.pedra, 64 - NEV_FORA.length)
    NEV_FORA.forEach(f => c.igual('continua no lugar: ' + id(f[0]), nome(casa(f[1], 0, f[2])), id(f[0])))
    c.igual('nada em cima do baú', nome(casa(1, 1, 1)), 'minecraft:air')
    cmd('season set mid_summer')
  }])
  p.push([1200, () => {
    var d = conta(); console.info('[NEVE] depois de 60 s de verão: ' + JSON.stringify(d))
    NEV_Q.forEach(q => c.ok('derrete sobre ' + q[0], d[q[0]] < v.cheio[q[0]] - 5, d[q[0]] + ' de ' + v.cheio[q[0]]))
    c.igual('nenhum bloco de baixo se perdeu', intactos(), 256)
    NEV_FORA.forEach(f => c.igual('inteiro depois do degelo: ' + id(f[0]), nome(casa(f[1], 0, f[2])), id(f[0])))
    c.igual('o baú guarda o que tinha', Number(l.getBlockEntity(casa(1, 0, 1)).getItem(0).getCount()), 5)
    intSai(c.server, 'neve'); cmd('season set early_spring'); cmd('time set 1000'); cmd('forceload remove ' + NEV.X + ' ' + NEV.Z)
  }])
  return p
})
