// priority: 90
// A qué altura queda cada manzana de Larkin. Lost Cities le da a cada pieza el nivel del terreno que le toca (6 bloques por nivel): sobre una loma quedaban escalones de 18 y la vía se cortaba.
// Acá se decide antes de construir: la columna de la vía entera al mismo nivel, y entre manzanas vecinas un nivel de diferencia como mucho, que es lo que sube una calle en rampa. Puro.
var VN_VIA = -3                                                  // la columna de la vía en el plano de Larkin (a = -3)
function vnNivel(h) { return Math.max(0, Math.min(7, Math.floor((h - 67) / 8))) }          // los cortes del perfil: 75, 83, 91...
function vnAlto(n) { return 71 + 8 * n }                         // una altura que cae siempre en ese nivel
function vnPiso(n) { return 71 + 6 * n }                         // el asfalto de ese nivel
// piezas: [a, b, ancho, fondo, uso] en manzanas y chunks; natural(a, b): altura media del terreno en esa manzana; de a0 a a1 en los dos ejes
function vnReparte(piezas, a0, a1, natural) {
  var padre = {}, k = (a, b) => a + ',' + b, raiz = c => { while (padre[c] != c) c = padre[c]; return c }, une = (p, q) => { p = raiz(p); q = raiz(q); if (p != q) padre[q] = p }, a, b, i, j, g = {}, l = [], via = null
  for (a = a0; a <= a1; a++) for (b = a0; b <= a1; b++) padre[k(a, b)] = k(a, b)
  piezas.forEach(p => { for (i = 0; i * 4 < p[2]; i++) for (j = 0; j * 4 < p[3]; j++) if (padre[k(p[0] + i, p[1] + j)]) une(k(p[0], p[1]), k(p[0] + i, p[1] + j)) })
  // de la plaza, donde se reaparece, a la parada, donde empieza la historia: la avenida que las une y las dos manzanas, al mismo nivel. Así siempre hay un camino llano: una rampa puede salir cortada por las ruinas
  var pl = piezas.filter(p => p[4] == 'plaza')[0], pa = piezas.filter(p => p[4] == 'parada')[0]
  if (pl && pa) { for (i = Math.min(pl[0], pa[0]); i <= Math.max(pl[0], pa[0]); i++) une(k(pa[0], pa[1]), k(i, pa[1])); une(k(pa[0], pa[1]), k(pl[0], pl[1])) }
  if (piezas.some(p => p[4] == 'via')) { for (b = a0; b < a1; b++) une(k(VN_VIA, b), k(VN_VIA, b + 1)); via = raiz(k(VN_VIA, 0)) }
  for (a = a0; a <= a1; a++) for (b = a0; b <= a1; b++) { i = raiz(k(a, b)); if (!g[i]) { g[i] = { s: 0, n: 0, v: {} }; l.push(i) } g[i].s += natural(a, b); g[i].n++ }
  for (a = a0; a <= a1; a++) for (b = a0; b <= a1; b++) [[1, 0], [0, 1]].forEach(d => { if (a + d[0] > a1 || b + d[1] > a1) return; i = raiz(k(a, b)); j = raiz(k(a + d[0], b + d[1])); if (i != j) { g[i].v[j] = 1; g[j].v[i] = 1 } })
  l.forEach(c => { g[c].h = vnNivel(g[c].s / g[c].n) })
  // a cuántas manzanas está cada grupo de los demás
  var lejos = c => { var d = {}, q = [c], n = 0, x, y; d[c] = 0; while (n < q.length) { x = q[n++]; for (y in g[x].v) if (d[y] === undefined) { d[y] = d[x] + 1; q.push(y) } } return d }
  var dv = via ? lejos(via) : null, r = { m: {}, via: via ? g[via].h : null }
  l.forEach(c => { var d = lejos(c), lo = -99, hi = 99, n; l.forEach(o => { lo = Math.max(lo, g[o].h - d[o]); hi = Math.min(hi, g[o].h + d[o]) }); n = Math.floor((lo + hi) / 2); if (via) n = Math.max(r.via - dv[c], Math.min(r.via + dv[c], n)); g[c].f = Math.max(0, n) })
  for (a = a0; a <= a1; a++) for (b = a0; b <= a1; b++) r.m[k(a, b)] = g[raiz(k(a, b))].f
  return r
}
// Las calles por donde pasa una ruta impresa, en las demás ciudades. Lost Cities solo une con una rampa dos chunks de calle a un nivel de diferencia, en línea recta y sin un cruce en ninguno de los dos; con dos niveles o más deja
// un corte de 12 bloques o más, y la ruta se termina ahí. Cada cruce manda sobre sí mismo y sobre lo que tiene cerca (un chunk hacia el sur y el este, los que falten hacia el norte y el oeste): así el cambio cae siempre a mitad de cuadra.
// usa: { 'x,z': 1 } de las calles con ruta; calle(x, z): hay calle; natural(x, z): su nivel, o null si no se puede tocar; fijo(x, z): el nivel que ya no se cambia, o null. Devuelve [[x, z, nivel]] solo de lo que cambia
function vnRuta(usa, calle, natural, fijo) {
  var g = {}, l = [], de = {}, o = [], cruce = (x, z) => (calle(x - 1, z) || calle(x + 1, z)) && (calle(x, z - 1) || calle(x, z + 1))
  var dueno = (x, z) => {                                        // el cruce al que pertenece un chunk de calle
    if (cruce(x, z)) return x + ',' + z; var h = calle(x - 1, z) || calle(x + 1, z), dx = h ? 1 : 0, dz = h ? 0 : 1, n
    if (cruce(x - dx, z - dz)) return (x - dx) + ',' + (z - dz)
    for (n = 1; n < 9 && calle(x + dx * n, z + dz * n); n++) if (cruce(x + dx * n, z + dz * n)) return (x + dx * n) + ',' + (z + dz * n)
    return x + ',' + z
  }
  Object.keys(usa).forEach(k => {
    var q = k.split(','), x = Number(q[0]), z = Number(q[1]), n = natural(x, z), f = fijo(x, z), d; if (n === null) return
    d = dueno(x, z); de[k] = d; if (!g[d]) { g[d] = { c: {}, m: [], v: {}, f: null }; l.push(d) } g[d].m.push([x, z, n, f]); g[d].c[n] = (g[d].c[n] || 0) + 1; if (f !== null && g[d].f === null) g[d].f = f
  })
  Object.keys(de).forEach(k => { var q = k.split(','), x = Number(q[0]), z = Number(q[1]); [(x + 1) + ',' + z, x + ',' + (z + 1)].forEach(p => { if (de[p] && de[p] != de[k]) { g[de[p]].v[de[k]] = 1; g[de[k]].v[de[p]] = 1 } }) })
  l.forEach(d => { var m = null, a = g[d]; Object.keys(a.c).forEach(b => { if (m === null || a.c[b] > a.c[m] || (a.c[b] == a.c[m] && Number(b) < Number(m))) m = b }); a.n = a.f === null ? Number(m) : a.f })
  // a un nivel por cuadra: hasta dónde deja subir y hasta dónde deja bajar cada cruce a los demás. Primero lo que quieren todos, después lo que mandan los fijos
  var estira = (s, t, vale) => { var otra = true, r; l.forEach(d => { g[d][s] = vale(g[d]) ? g[d].n : 99 * t }); for (r = 0; otra && r < 400; r++) { otra = false; l.forEach(d => { Object.keys(g[d].v).forEach(b => { if ((g[b][s] + t - g[d][s]) * t < 0) { g[d][s] = g[b][s] + t; otra = true } }) }) } }
  estira('hi', 1, () => true); estira('lo', -1, () => true); estira('fh', 1, a => a.f !== null); estira('fl', -1, a => a.f !== null)
  l.forEach(d => { var a = g[d], n = Math.floor((a.hi + a.lo + 1) / 2); n = a.f !== null ? a.f : Math.max(0, Math.min(8, a.fh, Math.max(a.fl, n))); a.m.forEach(m => { if (m[3] === null && m[2] != n) o.push([m[0], m[1], n]) }) })
  return o
}
// Lo mismo para las calles de Larkin. vnReparte deja un nivel de diferencia entre manzanas vecinas, pero el cambio caía en el cruce, donde no hay rampa: quedaba un escalón de 6 bloques. Las calles que cruzan la vía no se tocan.
// v: el nivel de cada manzana, 'a,b'; piezas: [x, z, ancho, fondo] en chunks desde el centro; entra(x, z): dentro de la ciudad. Devuelve { 'x,z': nivel } de las calles que cambian
// piezas trae también el uso: la avenida de la plaza a la parada queda llana, sin rampas (vnLlano)
function vnLarkin(v, piezas, R, entra, via) {
  var ll = vnLlano(v, piezas)
  var usa = {}, lote = {}, o = {}, x, z, n = (a, b) => { var h = v[Math.floor(a / 4) + ',' + Math.floor(b / 4)]; return h === undefined ? null : h }
  piezas.forEach(p => { for (var i = 0; i < p[2]; i++) for (var j = 0; j < p[3]; j++) lote[(p[0] + i) + ',' + (p[1] + j)] = 1 })
  for (x = -R; x <= R; x++) for (z = -R; z <= R; z++) if ((x % 4 == 0 || z % 4 == 0) && entra(x, z) && !lote[x + ',' + z]) usa[x + ',' + z] = 1
  vnRuta(usa, (a, b) => usa[a + ',' + b] === 1, n, (a, b) => (via && a == 4 * VN_VIA + 3 && b % 4 == 0) || (ll && b == ll[2] && a >= ll[0] && a <= ll[1]) ? n(a, b) : null).forEach(q => { o[q[0] + ',' + q[1]] = q[2] })
  return o
}
// [desde, hasta, z] de la avenida entre la plaza y la parada, en chunks desde el centro; null si el mundo es de antes y no nació a un solo nivel
function vnLlano(v, piezas) {
  var pl = piezas.filter(p => p[4] == 'plaza')[0], pa = piezas.filter(p => p[4] == 'parada')[0], a, b, x0, x1, n; if (!pl || !pa) return null
  b = Math.floor(pa[1] / 4); x0 = Math.min(Math.floor(pl[0] / 4), Math.floor(pa[0] / 4)); x1 = Math.max(Math.floor(pl[0] / 4), Math.floor(pa[0] / 4)); n = v[x0 + ',' + b]
  for (a = x0; a <= x1; a++) if (v[a + ',' + b] !== n) return null
  return v[Math.floor(pl[0] / 4) + ',' + Math.floor(pl[1] / 4)] === n ? [4 * x0, 4 * x1 + 3, 4 * b] : null
}
// La rampa de calle de Lost Cities Modern Tweaks (lcmt:street/street_stair), bloque por bloque: seis escalones de losa entre dos muros bajos. lado: hacia dónde sube.
// Devuelve [x, z, alto sobre el asfalto de abajo, tipo], con los tipos calle, losa, borde, borde_losa, muro y reja, de abajo hacia arriba
function vnCuna(lado) {
  var o = [], k, t, w, f, en = (t, w) => lado == 'XMAX' ? [15 - t, w] : lado == 'XMIN' ? [t, w] : lado == 'ZMAX' ? [w, 15 - t] : [w, t]
  for (k = 1; k <= 6; k++) { f = 15 - 2 * k; for (t = 0; t <= f + 2; t++) for (w = 3; w <= 12; w++) {
    var c = w == 3 || w == 12 ? (t <= f ? 'muro' : 'reja') : t > f ? '' : w == 4 || w == 11 ? (t < f ? 'borde' : 'borde_losa') : t < f ? 'calle' : 'losa'; if (c) o.push(en(t, w).concat([k, c]))
  } }
  return o
}
if (typeof module !== 'undefined') module.exports = { vnRuta: vnRuta, vnLarkin: vnLarkin, vnLlano: vnLlano, vnCuna: vnCuna, vnReparte: vnReparte, vnNivel: vnNivel, vnAlto: vnAlto, vnPiso: vnPiso }
