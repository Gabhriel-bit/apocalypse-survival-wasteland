// priority: 46
// Qué hay alrededor de donde vive una persona: camas, sillas, cocina, puertas, ventanas, rincones. Se recorre a pie desde su sitio, casilla por casilla,
// así todo lo que se anota existe y se llega caminando. Sin nada de Minecraft adentro: los bloques entran por `L` (personas_cuerpo.js; en la prueba, un mundo guardado).
// Cada casilla pertenece a un cuarto: lo que se recorre sin cruzar una puerta. Un cuarto con cielo es "afuera". Con eso se sabe si, con las puertas
// cerradas, algo de afuera puede llegar hasta ella. Una pared rota junta los cuartos: esa casa no se puede cerrar, y la persona lo sabe.
global.LUGAR = { DIR: [[1, 0], [-1, 0], [0, 1], [0, -1]], TOPE: 1500, ALTO: 4, POR_TIPO: 10, memo: {} }
var LU = global.LUGAR
// por el nombre del bloque: sirve para los muebles de los mods, los del pack y los de Minecraft
LU.TIPOS = [
  ['cama', /_bed$|^doomsday_decoration:mat$/], ['silla', /^(?!.*:low_).*(chair|sofa|parkbenches|subwayseats|aircraftseat|:bench$)/], ['cocina', /electricoven|coffee_machine|:campfire|soul_campfire|furnace|smoker|stove|gascooker/],
  ['mesa', /table$|desk|_table|picnic_bench/], ['mostrador', /desk|counter/], ['despensa', /cabinet|fridge|shelf|drawer|barrel|:chest|lootr_chest|cupboard|lockers/], ['lampara', /candle|lamp/],
  ['ventana', /glass_pane|window|:glass$|stained_glass$|tinted_glass/], ['tendedero', /hangingclothes/], ['omnibus', /vehicle_collision|(^|_)bus(_|$)/],
  ['taller', /anvil|smithing|grindstone|blast_furnace|workbench|crafting_table|toolbox|stonecutter/], ['radio', /radio|speaker|oldtv|:crt|videorecorder|jukebox|note_block/], ['caja', /crate|carton|barrel|pallets/], ['archivo', /drawer|bookshelf|lectern|metalcabinet|filing/]
]
// altura del asiento en píxeles, con las medidas del paquete de recursos World, que achica los modelos del mod
LU.ASIENTO = { 'doomsday_decoration:chair': 7, 'doomsday_decoration:classroomchairs': 6.8, 'doomsday_decoration:wheelchair': 6.8, 'doomsday_decoration:foldingchair': 6.5, 'doomsday_decoration:plasticchair': 6.4, 'doomsday_decoration:bench': 6.4, 'doomsday_decoration:parkbenches': 5.9, 'doomsday_decoration:subwayseats': 5.3, 'doomsday_decoration:aircraftseat': 7.7, 'doomsday_decoration:office_chair': 8.4 }
LU.NO = /closestool|wrecked|broken|glassshards|medical_bed|desk_lamp$/
LU.FUERA = { taller: 1, caja: 1, silla: 1, tendedero: 1, omnibus: 1, huerta: 1, fila: 1, mesa: 1 }          // lo que también vale al aire libre
LU.OJO = { ventana: 1, lampara: 1, cocina: 1, tendedero: 1, despensa: 1, radio: 1, archivo: 1 }                  // lo que puede estar a la altura de los ojos
// nadie camina por encima de los muebles, aunque se pueda
LU.MUEBLE = /^doomsday_decoration:(?!.*(tiles|planking|brick|floor|road|concrete))|^apocalypse:(low_|searched_|wrecked_|waiting_)|_bed$|chest|barrel|_fence|_wall$/
LU.clase = id => { var l = LU.memo[id]; if (l) return l; l = LU.NO.test(id) ? [] : LU.TIPOS.filter(t => t[1].test(id)).map(t => t[0]); return LU.memo[id] = l }
// L.en(x, y, z) -> { id, libre: se puede estar ahí, piso: se puede pisar, puerta, lado: hacia dónde mira }. L.cielo(x, y, z): ve el cielo. L.suelo(id): 'huerta', 'fila' o nada
LU.nuevo = (x, y, z, R, L) => ({ x: x, y: y, z: z, R: R, L: L, b: {}, cel: {}, n: 0, cola: [], pend: [], reg: [], pu: {}, m: {}, sit: {}, rin: [], tec: [], lej: [], fin: false })
function lgB(C, x, y, z) { var k = x + ',' + y + ',' + z, b = C.b[k]; if (!b) { b = C.b[k] = C.L.en(x, y, z); b.duro = b.piso && !LU.MUEBLE.test(b.id) } return b }
function lgPisa(C, x, y, z) { return lgB(C, x, y, z).libre && lgB(C, x, y - 1, z).duro && lgB(C, x, y + 1, z).libre }
function lgMete(C, x, y, z, r) {
  var k = x + ',' + y + ',' + z; if (C.cel[k] || Math.abs(x - C.x) > C.R || Math.abs(z - C.z) > C.R || Math.abs(y - C.y) > LU.ALTO || C.n >= LU.TOPE) return
  var c = { x: x, y: y, z: z, r: r, cielo: !!C.L.cielo(x, y + 1, z) }; C.cel[k] = c; C.n++; C.cola.push(c); C.reg[r].n++; if (c.cielo) C.reg[r].cielo = true
}
function lgSitio(C, t, c, x, y, z, b) {
  var k = t + '@' + x + ',' + y + ',' + z; if (c.tapada || C.m[k] || c.cielo && !LU.FUERA[t]) return
  C.m[k] = 1; C.sit[t] = C.sit[t] || []; if (C.sit[t].length < LU.POR_TIPO * 5) C.sit[t].push({ id: k, tipo: t, x: c.x + 0.5, y: c.y, z: c.z + 0.5, bx: x, by: y, bz: z, r: c.r, cielo: c.cielo, lado: b.lado, bloque: b.id })
}
// una casilla: sus cuatro lados
function lgCasilla(C, c) {
  var i, d, x, z, y = c.y, b, a, k, p, tapa = [0, 0, 0, 0], vent = false, su
  su = C.L.suelo ? C.L.suelo(lgB(C, c.x, y - 1, c.z).id) : ''; if (su) lgSitio(C, su, c, c.x, y - 1, c.z, { id: su })
  for (i = 0; i < 4; i++) {
    d = LU.DIR[i]; x = c.x + d[0]; z = c.z + d[1]; b = lgB(C, x, y, z); a = lgB(C, x, y + 1, z)
    if (b.puerta) {
      k = x + ',' + y + ',' + z; p = C.pu[k]; if (!p) { p = C.pu[k] = { x: x, y: y, z: z, a: c.r, de: [c.x, y, c.z], b: -1, al: [x + d[0], y, z + d[1]] }; C.pend.push(p) }
      continue
    }
    if (b.libre && lgPisa(C, x, y, z)) { lgMete(C, x, y, z, c.r); continue }
    LU.clase(b.id).forEach(t => { lgSitio(C, t, c, x, y, z, b) })
    LU.clase(a.id).forEach(t => { if (LU.OJO[t]) lgSitio(C, t, c, x, y + 1, z, a); if (t == 'ventana') vent = true })
    if (b.libre && a.libre) { if (lgPisa(C, x, y - 1, z)) lgMete(C, x, y - 1, z, c.r); continue }
    tapa[i] = 1
    if (lgB(C, c.x, y + 2, c.z).libre && lgPisa(C, x, y + 1, z)) { tapa[i] = 0; lgMete(C, x, y + 1, z, c.r) }
  }
  if (c.tapada) return
  if (!c.cielo) { if ((tapa[0] || tapa[1]) && (tapa[2] || tapa[3]) && !vent) C.rin.push(c); if ((c.x * 3 + c.z * 5 + 1000) % 7 == 0) C.tec.push(c) } else if (Math.max(Math.abs(c.x - C.x), Math.abs(c.z - C.z)) >= Math.min(11, C.R * 0.75) && (c.x + c.z) % 5 == 0) C.lej.push(c)
}
// Avanza hasta que `basta()` diga que por ahora alcanza. true: terminó
LU.paso = (C, basta) => {
  var c, p, k, q, n = 0
  if (C.fin) return true
  if (!C.reg.length) { C.reg.push({ n: 0, cielo: false }); lgMete(C, C.x, C.y, C.z, 0); k = C.cel[C.x + ',' + C.y + ',' + C.z]; if (k && !lgPisa(C, C.x, C.y, C.z)) k.tapada = true }          // en su punto hay algo puesto (un farol): se recorre desde ahí, pero nadie se para ahí para usar nada
  while (true) {
    if (n++ % 2 == 1 && basta && basta()) return false
    if (C.i === undefined) C.i = 0
    if (C.i < C.cola.length) { c = C.cola[C.i++]; lgCasilla(C, c); continue }
    if (!C.pend.length) break
    p = C.pend.shift()
    // detrás de la puerta puede haber un escalón, para abajo o para arriba
    for (k = 0, q = p.al[1]; k < 3; k++) { p.al[1] = q + [0, -1, 1][k]; if (C.cel[p.al.join(',')] || lgPisa(C, p.al[0], p.al[1], p.al[2])) break; p.al[1] = q }
    k = p.al.join(','); q = C.cel[k]
    if (q) { p.b = q.r; continue }
    if (!lgPisa(C, p.al[0], p.al[1], p.al[2])) continue
    C.reg.push({ n: 0, cielo: false }); p.b = C.reg.length - 1; lgMete(C, p.al[0], p.al[1], p.al[2], p.b)
  }
  lgCierra(C); return true
}
function lgSep(l, n, s) { var o = []; l.forEach(c => { if (o.length < n && !o.some(q => Math.abs(q.x - c.x) + Math.abs(q.z - c.z) < s)) o.push(c) }); return o }
function lgDe(t, l) { return l.map(c => ({ id: t + '@' + c.x + ',' + c.y + ',' + c.z, tipo: t, x: c.x + 0.5, y: c.y, z: c.z + 0.5, r: c.r, cielo: c.cielo })) }
function lgCierra(C) {
  var k, p, en, S = C.sit
  C.puertas = []
  C.dentro = !C.reg[0].cielo      // su cuarto se puede cerrar: los aleros de la vereda no cuentan como casa
  if (C.dentro) for (k in S) if (!LU.FUERA[k]) S[k] = S[k].filter(s => !C.reg[s.r].cielo)
  for (k in S) S[k] = S[k].slice(0, LU.POR_TIPO)
  for (k in C.pu) { p = C.pu[k]; if (p.b < 0) { q = C.cel[p.al.join(',')]; if (q) p.b = q.r } p.sale = p.b >= 0 && p.b != p.a && !!C.reg[p.a].cielo != !!C.reg[p.b].cielo; C.puertas.push(p) }
  var q
  // la puerta que da afuera se atiende desde adentro
  S.puerta = C.puertas.filter(p => p.sale).map(p => { en = C.reg[p.a].cielo ? p.al : p.de; return { id: 'puerta@' + p.x + ',' + p.y + ',' + p.z, tipo: 'puerta', x: en[0] + 0.5, y: en[1], z: en[2] + 0.5, bx: p.x, by: p.y, bz: p.z, px: p.x, py: p.y, pz: p.z, r: C.reg[p.a].cielo ? p.b : p.a, cielo: false } })
  // para esconderse, el rincón más lejos de las puertas que dan afuera
  if (C.dentro) C.rin = C.rin.filter(c => !C.reg[c.r].cielo)
  C.rin.sort((a, b) => lgPuerta(C, b) - lgPuerta(C, a)); S.escondite = lgDe('escondite', lgSep(C.rin, 5, 3)); S.reparo = lgDe('reparo', lgSep(C.tec, 8, 3)); S.lejos = lgDe('lejos', lgSep(C.lej, 8, 5))
  C.techo = !C.cel[C.x + ',' + C.y + ',' + C.z] || !C.cel[C.x + ',' + C.y + ',' + C.z].cielo
  C.fin = true; C.b = {}; C.cola = C.pend = C.rin = C.tec = C.lej = []; C.m = {}      // la lista de bloques ya no hace falta
}
function lgPuerta(C, c) { var m = 99; C.puertas.forEach(p => { if (p.sale) m = Math.min(m, Math.abs(p.x - c.x) + Math.abs(p.z - c.z)) }); return m }
// en qué cuarto está ese punto; -1 si no se conoce
LU.cuarto = (C, x, y, z) => { var i, c, a = Math.floor(x), b = Math.floor(z), h = Math.floor(y + 0.2), l = [0, 1, -1]; for (i = 0; i < 3; i++) { c = C.cel[a + ',' + (h + l[i]) + ',' + b]; if (c) return c.r } return -1 }
LU.cielo = (C, x, y, z) => { var i, c, a = Math.floor(x), b = Math.floor(z), h = Math.floor(y + 0.2), l = [0, 1, -1]; for (i = 0; i < 3; i++) { c = C.cel[a + ',' + (h + l[i]) + ',' + b]; if (c) return c.cielo } return false }
// ¿hay puertas cerradas entre los dos? abierta(p): esa puerta está abierta ahora
LU.separado = (C, y, o, abierta) => {
  var a = LU.cuarto(C, y.x, y.y, y.z), b = LU.cuarto(C, o.x, o.y === undefined ? y.y : o.y, o.z), ya = {}, cola = [], i, r; if (a < 0) return false
  if (b >= 0) cola.push(b); else C.reg.forEach((q, i) => { if (q.cielo) cola.push(i) })
  for (i = 0; i < cola.length; i++) { r = cola[i]; if (r == a) return false; if (ya[r]) continue; ya[r] = 1; C.puertas.forEach(p => { if (p.b < 0 || (p.a != r && p.b != r) || !abierta(p)) return; cola.push(p.a == r ? p.b : p.a) }) }
  return true
}
