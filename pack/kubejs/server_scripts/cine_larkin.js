// Apocalypse Survival - Cinemáticas: o despertar acontece na parada de Larkin de verdade, construída no mundo com blocos do pack.
// Onde ficou, o mapa do vale sabe (global.valleLugares). Para onde olha ninguém guarda: é reconhecida pelo chão, com as 48 marcas de
// pés de terra grossa e o lugar do jogador, o quinto da fila 3, que tem um bloco de caminho ao lado.
// Procura uma vez e fica gravado no mundo. Sem Larkin (mundos antigos) o despertar usa o cenário da cena e ninguém sai do lugar.

const CLAR = { L: 48, X: [3, 6, 9, 12, 15, 18, 21, 24], Z: [6, 10, 14, 18, 22, 26], YO: [15, 14], TORRE: [41, 9], MIN: 32, PUESTOS: [15, 12, 18, 9, 21, 6, 24, 3], PD: 'apoc_cine_larkin', TIPO: Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES }

// v: 0 a 7. Os quatro giros e, a partir de 4, os mesmos espelhados
function clarGira(v, x, z) {
  if (v > 3) x = CLAR.L - 1 - x
  for (var i = 0; i < v % 4; i++) { var a = x; x = CLAR.L - 1 - z; z = a }
  return [x, z]
}
// esq: canto de menor x e z do lote. id: função (x, y, z) -> bloco; alto: função (x, z) -> primeiro lugar livre
function clarMira(esq, id, alto) {
  var me = null
  for (var v = 0; v < 8; v++) {
    var o = clarGira(v, CLAR.YO[0], CLAR.YO[1]), y = alto(esq[0] + o[0], esq[1] + o[1]) - 1, n = 0, c = clarGira(v, CLAR.YO[0], CLAR.YO[1] + 1)
    if (id(esq[0] + c[0], y, esq[1] + c[1]) != 'minecraft:dirt_path') continue
    CLAR.X.forEach(x => CLAR.Z.forEach(z => { var p = clarGira(v, x, z); if (id(esq[0] + p[0], y, esq[1] + p[1]) == 'minecraft:coarse_dirt') n++ }))
    if (n >= CLAR.MIN && (me == null || n > me.n)) me = { x: esq[0], z: esq[1], y: y + 1, v: v, n: n }
  }
  return me
}
// onde acorda quem chega no lugar i (cada um num ponto da mesma fila) e para onde olha: a torre
function clarPuesto(r, i) {
  var p = clarGira(r.v, CLAR.PUESTOS[i % 8], CLAR.YO[1]), a = clarGira(r.v, CLAR.YO[0], CLAR.YO[1]), b = clarGira(r.v, CLAR.TORRE[0], CLAR.TORRE[1])
  return { x: r.x + p[0] + 0.5, y: r.y, z: r.z + p[1] + 0.5, g: Math.atan2(-(b[0] - a[0]), b[1] - a[1]) * 180 / 3.14159265, e: r.v > 3 ? -1 : 1, i: CLAR.PUESTOS[i % 8] }
}
function clarEn(lv, esq) { return clarMira(esq, (x, y, z) => String(lv.getBlock(x, y, z).id), (x, z) => Number(lv.getHeight(CLAR.TIPO, x, z))) }
function clarGuarda(server, r) { server.persistentData.putString(CLAR.PD, JSON.stringify(r)); console.info('[Cine] la parada de Larkin está en ' + r.x + ', ' + r.y + ', ' + r.z + ' (vista ' + r.v + ', ' + r.n + ' de 48 marcas)') }
// o lote da parada, em chunks: [x, z], ou null sem Larkin. Larkin é reservada quando o mundo nasce (VD.antes, gravado); o mapa do vale leva
// uns dois minutos a mais, e quem escolhe depressa desce do ônibus antes
function clarLote() {
  var k = typeof VD != 'undefined' && VD.antes ? VD.antes.k : null, v = null
  if (!k) { try { v = global.valleLugares ? JSON.parse(String(global.valleLugares())) : null } catch (e) { console.warn('[Cine] no se pudo leer el valle: ' + e) } k = v ? v.k : null }
  if (!k || !k.m) return null
  var m = k.m.filter(q => q[3] == 'parada')[0]
  return m ? [Number(m[1]), Number(m[2])] : null
}
// O jogo responde "altura -64" onde o terreno ainda não existe, e a parada fica a uns 200 blocos de onde se nasce: sem isto ela nunca
// era reconhecida. Pede o terreno quando o ônibus abre, mais de um minuto antes de alguém descer. O pedido vence sozinho em 15 s; o que já foi gerado fica
global.cinePrepara = server => {
  try {
    var g = String(server.persistentData.getString(CLAR.PD)), r = g != '' ? JSON.parse(g) : null, l = r ? [Math.floor(r.x / 16), Math.floor(r.z / 16)] : clarLote()
    if (l == null) return false
    if (r == null) l = [l[0] + 1, l[1] + 1]                      // o do meio dos 3 x 3
    server.overworld().getChunkSource().addRegionTicket(Java.loadClass('net.minecraft.server.level.TicketType').PORTAL, new (Java.loadClass('net.minecraft.world.level.ChunkPos'))(l[0], l[1]), 4, new (Java.loadClass('net.minecraft.core.BlockPos'))(l[0] * 16, 64, l[1] * 16))
    return true
  } catch (e) { console.warn('[Cine] no se pudo preparar la parada: ' + e); return false }
}
function clarDonde(server) {
  var g = String(server.persistentData.getString(CLAR.PD))
  if (g != '') return JSON.parse(g)
  var m = clarLote(), lv = server.overworld(), i, j
  if (m == null) { console.info('[Cine] este mundo no tiene la parada de Larkin: el despertar usa su decorado'); return null }
  for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) lv.getChunk(m[0] + i, m[1] + j)      // quase sempre já está; se não, espera por ele
  var r = clarEn(lv, [m[0] * 16, m[1] * 16])
  if (r == null) { console.warn('[Cine] la parada de Larkin no se reconoce en ' + m[0] * 16 + ', ' + m[1] * 16 + ': el despertar usa su decorado'); return null }
  clarGuarda(server, r)
  return r
}
// o jogador desceu do ônibus: enquanto lê o prólogo sobre preto, o servidor o leva ao lugar dele
// sempre responde: se não há Larkin, o cliente sabe que vai o cenário e não espera
global.cineBaja = (p, m) => {
  if (m.baja) return false
  m.baja = true
  var r = String(p.level.dimension) == 'minecraft:overworld' ? clarDonde(p.server) : null
  if (r == null) { p.sendData(global.CINE.CANAL, { a: 'larkin', no: 1 }); return false }
  var q = clarPuesto(r, m.nuevo ? Math.max(0, Object.keys(JSON.parse(cineTomados(p.server, String(p.getUuid())))).length) : 0), de = 0
  if (!m.nuevo) m.vuelta = [Number(p.getX()), Number(p.getY()), Number(p.getZ()), Number(p.getYaw())]        // vista de novo com o comando: ao terminar volta para onde estava
  m.p = [q.x, q.y, q.z]
  p.connection.teleport(q.x, q.y, q.z, q.g, 0)
  if (m.nuevo && global.paradaAbre) global.paradaAbre(p, m.p)      // desde já: enquanto lê o prólogo não se junta ninguém em volta
  p.level.getEntitiesWithin(p.getBoundingBox().inflate(32, 8, 32)).forEach(e => { if (e.getTags().contains('apoc_standing')) de++ })
  p.sendData(global.CINE.CANAL, { a: 'larkin', x: q.x, y: q.y, z: q.z, g: q.g, e: q.e, i: q.i, de: de, no: 0 })
  return true
}
global.cineVuelve = (p, m) => { if (m.vuelta) { var v = m.vuelta; p.connection.teleport(v[0], v[1], v[2], v[3], 0); m.p = [v[0], v[1], v[2]] } }
// execute positioned <x> <y> <z> run cine larkin (op), com o canto de menor x e z do lote: para mundos de teste sem o vale
CINES.ORDEN.larkin = src => { var q = src.getPosition(), r = clarEn(src.getLevel(), [Math.floor(Number(q.x())), Math.floor(Number(q.z()))]); if (r == null) { console.warn('[Cine] ahí no está la parada'); return false } clarGuarda(src.getServer(), r); return true }
