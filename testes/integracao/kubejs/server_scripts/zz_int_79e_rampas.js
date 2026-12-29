// Integração: as rampas de rua de Larkin ficam inteiras, dá para subi-las a pé, e o que ainda espera a vez não é guardado como feito.
// Rodar: roda.py --raiz <worktree> --sementes 200654108690707 --suites rampas_larkin   (nessa semente uma rampa fica debaixo de bétulas, em -984 -1304)

intSuite('rampas_larkin', c => {
  c.folga = 900000
  var S = c.server, L = c.level, Alto = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'), lista = [], passos = [
    [20, () => { if (VD.fase != 'listo' && (c.v.w = (c.v.w || 0) + 1) < 600) { c.i--; return } c.ok('o vale está pronto', VD.fase == 'listo', VD.fase); intBot(S, 'BotRampa', 0, 200, 0); INT.bots.BotRampa.setGameMode('creative') }]
  ]
  var leva = (x, z) => { L.getChunk(x >> 4, z >> 4); intLeva(INT.bots.BotRampa, x + 0.5, 150, z + 0.5); L.getChunkSource().move(INT.bots.BotRampa) }
  passos.push([5, () => {
    var inf = VD_LC.lostCitiesImp.getLostInfo(L), h = VD.r.pueblos.haven, k, q, d
    for (k in VR.calle) { q = k.split(',').map(Number); if (Math.abs(q[0] * 16 - h[0]) > 420 || Math.abs(q[1] * 16 - h[1]) > 420) continue; var ci = inf.getChunkInfo(q[0], q[1]); if (!ci.isCity()) continue; d = ci.getStreetSlopeDirection(); if (d) lista.push([q[0], q[1], String(d), vnPiso(Number(ci.getCityLevel()))]) }
    lista.sort((a, b) => (Math.abs(a[0] + 62) + Math.abs(a[1] + 82)) - (Math.abs(b[0] + 62) + Math.abs(b[1] + 82)))
    console.info('[RAMPAS] semente ' + L.getSeed() + ', Larkin em ' + h.join(' ') + ': ' + lista.length + ' rampas; as mais perto de -984 -1304: ' + lista.slice(0, 6).map(r => r.join(' ')).join(' | '))
    c.ok('há rampas em Larkin', lista.length > 0, lista.length); leva(lista[0][0] * 16 + 8, lista[0][1] * 16 + 8)
  }])
  // chegar enche a fila; o que se guardaria agora não pode ter nada do que espera
  passos.push([5, () => { if (!VR.cola.length && (c.v.f = (c.v.f || 0) + 1) < 40) c.i-- }])
  passos.push([1, () => { var n = VR.cola.length, g = {}; vrTerminados().forEach(k => { g[k] = 1 }); c.ok('nada do que espera a vez conta como feito', n > 0 && !VR.cola.some(e => !!g[e[0]]), n + ' na fila') }])
  for (var i = 0; i < 8; i++) (i => {
    passos.push([1, () => { var r = lista[i]; if (r) leva(r[0] * 16 + 8, r[1] * 16 + 8); c.v.t = 0 }])
    passos.push([20, () => { var r = lista[i]; if (r && (!VR.hechas[r[0] + ',' + r[1]] || VR.cola.length || VR.tarea) && ++c.v.t < 180) c.i-- }])
    passos.push([5, () => {
      var r = lista[i], a, x, z, y, h = [], tapa = 0, st, p; if (!r) return
      for (a = 0; a < 16; a++) {      // do lado baixo ao alto, pela coluna do meio
        x = r[0] * 16 + (r[2] == 'XMAX' ? a : r[2] == 'XMIN' ? 15 - a : 8); z = r[1] * 16 + (r[2] == 'ZMAX' ? a : r[2] == 'ZMIN' ? 15 - a : 8)
        for (y = r[3] + 9; y > r[3] - 8; y--) { p = new VR_Pos(x, y, z); st = L.getBlockState(p); if (vrArbol(st)) { tapa++; continue } if (st.blocksMotion()) break } h.push(y)
      }
      var salto = 0; for (a = 1; a < 16; a++) salto = Math.max(salto, h[a] - h[a - 1])
      c.ok('a rampa ' + r.slice(0, 3).join(' ') + ' sobe a pé', salto <= 1 && h[15] - h[0] >= 5 && tapa == 0, 'alturas ' + h.join(' ') + ', piso ' + r[3] + ', blocos de árvore ' + tapa + ', esperou ' + c.v.t + ' s, na fila ' + VR.cola.length)
    }])
  })(i)
  // o corte que se via do alto: a rua inteira de -1030 a -950 na mesma linha
  passos.push([5, () => { if (String(L.getSeed()) != '200654108690707') return; var o = [], x, y, st; for (x = -1030; x <= -950; x += 2) { y = L.getHeight(Alto.MOTION_BLOCKING_NO_LEAVES, x, -1304) - 1; st = L.getBlockState(new VR_Pos(x, y, -1304)); o.push(x + ':' + y + ':' + String(st.getBlock().getId()).split(':')[1]) } console.info('[RAMPAS] rua de -1304: ' + o.join(' ')) }])
  passos.push([5, () => { intSai(S, 'BotRampa') }])
  return passos
})
