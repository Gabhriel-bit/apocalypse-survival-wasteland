// SÓ NO SERVIDOR DE TESTE. Integração: a cada lugar de campo se chega a pé, da estrada mais perto até uma porta, sem pôr nem quebrar nada. Quem anda sobe um bloco pulando, desce até três e nada.
// A cabana de Renner é obrigatória: mora gente ali. valle_ruta.js põe uma escada (a_valle_escalera.js) onde o muro do lugar não deixa entrar.
intSuite('entradas', c => {
  c.folga = 1500000
  var L = c.level, BOT = 'BotEntradas', l = [], pasos = [], eje = Java.loadClass('net.minecraft.core.Direction$Axis').Y, porta = s => /_door$/.test(String(s.getBlock().getId()))
  // a altura do que se pisa numa coluna para quem vem de y, ou null
  var pisa = (x, z, y) => {
    for (var h = Math.floor(y + 1.01); h >= y - 4; h--) {
      var p = new INT_BlockPos(x, h, z), s = L.getBlockState(p), f, t, j; if (porta(s)) continue
      f = s.getCollisionShape(L, p); if (!s.getFluidState().isEmpty()) t = h + 0.8; else if (f.isEmpty()) continue; else t = h + Number(f.max(eje))
      if (t > y + 1.01 || t < y - 3.01) return null
      for (j = h + 1; j < t + 1.8; j++) { p = new INT_BlockPos(x, j, z); s = L.getBlockState(p); if (!porta(s) && !s.getCollisionShape(L, p).isEmpty()) return null }
      return t
    }
    return null
  }
  pasos.push([20, () => {
    if ((typeof VD == 'undefined' || VD.fase != 'listo') && (c.v.w = (c.v.w || 0) + 1) < 600) { c.i--; return }
    c.ok('o vale está pronto', VD.fase == 'listo', VD.fase); l = veLugares(VD.r.zonas).filter(q => /lenador|valle_/.test(q[0])); l.sort((a, b) => (b[0] == 'stonebrook_lenador') - (a[0] == 'stonebrook_lenador'))
    c.igual('a cabana de Renner está no plano', l.length ? l[0][0] : '', 'stonebrook_lenador'); intBot(c.server, BOT); INT.bots[BOT].setGameMode('spectator'); c.v.p = 0; c.v.e = 0; c.v.n = 0
  }])
  pasos.push([10, () => {
    var q = l[c.v.p], v = c.v, a, b, k, h, x, z; if (!q) return
    if (v.e == 0) {                                                 // a estrada mais perto, e o chão entre ela e o lugar carregado
      var m = [q[1] + q[3] / 2, q[2] + q[4] / 2], me = null, nota = 1e9; VD.r.caminos.forEach(w => { vrMuestras(w.p, 8).forEach(p => { var d = vlDist(p, m); if (d < nota) { nota = d; me = p } }) })
      v.solto = nota > 200; if (v.solto) me = [q[1] - 40, m[1]]    // longe de qualquer estrada: basta entrar a pé por um dos quatro lados, saindo de 40 blocos
      v.de = [Math.round(me[0]), Math.round(me[1])]; v.r = [Math.min(v.de[0], q[1]) - 56, Math.min(v.de[1], q[2]) - 56, Math.max(v.de[0], q[1] + q[3]) + 56, Math.max(v.de[1], q[2] + q[4]) + 56]; v.ch = []
      for (a = Math.floor(v.r[0] / 16); a <= Math.floor(v.r[2] / 16); a++) for (b = Math.floor(v.r[1] / 16); b <= Math.floor(v.r[3] / 16); b++) { v.ch.push([a, b]); L.setChunkForced(a, b, true) }
      intLeva(INT.bots[BOT], v.de[0], 140, v.de[1]); v.e = 1; v.n = 0; c.i--; return
    }
    if (v.e == 1) { if (++v.n < 120 && (v.n < 12 || v.ch.some(k => !L.hasChunk(k[0], k[1])) || VR.cola.length || VR.tarea || VR.obras.length)) { c.i--; return } intLeva(INT.bots[BOT], q[1] + q[3] / 2, 140, q[2] + q[4] / 2); v.e = 2; v.n = 0; c.i--; return }
    if (v.e == 2) {                                                 // a obra do lugar terminada
      h = String(c.server.persistentData.getString('apoc_sobre')).split(';'); if (h.indexOf('e' + q[0]) < 0 && ++v.n < 180) { c.i--; return }
      c.ok(q[0] + ': a entrada foi vista', h.indexOf('e' + q[0]) >= 0, v.n * 0.5 + ' s')
      v.y = Number(L.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, v.de[0], v.de[1])); v.f = [[v.de[0], v.de[1], v.y]]; v.i = 0; v.v = {}
      if (v.solto) [[q[1] + q[3] + 40, v.de[1]], [Math.round(q[1] + q[3] / 2), q[2] - 40], [Math.round(q[1] + q[3] / 2), q[2] + q[4] + 40]].forEach(w => { v.f.push([w[0], w[1], Number(L.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, w[0], w[1]))]) })
      v.f.forEach(w => { v.v[w[0] + ',' + w[1]] = 1 }); v.ok = null; v.perto = 0; v.e = 3; c.i--; return
    }
    for (k = 0; k < 2500 && v.i < v.f.length && !v.ok; k++, v.i++) {
      a = v.f[v.i]; if (a[0] >= q[1] && a[0] < q[1] + q[3] && a[1] >= q[2] && a[1] < q[2] + q[4]) { v.perto++; if (porta(L.getBlockState(new INT_BlockPos(a[0], Math.floor(a[2] + 0.01), a[1])))) v.ok = a }
      VE.LADOS.forEach(d => { x = a[0] + d[0]; z = a[1] + d[1]; if (v.v[x + ',' + z] || x < v.r[0] || z < v.r[1] || x > v.r[2] || z > v.r[3]) return; h = pisa(x, z, a[2]); if (h === null) return; v.v[x + ',' + z] = 1; v.f.push([x, z, h]) })
    }
    if (!v.ok && v.i < v.f.length) { c.i--; return }
    // o caminhão e o helicóptero não têm porta: basta andar pelo lugar
    c.ok(q[0] + ': dá para chegar a pé da estrada', !!v.ok || !/lenador|basural|granero|parador/.test(q[0]) && v.perto > 100, (v.solto ? 'de 40 blocos, primeiro lado em ' : 'da estrada em ') + v.de.join(' ') + ' ' + v.y + ' a ' + q.slice(1, 3).join(' ') + (v.ok ? ', porta em ' + v.ok.join(' ') : '') + '; casas andadas ' + v.f.length + ', dentro ' + v.perto)
    v.ch.forEach(k => { L.setChunkForced(k[0], k[1], false) }); v.p++; v.e = 0; if (v.p < l.length) c.i--
  }])
  return pasos
})
