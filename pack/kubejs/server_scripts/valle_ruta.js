// priority: 50
// La ruta 9 y los demás caminos, puestos en el terreno por donde el papel los dibuja. Se hacen al acercarse alguien, una sola vez por chunk y solo donde nadie construyó.
var VR = { cerca: null, hechas: {}, cola: [], obras: [], curso: {}, avisos: {}, tarea: null, hechos: 0, sucio: false, n: 0 }
var VR_Pos = Java.loadClass('net.minecraft.core.BlockPos'), VR_Tipo = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
var VR_BL = Java.loadClass('net.minecraft.world.level.block.Block')
var VR_Pone = Java.loadClass('net.minecraft.world.level.levelgen.structure.templatesystem.StructurePlaceSettings'), VR_Giro = Java.loadClass('net.minecraft.world.level.block.Rotation')
var VR_Lee = Java.loadClass('net.minecraft.commands.arguments.blocks.BlockStateParser'), VR_Reg = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
var VR_ANCHO = [4.6, 3.4, 2.1], VR_PUENTE = [4.6, 3.6, 3.3]      // medio ancho en bloques: ruta 9, estatal, tierra; los puentes dejan 4 libres entre barandas para el auto de 5,5 x 2
var VR_CORTE = 5                                                  // a cuántos bloques del medio falta la calzada del puente cortado
var VR_MAR = 68                                                  // a qué altura va el puente sobre un río o el mar

// los vidrios de la garita se unen con lo que tienen al lado: al ponerlos por código hay que pedírselo
function vrUne(lv, l) { l.forEach(p => { var a = lv.getBlockState(p), b = VR_BL.updateFromNeighbourShapes(a, lv, p); if (a != b) lv.setBlock(p, b, 18) }) }
// El agua pegada al puerto y a la isla de barcazas: Lost Cities levanta ahí el terreno. Donde antes había río se saca ese relleno hasta el fondo que tenía (vdRio). Lo construido no se toca
var VR_NATURAL = /^minecraft:(grass_block|dirt|coarse_dirt|rooted_dirt|podzol|mud|clay|sand|red_sand|gravel|sandstone|stone|granite|diorite|andesite|tuff|moss_block|snow|snow_block|grass|tall_grass|fern|large_fern|dead_bush|sugar_cane|bamboo|vine|lily_pad|seagrass|tall_seagrass|kelp|kelp_plant|water|dandelion|poppy|[a-z_]*(leaves|log|sapling|tulip|orchid|mushroom))$/
function vrCauce(lv, q) {                                        // q: [cx, cz, 16 alturas del fondo, una cada 4 bloques]
  var i = 0, aire = vrBloque('minecraft:air'), agua = vrBloque('minecraft:water')
  return () => {
    for (var m = 0; m < 8 && i < 256; m++, i++) {
      var a = i % 16, b = Math.floor(i / 16), f = q[2][Math.floor(b / 4) * 4 + Math.floor(a / 4)], x = q[0] * 16 + a, z = q[1] * 16 + b, y, h, s, ajeno = false; if (f >= 62) continue
      f = Math.min(f, 59); y = Number(lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z)) - 1; if (y > 100) continue
      for (h = y; h > f && !ajeno; h--) { s = lv.getBlockState(new VR_Pos(x, h, z)); if (!s.isAir() && !VR_NATURAL.test(String(s.getBlock().getId()))) ajeno = true }
      if (ajeno) continue
      for (h = y; h > f; h--) { s = h > 62 ? aire : agua; if (lv.getBlockState(new VR_Pos(x, h, z)) != s) lv.setBlock(new VR_Pos(x, h, z), s, 18) }
    }
    return i >= 256
  }
}
// hacia dónde mira un objeto alargado para acompañar una línea que va en dx, dz
function vrLargo(dx, dz) { return Math.abs(dx) >= Math.abs(dz) ? '[facing=north]' : '[facing=east]' }
// El cordón, por donde la hoja del ejército lo dibuja: rollos de púas de a uno o de a dos, y un poste cada 7. Se corta en el agua, en las ciudades y donde pasa un camino; un año después faltan tramos
function vrValla(lv, k, tr) {
  var q = k.split(',')
  vrLinea(VR.valla[k], Number(q[0]), Number(q[1])).forEach(c => {
    var x = c[0], z = c[1], y = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z)), a = Math.abs((x * 73856093) ^ (z * 19349663)) % 100, n, i, poste = c[2] % 7 == 0
    if (!lv.getBlockState(new VR_Pos(x, y - 1, z)).getFluidState().isEmpty() || vrColumna(tr, VR.tipos, x, z) || (VR.via[k] && vrViaEn(VR.via[k], x, z))) return
    n = poste ? 3 : a < 9 ? 0 : a < 40 ? 1 : 2; for (i = 0; i < n; i++) lv.setBlock(new VR_Pos(x, y + i, z), vrBloque((poste ? '@poste_cerco' : '@cerco_puas') + vrLargo(c[3], c[4])), 3)
  })
}
// Un puesto en la ruta: dos barreras corridas que obligan a zigzaguear, garita con su barrera levadiza partida, bolsas de arena y dos reflectores. a: a lo largo de la ruta; b: a lo ancho. Pasa el auto
function vrPuesto(lv, c, n) {
  var ex = Math.abs(c[2]) >= Math.abs(c[3]), y0 = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, c[0], c[1])) - 1, l = [], i, j, h, la = ex ? '[facing=north]' : '[facing=east]', at = ex ? '[facing=east]' : '[facing=north]'      // la: a lo largo de la ruta; at: atravesado
  var en = (a, b, y) => new VR_Pos(ex ? c[0] + a : c[0] + b, y0 + y, ex ? c[1] + b : c[1] + a), pon = (a, b, y, id) => { var p = en(a, b, y); lv.setBlock(p, vrBloque(id), 3); l.push(p) }
  var piso = (a, b, id) => { var y; for (y = 1; y < 6; y++) if (!lv.getBlockState(en(a, b, y)).isAir()) lv.setBlock(en(a, b, y), vrBloque('minecraft:air'), 18); for (y = 0; y > -5; y--) { if (y < 0 && !lv.getBlockState(en(a, b, y)).isAir()) break; lv.setBlock(en(a, b, y), vrBloque(y ? 'minecraft:coarse_dirt' : id), 18) } }
  for (i = -5; i <= 5; i++) for (j = 5; j <= 10; j++) { piso(i, j, 'minecraft:gravel'); piso(i, -j, 'minecraft:gravel') }
  for (j = -4; j <= 0; j++) { pon(-5, j, 1, 'minecraft:light_gray_concrete'); pon(5, -j, 1, 'minecraft:light_gray_concrete') }
  for (i = -2; i <= 2; i++) for (j = 6; j <= 9; j++) { piso(i, j, 'minecraft:gray_concrete'); pon(i, j, 4, 'minecraft:gray_concrete'); if (i > -2 && i < 2 && j > 6 && j < 9) continue; for (h = 1; h < 4; h++) { if (j == 6 && i == 0 && h < 3) continue; pon(i, j, h, h == 2 && (i == 0 || j == 7 || j == 8) ? (i < 0 ? 'minecraft:air' : 'minecraft:glass_pane') : 'minecraft:green_terracotta') } }
  pon(ex ? 1 : 0, 8, 1, 'apocalypse:low_desk' + (ex ? '[facing=north]' : '[facing=west]'))   // el escritorio de la garita, contra el fondo; ocupa dos de largo. En el puesto 3 tiene el papel (notas_lugares.js)
  for (i = -4; i <= 4; i += 2) { pon(i, -6, 1, '@bolsas_arena' + la); if (i % 4) pon(i, -6, 2, '@bolsas_arena' + la) }   // cada una ocupa dos de largo
  pon(4, 5, 1, '@barrera' + at); pon(4, 4, 1, '@brazo_barrera' + at); pon(4, 3, 1, '@brazo_barrera' + at); pon(-5, 10, 1, '@reflector' + la); pon(5, -8, 1, '@reflector' + la)
  vrUne(lv, l); vrLetrero(lv, en(-5, 7, 2), ex ? 4 : 8, 'checkpoint_' + Math.min(n, 6))
}
// un tablero propio (carteles_lugar.js), de 3 x 2 bloques y con patas de uno. giro: el de los letreros del juego, 0 a 15
function vrLetrero(lv, p, giro, id) { try { lv.setBlock(p, vrBloque('apocalypse:board_' + id + '[facing=' + ['south', 'west', 'north', 'east'][Math.round(giro / 4) % 4] + ']'), 3) } catch (e) { console.warn('[Apocalypse] road board missing: ' + id) } }
// Un hallazgo: se empareja el suelo a la altura de la ruta, con la orilla en rampa, y se pone la plantilla. La calzada queda como está, salvo un escalón. De a pocas columnas por vez
function vrHallazgo(lv, q) {
  var i = 0, n = 22 * 19, y = q[5], tierra = ['grass_block', 'podzol', 'coarse_dirt', 'dirt', 'moss_block'].map(b => vrBloque('minecraft:' + b)), aire = vrBloque('minecraft:air'), ruta = VR_PISO.concat(['coarse_dirt', 'yellow_terracotta']).map(b => vrBloque('minecraft:' + b))
  return () => {
    for (var m = 0; m < 12 && i < n; m++, i++) {
      var a = i % 22 - 3, b = Math.floor(i / 22), w = vhEn(q, a, b), x = w[0], z = w[1], ys = Number(lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z)) - 1, h, piso, d = Math.max(0, -a, a - 15, b - 15, q[6] ? 5 - b : 0), s, sube, c
      if (q[6]) { if (d > 3) continue; c = VR.cerca[Math.floor(x / 16) + ',' + Math.floor(z / 16)]; c = c && vrColumna(c, VR.tipos, x, z); if (c && c[1] <= VR_ANCHO[c[0]] + 0.5) continue }   // en el campo: la ruta no se toca
      else if (b < 6 && d) continue                                // la ruta sigue de largo: solo se toca la del hallazgo
      while (ys > 50) { s = lv.getBlockState(new VR_Pos(x, ys, z)); if (s.isAir() || (!tierra.some(t => t == s) && !ruta.some(t => t == s) && ys > y)) { if (!s.isAir()) lv.setBlock(new VR_Pos(x, ys, z), aire, 3); ys-- } else break }
      sube = ys > y ? Math.min(d, ys - y) : -Math.min(d, y - ys); s = lv.getBlockState(new VR_Pos(x, ys, z)); piso = !q[6] && b < 5 && ruta.filter(t => t == s)[0] || (!q[6] && b < 5 ? vrBloque('minecraft:gray_concrete') : tierra.filter(t => t == s)[0] || tierra[2])
      for (h = ys; h > y + sube; h--) lv.setBlock(new VR_Pos(x, h, z), aire, 18)
      for (h = Math.max(Math.min(ys, y + sube), y - 8); h < y + sube; h++) lv.setBlock(new VR_Pos(x, h, z), vrBloque('minecraft:dirt'), 18)
      lv.setBlock(new VR_Pos(x, y + sube, z), piso, 18)
    }
    if (i < n) return false
    return vrMolde(lv, 'route/' + q[0] + '_' + q[1], q[2], y + 1, q[3], q[4]) ? 1 : 2
  }
}
// Pone un molde girado (0 a 3). Los bloques del pack no giran su facing con `place template`, y un vagón girado queda como una fila de chapas de canto: los tipos que
// los llevan tienen un molde por giro, con el facing ya puesto (scripts/gen_pecas_giradas.py). testes/py/test_pecas_giradas.py avisa si falta un tipo acá
var VR_GIRADOS = /^(freight\/car|route\/(army_stop|hit_pole|overturned_truck|route_sign|waiting_camp))_/
// `place template` pide cargados los chunks de la caja SIN girar: una pieza girada cae para otro lado y la orden fallaba callada. Acá se miran los de la caja girada, con uno
// de margen porque las orillas se unen con lo de al lado, y no se carga ninguno. Devuelve si la puso
function vrMolde(lv, id, x, y, z, g) {
  var n = 'apocalypse:' + id + (g && VR_GIRADOS.test(id) ? '_g' + g : ''), op = lv.getServer().getStructureManager().get(new VD_RL(n)), t, m, a, b, i, j, p
  var falla = q => { var k = n + ' ' + x + ' ' + y + ' ' + z; if (!VR.avisos[k]) { VR.avisos[k] = 1; console.warn('[Apocalypse] road: could not place ' + k + ', turn ' + g + ': ' + q) } return false }
  if (!op.isPresent()) return falla('missing template')
  t = op.get(); m = t.getSize(); a = vhEn([0, 0, x, z, g], -1, -1); b = vhEn([0, 0, x, z, g], Number(m.getX()), Number(m.getZ()))
  for (i = Math.floor(Math.min(a[0], b[0]) / 16); i <= Math.floor(Math.max(a[0], b[0]) / 16); i++) for (j = Math.floor(Math.min(a[1], b[1]) / 16); j <= Math.floor(Math.max(a[1], b[1]) / 16); j++) if (!lv.hasChunk(i, j)) return falla('chunk ' + i + ', ' + j + ' is not loaded')
  p = new VR_Pos(x, y, z)
  return t.placeInWorld(lv, p, p, new VR_Pone().setRotation([VR_Giro.NONE, VR_Giro.CLOCKWISE_90, VR_Giro.CLOCKWISE_180, VR_Giro.COUNTERCLOCKWISE_90][g]), lv.getRandom(), 2) ? true : falla('empty template')
}
// Un vagón del tren de carga parado (a_carguero_datos.js): se despeja y se empareja a los dos lados de la vía, que ya está puesta, y va la plantilla. y: la capa del riel
function vrVagon(lv, w, y) {
  var i = 0, q = [0, 0, w[1], w[2], w[3]], n = 17 * w[4], aire = vrBloque('minecraft:air'), natural = ['grass_block', 'dirt', 'coarse_dirt', 'podzol', 'sand', 'gravel', 'moss_block', 'stone', 'snow_block'].map(b => vrBloque('minecraft:' + b))
  return () => {
    for (var m = 0; m < 10 && i < n; m++, i++) {
      var a = i % 17 - 4, p = vhEn(q, a, Math.floor(i / 17)), x = p[0], z = p[1], d = Math.max(0, -a, a - 8), ys = Number(lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z)) - 1, r = Math.abs((x * 73856093) ^ (z * 19349663)) % 100, h, piso, s, fl = 0
      if (Math.abs(a - 4) <= 2) { for (h = y + 1; h < y + 11; h++) if (!lv.getBlockState(new VR_Pos(x, h, z)).isAir()) lv.setBlock(new VR_Pos(x, h, z), aire, 18); continue }   // la vía queda como está
      while (ys > y - 1 && ys > 50) { s = lv.getBlockState(new VR_Pos(x, ys, z)); if (d && ys <= y - 1 + d && !s.isAir() && natural.some(b => b == s)) { fl = 1; break } if (!s.isAir()) lv.setBlock(new VR_Pos(x, ys, z), aire, 18); ys-- }
      if (fl) continue; piso = y - 1 - d; if (ys >= piso && d) continue
      for (h = Math.max(ys, piso - 8); h < piso; h++) lv.setBlock(new VR_Pos(x, h, z), vrBloque('minecraft:dirt'), 18)
      lv.setBlock(new VR_Pos(x, piso, z), vrBloque(d ? 'minecraft:grass_block' : r < 45 ? 'minecraft:gravel' : r < 80 ? 'minecraft:coarse_dirt' : 'minecraft:grass_block'), 18)
    }
    if (i < n) return false
    return vrMolde(lv, 'freight/car_' + w[0], w[1], y, w[2], w[3]) ? 1 : 2
  }
}
// Media represa (vdRepresa). n: 0 u 1. Primero la bajada en la punta que da a tierra, para subir a la calzada caminando, y después la plantilla
function vrRepresa(lv, q, n) {
  var F = VD_REPRESA, y = F.Y + 22, i = 0, L = 10, aire = vrBloque('minecraft:air'), en = (a, b) => vhEn([0, 0, q[0], q[1], q[2]], a, b)
  return () => {
    for (var m = 0; m < 10 && i < L * 16; m++, i++) {
      var d = i % L + 1, w = en(n ? 95 + d : -d, 9 + Math.floor(i / L)), x = w[0], z = w[1], ys = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z)) - 1, h, meta = ys > y ? Math.min(ys, y + d) : Math.max(ys, y - d)
      if (meta == ys) continue
      for (h = Number(lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z)); h > meta; h--) if (!lv.getBlockState(new VR_Pos(x, h, z)).isAir()) lv.setBlock(new VR_Pos(x, h, z), aire, 18)
      for (h = Math.max(ys, meta - 12); h < meta; h++) lv.setBlock(new VR_Pos(x, h, z), vrBloque('minecraft:dirt'), 18)
      lv.setBlock(new VR_Pos(x, meta, z), vrBloque((x * 7 + z * 13) % 3 ? 'minecraft:grass_block' : 'minecraft:coarse_dirt'), 18)
    }
    if (i < L * 16) return false
    var o = en(n * 48, 0); return vrMolde(lv, F.PIEZAS[n], o[0], F.Y, o[1], q[2]) ? 1 : 2
  }
}
// ¿alguien ya vivió ahí? l: los puntos que se miran
function vrVivido(lv, l) { return !!l.some(e => Number(lv.getChunk(Math.floor(e[0] / 16), Math.floor(e[1] / 16)).getInhabitedTime()) > 2400) }
// los puntos de una pieza girada, de a 'na' a lo ancho y 'nb' a lo largo
function vrPuntos(q, na, pa, nb, pb, a0, b0) { var l = [], i, j; for (i = 0; i < na; i++) for (j = 0; j < nb; j++) l.push(vhEn(q, a0 + i * pa, b0 + j * pb)); return l }
// anota una obra terminada en apoc_sobre, en lugar de su 'empezada'
function vrAnota(s, id) { var h = String(s.persistentData.getString('apoc_sobre')).split(';').filter(e => e && e != id && e != id + '?'); h.push(id); s.persistentData.putString('apoc_sobre', h.join(';')) }
// controles y señales: una sola vez, al acercarse alguien y con la ruta de ese tramo ya puesta
function vrSobre(s, lv) {
  var o = VD.r.sobre, g, h, n; if (!o) return; g = String(s.persistentData.getString('apoc_sobre')); h = g ? g.split(';') : []; n = h.length
  var llega = (c, id, R) => { if (h.indexOf(id) >= 0 || !s.players.some(p => String(p.level.dimension) == 'minecraft:overworld' && Math.abs(p.x - c[0]) < 110 && Math.abs(p.z - c[1]) < 110)) return false; for (var i = -R; i <= R; i++) for (var j = -R; j <= R; j++) { var k = (Math.floor(c[0] / 16) + i) + ',' + (Math.floor(c[1] / 16) + j), q = k.split(','); if (!lv.hasChunk(Number(q[0]), Number(q[1])) || (VR.cerca[k] && !VR.hechas[k]) || VR.cola.some(e => e[0] == k) || VR.k == k && VR.tarea) return false } return true }
  var cerca = (c, id, f) => { if (llega(c, id, 1)) { h.push(id); f() } }
  // Una obra larga se anota al terminar; mientras tanto queda 'id?', empezada. Si el mundo se cierra antes, la próxima vez se hace de nuevo sin mirar si alguien vivió ahí, porque ya se miró
  // al empezar. Si la plantilla no se pudo poner (2), se vuelve a probar a los diez segundos: el terreno ya está y la obra sigue donde quedó
  var obra = (c, id, puntos, haz, R) => {
    var w = VR.curso[id], f; if (w && (w.anda || VR.n < w.n) || !llega(c, id, R)) return
    if (!w && h.indexOf(id + '?') < 0) { if (vrVivido(lv, puntos)) { h.push(id); return } h.push(id + '?') }
    f = w ? w.f : haz(); VR.curso[id] = { anda: true }
    VR.obras.push(() => { var r = f(); if (!r) return false; if (r === 2) VR.curso[id] = { f: f, n: VR.n + 200 }; else { delete VR.curso[id]; vrAnota(s, id) } return true })
  }
  if (VD.r.rio) VD.r.rio.c.forEach(q => { var m = [q[0] * 16 + 8, q[1] * 16 + 8]; obra(m, 'r' + q[0] + '_' + q[1], [m], () => vrCauce(lv, q), 1) })
  o.controles.forEach((c, i) => { cerca(c, 'c' + i, () => vrPuesto(lv, c, i + 1)) })
  o.senales.forEach((c, i) => { cerca(c, 's' + i, () => { var x = Math.round(c[0] - 6 * c[3]), z = Math.round(c[1] + 6 * c[2]), y = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z)); vrLetrero(lv, new VR_Pos(x, y + 1, z), Math.round(Math.atan2(c[2], -c[3]) / 0.3926991 + 16) % 16, 'evac_route') }) })
  ;(VD.r.hallazgos || []).forEach((q, i) => { obra(vhEn(q, 8, 6), 'h' + i, vrPuntos(q, 3, 7, 3, 7, 1, 1), () => vrHallazgo(lv, q), 2) })
  if (VD.r.tren && global.TREM_DE_CARGA) vvVagones(VD.r.tren, global.TREM_DE_CARGA).forEach(w => { var q = [0, 0, w[1], w[2], w[3]]; obra(vhEn(q, 4, w[4] / 2), 't' + w[0], vrPuntos(q, 2, 8, 3, w[4] >> 1, 0, 0), () => vrVagon(lv, w, VD.r.tren.y), 1) })
  if (VD.r.represa) [0, 1].forEach(i => { var r = VD.r.represa, q = [0, 0, r[0], r[1], r[2]]; obra(vhEn(q, i * 48 + 24, 16), 'd' + i, vrPuntos(q, 3, 16, 2, 16, i * 48 + 8, 8), () => vrRepresa(lv, r, i), 2) })
  // después de las rutas y de lo demás, que cambian el suelo por donde se llega. Mira 24 bloques alrededor del lugar
  if (VD.r.zonas && VR.lugDe !== VD.r.zonas) { VR.lugDe = VD.r.zonas; VR.lug = veLugares(VD.r.zonas) }
  if (VD.r.zonas) VR.lug.forEach(l => { var m = [l[1] + l[3] / 2, l[2] + l[4] / 2]; obra(m, 'e' + l[0], [m], () => vrEscalera(lv, l), Math.ceil((Math.max(l[3], l[4]) / 2 + VE.MARGEN) / 16)) })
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
// el camino queda a la altura f[3] entre las x f[0] y f[1], sobre la línea z f[2], y de ahí vuelve a la suya con la misma pendiente máxima. q: sus puntos cada 16 bloques
function vrFija(h, q, f) {
  var o = h.slice(), i, a = -1, b = -1, pone = (i, d) => { o[i] = Math.max(f[3] - 3.2 * d, Math.min(f[3] + 3.2 * d, o[i])) }
  for (i = 0; i < q.length && i < o.length; i++) if (q[i][0] >= f[0] && q[i][0] <= f[1] && Math.abs(q[i][1] - f[2]) <= 6) { o[i] = f[3]; if (a < 0) a = i; b = i }
  if (a < 0) return o
  for (i = a - 1; i >= 0; i--) pone(i, a - i)
  for (i = b + 1; i < o.length; i++) pone(i, i - b)
  return o
}
// índice por chunk: qué tramos de 16 bloques pasan por ahí
function vrIndice(cam, mas) {
  var o = {}
  cam.forEach((c, n) => { if (!c.h) return; var q = vrMuestras(c.p, 16); for (var i = 0; i < q.length - 1; i++) { var a = q[i], b = q[i + 1], m = mas && c.t < 2 ? mas : 5, s = [n, i, a[0], a[1], b[0], b[1], c.h[i], c.h[i + 1] === undefined ? c.h[i] : c.h[i + 1]]
    for (var x = Math.floor((Math.min(a[0], b[0]) - m) / 16); x <= Math.floor((Math.max(a[0], b[0]) + m) / 16); x++) for (var z = Math.floor((Math.min(a[1], b[1]) - m) / 16); z <= Math.floor((Math.max(a[1], b[1]) + m) / 16); z++) (o[x + ',' + z] = o[x + ',' + z] || []).push(s) } })
  return o
}
// los bloques de una línea dentro de un chunk, unidos por los lados y no por las puntas: [x, z, recorrido, dirección en x, dirección en z]
function vrLinea(tr, cx, cz) {
  var o = [], ya = {}, pon = (x, z, s, dx, dz) => { var k = x + ',' + z; if (Math.floor(x / 16) != cx || Math.floor(z / 16) != cz || ya[k]) return; ya[k] = 1; o.push([x, z, s, dx, dz]) }
  tr.forEach(s => { var dx = s[4] - s[2], dz = s[5] - s[3], n = Math.max(Math.abs(dx), Math.abs(dz)), i, x, z, ax = s[2], az = s[3]; for (i = 0; i <= n; i++) { x = Math.round(s[2] + dx * i / (n || 1)); z = Math.round(s[3] + dz * i / (n || 1)); if (x != ax && z != az) pon(x, az, s[1] * 16 + i, dx, dz); pon(x, z, s[1] * 16 + i, dx, dz); ax = x; az = z } })
  return o
}
// el camino más importante que pisa (x, z): [tipo, distancia al eje, altura, recorrido, y desde el eje hasta ahí en x y en z] o null
function vrColumna(tr, tipos, x, z, mas) {
  var r = null, i, s, dx, dz, L, t, d, ti
  for (i = 0; i < tr.length; i++) { s = tr[i]; ti = tipos[s[0]]; dx = s[4] - s[2]; dz = s[5] - s[3]; L = dx * dx + dz * dz || 1; t = Math.max(0, Math.min(1, ((x - s[2]) * dx + (z - s[3]) * dz) / L)); dx = x - s[2] - dx * t; dz = z - s[3] - dz * t; d = Math.sqrt(dx * dx + dz * dz)
    if (mas ? ti < 2 && d <= VR_ANCHO[ti] + mas && (!r || d - VR_ANCHO[ti] < r[1] - VR_ANCHO[r[0]]) : d <= VR_PUENTE[ti] && (!r || ti < r[0] || (ti == r[0] && d < r[1]))) r = [ti, d, s[6] + (s[7] - s[6]) * t, (s[1] + t) * 16, dx, dz] }
  return r
}
// dónde cruza un camino los bloques del eje de la vía: { bloque: altura de la calzada en el medio del cruce }. Si el camino va a lo largo de la vía no es un cruce
function vrCruces(l) {
  var ix = vrIndice(VD.r.caminos), ti = VD.r.caminos.map(c => c.t), o = {}, de = -1, y = [], i, k, c, m, j, ca = {}; vdViaCalles().forEach(q => { ca[q[0] + ',' + q[1]] = q[3] ? vnPiso(q[2]) + 1 : null })
  for (i = 0; i <= l.length; i++) {
    m = null; var cu = i < l.length ? ca[Math.floor(l[i][0] / 16) + ',' + Math.floor(l[i][1] / 16)] : null      // en una ciudad la ruta no se construye: lo que se cruza es la calle
    if (i < l.length && cu === undefined && ix[Math.floor(l[i][0] / 16) + ',' + Math.floor(l[i][1] / 16)]) for (k = -2; k <= 2; k += 2) { c = ix[Math.floor((l[i][0] + k * l[i][3]) / 16) + ',' + Math.floor((l[i][1] + k * l[i][2]) / 16)]; c = c && vrColumna(c, ti, l[i][0] + k * l[i][3], l[i][1] + k * l[i][2]); if (c && c[1] <= VR_ANCHO[c[0]]) m = c }
    if (cu) m = [0, 0, cu]
    if (m) { if (de < 0) de = i; y.push(Math.round(m[2]) - 1); continue }
    if (de >= 0 && y.length <= 24) for (j = de; j < i; j++) o[j] = y[y.length >> 1]
    de = -1; y = []
  }
  return o
}
function vrPrepara() {
  if (!VD.r) return
  VR.caja = VD.r.sobre ? vrCaja(VD.r.sobre.cortado, VD.r.caminos, VD.r.pueblos.haven) : null
  VR.cerca = vrIndice(VD.r.caminos, VR_ORILLA + 5); VR.valla = VD.r.sobre ? vrIndice([{ p: VD.r.sobre.cordon, h: [] }]) : {}; for (var kv in VR.valla) if (!VR.cerca[kv]) VR.cerca[kv] = []
  vrVia(VD.r.via, VD.r.larkin); [VR.via, VR.corr].forEach(o => { for (var kv in o) if (!VR.cerca[kv]) VR.cerca[kv] = [] })
  vrCalles(); VR.tipos = VD.r.caminos.map(c => c.t); VR.hechas = {}; VR.cola = []; VR.obras = []; VR.curso = {}; VR.tarea = null
  var s = vrLeeHechas(Utils.server.persistentData); if (s) s.split(';').forEach(k => { VR.hechas[k] = 1 }); VR.hechos = s ? s.split(';').length : 0
}
// los chunks hechos, en partes: un texto guardado no puede pasar de 65.535 letras, y con las calles de las cinco ciudades se llega
function vrGuardaHechas(pd, s) { var l = vcParte(s, 30000); pd.putInt('apoc_ruta_n', l.length); l.forEach((q, i) => { pd.putString('apoc_ruta_' + i, q) }); pd.putString('apoc_ruta', '') }
// solo los que ya están: uno anotado mientras esperaba en la cola quedaba sin hacer para siempre si se cerraba el mundo antes de su turno
function vrTerminados() { var f = {}, o = [], k; VR.cola.forEach(e => { f[e[0]] = 1 }); if (VR.tarea) f[VR.k] = 1; for (k in VR.hechas) if (!f[k]) o.push(k); return o }
function vrLeeHechas(pd) { var s = String(pd.getString('apoc_ruta')), n = pd.getInt('apoc_ruta_n'), i; if (n > 0) { s = ''; for (i = 0; i < n; i++) s += String(pd.getString('apoc_ruta_' + i)) } return s }
// ---------- el suelo de cada región (a_valle_region.js) ----------
// las calles de los cinco pueblos, para gastarlas a su manera cuando alguien se acerca. Las piezas de Lost Cities son las mismas en todas las ciudades: lo propio de cada región se pone encima
function vrCalles() {
  VR.calle = {}; var ca, k, p, x, z, R = 26, q; try { ca = vdPerfil(Utils.server.overworld()).getStreetPlanner() } catch (e) { return } if (!ca) return
  for (k in VG_REGION) { p = VD.r.pueblos[k]; if (!p || !p.length) continue; for (x = -R; x <= R; x++) for (z = -R; z <= R; z++) { if (x * x + z * z > R * R) continue; q = [Math.floor(p[0] / 16) + x, Math.floor(p[1] / 16) + z]; if (String(ca.getRoadType(q[0], q[1])) == 'NONE') continue; q = q.join(','); VR.calle[q] = 1; if (!VR.cerca[q]) VR.cerca[q] = [] } }
  ;(VD.r.paso || []).forEach(p => { q = p.join(); VR.calle[q] = 1; if (!VR.cerca[q]) VR.cerca[q] = [] })   // las calles que se piden para la ruta
}
var VR_PISO = ['gray_concrete', 'smooth_stone', 'black_concrete', 'gravel']
function vrGasta(lv, cx, cz, nivel) {
  var i = 0, y = vnPiso(nivel), piso = VR_PISO.map(b => vrBloque('minecraft:' + b)), borde = (x, z) => { var a = x & 15, b = z & 15; return a < 5 || a > 10 || b < 5 || b > 10 }
  return () => {
    for (var m = 0; m < 24 && i < 256; m++, i++) { var x = cx * 16 + (i & 15), z = cz * 16 + (i >> 4), b = vgSuelo(vgCual(VD.r.pueblos, x, z), x, z, borde(x, z)), p, h; if (!b) continue; p = new VR_Pos(x, y, z); h = lv.getBlockState(p); if (!piso.some(q => q == h)) continue; p = new VR_Pos(x, y + 1, z); if (lv.getBlockState(p).isAir()) lv.setBlock(p, vrBloque('apocalypse:' + b), 18) }
    return i >= 256
  }
}
// Las rampas de calle, otra vez enteras. Después de ponerlas, el paso de ruinas de Lost Cities las corta a la altura que le toca al azar y la calle termina en un muro de seis bloques.
// Se rellena lo vacío, los hierros que deja la ruina y los árboles que el terreno plantó encima; una rampa entera no cambia. sigue: lo que se hace después en ese chunk
var VR_RAMPA = { calle: 'minecraft:gray_concrete', losa: 'tfmg:asphalt_slab', borde: 'minecraft:smooth_stone_slab[type=double]', borde_losa: 'minecraft:smooth_stone_slab', muro: 'minecraft:stone_bricks', reja: 'minecraft:iron_bars' }
// un árbol del bioma: tronco, hojas y lo que cuelga. Las hojas puestas a mano (persistent) son un seto y quedan
function vrArbol(h) { return /:(?!stripped_)\w+_(log|leaves)$|:(vine|bee_nest|mushroom_stem|(red|brown)_mushroom_block)$/.test(String(h.getBlock().getId())) && String(h).indexOf('persistent=true') < 0 }
function vrRampa(lv, cx, cz, ci, sigue) {
  var lado = null, l, i = 0, y, reja = []; try { lado = ci.getStreetSlopeDirection() } catch (e) { if (!VR.sinRampa) { VR.sinRampa = 1; console.error('ruta sin rampas: ' + e) } }
  if (!lado) return sigue
  l = vnCuna(String(lado)); y = vnPiso(Number(ci.getCityLevel()))
  var alto = {}, col = [], ancho = String(lado).charAt(0) == 'X' ? 1 : 0, a, b, n = 0, m, q, v, k, g, z; l.forEach(c => { alto[c[0] + ',' + c[1]] = Math.max(alto[c[0] + ',' + c[1]] || 0, c[2]) })
  for (a = 0; a < 16; a++) for (b = 3; b <= 12; b++) col.push(ancho ? [a, b] : [b, a])
  return () => {
    for (m = 0; m < 40 && i < l.length; m++, i++) { var c = l[i], h, p = new VR_Pos(cx * 16 + c[0], y + c[2], cz * 16 + c[1]); h = lv.getBlockState(p); var ar = vrArbol(h); if (!ar && !h.canBeReplaced() && (c[3] == 'reja' || String(h.getBlock().getId()) != 'minecraft:iron_bars')) continue; lv.setBlock(p, vrBloque(VR_RAMPA[c[3]]), ar ? 3 : 18); if (c[3] == 'reja') reja.push(p) }
    if (i < l.length) return false
    // y el paso libre por encima: cuatro bloques, o el tronco entero. Avisa a los vecinos: así el resto de la copa se seca sola
    for (m = 0; m < 12 && n < col.length; m++, n++) {
      q = col[n]; v = y + (alto[q[0] + ',' + q[1]] || 0) + 1; for (k = 0; k < 30; k++) { z = new VR_Pos(cx * 16 + q[0], v + k, cz * 16 + q[1]); g = lv.getBlockState(z); a = vrArbol(g); if (k >= 4 && !(a && /_log$/.test(String(g.getBlock().getId())))) break; if (a) lv.setBlock(z, vrBloque('minecraft:air'), 3) }
    }
    if (n < col.length) return false
    if (reja.length) { vrUne(lv, reja); reja = [] }
    return sigue()
  }
}
// hojas, charcos y papeles sobre la ruta. Son bloques de ambiente-mundo: si no están instalados, la ruta va sin ellos
function vrEncima(lv, x, y, z, reg, borde) {
  if (VR.sinHojas) return; var o = vgEncima(reg, x, z, borde), p; if (!o) { o = vgSuelo(reg, x, z, borde); if (!o) return; o = 'apocalypse:' + o }
  try { o = vrBloque(o) } catch (e) { VR.sinHojas = 1; console.warn('[Apocalypse] ruta sin hojas ni charcos: ' + e); return }
  p = new VR_Pos(x, y, z); if (lv.getBlockState(p).isAir()) lv.setBlock(p, o, 18)
}
// 'minecraft:gravel', o '@baranda[facing=north]': el objeto con nombre de a_objetos.js y cómo va puesto
function vrBloque(id) {
  VR.b = VR.b || {}; if (VR.b[id]) return VR.b[id]
  var q = id, i = id.indexOf('['); if (id.charAt(0) == '@') { q = APO_OBJETOS[id.slice(1, i < 0 ? id.length : i)]; if (!q) throw new Error('objeto sin nombre: ' + id); if (i > 0) q += id.slice(i) }
  return VR.b[id] = q.indexOf('[') < 0 ? Block.getBlock(q).defaultBlockState() : VR_Lee.parseForBlock(VR_Reg.BLOCK.asLookup(), q, false).blockState()
}
// ---------- la vía ----------
// VR.via: por chunk, los bloques del eje que tiene cerca, [x, z, altura del balasto, recorrido, forma de la vía o null, dx, dz, recto, media losa]. VR.une: por bloque de vía, las curvas y rampas que empiezan o terminan ahí. VR.corr: los chunks de Larkin por donde pasa; 1 campo, 2 calle o avenida que cruza, 3 la punta de la pieza de arte-edificios
function vrVia(via, k) {
  VR.via = {}; VR.corr = {}; VR.une = {}; VR.corrN = {}; if (via && via.calles) via.calles.forEach(q => { VR.corr[q[0] + ',' + q[1]] = q[3] ? 2 : 1; VR.corrN[q[0] + ',' + q[1]] = vnPiso(q[2]) })   // las manzanas de otra ciudad que cruza, cada una a su altura
  var mete = (l, ys) => { var tr = ys.rampas ? vvTramos(l, ys) : [], fo = vvForma(l, tr), lo = ys.losa || {}; tr.forEach(t => { var u = t.map(i => [l[i][0], ys[i] + 1, l[i][1], l[i][2], l[i][3], fo[i]]); u.forEach(e => { var q = e[0] + ',' + e[2]; (VR.une[q] = VR.une[q] || []).push(u) }) }); l.forEach((c, i) => { var e = [c[0], c[1], ys[i], i, fo[i], c[2], c[3], c[4], lo[i]], ya = {}, a, b, q; for (a = -3; a <= 3; a += 3) for (b = -3; b <= 3; b += 3) { q = Math.floor((c[0] + a) / 16) + ',' + Math.floor((c[1] + b) / 16); if (!ya[q]) { ya[q] = 1; (VR.via[q] = VR.via[q] || []).push(e) } } }) }
  if (via && via.h) { var l = vvCeldas(via.p); mete(l, vvAlturas(l, via.h, vrCruces(l))) }
  if (!k || !k.v || k.via === null || k.via === undefined || !k.m.some(m => m[3] == 'via')) return
  var y = vnPiso(k.via), x, z, t; for (x = -11; x <= -9; x++) for (z = -16; z <= 16; z++) if (z % 8 == 0 || Math.abs(z) > 11) VR.corr[(k.c[0] + x) + ',' + (k.c[1] + z)] = z % 4 == 0 ? 2 : 1
  if (via) for (x = -10; x <= -9; x++) VR.corr[(k.c[0] + x) + ',' + (k.c[1] + 11 * via.s)] = 3   // la punta de la pieza termina con 10 bloques sin riel: por donde sale el tren se completan
  for (z = -8; z <= 8; z += 8) VV_X.forEach(u => { t = vvCeldas([[(k.c[0] - 11) * 16 + u, (k.c[1] + z) * 16], [(k.c[0] - 11) * 16 + u, (k.c[1] + z) * 16 + 15]]); mete(t, t.map(() => y)) })
  VR.corrY = y
}
// qué toca de la vía en (x, z): [bloque del eje, distancia con signo: a la derecha del recorrido es positiva] o null
function vrViaEn(l, x, z) {
  var i, d, m = 6.3, r = null; for (i = 0; i < l.length; i++) { d = (l[i][0] - x) * (l[i][0] - x) + (l[i][1] - z) * (l[i][1] - z); if (d < m) { m = d; r = l[i] } }
  if (!r) return null; d = Math.round(Math.sqrt(m)); if (d > 2) return null; return [r, (x - r[0]) * -r[6] + (z - r[1]) * r[5] < 0 ? -d : d]
}
// una columna de la vía. cruza: el bloque del camino que pasa por ahí, o null. Devuelve el riel para ponerlo al final, cuando ya está todo el apoyo
function vrViaPone(lv, v, x, z, ys, agua, cruza, techo) {
  var e = v[0], d = Math.abs(v[1]), y = e[2], h, a = Math.abs((x * 73856093) ^ (z * 19349663)) % 100, puente = !cruza && (agua || ys < y - 5), p = (h) => new VR_Pos(x, h, z), b
  for (h = Math.min(Math.max(ys, techo || 0), y + 14); h > y; h--) if (!lv.getBlockState(p(h)).isAir()) lv.setBlock(p(h), vrBloque('minecraft:air'), 18)
  if (puente) { b = 'minecraft:light_gray_concrete'; if (e[3] % 16 < 2 && d < 2) for (h = y - 1; h > Math.max(ys - 3, y - 40); h--) lv.setBlock(p(h), vrBloque(b), 18) }
  else {
    for (h = Math.max(ys, y - 5); h < y; h++) lv.setBlock(p(h), vrBloque('minecraft:coarse_dirt'), 18)
    b = cruza || (d == 2 && a < 30 ? 'minecraft:coarse_dirt' : a < 55 ? 'minecraft:gravel' : a < 72 ? 'minecraft:andesite' : 'minecraft:cobblestone')
  }
  lv.setBlock(p(y), vrBloque(b), 18); if (e[8]) lv.setBlock(p(y + 1), vrBloque(cruza || puente ? 'minecraft:smooth_stone_slab' : a < 60 ? 'minecraft:andesite_slab' : 'minecraft:cobblestone_slab'), 18)
  return e[0] == x && e[1] == z && e[4] ? [p(y + 1), 'create:track[shape=' + e[4] + ']', x + ',' + z] : null
}
// las vías de un chunk, y las curvas y rampas que ya tienen sus dos puntas puestas: si falta una, Create borra el tramo. La otra punta puede estar en un chunk que todavía no se construyó; cuando le toque, vuelve a pasar por acá
function vrRieles(lv, rieles) {
  rieles.forEach(r => { lv.setBlock(r[0], vrBloque(r[1]), 18) })
  var va = []; rieles.forEach(r => { (VR.une[r[2]] || []).forEach(u => {
    var hay = e => { var k = Math.floor(e[0] / 16) + ',' + Math.floor(e[2] / 16); return !!VR.hechas[k] && String(lv.getBlockState(new VR_Pos(e[0], e[1], e[2])).toString()).indexOf('create:track') >= 0 }
    if (va.indexOf(u) >= 0) return; va.push(u); if (hay(u[0]) && hay(u[1])) u.forEach((e, i) => { lv.getServer().runCommandSilent('setblock ' + e.slice(0, 3).join(' ') + ' create:track[shape=' + e[5] + ',turn=true]' + vvUnion(u[0], u[1], i)) })
  }) })
}
// un chunk de Larkin por donde pasa la vía: en el campo, pasto crecido; en una calle o avenida solo se toca la franja de los rieles. Si la vía pasa mucho más arriba o más abajo que la calle no es un cruce: va en puente o en zanja
function vrCorredor(lv, k, cx, cz) {
  var i = 0, l = VR.via[k] || [], campo = VR.corr[k] == 1, y = VR.corrN[k] === undefined ? VR.corrY : VR.corrN[k], rieles = []
  return () => {
    for (var m = 0; m < 8 && i < 256; m++, i++) {
      var x = cx * 16 + (i & 15), z = cz * 16 + (i >> 4), v = vrViaEn(l, x, z), a = Math.abs((x * 73856093) ^ (z * 19349663)) % 100, h, ys, r; if (!v && !campo) { m -= 0.8; continue }
      ys = Number(lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z)) - 1
      if (v) { r = vrViaPone(lv, v, x, z, y - 1, false, VR.corr[k] == 2 && Math.abs(v[0][2] - y) < 2 ? 'minecraft:gray_concrete' : null, ys); if (r) rieles.push(r); continue }
      for (h = Math.min(ys, y + 24); h > y; h--) if (!lv.getBlockState(new VR_Pos(x, h, z)).isAir()) lv.setBlock(new VR_Pos(x, h, z), vrBloque('minecraft:air'), 18)
      lv.setBlock(new VR_Pos(x, y, z), vrBloque(a < 62 ? 'minecraft:grass_block' : a < 84 ? 'minecraft:coarse_dirt' : 'minecraft:podzol'), 18); if (a % 9 < 2) lv.setBlock(new VR_Pos(x, y + 1, z), vrBloque(a % 9 ? 'minecraft:grass' : 'minecraft:dead_bush'), 18)
    }
    if (i < 256) return false
    vrRieles(lv, rieles); return true
  }
}
// la caja del puente cortado, con el papel de quien vivía al lado (notas_lugares.js): [x, z, giro], a nueve bloques del corte por el lado de Larkin, entre la barrera y el borde roto. null si el mundo no tiene ese puente
var VR_CAJA = 9
function vrCaja(co, cam, casa) {
  if (!co) return null
  var me = null, nota = 1e9
  cam.forEach(c => {
    if (!c.t) return
    var p = vrMuestras(c.p, 16)                                    // la misma línea con que se construye la calzada (vrIndice): en una esquina la del papel pasa por otro lado
    for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.sqrt(dx * dx + dz * dz), t, d; if (!L) continue
      t = Math.max(0, Math.min(1, ((co[0] - a[0]) * dx + (co[1] - a[1]) * dz) / (L * L))); d = Math.pow(a[0] + dx * t - co[0], 2) + Math.pow(a[1] + dz * t - co[1], 2)
      if (d < nota) { nota = d; me = [p, i, a[0] + dx * t, a[1] + dz * t] } }
  })
  if (!me || nota > 64) return null
  var anda = s => {                                                // camina por la línea hasta quedar a VR_CAJA del corte: el camino puede doblar
    var p = me[0], i = s > 0 ? me[1] : me[1] - 1, x = me[2], z = me[3], k, dx, dz, L
    for (k = 0; k < 80 && p[i]; k++) { dx = p[i][0] - x; dz = p[i][1] - z; L = Math.sqrt(dx * dx + dz * dz); if (L < 0.5) { i += s; continue }
      x += dx / L * 0.5; z += dz / L * 0.5; if (Math.sqrt((x - co[0]) * (x - co[0]) + (z - co[1]) * (z - co[1])) >= VR_CAJA) return [Math.round(x - dz / L * 0.7), Math.round(z + dx / L * 0.7), Math.abs(dx) > Math.abs(dz) ? 'north' : 'east'] }
    return null
  }
  var l = [anda(1), anda(-1)].filter(q => q), lejos = q => Math.pow(q[0] - casa[0], 2) + Math.pow(q[1] - casa[1], 2)
  return !l.length ? null : l.length > 1 && lejos(l[1]) < lejos(l[0]) ? l[1] : l[0]
}
// ---------- la orilla ----------
var VR_ORILLA = 8, VR_SUELOS = ['grass_block', 'dirt', 'coarse_dirt', 'podzol', 'sand', 'gravel', 'moss_block', 'mud', 'rooted_dirt', 'stone', 'red_sand', 'snow_block'], VR_ALTAS = { tall_grass: 1, large_fern: 1 }, VR_HOR = ['north', 'east', 'south', 'west']
function vrSuelo(lv, x, z, ref) {                                 // la altura del suelo natural en esa columna, o null: agua, tronco, algo construido o muy lejos de la altura de la ruta
  var y = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z)) - 1, s; if (Math.abs(y - ref) > 6) return null; s = lv.getBlockState(new VR_Pos(x, y, z)); if (!VR.suelos) VR.suelos = VR_SUELOS.map(b => vrBloque('minecraft:' + b)); return VR.suelos.some(q => q == s) ? y : null
}
function vrOrilla(lv, x, z, c) {
  var reg = vgCual(VD.r.pueblos, x, z), o = VG_ORILLA[reg], d = c[1] - VR_ANCHO[c[0]], y = vrSuelo(lv, x, z, c[2]), b, p, arriba, q; if (y === null) return
  p = new VR_Pos(x, y + 1, z); arriba = lv.getBlockState(p); if (!arriba.getFluidState().isEmpty()) return
  b = vgTierra(reg, x, z, d); if (b) lv.setBlock(new VR_Pos(x, y, z), vrBloque('minecraft:' + b), 18)
  // setos sin podar: una línea a cinco bloques, con huecos; a la altura de la cintura o de la cara
  if (o.fila == 'seto' && d > 4.6 && d <= 6 && vgRuido(x, z, 11, 127) > 0.33) { for (q = 1; q <= (vgRuido(x, z, 5, 131) > 0.5 ? 2 : 1); q++) lv.setBlock(new VR_Pos(x, y + q, z), vrBloque('minecraft:azalea_leaves[persistent=true]'), 18); return }
  b = b && /gravel|tuff|sand|powder|deepslate/.test(b) ? (vgAzar(x, z, 137) < 0.04 && b != 'gravel' && b != 'tuff' && b != 'cobbled_deepslate' && b != 'black_concrete_powder' ? 'dead_bush' : null) : vgPlanta(reg, x, z, d)   // en la piedra y en la arena no crece pasto
  if (VR_ALTAS[b]) { q = new VR_Pos(x, y + 2, z); if (!lv.getBlockState(q).isAir()) b = 'grass'; else { lv.setBlock(p, vrBloque('minecraft:' + b + '[half=lower]'), 18); lv.setBlock(q, vrBloque('minecraft:' + b + '[half=upper]'), 18); return } }
  if (!b && o.mancha && vgRuido(x, z, 4.2, 139) > 0.72) { try { lv.setBlock(p, vrBloque('apocalypse:ground_' + o.mancha + (vgRuido(x, z, 4.2, 139) > 0.8 ? '' : '_thin')), 18) } catch (e) {} return }
  lv.setBlock(p, vrBloque(b ? 'minecraft:' + b : 'minecraft:air'), 18)
}
// un objeto de varias partes, girado. Solo si entra entero en el aire
function vrObjeto(lv, id, x, y, z, giro) {
  var l = APO_PARTES[id], q = l.map(e => { var a = e[0], c = e[2], g, t; for (g = 0; g < giro; g++) { t = a; a = -c; c = t } return [new VR_Pos(x + a, y + e[1], z + c), e] }), i, p; if (VR.sinCosas) return false
  for (i = 0; i < q.length; i++) { p = q[i][0]; if (!lv.hasChunk(Math.floor(p.getX() / 16), Math.floor(p.getZ() / 16))) return false; if (q[i][1][1] > 0 && !lv.getBlockState(p).isAir()) return false }
  try { q = q.filter(e => e[1][1] >= 0).map(e => [e[0], vrBloque('apocalypse:' + e[1][3] + '[facing=' + VR_HOR[giro] + (e[1][4] >= 0 ? ',part=' + e[1][4] : '') + ']')]) } catch (e) { VR.sinCosas = 1; console.warn('[Apocalypse] road side objects missing: ' + e); return false }
  q.forEach(e => { lv.setBlock(e[0], e[1], 18) }); return true
}
// lo que va de a uno: el objeto de la región y, si tiene, la fila de frutales o de tocones. Cada tramo lo pone el chunk donde cae
function vrCosas(lv, cx, cz, tr) {
  tr.forEach(s => {
    if (VR.tipos[s[0]] > 1) return; var dx = s[4] - s[2], dz = s[5] - s[3], L = Math.sqrt(dx * dx + dz * dz), lado, u; if (L < 8) return
    var en = (t, d) => [Math.round(s[2] + dx * t - dz / L * d), Math.round(s[3] + dz * t + dx / L * d)], mio = p => Math.floor(p[0] / 16) == cx && Math.floor(p[1] / 16) == cz, an = VR_ANCHO[VR.tipos[s[0]]], limpio = p => !vrColumna(tr, VR.tipos, p[0], p[1]) && !(VR.via[cx + ',' + cz] && vrViaEn(VR.via[cx + ',' + cz], p[0], p[1]))
    for (lado = -1; lado <= 1; lado += 2) {
      var p = en(0.5, lado * (an + 4)), reg = vgCual(VD.r.pueblos, p[0], p[1]), o = VG_ORILLA[reg], y, c = vgCosa(reg, s[0], s[1], lado), f
      if (c) { p = en(c[1], lado * (an + c[2])); if (mio(p) && limpio(p)) { y = vrSuelo(lv, p[0], p[1], s[6]); if (y !== null && !vrColumna(tr, VR.tipos, p[0], p[1])) vrObjeto(lv, c[0], p[0], y + 1, p[1], /sign/.test(c[0]) ? (Math.abs(dx) > Math.abs(dz) ? (dx * lado > 0 ? 3 : 1) : dz * lado > 0 ? 0 : 2) : c[3]) } }
      if (o.fila != 'frutal' && o.fila != 'tocon') continue
      for (u = 0.25; u < 1; u += 0.5) {
        if (o.fila == 'frutal' && u > 0.5) continue; f = en(u + (lado > 0 ? 0.4 : 0), lado * (an + 6.2 + vgAzar(s[1], s[0], 163 + lado))); if (!mio(f) || !limpio(f) || vgRuido(f[0], f[1], 60, 149) < 0.45 || vgAzar(f[0], f[1], 151) < 0.2) continue; y = vrSuelo(lv, f[0], f[1], s[6]); if (y === null) continue
        if (o.fila == 'tocon') { if (vgAzar(f[0], f[1], 157) < 0.6) lv.setBlock(new VR_Pos(f[0], y + 1, f[1]), vrBloque('minecraft:spruce_log'), 18) } else vrFrutal(lv, f[0], y + 1, f[1])
      }
    }
  })
}
// un frutal bajo y sin podar: tronco de tres, copa de tres de ancho
function vrFrutal(lv, x, y, z) {
  var a, b, h, p; if (!lv.hasChunk(Math.floor((x - 1) / 16), Math.floor((z - 1) / 16)) || !lv.hasChunk(Math.floor((x + 1) / 16), Math.floor((z + 1) / 16))) return; for (h = 0; h < 5; h++) if (h && !lv.getBlockState(new VR_Pos(x, y + h, z)).isAir()) return
  for (h = 2; h <= 4; h++) for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) { if (h == 4 && a && b) continue; if (a && b && vgAzar(x + a, z + b, 161 + h) < 0.35) continue; p = new VR_Pos(x + a, y + h, z + b); if (lv.getBlockState(p).isAir()) lv.setBlock(p, vrBloque('minecraft:oak_leaves[persistent=true]'), 18) }
  for (h = 0; h < 3; h++) lv.setBlock(new VR_Pos(x, y + h, z), vrBloque('minecraft:oak_log'), 18)
}
function vrFirme(lv, x, y, z) { var q = lv.getBlockState(new VR_Pos(x, y, z)); return !q.isAir() && q.getFluidState().isEmpty() }
// Donde hay una aldea u otra estructura que Lost Cities esquiva, el terreno quedó natural. Lost Cities solo lo sabe mientras genera: al reabrir el mundo contesta "ciudad", y la ruta que esperaba en la cola quedaba sin hacer
var VR_AV = { conf: null, aldea: null }
function vrAldea(lv, cx, cz) {
  var es = lv.registryAccess().registryOrThrow(VD_Regs.STRUCTURE), si = false
  if (!VR_AV.conf) VR_AV.conf = Java.loadClass('mcjty.lostcities.setup.Config')
  if (!VR_AV.aldea) { VR_AV.aldea = {}; es.getTagOrEmpty(Java.loadClass('net.minecraft.tags.StructureTags').VILLAGE).forEach(h => { VR_AV.aldea[String(es.getKey(h.value()))] = 1 }) }
  lv.getChunk(cx, cz).getAllReferences().forEach((e, l) => { if (si || l.isEmpty()) return; var id = es.getKey(e); if (VR_AV.aldea[String(id)] || VR_AV.conf.isAvoidedStructure(id)) si = true })
  return si
}
function vrChunk(lv, k) {
  var q = k.split(','), cx = Number(q[0]), cz = Number(q[1]), tr = VR.cerca[k], inf = VD_LC.lostCitiesImp.getLostInfo(lv), i = 0, aire = vrBloque('minecraft:air'), via = VR.via[k] || [], rieles = []
  if (VR.corr[k]) return Number(lv.getChunk(cx, cz).getInhabitedTime()) > 24000 ? null : vrCorredor(lv, k, cx, cz)   // Larkin es donde empieza la partida: hay que darle más tiempo
  var ci = inf ? inf.getChunkInfo(cx, cz) : null; if (ci && ci.isCity() && !(tr.length && vrAldea(lv, cx, cz))) return VR.calle[k] && Number(lv.getChunk(cx, cz).getInhabitedTime()) <= 24000 ? vrRampa(lv, cx, cz, ci, vrGasta(lv, cx, cz, Number(ci.getCityLevel()))) : null   // dentro de la ciudad ya hay calles: solo se gastan
  if (!tr.length && !via.length && !VR.valla[k]) return null
  if (Number(lv.getChunk(cx, cz).getInhabitedTime()) > 2400) return null
  return () => {
    for (var m = 0; m < 6 && i < 256; m++, i++) {
      var x = cx * 16 + (i & 15), z = cz * 16 + (i >> 4), c = vrColumna(tr, VR.tipos, x, z), v = via.length ? vrViaEn(via, x, z) : null, ri; if (c && c[1] > VR_ANCHO[c[0]] && v) c = null; if (!c && !v) { c = vrColumna(tr, VR.tipos, x, z, VR_ORILLA); if (c) { vrOrilla(lv, x, z, c); m -= 0.5 } else m -= 0.8; continue }
      if (v) { var yv = lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z) - 1, av = !lv.getBlockState(new VR_Pos(x, yv, z)).getFluidState().isEmpty(); ri = vrViaPone(lv, v, x, z, av ? lv.getHeight(VR_Tipo.OCEAN_FLOOR, x, z) - 1 : yv, av, c ? 'minecraft:gray_concrete' : null, yv); if (ri) rieles.push(ri); continue }
      var y = Math.round(c[2]) - 1, ys = lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z) - 1, a = Math.abs((x * 73856093) ^ (z * 19349663)) % 100, b, h, agua = !lv.getBlockState(new VR_Pos(x, ys, z)).getFluidState().isEmpty(), puente = agua || ys < y - 5
      if (agua) { y = Math.max(y, ys + 1); ys = lv.getHeight(VR_Tipo.OCEAN_FLOOR, x, z) - 1 }   // sobre agua siempre es puente, con pilares hasta el fondo: rellenar cortaba el río
      if (!puente && c[1] > VR_ANCHO[c[0]]) continue
      var co = puente && c[0] && VD.r.sobre ? VD.r.sobre.cortado : null, dc = co ? Math.sqrt((x - co[0]) * (x - co[0]) + (z - co[1]) * (z - co[1])) : 99   // el puente cortado: sin calzada en el medio, con el borde roto y pedazos en el fondo
      if (dc < VR_CORTE + a % 3) { if (a < 24) lv.setBlock(new VR_Pos(x, ys + 1, z), vrBloque(c[0] == 2 ? 'minecraft:spruce_planks' : 'minecraft:light_gray_concrete'), 18); continue }
      b = c[0] == 2 ? (a < 45 ? 'coarse_dirt' : a < 75 ? 'gravel' : 'dirt_path') : c[1] > VR_ANCHO[c[0]] - 1.2 ? (a < 70 ? 'gravel' : 'coarse_dirt') : c[0] == 0 && c[1] < 0.55 && c[3] % 8 < 4.5 && a < 82 ? 'yellow_terracotta' : a < 5 ? 'gravel' : 'gray_concrete'
      if (b == 'gravel' && (puente || (ys >= y && !vrFirme(lv, x, y - 1, z)))) b = 'gray_concrete'   // la grava sin nada debajo se cae y deja un agujero en la calzada; con ys < y se rellena más abajo
      for (h = Math.min(ys, y + 9); h > y; h--) if (!lv.getBlockState(new VR_Pos(x, h, z)).isAir()) lv.setBlock(new VR_Pos(x, h, z), aire, 18)
      var bo = c[1] > VR_ANCHO[c[0]] - 2, reg = puente ? null : vgCual(VD.r.pueblos, x, z)
      if (puente) { if (c[0] == 2) b = 'spruce_planks'; if (c[1] > VR_PUENTE[c[0]] - 1.1) lv.setBlock(new VR_Pos(x, y + 1, z), vrBloque('@baranda[facing=' + (Math.abs(c[4]) >= Math.abs(c[5]) ? c[4] > 0 ? 'west' : 'east' : c[5] > 0 ? 'north' : 'south') + ']'), 3); if (c[3] % 16 < 1.6) for (h = y - 1; h > Math.max(ys - 3, y - 40); h--) lv.setBlock(new VR_Pos(x, h, z), vrBloque('minecraft:light_gray_concrete'), 18) }
      else for (h = Math.max(ys, y - 5); h < y; h++) lv.setBlock(new VR_Pos(x, h, z), vrBloque('minecraft:coarse_dirt'), 18)
      if (Math.floor(dc) == VR_CORTE + 6 && c[1] <= VR_PUENTE[c[0]] - 1.1) lv.setBlock(new VR_Pos(x, y + 1, z), vrBloque(a < 70 ? 'doomsday_decoration:isolationbarrier_1[facing=' + (Math.abs(x - co[0]) > Math.abs(z - co[1]) ? 'east' : 'north') + ']' : 'doomsday_decoration:trafficcone'), 18)   // y una barrera antes de llegar, de los dos lados
      lv.setBlock(new VR_Pos(x, y, z), vrBloque('minecraft:' + b), 18); if (reg) vrEncima(lv, x, y + 1, z, reg, bo)
      if (VR.caja && x == VR.caja[0] && z == VR.caja[1]) lv.setBlock(new VR_Pos(x, y + 1, z), vrBloque('doomsday_decoration:plasticbox[facing=' + VR.caja[2] + ']'), 18)
    }
    if (i < 256) return false
    vrRieles(lv, rieles); vrCosas(lv, cx, cz, tr); if (VR.valla[k]) vrValla(lv, k, tr); return true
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
    while ((VR.tarea || VR.cola.length || VR.obras.length) && (vdNanos() - t) / 1e6 < 5) {
      if (!VR.tarea && VR.obras.length) { VR.k = ''; VR.tarea = VR.obras.shift() }
      if (!VR.tarea) { VR.k = VR.cola.shift()[0]; VR.tarea = vrChunk(lv, VR.k); VR.hechos++; VR.sucio = true; if (!VR.tarea) continue }
      if (VR.tarea()) VR.tarea = null
    }
  } catch (e) { console.error('ruta: ' + e); VR.tarea = null }
  if (VR.n % 20 == 3 && VD.r) try { vrSobre(s, lv) } catch (e) { if (!VR.queja) { VR.queja = 1; console.error('puestos de la ruta: ' + e) } }
  if (VR.sucio && VR.n % 200 == 0) { VR.sucio = false; vrGuardaHechas(s.persistentData, vrTerminados().join(';')) }
})
if (typeof module !== 'undefined') module.exports = { vrMuestras: vrMuestras, vrPerfil: vrPerfil, vrIndice: vrIndice, vrLinea: vrLinea, vrColumna: vrColumna }
