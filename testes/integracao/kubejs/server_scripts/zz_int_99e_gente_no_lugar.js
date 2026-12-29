// Integração: cada pessoa com lugar fixo aparece de verdade no mundo quando um jogador chega, no lugar e na hora da sua rotina, de pé num piso, e responde ao clique.
// Um robô vai até lá como iria um jogador: a pé de perto, a uns 25 blocos, e depois ao lado. Fica escrito onde a pessoa está e quanto demorou.
intSuite('gente_no_lugar', c => {
  c.folga = 900000
  var S = c.server, L = c.level, ids = PS.orden.filter(id => !PS.gente[id].con && !PS.gente[id].historia && (PS.gente[id].lugar || []).length), b = () => INT.bots.BotGente, passos = [
    [20, () => { if ((typeof VD == 'undefined' || VD.fase != 'listo') && (c.v.w = (c.v.w || 0) + 1) < 600) { c.i--; return } c.ok('o vale está pronto', VD.fase == 'listo', VD.fase); PS.finge = null; intDia(S, 1, 3000); intBot(S, 'BotGente', 0, 200, 0); b().setGameMode('creative') }]
  ]
  var chega = (x, z, y) => { L.getChunk(x >> 4, z >> 4); intLeva(b(), x + 0.5, y == null ? Number(L.getHeight(PS_Alto.MOTION_BLOCKING_NO_LEAVES, x, z)) : y, z + 0.5); L.getChunkSource().move(b()) }
  ids.forEach(id => {
    var o = {}
    passos.push([5, () => { o.l = PS.donde(S, PS.gente[id]); o.n = 0; if (o.l) chega(Math.floor(o.l.x) + 25, Math.floor(o.l.z), null) }])
    passos.push([10, () => { if (o.l && !PS.vivos[id] && ++o.n < 60) c.i-- }])
    passos.push([30, () => {
      var v = PS.vivos[id], q = PS.dato(S, id), e
      if (!o.l) { console.info('[GENTE] ' + id + ': sem lugar hoje' + (q.m ? ', morreu' : '')); return }
      if (!v) { c.ok(id + ' aparece', false, o.l.id + ' ' + Math.floor(o.l.x) + ' ' + Math.floor(o.l.z) + ' em ' + o.n / 2 + ' s'); return }
      e = v.e; chega(Math.floor(e.x) + 1, Math.floor(e.z), Number(e.y)); o.a = [Number(e.x), Number(e.y), Number(e.z)]
      o.t = q.p && q.p[String(b().uuid)] ? q.p[String(b().uuid)].n : 0
    }])
    passos.push([5, () => { var v = PS.vivos[id]; if (v) PS.llama(S, b(), id, false) }])
    passos.push([30, () => {
      var v = PS.vivos[id], q = PS.dato(S, id), e, p, d, n; if (!v || !o.a) return
      e = v.e; p = [Math.floor(e.x), Math.floor(Number(e.y) + 0.01), Math.floor(e.z)]; d = Math.round(Math.sqrt(Math.pow(e.x - o.l.x, 2) + Math.pow(e.z - o.l.z, 2))); n = q.p && q.p[String(b().uuid)] ? q.p[String(b().uuid)].n : 0
      console.info('[GENTE] ' + id + ': lugar ' + o.l.id + ' ' + Math.floor(o.l.x) + ' ' + Math.floor(o.l.z) + ' | está em ' + p.join(' ') + ', a ' + d + ' blocos | apareceu em ' + o.n / 2 + ' s | hora ' + Number(L.getDayTime()) % 24000 + ' | faz ' + String(e.persistentData.getString('apoc_pose')) + ' | conversas ' + o.t + ' -> ' + n)
      var apoio = [[0, 0], [0.3, 0.3], [-0.3, 0.3], [0.3, -0.3], [-0.3, -0.3]].some(k => !!!L.getBlockState(new INT_BlockPos(Math.floor(e.x + k[0]), Math.floor(Number(e.y) - 0.1), Math.floor(e.z + k[1]))).isAir())      // o corpo tem 0,6 de largura: na beira de um degrau, o bloco do meio é ar
      c.ok(id + ' está no seu lugar e responde', d <= 48 && n > o.t && apoio, d + ' blocos, conversas ' + o.t + ' -> ' + n + ', piso ' + L.getBlockState(new INT_BlockPos(p[0], p[1] - 1, p[2])).getBlock().getId())
    }])
  })
  passos.push([5, () => { console.info('[GENTE] ilha: ' + JSON.stringify(TR.isla()) + ' dados ' + JSON.stringify(TR.datos(S)) + '; lugares puerto: ' + JSON.stringify(VD.r.lugares.filter(l => l.id == 'puerto' || l.q == 'harbor').map(l => [l.id, l.x, l.z, l.fs]))) ; intSai(S, 'BotGente') }])
  return passos
})
