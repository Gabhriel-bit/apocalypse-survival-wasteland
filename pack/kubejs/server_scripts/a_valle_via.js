// priority: 90
// El ferrocarril fuera de Larkin: sale por una punta de la vía del pueblo y llega al borde de Vandermark. Un riel en diagonal se ve en zigzag, así que va en tramos rectos con esquinas cortadas a 45. Puro.
var VV_PASO = 64, VV_CORTE = 24, VV_X = [32, 38]                 // dónde están las dos vías dentro de la pieza de 48 de arte-edificios; afuera sigue la primera
// g: la grilla del valle; punta: donde termina la vía del pueblo; a: [x, z] donde la vía sale de la ciudad, derecho desde la punta; s: 1 hacia el sur, -1 hacia el norte; meta: [x, z]; fin(puntos) o fin(null) si no hay paso
function vlViaP(C, g, punta, a, s, meta, cam, fin) {
  var X = i => a[0] + i * VV_PASO, Z = j => a[1] + j * VV_PASO, nx = Math.ceil(2 * -g.x0 / VV_PASO) + 2, i0 = Math.ceil((g.x0 + 160 - a[0]) / VV_PASO), i1 = Math.floor((-g.x0 - 160 - a[0]) / VV_PASO), j0 = Math.ceil((g.z0 + 160 - a[1]) / VV_PASO), j1 = Math.floor((-g.z0 - 160 - a[1]) / VV_PASO)
  var D = [[1, 0], [-1, 0], [0, 1], [0, -1]], G = {}, de = {}, ya = {}, q = [], ruta = {}, llega = null, en = (i, j) => vlIndice(g, X(i), Z(j)), clave = (i, j, d) => ((j - j0) * nx + (i - i0)) * 4 + d
  cam.forEach(c => { c.p.forEach(p => { ruta[Math.round((p[0] - a[0]) / VV_PASO) + ',' + Math.round((p[1] - a[1]) / VV_PASO)] = 1 }) })
  var mete = n => { var e = q.length, p, u; q.push(n); while (e > 0) { p = (e - 1) >> 1; if (q[p][0] <= q[e][0]) break; u = q[p]; q[p] = q[e]; q[e] = u; e = p } }
  var saca = () => { var r = q[0], z = q.pop(), e = 0, h; if (q.length) { q[0] = z; for (;;) { h = 2 * e + 1; if (h >= q.length) break; if (h + 1 < q.length && q[h + 1][0] < q[h][0]) h++; if (q[e][0] <= q[h][0]) break; z = q[e]; q[e] = q[h]; q[h] = z; e = h } } return r }
  var falta = (i, j) => Math.max(0, (Math.abs(X(i) - meta[0]) + Math.abs(Z(j) - meta[1])) / VV_PASO - 8), d0 = s > 0 ? 2 : 3
  mete([falta(0, 0), 0, 0, d0]); G[clave(0, 0, d0)] = 0
  C.luego([() => {
    for (var m = 0; m < 20; m++) {
      if (!q.length) return true
      var n = saca(), i = n[1], j = n[2], d = n[3], c = clave(i, j, d), t; if (ya[c]) continue; ya[c] = 1
      // llegó: tierra firme, con la ciudad de destino en la casilla que sigue
      if (vlDist([X(i), Z(j)], meta) < 900 && !g.agua[en(i, j)] && g.ciudad[vlIndice(g, X(i) + D[d][0] * VV_PASO, Z(j) + D[d][1] * VV_PASO)]) { llega = [i, j, d]; return true }
      for (t = 0; t < 4; t++) {
        if ((t ^ 1) == d) continue                                 // un tren no da la vuelta en el lugar
        var I = i + D[t][0], J = j + D[t][1], e, w, k; if (I < i0 || I > i1 || J < j0 || J > j1) continue
        e = en(I, J); if (g.ciudad[e] || g.ciudad[vlIndice(g, (X(i) + X(I)) / 2, (Z(j) + Z(J)) / 2)]) continue
        w = G[c] + 1 + (g.agua[e] ? 5 : 0) + (ruta[I + ',' + J] ? 1.2 : 0) + (t != d ? 3 : 0) + Math.abs(g.alto[e] - g.alto[en(i, j)]) * 0.15; k = clave(I, J, t)
        if (!ya[k] && (G[k] === undefined || w < G[k])) { G[k] = w; de[k] = [i, j, d]; mete([w + falta(I, J), I, J, t]) }
      }
    }
    return false
  }, () => {
    if (!llega) { fin(null); return }
    var p = [], n = llega, l, i, u, v; while (n) { p.push([X(n[0]), Z(n[1])]); n = de[clave(n[0], n[1], n[2])] } p.push(punta); p.reverse()
    l = [p[0]]; for (i = 1; i < p.length - 1; i++) { u = [vvSig(p[i][0] - p[i - 1][0]), vvSig(p[i][1] - p[i - 1][1])]; v = [vvSig(p[i + 1][0] - p[i][0]), vvSig(p[i + 1][1] - p[i][1])]; if (u[0] != v[0] || u[1] != v[1]) { l.push([p[i][0] - u[0] * VV_CORTE, p[i][1] - u[1] * VV_CORTE]); l.push([p[i][0] + v[0] * VV_CORTE, p[i][1] + v[1] * VV_CORTE]) } }
    l.push(p[p.length - 1]); fin(l)
  }])
}
function vvSig(n) { return n > 0 ? 1 : n < 0 ? -1 : 0 }
// los bloques del eje, uno por uno y pegados por un lado: [x, z, dx, dz, recto]
function vvCeldas(p) {
  var o = [], i, n, x = p[0][0], z = p[0][1], dx, dz, k
  for (i = 1; i < p.length; i++) {
    dx = vvSig(p[i][0] - x); dz = vvSig(p[i][1] - z); n = Math.max(Math.abs(p[i][0] - x), Math.abs(p[i][1] - z))
    var antes = o.length ? o[o.length - 1] : null, porX = antes ? antes[2] != 0 : dx != 0         // en la esquina sigue primero para donde venía
    for (k = 0; k < n; k++) {
      if (dx && dz) { o.push([x, z, porX ? dx : 0, porX ? 0 : dz, 0]); if (porX) x += dx; else z += dz; o.push([x, z, porX ? 0 : dx, porX ? dz : 0, 0]); if (porX) z += dz; else x += dx }
      else { o.push([x, z, dx, dz, 1]); x += dx; z += dz }
    }
  }
  o.push([x, z, dx, dz, 1]); return o
}
// la altura del eje cada 16 bloques, con los puntos obligados: { n: altura }. Sube 1 cada 8 como mucho
function vvPerfil(h, fijo) {
  var o = h.map((v, i) => { var s = 0, n = 0; for (var k = -4; k <= 4; k++) if (h[i + k] !== undefined) { s += Math.max(63, h[i + k]) * (5 - Math.abs(k)); n += 5 - Math.abs(k) } return s / n }), i, k, d
  for (k in fijo) { k = Number(k); for (i = 0; i < o.length; i++) { d = 2 * Math.max(0, Math.abs(i - k) - 1); o[i] = Math.max(fijo[k] - d, Math.min(fijo[k] + d, o[i])) } }
  for (i = 1; i < o.length; i++) o[i] = Math.max(o[i - 1] - 2, Math.min(o[i - 1] + 2, o[i])); for (i = o.length - 2; i >= 0; i--) o[i] = Math.max(o[i + 1] - 2, Math.min(o[i + 1] + 2, o[i]))
  return o.map(v => Math.round(v * 10) / 10)
}
// a qué altura va el balasto en cada bloque del eje. El riel solo sube en recta, de a uno, y nunca en la orilla de un chunk: ahí le faltaría el apoyo del que todavía no se construyó
function vvAlturas(l, h) {
  var o = [], y = Math.round(h[0]) - 1, i, m, t, c, desde = 0
  for (i = 0; i < l.length; i++) {
    c = l[i]; t = i / 16; m = Math.min(h.length - 1, Math.floor(t)); m = h[m] + ((h[m + 1] === undefined ? h[m] : h[m + 1]) - h[m]) * (t - m) - 1
    var u = (c[2] ? c[0] : c[1]) & 15; if (i > 2 && c[4] && l[i - 1][4] && l[i - 2][4] && i - desde > 3 && u > 2 && u < 13 && Math.abs(m - y) > 0.6) { y += m > y ? 1 : -1; desde = i }
    o.push(y)
  }
  return o
}
// Dónde va el tren de carga parado (global.TREM_DE_CARGA): un tramo recto y parejo, sin caminos ni agua, lo más cerca posible de Vandermark pero a más de VV_ANDEN bloques de la punta, que no se vea desde el andén.
// l: los bloques del eje; h: la altura cada 16, ya suavizada por vvPerfil (la cruda sube y baja tanto que casi ningún mundo tenía un tramo parejo); cruda: la del terreno, para preferir donde menos haya que cavar;
// malo(i): ¿ese bloque no sirve?; largo: el del tren. Devuelve hasta 12 lugares, del mejor al peor: [bloque de la trompa, altura, margen libre en cada punta]. La trompa mira a Vandermark.
// Primero los tramos holgados y parejos; si no hay ninguno que sirva, los justos o en terreno más movido
var VV_ANDEN = 260, VV_LUGAR = 32, VV_TREN = [[VV_LUGAR, 9], [20, 16]], VV_RELLENO = 7, VV_CORTA = 13   // lo que saben rellenar y cavar vrVagon y vrViaPone (valle_ruta.js)
function vvTren(l, h, malo, largo, cruda) {
  var n = 0, c = [], i, k, a, b, lo, hi, v, w, o = [], t, lejos
  for (i = 0; i < l.length; i++) { n = !l[i][4] || malo(i) ? 0 : n && l[i][2] == l[i - 1][2] && l[i][3] == l[i - 1][3] ? n + 1 : 1; c.push(n) }
  VV_TREN.forEach((p, orden) => {
    t = []
    for (i = l.length - 1 - VV_ANDEN; i - largo - p[0] > 130; i -= 4) {
      if (c[i + p[0]] < largo + 2 * p[0]) continue
      a = Math.floor((i - largo) / 16); b = Math.min(h.length - 1, Math.ceil(i / 16)); lo = 1e9; hi = -1e9; v = 0; lejos = 0; for (k = a; k <= b; k++) { lo = Math.min(lo, h[k]); hi = Math.max(hi, h[k]); v += h[k] }
      if (lo < 64 || hi - lo > p[1]) continue; v = Math.round(v / (b - a + 1)); w = 0; if (cruda) for (k = a; k <= b; k++) { w += Math.abs(cruda[k] - v) / (b - a + 1); if (v - cruda[k] > VV_RELLENO || cruda[k] - v > VV_CORTA) lejos = 1 }
      if (lejos) continue
      t.push([orden * 1e6 + (hi - lo) * 60 + w * 40 + l.length - i, i, v, p[0]])
    }
    t.sort((x, y) => x[0] - y[0]); t.forEach(q => { if (o.length < 6 * (orden + 1) && !o.some(e => Math.abs(e[1] - q[1]) < 48)) o.push(q) })
  })
  return o.map(q => [q[1], q[2], q[3]])
}
// cada vagón: [número, x, z de la esquina 0 0 de su plantilla, giro, largo]. En la plantilla la vía corre en z por x = 4 y la trompa mira al norte
function vvVagones(t, tren) {
  var o = [], s = 0; tren.forEach(e => { var w = vhEn([0, 0, t.x, t.z, t.g], -4, s); o.push([e.n, w[0], w[1], t.g, e.length]); s += e.length }); return o
}
// cómo se apoya el riel en cada bloque
function vvForma(l, i, ys) {
  var a = l[Math.max(0, i - 1)], c = l[i], x, z, sube = n => ys[n] !== undefined && ys[n] > ys[i]
  if (i == 0 || (a[2] == c[2] && a[3] == c[3])) {
    if (sube(i + 1)) return 'ascending_' + (c[2] > 0 ? 'east' : c[2] < 0 ? 'west' : c[3] > 0 ? 'south' : 'north'); if (i > 0 && sube(i - 1)) return 'ascending_' + (c[2] > 0 ? 'west' : c[2] < 0 ? 'east' : c[3] > 0 ? 'north' : 'south')
    return c[2] ? 'east_west' : 'north_south'
  }
  z = a[3] ? (a[3] > 0 ? 'north' : 'south') : c[3] > 0 ? 'south' : 'north'; x = a[2] ? (a[2] > 0 ? 'west' : 'east') : c[2] > 0 ? 'east' : 'west'; return z + '_' + x
}
if (typeof module !== 'undefined') module.exports = { vlViaP: vlViaP, vvCeldas: vvCeldas, vvPerfil: vvPerfil, vvAlturas: vvAlturas, vvForma: vvForma, vvTren: vvTren, vvVagones: vvVagones }
