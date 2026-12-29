// Integração: num mundo com Larkin, o Lost Souls não faz nascer ninguém na parada, na praça, num baldio nem num trecho curto de via (lotes_abertos.js), e todos os outros lotes da cidade continuam como o mod os sorteou.
// Rodar: roda.py --raiz <worktree> --sementes 5514070140349808270,-3590386801903754608 --suites lotes

intSuite('lotes', c => {
  var L = c.level, S = c.server, T = 1300, k = VD.antes && VD.antes.k, alto = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES
  var usos = ['parada', 'plaza', 'baldio', 'hotel'], lote = uso => k ? k.m.filter(q => q[3] == uso)[0] : null, bot = uso => 'BotLote_' + uso
  // os do Lost Souls levam a etiqueta _ls_/dimensão/chunk x/chunk z, com o chunk de quem estava ali
  var deles = uso => {
    var m = lote(uso), n = 0; if (m == null) return -1
    L.getEntities().forEach(e => e.getTags().forEach(t => { var q = String(t).split('/'); if (q[0] == '_ls_' && Number(q[2]) >= Number(m[1]) && Number(q[2]) < Number(m[1]) + 3 && Number(q[3]) >= Number(m[2]) && Number(q[3]) < Number(m[2]) + 3) n++ })); return n
  }
  // o que o mod responde em cada chunk da cidade, com a lista de fora e sem os nomes que pusemos nela
  var sorteio = () => {
    var LS = Java.loadClass('mcjty.lostsouls.setup.Config').getExcludedBuildings(), D = Java.loadClass('mcjty.lostsouls.data.LostSoulData'), info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(L), nossos = laNomes(global.CIUDAD), r = { livres: 0, presos: [], fora: [], outros: 0, usos: {} }
    k.m.forEach(m => { for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
      var x = Number(m[1]) + i, z = Number(m[2]) + j, b = info.getChunkInfo(x, z).getBuildingType(), n = b == null ? '' : String(b)
      if (n.indexOf(String(m[0]) + '_') < 0 || !D.getSoulData(L, x, z, info).isHaunted()) continue
      if (!LS.contains(b)) { r.outros++; r.usos[m[3]] = 1; if (LA_USOS.indexOf(String(m[3])) >= 0 || LA_LOTES.indexOf(String(m[0])) >= 0) r.presos.push(n) } else if (nossos.indexOf(n) >= 0) { r.livres++; if (LA_USOS.indexOf(String(m[3])) < 0 && LA_LOTES.indexOf(String(m[0])) < 0) r.fora.push(n) }
    } })
    return r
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
      usos.forEach(u => { var n = deles(u); console.info('[LOTES] semente ' + L.getSeed() + ' ' + u + ': ' + n + ' do Lost Souls em ' + T / 20 + ' s'); if (u != 'hotel') c.igual(u + ' sem infestação', n, 0) })      // no hotel é só anotado: o mod nem sempre acha onde pôr alguém
      var q = sorteio(); console.info('[LOTES] semente ' + L.getSeed() + ' chunks sorteados como infestados: ' + q.livres + ' livrados, ' + q.outros + ' continuam (' + Object.keys(q.usos).join(', ') + ')')
      // quantos são muda com a semente: 63 na selva, 36 na 777012
      c.igual('só os lotes abertos mudaram', q.fora.join(' '), ''); c.ok('nenhum pedaço aberto de Larkin continua infestado, e há pedaços abertos', q.livres > 0 && q.presos.length == 0, q.livres + ' livres; presos: ' + q.presos.join(' ')); c.ok('os prédios continuam infestados', q.outros > 0, q.outros)
      usos.forEach(u => intSai(S, bot(u)))
    }]
  ]
})
