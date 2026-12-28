// SÓ NO SERVIDOR DE TESTE. Integração: a curva e a rampa da via do vale, com o Create de verdade. O Create confere cada união de tempos em tempos
// e apaga a que não fecha; aqui se espera essa conferência e se olha se as duas pontas continuam unidas e fazem parte da mesma linha.

intSuite('via', c => {
  var X = 4000, Y = 200, Z = 4000, cmd = q => c.server.runCommandSilent(q), L = vvCeldas([[X, Z], [X, Z + 40], [X + 24, Z + 64], [X + 60, Z + 64]]), H = [], i, YS, T, F, U
  for (i = 0; i < 8; i++) H.push(Y + 1 + Math.min(3, i)); YS = vvAlturas(L, H); T = vvTramos(L, YS); F = vvForma(L, T)
  var b = i => c.level.getBlock(L[i][0], YS[i] + 1, L[i][1]), uniao = i => { var e = b(i).entity; return e ? e.getConnections() : null }
  var limpa = () => { L.forEach((q, i) => { if (i % 4 == 0) cmd('fill ' + (q[0] - 3) + ' ' + (YS[i] - 1) + ' ' + (q[1] - 3) + ' ' + (q[0] + 3) + ' ' + (YS[i] + 4) + ' ' + (q[1] + 3) + ' air') }) }
  var chunks = q => cmd('forceload ' + q + ' ' + (X - 8) + ' ' + (Z - 8) + ' ' + (X + 70) + ' ' + (Z + 70)), confere = quando => {
      T.forEach(t => {
        var a = uniao(t[0]), z = uniao(t[1]), n = quando + (YS[t[0]] == YS[t[1]] ? 'a curva' : 'a rampa')
        c.ok(n + ' de ' + t[0] + ' continua unida', a != null && a.size() == 1, String(b(t[0]).id)); c.ok(n + ' tem a outra ponta', z != null && z.size() == 1, String(b(t[1]).id))
        if (a != null && a.size() == 1) { var q = a.values().iterator().next(), r = Number(q.getRadius()), l = Number(q.getLength()); if (YS[t[0]] == YS[t[1]]) { c.ok('raio de 23,5', Math.abs(r - 23.5) < 0.1, r); c.ok('um quarto de volta', Math.abs(l - 36.9) < 0.6, l) } else c.ok('rampa de seis blocos', Math.abs(l - 6.1) < 0.4, l) }
      })
  }
  return [
    [0, () => { chunks('add') }],
    [300, () => {
      limpa(); L.forEach((q, i) => { cmd('fill ' + (q[0] - 2) + ' ' + YS[i] + ' ' + (q[1] - 2) + ' ' + (q[0] + 2) + ' ' + YS[i] + ' ' + (q[1] + 2) + ' gravel keep') })
      L.forEach((q, i) => { if (F[i]) cmd('setblock ' + q[0] + ' ' + (YS[i] + 1) + ' ' + q[1] + ' create:track[shape=' + F[i] + ']') })
      T.forEach(t => { var u = t.map(i => [L[i][0], YS[i] + 1, L[i][1], L[i][2], L[i][3]]); t.forEach((n, k) => { cmd('setblock ' + u[k].slice(0, 3).join(' ') + ' create:track[shape=' + F[n] + ',turn=true]' + vvUnion(u[0], u[1], k)) }) })
    }],
    [100, () => { c.ok('há uma curva e pelo menos duas rampas', T.length >= 3, T.length); var t = T[T.length - 1]; c.ok('a curva tem as pontas em chunks diferentes', L[t[0]][0] >> 4 != L[t[1]][0] >> 4 && L[t[0]][1] >> 4 != L[t[1]][1] >> 4); confere('') }],
    // fora da área do nascimento, que nunca sai da memória. Longe e de volta: os chunks saem da memória, vão para o disco e são lidos de novo, como ao reabrir o mundo
    [2, () => { cmd('save-all flush'); chunks('remove') }],
    [400, () => { c.ok('os chunks foram descarregados', !c.level.hasChunk((X + 24) >> 4, (Z + 64) >> 4)); chunks('add') }],
    [100, () => {
      confere('de volta, ')
      limpa(); chunks('remove'); cmd('kill @e[type=item]')
    }]
  ]
})
