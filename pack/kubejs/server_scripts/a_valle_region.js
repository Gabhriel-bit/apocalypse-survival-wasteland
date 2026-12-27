// priority: 90
// Cómo envejeció el suelo en cada región (docs/arte/mapa/zonas.md). Quince meses no oxidan una ciudad: el óxido fuerte es solo de Vandermark, que ya era vieja. Puro.
// manchas: calcos planos sobre el asfalto (startup_scripts/suelo_regiones.js), así el color de la calle se sigue reconociendo. Cada una: [cuál, desde qué valor del ruido, tamaño en bloques, cuánto prefiere el cordón, donde queda el agua]
// En total cubren entre 5 y 25 % del suelo. hojas, charco y papeles: de cada cien lugares, cuántos
var VG_REGION = {
  haven: { manchas: [['soil', 0.80, 4.3, 0.10]], hojas: 14, charco: 2, papeles: 1 },                                              // huertas: tierra arrastrada y hojas
  mills: { manchas: [['rust', 0.78, 3.4, 0.10], ['coal', 0.86, 4.1, 0]], hojas: 2, charco: 4, papeles: 2 },                        // chorreado de óxido y hollín
  landing: { manchas: [['mud', 0.76, 5.2, 0.10]], hojas: 5, charco: 9, papeles: 1 },                                              // la creciente dejó barro
  gap: { manchas: [['coal', 0.78, 3.6, 0.04]], hojas: 3, charco: 2, papeles: 1 },                                                 // polvo de carbón
  ridge: { manchas: [['moss', 0.84, 3.2, 0.12]], hojas: 11, charco: 2, papeles: 5 }                                               // evacuada en orden: limpia, con musgo, hojas y papeles
}
function vgAzar(i, j, k) { var n = ((i * 73856093) ^ (j * 19349663) ^ (k * 83492791)) % 9973; n = (Math.abs(n) * 7919 + 131) % 9973; return n / 9973 }
// manchas suaves de 0 a 1, de tamaño e bloques
function vgRuido(x, z, e, k) {
  var a = x / e, b = z / e, i = Math.floor(a), j = Math.floor(b), u = a - i, w = b - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w)
  return (vgAzar(i, j, k) * (1 - u) + vgAzar(i + 1, j, k) * u) * (1 - w) + (vgAzar(i, j + 1, k) * (1 - u) + vgAzar(i + 1, j + 1, k) * u) * w
}
// la región es la del pueblo más cercano; en el límite se mezclan a lo largo de unos 100 bloques, sin una raya
function vgCual(P, x, z) {
  var m = 1e18, r = 'haven', k, d, t = (vgRuido(x, z, 9, 61) - 0.5) * 100
  for (k in VG_REGION) { if (!P[k] || !P[k].length) continue; d = Math.sqrt((x - P[k][0]) * (x - P[k][0]) + (z - P[k][1]) * (z - P[k][1])) + (k == 'haven' ? 0 : t); if (d < m) { m = d; r = k } }
  return r
}
// qué mancha lleva (x, z), o null: rala en el borde, llena en el medio. borde: está junto al cordón o a la banquina
function vgSuelo(k, x, z, borde) {
  var l = VG_REGION[k].manchas, i, w; for (i = 0; i < l.length; i++) { w = vgRuido(x, z, l[i][2], 71 + i) + (borde ? l[i][3] : -l[i][3] * 0.8); if (w > l[i][1]) return 'ground_' + l[i][0] + (w > l[i][1] + 0.08 ? '' : '_thin') }
  return null
}
// hojas, charcos y papeles: el dibujo ocupa 2 x 2 o 3 x 3 y sale entero. Devuelve el objeto o null
function vgEncima(k, x, z, borde) {
  var g = VG_REGION[k], a = Math.floor(x / 3), b = Math.floor(z / 3), i, j
  if (vgAzar(a, b, 17) * 100 < g.charco / 2) return '@charco[facing=north,part=' + ((x - a * 3) * 3 + z - b * 3) + ']'
  i = Math.floor(x / 2); j = Math.floor(z / 2); if (vgAzar(i, j, 23) * 100 < g.hojas * (borde ? 2.2 : 0.5)) return (vgAzar(i, j, 29) < 0.5 ? '@hojas' : '@hojas_pocas') + '[facing=north,part=' + ((x - i * 2) * 2 + z - j * 2) + ']'
  if (vgAzar(x, z, 31) * 100 < g.papeles * 0.4) return vgAzar(x, z, 37) < 0.5 ? '@papeles[facing=north]' : '@volantes[facing=east]'
  return null
}
if (typeof module !== 'undefined') module.exports = { VG_REGION: VG_REGION, vgRuido: vgRuido, vgCual: vgCual, vgSuelo: vgSuelo, vgEncima: vgEncima }
