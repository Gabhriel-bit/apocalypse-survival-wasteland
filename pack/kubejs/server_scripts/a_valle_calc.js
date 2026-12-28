// priority: 100
// El valle, calculado sobre un mundo cualquiera: pueblos en ciudades verdaderas, ruta 9 por el terreno y cada lugar sobre un edificio verdadero.
// Sin nada de Minecraft adentro: corre igual en el servidor y en Node (pruebas/valle.test.js).
// Va en pasos chicos (vlHaz + paso()): el servidor hace unos pocos por tick y el juego no se traba.
// Entrada g: { nx, nz, paso, x0, z0, agua[], bosque[], ciudad[], alto[] (nx*nz), edif: [[x, z]], hay: { police: [[x, z]], ... }, lab: [x, z] }  todo en bloques.
var VL_CLAVE = ['mills', 'landing', 'gap', 'ridge']

function vlIndice(g, x, z) { var i = Math.round((x - g.x0) / g.paso), j = Math.round((z - g.z0) / g.paso); return Math.max(0, Math.min(g.nz - 1, j)) * g.nx + Math.max(0, Math.min(g.nx - 1, i)) }
function vlDist(a, b) { var x = a[0] - b[0], z = a[1] - b[1]; return Math.sqrt(x * x + z * z) }
// promedio en una ventana de 2r+1, en dos pasadas: el costo no depende de r
function vlSuave(a, nx, nz, r) {
  var b = new Array(nx * nz), c = new Array(nx * nz), i, j, s, k, n = 2 * r + 1
  for (j = 0; j < nz; j++) { s = 0; for (k = -r; k <= r; k++) s += a[j * nx + Math.max(0, Math.min(nx - 1, k))]; for (i = 0; i < nx; i++) { b[j * nx + i] = s / n; s += a[j * nx + Math.min(nx - 1, i + r + 1)] - a[j * nx + Math.max(0, i - r)] } }
  for (i = 0; i < nx; i++) { s = 0; for (k = -r; k <= r; k++) s += b[Math.max(0, Math.min(nz - 1, k)) * nx + i]; for (j = 0; j < nz; j++) { c[j * nx + i] = s / n; s += b[Math.min(nz - 1, j + r + 1) * nx + i] - b[Math.max(0, j - r) * nx + i] } }
  return c
}
// cola de tareas: una tarea devuelve false si le falta; 'luego' mete tareas justo después de la actual
// Una tarea puede quedar a medias: cuando se acaba el tiempo del tick, quien mira el mundo tira VL_PAUSA (vdRespira) y la tarea entera se repite en el próximo. Lo que ya miró está anotado y no cuesta.
// Por eso una tarea escribe solo al final, después de la última mirada; lo que escribe antes va dentro de vlUna, que en la repetición no se hace otra vez y devuelve lo mismo.
var VL_PAUSA = { pausa: 1 }, VL_U = null
function vlUna(f) {
  var p = VL_U, n; if (!p) return f({})
  n = p.h[p.i] || (p.h[p.i] = { h: [], i: 0, ok: false }); p.i++; if (n.ok) return n.r
  n.i = 0; VL_U = n; try { n.r = f(n) } finally { VL_U = p } n.ok = true; n.h = null; return n.r
}
function vlCola() {
  var q = [], va = 0, u = null, c = { va: () => va, luego: l => { q = l.concat(q) }, quedan: () => q.length, medio: () => u !== null }
  c.paso = () => {
    if (!q.length) return false
    var f = q[0], antes = q, de = VL_U, r; q = q.slice(1); u = u || { h: [] }; u.i = 0; VL_U = u
    try { r = f(); u = null } catch (e) { if (e !== VL_PAUSA) { u = null; throw e } q = antes; return true } finally { VL_U = de }
    if (r === false) q = [f].concat(q)
    return true
  }
  // para lo que suma pero no es imprescindible: si algo falla se avisa y se sigue sin eso. Cuida también las tareas que esa tarea agregue
  c.cuida = (que, f) => () => { var de = c.luego, r; c.luego = l => { de(l.map(q => c.cuida(que, q))) }; try { r = f() } catch (e) { if (e === VL_PAUSA) throw e; r = true; console.error('[Apocalypse] valle: ' + que + ' falló y se saltea. ' + e) } finally { c.luego = de } return r }
  c.partes = (n, trozo, f, fin) => { var i = 0; return () => { var h = Math.min(n, i + trozo); for (; i < h; i++) f(i); va = n ? i / n : 1; if (i < n) return false; if (fin) fin(); return true } }
  return c
}
// el papel, los carteles y las visitas cuentan solo los lugares donde hay algo construido: un edificio fijo, una pieza de Larkin o uno del propio mundo
// El camino que pasa por (x, z) más o menos de oeste a este se endereza sobre la línea zn entre x0 y x1, con 40 bloques para llegar y 40 para volver a la suya.
// Devuelve [línea nueva, las cuatro puntas], o null si ahí da vueltas, termina o tendría que torcerse demasiado
function vlArrima(p, x, z, x0, x1, zn) {
  var A = x0 - 48, B = x1 + 48, i, k, a, b, l, en = (u, v, X) => Math.round(u[1] + (v[1] - u[1]) * (X - u[0]) / (v[0] - u[0]))
  for (i = 1; i < p.length; i++) if (p[i][0] != p[i - 1][0] && (p[i][0] - x) * (p[i - 1][0] - x) <= 0 && Math.abs(en(p[i - 1], p[i], x) - z) <= 2) break
  if (i >= p.length) return null
  k = p[i][0] > p[i - 1][0] ? 1 : -1; a = i - 1; b = i
  while (a >= 0 && p[a][0] > A && p[a][0] < B) a--
  while (b < p.length && p[b][0] > A && p[b][0] < B) b++
  if (a < 0 || b >= p.length) return null
  for (i = a + 1; i <= b; i++) if ((p[i][0] - p[i - 1][0]) * k <= 0) return null
  l = [[A, k > 0 ? en(p[a], p[a + 1], A) : en(p[b - 1], p[b], A)], [x0 - 8, zn], [x1 + 8, zn], [B, k > 0 ? en(p[b - 1], p[b], B) : en(p[a], p[a + 1], B)]]
  if (Math.abs(l[0][1] - zn) > 24 || Math.abs(l[3][1] - zn) > 24) return null
  if (k < 0) l.reverse()
  return [p.slice(0, a + 1).concat(l, p.slice(b)), l]
}
function vlHay(l) { return !!(l.f || l.p || l.real) }
// lo mismo que vlSuave, de a unas filas
function vlSuaveP(C, a, nx, nz, r, fin) {
  var b = new Array(nx * nz), c = new Array(nx * nz), n = 2 * r + 1
  C.luego([
    C.partes(nz, 6, j => { var s = 0, k, i; for (k = -r; k <= r; k++) s += a[j * nx + Math.max(0, Math.min(nx - 1, k))]; for (i = 0; i < nx; i++) { b[j * nx + i] = s / n; s += a[j * nx + Math.min(nx - 1, i + r + 1)] - a[j * nx + Math.max(0, i - r)] } }),
    C.partes(nx, 9, i => { var s = 0, k, j; for (k = -r; k <= r; k++) s += b[Math.max(0, Math.min(nz - 1, k)) * nx + i]; for (j = 0; j < nz; j++) { c[j * nx + i] = s / n; s += b[Math.min(nz - 1, j + r + 1) * nx + i] - b[Math.max(0, j - r) * nx + i] } }, () => fin(c))])
}
// el candidato con más valor de f(x, z, densidad, distancia a c)
function vlMejorP(C, cand, c, f, fin) { var m = 0, r = null; C.luego([C.partes(cand.length, 350, i => { var q = cand[i], v = f(q[0], q[1], q[2], vlDist(q, c)); if (v > m) { m = v; r = [q[0], q[1]] } }, () => fin(r))]) }

function vlPueblosP(C, g, inicio, nMenores, fin) {
  var ag, den, cand = [], o = {}, men = [], todos, mx = -g.x0 - 420, mz = -g.z0 - 420, lab = Math.atan2(g.lab[1] - inicio[1], g.lab[0] - inicio[0])
  var principal = k => () => {
    var ang = lab + (k + 1) * 3.14159265358979 / 2
    vlMejorP(C, cand, o.haven, (x, z, d, r) => {
      if (r < 1500 || Math.abs(x) > mx || Math.abs(z) > mz) return 0
      var a = Math.atan2(z - o.haven[1], x - o.haven[0]) - ang; a = Math.abs(a - 2 * 3.14159265358979 * Math.round(a / (2 * 3.14159265358979)))
      return a > 0.70 ? 0 : d * (1 - a * a) * (0.55 + 0.45 * Math.min(1, r / 2300))
    }, p => { o[VL_CLAVE[k]] = p || [Math.round(o.haven[0] + 1900 * Math.cos(ang)), Math.round(o.haven[1] + 1900 * Math.sin(ang))] })
  }
  // los menores, en un solo pase de más a menos ciudad: el que quedó cerca de otro pueblo ya no sirve nunca más
  var cajas = [], menores = () => {
    C.luego([C.partes(cand.length, 200, i => { var q = cand[i], n = 63 - Math.min(63, Math.floor(q[2] * 64)); if (Math.abs(q[0]) <= mx && Math.abs(q[1]) <= mz) (cajas[n] = cajas[n] || []).push(q) }), () => {
      var l = []; for (var n = 0; n < 64; n++) if (cajas[n]) l = l.concat(cajas[n])
      C.luego([C.partes(l.length, 60, i => {
        if (men.length >= nMenores) return
        var x = l[i][0], z = l[i][1], q, u, v; for (q = 0; q < todos.length; q++) { u = x - todos[q][0]; v = z - todos[q][1]; if (u * u + v * v < 672400) return }
        men.push([x, z]); todos.push([x, z])
      }, () => fin({ pueblos: o, menores: men }, ag))])
    }])
  }
  C.luego([() => vlSuaveP(C, g.agua, g.nx, g.nz, 1, a => { ag = a }), () => vlSuaveP(C, g.ciudad, g.nx, g.nz, 4, a => { den = a }),
    () => { C.luego([C.partes(Math.ceil(g.nz / 2), 6, j => { for (var i = 0, n; i < g.nx; i += 2) { n = j * 2 * g.nx + i; if (den[n] > 0.1 && g.ciudad[n] > 0 && ag[n] <= 0.3) cand.push([g.x0 + i * g.paso, g.z0 + j * 2 * g.paso, den[n]]) } })]) },
    () => vlMejorP(C, cand, inicio, (x, z, d, r) => r > 700 ? 0 : d * Math.exp(-r * r / 90000), p => { o.haven = g.haven || p || [inicio[0], inicio[1]] }),
    principal(0), principal(1), principal(2), principal(3), () => { todos = [o.haven, o.mills, o.landing, o.gap, o.ridge]; menores() }])
}
// ---------- caminos: el paso más barato por el terreno ----------
function vlTerreno(g, ag) {
  var n = 2, nx = Math.floor((g.nx - 1) / n) + 1, nz = Math.floor((g.nz - 1) / n) + 1, c = [], h = [], i, j
  for (j = 0; j < nz; j++) for (i = 0; i < nx; i++) { c.push(1 + 6 * ag[j * n * g.nx + i * n]); h.push(g.alto[j * n * g.nx + i * n]) }
  // los caminos rodean las casas de campo que ya están puestas
  ;(g.evita || []).forEach(p => { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var u = Math.round((p[0] - g.x0) / (g.paso * n)) + a, v = Math.round((p[1] - g.z0) / (g.paso * n)) + b; if (u >= 0 && v >= 0 && u < nx && v < nz) c[v * nx + u] = Math.max(c[v * nx + u], a || b ? 4 : 60) } })
  return { nx: nx, nz: nz, paso: g.paso * n, x0: g.x0, z0: g.z0, costo: c, alto: h }
}
var VL_DX = [1, -1, 0, 0, 1, 1, -1, -1], VL_DZ = [0, 0, 1, -1, 1, -1, 1, -1]
// hechas: { lista: { 'cx,cz': [puntos] } } de los caminos ya trazados, para empalmar; null si no empalma
function vlRutaP(C, t, a, b, hechas, fin) {
  var G = new Array(t.nx * t.nz), de = {}, ya = {}, q = [], s, f, fx, fz
  var nodo = p => Math.max(0, Math.min(t.nz - 1, Math.round((p[1] - t.z0) / t.paso))) * t.nx + Math.max(0, Math.min(t.nx - 1, Math.round((p[0] - t.x0) / t.paso)))
  var mete = (c, w) => { var e = q.length, p, u; q.push([c, w]); while (e > 0) { p = (e - 1) >> 1; if (q[p][0] <= q[e][0]) break; u = q[p]; q[p] = q[e]; q[e] = u; e = p } }
  var saca = () => { var r = q[0], z = q.pop(), e = 0, h; if (q.length) { q[0] = z; for (;;) { h = 2 * e + 1; if (h >= q.length) break; if (h + 1 < q.length && q[h + 1][0] < q[h][0]) h++; if (q[e][0] <= q[h][0]) break; z = q[e]; q[e] = q[h]; q[h] = z; e = h } } return r }
  s = nodo(a); f = nodo(b); fx = f % t.nx; fz = Math.floor(f / t.nx); G[s] = 0; mete(0, s)
  C.luego([() => {
    for (var m = 0; m < 24; m++) {
      if (!q.length) return true
      var n = saca()[1]; if (n == f) return true
      if (ya[n]) continue; ya[n] = 1
      var x = n % t.nx, z = Math.floor(n / t.nx), k, X, Z, v, w
      for (k = 0; k < 8; k++) {
        X = x + VL_DX[k]; Z = z + VL_DZ[k]; if (X < 0 || Z < 0 || X >= t.nx || Z >= t.nz) continue
        v = Z * t.nx + X; if (ya[v]) continue; w = G[n] + (k < 4 ? 1 : 1.414) * (t.costo[v] + Math.abs(t.alto[v] - t.alto[n]) * 0.2)
        if (G[v] === undefined || w < G[v]) { G[v] = w; de[v] = n; mete(w + 1.25 * Math.sqrt((X - fx) * (X - fx) + (Z - fz) * (Z - fz)), v) }
      }
    }
    return false
  }, () => {
    var p = [], n, m, i, k, final = b
    for (n = f; n != s && n !== undefined; n = de[n]) p.push([t.x0 + (n % t.nx) * t.paso, t.z0 + Math.floor(n / t.nx) * t.paso])
    p.push(a); p.reverse()
    if (hechas) for (i = 2; i < p.length; i++) { k = vlVecino(hechas, p[i], 110); if (k) { p = p.slice(0, i); final = k; break } }
    if (p.length > 6) { m = [a]; for (i = 2; i < p.length - 2; i += 2) m.push(p[i]); m.push(final); p = m } else p = [a, final]
    for (k = 0; k < 2; k++) { m = [p[0]]; for (i = 0; i < p.length - 1; i++) [0.25, 0.75].forEach(w => { m.push([p[i][0] * (1 - w) + p[i + 1][0] * w, p[i][1] * (1 - w) + p[i + 1][1] * w]) }); m.push(p[p.length - 1]); p = m }
    fin(p.map(o => [Math.round(o[0]), Math.round(o[1])]))
  }])
}
// puntos guardados por casilla de 128, para no recorrerlos todos
function vlAnota(h, l) { l.forEach(p => { var k = Math.floor(p[0] / 128) + ',' + Math.floor(p[1] / 128); (h[k] = h[k] || []).push(p) }) }
function vlVecino(h, p, max) {
  var a = Math.floor(p[0] / 128), b = Math.floor(p[1] / 128), i, j, l, k, d, r = null
  for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) { l = h[(a + i) + ',' + (b + j)]; if (l) for (k = 0; k < l.length; k++) { d = vlDist(l[k], p); if (d < max) { max = d; r = l[k] } } }
  return r
}
// dos caminos que van casi juntos son uno solo: los puntos cercanos pasan a los del que ya está
function vlPega(h, c, max) {
  var o = [], i, k, u
  for (i = 0; i < c.length; i++) { k = i == 0 || i == c.length - 1 ? c[i] : vlVecino(h, c[i], max) || c[i]; u = o[o.length - 1]; if (!u || u[0] != k[0] || u[1] != k[1]) o.push(k) }
  return o
}
function vlAbarata(t, c) {                                        // por donde ya hay ruta cuesta la mitad, así el próximo la aprovecha
  c.forEach(p => { var k = Math.round((p[1] - t.z0) / t.paso) * t.nx + Math.round((p[0] - t.x0) / t.paso); if (t.costo[k] > 0.5) t.costo[k] = 0.5 })
}
// un camino menor no cruza un mar: con más de 480 bloques seguidos de agua no se traza, y ese pueblo queda como isla. La ruta 9 se hace siempre, con puentes
function vlCruzaMar(g, p) {
  var i, k, n, seg = 0, d
  for (i = 0; i < p.length - 1; i++) { d = vlDist(p[i], p[i + 1]); n = Math.max(1, Math.round(d / g.paso)); for (k = 0; k < n; k++) { seg = g.agua[vlIndice(g, p[i][0] + (p[i + 1][0] - p[i][0]) * k / n, p[i][1] + (p[i + 1][1] - p[i][1]) * k / n)] > 0 ? seg + d / n : 0; if (seg > 480) return true } }
  return false
}
// ---------- alrededor de una casa ----------
// g.lote: los chunks donde Larkin ya tiene un edificio. g.cajas: esos mismos lotes, [x0, z0, x1, z1] con su margen: más ancho en las casas sueltas, y en el pueblo menos que media calle. El terreno se mira cada 64 bloques y la línea después se suaviza: sin esto cortaba la esquina de una casa
function vlCruzaCaja(a, b, c) {                                  // ¿el tramo entra en la caja? Ir por el borde no es entrar
  var t0 = 0, t1 = 1, i, d, u, v, e = 0.01; for (i = 0; i < 2; i++) { d = b[i] - a[i]; if (Math.abs(d) < 1e-9) { if (a[i] <= c[i] + e || a[i] >= c[i + 2] - e) return false; continue } u = (c[i] + e - a[i]) / d; v = (c[i + 2] - e - a[i]) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)) }
  return t0 < t1
}
function vlRodea(l, cajas) {
  if (!cajas || !cajas.length) return l
  // solo se miran los tramos que andan cerca de alguna caja: del primero al último
  var T = [1e9, 1e9, -1e9, -1e9], i0, i1, rango = () => { var i, a, b; i0 = -1; i1 = -2; for (i = 0; i < l.length - 1; i++) { a = l[i]; b = l[i + 1]; if (Math.max(a[0], b[0]) < T[0] || Math.min(a[0], b[0]) > T[2] || Math.max(a[1], b[1]) < T[1] || Math.min(a[1], b[1]) > T[3]) continue; if (i0 < 0) i0 = i; i1 = i } }
  cajas.forEach(c => { T[0] = Math.min(T[0], c[0]); T[1] = Math.min(T[1], c[1]); T[2] = Math.max(T[2], c[2]); T[3] = Math.max(T[3], c[3]) }); rango(); if (i0 < 0) return l
  for (var vez = 0, hubo = true; vez < 3 && hubo; vez++) { hubo = false; cajas.forEach(c => {
    var i, a = -1, b = -1, e, m, n, k, d, L, ok, s, dentro = p => p[0] > c[0] && p[0] < c[2] && p[1] > c[1] && p[1] < c[3]
    for (i = i0; i <= i1; i++) if (vlCruzaCaja(l[i], l[i + 1], c)) { if (a < 0) a = i; b = i + 1 } if (a < 0 || dentro(l[a]) || dentro(l[b])) return      // empieza o termina ahí
    e = [[c[0], c[1]], [c[2], c[1]], [c[2], c[3]], [c[0], c[3]]]; m = null
    // la vuelta más corta por las esquinas, para un lado o para el otro, y mejor si no se mete en otra
    for (i = 0; i < 4; i++) for (s = 1; s < 4; s += 2) for (n = 1; n < 4; n++) { L = [l[a]]; for (k = 0; k < n; k++) L.push(e[(i + k * s) % 4]); L.push(l[b]); d = 0; ok = true; for (k = 1; k < L.length; k++) { d += vlDist(L[k - 1], L[k]); if (vlCruzaCaja(L[k - 1], L[k], c)) ok = false } if (!ok || (m && d >= m[0])) continue; for (k = 1; k < L.length; k++) cajas.forEach(o => { if (o !== c && vlCruzaCaja(L[k - 1], L[k], o)) d += 1000 }); if (!m || d < m[0]) m = [d, L] }
    if (m) { l = l.slice(0, a).concat(m[1], l.slice(b + 1)); hubo = true; rango() }
  }) }
  return l
}
// donde la calle empalma con el campo, o con la vuelta a una casa, la línea podía avanzar unos pasos y volver sobre sí misma. Ese punto sobra, si el atajo no pisa una casa
function vlSinPuntas(l, cajas) {
  var i = 1, a, b, c, m, n; l = l.slice()
  while (i < l.length - 1) {
    a = l[i - 1]; b = l[i]; c = l[i + 1]; m = vlDist(a, b); n = vlDist(b, c)
    if (Math.min(m, n) <= 48 && (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]) <= -0.6 * m * n && !(cajas || []).some(q => vlCruzaCaja(a, c, q) && !vlCruzaCaja(a, b, q) && !vlCruzaCaja(b, c, q))) { l.splice(i, 1); if (i > 1) i-- } else i++
  }
  return l
}
// ---------- dentro de una ciudad ----------
// La ruta se traza por el terreno, pero en una ciudad ya hay calles: ahí la línea del papel sigue las verdaderas. g.calle(cx, cz): 0 no es calle, 1 calle, 2 avenida; sin plano de calles no se toca nada. Una pieza grande de Larkin tapa las calles que tendría debajo.
// he.calle: las calles que ya usa otra ruta, que valen la mitad para que las dos vayan juntas
function vlCallesP(C, g, c, he, fin) {
  if (!g.calle || c.length < 2) { fin(vlRodea(c, g.cajas)); return }
  var lote = (x, z) => !!(g.lote && g.lote[x + ',' + z]), en = p => g.ciudad[vlIndice(g, p[0], p[1])] > 0 || lote(Math.floor(p[0] / 16), Math.floor(p[1] / 16)), sirve = (x, z) => en([x * 16 + 8, z * 16 + 8]) && !lote(x, z) && g.calle(x, z), o = [], i = 0, j, tr = [], u = he.calle = he.calle || {}
  while (i < c.length) { j = i; while (j + 1 < c.length && en(c[j + 1]) == en(c[i])) j++; tr.push([en(c[i]), c.slice(i, j + 1)]); i = j + 1 }
  // la calle más cercana a un punto, hasta 4 chunks
  var cerca = p => { var x = Math.floor(p[0] / 16), z = Math.floor(p[1] / 16), a, b, d, m = 1e9, r = null; for (a = -4; a <= 4; a++) for (b = -4; b <= 4; b++) { d = vlDist([(x + a) * 16 + 8, (z + b) * 16 + 8], p); if (d < m && sirve(x + a, z + b)) { m = d; r = [x + a, z + b] } } return r }
  C.luego(tr.map((t, n) => () => {
    var p = t[1], a, b; if (!t[0]) { o = o.concat(p); return }
    // por donde entra y por donde sale: medido desde el borde, para que la ruta del campo llegue hasta la primera calle
    a = cerca(n ? [(p[0][0] + tr[n - 1][1][tr[n - 1][1].length - 1][0]) / 2, (p[0][1] + tr[n - 1][1][tr[n - 1][1].length - 1][1]) / 2] : p[0]) || cerca(p[0]); b = cerca(n < tr.length - 1 ? [(p[p.length - 1][0] + tr[n + 1][1][0][0]) / 2, (p[p.length - 1][1] + tr[n + 1][1][0][1]) / 2] : p[p.length - 1]) || cerca(p[p.length - 1])
    if (!a || !b) { o = o.concat(p); return }
    vlPorCalles(C, g, sirve, a, b, p, u, null, l => {
      if (l) { o = o.concat(l); return }
      // las calles no llegan de una a otra (un río, un parque, el borde): se cruza lo menos posible, y nunca un edificio de Larkin
      vlPorCalles(C, g, sirve, a, b, p, u, (x, z) => lote(x, z) ? 0 : g.ciudad[vlIndice(g, x * 16 + 8, z * 16 + 8)] > 0 ? 12 : g.agua[vlIndice(g, x * 16 + 8, z * 16 + 8)] > 0 ? 5 : 2.5, l => { o = o.concat(l || p) })
    })
  }).concat([() => { fin(vlSinPuntas(vlRodea(vlSinPuntas(o.filter((q, k) => !k || q[0] != o[k - 1][0] || q[1] != o[k - 1][1]), g.cajas), g.cajas), g.cajas)) }]))
}
// de una calle a otra, de chunk en chunk. Prefiere avenidas, no doblar y no apartarse de la línea que ya había. Devuelve el medio de la calzada cada dos chunks y en cada esquina, o null si no se llega
// fuera(cx, cz): lo que cuesta un chunk que no es calle, o 0 si no se puede; null: solo calles
function vlPorCalles(C, g, sirve, a, b, p, u, fuera, fin) {
  var q = [[0, a[0], a[1], -1]], G = {}, de = {}, ya = {}, f = null, cl = (x, z, d) => x + ',' + z + ',' + d, D = [[1, 0], [-1, 0], [0, 1], [0, -1]], n = 0
  var lejos = (x, z) => { var m = 1e9, i, d; for (i = 0; i < p.length; i += 2) { d = Math.abs(p[i][0] - x * 16 - 8) + Math.abs(p[i][1] - z * 16 - 8); if (d < m) m = d } return m / 16 }
  var mete = e => { var i = q.length, h, t; q.push(e); while (i > 0) { h = (i - 1) >> 1; if (q[h][0] <= q[i][0]) break; t = q[h]; q[h] = q[i]; q[i] = t; i = h } }
  var saca = () => { var r = q[0], z = q.pop(), i = 0, h; if (q.length) { q[0] = z; for (;;) { h = 2 * i + 1; if (h >= q.length) break; if (h + 1 < q.length && q[h + 1][0] < q[h][0]) h++; if (q[i][0] <= q[h][0]) break; z = q[i]; q[i] = q[h]; q[h] = z; i = h } } return r }
  C.luego([() => {
    for (var m = 0; m < 6; m++) {
      if (!q.length || n++ > (fuera ? 12000 : 6000)) return true
      var e = saca(), k = cl(e[1], e[2], e[3]), d, x, z, s, w, v, c; if (ya[k]) continue; ya[k] = 1; if (e[1] == b[0] && e[2] == b[1]) { f = k; return true }
      for (d = 0; d < 4; d++) { x = e[1] + D[d][0]; z = e[2] + D[d][1]; v = cl(x, z, d); if (ya[v]) continue; s = sirve(x, z); c = s == 2 ? 1 : s ? 1.25 : fuera ? fuera(x, z) : 0; if (!c) continue; w = e[0] + c * (u[x + ',' + z] ? 0.5 : 1) * (1 + 0.12 * lejos(x, z)) + (e[3] >= 0 && e[3] != d ? 2 : 0); if (G[v] === undefined || w < G[v]) { G[v] = w; de[v] = k; mete([w, x, z, d]) } }
    }
    return false
  }, () => {
    var l = [], o = [], i, k, t; if (!f) { fin(null); return }
    for (k = f; k !== undefined; k = de[k]) { t = k.split(','); l.push([Number(t[0]), Number(t[1])]) } l.reverse(); l.forEach(t => { if (!fuera || sirve(t[0], t[1])) u[t[0] + ',' + t[1]] = 1 })
    for (i = 0; i < l.length; i++) if (i == 0 || i == l.length - 1 || i % 2 == 0 || l[i + 1][0] - l[i][0] != l[i][0] - l[i - 1][0] || l[i + 1][1] - l[i][1] != l[i][1] - l[i - 1][1]) o.push([l[i][0] * 16 + 8, l[i][1] * 16 + 8])
    fin(o)
  }])
}
function vlCaminosP(C, g, P, ag, fin) {
  var t = vlTerreno(g, ag), r = [], he = {}, o = P.pueblos, nodos = VL_CLAVE.concat(['haven']).map(k => o[k])
  var l = VL_CLAVE.map(k => ['haven', k]).concat(VL_CLAVE.map((k, i) => [k, VL_CLAVE[(i + 1) % 4]])).map(q => () => vlRutaP(C, t, o[q[0]], o[q[1]], null, c => { vlCallesP(C, g, vlPega(he, c, 130), he, c => { r.push({ t: 0, p: c, a: q[0], b: q[1] }); vlAnota(he, c); vlAbarata(t, c) }) }))
  P.menores.forEach((q, i) => { l.push(() => { var b = nodos[0]; nodos.forEach(n => { if (vlDist(n, q) < vlDist(b, q)) b = n }); vlRutaP(C, t, q, b, he, c => { if (vlCruzaMar(g, c)) return; vlCallesP(C, g, c, he, c => { r.push({ t: i < 9 ? 1 : 2, p: c, a: 'm' + i }); vlAnota(he, c); nodos.push(q) }) }) }) })
  P.menores.slice(0, 8).forEach(q => { var ex = Math.abs(q[0]) / -g.x0, ez = Math.abs(q[1]) / -g.z0; if (Math.max(ex, ez) < 0.6) return; var f = ex > ez ? [q[0] > 0 ? -g.x0 : g.x0, q[1]] : [q[0], q[1] > 0 ? -g.z0 : g.z0]; l.push(() => vlRutaP(C, t, q, f, null, c => { if (!vlCruzaMar(g, c)) vlCallesP(C, g, c, he, c => { r.push({ t: 2, p: c }) }) })) })
  l.push(() => { if (he.calle) g.usadas = he.calle; fin(r) }); C.luego(l)
}
// ---------- qué hay en cada lugar ----------
// historia: [{ id, que, pueblo, dist, ruta, agua, alto, llano }]; cada pueblo menor recibe dos servicios, así ningún nombre queda vacío
function vlLugaresP(C, g, P, cam, historia, fin) {
  var o = [], k, en = (a, x, z) => a[vlIndice(g, x, z)], lim = p => Math.abs(p[0]) < -g.x0 - 150 && Math.abs(p[1]) < -g.z0 - 150, vec = [[1, 0], [-1, 0], [0, 1], [0, -1]]
  var prC = {}, edC = {}, caja = (m, p) => { var k = Math.floor(p[0] / 512) + ',' + Math.floor(p[1] / 512); (m[k] = m[k] || []).push(p) }
  cam.forEach(c => { c.p.forEach(p => caja(prC, p)) })
  for (k in g.hay) g.hay[k].forEach((p, i) => { if (lim(p)) o.push({ q: k, x: p[0], z: p[1], id: k + '_mundo' + i, real: 1, n: 1 }) })
  var pon = (h, c, nivel) => () => {
    var me = null, mp = 1e9, li = [], a, r, libre = h.agua || h.alto || h.llano, cerca = [], cx = Math.floor(c[0] / 512), cz = Math.floor(c[1] / 512), i, j
    for (i = -2; i < 3; i++) for (j = -2; j < 3; j++) { a = prC[(cx + i) + ',' + (cz + j)]; if (a) cerca = cerca.concat(a) }
    var mira = (q, d) => {
      var p = Math.abs(d - h.dist) / 60, i, u, v, e, m; if (p > mp || !lim(q)) return
      for (i = 0; i < o.length; i++) { u = q[0] - o[i].x; v = q[1] - o[i].z; if (u * u + v * v < 67600) p += 9 } if (d < 100) p += 6
      if (p > mp + 14 || en(g.agua, q[0], q[1]) > 0.5) return
      if (h.ruta || !nivel) { m = 1e12; for (i = 0; i < cerca.length; i++) { u = cerca[i][0] - q[0]; v = cerca[i][1] - q[1]; e = u * u + v * v; if (e < m) m = e } m = Math.sqrt(m); p += h.ruta ? m / 14 : m < 45 ? 3 : 0 }
      if (h.agua) { m = 0; vec.forEach(e => { m = Math.max(m, en(g.agua, q[0] + 48 * e[0], q[1] + 48 * e[1])) }); p += 14 * (1 - m) }
      if (h.alto) p -= en(g.alto, q[0], q[1]) / 9
      if (h.llano) vec.forEach(e => { p += Math.abs(en(g.alto, q[0] + 60 * e[0], q[1] + 60 * e[1]) - en(g.alto, q[0], q[1])) / 3 })
      if (p < mp) { mp = p; me = q }
    }
    // candidatos en cajones de 30 bloques según cuánto se apartan de la distancia pedida: se empieza por el mejor y se corta cuando ninguno puede ganar
    var caj = [], guarda = q => { var d = vlDist(q, c), n; if (d > 950) return; n = Math.floor(Math.abs(d - h.dist) / 30); (caj[n] = caj[n] || []).push([q, d]) }
    if (libre) for (r = 90; r < 900; r += 40) for (a = 0; a < 24; a++) guarda([Math.round(c[0] + r * Math.cos(a * 0.2618)), Math.round(c[1] + r * Math.sin(a * 0.2618))])
    else for (i = -2; i < 3; i++) for (j = -2; j < 3; j++) { a = edC[(cx + i) + ',' + (cz + j)]; if (a) li = li.concat(a) }
    var n = 0, k = 0, tope = h.alto ? 14 : 0
    C.luego([C.partes(li.length, 150, i => guarda(li[i])), () => {
      for (var v = 0; v < 25; v++) { while (n < 34 && (!caj[n] || k >= caj[n].length)) { n++; k = 0 } if (n >= 34 || n * 0.5 > mp + tope) return true; mira(caj[n][k][0], caj[n][k][1]); k++ }
      return false
    }, () => { if (me) o.push({ q: h.que, x: me[0], z: me[1], id: h.id, real: 0, n: nivel }) }])
  }
  var l = historia.map(h => pon(h, P.pueblos[h.pueblo], 0)), serv = ['gas', 'store', 'police', 'gas', 'store', 'army', 'store', 'gas', 'school', 'store']
  P.menores.forEach((c, i) => { l.push(pon({ id: 'm' + i + 'a', que: serv[(i * 2) % 10], dist: 130, ruta: true }, c, 1)); l.push(pon({ id: 'm' + i + 'b', que: serv[(i * 2 + 1) % 10], dist: 300 }, c, 1)) })
  l.unshift(C.partes(g.edif.length, 150, i => caja(edC, g.edif[i]))); l.push(() => fin(o)); C.luego(l)
}
// ¿entra una casa de campo? sin agua y con el suelo parejo. agua(x, z), alto(x, z); x, z: centro; r: medio lado, en bloques
function vlParejo(agua, alto, x, z, r, max) {
  var lo = 1e9, hi = -1e9, i, j, a, b, h
  for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) { a = x + i * (r + 8); b = z + j * (r + 8); if (agua(a, b)) return false; h = Number(alto(a, b)); lo = Math.min(lo, h); hi = Math.max(hi, h); if (hi - lo > (max || 6)) return false }
  return true
}
// La altura del juego es la del primer aire, y el agua cuenta como suelo: sobre el mar da 63, nunca menos. Hasta ahí, es agua (o una playa al ras).
var VL_MAR = 63
// dónde fundar un pueblo de radio r: seco, parejo y lo más cerca posible de 0, 0. Mira una altura cada 64 bloques. Devuelve hasta 'cuantos' sitios, del mejor al peor
function vlSitio(alto, lejos, r) { return vlSitios(alto, lejos, r, 1)[0] || null }
function vlSitios(alto, lejos, r, cuantos) {
  var P = 64, R = Math.ceil(r / P), M = Math.ceil(lejos / P), n = 2 * (R + M) + 1, h = [], i, j, a, b, v, q, agua, suma, dif, l = [], o = []
  for (j = 0; j < n; j++) for (i = 0; i < n; i++) h.push(Number(alto((i - R - M) * P, (j - R - M) * P)))
  for (j = R; j < n - R; j++) for (i = R; i < n - R; i++) {
    q = 0; agua = 0; suma = 0; dif = 0
    for (b = -R; b <= R; b++) for (a = -R; a <= R; a++) if (a * a + b * b <= R * R) { v = h[(j + b) * n + i + a]; q++; suma += v; if (v <= VL_MAR) agua++ }
    suma /= q; for (b = -R; b <= R; b++) for (a = -R; a <= R; a++) if (a * a + b * b <= R * R) dif += Math.abs(h[(j + b) * n + i + a] - suma)
    a = (i - R - M) * P; b = (j - R - M) * P; v = (1 - 6 * agua / q) / (1 + dif / q / 6) * Math.exp(-(a * a + b * b) / (3.4 * lejos * lejos))
    if (v > 0.12) l.push([a, b, v])
  }
  l.sort((p, s) => s[2] - p[2] || p[0] - s[0] || p[1] - s[1])
  for (i = 0; i < l.length && o.length < cuantos; i++) { for (j = 0; j < o.length && vlDist(o[j], l[i]) >= 192; j++); if (j == o.length) o.push([l[i][0], l[i][1]]) }
  return o
}
function vlLejos(caminos, x, z, r) {                             // ningún camino le pasa por encima
  var i, j, a, b, dx, dz, L, t
  for (i = 0; i < caminos.length; i++) for (j = 0; j < caminos[i].p.length - 1; j++) {
    a = caminos[i].p[j]; b = caminos[i].p[j + 1]; dx = b[0] - a[0]; dz = b[1] - a[1]; L = dx * dx + dz * dz || 1; t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L))
    if (vlDist([a[0] + dx * t, a[1] + dz * t], [x, z]) < r * 1.42 + 8) return false
  }
  return true
}
// los lugares de Larkin pasan a la manzana de su mismo uso más cercana al cruce: el ícono queda sobre el edificio de verdad. l.p: ya está puesto
function vlLarkinLugares(lugares, k) {
  var usos = { parada: ['parada'], tienda: ['tienda', 'supermercado'], comisaria: ['comisaria'] }, cx = k.c[0] * 16 + 8, cz = k.c[1] * 16 + 8, ya = {}
  var cen = m => [m[1] * 16 + m[5] * 8, m[2] * 16 + m[6] * 8], pon = (l, m) => { var c = cen(m); ya[m[1] + ',' + m[2]] = 1; l.f = [m[0], m[1], m[2]]; l.x = c[0]; l.z = c[1]; l.p = 1; return l }
  lugares.forEach(l => {
    var u = usos[l.id], me = null, mp = 1e9; if (!u) return
    k.m.forEach(m => { var d = vlDist(cen(m), [cx, cz]) + 1000 * u.indexOf(m[3]); if (u.indexOf(m[3]) >= 0 && !ya[m[1] + ',' + m[2]] && d < mp) { mp = d; me = m } })
    if (me) pon(l, me)
  })
  // lo que el pueblo tiene además de la historia, y tiene ícono propio, también va en el papel: está en el mundo
  k.m.forEach(m => { var q = { estacion: 'gas', supermercado: 'store', tienda: 'store', hospital: 'hospital', escuela: 'school' }[m[3]]; if (q && !ya[m[1] + ',' + m[2]]) lugares.push(pon({ q: q, x: 0, z: 0, id: 'larkin_' + m[3] + m[1] + '_' + m[2], real: 0, n: 1 }, m)) })
}
// devuelve { paso(): queda algo, r: resultado cuando termina }
function vlHaz(g, inicio, historia, nMenores) {
  var C = vlCola(), o = { paso: C.paso, r: null }
  C.luego([() => vlPueblosP(C, g, inicio, nMenores, (P, ag) => { C.luego([() => vlCaminosP(C, g, P, ag, c => { vlLugaresP(C, g, P, c, historia, l => { o.r = { pueblos: P.pueblos, menores: P.menores, caminos: c, lugares: l } }) })]) })])
  return o
}
function vlTodo(g, inicio, historia, nMenores) { var h = vlHaz(g, inicio, historia, nMenores); while (h.paso()) {} return h.r }
// Lo que el ejército imprimió encima de su hoja. También se construye (valle_ruta.js): una valla en el cordón, un puesto donde la ruta 9 lo cruza y señales a lo largo de la evacuación.
// controles: [x, z, dx, dz] con la dirección de la ruta; señales, igual; puentes: el medio de cada tramo de la ruta 9 sobre agua
// De a pocos puntos por paso, como todo el cálculo: de una vez eran más de 100 ms seguidos
function vlSobre(P, cam, g) { var C = vlCola(), r; vlSobreP(C, P, cam, g, o => { r = o }); while (C.paso()) {} return r }
function vlSobreP(C, P, cam, g, fin) {
  var DP = 6.28318530717958, c = P.haven, r = ['mills', 'landing', 'gap', 'ridge'].map(n => { var x = P[n][0] - c[0], z = P[n][1] - c[1]; return [Math.atan2(z, x), Math.sqrt(x * x + z * z) * 0.76] }), co = [], ev = [], pu = [], con = [], sen = [], pte = [], i, t, s, w, R
  for (i = 0; i <= 72; i++) { t = i / 72 * DP; s = 0; w = 0; r.forEach(q => { var a = t - q[0]; a -= DP * Math.round(a / DP); var v = Math.exp(-a * a / 0.5) + 1e-6; s += v * q[1]; w += v }); R = s / w * (1 + 0.05 * Math.sin(3 * t + 1)); co.push([Math.round(Math.max(-4650, Math.min(4650, c[0] + R * Math.cos(t)))), Math.round(Math.max(-3060, Math.min(3060, c[1] + R * Math.sin(t))))]) }
  var mi = []; for (i = 0; i < 72; i++) mi.push([(co[i][0] + co[i + 1][0]) / 2, (co[i][1] + co[i + 1][1]) / 2])
  var campo = p => { for (var a = -32; a <= 32; a += 32) for (var b = -32; b <= 32; b += 32) { var n = vlIndice(g, p[0] + a, p[1] + b); if (g.agua[n] || g.ciudad[n]) return false } return true }, rumbo = (p, i) => { var a = p[Math.max(0, i - 3)], b = p[Math.min(p.length - 1, i + 3)], L = vlDist(a, b) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L] }
  C.luego(cam.filter(q => q.t == 0).map(q => () => {
    var p = q.p, n = p.length, i, k, d, u, m = 60, me = -1, mojado = -1
    if (q.a == 'haven' && q.b == 'gap') {
      for (i = Math.floor(n * 0.2); i < n * 0.62; i += 9) { u = rumbo(p, i); ev.push([Math.round(p[i][0] + 130 * u[1]), Math.round(p[i][1] - 130 * u[0])]) }
      for (i = Math.floor(n * 0.2); i < n * 0.62; i++) if (campo(p[i]) && (!sen.length || vlDist(sen[sen.length - 1], p[i]) > 220)) { u = rumbo(p, i); sen.push([Math.round(p[i][0]), Math.round(p[i][1]), u[0], u[1]]) }
      if (ev.length > 1) { var a = ev[ev.length - 2], b = ev[ev.length - 1], an = Math.atan2(b[1] - a[1], b[0] - a[0]); pu = [-2.6, 2.6].map(v => [[b[0] + 40 * Math.cos(an), b[1] + 40 * Math.sin(an)], [b[0] + 125 * Math.cos(an + v), b[1] + 125 * Math.sin(an + v)]]) }
    }
    // el cruce con el cordón, corrido hasta 300 bloques por la misma ruta si ahí hay agua o ciudad: un puesto necesita tierra
    C.luego([C.partes(n, 4, j => { for (var h = 0; h < 72; h++) { var e = Math.min(vlDist(co[h], p[j]), vlDist(mi[h], p[j])); if (e < m) { m = e; me = j } } }, () => {
    if (me >= 0) { for (k = 0; k < 2 * n; k++) { i = me + (k & 1 ? -1 : 1) * ((k + 1) >> 1); if (i > 1 && i < n - 2 && vlDist(p[i], p[me]) < 300 && campo(p[i])) break } if (k < 2 * n && con.length < 6 && con.every(c => vlDist(c, p[i]) > 400)) { u = rumbo(p, i); con.push([Math.round(p[i][0]), Math.round(p[i][1]), u[0], u[1]]) } }
    for (i = 0; i <= n; i++) { d = i < n && g.agua[vlIndice(g, p[i][0], p[i][1])]; if (d && mojado < 0) mojado = i; if (!d && mojado >= 0) { k = (mojado + i - 1) >> 1; if (vlDist(p[mojado], p[Math.max(mojado, i - 1)]) > 40 && pte.every(c => vlDist(c, p[k]) > 90)) pte.push([Math.round(p[k][0]), Math.round(p[k][1]), Math.round(vlDist(p[mojado], p[i - 1]))]); mojado = -1 } }
    })])
  }).concat([() => {
    // siempre hay un puesto 3, que tiene su papel (notas_lugares.js): si el agua o las ciudades dejaron menos de tres cruces, se completan en el campo, lo más al medio posible de una ruta 9
    ;[400, 150].forEach(lejos => cam.filter(q => q.t == 0).forEach(q => {
      // declaradas antes del for: en el Rhino del pack, el valor de una variable del encabezado no ve las otras del mismo encabezado
      var p = q.p, n = p.length, j, i, u; for (j = 0, i = 0; j < n - 6 && con.length < 3; j++) {
        i = (n >> 1) + (j & 1 ? -1 : 1) * ((j + 1) >> 1); if (i < 3 || i > n - 4 || !campo(p[i]) || con.some(c => vlDist(c, p[i]) < lejos) || sen.some(c => vlDist(c, p[i]) < 60) || pte.some(c => vlDist(c, p[i]) < c[2] / 2 + 40)) continue
        u = rumbo(p, i); con.push([Math.round(p[i][0]), Math.round(p[i][1]), u[0], u[1]])
      }
    }))
  }]).concat([() => { fin({ cordon: co, evac: ev, punta: pu, controles: con, senales: sen, puentes: pte }) }]))
}
// Un puente cortado por mundo: [x, z, largo, 1], o null. Nunca en la ruta 9 ni al lado de ella: primero en un camino de tierra y, si no hay, en uno estatal. El más cercano a Larkin que no esté pegado a un pueblo ni a un puesto, para que alguien lo encuentre.
// libre(x, z): si ahí no hay ciudad, autopista ni puente de Lost Cities, que lo taparían. Es caro, así que se pregunta al final y del cruce más cercano al más lejano; en cada uno, del medio hacia las orillas
// El largo va del último punto seco del camino al primero del otro lado (uno cada 32 bloques), así que el río es más angosto que eso: libre también mira que haya agua de verdad
var VL_CORTE = { MAX: 480, PUEBLO: 500, RUTA9: 120, ORILLA: 20, PASO: 8 }
function vlCorte(cam, P, so, g, libre) {
  var ciudades = Object.keys(P).map(k => P[k]).filter(c => c && c.length == 2 && !c[0].length), nueve = cam.filter(c => c.t == 0), me = null
  var cerca9 = p => nueve.some(c => { for (var i = 1; i < c.p.length; i++) if (vlDist(c.p[i], p) < VL_CORTE.RUTA9) return true; return false })
  ;[2, 1].forEach(t => {
    var cr = []; if (me) return
    cam.filter(c => c.t == t).forEach(c => {
      for (var p = c.p, i = 0, de = -1, k, L, d; i <= p.length; i++) {
        if (i < p.length && g.agua[vlIndice(g, p[i][0], p[i][1])]) { if (de < 0) de = i; continue }
        if (de < 0) continue
        k = i - 1; L = vlDist(p[de], p[k]); d = de; de = -1; if (d == 0 || i == p.length || L > VL_CORTE.MAX) continue
        cr.push([vlDist(p[(d + k) >> 1], P.haven), p, d - 1, k + 1])
      }
    })
    cr.sort((a, b) => a[0] - b[0]).some(c => {
      var p = c[1], l = [], S = 0, i, j, n, m, a, k
      for (i = c[2]; i < c[3]; i++) { a = vlDist(p[i], p[i + 1]); for (; S < a; S += VL_CORTE.PASO) l.push([p[i][0] + (p[i + 1][0] - p[i][0]) * S / a, p[i][1] + (p[i + 1][1] - p[i][1]) * S / a]); S -= a }
      l.push(p[c[3]]); n = l.length >> 1; k = l.length - 1
      for (j = 0; j <= k * 2; j++) {
        i = n + (j & 1 ? -1 : 1) * ((j + 1) >> 1); if (i < 0 || i > k) continue
        m = l[i]; if (j && Math.min(vlDist(m, l[0]), vlDist(m, l[k])) < VL_CORTE.ORILLA) continue
        if (!libre && !g.agua[vlIndice(g, m[0], m[1])] || ciudades.some(q => vlDist(q, m) < VL_CORTE.PUEBLO) || (so.controles || []).some(q => vlDist(q, m) < 150) || cerca9(m) || libre && !libre(m[0], m[1])) continue
        me = [Math.round(m[0]), Math.round(m[1]), Math.min(260, Math.round(vlDist(l[0], l[k]))), 1]; return true
      }
      return false
    })
  })
  return me
}
if (typeof module !== 'undefined') module.exports = { vlCorte: vlCorte, vlSobre: vlSobre, vlSobreP: vlSobreP, vlTodo: vlTodo, vlHaz: vlHaz, vlSuave: vlSuave, vlSuaveP: vlSuaveP, vlCola: vlCola, vlDist: vlDist, vlIndice: vlIndice }
