// Apocalypse Survival - Cinemáticas: o despertar acontece na parada de Larkin de verdade, construída no mundo com blocos do pack.
// Onde ficou, o mapa do vale sabe (global.valleLugares). Para onde olha ninguém guarda: é reconhecida pelo chão, com as 48 marcas de
// pés de terra grossa e o lugar do jogador, o quinto da fila 3, que tem um bloco de caminho ao lado.
// Procura uma vez e fica gravado no mundo. Sem Larkin (mundos antigos) o despertar usa o cenário da cena e ninguém sai do lugar.

const CLAR = { L: 48, X: [3, 6, 9, 12, 15, 18, 21, 24], Z: [6, 10, 14, 18, 22, 26], YO: [15, 14], MIN: 32, SOLAS: 40, PD: 'apoc_cine_larkin', TIPO: Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES }

// v: 0 a 7. Os quatro giros e, a partir de 4, os mesmos espelhados
function clarGira(v, x, z) {
  if (v > 3) x = CLAR.L - 1 - x
  for (var i = 0; i < v % 4; i++) { var a = x; x = CLAR.L - 1 - z; z = a }
  return [x, z]
}
// um ponto entre cada quatro marcas: no lote o chão ali é outro, num campo de terra é igual
function clarEntre(v) { var l = []; CLAR.X.forEach(x => { CLAR.Z.forEach(z => { l.push(clarGira(v, x + 1, z + 2)) }) }); return l }
// esq: canto de menor x e z do lote. id: função (x, y, z) -> bloco; alto: função (x, z) -> primeiro lugar livre
function clarMira(esq, id, alto) {
  var me = null
  for (var v = 0; v < 8; v++) {
    var o = clarGira(v, CLAR.YO[0], CLAR.YO[1]), y = alto(esq[0] + o[0], esq[1] + o[1]) - 1, n = 0, c = clarGira(v, CLAR.YO[0], CLAR.YO[1] + 1)
    // o caminho junto ao jogador pode ter virado terra ou grama: sem ele, só com quase todas as marcas no lugar
    var min = id(esq[0] + c[0], y, esq[1] + c[1]) == 'minecraft:dirt_path' ? CLAR.MIN : CLAR.SOLAS
    CLAR.X.forEach(x => CLAR.Z.forEach(z => { var p = clarGira(v, x, z); if (id(esq[0] + p[0], y, esq[1] + p[1]) == 'minecraft:coarse_dirt') n++ }))
    if (n >= min && (min == CLAR.MIN || clarEntre(v).filter(p => id(esq[0] + p[0], y, esq[1] + p[1]) == 'minecraft:coarse_dirt').length <= n / 2) && (me == null || n > me.n)) me = { x: esq[0], z: esq[1], y: y + 1, v: v, n: n }
  }
  return me
}
// Onde acorda quem chega no lugar i e para onde olha. O terreno planta árvores em cima do lote, diferentes em cada mundo: cada lugar ganha
// pontos pela vista livre à frente e por não ter copa em cima. Olha para a torre, com a rua atrás dela, ou para a rua do outro lado.
// O primeiro lugar é o do jogador, o quinto da fila 3. As outras 47 marcas têm gente de pie (historia_lugares.js): os demais lugares ficam
// nos corredores entre as filas, dos mais próximos aos mais distantes, e só entram se os anteriores não servem ou já têm dono
const CLARV = {
  LIVRE: 10, ALVOS: [[41, 9], [24, 48]], GIROS: [0, 15, -15, 30, -30], RAIOS: [-12, 0, 12], FOLGA: 0.9, GRAU: 3.14159265 / 180,
  GRUPOS: [[], [12, 16], [8, 20], [24]], LADO: [15, 12, 18, 9, 21, 6, 24],
  TAPA: Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING
}
// tapa: função (x, y, z) -> tem algo que não se atravessa, folhas também; teto: função (x, z) -> primeiro lugar livre por cima de tudo
function clarPuesto(r, i, tapa, teto) {
  var L = CLARV.LIVRE, e = r.v > 3 ? -1 : 1, l = [], bons = 0, visto = {}
  var cheio = (x, z, y) => { var p = clarGira(r.v, Math.floor(x + 0.5), Math.floor(z + 0.5)), k = p[0] + ',' + p[1] + ',' + y; if (visto[k] === undefined) visto[k] = tapa(r.x + p[0], r.y + y, r.z + p[1]) ? 1 : 0; return visto[k] == 1 }
  var livre = (x, z, a) => { for (var d = 1; d <= L; d++) if (cheio(x + d * Math.cos(a), z + d * Math.sin(a), 1) || cheio(x + d * Math.cos(a), z + d * Math.sin(a), 2)) return d - 1; return L }
  // June e Odell ficam ao lado de quem acorda (CDES.GENTE): nem dentro de um tronco nem em cima de alguém de pé
  var cabe = (x, z) => !cheio(x, z, 0) && !cheio(x, z, 1) && !CLAR.X.some(q => CLAR.Z.some(w => (q != CLAR.YO[0] || w != CLAR.YO[1]) && Math.abs(q - x) < CLARV.FOLGA && Math.abs(w - z) < CLARV.FOLGA))
  var olha = (x, z, f, n) => {
    var copa = 0, me = null, preso = !cabe(x, z)
    for (var j = 0; j < 9; j++) { var p = clarGira(r.v, x + j % 3 - 1, z + Math.floor(j / 3) - 1); if (teto(r.x + p[0], r.z + p[1]) > r.y + 2) copa++ }
    CLARV.ALVOS.forEach((t, k) => CLARV.GIROS.forEach(g => {
      var a = Math.atan2(t[1] - z, t[0] - x) + g * CLARV.GRAU, c = Math.cos(a), s = Math.sin(a), d = L
      CLARV.RAIOS.forEach(q => { d = Math.min(d, livre(x, z, a + q * CLARV.GRAU)) })
      var junto = cabe(x + 1.55 * c, z + 1.55 * s) && cabe(x + 2 * c + 1.45 * e * s, z + 2 * s - 1.45 * e * c), bom = d >= L && copa == 0 && !preso && junto
      var v = (bom ? 300 : 0) - (preso ? 300 : 0) - (junto ? 0 : 60) + 10 * d - 8 * copa - 30 * f - 1.5 * n - 10 * k - Math.abs(g) / 10
      if (me == null || v > me.v) me = { v: v, x: x, z: z, c: c, s: s, bom: bom, d: d, copa: copa }
    }))
    if (me.bom) bons++
    l.push(me)
  }
  for (var f = 0; f < CLARV.GRUPOS.length && bons <= i; f++) {
    if (f == 0) olha(CLAR.YO[0], CLAR.YO[1], 0, 0)
    else CLARV.GRUPOS[f].forEach((z, k) => CLARV.LADO.forEach((x, n) => olha(x, z, f, n + k / 2)))
  }
  l.sort((a, b) => b.v - a.v)
  var m = l[i % l.length], p = clarGira(r.v, m.x, m.z), b = clarGira(r.v, m.x + m.c, m.z + m.s)
  return { x: r.x + p[0] + 0.5, y: r.y, z: r.z + p[1] + 0.5, g: Math.atan2(-(b[0] - p[0]), b[1] - p[1]) / CLARV.GRAU, e: e, i: m.x, j: m.z, fx: m.c, fz: m.s, livre: m.d, copa: m.copa }
}
function clarPuestoEn(lv, r, i) { return clarPuesto(r, i, (x, y, z) => lv.getBlock(x, y, z).blockState.blocksMotion(), (x, z) => Number(lv.getHeight(CLARV.TAPA, x, z))) }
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
  // as árvores que o terreno planta no lote saem antes (valle_parada.js); se alguém desceu depressa, termina agora. Se não puder, o lugar é escolhido entre elas
  try { if (global.valleParadaLimpia) global.valleParadaLimpia(server, true) } catch (e) { console.warn('[Cine] no se pudo limpiar la parada: ' + e) }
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
  var q = clarPuestoEn(p.server.overworld(), r, m.nuevo ? Math.max(0, Object.keys(JSON.parse(cineTomados(p.server, String(p.getUuid())))).length) : 0), de = 0
  if (!m.nuevo) m.vuelta = [Number(p.getX()), Number(p.getY()), Number(p.getZ()), Number(p.getYaw())]        // vista de novo com o comando: ao terminar volta para onde estava
  m.p = [q.x, q.y, q.z]
  p.connection.teleport(q.x, q.y, q.z, q.g, 0)
  if (m.nuevo && global.paradaAbre) global.paradaAbre(p, m.p)      // desde já: enquanto lê o prólogo não se junta ninguém em volta
  p.level.getEntitiesWithin(p.getBoundingBox().inflate(32, 8, 32)).forEach(e => { if (e.getTags().contains('apoc_standing')) de++ })
  p.sendData(global.CINE.CANAL, { a: 'larkin', x: q.x, y: q.y, z: q.z, g: q.g, e: q.e, i: q.i, j: q.j, fx: q.fx, fz: q.fz, de: de, no: 0 })
  console.info('[Cine] ' + p.getUsername() + ' acorda em ' + q.i + ', ' + q.j + ' do lote da parada: ' + q.livre + ' blocos livres à frente, ' + q.copa + ' de 9 colunas com copa em cima')
  return true
}
global.cineVuelve = (p, m) => { if (m.vuelta) { var v = m.vuelta; p.connection.teleport(v[0], v[1], v[2], v[3], 0); m.p = [v[0], v[1], v[2]] } }
// execute positioned <x> <y> <z> run cine larkin (op), com o canto de menor x e z do lote: para mundos de teste sem o vale
CINES.ORDEN.larkin = src => { var q = src.getPosition(), r = clarEn(src.getLevel(), [Math.floor(Number(q.x())), Math.floor(Number(q.z()))]); if (r == null) { console.warn('[Cine] ahí no está la parada'); return false } clarGuarda(src.getServer(), r); return true }
