// priority: 24
// A6 · los tres sitios de la ruta entre Larkin y Stonebrook: tres piedras, dos piedras, y dos valijas que volvían. Guardado: apoc_sec_road = {a:[x,y,z], ...}
global.ROAD = { d: null, FR: { a: 0.5, b: 0.76, c: 0.24 }, MAL: {}, PRUEBA: 7, mem: null, veces: 0 }
var RO = global.ROAD
function roDatos(s) { if (!RO.d) try { RO.d = JSON.parse(String(s.persistentData.getString('apoc_sec_road')) || '{}') } catch (e) { RO.d = {} } return RO.d }
// Los puntos al costado de las rutas principales, lejos de los pueblos y de los edificios. Son más de mil: se calculan una sola vez por valle. [x, z, u, v]: u y v, lo que falta hasta cada pueblo
function roBase(r) {
  var A = r.pueblos.haven, B = r.pueblos.ridge, o = [], l = r.lugares.filter(q => vlHay(q))
  r.caminos.forEach(c => { var j, k, m, a, b, L, x, z, u, v; if (c.t != 0) return; for (j = 0; j < c.p.length - 1; j++) { a = c.p[j]; b = c.p[j + 1]; L = vlDist(a, b); m = Math.max(1, Math.round(L / 24)); for (k = 0; k < m; k++) {
    x = a[0] + (b[0] - a[0]) * k / m; z = a[1] + (b[1] - a[1]) * k / m; u = vlDist([x, z], A); v = vlDist([x, z], B)
    if (!(u >= 170 && v >= 170) || l.some(q => Math.abs(q.x - x) < 80 && Math.abs(q.z - z) < 80)) continue
    o.push([Math.round(x - (b[1] - a[1]) / (L || 1) * 9), Math.round(z + (b[0] - a[0]) / (L || 1) * 9), u, v])
  } } })
  RO.veces++; return { r: r, D: vlDist(A, B), o: o, f: {} }
}
// los mejores para la fracción f del camino entre los dos pueblos, de mejor a peor. Guarda solo los que se pueden llegar a pedir, sin ordenar todo; lo que no da un número no entra
function roMejores(m, f) {
  var l = [], N = RO.PRUEBA * 2 - 1, i, j, q, n
  for (i = 0; i < m.o.length; i++) {
    q = m.o[i]; n = Math.abs(q[2] / (q[2] + q[3]) - f) * m.D + (q[2] + q[3] - m.D) * 0.6
    if (!isFinite(n) || (l.length == N && n >= l[N - 1].n)) continue
    j = l.length; while (j > 0 && l[j - 1].n > n) j--; l.splice(j, 0, { n: n, x: q[0], z: q[1] }); if (l.length > N) l.pop()
  }
  return l
}
// un punto al costado de la ruta principal, a la fracción f del camino entre Larkin y Stonebrook. n: el enésimo mejor, salteando el vecino. Se pide seguido: nunca recalcula para el mismo valle
RO.punto = (f, n) => {
  if (RO.finge) return n ? null : RO.finge(f)
  if (typeof VD == 'undefined' || !VD.r || VD.C || VD.falta || !VD.r.pueblos.haven || !VD.r.pueblos.ridge) return null
  if (!RO.mem || RO.mem.r !== VD.r) RO.mem = roBase(VD.r)
  if (!RO.mem.f[f]) RO.mem.f[f] = roMejores(RO.mem, f); return RO.mem.f[f][n * 2] || null
}
function roPon(s, p, dx, dz, que) { var lv = s.overworld(), q = psPisoEn(lv, p[0] + dx, p[1], p[2] + dz); if (q) s.runCommandSilent('execute in minecraft:overworld run setblock ' + q.x + ' ' + q.y + ' ' + q.z + ' ' + que + ' keep') }
// todo con bloques del pack, y solo donde hay aire y piso
RO.arma = (s, k, p) => {
  roPon(s, p, 0, 0, 'minecraft:campfire[lit=false]')
  if (k == 'a') [-3, 0, 3].forEach(x => { roPon(s, p, x, 4, 'doomsday_decoration:gravestone') })
  if (k == 'b') [-2, 2].forEach(x => { roPon(s, p, x, 4, 'doomsday_decoration:gravestone') })
  if (k == 'c') { roPon(s, p, 2, -1, 'doomsday_decoration:greenluggage'); roPon(s, p, 3, 1, 'doomsday_decoration:khakiluggage') } else roPon(s, p, -2, -2, 'doomsday_decoration:' + (k == 'a' ? 'greyluggage' : 'luggage'))
}
SC.tick.road = (s, n) => {
  if (n % 20 != 13) return
  var d = roDatos(s), lv = s.overworld(); if (!s.players.some(o => !o.isSpectator() && String(o.level.dimension) == 'minecraft:overworld')) return
  Object.keys(RO.FR).forEach(k => {
    var p = d[k], c, q
    if (!p) {
      if ((RO.MAL[k] || 0) >= RO.PRUEBA) return                      // siete sitios probados y ninguno sirve: en este mundo no se ofrece
      c = RO.punto(RO.FR[k], RO.MAL[k] || 0); if (!c) return
      if (!psCerca(s, c.x, c.z, 128) || (psCerca(s, c.x, c.z, 24) && !RO.finge) || !psCargado(lv, c.x - 8, c.z - 8) || !psCargado(lv, c.x + 8, c.z + 8)) return
      q = PS.piso(lv, c.x, c.z, 6, false); if (!q || !lv.canSeeSky(new PS_Pos(q.x, q.y + 1, q.z))) { RO.MAL[k] = (RO.MAL[k] || 0) + 1; return }
      d[k] = [q.x, q.y, q.z]; s.persistentData.putString('apoc_sec_road', JSON.stringify(d)); RO.arma(s, k, d[k]); return
    }
    if (k == 'c') { if (!d.firme && SC.mundo(s, 'road_letter') && psCargado(lv, p[0], p[2])) { [-2, 1].forEach(x => { roPon(s, p, x, 4, 'doomsday_decoration:gravestone') }); d.firme = 1; s.persistentData.putString('apoc_sec_road', JSON.stringify(d)) } return }
    s.players.forEach(o => { if (!o.isSpectator() && String(o.level.dimension) == 'minecraft:overworld' && Math.abs(Number(o.y) - p[1]) < 12 && SC.dist(o, { x: p[0], z: p[2] }) < 14 && !SC.hecho(o, k == 'a' ? 'road_three' : 'road_two')) SC.evento(o, 'road_' + k) })
  })
}
ServerEvents.loaded(event => { RO.d = null; RO.MAL = {}; RO.mem = null })
