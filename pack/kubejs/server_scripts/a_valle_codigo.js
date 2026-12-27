// priority: 100
// El valle como texto corto, para guardarlo y mandarlo. El cliente tiene la otra mitad (client_scripts/a_mapa_datos.js, mdAbre). Puro.
// Por celda de 32 bloques un dígito: 1 agua, 2 bosque, 4 ciudad, 8 edificio. Altura: dos dígitos cada 64 bloques.
var VC_HEX = '0123456789abcdef'
function vcFila(g, j) { var s = '', i, n; for (i = 0; i < g.nx; i++) { n = j * g.nx + i; s += VC_HEX.charAt((g.agua[n] > 0.5 ? 1 : 0) + (g.bosque[n] > 0.5 ? 2 : 0) + (g.ciudad[n] > 0.5 ? 4 : 0) + (g.casa[n] ? 8 : 0)) } return s }
function vcAlto(h) { h = Math.max(0, Math.min(255, Math.round(h))); return VC_HEX.charAt(h >> 4) + VC_HEX.charAt(h & 15) }
function vcParte(s, n) { var o = [], i; for (i = 0; i < s.length; i += n) o.push(s.substring(i, i + n)); return o }
if (typeof module !== 'undefined') module.exports = { vcFila: vcFila, vcAlto: vcAlto, vcParte: vcParte }
