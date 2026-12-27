// priority: 24
// A7 · se ofrece solo si este mundo tiene la mina de verdad, y cuando alguien cuelga las doce chapas cambia el cartel de la lampistería. El tablero no se toca: la historia lo usa para reconocer el lote.
var TV = global.TWELVE = { CARTEL: [8, 39, 17] }
// el lote de la mina, [x, y, z, girado], o null si acá solo hay un marcador simple
TV.lote = s => { if (TV.finge) return TV.finge; var b = typeof hwBase == 'undefined' ? null : hwBase(s, 'mina'); return b && b['@lote'] ? b['@lote'] : null }
TV.punto = (q, e) => [q[0] + (q[3] ? 31 - e[0] : e[0]), q[1] + e[1], q[2] + (q[3] ? 31 - e[2] : e[2])]
SC.tick.twelve = (s, n) => {
  if (n % 40 != 13) return
  var q = TV.lote(s), c, i, t; if (!q) return
  s.players.forEach(p => { if (SC.hecho(p, 'a9_lund') && !SC.hecho(p, 'twelve_see')) SC.evento(p, 'twelve_mina') })
  if (!SC.mundo(s, 'twelve_board') || s.persistentData.getBoolean('apoc_sec_twelve')) return
  c = TV.punto(q, TV.CARTEL); if (!psCargado(s.overworld(), c[0], c[2])) return
  if (String(s.overworld().getBlock(c[0], c[1], c[2]).id).indexOf('_sign') > 0) {
    t = []; for (i = 1; i < 5; i++) t.push(i == 4 ? '\'{"text":""}\'' : '\'{"translate":"apocalypse.side.twelve.sign_' + i + '"}\'')
    s.runCommandSilent('execute in minecraft:overworld run data merge block ' + c.join(' ') + ' {front_text:{messages:[' + t.join(',') + ']}}')
  }
  s.persistentData.putBoolean('apoc_sec_twelve', true)          // si alguien rompió el cartel, no se inventa otro
}
