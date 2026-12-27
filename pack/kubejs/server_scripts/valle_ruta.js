// priority: 50
// La ruta 9 y los demás caminos, puestos en el terreno por donde el papel los dibuja. Se hacen al acercarse alguien, una sola vez por chunk y solo donde nadie construyó.
var VR = { cerca: null, hechas: {}, cola: [], tarea: null, hechos: 0, sucio: false, n: 0 }
var VR_Pos = Java.loadClass('net.minecraft.core.BlockPos'), VR_Tipo = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
var VR_BL = Java.loadClass('net.minecraft.world.level.block.Block')
var VR_ANCHO = [4.6, 3.4, 2.1], VR_PUENTE = [4.6, 3.6, 3.3]      // medio ancho en bloques: ruta 9, estatal, tierra; los puentes dejan 4 libres entre barandas para el auto de 5,5 x 2
var VR_MAR = 68                                                  // a qué altura va el puente sobre un río o el mar

// rejas, muros y barandas se unen con lo que tienen al lado: al ponerlos por código hay que pedírselo
function vrUne(lv, l) { l.forEach(p => { var a = lv.getBlockState(p), b = VR_BL.updateFromNeighbourShapes(a, lv, p); if (a != b) lv.setBlock(p, b, 18) }) }
// La valla del cordón, por donde la hoja del ejército la dibuja. Se corta en el agua, en las ciudades y donde pasa un camino; un año después faltan tramos
function vrValla(lv, k, tr) {
  var q = k.split(','), l = [], d
  vrLinea(VR.valla[k], Number(q[0]), Number(q[1])).forEach(c => {
    var x = c[0], z = c[1], y = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z)), a = Math.abs((x * 73856093) ^ (z * 19349663)) % 100, p = new VR_Pos(x, y, z), n, i, poste = c[2] % 7 == 0
    if (!lv.getBlockState(new VR_Pos(x, y - 1, z)).getFluidState().isEmpty()) return
    d = vrColumna(tr, VR.tipos, x, z); if (d) return
    n = poste ? 3 : a < 9 ? 0 : a < 20 ? 1 : 2; for (i = 0; i < n; i++) { p = new VR_Pos(x, y + i, z); lv.setBlock(p, vrBloque(poste ? 'minecraft:andesite_wall' : 'minecraft:iron_bars'), 3); l.push(p) }
  })
  vrUne(lv, l)
}
// Un puesto en la ruta: dos barreras corridas que obligan a zigzaguear, garita, bolsas de arena y dos focos. a: a lo largo de la ruta; b: a lo ancho. Pasa el auto
function vrPuesto(lv, c, n) {
  var ex = Math.abs(c[2]) >= Math.abs(c[3]), y0 = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, c[0], c[1])) - 1, l = [], i, j, h
  var en = (a, b, y) => new VR_Pos(ex ? c[0] + a : c[0] + b, y0 + y, ex ? c[1] + b : c[1] + a), pon = (a, b, y, id) => { var p = en(a, b, y); lv.setBlock(p, vrBloque(id), 3); l.push(p) }
  var piso = (a, b, id) => { var y; for (y = 1; y < 6; y++) if (!lv.getBlockState(en(a, b, y)).isAir()) lv.setBlock(en(a, b, y), vrBloque('minecraft:air'), 18); for (y = 0; y > -5; y--) { if (y < 0 && !lv.getBlockState(en(a, b, y)).isAir()) break; lv.setBlock(en(a, b, y), vrBloque(y ? 'minecraft:coarse_dirt' : id), 18) } }
  for (i = -5; i <= 5; i++) for (j = 5; j <= 10; j++) { piso(i, j, 'minecraft:gravel'); piso(i, -j, 'minecraft:gravel') }
  for (j = -4; j <= 0; j++) { pon(-5, j, 1, 'minecraft:light_gray_concrete'); pon(5, -j, 1, 'minecraft:light_gray_concrete') }
  for (i = -2; i <= 2; i++) for (j = 6; j <= 9; j++) { piso(i, j, 'minecraft:gray_concrete'); pon(i, j, 4, 'minecraft:gray_concrete'); if (i > -2 && i < 2 && j > 6 && j < 9) continue; for (h = 1; h < 4; h++) { if (j == 6 && i == 0 && h < 3) continue; pon(i, j, h, h == 2 && (i == 0 || j == 7 || j == 8) ? (i < 0 ? 'minecraft:air' : 'minecraft:glass_pane') : 'minecraft:green_terracotta') } }
  for (i = -4; i <= 4; i++) { pon(i, -6, 1, 'minecraft:smooth_sandstone'); if (i % 3) pon(i, -6, 2, 'minecraft:smooth_sandstone_slab') }
  ;[[-5, 6], [5, -8]].forEach(q => { for (h = 1; h < 6; h++) pon(q[0], q[1], h, 'minecraft:andesite_wall'); pon(q[0], q[1], 6, 'minecraft:redstone_lamp') })
  vrUne(lv, l); vrLetrero(lv, en(-5, 5, 1), ex ? 4 : 8, ['CHECKPOINT ' + n, 'STOP. ENGINE OFF.', 'HANDS WHERE', 'WE SEE THEM'])
}
function vrLetrero(lv, p, giro, t) { lv.getServer().runCommandSilent('setblock ' + p.getX() + ' ' + p.getY() + ' ' + p.getZ() + ' minecraft:dark_oak_sign[rotation=' + giro + "]{front_text:{color:\"white\",messages:[" + t.map(s => "'{\"text\":\"" + s + "\"}'").join(',') + ']}}') }
// controles y señales: una sola vez, al acercarse alguien y con la ruta de ese tramo ya puesta
function vrSobre(s, lv) {
  var o = VD.r.sobre, g, h, n; if (!o) return; g = String(s.persistentData.getString('apoc_sobre')); h = g ? g.split(';') : []; n = h.length
  var cerca = (c, id, f) => { if (h.indexOf(id) >= 0 || !s.players.some(p => String(p.level.dimension) == 'minecraft:overworld' && Math.abs(p.x - c[0]) < 110 && Math.abs(p.z - c[1]) < 110)) return; for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var k = (Math.floor(c[0] / 16) + i) + ',' + (Math.floor(c[1] / 16) + j), q = k.split(','); if (!lv.hasChunk(Number(q[0]), Number(q[1])) || (VR.cerca[k] && !VR.hechas[k]) || VR.cola.some(e => e[0] == k) || VR.k == k && VR.tarea) return } h.push(id); f() }
  o.controles.forEach((c, i) => { cerca(c, 'c' + i, () => vrPuesto(lv, c, i + 1)) })
  o.senales.forEach((c, i) => { cerca(c, 's' + i, () => { var x = Math.round(c[0] - 6 * c[3]), z = Math.round(c[1] + 6 * c[2]), y = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z)); lv.setBlock(new VR_Pos(x, y, z), vrBloque('minecraft:andesite_wall'), 3); vrLetrero(lv, new VR_Pos(x, y + 1, z), Math.round(Math.atan2(c[2], -c[3]) / 0.3926991 + 16) % 16, ['EVAC ROUTE', 'CINDER GAP', 'KEEP MOVING', 'DO NOT STOP']) }) })
  if (h.length != n) s.persistentData.putString('apoc_sobre', h.join(';'))
}
// un punto cada 'paso' bloques a lo largo del camino
function vrMuestras(p, paso) {
  var o = [], i, L, d = 0, s = 0
  for (i = 0; i < p.length - 1; i++) { L = vlDist(p[i], p[i + 1]); while (s <= d + L) { var t = L ? (s - d) / L : 0; o.push([Math.round(p[i][0] + (p[i + 1][0] - p[i][0]) * t), Math.round(p[i][1] + (p[i + 1][1] - p[i][1]) * t)]); s += paso } d += L }
  o.push(p[p.length - 1]); return o
}
// alturas cada 16 bloques: se suavizan y no suben más de 1 cada 5
function vrPerfil(h) {
  var o = h.map((v, i) => { var s = 0, n = 0; for (var k = -3; k <= 3; k++) if (h[i + k] !== undefined) { s += Math.max(63, h[i + k]) * (4 - Math.abs(k)); n += 4 - Math.abs(k) } return s / n }), i
  for (i = 1; i < o.length; i++) o[i] = Math.min(o[i - 1] + 3.2, o[i]); for (i = o.length - 2; i >= 0; i--) o[i] = Math.min(o[i + 1] + 3.2, o[i])
  return o.map(v => Math.round(v * 10) / 10)
}
// índice por chunk: qué tramos de 16 bloques pasan por ahí
function vrIndice(cam) {
  var o = {}
  cam.forEach((c, n) => { if (!c.h) return; var q = vrMuestras(c.p, 16); for (var i = 0; i < q.length - 1; i++) { var a = q[i], b = q[i + 1], m = 5, s = [n, i, a[0], a[1], b[0], b[1], c.h[i], c.h[i + 1] === undefined ? c.h[i] : c.h[i + 1]]
    for (var x = Math.floor((Math.min(a[0], b[0]) - m) / 16); x <= Math.floor((Math.max(a[0], b[0]) + m) / 16); x++) for (var z = Math.floor((Math.min(a[1], b[1]) - m) / 16); z <= Math.floor((Math.max(a[1], b[1]) + m) / 16); z++) (o[x + ',' + z] = o[x + ',' + z] || []).push(s) } })
  return o
}
// los bloques de una línea dentro de un chunk, unidos por los lados y no por las puntas: [x, z, recorrido]
function vrLinea(tr, cx, cz) {
  var o = [], ya = {}, pon = (x, z, s) => { var k = x + ',' + z; if (Math.floor(x / 16) != cx || Math.floor(z / 16) != cz || ya[k]) return; ya[k] = 1; o.push([x, z, s]) }
  tr.forEach(s => { var dx = s[4] - s[2], dz = s[5] - s[3], n = Math.max(Math.abs(dx), Math.abs(dz)), i, x, z, ax = s[2], az = s[3]; for (i = 0; i <= n; i++) { x = Math.round(s[2] + dx * i / (n || 1)); z = Math.round(s[3] + dz * i / (n || 1)); if (x != ax && z != az) pon(x, az, s[1] * 16 + i); pon(x, z, s[1] * 16 + i); ax = x; az = z } })
  return o
}
// el camino más importante que pisa (x, z): [tipo, distancia al eje, altura, recorrido] o null
function vrColumna(tr, tipos, x, z) {
  var r = null, i, s, dx, dz, L, t, d, ti
  for (i = 0; i < tr.length; i++) { s = tr[i]; ti = tipos[s[0]]; dx = s[4] - s[2]; dz = s[5] - s[3]; L = dx * dx + dz * dz || 1; t = Math.max(0, Math.min(1, ((x - s[2]) * dx + (z - s[3]) * dz) / L)); dx = x - s[2] - dx * t; dz = z - s[3] - dz * t; d = Math.sqrt(dx * dx + dz * dz)
    if (d <= VR_PUENTE[ti] && (!r || ti < r[0] || (ti == r[0] && d < r[1]))) r = [ti, d, s[6] + (s[7] - s[6]) * t, (s[1] + t) * 16] }
  return r
}
function vrPrepara() {
  if (!VD.r) return
  VR.cerca = vrIndice(VD.r.caminos); VR.valla = VD.r.sobre ? vrIndice([{ p: VD.r.sobre.cordon, h: [] }]) : {}; for (var kv in VR.valla) if (!VR.cerca[kv]) VR.cerca[kv] = []
  VR.tipos = VD.r.caminos.map(c => c.t); VR.hechas = {}; VR.cola = []; VR.tarea = null
  var s = String(Utils.server.persistentData.getString('apoc_ruta')); if (s) s.split(';').forEach(k => { VR.hechas[k] = 1 }); VR.hechos = s ? s.split(';').length : 0
}
function vrBloque(id) { VR.b = VR.b || {}; return VR.b[id] || (VR.b[id] = Block.getBlock(id).defaultBlockState()) }
function vrChunk(lv, k) {
  var q = k.split(','), cx = Number(q[0]), cz = Number(q[1]), tr = VR.cerca[k], inf = VD_LC.lostCitiesImp.getLostInfo(lv), i = 0, aire = vrBloque('minecraft:air'), une = []
  if (inf && inf.getChunkInfo(cx, cz).isCity()) return null       // dentro de la ciudad ya hay calles
  if (Number(lv.getChunk(cx, cz).getInhabitedTime()) > 2400) return null
  return () => {
    for (var m = 0; m < 6 && i < 256; m++, i++) {
      var x = cx * 16 + (i & 15), z = cz * 16 + (i >> 4), c = vrColumna(tr, VR.tipos, x, z); if (!c) { m -= 0.8; continue }
      var y = Math.round(c[2]) - 1, ys = lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z) - 1, a = Math.abs((x * 73856093) ^ (z * 19349663)) % 100, b, h, agua = !lv.getBlockState(new VR_Pos(x, ys, z)).getFluidState().isEmpty(), puente = agua || ys < y - 5
      if (agua) { y = Math.max(y, ys + 1); ys = lv.getHeight(VR_Tipo.OCEAN_FLOOR, x, z) - 1 }   // sobre agua siempre es puente, con pilares hasta el fondo: rellenar cortaba el río
      if (!puente && c[1] > VR_ANCHO[c[0]]) continue
      b = c[0] == 2 ? (a < 45 ? 'coarse_dirt' : a < 75 ? 'gravel' : 'dirt_path') : c[1] > VR_ANCHO[c[0]] - 1.2 ? (a < 70 ? 'gravel' : 'coarse_dirt') : c[0] == 0 && c[1] < 0.55 && c[3] % 8 < 4.5 && a < 82 ? 'yellow_terracotta' : a < 5 ? 'gravel' : 'gray_concrete'
      for (h = Math.min(ys, y + 9); h > y; h--) if (!lv.getBlockState(new VR_Pos(x, h, z)).isAir()) lv.setBlock(new VR_Pos(x, h, z), aire, 18)
      if (puente) { if (c[0] == 2) b = 'spruce_planks'; if (c[1] > VR_PUENTE[c[0]] - 1.1) lv.setBlock(new VR_Pos(x, y + 1, z), vrBloque(c[0] == 2 ? 'minecraft:spruce_fence' : 'minecraft:stone_brick_wall'), 3), une.push(new VR_Pos(x, y + 1, z)); if (c[3] % 16 < 1.6) for (h = y - 1; h > Math.max(ys - 3, y - 40); h--) lv.setBlock(new VR_Pos(x, h, z), vrBloque('minecraft:light_gray_concrete'), 18) }
      else for (h = Math.max(ys, y - 5); h < y; h++) lv.setBlock(new VR_Pos(x, h, z), vrBloque('minecraft:coarse_dirt'), 18)
      lv.setBlock(new VR_Pos(x, y, z), vrBloque('minecraft:' + b), 18)
    }
    if (i < 256) return false
    vrUne(lv, une); if (VR.valla[k]) vrValla(lv, k, tr); return true
  }
}
ServerEvents.tick(event => {
  if (!VR.cerca) return
  var s = event.server, lv = s.overworld(), t = vdNanos(); VR.n++
  if (VR.n % 10 == 0 && VR.cola.length < 40) s.players.forEach(p => {
    if (String(p.level.dimension) != 'minecraft:overworld') return
    var cx = Math.floor(p.x / 16), cz = Math.floor(p.z / 16), r = 10, i, j, k
    for (i = -r; i <= r; i++) for (j = -r; j <= r; j++) { k = (cx + i) + ',' + (cz + j); if (VR.cerca[k] && !VR.hechas[k] && lv.hasChunk(cx + i, cz + j)) { VR.hechas[k] = 1; VR.cola.push([k, i * i + j * j]) } }
    VR.cola.sort((a, b) => a[1] - b[1])
  })
  try {
    while ((VR.tarea || VR.cola.length) && (vdNanos() - t) / 1e6 < 5) {
      if (!VR.tarea) { VR.k = VR.cola.shift()[0]; VR.tarea = vrChunk(lv, VR.k); VR.hechos++; VR.sucio = true; if (!VR.tarea) continue }
      if (VR.tarea()) VR.tarea = null
    }
  } catch (e) { console.error('ruta: ' + e); VR.tarea = null }
  if (VR.n % 20 == 3 && VD.r) try { vrSobre(s, lv) } catch (e) { if (!VR.queja) { VR.queja = 1; console.error('puestos de la ruta: ' + e) } }
  if (VR.sucio && VR.n % 200 == 0) { VR.sucio = false; var o = []; for (var k in VR.hechas) o.push(k); s.persistentData.putString('apoc_ruta', o.join(';')) }
})
if (typeof module !== 'undefined') module.exports = { vrMuestras: vrMuestras, vrPerfil: vrPerfil, vrIndice: vrIndice, vrLinea: vrLinea, vrColumna: vrColumna }
