// SÓ NO SERVIDOR DE TESTE. Os três drones de Joan nos lugares de verdade: porto, posto e base. A bateria está ao lado, o drone pousa de noite e as três listas saem com cliques.
intSuite('drones_no_lugar', c => {
  c.folga = 900000
  var S = c.server, L = c.level, b = () => INT.bots.BotDron, nec = { 1: 'a4_dron', 2: 'a6_llega', 3: 'a8_llega' }, passos = [
    [20, () => { if ((typeof VD == 'undefined' || VD.fase != 'listo') && (c.v.w = (c.v.w || 0) + 1) < 600) { c.i--; return } c.ok('o vale está pronto', VD.fase == 'listo', VD.fase); S.runCommandSilent('difficulty normal'); intDia(S, 1, 3000); intBot(S, 'BotDron', 0, 200, 0); b().setGameMode('creative'); ismOlvida(c, b()); global.JOAN.finge = null; S.persistentData.remove('apoc_sec_drones'); JO.D = null; JO.V = {}; JO.MAL = {} }]
  ]
  ;[1, 2, 3].forEach(i => {
    var o = { n: 0 }, id = JO.LUGAR[i][0], bl = q => String(L.getBlock(q[0], q[1], q[2]).id)
    passos.push([5, () => { intDia(S, i, 3000); inHaz(b(), nec[i]); inHaz(b(), 'joan_see'); inHaz(b(), 'joan_ask'); S.runCommandSilent('execute as BotDron at BotDron run historia ir ' + id); L.getChunkSource().move(b()) }])
    passos.push([20, () => { L.getChunkSource().move(b()); if (!(JO.datos(S)[i] && JO.V[i]) && ++o.n < 180) c.i-- }])        // até três minutos: o lugar carrega, a história põe o que é seu, e o ninho nasce
    passos.push([1, () => { var d = JO.datos(S)[i]; o.d = d; c.ok(id + ': o ninho nasce', !!d, 'em ' + o.n + ' s, tentativas sem sorte ' + (JO.MAL[i] || 0)); if (d) console.info('[DRON] ' + id + ' ' + JSON.stringify(d) + ' em ' + o.n + ' s; centro ' + JSON.stringify([JO.centro(S, i).x, JO.centro(S, i).z])); intDia(S, i, 13600); o.n = 0 }])
    passos.push([20, () => { L.getChunkSource().move(b()); var v = JO.V[i]; if (o.d && !(v && v.llego && v.est == 'posado') && ++o.n < 90) c.i-- }])
    passos.push([1, () => {
      if (!o.d) return; var v = JO.V[i], d = o.d; c.ok(id + ': de noite pousa no ninho', !!v && v.llego && v.est == 'posado', (v ? v.est + ' ' + v.llego : 'sem drone') + ' em ' + o.n + ' s'); c.igual(id + ': a bateria está ao lado', bl(d.c), JO.BATERIA)
      c.ok(id + ': dá para chegar ao drone', [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]].some(k => { var x = Math.floor(d.n[0]) + k[0], z = Math.floor(d.n[2]) + k[1]; return [1, 0, -1].some(y => !!L.getBlockState(new INT_BlockPos(x, d.n[1] + y - 1, z)).blocksMotion() && !!!L.getBlockState(new INT_BlockPos(x, d.n[1] + y, z)).blocksMotion() && !!!L.getBlockState(new INT_BlockPos(x, d.n[1] + y + 1, z)).blocksMotion()) }), JSON.stringify(d.n))
      c.igual(id + ': e não está dentro de um bloco', !!L.getBlockState(new INT_BlockPos(Math.floor(d.n[0]), d.n[1], Math.floor(d.n[2]))).blocksMotion(), false)
      intLeva(b(), d.n[0] + 1.5, d.n[1], d.n[2]); c.ok(id + ': corta a bateria', JO.corta(S, b(), d.c[0], d.c[1], d.c[2]))
    }])
    for (var k = 0; k < 4; k++) passos.push([16, () => { var v = JO.V[i]; if (v) b().interactOn(v.e, PS_Mano) }])
    passos.push([40, () => { if (o.d) c.ok(id + ': quatro parafusos e a lista', ismHecho(b(), JO.PASO[i]) && !!JO.datos(S)[i].r, JSON.stringify(JO.datos(S)[i])) }])
  })
  passos.push([1, () => intSai(S, 'BotDron')])
  return passos
})
