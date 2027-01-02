// priority: 100
// Pasa los datos del valle a las texturas que lee el shader, en pasos chicos para que el juego no se trabe. Puro: 'pon' escribe un punto y lo da quien llama (el juego o la prueba).
var MD_T = 8, MD_W = 1200, MD_H = 800, MD_TW = 600, MD_TH = 400          // caminos: 8 bloques por punto; trazos: 16
function mdCola() {
  var q = [], c = { luego: l => { q = l.concat(q) }, quedan: () => q.length, paso: () => { if (!q.length) return false; var f = q.shift(); if (f() === false) q.unshift(f); return true } }
  c.partes = (n, trozo, f, fin) => { var i = 0; return () => { var h = Math.min(n, i + trozo); for (; i < h; i++) f(i); if (i < n) return false; if (fin) fin(); return true } }
  return c
}
// abre los trozos que mandó el servidor (server_scripts/a_valle_codigo.js)
function mdJunta(tx) { var o = { c: '', a: '', j: '' }; tx.forEach(s => { o[s.charAt(0)] += s.substring(1) }); return o }
var MD_X = {}; '0123456789abcdef'.split('').forEach((c, i) => { MD_X[c] = i })
function mdAbre(C, o, g, nx, nz) {                                         // llena g.agua, g.bosque, g.ciudad, g.casa, g.alto
  var hx = (nx - 1) / 2 + 1, H = (i, j) => MD_X[o.a.charAt((j * hx + i) * 2)] * 16 + MD_X[o.a.charAt((j * hx + i) * 2 + 1)]
  g.nx = nx; g.nz = nz; ['agua', 'bosque', 'ciudad', 'casa', 'alto'].forEach(k => { g[k] = new Array(nx * nz) })
  C.luego([C.partes(nz, 1, j => {
    for (var i = 0, n, v, a = j >> 1, b, e = j & 1; i < nx; i++) { n = j * nx + i; v = MD_X[o.c.charAt(n)]; g.agua[n] = v & 1; g.bosque[n] = v & 2 ? 1 : 0; g.ciudad[n] = v & 4 ? 1 : 0; g.casa[n] = v & 8 ? 1 : 0; b = i >> 1
      g.alto[n] = i & 1 || e ? (H(b, a) + H(b + (i & 1), a) + H(b, a + e) + H(b + (i & 1), a + e)) / 4 : H(b, a) }
  })])
}
function mdSuave(C, a, nx, nz, r, fin) {
  var b = new Array(nx * nz), c = new Array(nx * nz), n = 2 * r + 1
  C.luego([
    C.partes(nz, 2, j => { var s = 0, k, i; for (k = -r; k <= r; k++) s += a[j * nx + Math.max(0, Math.min(nx - 1, k))]; for (i = 0; i < nx; i++) { b[j * nx + i] = s / n; s += a[j * nx + Math.min(nx - 1, i + r + 1)] - a[j * nx + Math.max(0, i - r)] } }),
    C.partes(nx, 3, i => { var s = 0, k, j; for (k = -r; k <= r; k++) s += b[Math.max(0, Math.min(nz - 1, k)) * nx + i]; for (j = 0; j < nz; j++) { c[j * nx + i] = s / n; s += b[Math.min(nz - 1, j + r + 1) * nx + i] - b[Math.max(0, j - r) * nx + i] } }, () => fin(c))])
}
function mdMundo(C, g, pon) {                                              // agua, bosque, ciudad suavizada, altura
  var den, ag
  C.luego([() => mdSuave(C, g.ciudad, g.nx, g.nz, 2, a => { den = a }), () => mdSuave(C, g.agua, g.nx, g.nz, 1, a => { ag = a }),   // un río angosto cae entre dos puntos de la grilla: se engorda un poco para que no salga cortado
    () => { C.luego([C.partes(g.nz, 1, j => { for (var i = 0, n; i < g.nx; i++) { n = j * g.nx + i; pon(i, j, Math.round(Math.min(1, Math.max(g.agua[n] * 0.75, ag[n] * 1.3)) * 255), g.bosque[n] ? 255 : 0, Math.round(Math.min(1, den[n]) * 255), Math.max(0, Math.min(255, Math.round(g.alto[n])))) } })]) }])
}
// los tramos que de verdad se dibujan: junta los cortos y rectos. Un punto se saltea solo si la línea no se aparta más de 2 bloques. Sin esto se perdían las esquinas de las calles
function mdTramos(p) {
  var q = [p[0]], i, k, u = 0, a, b, L, va
  for (i = 1; i < p.length - 1; i++) { a = p[u]; b = p[i + 1]; L = Math.sqrt((b[0] - a[0]) * (b[0] - a[0]) + (b[1] - a[1]) * (b[1] - a[1])) || 1; va = L > 160; for (k = u + 1; k <= i && !va; k++) va = Math.abs((p[k][0] - a[0]) * (b[1] - a[1]) - (p[k][1] - a[1]) * (b[0] - a[0])) / L > 2; if (va) { q.push(p[i]); u = i } }
  q.push(p[p.length - 1]); return q
}
// distancia al trazo en bloques x4, solo cerca de la línea. baja(x, z, v) la guarda si es menor a la que había. Junta tramos cortos.
function mdTrazo(C, p, baja, W, H, T, x0, z0) {
  var q = mdTramos(p), m = 63
  C.luego([C.partes(q.length - 1, 1, i => {
    var a = q[i], b = q[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = dx * dx + dz * dz || 1, x, z, t, ex, ez, v
    for (z = Math.max(0, Math.floor((Math.min(a[1], b[1]) - m - z0) / T)); z <= Math.min(H - 1, Math.ceil((Math.max(a[1], b[1]) + m - z0) / T)); z++)
      for (x = Math.max(0, Math.floor((Math.min(a[0], b[0]) - m - x0) / T)); x <= Math.min(W - 1, Math.ceil((Math.max(a[0], b[0]) + m - x0) / T)); x++) {
        ex = x0 + (x + 0.5) * T; ez = z0 + (z + 0.5) * T; t = Math.max(0, Math.min(1, ((ex - a[0]) * dx + (ez - a[1]) * dz) / L)); ex -= a[0] + t * dx; ez -= a[1] + t * dz; v = Math.round(Math.sqrt(ex * ex + ez * ez) * 4); if (v < 255) baja(x, z, v) }
  })])
}
// las rutas dentro del plano de Larkin: tramos derechos, solo donde el plano pinta calle. En bloques desde el centro del pueblo: [x0, z0, x1, z1, tipo de camino]
function mdEnPlano(cam, k) {
  var ox = k.c[0] * 16 + 8, oz = k.c[1] * 16 + 8, z = k.m.filter(m => m[3] != 'suelta').map(m => [(m[1] - k.c[0]) * 16 - 20, (m[2] - k.c[1]) * 16 - 20, (m[1] - k.c[0]) * 16 + m[5] * 16 + 4, (m[2] - k.c[1]) * 16 + m[6] * 16 + 4]), o = []
  var hay = (x, y) => z.some(q => x >= q[0] && x <= q[2] && y >= q[1] && y <= q[3])
  cam.forEach(c => { var p = mdTramos(c.p), i, j, n, a, b, x, y, u, v, s; for (i = 1; i < p.length; i++) {
    a = p[i - 1]; b = p[i]; u = b[0] - a[0]; v = b[1] - a[1]; if (Math.min(Math.abs(u), Math.abs(v)) > 2) continue; n = Math.max(1, Math.round(Math.max(Math.abs(u), Math.abs(v)) / 4)); s = null
    for (j = 0; j <= n; j++) { x = a[0] + u * j / n - ox; y = a[1] + v * j / n - oz; if (hay(x, y)) { if (s) { s[2] = x; s[3] = y } else o.push(s = [x, y, x, y, c.t]) } else s = null }
  } })
  return o.map(q => [Math.round(Math.min(q[0], q[2])), Math.round(Math.min(q[1], q[3])), Math.round(Math.max(q[0], q[2])), Math.round(Math.max(q[1], q[3])), q[4]])
}
// lo que repasó Odell: la ruta 9 que sale de Larkin, corrida para no taparla. Lo del ejército lo calcula el servidor, porque también lo construye (a_valle_calc.js, vlSobre)
function mdAzul(cam) { return cam.filter(q => q.t == 0 && q.a == 'haven').map(q => { var o = [], n = q.p.length, i, a, b, g; for (i = 0; i < n; i += 3) { a = q.p[Math.max(0, i - 4)]; b = q.p[Math.min(n - 1, i + 4)]; g = Math.atan2(b[1] - a[1], b[0] - a[0]); o.push([q.p[i][0] - 40 * Math.sin(g), q.p[i][1] + 40 * Math.cos(g)]) } return o }) }
// las casitas del folleto: cada una es un edificio verdadero del mundo (el servidor preguntó por ese chunk). Una por cuadro de 4 x 4 celdas, para que no se tapen. Devuelve [x, z] en bloques
function mdCasas(g) {
  var o = [], ya = {}, i, j, k; for (j = 0; j < g.nz; j++) for (i = 0; i < g.nx; i++) if (g.casa[j * g.nx + i]) { k = (i >> 2) + ',' + (j >> 2); if (ya[k]) continue; ya[k] = 1; o.push([(i - (g.nx - 1) / 2) * 32 + 8, (j - (g.nz - 1) / 2) * 32 + 8]) }
  return o
}
// las lomas: donde el terreno tiene de verdad una cima. La más alta en 192 bloques a la redonda, de 92 o más, y al menos 14 por encima de lo más bajo que la rodea
function mdLomas(g) {
  var o = [], i, j, a, b, v, h, lo, ok; for (j = 6; j < g.nz - 6; j += 2) for (i = 6; i < g.nx - 6; i += 2) {
    h = g.alto[j * g.nx + i]; if (h < 92 || g.ciudad[j * g.nx + i]) continue; lo = h; ok = true
    for (b = -6; ok && b <= 6; b += 2) for (a = -6; a <= 6; a += 2) { v = g.alto[(j + b) * g.nx + i + a]; if (v > h || (v == h && (b < 0 || (b == 0 && a < 0)))) { ok = false; break } if (v < lo) lo = v }
    if (ok && h - lo >= 14) o.push([(i - (g.nx - 1) / 2) * 32, (j - (g.nz - 1) / 2) * 32])
  }
  return o
}
// lo que viaja en el color del vértice hasta papel.fsh. Mugre del módulo común (0 a 4, con decimales si la opción está en baja; sin módulo, limpio)
function mdMugre(s) {
  var n = (v, m) => { v = Math.round(Number(v)); return v > 0 ? Math.min(m, v) : 0 }
  return s ? [3 * n(s.barro, 4) + 15 * n(s.sangre, 4) + 75 * n(Number(s.seca) * 2, 2), Number(s.mojado) >= 0.5 ? 128 : 0] : [0, 0]
}
// e: hoja 0 a 2 · luz del pliegue 0 a 1 · azul: Odell ya repasó la ruta · ang: hacia dónde queda The Ridge
function mdColor(e, luz, mugre, azul, ang) { var a = ang / 6.283185307; a = a - Math.floor(a); return ((255 << 24) | ((e + mugre[0]) << 16) | ((Math.round(luz * 127) + mugre[1]) << 8) | Math.round((azul ? 128 : 0) + a * 127)) | 0 }
// la valla del cordón se construye en tierra y fuera de las ciudades: la línea impresa se corta en los mismos lugares. Devuelve tramos
function mdCorta(g, l) {
  var o = [], t = [], i, k, n, x, z, q, c = (x, z) => { q = Math.max(0, Math.min(g.nz - 1, Math.round((z + 3200) / 32))) * g.nx + Math.max(0, Math.min(g.nx - 1, Math.round((x + 4800) / 32))); return g.agua[q] || g.ciudad[q] }
  for (i = 0; i < l.length - 1; i++) { n = Math.max(1, Math.round(Math.sqrt(Math.pow(l[i + 1][0] - l[i][0], 2) + Math.pow(l[i + 1][1] - l[i][1], 2)) / 24)); for (k = 0; k < n; k++) { x = l[i][0] + (l[i + 1][0] - l[i][0]) * k / n; z = l[i][1] + (l[i + 1][1] - l[i][1]) * k / n; if (c(x, z)) { if (t.length > 1) o.push(t); t = [] } else t.push([x, z]) } }
  if (t.length > 1) o.push(t); return o
}
// los tramos de la vía ya en la pantalla: [x, y, giro, largo]. en(x, z): del mundo a la pantalla
function mdVia(p, en) { var o = [], i, a, b, dx, dy, L; for (i = 1; i < p.length; i++) { a = en(p[i - 1][0], p[i - 1][1]); b = en(p[i][0], p[i][1]); dx = b[0] - a[0]; dy = b[1] - a[1]; L = Math.sqrt(dx * dx + dy * dy); if (L > 0.5) o.push([a[0], a[1], Math.atan2(dy, dx), L]) } return o }
// dónde escribir al lado de una marca, sin tapar lo impreso ni salir de la hoja. p: la marca; w, h: el texto; d: cuánto se aparta; cajas: [x, y, ancho, alto]. Devuelve [dx, dy] hasta el comienzo y el medio del texto
function mdHueco(p, w, h, d, cajas, dentro) {
  var m = 1e9, b = null; [[d, -h / 2], [-d - w, -h / 2], [-w / 2, d], [-w / 2, -d - h], [d, d * 0.8], [d, -d * 0.8 - h]].forEach((o, i) => {
    var x = p[0] + o[0], y = p[1] + o[1], v = i; cajas.forEach(r => { if (x < r[0] + r[2] && x + w > r[0] && y < r[1] + r[3] && y + h > r[1]) v += 10 }); if (!dentro(x, y) || !dentro(x + w, y + h)) v += 100
    if (v < m) { m = v; b = [o[0], o[1] + h / 2] }
  }); return b
}
// Un dibujo de lado l que cae sobre algo escrito se corre lo menos posible, hasta dos veces su tamaño. Si no hay sitio, se queda donde va
function mdCorre(p, l, cajas, dentro) {
  var libre = (x, y) => dentro(x, y) && !cajas.some(r => x - l / 2 < r[0] + r[2] && x + l / 2 > r[0] && y - l / 2 < r[1] + r[3] && y + l / 2 > r[1]), d, i, o; if (libre(p[0], p[1])) return p
  for (d = 1; d <= 8; d++) for (i = 0; i < 8; i++) { o = [[0, -1], [0, 1], [1, 0], [-1, 0], [1, -1], [-1, -1], [1, 1], [-1, 1]][i]; if (libre(p[0] + o[0] * d * l / 4, p[1] + o[1] * d * l / 4)) return [p[0] + o[0] * d * l / 4, p[1] + o[1] * d * l / 4] }
  return p
}
// Dónde va cada nombre del plano de Larkin, sin pisar un rótulo, un ícono, una nota ni otro nombre. Todo en medidas de la hoja.
// k: el pueblo; o: su centro en la hoja; K: hoja por bloque; h: alto de una línea; cajas: lo que ya está impreso, [x, y, w, h]
// calles: [ancho, de oeste a este, bloque]. Van a la izquierda del pueblo o arriba y giradas; si ahí no entran, del otro lado. edificios: [ancho, x, z, alto]. El que no entra no se dibuja
// devuelve [calles, edificios], cada uno con [x, y] del comienzo y la mitad de la línea, o null
function mdPlano(k, o, K, h, cajas, calles, edificios) {
  var x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, us = cajas.slice(), a = 16 * K, libre = b => { if (us.some(r => b[0] < r[0] + r[2] && b[0] + b[2] > r[0] && b[1] < r[1] + r[3] && b[1] + b[3] > r[1])) return false; us.push(b); return true }
  k.m.forEach(m => { if (m[3] == 'suelta') return; var x = (m[1] - k.c[0]) * 16 - 8, z = (m[2] - k.c[1]) * 16 - 8; x0 = Math.min(x0, x); z0 = Math.min(z0, z); x1 = Math.max(x1, x + m[5] * 16); z1 = Math.max(z1, z + m[6] * 16) })
  x0 = o[0] + x0 * K; x1 = o[0] + x1 * K; z0 = o[1] + z0 * K; z1 = o[1] + z1 * K
  var c = calles.map(s => {
    var w = s[0], y = o[1] + s[2] * K, x = o[0] + s[2] * K
    if (s[1]) { if (y < z0 - 20 * K || y > z1 + 20 * K) return null; return libre([x0 - a - w, y - h / 2, w, h]) ? [x0 - a - w, y] : libre([x1 + a, y - h / 2, w, h]) ? [x1 + a, y] : null }
    if (x < x0 - 20 * K || x > x1 + 20 * K) return null; return libre([x - h / 2, z0 - a - w, h, w]) ? [x, z0 - a] : libre([x - h / 2, z1 + a, h, w]) ? [x, z1 + a + w] : null
  })
  return [c, edificios.map(s => { var x = o[0] + s[1] * K - s[0] / 2, y = o[1] + s[2] * K, r = null; [0, s[3], -s[3], 2 * s[3], -2 * s[3]].forEach(d => { if (!r && libre([x, y + d - s[3] / 2, s[0], s[3]])) r = [x, y + d] }); return r })]
}
if (typeof module !== 'undefined') module.exports = { mdPlano: mdPlano, mdVia: mdVia, mdMugre: mdMugre, mdColor: mdColor, mdCola: mdCola, mdJunta: mdJunta, mdAbre: mdAbre, mdMundo: mdMundo, mdTrazo: mdTrazo, mdAzul: mdAzul, mdCasas: mdCasas, mdLomas: mdLomas, mdCorta: mdCorta }
