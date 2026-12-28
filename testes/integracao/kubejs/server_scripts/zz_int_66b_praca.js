// Integração: onde se aparece num mundo novo e onde se renasce sem cama não há árvore do bioma tapando a vista (valle_parada.js).
// Vale num mundo recém-criado: roda.py --suites praca. A semente 5514070140349808270 é de selva: sem a limpeza, falha
intSuite('praca', c => {
  var L = c.level, NOME = 'BotPraca', sp = L.getSharedSpawnPos(), X = Number(sp.getX()), Y = Number(sp.getY()), Z = Number(sp.getZ()), T = /_(log|leaves)$|:(vine|bamboo|cocoa|mushroom_stem|mangrove_propagule|(red|brown)_mushroom_block)$/
  // árvores numa caixa, sem contar as folhas postas à mão
  var conta = (x0, x1, y0, y1, z0, z1) => { var n = 0, q = {}, x, y, z, b; for (x = x0; x <= x1; x++) for (z = z0; z <= z1; z++) for (y = y0; y <= y1; y++) { b = L.getBlock(x, y, z); if (!T.test(String(b.id)) || String(b.blockState).indexOf('persistent=true') >= 0) continue; n++; q[String(b.id)] = (q[String(b.id)] || 0) + 1 } return [n, JSON.stringify(q)] }
  // em volta de alguém: 5 blocos para cada lado, dos pés até 6 acima
  var emVolta = p => { var x = Math.floor(p.x), y = Math.floor(p.y), z = Math.floor(p.z); return conta(x - 5, x + 5, y, y + 6, z - 5, z + 5) }
  // até onde se enxerga, em 16 direções, à altura dos olhos: folha também tapa
  var livre = p => { var n = 0, i, d, a; for (i = 0; i < 16; i++) { a = i * 0.3926991; for (d = 1; d <= 5; d++) if (/_leaves$|_log$/.test(String(L.getBlock(Math.floor(p.x + d * Math.cos(a)), Math.floor(p.y + 1.62), Math.floor(p.z + d * Math.sin(a))).id))) break; if (d > 5) n++ } return n }
  var olha = quando => { var p = INT.bots[NOME], v = emVolta(p), n = livre(p); c.ok(quando + ': nenhum galho nem folha a 5 blocos', v[0] == 0, v.join(' ')); c.ok(quando + ': a vista não esbarra em folhas', n >= 14, n + ' de 16 direções'); c.ok(quando + ': no ponto do mundo', Math.abs(p.x - X) <= 2 && Math.abs(p.z - Z) <= 2, [Math.floor(p.x), Math.floor(p.y), Math.floor(p.z)].join(' ') + ', o ponto é ' + [X, Y, Z].join(' ')) }
  return [
    [40, () => {
      var k = VD.antes && VD.antes.k, m = k ? k.m.filter(q => q[3] == 'plaza')[0] : null, v
      c.ok('há praça em Larkin', m != null); c.ok('a praça foi limpa', c.server.persistentData.getBoolean('apoc_plaza_limpia'))
      if (m != null) { v = conta(m[1] * 16, m[1] * 16 + 47, Y, Y + 40, m[2] * 16, m[2] * 16 + 47); c.ok('nenhuma árvore do bioma no lote', v[0] == 0, v.join(' ')) }
      intBot(c.server, NOME)
    }],
    [10, () => { olha('ao chegar'); intLeva(INT.bots[NOME], X + 300, 200, Z) }],
    [10, () => { intRenasce(c.server, NOME) }],
    [10, () => { olha('ao voltar da morte'); intSai(c.server, NOME) }]
  ]
})
