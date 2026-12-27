// SÓ NO SERVIDOR DE TESTE. Integração: a curva e a rampa da via do vale, com o Create de verdade. O Create confere cada união de tempos em tempos
// e apaga a que não fecha; aqui se espera essa conferência e se olha se a outra ponta foi completada por ele.

intSuite('via', c => {
  var X = 0, Y = 200, Z = 0, cmd = q => c.server.runCommandSilent(q), L = vvCeldas([[X, Z], [X, Z + 40], [X + 24, Z + 64], [X + 60, Z + 64]]), H = [], i, YS, T, F, U
  for (i = 0; i < 8; i++) H.push(Y + 1 + Math.min(3, i)); YS = vvAlturas(L, H); T = vvTramos(L, YS); F = vvForma(L, T)
  var b = i => c.level.getBlock(L[i][0], YS[i] + 1, L[i][1]), uniao = i => { var e = b(i).entity; return e ? e.getConnections() : null }
  var limpa = () => { L.forEach((q, i) => { if (i % 4 == 0) cmd('fill ' + (q[0] - 3) + ' ' + (YS[i] - 1) + ' ' + (q[1] - 3) + ' ' + (q[0] + 3) + ' ' + (YS[i] + 4) + ' ' + (q[1] + 3) + ' air') }) }
  return [
    [0, () => { cmd('forceload add ' + (X - 8) + ' ' + (Z - 8) + ' ' + (X + 70) + ' ' + (Z + 70)) }],
    [40, () => {
      limpa(); L.forEach((q, i) => { cmd('fill ' + (q[0] - 2) + ' ' + YS[i] + ' ' + (q[1] - 2) + ' ' + (q[0] + 2) + ' ' + YS[i] + ' ' + (q[1] + 2) + ' gravel keep') })
      L.forEach((q, i) => { if (F[i]) cmd('setblock ' + q[0] + ' ' + (YS[i] + 1) + ' ' + q[1] + ' create:track[shape=' + F[i] + ']') })
      T.forEach(t => { var u = t.map(i => [L[i][0], YS[i] + 1, L[i][1], L[i][2], L[i][3]]); cmd('setblock ' + u[0].slice(0, 3).join(' ') + ' create:track[shape=' + F[t[0]] + ',turn=true]' + vvUnion(u[0], u[1])) })
    }],
    [100, () => {
      c.ok('há uma curva e pelo menos duas rampas', T.length >= 3, T.length)
      T.forEach(t => {
        var a = uniao(t[0]), z = uniao(t[1]), n = YS[t[0]] == YS[t[1]] ? 'a curva' : 'a rampa'
        c.ok(n + ' de ' + t[0] + ' continua unida', a != null && a.size() == 1, String(b(t[0]).id)); c.ok('e o Create completou a outra ponta', z != null && z.size() == 1, String(b(t[1]).id))
        if (a != null && a.size() == 1) { var q = a.values().iterator().next(), r = Number(q.getRadius()), l = Number(q.getLength()); if (YS[t[0]] == YS[t[1]]) { c.ok('raio de 23,5', Math.abs(r - 23.5) < 0.1, r); c.ok('um quarto de volta', Math.abs(l - 36.9) < 0.6, l) } else c.ok('rampa de seis blocos', Math.abs(l - 6.1) < 0.4, l) }
      })
      limpa(); cmd('forceload remove ' + (X - 8) + ' ' + (Z - 8) + ' ' + (X + 70) + ' ' + (Z + 70)); cmd('kill @e[type=item]')
    }]
  ]
})
