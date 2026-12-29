// Integração: carro golpeado de lado (desarme.js). o que se toca é a celda invisível do mod, e quem rende é o carro inteiro.
const DSL = { x: 1400, y: 200, z: 0, celda: 'doomsday_decoration:vehicle_collision' }
function dslId(c, q) { return String(c.level.getBlock(q[0], q[1], q[2]).id) }
function dslCeldas(c, x, z) {
  var l = []; z = z === undefined ? DSL.z : z
  for (var a = -4; a <= 4; a++) for (var b = -1; b <= 5; b++) for (var d = -4; d <= 4; d++) if (dslId(c, [x + a, DSL.y + b, z + d]) == DSL.celda) l.push([x + a, DSL.y + b, z + d])
  return l.sort((p, q) => Math.abs(q[0] - x) + Math.abs(q[2] - z) - Math.abs(p[0] - x) - Math.abs(p[2] - z))
}
// uma torre de rádio da história: o canto do chunk onde ela começa, ou null. Só pergunta onde começa, não gera o terreno
function dslTorre(c) {
  var lv = c.server.overworld(), ra = lv.registryAccess(), src = lv.getChunkSource(), sem = src.getGeneratorState().getLevelSeed(), R = Java.loadClass('net.minecraft.core.registries.Registries'), RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), E = Java.loadClass('net.minecraft.world.level.chunk.ChunkStatus')
  var pl = ra.registryOrThrow(R.STRUCTURE_SET).get(new RL('radiotowers:radiotower')).placement(), sp = Number(pl.spacing()), re = ra.registryOrThrow(R.STRUCTURE), tipos = ['radiotowers:radiotower', 'radiotowers:radiotower_2'].map(n => re.get(new RL(n))).filter(q => q != null), a, b, p, ch, k, st
  for (a = -4; a <= 4; a++) for (b = -4; b <= 4; b++) {
    p = pl.getPotentialStructureChunk(sem, a * sp, b * sp); ch = src.getChunk(Number(p.x), Number(p.z), E.STRUCTURE_STARTS, true); if (ch == null) continue
    for (k = 0; k < tipos.length; k++) { st = ch.getStartForStructure(tipos[k]); if (st != null && st.isValid()) return [Number(p.x) * 16, Number(p.z) * 16] }
  }
  return null
}
function dslPerto(p, q) { intLeva(p, q[0], q[1], q[2] + 3); p.setYaw(180); p.setPitch(25) }
function dslQuebra(p, q) { dslPerto(p, q); p.gameMode.destroyBlock(new INT_BlockPos(q[0], q[1], q[2])) }

intSuite('desarme_lado', c => [
  [0, () => {
    intPlataforma(c.server, DSL.x + 20, DSL.y, DSL.z, 36)
    c.v.p = intBot(c.server, 'BotLado', DSL.x, DSL.y, DSL.z + 6); c.v.q = intBot(c.server, 'BotDonoLado', DSL.x, DSL.y, DSL.z + 10); c.v.p.getInventory().clearContent()
    ;[0, 20, 40, -11].forEach(i => { c.server.runCommandSilent('setblock ' + (DSL.x + i) + ' ' + DSL.y + ' ' + DSL.z + ' doomsday_decoration:discardredcar_2') })
  }],
  [5, () => {
    c.v.l = [0, 20, 40, -11].map(i => dslCeldas(c, DSL.x + i))
    c.ok('o carro tem celdas ao lado', c.v.l.every(l => l.length > 0), c.v.l.map(l => l.length).join(' '))
    dslQuebra(c.v.p, c.v.l[0][0])                                      // no golpe, pela celda mais longe
    c.v.p.setItemInHand(INT_Mao.MAIN_HAND, Item.of('minecraft:iron_pickaxe')); dslQuebra(c.v.p, c.v.l[3][0])      // o mod soltaria o carro inteiro a quem tem picareta
    regGuarda(c.server).putBoolean('v' + regChave(c.level, DSL.x + 20, DSL.y, DSL.z), true)      // já revistado: com a ferramenta se desmonta
    c.v.p.setItemInHand(INT_Mao.MAIN_HAND, Item.of('create:wrench')); var q = c.v.l[1][0]; dslPerto(c.v.p, q)
    c.v.p.gameMode.useItemOn(c.v.p, c.level, c.v.p.getMainHandItem(), INT_Mao.MAIN_HAND, new INT_Toque(new INT_Vec3(q[0] + 0.5, q[1] + 0.5, q[2] + 1), INT_Dir.SOUTH, new INT_BlockPos(q[0], q[1], q[2]), false))
    c.igual('de lado, com a chave, o desmonte começa', Object.keys(global.DES.obras).length, 1)
    // do lado de fora do carro, a mais de quatro blocos do centro dele e a menos de quatro do lado tocado
    var o = global.DES.obras[String(c.v.p.getUuid())], dx = q[0] - DSL.x - 20, dz = q[2] - DSL.z, noX = Math.abs(dx) >= Math.abs(dz)
    if (o) { intLeva(c.v.p, q[0] + (noX ? 3 * Math.sign(dx) : 0), DSL.y, q[2] + (noX ? 0 : 3 * Math.sign(dz))); c.v.longe = Math.sqrt(Math.pow(c.v.p.x - o.x - 0.5, 2) + Math.pow(c.v.p.z - o.z - 0.5, 2)) }
    c.ok('quem trabalha está longe do centro do carro', c.v.longe > 4, c.v.longe)
  }],
  [5, () => {
    c.igual('golpeado de lado, fica o carro depenado', dslId(c, [DSL.x, DSL.y, DSL.z]), 'apocalypse:stripped_car_2')
    var o = intItensNoChao(c.level, DSL.x, DSL.y, DSL.z, 6)
    c.ok('e caem as pepitas de ferro', o['minecraft:iron_nugget'] >= 1, JSON.stringify(o))
    o = intItensNoChao(c.level, DSL.x - 11, DSL.y, DSL.z, 5)
    c.ok('com picareta também: resto e pepitas, nunca o carro inteiro', dslId(c, [DSL.x - 11, DSL.y, DSL.z]) == 'apocalypse:stripped_car_2' && o['minecraft:iron_nugget'] >= 1 && !o['doomsday_decoration:discardredcar_2'], dslId(c, [DSL.x - 11, DSL.y, DSL.z]) + ' ' + JSON.stringify(o))
  }],
  [400, () => {
    var o = intItensNoChao(c.level, DSL.x + 20, DSL.y, DSL.z, 6); c.v.p.getInventory().items.forEach(s => { if (!s.isEmpty()) o[String(s.id)] = (o[String(s.id)] || 0) + Number(s.count) })
    c.ok('desmontado de lado, rende a chapa', dslId(c, [DSL.x + 20, DSL.y, DSL.z]) == 'apocalypse:stripped_car_2' && o['create:iron_sheet'] >= 1, JSON.stringify(o))
    regGuarda(c.server).putString('p' + regChave(c.level, DSL.x + 40, DSL.y, DSL.z), String(c.v.q.getUuid()))
    dslQuebra(c.v.p, c.v.l[2][0])
  }],
  [5, () => {
    c.igual('o carro que outro jogador pôs não se quebra de lado', dslId(c, [DSL.x + 40, DSL.y, DSL.z]) + ' ' + dslCeldas(c, DSL.x + 40).length, 'doomsday_decoration:discardredcar_2 ' + c.v.l[2].length)
    regGuarda(c.server).remove('p' + regChave(c.level, DSL.x + 40, DSL.y, DSL.z))
    c.v.t = dslTorre(c); c.ok('há uma torre da história neste mundo', c.v.t != null)
    if (c.v.t) { c.v.t = [c.v.t[0] + 8, 200, c.v.t[1] + 8]; intPlataforma(c.server, c.v.t[0], 200, c.v.t[2], 7); intLeva(c.v.p, c.v.t[0], 200, c.v.t[2] + 5) }
  }],
  [100, () => { if (c.v.t) c.server.runCommandSilent('setblock ' + c.v.t.join(' ') + ' doomsday_decoration:discardredcar_2') }],
  [5, () => {
    if (!c.v.t) return
    var l = dslCeldas(c, c.v.t[0], c.v.t[2]); c.v.n = l.length; c.ok('o carro da torre tem celdas', l.length > 0)
    c.igual('e o próprio bloco dele é da história', String(global.DES.impede(c.v.p, c.level.getBlock(c.v.t[0], c.v.t[1], c.v.t[2]))), 'story'); if (l.length) dslQuebra(c.v.p, l[0])
  }],
  [5, () => {
    if (c.v.t) c.igual('o carro de um lugar da história não se quebra de lado', dslId(c, c.v.t) + ' ' + dslCeldas(c, c.v.t[0], c.v.t[2]).length, 'doomsday_decoration:discardredcar_2 ' + c.v.n)
    intSai(c.server, 'BotLado'); intSai(c.server, 'BotDonoLado')
  }]
])
