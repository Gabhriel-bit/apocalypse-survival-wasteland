// Integração: num mundo com Larkin, o Lost Souls não faz nascer ninguém na parada nem na praça (lotes_abertos.js), e continua no hotel.
// Rodar: roda.py --raiz <worktree> --sementes 5514070140349808270,-3590386801903754608 --suites lotes

intSuite('lotes', c => {
  var L = c.level, S = c.server, T = 1300, k = VD.antes && VD.antes.k, alto = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES
  var usos = ['parada', 'plaza', 'hotel'], lote = uso => k ? k.m.filter(q => q[3] == uso)[0] : null, bot = uso => 'BotLote_' + uso
  // os do Lost Souls levam a etiqueta _ls_/dimensão/chunk x/chunk z, com o chunk de quem estava ali
  var deles = uso => {
    var m = lote(uso), n = 0; if (m == null) return -1
    L.getEntities().forEach(e => e.getTags().forEach(t => { var q = String(t).split('/'); if (q[0] == '_ls_' && Number(q[2]) >= Number(m[1]) && Number(q[2]) < Number(m[1]) + 3 && Number(q[3]) >= Number(m[2]) && Number(q[3]) < Number(m[2]) + 3) n++ })); return n
  }
  return [
    [0, () => {
      intDia(S, 0, 1000)
      usos.forEach(u => {
        var m = lote(u), x, z, i, j; c.ok('há ' + u + ' em Larkin', m != null); if (m == null) return
        x = Number(m[1]) * 16 + 24; z = Number(m[2]) * 16 + 24
        for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) L.getChunk(Number(m[1]) + i, Number(m[2]) + j)
        var p = intBot(S, bot(u)); p.setGameMode('creative'); intLeva(p, x, Number(L.getHeight(alto, x, z)), z); L.getChunkSource().move(p)
      })
    }],
    [T, () => {
      usos.forEach(u => { var n = deles(u); console.info('[LOTES] semente ' + L.getSeed() + ' ' + u + ': ' + n + ' do Lost Souls em ' + T / 20 + ' s'); if (u == 'hotel') c.ok('o hotel continua infestado', n > 0, n); else c.igual(u + ' sem infestação', n, 0) })
      usos.forEach(u => intSai(S, bot(u)))
    }]
  ]
})
