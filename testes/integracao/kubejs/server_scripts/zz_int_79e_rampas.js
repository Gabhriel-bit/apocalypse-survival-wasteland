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

// ---------- fechar o mundo com a fila cheia e abrir de novo ----------
// _antes chega a uma estrada e a Larkin e para o servidor com a fila cheia; _depois confere que tudo termina e que nada muda por ser feito de novo.
// Com --antes-com e um pack anterior à correção, _depois diz o que acontece com um mundo que já ficou pela metade.
var IRR = { on: false }
ServerEvents.tick(e => {      // o que ainda esperava no último tick antes de fechar
  if (!IRR.on || !VR.cola) return; var pd = e.server.persistentData, l = VR.cola.map(q => q[0]); if (VR.tarea && VR.k) l.push(VR.k); pd.putString('int_ruas_fila', l.join(';'))
  var f = {}; l.forEach(k => { f[k] = 1 }); l = []; for (var k in VR.hechas) if (!f[k]) l.push(k); pd.putString('int_ruas_feitas', l.join(';'))
})
function irrLeva(L, x, z) { L.getChunk(x >> 4, z >> 4); intLeva(INT.bots.BotRua, x + 0.5, 150, z + 0.5); L.getChunkSource().move(INT.bots.BotRua) }
// VD.falta: as cidades pequenas do vale só entram no Lost Cities uns segundos depois do mapa. Quem fosse longe antes disso veria campo onde depois há cidade; um jogador está em Larkin
function irrVale(c) { return [20, () => { if ((VD.fase != 'listo' || VD.falta) && (c.v.w = (c.v.w || 0) + 1) < 600) { c.i--; return } c.ok('o vale está pronto', VD.fase == 'listo' && !VD.falta, VD.fase + ' ' + VD.falta); intBot(c.server, 'BotRua', 0, 200, 0); INT.bots.BotRua.setGameMode('creative') }] }
// a rampa de um chunk: null se não tem; senão o maior degrau pela coluna do meio e o quanto sobe
function irrRampa(L, k) {
  var q = k.split(',').map(Number), ci = VD_LC.lostCitiesImp.getLostInfo(L).getChunkInfo(q[0], q[1]), d = ci.isCity() ? ci.getStreetSlopeDirection() : null, y0, h = [], a, x, z, y, st, m = 0; if (!d || !VR.calle[k]) return null
  d = String(d); y0 = vnPiso(Number(ci.getCityLevel())); for (a = 0; a < 16; a++) { x = q[0] * 16 + (d == 'XMAX' ? a : d == 'XMIN' ? 15 - a : 8); z = q[1] * 16 + (d == 'ZMAX' ? a : d == 'ZMIN' ? 15 - a : 8); for (y = y0 + 9; y > y0 - 8; y--) { st = L.getBlockState(new VR_Pos(x, y, z)); if (!vrArbol(st) && st.blocksMotion()) break } h.push(y) }
  for (a = 1; a < 16; a++) m = Math.max(m, h[a] - h[a - 1]); return { inteira: m <= 1 && h[15] - h[0] >= 5, h: h }
}
// a estrada de um chunk: quantas colunas do meio da pista há, e quantas têm calçamento
function irrEstrada(L, k) {
  var tr = VR.cerca[k] || [], q = k.split(',').map(Number), n = 0, ok = 0, i, x, z, c, y, j, b; if (!tr.length) return null; if (VD_LC.lostCitiesImp.getLostInfo(L).getChunkInfo(q[0], q[1]).isCity()) return null
  for (i = 0; i < 256; i += 5) { x = q[0] * 16 + (i & 15); z = q[1] * 16 + (i >> 4); c = vrColumna(tr, VR.tipos, x, z); if (!c || c[1] > VR_ANCHO[c[0]] - 1) continue; n++; y = Math.round(c[2]) - 1; for (j = -2; j <= 6; j++) { b = String(L.getBlockState(new VR_Pos(x, y + j, z)).getBlock().getId()); if (/gray_concrete|yellow_terracotta|:gravel|coarse_dirt|dirt_path|spruce_planks/.test(b)) { ok++; break } } }
  return n ? { n: n, ok: ok } : null
}
function irrFoto(L, k) { var q = k.split(',').map(Number), o = {}, x, y, z, s; for (x = 0; x < 16; x++) for (z = 0; z < 16; z++) for (y = 60; y < 100; y++) { s = String(L.getBlockState(new VR_Pos(q[0] * 16 + x, y, q[1] * 16 + z)).getBlock().getId()); if (!/air$|leaves$|snow$|:(fire|water|short_grass|grass|grass_block|dirt|vine)$/.test(s)) o[x + ' ' + y + ' ' + z] = s } return o }
function irrMapa() { return VD.r.caminos.map(c => { var s = 0; c.p.forEach((q, i) => { s = (s * 31 + Math.round(q[0]) * 7 + Math.round(q[1])) % 1000003 }); return c.t + ':' + c.p.length + ':' + s }).join(' ') + ' chunks ' + Object.keys(VR.cerca).length }
function irrLista(pd, n) { var s = String(pd.getString(n)); return s ? s.split(';') : [] }
function irrConta(L, l) { var r = { rampas: 0, cortadas: [], estradas: 0, falta: [] }; l.forEach(k => { var a = irrRampa(L, k), e = a ? null : irrEstrada(L, k); if (a) { r.rampas++; if (!a.inteira) r.cortadas.push(k + ' (' + a.h.join(' ') + ')') } if (e) { r.estradas++; if (e.ok < e.n * 0.8) r.falta.push(k + ' ' + e.ok + '/' + e.n) } }); return r }

intSuite('ruas_antes', c => {
  c.folga = 900000; var S = c.server, L = c.level, pd = S.persistentData
  return [irrVale(c),
    [5, () => {      // um pedaço de estrada longe das cidades, e a rampa de Larkin com mais rampas em volta
      var p = VD.r.caminos[0].p, best = null, h = VD.r.pueblos.haven, l = [], k; p.forEach(q => { var d = 1e9, n; for (n in VD.r.pueblos) if (VD.r.pueblos[n]) d = Math.min(d, Math.abs(q[0] - VD.r.pueblos[n][0]) + Math.abs(q[1] - VD.r.pueblos[n][1])); if (!best || d > best[2]) best = [q[0], q[1], d] })
      for (k in VR.calle) { var q = k.split(',').map(Number); if (Math.abs(q[0] * 16 - h[0]) < 420 && Math.abs(q[1] * 16 - h[1]) < 420 && irrTem(L, q)) l.push(q) }
      l.sort((a, b) => l.filter(q => Math.abs(q[0] - b[0]) < 9 && Math.abs(q[1] - b[1]) < 9).length - l.filter(q => Math.abs(q[0] - a[0]) < 9 && Math.abs(q[1] - a[1]) < 9).length)
      c.v.est = best; c.v.ram = l[0]; console.info('[RUAS] estrada ' + best.join(' ') + ', rampas em Larkin ' + l.length + ', vai a ' + l[0]); irrLeva(L, Math.floor(best[0]), Math.floor(best[1]))
    }],
    [5, () => { if (VR.cola.length < 12 && (c.v.a = (c.v.a || 0) + 1) < 60) { c.i--; return } c.v.fe = VR.cola.length }],
    [0, () => { IRR.on = true; irrLeva(L, c.v.ram[0] * 16 + 8, c.v.ram[1] * 16 + 8) }],
    [1, () => { if (VR.cola.length < 60 && (c.v.b = (c.v.b || 0) + 1) < 200) c.i-- }],
    [0, () => { VR.n = 199; VR.sucio = true }],      // o salvamento de cada dez segundos calha agora, com a fila cheia
    [2, () => {
      var g = vrLeeHechas(pd).split(';').filter(k => k), f = irrLista(pd, 'int_ruas_fila'), m = {}; g.forEach(k => { m[k] = 1 }); var ruins = f.filter(k => m[k]).length
      pd.putString('int_ruas_mapa', irrMapa()); console.info('[RUAS] mapa ' + irrMapa()); pd.putInt('int_ruas_velho', typeof vrTerminados == 'undefined' ? 1 : 0)
      console.info('[RUAS] ao fechar: ' + f.length + ' na fila, ' + g.length + ' guardados como feitos, dos quais ' + ruins + ' ainda esperavam; estrada tinha ' + c.v.fe)
      c.ok('fecha com a fila cheia', f.length > 30, f.length); if (typeof vrTerminados != 'undefined') c.igual('nenhum dos que esperam está guardado como feito', ruins, 0)
    }]
  ]
})
function irrTem(L, q) { var ci = VD_LC.lostCitiesImp.getLostInfo(L).getChunkInfo(q[0], q[1]); return ci.isCity() && !!ci.getStreetSlopeDirection() }

intSuite('ruas_depois', c => {
  c.folga = 900000; var S = c.server, L = c.level, pd = S.persistentData, velho = pd.getInt('int_ruas_velho') == 1
  return [
    [0, () => { c.v.fila = irrLista(pd, 'int_ruas_fila'); c.v.feitas = irrLista(pd, 'int_ruas_feitas') }], irrVale(c),
    [5, () => {
      console.info('[RUAS] mapa ' + irrMapa()); c.igual('o mapa das estradas é o mesmo ao abrir', irrMapa(), String(pd.getString('int_ruas_mapa')))
      var g = {}; vrLeeHechas(pd).split(';').forEach(k => { g[k] = 1 }); c.v.perdidos = c.v.fila.filter(k => g[k]); c.v.refaz = c.v.feitas.filter(k => k && !g[k]); c.v.sobra = c.v.feitas.filter(k => g[k])
      c.v.cedo = irrConta(L, c.v.fila); c.v.conta = {}; var o = vrChunk; vrChunk = (lv, k) => {
        c.v.conta[k] = (c.v.conta[k] || 0) + 1; var t = o(lv, k), q = k.split(',').map(Number), ci = VD_LC.lostCitiesImp.getLostInfo(lv).getChunkInfo(q[0], q[1]), n = (VR.cerca[k] || []).length
        c.v.diario = c.v.diario || {}; if (!n) return t
        c.v.diario[k] = 'cidade ' + ci.isCity() + ' obra ' + (t != null) + ' habitado ' + lv.getChunk(q[0], q[1]).getInhabitedTime() + ' tic ' + S.getTickCount()
        return t == null ? t : () => { var r = t(), e; if (r) { e = irrEstrada(L, k); c.v.diario[k] += ' | acaba no tic ' + S.getTickCount() + ' com ' + (e ? e.ok + '/' + e.n : 'nada') + ', cidade ' + ci.isCity() } return r }
      }
      c.v.foto = {}; c.v.refaz.concat(c.v.sobra).slice(0, 14).forEach(k => { c.v.foto[k] = irrFoto(L, k) })
      console.info('[RUAS] ao abrir (' + (velho ? 'mundo do pack anterior' : 'mundo com a correção') + '): esperavam ' + c.v.fila.length + ', guardados como feitos sem estar ' + c.v.perdidos.length + ', feitos depois do último salvamento ' + c.v.refaz.length + '; rampas ' + c.v.cedo.rampas + ', cortadas ' + c.v.cedo.cortadas.length + '; estradas ' + c.v.cedo.estradas + ', sem pista ' + c.v.cedo.falta.length)
    }]].concat([0, 1, 2, 3, 4, 5, 6, 7].map(i => [1, () => { var l = c.v.fila, k = l[Math.floor(i * (l.length - 1) / 7)]; if (!k) return; k = k.split(',').map(Number); irrLeva(L, k[0] * 16 + 8, k[1] * 16 + 8); c.v.t = 0 }]).reduce((a, p) => a.concat([p, [20, () => { if ((VR.cola.length || VR.tarea || c.v.t < 3) && ++c.v.t < 120) c.i-- }]]), [])).concat([
    // quem ainda não teve a vez é visitado, e só se mede com a fila vazia por cinco segundos seguidos: num lugar novo o terreno demora a carregar
    [20, () => {
      if ((c.v.g = (c.v.g || 0) + 1) > 400) return; if (VR.cola.length || VR.tarea) { c.v.q = 0; c.i--; return }
      var f = velho ? null : c.v.fila.filter(k => !c.v.conta[k])[0]; if (f) { var q = f.split(',').map(Number); irrLeva(L, q[0] * 16 + 8, q[1] * 16 + 8); c.v.q = 0; c.i--; return }
      if ((c.v.q = (c.v.q || 0) + 1) < 5) c.i--
    }],
    [5, () => {
      console.info('[RUAS] ao medir, na fila ' + VR.cola.length + ', em obra ' + !!VR.tarea + ', esperou ' + c.v.g + ' s')
      var r = irrConta(L, c.v.fila), dois = Object.keys(c.v.conta).filter(k => c.v.conta[k] > 1), ja = c.v.sobra.filter(k => c.v.conta[k]), dif = [], falta = c.v.fila.filter(k => !c.v.conta[k])
      for (var k in c.v.foto) { var a = c.v.foto[k], b = irrFoto(L, k), q, n = 0, x = {}; for (q in b) if (a[q] != b[q]) { n++; x[(a[q] || '-') + '>' + b[q]] = 1 } for (q in a) if (!(q in b)) { n++; x[a[q] + '>-'] = 1 } if (n) dif.push((Object.keys(x).every(t => /^(->)?\S*(_log|tall_grass|fern|leaves|_bush|flower|mushroom)(>-)?$/.test(t)) ? 'plantas ' : 'OBRA ') + k + (c.v.conta[k] ? ' refeito' : '') + ': ' + n + ' ' + Object.keys(x).slice(0, 5).join(' ')) }
      console.info('[RUAS] no fim: rampas ' + r.rampas + ', cortadas ' + r.cortadas.length + ' ' + r.cortadas.slice(0, 4).join(' | ') + '; estradas ' + r.estradas + ', sem pista ' + r.falta.length + ' ' + r.falta.slice(0, 5).join(' | ') + '; não voltaram à fila ' + falta.length + '; refeitos ' + c.v.refaz.filter(k => c.v.conta[k]).length + '; diferenças em ' + Object.keys(c.v.foto).length + ' já feitos: ' + dif.join(' | '))
      r.falta.slice(0, 4).forEach(t => { var k = t.split(' ')[0], q = k.split(',').map(Number), i, x, z, cc, y, l = [], j; for (i = 0; i < 256 && l.length < 3; i += 5) { x = q[0] * 16 + (i & 15); z = q[1] * 16 + (i >> 4); cc = vrColumna(VR.cerca[k], VR.tipos, x, z); if (!cc || cc[1] > VR_ANCHO[cc[0]] - 1) continue; y = Math.round(cc[2]) - 1; var b = []; for (j = -4; j <= 8; j += 1) b.push(String(L.getBlockState(new VR_Pos(x, y + j, z)).getBlock().getId()).split(':')[1]); l.push(x + ' ' + y + ' ' + z + ' tipo ' + cc[0] + ' d ' + cc[1].toFixed(1) + ': ' + b.join(',')) }
        console.info('[RUAS] diario ' + k + ': ' + c.v.diario[k] + ' | agora cidade ' + VD_LC.lostCitiesImp.getLostInfo(L).getChunkInfo(q[0], q[1]).isCity()); console.info('[RUAS] sem pista ' + k + ', feito ' + c.v.conta[k] + ' vezes, habitado ' + L.getChunk(q[0], q[1]).getInhabitedTime() + ', cortada em ' + (VD.r.sobre ? VD.r.sobre.cortado : null) + ': ' + l.join(' || ')) })
      console.info('[RUAS] mapa no fim ' + irrMapa() + ' fase ' + VD.fase)
      var feitos = irrConta(L, c.v.sobra.concat(c.v.refaz)); console.info('[RUAS] estradas terminadas antes de fechar: ' + feitos.estradas + ', sem pista ' + feitos.falta.join(' | '))
      c.ok('havia rampas e estradas esperando', r.rampas > 0 && r.estradas > 0, r.rampas + ' e ' + r.estradas)
      if (velho) { console.info('[RUAS] mundo do pack anterior: ' + (r.cortadas.length ? 'NÃO se consertam' : 'ficaram inteiras')); return }
      c.igual('todos os que esperavam voltam à fila', falta.length, 0); c.igual('todas as rampas ficam inteiras', r.cortadas.length, 0); c.igual('todas as estradas têm pista', r.falta.length, 0)
      c.igual('nenhum é feito duas vezes', dois.length, 0); c.igual('os que já estavam guardados não voltam', ja.length, 0); c.igual('fazer de novo não muda a pista nem o que há nela, só plantas', dif.filter(d => d.indexOf('OBRA') == 0).length, 0)
    }],
    [5, () => { intSai(S, 'BotRua') }]])
})
