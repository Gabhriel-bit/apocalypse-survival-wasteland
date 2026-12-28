// O vale pergunta ao Lost Cities só os quatro dados que usa (vdFicha), e não o chunk inteiro. Aqui os dois jeitos são comparados em 300 chunks do mundo de verdade: na cidade, na borda e no campo.
intSuite('valle_ficha', c => {
  var passos = [], i, dif = [], n = 0, cid = 0, alta = 0, trem = 0, leve = 0, inteira = 0
  for (i = 0; i < 28; i++) passos.push([VD.C ? 200 : 1, () => {}])
  var bloco = b => () => {
    var lv = Utils.server.overworld(), inf = VD_LC.lostCitiesImp.getLostInfo(lv), pt = VD.r ? ['haven', 'mills', 'landing', 'gap', 'ridge'].map(k => VD.r.pueblos[k]) : [], j, t, a, e, x, z
    VD.zona = VD.zona || vdZonaDe(lv)
    for (j = 0; j < 10 && pt.length; j++) {
      x = Math.floor(pt[b % 5][0] / 16) + ((b * 37 + j * 23) % 61) - 30; z = Math.floor(pt[b % 5][1] / 16) + ((b * 53 + j * 41) % 61) - 30
      e = vdPregunta(inf, x, z); if (e == null) continue
      t = vdNanos(); a = vdFicha(inf, x, z); leve += vdNanos() - t; t = vdNanos(); e = inf.getChunkInfo(x, z); inteira += vdNanos() - t
      a = [a.isCity(), a.getCityLevel(), a.getMaxHighwayLevel(), a.getRailType()].join(' '); e = [e.isCity(), Number(e.getCityLevel()), Number(e.getMaxHighwayLevel()), String(e.getRailType())].join(' ')
      n++; if (/^true/.test(e)) cid++; if (!/ -1 [A-Z_]+$/.test(e)) alta++; if (!/NONE$/.test(e)) trem++; if (a !== e) dif.push(x + ',' + z + ': ' + a + ' / ' + e)
    }
  }
  for (i = 0; i < 30; i++) passos.push([2, bloco(i)])
  passos.push([0, () => {
    console.info('[VALE] ficha ' + (leve / 1e6 / Math.max(1, n)).toFixed(2) + ' ms, chunk inteiro ' + (inteira / 1e6 / Math.max(1, n)).toFixed(2) + ' ms, em ' + n + ' chunks')
    c.ok('comparou cidade e campo', n > 200 && cid > 20 && cid < n, n + ' chunks, ' + cid + ' de cidade, ' + alta + ' com rodovia, ' + trem + ' com trilho')
    c.ok('a ficha e o chunk inteiro dizem o mesmo', !dif.length, dif.length + ' diferentes: ' + dif.slice(0, 4).join(' | '))
  }])
  return passos
})
