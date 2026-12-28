// SÓ NO SERVIDOR DE TESTE. Integração: as paredes dos prédios comuns vêm da paleta da região e não da parte. Se o Lost Cities não juntasse
// as duas, Larkin nasceria sem paredes: aqui se gera um lote de cada uso num mundo novo e se compara bloco por bloco com o pack.

const PAR = { LC: 'kubejs/data/apocalypse/lostcities/', USOS: ['casas', 'departamentos', 'comercios', 'tienda'], ANDAR: 6, RUA: 71 }
function parJson(r) { return JsonIO.read(PAR.LC + r + '.json') }
function parNome(id) { return String(id).replace('apocalypse:', '') }
// [x, y, z, bloco] de todas as paredes de uma peça, com a paleta que o prédio diz
// o charCodeAt do Rhino do KubeJS devolve a letra e não o número: por isso se comparam textos
function parParedes(id, cx, cz) {
  var m = parJson('multibuildings/' + id), r = [], a, b
  for (a = 0; a < m.buildings.length; a++) for (b = 0; b < m.buildings[a].length; b++) {
    var e = parJson('buildings/' + parNome(m.buildings[a][b])), pal = {}
    parJson('palettes/' + parNome(e.refpalette)).palette.forEach(q => { var n = String(q.char); if (q.block && n >= '\u3400' && n < '\u3500') pal[n] = String(q.block).split('[')[0] })
    e.parts.forEach(p => {
      var f = Number(String(p.range).split(',')[0]), s, y, z, x, l
      if (String(p.part) == 'apocalypse:vacio') return
      s = parJson('parts/' + parNome(p.part)).slices
      for (y = 0; y < s.length; y++) for (z = 0; z < 16; z++) { l = String(s[y][z]); for (x = 0; x < 16; x++) if (pal[l.charAt(x)]) r.push([(cx + a) * 16 + x, PAR.RUA + f * PAR.ANDAR + y, (cz + b) * 16 + z, pal[l.charAt(x)]]) }
    })
  }
  return r
}

intSuite('paredes', c => {
  var v = c.v, p = [[0, () => {
    var k = typeof VD != 'undefined' && VD.antes ? VD.antes.k.m : []
    v.l = PAR.USOS.map(u => k.filter(m => parNome(m[0]).indexOf('pueblo_' + u + '_') == 0)[0]).filter(m => m)
    c.ok('Larkin tem lotes comuns para olhar', v.l.length >= 3, k.length + ' peças; ' + v.l.map(m => parNome(m[0])).join(' '))
    v.l.forEach(m => { c.server.runCommandSilent('forceload add ' + m[1] * 16 + ' ' + m[2] * 16 + ' ' + (m[1] * 16 + 47) + ' ' + (m[2] * 16 + 47)) })
  }]], i, j
  for (i = 0; i < 120; i++) p.push([20, () => { v.pronto = v.pronto || v.l.every(m => { for (var x = 0; x < 3; x++) for (var z = 0; z < 3; z++) if (!c.level.hasChunk(m[1] + x, m[2] + z)) return false; return true }) }])
  for (i = 0; i < PAR.USOS.length; i++) (n => p.push([20, () => {
    var m = v.l[n], w, d, tot = {}, me = -9, ok = -1, ar = 0, q
    if (!m || !v.pronto) { if (m) c.ok(parNome(m[0]) + ' foi gerado', false, 'sem chunks'); return }
    w = parParedes(parNome(m[0]), m[1], m[2])
    // o chão do lote sobe 6 blocos por nível da cidade
    for (d = -7; d <= 43; d++) { q = w.filter((e, i) => i % 7 == 0 && String(c.level.getBlock(e[0], e[1] + d, e[2]).id) == e[3]).length; if (q > ok) { ok = q; me = d } }
    ok = 0
    w.forEach(e => { var b = String(c.level.getBlock(e[0], e[1] + me, e[2]).id); if (b == e[3]) ok++; else { tot[b] = (tot[b] || 0) + 1; if (b == 'minecraft:air') ar++ } })
    c.ok(parNome(m[0]) + ' nasce com as suas paredes', w.length > 300 && ok / w.length > 0.97, ok + ' de ' + w.length + ', desnível ' + me + ', ar ' + ar + '; no lugar: ' + Object.keys(tot).slice(0, 6).map(b => b + ' ' + tot[b]).join(', '))
    c.server.runCommandSilent('forceload remove ' + m[1] * 16 + ' ' + m[2] * 16 + ' ' + (m[1] * 16 + 47) + ' ' + (m[2] * 16 + 47))
  }]))(i)
  return p
})
