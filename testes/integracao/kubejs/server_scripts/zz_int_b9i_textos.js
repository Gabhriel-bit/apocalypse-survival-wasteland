// priority: -13
// SÓ NO SERVIDOR DE TESTE. Dois jogadores em Larkin ouvem a conversa de Toby e Odell que se lê ao despertar ("Same as yesterday").
// Cada um recebe cada frase uma vez e em ordem pelo diálogo da história, que as mostra uma de cada vez.
// Que não se pisem na tela é do cliente: testes/unit/historia_textos.test.js. Linhas "[PAR]": pessoas paradas no mesmo ponto, também quando o tempo salta.
intSuite('textos', c => {
  var S = c.server, v = c.v, N = ['ITextoA', 'ITextoB'], chega = (p, x, y, z) => { intLeva(p, x, y, z); c.level.getChunkSource().move(p) }
  var junta = () => {
    var l = Object.keys(PS.vivos).filter(k => PS.vivos[k].e && !PS.vivos[k].e.isRemoved()), i, k, a, b, n
    for (i = 0; i < l.length; i++) for (k = i + 1; k < l.length; k++) {
      a = PS.vivos[l[i]].e; b = PS.vivos[l[k]].e; n = l[i] + '+' + l[k]
      if (Math.abs(Number(a.x) - Number(b.x)) + Math.abs(Number(a.z) - Number(b.z)) > 0.3 || Math.abs(Number(a.y) - Number(b.y)) > 1) { delete v.par[n]; continue }
      v.par[n] = (v.par[n] || 0) + 1; v.pior[n] = Math.max(v.pior[n] || 0, v.par[n])
      if (v.par[n] % 10 == 1) console.info('[PAR] ' + n + ' ' + v.par[n] / 2 + ' s em ' + [a.x, a.y, a.z].map(q => Number(q).toFixed(2)).join(' ') + ', ' + [a, b].map(e => String(e.persistentData.getString('apoc_pose'))).join(' e ') + ', ' + [l[i], l[k]].map(q => { var y = CU.y[q]; return y && y.plan ? y.plan.a.id + (y.plan.s ? '@' + y.plan.s.id : '') : '-' }).join(' e ') + ', hora ' + Number(c.level.getDayTime()) % 24000)
    }
  }
  var passos = [
    [0, () => { c.folga = 900000; v.w = 0; v.par = {}; v.pior = {}; intDia(S, 0, 1000); N.forEach((n, i) => { intBot(S, n, i, 200, 0).setInvulnerable(true) }) }],
    [20, () => { if (!hwListo() && ++v.w < 600) { c.i--; return } c.ok('o vale está pronto', hwListo(), v.w + ' s'); v.w = 0 }],
    [1, () => { var l = global.histLugar(S, 'parada'); c.ok('a parada existe', l != null); if (l == null) return; c.level.getChunk(Math.floor(l.x) >> 4, Math.floor(l.z) >> 4); N.forEach((n, i) => { chega(INT.bots[n], Math.floor(l.x) + i, 130, Math.floor(l.z)) }) }],      // os lugares só se medem quando alguém chega
    [20, () => { var l = global.histSitio(S, 'toby'); if (!l && ++v.w < 120) { c.i--; return } c.ok('Toby tem lugar em Larkin', !!l); if (l) N.forEach((n, i) => { chega(INT.bots[n], Math.floor(l.x) + i, l.y, Math.floor(l.z) + 1) }); v.w = 0 }],
    [20, () => {
      if (!(PS.vivos.toby && PS.vivos.odell && CU.y.toby && CU.y.odell) && ++v.w < 120) { c.i--; return }
      c.ok('Toby e Odell estão no mundo', !!(PS.vivos.toby && PS.vivos.odell)); if (!PS.vivos.toby || !PS.vivos.odell) return
      var t = CU.y.toby, o = CU.y.odell, e = PS.vivos.toby.e, q = PS.vivos.odell.e, x = global.MENTE.charlas.filter(k => k.id == 'count')[0]
      v.ouve = {}; N.forEach(n => { v.ouve[n] = [] }); v.frases = x.t.map(cuClave)
      v.hw = hwManda; hwManda = (p, d) => { if (d.a == 'dice' && v.ouve[String(p.username)]) JSON.parse(String(d.l)).forEach(k => { if (v.frases.indexOf(k) >= 0) v.ouve[String(p.username)].push(k) }); return v.hw(p, d) }
      // os dois à vista um do outro, e os jogadores ao lado, como quem acaba de descer do ônibus
      q.setPos(Number(e.x) + 2, Number(e.y), Number(e.z)); N.forEach((n, i) => { chega(INT.bots[n], Math.floor(e.x) + i, Number(e.y), Math.floor(e.z) + 2) })
      CU.charlas = CU.charlas.filter(k => { if (k.a !== t && k.b !== t && k.a !== o && k.b !== o) return true; cuFinCharla(k); return false }); [t, o].forEach(y => { if (y.plan) global.MENTE.suelta(y, W); y.habla = W.t + x.t.length * 76 + 20 }); CU.charlas.push({ c: x, i: 0, n: CU.n, a: t, b: o }); v.w = 0
    }],
    [20, () => { if (v.ouve && N.some(n => v.ouve[n].length < v.frases.length) && ++v.w < 60) { N.forEach((n, i) => { var a = PS.vivos.toby && PS.vivos.toby.e, b = PS.vivos.odell && PS.vivos.odell.e; if (a && b) chega(INT.bots[n], Math.floor((Number(a.x) + Number(b.x)) / 2) + i, Number(a.y), Math.floor((Number(a.z) + Number(b.z)) / 2) + 1) }); c.i-- } }],
    [20, () => { if (!v.ouve) return; hwManda = v.hw; console.info('[PAR] conversa: ' + ['toby', 'odell'].map(k => { var y = CU.y[k]; return k + ' ' + [y.x, y.y, y.z].map(q => Number(q).toFixed(1)).join(' ') + (y.alerta ? ' assustado' : '') + (y.plan ? ' ' + y.plan.a.id : '') }).join(', ')); N.forEach(n => c.igual(n + ' recebe as quatro frases, uma vez e em ordem', v.ouve[n].join(' '), v.frases.join(' '))) }]
  ]
  // um dia inteiro aos saltos, como quem adianta o tempo por comando
  ;[6000, 12500, 14000, 18000, 23000, 25000, 30000].forEach(t => { passos.push([1, () => { S.overworld().setDayTime(t) }]); for (var i = 0; i < 40; i++) passos.push([10, junta]) })
  passos.push([1, () => { console.info('[PAR] o pior de cada par, em meios segundos: ' + JSON.stringify(v.pior)); c.ok('ninguém fica mais de dez segundos no ponto de outro', Object.keys(v.pior).every(k => v.pior[k] <= 20), JSON.stringify(v.pior)); N.forEach(n => { INT.bots[n].setInvulnerable(false); intSai(S, n) }) }])
  return passos
})
