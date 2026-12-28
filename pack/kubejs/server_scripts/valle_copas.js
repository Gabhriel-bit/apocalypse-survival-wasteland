// priority: 39
// Copas sin tronco encima de las calles. Un árbol nace en un chunk y ocupa el de al lado; si después se arma ahí una calle, una autopista o un camino del valle, se borran solo
// los nueve o diez bloques de aire sobre el asfalto: se va el pie y la copa queda flotando. Acá se saca lo que quedó, una vez por chunk con calle, cuando un jugador se acerca.
// Un árbol con pie no se toca nunca, ni las hojas que le corresponden a él, ni las puestas a mano (persistent=true), ni nada donde alguien ya vivió.
var CO = { R: 8, VIVIDO: 2400, LEJOS: 12, HOJA: 6, TRONCOS: 260, MS: 2, vistos: {}, cola: [], tarea: null, mapa: null, n: 0, sacados: 0, TIPO: Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING }
var CO_AR = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'cherry', 'mangrove', 'dark_oak'], CO_CARA = [[0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]], CO_TODAS = []
;(function () { for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) for (var k = -1; k <= 1; k++) if (i || j || k) CO_TODAS.push([i, j, k]) })()
function coMapa() {
  var o = {}, pon = (l, v) => { l.forEach(n => { var b = Block.getBlock('minecraft:' + n); if (b != null) o[b.hashCode()] = v }) }
  pon(CO_AR.map(a => a + '_log'), 1); pon(CO_AR.map(a => a + '_leaves').concat(['azalea_leaves', 'flowering_azalea_leaves']), 2); pon(['vine'], 3); pon(['cocoa', 'bee_nest'], 4); pon(['snow'], 5); return o
}
// 1 tronco, 2 hoja del bioma, 3 liana, 4 lo que cuelga del tronco, 5 nieve, 6 firme (sólido o agua), 0 nada; -1 sin generar
function coQue(t, x, y, z) {
  var k = x + ',' + y + ',' + z, v = t.leido[k], st; if (v !== undefined) return v
  if (!t.lv.hasChunk(Math.floor(x / 16), Math.floor(z / 16))) return t.leido[k] = -1
  st = t.lv.getBlockState(new VR_Pos(x, y, z)); v = st.isAir() ? 0 : CO.mapa[st.getBlock().hashCode()]
  if (v === undefined) v = st.blocksMotion() || !st.getFluidState().isEmpty() ? 6 : 0; else if (v == 2 && String(st).indexOf('persistent=true') >= 0) v = 6
  return t.leido[k] = v
}
// el tronco entero que pasa por ahí, con sus ramas en diagonal: { p: [[x, y, z]], pie: ¿apoya en algo? }. Ante la duda (muy grande, sin generar) tiene pie
function coTronco(t, x, y, z) {
  var p = [[x, y, z]], en = {}, i, a, k, v; en[x + ',' + y + ',' + z] = 1
  for (i = 0; i < p.length; i++) {
    a = p[i]; if (p.length > CO.TRONCOS) return { p: p, en: en, pie: true }
    for (k = 0; k < 5; k++) { v = coQue(t, a[0] + CO_CARA[k][0], a[1] + CO_CARA[k][1], a[2] + CO_CARA[k][2]); if (v == 6 || v == -1) return { p: p, en: en, pie: true } }
    CO_TODAS.forEach(d => { var q = [a[0] + d[0], a[1] + d[1], a[2] + d[2]], c = q.join(','); if (!en[c] && coQue(t, q[0], q[1], q[2]) == 1) { en[c] = 1; p.push(q) } })
  }
  return { p: p, en: en, pie: false }
}
// hojas alcanzables desde unas posiciones, cara con cara, con su distancia. alTronco(q, d): qué hacer al tocar un tronco; si devuelve true, se corta
function coHojas(t, desde, max, alTronco) {
  var l = desde.map(q => [q[0], q[1], q[2], 0]), en = {}, i, a, k, q, c, v
  l.forEach(a0 => { en[a0[0] + ',' + a0[1] + ',' + a0[2]] = 0 })
  for (i = 0; i < l.length; i++) {
    a = l[i]; if (a[3] >= max) continue
    for (k = 0; k < 6; k++) {
      q = [a[0] + CO_CARA[k][0], a[1] + CO_CARA[k][1], a[2] + CO_CARA[k][2], a[3] + 1]; c = q[0] + ',' + q[1] + ',' + q[2]; if (en[c] !== undefined) continue
      v = coQue(t, q[0], q[1], q[2]); if (v == 1 && alTronco && alTronco(q, a)) return { l: l, en: en }
      if (v == 2) { en[c] = q[3]; l.push(q) }
    }
  }
  return { l: l, en: en }
}
// lo que hay que sacar a partir de una hoja o un tronco: lista de posiciones, vacía si el árbol tiene pie
function coSobra(t, x, y, z) {
  var tr = [x, y, z], lejos = 1, h, T, otros = [], de
  if (coQue(t, x, y, z) == 2) {
    tr = null; h = coHojas(t, [[x, y, z]], CO.LEJOS, q => { tr = q; lejos = q[3]; return true })
    // ningún tronco a menos de siete: el juego también las daría por muertas. Solo las que seguro no son de otro árbol
    if (!tr) lejos = h.l[h.l.length - 1][3] < CO.LEJOS ? 99 : CO.LEJOS + 1      // recorrida entera y sin tronco: sale toda
    if (lejos > CO.HOJA) return h.l.filter(q => q[3] + CO.HOJA < lejos).map(q => [q[0], q[1], q[2]])
  }
  if (t.conPie[tr[0] + ',' + tr[1] + ',' + tr[2]]) return []
  T = coTronco(t, tr[0], tr[1], tr[2]); if (T.pie) { for (var k in T.en) t.conPie[k] = 1; return [] }
  h = coHojas(t, T.p, CO.HOJA, (q, a) => { if (!T.en[q[0] + ',' + q[1] + ',' + q[2]]) otros.push([a[0], a[1], a[2]]); return false })
  de = coHojas(t, otros, CO.HOJA, null).en      // a qué distancia están del tronco vecino: en empate se quedan con él
  return h.l.filter(q => { var c = q[0] + ',' + q[1] + ',' + q[2]; return q[3] == 0 || de[c] === undefined || q[3] <= de[c] }).map(q => [q[0], q[1], q[2]])
}
function coSaca(t, l) {
  var i, a, aire = vrBloque('minecraft:air'), saca = (x, y, z) => { t.lv.setBlock(new VR_Pos(x, y, z), aire, 18); t.leido[x + ',' + y + ',' + z] = 0; CO.sacados++ }, ch = {}
  for (i = 0; i < l.length; i++) { a = Math.floor(l[i][0] / 16) + ',' + Math.floor(l[i][2] / 16); if (ch[a]) continue; ch[a] = 1; if (Number(t.lv.getChunk(Math.floor(l[i][0] / 16), Math.floor(l[i][2] / 16)).getInhabitedTime()) > CO.VIVIDO) return false }
  l.forEach(q => { saca(q[0], q[1], q[2]) })
  l.forEach(q => {
    if (coQue(t, q[0], q[1] + 1, q[2]) == 5) saca(q[0], q[1] + 1, q[2])
    CO_CARA.forEach(d => {
      var x = q[0] + d[0], y = q[1] + d[1], z = q[2] + d[2], v = coQue(t, x, y, z), sola = yy => [1, 2, 3, 4].every(n => { var w = coQue(t, x + CO_CARA[n][0], yy, z + CO_CARA[n][2]); return w != 6 && w != 1 && w != 2 && w != -1 })
      if (v == 4 && sola(y)) saca(x, y, z)
      while (v == 3 && sola(y)) { saca(x, y, z); y--; v = coQue(t, x, y, z) }      // la liana que colgaba de la copa; la que se agarra de una pared o de otro árbol queda
    })
  })
  return true
}
// ¿el chunk tiene calle? De ciudad, autopista de Lost Cities o camino del valle
function coCalle(lv, inf, cx, cz) {
  if (VR.cerca && VR.cerca[cx + ',' + cz]) return true
  var ci = inf ? inf.getChunkInfo(cx, cz) : null; return ci != null && (ci.isCity() || Number(ci.getMaxHighwayLevel()) >= 0)
}
function coChunk(lv, cx, cz) {
  var i, j, n = 0, t = { lv: lv, leido: {}, conPie: {} }
  for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) if (!lv.hasChunk(cx + i, cz + j)) return null
  if (Number(lv.getChunk(cx, cz).getInhabitedTime()) > CO.VIVIDO || !coCalle(lv, VD_LC.lostCitiesImp.getLostInfo(lv), cx, cz)) return () => true
  // una columna de cada dos, por filas. Devuelve true al terminar
  return () => {
    if (n >= 64) return true
    var x = cx * 16 + n % 8 * 2 + (n >> 3) % 2, z = cz * 16 + (n >> 3) * 2, y = Number(lv.getHeight(CO.TIPO, x, z)) - 1, v = coQue(t, x, y, z), l; n++
    if (v == 1 || v == 2) { l = coSobra(t, x, y, z); if (l.length) coSaca(t, l) }
    return false
  }
}
global.valleCopas = (lv, cx, cz) => { if (!CO.mapa) CO.mapa = coMapa(); var f = coChunk(lv, cx, cz), a = CO.sacados; if (!f) return -1; while (!f()); return CO.sacados - a }
ServerEvents.loaded(event => { CO.vistos = {}; CO.cola = []; CO.tarea = null })
ServerEvents.tick(event => {
  var s = event.server, lv, t = vdNanos(), q; CO.n++
  if (CO.n % 10 == 5 && CO.cola.length < 40) {
    lv = s.overworld()
    s.players.forEach(p => {
      if (String(p.level.dimension) != 'minecraft:overworld') return
      var cx = Math.floor(Number(p.x) / 16), cz = Math.floor(Number(p.z) / 16), i, j, k
      // el camino del valle tiene que estar hecho antes: es él quien corta los troncos
      for (i = -CO.R; i <= CO.R; i++) for (j = -CO.R; j <= CO.R; j++) { k = (cx + i) + ',' + (cz + j); if (CO.vistos[k] || !lv.hasChunk(cx + i, cz + j) || VR.cerca && VR.cerca[k] && !VR.hechas[k]) continue; CO.vistos[k] = 1; CO.cola.push([cx + i, cz + j, i * i + j * j]) }
    })
    CO.cola.sort((a, b) => a[2] - b[2])
  }
  if (!CO.tarea && !CO.cola.length || VR.tarea || VR.cola.length) return
  if (!CO.mapa) CO.mapa = coMapa()
  try {
    lv = s.overworld()
    while ((CO.tarea || CO.cola.length) && (vdNanos() - t) / 1e6 < CO.MS) {
      if (!CO.tarea) { q = CO.cola.shift(); CO.tarea = coChunk(lv, q[0], q[1]); if (!CO.tarea) { delete CO.vistos[q[0] + ',' + q[1]]; continue } }      // le falta un vecino: se vuelve a mirar cuando esté
      if (CO.tarea()) CO.tarea = null
    }
  } catch (e) { CO.tarea = null; if (!CO.queja) { CO.queja = 1; console.error('[Apocalypse] tree crowns over streets: ' + e) } }
})
