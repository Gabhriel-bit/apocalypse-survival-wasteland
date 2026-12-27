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
if (typeof module !== 'undefined') module.exports = { vnReparte: vnReparte, vnNivel: vnNivel, vnAlto: vnAlto, vnPiso: vnPiso }
