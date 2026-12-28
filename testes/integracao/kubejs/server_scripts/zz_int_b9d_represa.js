// SÓ NO SERVIDOR DE TESTE. Integração: as duas metades da represa nos quatro giros, com carregados só os chunks onde ela cai. `place template` conferia a caixa sem girar,
// para o lado +x, e recusava calado: a represa ficava pela metade. No alto e longe do vale, para não mexer em nada.
intSuite('represa', c => {
  var L = c.level, Y = 200, Z = -7600 - (-7600 % 16), pasos = [], reto = {}, le = (q, n, a, y, b) => { var w = vhEn(q, n * 48 + a, b); return String(L.getBlockState(new INT_BlockPos(w[0], Y + y, w[1])).getBlock().getId()) }
  ;[0, 1, 2, 3].forEach(g => {
    var x0 = 7600 + g * 480, q = [0, 0, x0 - x0 % 16, Z, g], ch = [], v = {}, espera = 0, a, b, w, k
    for (a = 0; a <= 95; a++) for (b = 0; b <= 31; b++) { w = vhEn(q, a, b); k = Math.floor(w[0] / 16) + ',' + Math.floor(w[1] / 16); if (!v[k]) { v[k] = 1; ch.push(k.split(',').map(Number)) } }
    pasos.push([20, () => { ch.forEach(k => { L.setChunkForced(k[0], k[1], true) }) }])
    pasos.push([20, () => {
      if (ch.some(k => !L.hasChunk(k[0], k[1])) && ++espera < 120) { c.i--; return }
      var cx = Math.floor(q[2] / 16), cz = Math.floor(q[3] / 16)
      if (g == 1 || g == 2) c.ok('giro ' + g * 90 + ': o lado +x está sem carregar', !L.hasChunk(cx + 3, cz))
      ;[0, 1].forEach(n => {
        var o = vhEn(q, n * 48, 0), pos = vrMolde(L, VD_REPRESA.PIEZAS[n], o[0], Y, o[1], g), certos = 0, mal = 0, a, b, y, id, k
        for (a = 0; a < 48; a += 3) for (b = 0; b < 32; b += 3) for (y = 0; y < 48; y += 2) { id = le(q, n, a, y, b); k = n + ',' + a + ',' + y + ',' + b; if (g == 0) { if (id != 'minecraft:air') { reto[k] = id; certos++ } } else if (reto[k]) { if (reto[k] == id) certos++; else mal++ } }
        c.ok('giro ' + g * 90 + ': a metade ' + n + ' sai inteira', pos === true && certos > 300 && mal == 0, pos + ', ' + certos + ' certos e ' + mal + ' errados')
      })
    }])
    pasos.push([2, () => {
      var p = vhEn(q, 0, 0), f = vhEn(q, 95, 31), x1 = Math.min(p[0], f[0]), x2 = Math.max(p[0], f[0]), z1 = Math.min(p[1], f[1]), z2 = Math.max(p[1], f[1]), x, y
      for (x = x1; x <= x2; x += 48) for (y = 0; y < 48; y += 4) c.server.runCommandSilent('fill ' + x + ' ' + (Y + y) + ' ' + z1 + ' ' + Math.min(x + 47, x2) + ' ' + (Y + y + 3) + ' ' + z2 + ' air')
      c.server.runCommandSilent('kill @e[type=!player,x=' + (x1 - 8) + ',y=' + (Y - 60) + ',z=' + (z1 - 8) + ',dx=' + (x2 - x1 + 16) + ',dy=120,dz=' + (z2 - z1 + 16) + ']')
      ch.forEach(k => { L.setChunkForced(k[0], k[1], false) })
    }])
  })
  return pasos
})
