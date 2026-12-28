// Integração: o aviso de prédio infestado só aparece dentro (predio_trancado.js). Gera uns lotes de verdade do vale e pergunta, coluna por coluna, se
// quem estivesse ali em pé estaria dentro. O desenho de cada lote fica em local/aviso_mapa.json.   Dentro de funções é var (Rhino).
var AVI = { lotes: [], n: 0, fase: 'chega', t: 0, mapa: {}, erros: [] }
function aviLotes() {
  var o = JSON.parse(String(global.valleLugares())), l = [], ya = {}
  if (o.k) o.k.m.forEach(m => l.push([m[3], m[1], m[2], m[5] || 3, m[6] || 3]))
  o.l.forEach(q => { if (q.f && !q.p) l.push([q.q, q.f[1], q.f[2], 3, 3]) })
  return l.filter(m => { if (ya[m[0]] || ['plaza', 'parada', 'baldio', 'via'].indexOf(m[0]) >= 0) return false; return ya[m[0]] = true }).slice(0, 12)
}
// '#' parede ou móvel, '.' a céu aberto, 'u' coberto mas fora, 'D' dentro, ' ' sem chão. y é o da calçada: a altura que mais se repete na beira do lote
function aviOlha(c, m) {
  var L = c.level, x0 = m[1] * 16, z0 = m[2] * 16, w = m[3] * 16, d = m[4] * 16, voto = {}, y = 0, i, j, r = [], s, h, duro = (x, a, z) => L.getBlockState(new PT_Pos(x, a, z)).blocksMotion()
  for (i = 0; i < w; i++) [0, d - 1].forEach(q => { h = Number(L.getHeight(PT_Alto, x0 + i, z0 + q)); voto[h] = (voto[h] || 0) + 1 })
  Object.keys(voto).forEach(k => { if (!y || voto[k] > voto[y]) y = Number(k) })
  var conta = { D: 0, u: 0, '.': 0 }, dentro = null, fora = null
  for (j = 0; j < d; j++) {
    s = ''
    for (i = 0; i < w; i++) {
      var X = x0 + i, Z = z0 + j, a = y; if (duro(X, a, Z) && !duro(X, a + 1, Z)) a++                     // um degrau
      h = duro(X, a, Z) || duro(X, a + 1, Z) ? '#' : ptDentro(L, X, a, Z) ? 'D' : Number(L.getHeight(PT_Alto, X, Z)) > a + 2 ? 'u' : '.'
      s += h; if (h != '#') conta[h]++
      if (h == 'D' && !dentro && ptDado(L, new PT_Pos(X, a, Z))) dentro = [X, a, Z]
      if (h == '.' && !fora && duro(X, a - 1, Z) && ptDado(L, new PT_Pos(X, a, Z))) fora = [X, a, Z]
    }
    r.push(s)
  }
  AVI.mapa[m[0] + ' ' + m[1] + ',' + m[2]] = { y: y, conta: conta, linhas: r }
  return { dentro: dentro, fora: fora }
}
function aviPassos(c) {
  var forca = (m, sim) => c.server.runCommandSilent('forceload ' + (sim ? 'add ' : 'remove ') + m[1] * 16 + ' ' + m[2] * 16 + ' ' + ((m[1] + m[3]) * 16 - 1) + ' ' + ((m[2] + m[4]) * 16 - 1)), par = null
  return [
    [0, () => { c.folga = Math.max(Number(c.folga) || 0, 560000); intDia(c.server, 1, 1000) }],
    [20, () => {
      // a lista existe desde o começo e vai se enchendo: espera ter bastante e parar de crescer
      var l = JSON.parse(String(global.valleLugares())) == null ? [] : aviLotes()
      if (l.length < 6 || l.length != AVI.lotes.length) { AVI.lotes = l; AVI.igual = 0 } else AVI.igual++
      if (AVI.igual < 10 && AVI.t++ < 300) { c.i--; return }
      AVI.t = 0; c.ok('há lotes para olhar', AVI.lotes.length > 5, AVI.lotes.map(m => m[0]).join(' '))
    }],
    [5, () => {
      var m = AVI.lotes[AVI.n], i, j; if (!m) return
      if (AVI.fase == 'chega') { forca(m, true); AVI.t = 0; AVI.fase = 'gera' }
      else {
        var falta = 0; for (i = 0; i < m[3]; i++) for (j = 0; j < m[4]; j++) if (c.level.getChunkSource().getChunkNow(m[1] + i, m[2] + j) == null) falta++
        if (!falta && AVI.fase == 'gera') { AVI.fase = 'olha'; AVI.t = 0 }
        else if (AVI.fase == 'olha' && ++AVI.t > 4) {
          try {
            var r = aviOlha(c, m)
            if (!par && r.dentro && r.fora) {
              var p = intBot(c.server, 'BotAviso'), vai = q => { p.setNoGravity(true); intLeva(p, q[0], q[1], q[2]); return ptAvisa(p) }
              par = { fora: vai(r.fora), dentro: vai(r.dentro), outra: vai(r.dentro), rua: vai(r.fora) }; intSai(c.server, 'BotAviso')
            }
          } catch (e) { AVI.erros.push(m[0] + ': ' + e) }
          AVI.fase = 'fim'
        } else if (++AVI.t > 600) { AVI.erros.push('não gerou: ' + m[0]); AVI.fase = 'fim' }
        if (AVI.fase == 'fim') { forca(m, false); AVI.n++; AVI.fase = 'chega' }
      }
      c.i--
    }],
    [0, () => {
      JsonIO.write('local/aviso_mapa.json', { mapa: AVI.mapa, erros: AVI.erros })
      var k = Object.keys(AVI.mapa), com = k.filter(n => AVI.mapa[n].conta.D > 40)
      c.igual('sem erros', AVI.erros.join(' | '), '')
      c.ok('quase todo lote tem um lado de dentro', com.length >= k.length * 0.7, k.map(n => n + ' ' + JSON.stringify(AVI.mapa[n].conta)).join('; '))
      c.igual('na rua não avisa; dentro avisa uma vez só', JSON.stringify(par), '{"fora":false,"dentro":true,"outra":false,"rua":false}')
      c.igual('o texto do mod está desligado', String(Java.loadClass('mcjty.lostsouls.setup.Config').ANNOUNCE_ENTER.get()), 'false')
    }]
  ]
}
intSuite('aviso', aviPassos)
