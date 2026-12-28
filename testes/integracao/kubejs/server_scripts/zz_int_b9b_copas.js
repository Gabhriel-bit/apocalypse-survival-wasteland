// SÓ NO SERVIDOR DE TESTE. Integração: as copas que ficam no ar em cima das ruas, com os blocos e o mapa de alturas de verdade.
const COP = { X: 7200, Y: 200, Z: 7200 }; COP.k = (COP.X >> 4) + ',' + (COP.Z >> 4)
COP.cmd = (c, q) => c.server.runCommandSilent(q)
COP.conta = (c, x, id) => { var n = 0; for (var i = -3; i <= 3; i++) for (var j = -3; j <= 3; j++) for (var y = 0; y < 16; y++) if (String(c.level.getBlock(x + i, COP.Y + y, COP.Z + 8 + j).id).indexOf(id) >= 0) n++; return n }
// tronco de carvalho e copa de folhas do bioma; desde: a que altura do asfalto começa o que restou
COP.arvore = (c, x, desde) => {
  var z = COP.Z + 8, b = y => (COP.Y + 1 + y); COP.cmd(c, 'fill ' + (x - 2) + ' ' + b(10) + ' ' + (z - 2) + ' ' + (x + 2) + ' ' + b(12) + ' ' + (z + 2) + ' oak_leaves[distance=2,persistent=false]')
  COP.cmd(c, 'fill ' + x + ' ' + b(desde) + ' ' + z + ' ' + x + ' ' + b(11) + ' ' + z + ' oak_log')
}
intSuite('copas', c => [
  [0, () => { COP.cmd(c, 'forceload add ' + (COP.X - 20) + ' ' + (COP.Z - 20) + ' ' + (COP.X + 40) + ' ' + (COP.Z + 40)) }],
  [200, () => {
    COP.cmd(c, 'fill ' + (COP.X - 4) + ' ' + COP.Y + ' ' + COP.Z + ' ' + (COP.X + 24) + ' ' + COP.Y + ' ' + (COP.Z + 15) + ' gray_concrete'); COP.arvore(c, COP.X + 3, 9); COP.arvore(c, COP.X + 12, 0)
    var ch = c.level.getChunk(COP.X >> 4, COP.Z >> 4), antes = VR.cerca, vivido = Number(ch.getInhabitedTime()), r; VR.cerca = {}; ch.setInhabitedTime(0)
    try {
      c.igual('sem rua não se toca', global.valleCopas(c.level, COP.X >> 4, COP.Z >> 4), 0); VR.cerca[COP.k] = []
      ch.setInhabitedTime(5000); c.igual('onde alguém viveu não se toca', global.valleCopas(c.level, COP.X >> 4, COP.Z >> 4), 0); ch.setInhabitedTime(0)
      var t = Date.now(); r = global.valleCopas(c.level, COP.X >> 4, COP.Z >> 4); c.ok('tira a copa', r > 0, r + ' blocos em ' + (Date.now() - t) + ' ms')
    } finally { VR.cerca = antes; ch.setInhabitedTime(vivido) }
    c.igual('a copa solta sai inteira', COP.conta(c, COP.X + 3, 'oak_'), 0); c.igual('a árvore com pé fica com as 73 folhas', COP.conta(c, COP.X + 12, 'oak_leaves'), 73); c.igual('e com o tronco', COP.conta(c, COP.X + 12, 'oak_log'), 12)
  }],
  [20, () => { var n = 0; c.level.getEntities().forEach(e => { if (String(e.type) == 'minecraft:item' && Math.abs(e.x - COP.X) < 40 && Math.abs(e.z - COP.Z) < 40) n++ }); c.igual('nada solto no chão', n, 0) }],
  [2, () => { for (var y = 0; y < 15; y++) COP.cmd(c, 'fill ' + (COP.X - 4) + ' ' + (COP.Y + y) + ' ' + COP.Z + ' ' + (COP.X + 24) + ' ' + (COP.Y + y) + ' ' + (COP.Z + 15) + ' air'); COP.cmd(c, 'forceload remove ' + (COP.X - 20) + ' ' + (COP.Z - 20) + ' ' + (COP.X + 40) + ' ' + (COP.Z + 40)) }]
])
