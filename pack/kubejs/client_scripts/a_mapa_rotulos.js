// priority: 100
// Dónde va cada ícono y cada palabra sobre el papel, sin pisarse. Puro: no dibuja, devuelve rectángulos en unidades de hoja (1840 x 1070).
var MR_VE = [['hospital', 'police', 'school', 'gas', 'store', 'bus', 'harbor', 'airfield', 'radio'], ['hospital', 'police', 'school', 'gas', 'store', 'bus', 'harbor', 'airfield', 'mill', 'mine', 'fair'], null]   // qué imprime cada hoja; null = todo
var MR_LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]
function mrHoja(ref, e, x, z) { var V = ref.V[e], k = ref.K[e]; return [(V[0] + V[2]) / 2 + x * k, (V[1] + V[3]) / 2 + z * k] }
function mrMundo(ref, e, px, py) { var V = ref.V[e], k = ref.K[e]; return [(px - (V[0] + V[2]) / 2) / k, (py - (V[1] + V[3]) / 2) / k] }
function mrDentro(ref, e, px, py) { var V = ref.V[e]; return px > V[0] && px < V[2] && py > V[1] && py < V[3] }
// d: { pueblos, menores, lugares }; vistos: ids; z: acercamiento. Devuelve { ic: [{q,x,y,s,id,v}], ro: [{k,x,y,w,h}] }
// El papel no promete lo que no está: un lugar se imprime solo si hay algo construido (edificio fijo, pieza de Larkin o edificio del propio mundo)
function mrHay(l) { return !!(l.f || l.p || l.real) }
// dibujo: el rectángulo del dibujo de Toby (mrFilas), para que nadie escriba encima
function mrColoca(ref, e, idi, d, vistos, z, notas, dibujo) {
  var at = ref['rotulos_' + idi], V = ref.V[e], s = Math.pow(z, -0.62), oc = {}, o = { ic: [], ro: [], notas: [], sobre: [] }, B = 40, ca = {}
  var pisa = r => { for (var x = Math.floor(r[0] / B); x <= Math.floor(r[2] / B); x++) for (var y = Math.floor(r[1] / B); y <= Math.floor(r[3] / B); y++) { var l = oc[x + ',' + y]; if (l) for (var i = 0; i < l.length; i++) if (l[i][0] < r[2] && l[i][2] > r[0] && l[i][1] < r[3] && l[i][3] > r[1]) return true } return false }
  var ocupa = r => { for (var x = Math.floor(r[0] / B); x <= Math.floor(r[2] / B); x++) for (var y = Math.floor(r[1] / B); y <= Math.floor(r[3] / B); y++) (oc[x + ',' + y] = oc[x + ',' + y] || []).push(r) }
  var fuera = r => r[0] < V[0] + 5 || r[1] < V[1] + 5 || r[2] > V[2] - 5 || r[3] > V[3] - 5
  ;(d.caminos || []).forEach(c => { for (var i = 0; i < c.p.length; i += 2) { var p = mrHoja(ref, e, c.p[i][0], c.p[i][1]); ca[Math.floor(p[0] / 12) + ',' + Math.floor(p[1] / 12)] = 1 } })   // nadie escribe encima de la ruta
  if (d.via && e > 0) for (var vi = 1; vi < d.via.p.length; vi++) { var va = d.via.p[vi - 1], vb = d.via.p[vi], vn = Math.max(1, Math.round(Math.sqrt(Math.pow(vb[0] - va[0], 2) + Math.pow(vb[1] - va[1], 2)) / 48)); for (var vk = 0; vk <= vn; vk++) { var vp = mrHoja(ref, e, va[0] + (vb[0] - va[0]) * vk / vn, va[1] + (vb[1] - va[1]) * vk / vn); ca[Math.floor(vp[0] / 12) + ',' + Math.floor(vp[1] / 12)] = 1 } }
  var ruta = r => { for (var x = Math.floor(r[0] / 12); x <= Math.floor(r[2] / 12); x++) for (var y = Math.floor(r[1] / 12); y <= Math.floor(r[3] / 12); y++) if (ca[x + ',' + y]) return true; return false }
  if (e == 0) ocupa([0, 1008, 470, 1070])                                  // las dos líneas del pie del folleto
  if (e == 2) ocupa([1190, 1010, 1466, 1070])
  var rotulo = (k, x, y, lejos, obliga, nota) => {
    var a = nota ? null : at[k]; if (!a && !nota) return
    var w = (nota ? nota.w + 6 : a[2] / 2 - 8) * s, h = (nota ? nota.h : a[3] / 2 - 9) * s, i, m, L, r, p = null
    for (m = 0; m < (nota ? 9 : 3) && !p; m++) for (i = 0; i < 8 && !p; i++) { L = MR_LADOS[i]; r = [x + L[0] * (lejos + w / 2 + m * 14 * s) - w / 2, y + L[1] * (lejos * 0.92 + h / 2 + m * 12 * s) - h / 2]; r.push(r[0] + w, r[1] + h); if (!fuera(r) && !pisa(r) && !(nota && ruta(r))) p = r }
    if (!p && obliga) { p = [x - w / 2, y + lejos]; p[0] = Math.max(V[0] + 6, Math.min(V[2] - 6 - w, p[0])); p[1] = Math.min(V[3] - 6 - h, p[1]); p.push(p[0] + w, p[1] + h) }
    if (!p) return
    ocupa(p); if (nota) { o.notas.push({ k: k, x: p[0] + 3 * s, y: p[1], w: w, h: h, s: s }); return }
    w = (p[0] + p[2]) / 2; h = (p[1] + p[3]) / 2; o.ro.push({ k: k, x: w - a[2] / 4 * s, y: h - a[3] / 4 * s, w: a[2] / 2 * s, h: a[3] / 2 * s })
  }
  var li = d.lugares.filter(l => { if (!mrHay(l)) return false; var ve = MR_VE[e] == null || MR_VE[e].indexOf(l.q) >= 0, v = vistos.indexOf(l.id) >= 0; return v || (ve && (l.n == 0 || e > 0)) })
  li = li.filter(l => l.n == 0).concat(li.filter(l => l.n != 0))   // primero los de la historia; sin sort, que en Rhino desordena los empates
  // dos lugares de la historia muy juntos: los íconos se corren lo justo para no tocarse. Al acercar el papel vuelven a su sitio exacto
  var pos = li.map(l => { var p = mrHoja(ref, e, l.x, l.z); return [p[0], p[1], 0, 0] }), sep = 2 * (e == 0 ? 15 : 13) * s + 3 * s, v, a, b, u, w2, f2, nh = li.filter(l => l.n == 0).length, mueve = true
  for (v = 0; v < 12 && mueve; v++) for (mueve = false, a = 0; a < nh; a++) for (b = a + 1; b < nh; b++) {
    u = pos[b][0] - pos[a][0]; w2 = pos[b][1] - pos[a][1]; if (Math.abs(u) >= sep || Math.abs(w2) >= sep) continue; mueve = true
    if (Math.abs(u) >= Math.abs(w2)) { f2 = (sep - Math.abs(u)) / 2 * (u < 0 ? -1 : 1); pos[a][0] -= f2; pos[b][0] += f2 } else { f2 = (sep - Math.abs(w2)) / 2 * (w2 < 0 ? -1 : 1); pos[a][1] -= f2; pos[b][1] += f2 }
  }
  li.forEach((l, il) => {
    var p = pos[il], t = (l.n ? 0.74 : 1) * (e == 0 ? 15 : 13) * s, r = [p[0] - t, p[1] - t, p[0] + t, p[1] + t]
    if (fuera(r) || (l.n && z < 3 && pisa(r))) return
    ocupa(r); o.ic.push({ q: l.q, x: p[0], y: p[1], s: t, id: l.id, n: l.n, v: vistos.indexOf(l.id) >= 0 })
  })
  if (e == 2) {
    ((d.sobre || {}).controles || []).forEach((c, i) => { var p = mrHoja(ref, e, c[0], c[1]), r = [p[0] - 9 * s, p[1] - 30 * s, p[0] + 9 * s, p[1]]; ocupa(r); o.sobre.push({ c: i, x: p[0] - 16 * s, y: p[1] - 32 * s, w: 32 * s, h: 32 * s }) })
  }
  var cl = e == 0 ? 'g' : 'f'
  o.ic.forEach(i => { if (!i.n) rotulo(e + '|' + cl + '|' + i.q, i.x, i.y, i.s + 2 * s, true) })
  for (var k in d.pueblos) { var p = mrHoja(ref, e, d.pueblos[k][0], d.pueblos[k][1]); rotulo(e + '|p|' + k, p[0], p[1], 16 * s, true) }
  if (dibujo) ocupa([dibujo[0], dibujo[1], dibujo[0] + dibujo[2], dibujo[1] + dibujo[3]])
  if (e == 2) [['gap', 6, 'army'], ['mills', 7, 'army'], ['landing', 8, null], ['ridge', 9, 'hospital']].forEach(q => {   // cada unidad, junto a algo que existe: un puesto del ejército, el hospital o un puente. Si no hay, no se imprime
    var P = d.pueblos[q[0]], cu = q[2] ? d.lugares.filter(l => l.q == q[2] && mrHay(l)).map(l => [l.x, l.z]) : (d.sobre || {}).puentes || [], me = null, md = q[2] ? 1700 : 2600, m, a, r, c
    cu.forEach(l => { m = Math.sqrt(Math.pow(l[0] - P[0], 2) + Math.pow(l[1] - P[1], 2)); if (m < md) { md = m; me = l } }); if (!me) return
    c = mrHoja(ref, e, me[0], me[1]); for (m = 26; m < 110; m += 12) for (a = 0; a < 12; a++) { r = [c[0] + m * Math.cos(a * 0.5236 + 0.9) - 40 * s, c[1] + m * Math.sin(a * 0.5236 + 0.9) - 18 * s]; r.push(r[0] + 80 * s, r[1] + 36 * s); if (fuera(r) || pisa(r) || ruta(r)) continue; ocupa(r); o.sobre.push({ c: q[1], x: r[0] - 8 * s, y: r[1] - 6 * s, w: 96 * s, h: 48 * s, en: me }); return } })
  ;(notas || []).forEach(n => { rotulo(n.k, n.x, n.y, 30 * s, true, n) })
  d.menores.forEach((m, i) => { var p = mrHoja(ref, e, m[0], m[1]); rotulo(e + '|n|' + i, p[0], p[1], 9 * s, false) })
  if (z > 1.5) o.ic.forEach(i => { if (i.n) rotulo(e + '|f|' + i.q, i.x, i.y, i.s + 2 * s, false) })
  o.libre = r => !fuera(r) && !pisa(r) && !ruta(r)
  return o
}
// El dibujo de Toby: seis filas de puntos de crayón, cerca de Larkin. Va en tierra firme y sin pisar rutas, nombres ni íconos; si cerca no hay lugar, al pie del folleto.
// agua(x, z) y monte(x, z) en bloques; dibujos: [x, y, ancho, alto] de las casas y lomas impresas. De los lugares libres gana el que menos árboles, casas y lomas deja debajo, y entre iguales el más cercano. Devuelve [x, y, ancho, alto]
function mrFilas(ref, idi, d, notas, agua, monte, dibujos) {
  var o = mrColoca(ref, 0, idi, { pueblos: d.pueblos, lugares: d.lugares, caminos: d.caminos, menores: [], sobre: d.sobre }, [], 1, notas), c = mrHoja(ref, 0, d.pueblos.haven[0], d.pueblos.haven[1]), k, w, h, m, a, x, y, i, j, q, ok, n, me = null, md
  for (k = 1; !me && k > 0.6; k -= 0.15) for (md = 1e9, m = 70; m < 470 && m / 90 < md; m += 12) for (a = 0; a < 24; a++) {   // 90 unidades más lejos valen lo mismo que un dibujo tapado
    w = 100 * k; h = 62 * k; x = c[0] + m * Math.cos(a * 0.2618) - w / 2; y = c[1] + m * Math.sin(a * 0.2618) - h / 2
    i = Math.max(x - c[0], 0, c[0] - x - w); j = Math.max(y - c[1], 0, c[1] - y - h); if (i * i + j * j < 3000 || !o.libre([x - 4, y - 4, x + w + 4, y + h + 4])) continue   // lejos del plano de Larkin
    ok = true; n = m / 90; for (i = 0; ok && n < md && i <= 8; i++) for (j = 0; ok && j <= 5; j++) { q = mrMundo(ref, 0, x - 3 + (w + 6) * i / 8, y - 3 + (h + 6) * j / 5); ok = !agua(q[0], q[1]); if (monte && monte(q[0], q[1])) n += 0.25 }   // 54 lecturas; en ese pedazo de monte entran unos 13 árboles
    if (ok && dibujos) for (i = 0; i < dibujos.length; i++) { q = dibujos[i]; if (q[0] < x + w && q[0] + q[2] > x && q[1] < y + h && q[1] + q[3] > y) n++ }
    if (ok && n < md) { md = n; me = [x, y, w, h] }
  }
  return me || [381, 1014, 74, 46]                                         // entre el texto del pie, que en inglés llega a 371, y el pliegue de 460
}
// lo que el mapa de ruta imprime según el mundo: en qué casilla queda lo más cercano de cada cosa y las millas entre pueblos
function mrCasillas(ref, d) {
  var o = [], V = ref.V[1], k, q, c = d.pueblos.haven, A = 'ABCDEFGH'
  for (k in ref.casillas.donde) { q = d.lugares.filter(l => l.q == k && mrHay(l)).sort((a, b) => (a.n - b.n) || (Math.abs(a.x - c[0]) + Math.abs(a.z - c[1]) - Math.abs(b.x - c[0]) - Math.abs(b.z - c[1])))[0]; var t = '-'; if (q) { var p = mrHoja(ref, 1, q.x, q.z); t = A.charAt(Math.max(0, Math.min(7, Math.floor((p[1] - V[1]) / (V[3] - V[1]) * 8)))) + (Math.max(0, Math.min(11, Math.floor((p[0] - V[0]) / (V[2] - V[0]) * 12))) + 1) } o.push([t, ref.casillas.donde[k][0], ref.casillas.donde[k][1], 'r']) }
  for (k in ref.casillas.millas) { q = k.split(','); var a = d.pueblos[q[0]], b = d.pueblos[q[1]]; o.push([String(Math.round(Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2)) * 1.18 / 160)), ref.casillas.millas[k][0], ref.casillas.millas[k][1], 'c']) }
  return o
}
if (typeof module !== 'undefined') module.exports = { mrHoja: mrHoja, mrMundo: mrMundo, mrColoca: mrColoca, mrCasillas: mrCasillas, mrFilas: mrFilas, mrHay: mrHay }
