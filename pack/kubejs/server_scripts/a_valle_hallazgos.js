// priority: 90
// Dónde va cada hallazgo de ruta (plantillas de arte-objetos, global.ACHADOS_DE_ESTRADA): uno cada 120 a 420 bloques de ruta 9 o estatal, y cada 160 a 460 de camino de tierra, siempre los mismos para un mismo mundo. Puro.
// Cada plantilla ocupa 16 a lo largo por 16 a lo ancho: z 0 es el eje de la ruta, la calzada llega hasta z 4 y el campo hasta z 15.
// Los que tienen autos en la calzada van solo donde la ruta corre derecha por un eje. Los de VH.CAMPO no la pisan: van en el campo, al lado de una ruta con cualquier inclinación
var VH = { MIN: 120, MAX: 420, REPITE: 2000, VISTA: 120, PASO: 4, CAMPO: { on_foot: 1, graves: 1, campfire: 1, route_sign: 1, waiting_camp: 1 }, TIERRA: { on_foot: 1, graves: 1, campfire: 1, waiting_camp: 1 }, GIRO: ['none', 'clockwise_90', '180', 'counterclockwise_90'] }
// de cada diez, seis chicos, tres medianos y uno grande, mezclados
function vhBolsa(az) { var o = ['small', 'small', 'small', 'small', 'small', 'small', 'medium', 'medium', 'medium', 'big'], i, j, t; for (i = 9; i > 0; i--) { j = Math.floor(az() * (i + 1)); t = o[i]; o[i] = o[j]; o[j] = t } return o }
// de la plantilla al mundo: (a, b) dentro de la plantilla -> [x, z]. q: [tipo, variante, x, z, giro, altura del piso, 1 si va en el campo]; x, z es donde va su esquina 0, 0
function vhEn(q, a, b) { return q[4] == 0 ? [q[2] + a, q[3] + b] : q[4] == 1 ? [q[2] - b, q[3] + a] : q[4] == 2 ? [q[2] - a, q[3] - b] : [q[2] + b, q[3] - a] }
// los hallazgos cercanos: distancia en línea recta, aunque estén en otra ruta
function vhLejos(l, x, z, d, vale) { for (var i = 0; i < l.length; i++) if ((!vale || vale(l[i])) && vlDist(l[i].c, [x, z]) < d) return false; return true }
// el primer tamaño de la bolsa que tenga algo para este sitio: el tipo menos usado, con una variante sin repetir en 2.000 bloques. Devuelve [tipo, variante, lugar en la bolsa]
function vhElige(tipos, bolsa, l, x, z, az, uso, vale) {
  var ya = {}, i, k, c, v, m
  for (i = 0; i < bolsa.length; i++) {
    if (ya[bolsa[i]]) continue; ya[bolsa[i]] = 1
    c = []; for (k in tipos) if (tipos[k].size == bolsa[i] && (!vale || vale[k])) c.push([(uso[k] || 0) + az() * 0.9, k]); c.sort((a, b) => a[0] - b[0])
    for (m = 0; m < c.length; m++) { k = c[m][1]; var libres = []; for (v = 1; v <= tipos[k].variants; v++) if (vhLejos(l, x, z, VH.REPITE, o => o.q[0] == k && o.q[1] == v)) libres.push(v); if (libres.length) { uso[k] = (uso[k] || 0) + 1; return [k, libres[Math.floor(az() * libres.length)], i] } }
  }
  return null
}
// ¿la ruta corre derecha por un eje alrededor de la muestra i? Devuelve 0 (oeste-este), 1 (norte-sur) o -1
function vhDerecho(m, i) {
  var a = 1e9, b = -1e9, c = 1e9, d = -1e9, k; if (i < 3 || i > m.length - 4) return -1
  for (k = i - 3; k <= i + 3; k++) { a = Math.min(a, m[k][0]); b = Math.max(b, m[k][0]); c = Math.min(c, m[k][1]); d = Math.max(d, m[k][1]) }
  return d - c <= 1 ? 0 : b - a <= 1 ? 1 : -1
}
function vhSegmento(p, a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); return vlDist(p, [a[0] + dx * t, a[1] + dz * t]) }
function vhCerca(p, l, d) { for (var i = 1; i < l.length; i++) if (vhSegmento(p, l[i - 1], l[i]) < d) return true; return false }
// r: el valle terminado, con la altura de cada camino; g: la grilla; alto(x, z): la altura verdadera del suelo; fin(lista de [tipo, variante, x, z, giro, piso])
function vhPlanP(C, r, g, semilla, tipos, alto, fin) {
  var az = vzAzar(semilla), l = [], uso = {}, bolsa = [], puntos = {}, s = r.sobre || {}, cam = r.caminos.filter(c => c.t < 3 && c.h && c.h.length)
  var va = c => c.t == 2 ? 2 : c.a == 'mills' || c.b == 'mills' ? 0 : 1; cam = cam.map((c, i) => [va(c), c.t, i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map(e => e[3])   // primero las rutas de Vandermark, y las principales antes que las demás. Los caminos de tierra al final, y solo con lo que va en el campo
  var fijos = (s.controles || []).map(c => [c[0], c[1], 70]).concat((s.senales || []).map(c => [c[0], c[1], 34])).concat((s.puentes || []).map(c => [c[0], c[1], c[2] / 2 + 30])).concat(r.lugares.filter(q => vlHay(q)).map(q => [q.x, q.z, 90])).concat(((r.zonas || {}).campo || { m: [] }).m.map(q => [q[1] * 16 + 16, q[2] * 16 + 16, 90]))
  var campo = (x, z) => { for (var a = -32; a <= 32; a += 32) for (var b = -32; b <= 32; b += 32) { var n = vlIndice(g, x + a, z + b); if (g.agua[n] || g.ciudad[n]) return false } return true }
  // ningún camino le pasa por encima ni pegado: se miran los puntos de todos, también los de la propia ruta. b0: desde qué fila ocupa
  var libre = (q, b0) => {
    var c = vhEn(q, 7.5, 9), a = Math.floor(c[0] / 128), b = Math.floor(c[1] / 128), i, j, k, l, p, u, v, dx, dz
    for (i = -1; i < 2; i++) for (j = -1; j < 2; j++) { l = puntos[(a + i) + ',' + (b + j)]; if (l) for (k = 0; k < l.length; k++) {
      p = l[k]; dx = p[0] - q[2]; dz = p[1] - q[3]; if (Math.abs(dx) > 40 || Math.abs(dz) > 40) continue
      u = q[4] == 0 ? dx : q[4] == 1 ? dz : q[4] == 2 ? -dx : -dz; v = q[4] == 0 ? dz : q[4] == 1 ? -dx : q[4] == 2 ? -dz : dx
      u = Math.max(0, -u, u - 15); v = Math.max(0, b0 - v, v - 15); if (u * u + v * v < 23) return false
    } }
    return true
  }
  // cuánto se aparta el campo del piso de la ruta en las cuatro puntas
  var salto = (q, y) => { var e = 0; [[1, 6], [14, 6], [1, 14], [14, 14]].forEach(p => { var w = vhEn(q, p[0], p[1]); e = Math.max(e, Math.abs(alto(w[0], w[1]) - 1 - y)) }); return e }
  // los dos lados de la ruta en ese punto, como [_, _, x, z, giro]
  var lados = (m, i, eje) => {
    var x = m[i][0], z = m[i][1], a = m[Math.max(0, i - 3)], b = m[Math.min(m.length - 1, i + 3)], L = vlDist(a, b) || 1
    return [1, -1].map(s => {
      var gi, w, nx = -(b[1] - a[1]) / L * s, nz = (b[0] - a[0]) / L * s, de = Math.abs(nx) > Math.abs(nz), d
      gi = de ? (nx > 0 ? 3 : 1) : nz > 0 ? 0 : 2; if (eje >= 0) { w = vhEn([0, 0, x, z, gi], -8, 0); return [0, 0, w[0], w[1], gi] }
      d = 5.6 + 8 * (de ? Math.abs(nz) : Math.abs(nx)) + 5.5 * (de ? Math.abs(nx) : Math.abs(nz)); w = vhEn([0, 0, x + nx * d, z + nz * d, gi], -7.5, -10); return [0, 0, Math.round(w[0]), Math.round(w[1]), gi]
    })
  }
  C.luego(r.caminos.map(c => () => { vlAnota(puntos, vrMuestras(c.p, VH.PASO)) }).concat(cam.map(c => () => {
    var m = vrMuestras(c.p, VH.PASO), tierra = c.t == 2, mas = tierra ? 10 : 0, i = Math.round((VH.MIN + az() * (VH.MAX - VH.MIN)) / VH.PASO) + mas, tope = i + (VH.MAX - VH.MIN) / VH.PASO / 2, pend = null
    C.luego([() => {
      if (pend) {                                                   // leer la altura de verdad cuesta: un lado por paso. Se queda con el primero parejo, o con el mejor de los dos
        var o = pend.l[0], e = salto(o, pend.y), w, q; pend.l.shift(); if (!pend.w || e < pend.w[0]) pend.w = [e, o]; if (e > 1.6 && pend.l.length) return false
        o = pend; pend = null; if (o.w[0] > 3.6) { i++; return false }
        if (bolsa.length < 4) bolsa = bolsa.concat(vhBolsa(az)); q = vhElige(tipos, bolsa, l, o.c[0], o.c[1], az, uso, tierra ? VH.TIERRA : o.eje >= 0 ? null : VH.CAMPO); if (!q) { i += 10; return false } bolsa.splice(q[2], 1)
        w = o.w[1]; l.push({ c: o.c, q: [q[0], q[1], w[2], w[3], w[4], o.y].concat(o.eje < 0 ? [1] : []) }); i += Math.round((VH.MIN + az() * (VH.MAX - VH.MIN)) / VH.PASO) + mas; tope = i + (VH.MAX - VH.MIN) / VH.PASO / 2; return false
      }
      for (var n = 0; n < 12; n++, i++) {
        if (i >= m.length - 3) return true
        var x = m[i][0], z = m[i][1], eje = tierra ? -1 : vhDerecho(m, i), h, a, b, y, k; if (!campo(x, z) || Math.abs(x) > 4500 || Math.abs(z) > 2900) continue
        if (!tierra && eje < 0 && i < tope) continue                          // primero se busca un tramo derecho, donde entran todos los tipos
        a = Math.max(0, Math.floor((i * VH.PASO - 10) / 16)); b = Math.min(c.h.length - 1, Math.ceil((i * VH.PASO + 10) / 16)); k = [1e9, -1e9]; for (h = a; h <= b; h++) { k[0] = Math.min(k[0], c.h[h]); k[1] = Math.max(k[1], c.h[h]) }
        if (k[1] - k[0] > (eje < 0 ? 3 : 1.6)) continue            // en una cuesta los autos quedarían en el aire
        y = Math.round((k[0] + k[1]) / 2) - 1
        if (!vhLejos(l, x, z, VH.VISTA) || fijos.some(f => vlDist(f, [x, z]) < f[2]) || (r.via && vhCerca([x, z], r.via.p, 34)) || (s.cordon && vhCerca([x, z], s.cordon, 30))) continue
        k = lados(m, i, eje).filter(o => libre(o, 6)); if (!k.length) continue; if (az() < 0.5) k.reverse(); pend = { c: [x, z], y: y, eje: eje, l: k }; return false
      }
      return false
    }])
  })).concat([() => { fin(l.map(o => o.q)) }]))
}
if (typeof module !== 'undefined') module.exports = { VH: VH, vhEn: vhEn, vhPlanP: vhPlanP }
