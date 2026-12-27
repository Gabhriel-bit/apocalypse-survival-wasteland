// priority: 24
// A1 · lo que se ve: sillas y libros entre las filas, y cada vez más gente que se sienta a leer al caer el sol.
global.NINE = { hay: {}, t: {}, on: null }
var NQ = global.NINE
// el pasillo entre la fila 2 y la 3, con el mismo origen que las marcas de la historia (Toby está en 10, 12; la fila del jugador, en 15, 14). Devuelve f(x, z) -> [x, y, z] del mundo
function nqPasillo(s) {
  var t = global.histSitio ? global.histSitio(s, 'toby') : null, b, m, g; if (!t) return null
  b = hwBase(s, 'parada'); m = b && b['m:fila_3']; g = m && Number(m[0]) < Number(t.x) ? -1 : 1
  return (x, z) => [Math.floor(t.x) + (x - 10) * g, Math.floor(t.y), Math.floor(t.z) + (z - 12) * g]
}
NQ.nivel = s => { var n = 0; ['nine_book', 'nine_read', 'nine_ask', 'nine_lost', 'nine_truth'].forEach(k => { if (SC.mundo(s, k)) n++ }); return Math.min(4, n) }
NQ.SILLAS = [4, 6, 13, 16, 19, 22, 24, 8]
SC.tick.nine = (s, n) => {
  if (n % 20 != 3) return
  var f = NQ.finge || nqPasillo(s), lv = s.overworld(), h = PS.hora(s), i, p, c, niv; if (!f) return
  c = f(10, 12); if (!psCargado(lv, c[0], c[2])) return
  niv = NQ.nivel(s)
  for (i = 0; i < niv * 2; i++) { p = f(NQ.SILLAS[i], 12); if (!NQ.hay[i] && psPiso(lv, p[0], p[1], p[2])) { s.runCommandSilent('execute in minecraft:overworld run setblock ' + p.join(' ') + ' doomsday_decoration:' + (i % 4 == 1 ? 'bookpile' : 'foldingchair') + ' keep'); NQ.hay[i] = 1 } }
  // un atardecer sentado con ellos: 45 segundos cerca del pasillo
  if (h < 11400 || h > 13900) { NQ.t = {}; return }
  s.players.forEach(o => {
    var u = String(o.uuid); if (o.isSpectator() || !SC.hecho(o, 'nine_see') || SC.hecho(o, 'nine_read') || SC.hecho(o, 'nine_book') || Math.pow(Number(o.x) - c[0], 2) + Math.pow(Number(o.z) - c[2], 2) > 64) return
    NQ.t[u] = (NQ.t[u] || 0) + 1; if (NQ.t[u] == 45) SC.evento(o, 'nine_leida')
  })
}
// quien vive en Larkin se suma a leer: uno por cada paso
PS.rincon = (s, id) => {
  var niv, l, i, f; if (id == 'toby' || id == 'odell' || String(PS.dato(s, id).pueblo) != 'larkin') return null
  niv = NQ.nivel(s); if (!niv) return null
  l = PS.orden.filter(k => { var q = PS.dato(s, k); return !q.m && q.hogar && q.pueblo == 'larkin' }); i = l.indexOf(id); f = NQ.finge || nqPasillo(s)
  return i < 0 || i >= niv || !f ? null : f([5, 14, 18, 21][i], 12)
}
ServerEvents.loaded(event => { NQ.hay = {}; NQ.t = {} })
