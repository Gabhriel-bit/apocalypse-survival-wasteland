// Integração: ao limpar um dos oito prédios sem baú aparece um, dentro, com saque próprio para cada um (predio_premio.js). Usa os lotes de verdade do vale:
// os de Larkin e os que ficam fora dela. O que saiu de cada um fica em local/premio.json.   Dentro de funções é var (Rhino).
// Rodar: roda.py --raiz <worktree> --sementes -3590386801903754608 --suites premio
var IPR = { lotes: null, n: 0, fase: 'chega', t: 0, r: {}, erros: [] }
var IPR_Mao = Java.loadClass('net.minecraft.world.InteractionHand'), IPR_Toque = Java.loadClass('net.minecraft.world.phys.BlockHitResult'), IPR_Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3'), IPR_Dir = Java.loadClass('net.minecraft.core.Direction')

intSuite('premio', c => {
  var L = c.level, S = c.server, D = Java.loadClass('mcjty.lostsouls.data.LostSoulData'), info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(L)
  var forca = (m, sim) => S.runCommandSilent('forceload ' + (sim ? 'add ' : 'remove ') + m[1] * 16 + ' ' + m[2] * 16 + ' ' + ((m[1] + m[3]) * 16 - 1) + ' ' + ((m[2] + m[4]) * 16 - 1))
  var lista = () => {
    var o = JSON.parse(String(global.valleLugares())), l = [], ya = {}; if (o == null) return l
    if (o.k) o.k.m.forEach(m => l.push([m[3], m[1], m[2], m[5] || 3, m[6] || 3])); o.l.forEach(q => { if (q.f) l.push([q.q, q.f[1], q.f[2], q.f[3] || 3, q.f[4] || 3]) })
    // o nome do lote sai do Lost Cities: vale o que o jogo pôs ali
    return l.filter(m => { var q = ppLote(ppTipo(L, Number(m[1]), Number(m[2])), Number(m[1]), Number(m[2])); if (!q || ya[q.lote]) return false; m.push(q); m[1] = q.x; m[2] = q.z; return ya[q.lote] = true })
  }
  // quem está em pé no meio do prédio: a primeira coluna coberta com lugar para um corpo, do andar mais baixo para cima (debaixo pode haver cavernas)
  var dentro = m => {
    var fundo = ppFundo(L, m[1] * 16, m[2] * 16)
    for (var y = fundo; y < fundo + 50; y++) for (var i = 4; i < m[3] * 16 - 4; i += 3) for (var j = 4; j < m[4] * 16 - 4; j += 3) {
      var x = m[1] * 16 + i, z = m[2] * 16 + j, ar = a => L.getBlockState(new PP_Pos(x, a, z)).isAir()
      if (ar(y) && ar(y + 1) && L.getBlockState(new PP_Pos(x, y - 1, z)).blocksMotion() && ppCoberto(L, x, y, z) && ppOnde(L, [x, y, z], m[5])) return [x, y, z]
    }
    return null
  }
  // só os de prêmio: debaixo de um prédio pode haver uma masmorra com os seus
  var baus = m => { var r = []; for (var i = 0; i < m[3]; i++) for (var j = 0; j < m[4]; j++) L.getChunk(m[1] + i, m[2] + j).getBlockEntities().forEach((p, b) => { if (String(L.getBlock(p.getX(), p.getY(), p.getZ()).id) == 'lootr:lootr_chest' && String(b.getTable()).indexOf('apocalypse:registro/premio_') == 0) r.push([p.getX(), p.getY(), p.getZ()]) }); return r }
  var abre = (nome, a) => {
    var p = INT.bots[nome], l = []; p.closeMenu(); intLeva(p, a[0], a[1] + 1, a[2])
    p.gameMode.useItemOn(p, L, p.getMainHandItem(), IPR_Mao.MAIN_HAND, new IPR_Toque(new IPR_Vec3(a[0] + 0.5, a[1] + 0.5, a[2] + 0.5), IPR_Dir.UP, new INT_BlockPos(a[0], a[1], a[2]), false))
    if (p.containerMenu == p.inventoryMenu) return null
    for (var i = 0; i < 27; i++) { var s = p.containerMenu.getSlot(i).getItem(); if (!s.isEmpty()) l.push(s.count + ' ' + s.id) }
    p.closeMenu(); return l
  }
  var solta = q => { L.getEntities().forEach(e => { var t = false; e.getTags().forEach(w => { if (String(w).indexOf('_ls_/') == 0) t = true }); if (t) q.push(e) }); q.forEach(e => e.discard()) }
  return [
    [0, () => { c.folga = Math.max(Number(c.folga) || 0, 560000); intDia(S, 0, 1000); intBot(S, 'BotPrUm', 0, 200, 0); intBot(S, 'BotPrDois', 0, 200, 0); ['BotPrUm', 'BotPrDois'].forEach(n => { INT.bots[n].setNoGravity(true); INT.bots[n].setInvulnerable(true) }) }],
    [20, () => {
      var l = lista(); if (l.length < 4 || !IPR.lotes || l.length != IPR.lotes.length) { IPR.lotes = l; IPR.igual = 0 } else IPR.igual++
      if (IPR.igual < 10 && IPR.t++ < 300) { c.i--; return }
      IPR.t = 0; c.ok('há prédios dos oito para limpar', IPR.lotes.length >= 3, IPR.lotes.map(m => m[5].lote).join(' '))
    }],
    [5, () => {
      var m = IPR.lotes[IPR.n], i, j, d, o; if (!m) return
      o = IPR.r[m[5].lote] = IPR.r[m[5].lote] || { onde: [m[1], m[2]] }
      try {
        if (IPR.fase == 'chega') { forca(m, true); IPR.t = 0; IPR.fase = 'gera' }
        else if (IPR.fase == 'gera') {
          var falta = 0; for (i = 0; i < m[3]; i++) for (j = 0; j < m[4]; j++) if (L.getChunkSource().getChunkNow(m[1] + i, m[2] + j) == null) falta++
          if (!falta) { IPR.fase = 'antes'; IPR.t = 0 } else if (++IPR.t > 600) { IPR.erros.push('não gerou: ' + m[5].lote); IPR.fase = 'fim' }
        } else if (IPR.fase == 'antes') {
          d = D.getSoulData(L, m[1], m[2], info); o.total = Number(d.getTotalMobs()); o.infestado = !!d.isHaunted(); d.setNumberKilled(0); o.eu = dentro(m); o.baus0 = baus(m).length
          if (!o.eu) { IPR.erros.push('sem lugar: ' + m[5].lote); IPR.fase = 'fim' } else { intLeva(INT.bots.BotPrUm, o.eu[0], o.eu[1], o.eu[2]); IPR.fase = 'espera'; IPR.t = 0 }
        } else if (IPR.fase == 'espera') {                              // sujo: em dois segundos e meio não pode aparecer nada
          solta([]); if (++IPR.t > 10) { o.sujo = baus(m).length; d = D.getSoulData(L, m[1], m[2], info); d.setNumberKilled(o.total); IPR.fase = 'limpo'; IPR.t = 0 }
        } else if (IPR.fase == 'limpo') {
          if (++IPR.t > 24) {
            o.baus = baus(m); o.porque = String(PPA.porque.BotPrUm); if (o.baus.length) { var a = o.baus[0], block = L.getBlock(a[0], a[1], a[2]); o.longe = Math.round(Math.sqrt(Math.pow(a[0] - o.eu[0], 2) + Math.pow(a[2] - o.eu[2], 2)) * 10) / 10; o.um = abre('BotPrUm', a); o.dois = abre('BotPrDois', a); o.tabela = String(block.getEntity().getTable()) }
            IPR.fase = 'fim'
          }
        }
      } catch (e) { IPR.erros.push(m[5].lote + ': ' + e); IPR.fase = 'fim' }
      if (IPR.fase == 'fim') { forca(m, false); IPR.n++; IPR.fase = 'chega' }
      c.i--
    }],
    [0, () => {
      JsonIO.write('local/premio.json', { r: IPR.r, erros: IPR.erros })
      var k = Object.keys(IPR.r), ve = (t, f) => c.igual(t, k.filter(n => !f(IPR.r[n])).join(' '), '')
      k.forEach(n => { var o = IPR.r[n]; if (!o.baus || o.baus.length != 1) console.info('[PREMIO] ' + n + ' em ' + (o.eu ? o.eu.join(' ') : '?') + ': ' + o.porque) })
      c.igual('sem erros', IPR.erros.join(' | '), ''); ve('estavam infestados', o => o.infestado); ve('não tinham baú', o => o.baus0 === 0); ve('sujo, nada aparece', o => o.sujo === 0)
      c.igual('limpo, aparece um só, a 12 blocos ou menos', k.filter(n => !(IPR.r[n].baus && IPR.r[n].baus.length == 1 && IPR.r[n].longe <= 12.1)).map(n => n + ' (' + IPR.r[n].porque + ')').join(' | '), ''); ve('com a tabela do lugar', o => String(o.tabela).indexOf('apocalypse:registro/premio_') == 0)
      ve('cada um acha as suas coisas', o => o.um && o.dois && o.um.length > 0 && o.dois.length > 0); c.ok('e não são as mesmas', k.some(n => IPR.r[n].um && IPR.r[n].um.join() != IPR.r[n].dois.join()))
      ;['BotPrUm', 'BotPrDois'].forEach(n => intSai(S, n))
    }]
  ]
})
