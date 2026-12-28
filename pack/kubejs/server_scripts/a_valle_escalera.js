// priority: 90
// Lost Cities pone los lugares de campo sobre un zócalo parejo: en una bajada el borde queda varios bloques por encima del suelo y no se entra a pie. Si es así, acá va una escalera desde el borde
// hasta el terreno, por donde salga más corta, mejor del lado sur, que es el frente de todas las piezas. El lugar no se mueve y el terreno de alrededor queda como está.
var VE = { PASO: 3, GRANDE: 200, MARGEN: 24, LARGO: 22, OTRO: 8, BAJA: 3.01, SUBE: 1.01, LADOS: [[0, 1, 'north'], [1, 0, 'west'], [-1, 0, 'east'], [0, -1, 'south']], Eje: null }   // LADOS: hacia dónde baja y hacia dónde mira el escalón; el primero es el frente

// los lugares: [clave, x, z, ancho, fondo] en bloques. Las piezas partidas (basural, granero) son un solo lugar
function veLugares(zonas) {
  var o = [], de = {}, suelto = {}; for (var k in VZ_PROPIAS) VZ_PROPIAS[k].forEach(q => { if (q[1] == 'campo') suelto[q[0]] = 1 })
  for (var z in zonas) zonas[z].m.forEach(q => {
    var p = VZ_PIEZAS[q[0]]; if (!p || p[1] != 'campo' && !suelto[p[0]]) return
    var n = p[0].replace(/^(valle_[a-z]+)_\d$/, '$1'), x = q[1] * 16, w = p[2] * 16, a = de[n]
    if (a && a[2] == q[2] * 16) { var fin = Math.max(a[1] + a[3], x + w); a[1] = Math.min(a[1], x); a[3] = fin - a[1]; return }
    a = [n, x, q[2] * 16, w, p[3] * 16]; de[n] = a; o.push(a)
  })
  return o
}
// Puro. m: { nx, nz, h: altura de pisada o null donde no se puede estar parado, ll: 1 si arriba es un bloque entero, l: [x1, z1, x2, z2] el lugar }, todo en casillas.
// Devuelve una función que se llama de a poco hasta que da algo distinto de undefined: 0 si ya se entra a pie, null si no hay por dónde, o { x, z, d: lado, n: escalones, y: altura del borde, an: qué columnas al lado también son borde }
function veBuscaP(m) {
  var N = m.nx * m.nz, l = m.l, i = l[1] * m.nx, fase = 0, paseo = null, ya = [], patio = [], mejor = 0, fuera = [], pasos = 0, me = null, nota = 1e9
  var en = (x, z) => x >= l[0] && x <= l[2] && z >= l[1] && z <= l[3]
  var sale = c => { paseo = { o: [c], i: 0, ma: fase ? [] : ya }; paseo.ma[c] = 1 }
  // un paseo desde una casilla: en el patio, lo que se camina para los dos lados; afuera, hasta dónde llega a pie alguien que viene de lejos
  var anda = () => {
    var c, d, x, z, b, dh, k = 0
    for (; k < 120 && paseo.i < paseo.o.length; k++, paseo.i++) for (d = 0; d < 4; d++) {
      c = paseo.o[paseo.i]; x = c % m.nx + VE.LADOS[d][0]; z = Math.floor(c / m.nx) + VE.LADOS[d][1]; b = z * m.nx + x; if (x < 0 || z < 0 || x >= m.nx || z >= m.nz || paseo.ma[b] || m.h[b] === null) continue
      dh = m.h[b] - m.h[c]; if (dh > VE.SUBE || (fase ? -dh > VE.BAJA : -dh > VE.SUBE || !en(x, z))) continue
      paseo.ma[b] = 1; paseo.o.push(b)
    }
    return paseo.i >= paseo.o.length
  }
  var lado = d => {
    var dx = VE.LADOS[d][0], dz = VE.LADOS[d][1], largo = dx ? l[3] - l[1] + 1 : l[2] - l[0] + 1, j, x, z, e, y, n, a, c, q, k, an, p, sirve
    for (j = 0; j < largo; j++) {
      x = dx ? dx > 0 ? l[2] : l[0] : l[0] + j; z = dz ? dz > 0 ? l[3] : l[1] : l[1] + j; e = z * m.nx + x; if (!patio[e] || !m.ll[e]) continue
      y = m.h[e]; sirve = false
      for (n = 0; n <= VE.LARGO; n++) { a = x + dx * (n + 1); c = z + dz * (n + 1); if (a < 0 || c < 0 || a >= m.nx || c >= m.nz) break; q = c * m.nx + a; k = m.h[q]; if (k !== null && k >= y - n) { sirve = n > 0 && fuera[q] && k <= y - n + 1; break } }
      if (!sirve) continue
      an = [0, -1, 1].filter(s => { var X = x + (dz ? s : 0), Z = z + (dx ? s : 0), b = Z * m.nx + X; return en(X, Z) && patio[b] && m.h[b] == y }); p = n + (d ? VE.OTRO : 0) + Math.abs(j - largo / 2) * 0.15 + (3 - an.length) * 3
      if (p < nota) { nota = p; me = { x: x, z: z, d: d, n: n, y: y, an: an } }
    }
  }
  return () => {
    var k, x, z, d, q
    if (paseo) {
      if (!anda()) return undefined
      q = paseo.o; if (!fase) { if (q.length > mejor) { mejor = q.length; patio = []; q.forEach(e => { patio[e] = 1 }) } }
      else q.forEach(e => { ya[e] = 1; if (q.length >= VE.GRANDE) fuera[e] = 1 })   // una ruta en terraplén cuenta aparte del campo; un rincón sin salida, no
      paseo = null; return undefined
    }
    for (k = 0; k < 400; k++, i++) {
      if (i >= N) { fase++; i = 0; if (fase == 1) { if (!mejor) return null; ya = [] } return undefined }
      x = i % m.nx; z = Math.floor(i / m.nx)
      if (fase == 0) { if (en(x, z) && !ya[i] && m.h[i] !== null) { sale(i); return undefined } }          // el patio: la parte más grande del lugar que se camina de punta a punta
      else if (fase == 1) { if ((!x || !z || x == m.nx - 1 || z == m.nz - 1) && !ya[i] && m.h[i] !== null) { sale(i); return undefined } }
      else if (fase == 2) { if (patio[i]) for (d = 0; d < 4; d++) { q = (z + VE.LADOS[d][1]) * m.nx + x + VE.LADOS[d][0]; if (!en(x + VE.LADOS[d][0], z + VE.LADOS[d][1]) && fuera[q] && Math.abs(m.h[i] - m.h[q]) <= VE.SUBE) pasos++ } }
      else { if (pasos >= VE.PASO) return 0; lado(fase - 3); fase++; return fase > 6 ? me : undefined }     // ya se entra si hay un paso de PASO casillas o más: por un hueco angosto en el fondo nadie da con la entrada
    }
    return undefined
  }
}
function veBusca(m) { var f = veBuscaP(m), r; while ((r = f()) === undefined); return r }
// la altura de lo que se pisa en una columna, o null si ahí no entra alguien parado; y si es un bloque entero
function vePisa(lv, x, z) {
  VE.Eje = VE.Eje || Java.loadClass('net.minecraft.core.Direction$Axis').Y
  var y = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z)) - 1, p = new VR_Pos(x, y, z), s = lv.getBlockState(p), f = s.getCollisionShape(lv, p), t = f.isEmpty() ? 1 : Number(f.max(VE.Eje)), i
  for (i = 1; i < 3; i++) { p = new VR_Pos(x, y + i, z); if (!lv.getBlockState(p).getCollisionShape(lv, p).isEmpty()) return [null, 0] }
  return [y + t, t == 1 && s.getFluidState().isEmpty() ? 1 : 0]
}
// La obra: lee el lugar y sus alrededores de a una fila, busca y pone. l: [clave, x, z, ancho, fondo]
function vrEscalera(lv, l) {
  var M = VE.MARGEN, x0 = l[1] - M, z0 = l[2] - M, m = { nx: l[3] + 2 * M, nz: l[4] + 2 * M, h: [], ll: [], l: [M, M, M + l[3] - 1, M + l[4] - 1] }, i = 0, busca = null
  return () => {
    for (var k = 0; k < 40 && i < m.nx * m.nz; k++, i++) { var q = vePisa(lv, x0 + i % m.nx, z0 + Math.floor(i / m.nx)); m.h.push(q[0]); m.ll.push(q[1]) }
    if (i < m.nx * m.nz) return false
    busca = busca || veBuscaP(m); var r = busca(); if (r === undefined) return false
    if (r === 0) return 1
    if (!r) { console.warn('[Apocalypse] road: no way in on foot at ' + l[0] + ' ' + l[1] + ' ' + l[2]); return 1 }
    vePone(lv, r, x0, z0, l[0]); return 1
  }
}
// tres de ancho: escalones de piedra con relleno hasta el suelo. Una columna del costado termina antes si el terreno la alcanza
function vePone(lv, r, x0, z0, id) {
  var L = VE.LADOS[r.d], paso = vrBloque('minecraft:cobblestone_stairs[facing=' + L[2] + ']'), rell = vrBloque('minecraft:cobblestone'), aire = vrBloque('minecraft:air')
  r.an.forEach(s => {
    for (var k = 1; k <= r.n; k++) {
      var x = x0 + r.x + L[0] * k + (L[1] ? s : 0), z = z0 + r.z + L[1] * k + (L[0] ? s : 0), y = r.y - k, h = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z)) - 1, i, p
      if (h > y) break
      lv.setBlock(new VR_Pos(x, y, z), paso, 18); for (i = y - 1; i > h && i > y - 24; i--) lv.setBlock(new VR_Pos(x, i, z), rell, 18)
      for (i = 1; i < 4; i++) { p = new VR_Pos(x, y + i, z); if (!lv.getBlockState(p).isAir() && VR_NATURAL.test(String(lv.getBlockState(p).getBlock().getId()))) lv.setBlock(p, aire, 18) }
    }
  })
  console.info('[Apocalypse] road: stairs at ' + id + ' ' + (x0 + r.x) + ' ' + r.y + ' ' + (z0 + r.z) + ', ' + r.n + ' steps, facing ' + L[2])
}
if (typeof module !== 'undefined') module.exports = { veBusca: veBusca, veLugares: veLugares, VE: VE }
