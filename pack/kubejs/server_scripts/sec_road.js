// priority: 24
// A6 · los tres sitios de la ruta entre Larkin y Stonebrook: tres piedras, dos piedras, y dos valijas que volvían. Guardado: apoc_sec_road = {a:[x,y,z], ...}
global.ROAD = { d: null, FR: { a: 0.5, b: 0.76, c: 0.24 }, MAL: {} }
var RO = global.ROAD
function roDatos(s) { if (!RO.d) try { RO.d = JSON.parse(String(s.persistentData.getString('apoc_sec_road')) || '{}') } catch (e) { RO.d = {} } return RO.d }
// un punto al costado de la ruta principal, a la fracción f del camino entre dos pueblos, lejos de edificios. n: el enésimo mejor
RO.punto = (f, n) => {
  if (RO.finge) return n ? null : RO.finge(f)
  if (typeof VD == 'undefined' || !VD.r || !VD.r.pueblos.haven || !VD.r.pueblos.ridge) return null
  var A = { x: VD.r.pueblos.haven[0], z: VD.r.pueblos.haven[1] }, B = { x: VD.r.pueblos.ridge[0], z: VD.r.pueblos.ridge[1] }, D = Math.sqrt(Math.pow(A.x - B.x, 2) + Math.pow(A.z - B.z, 2)), l = []
  VD.r.caminos.forEach(c => { var j, k, m, a, b, L, x, z, u, v; if (c.t != 0) return; for (j = 0; j < c.p.length - 1; j++) { a = c.p[j]; b = c.p[j + 1]; L = vlDist(a, b); m = Math.max(1, Math.round(L / 24)); for (k = 0; k < m; k++) {
    x = a[0] + (b[0] - a[0]) * k / m; z = a[1] + (b[1] - a[1]) * k / m; u = Math.sqrt(Math.pow(x - A.x, 2) + Math.pow(z - A.z, 2)); v = Math.sqrt(Math.pow(x - B.x, 2) + Math.pow(z - B.z, 2))
    if (u < 170 || v < 170 || VD.r.lugares.some(q => vlHay(q) && Math.abs(q.x - x) < 80 && Math.abs(q.z - z) < 80)) continue
    l.push({ n: Math.abs(u / (u + v) - f) * D + (u + v - D) * 0.6, x: Math.round(x - (b[1] - a[1]) / (L || 1) * 9), z: Math.round(z + (b[0] - a[0]) / (L || 1) * 9) })
  } } })
  l.sort((a, b) => a.n - b.n); return l[n * 2] || null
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
  var d = roDatos(s), lv = s.overworld()
  Object.keys(RO.FR).forEach(k => {
    var p = d[k], c, q
    if (!p) {
      if ((RO.MAL[k] || 0) > 6) return                      // siete sitios probados y ninguno sirve: en este mundo no se ofrece
      c = RO.punto(RO.FR[k], RO.MAL[k] || 0); if (!c) return
      if (!psCargado(lv, c.x - 8, c.z - 8) || !psCargado(lv, c.x + 8, c.z + 8) || !psCerca(s, c.x, c.z, 128) || (psCerca(s, c.x, c.z, 24) && !RO.finge)) return
      q = PS.piso(lv, c.x, c.z, 6, false); if (!q || !lv.canSeeSky(new PS_Pos(q.x, q.y + 1, q.z))) { RO.MAL[k] = (RO.MAL[k] || 0) + 1; return }
      d[k] = [q.x, q.y, q.z]; s.persistentData.putString('apoc_sec_road', JSON.stringify(d)); RO.arma(s, k, d[k]); return
    }
    if (k == 'c') { if (!d.firme && SC.mundo(s, 'road_letter') && psCargado(lv, p[0], p[2])) { [-2, 1].forEach(x => { roPon(s, p, x, 4, 'doomsday_decoration:gravestone') }); d.firme = 1; s.persistentData.putString('apoc_sec_road', JSON.stringify(d)) } return }
    s.players.forEach(o => { if (!o.isSpectator() && String(o.level.dimension) == 'minecraft:overworld' && Math.abs(Number(o.y) - p[1]) < 12 && SC.dist(o, { x: p[0], z: p[2] }) < 14 && !SC.hecho(o, k == 'a' ? 'road_three' : 'road_two')) SC.evento(o, 'road_' + k) })
  })
}
ServerEvents.loaded(event => { RO.d = null; RO.MAL = {} })
