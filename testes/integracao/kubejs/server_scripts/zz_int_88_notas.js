// Integração: o papel de cada lugar, no mundo de verdade. Espera o vale ficar pronto e procura no mapa, sem gerar nada, até quatro prédios de cada texto
// em volta de cada cidade e de cada lugar solto (o vale tem 9.600 x 6.400 blocos: procurar só perto do início deixava de fora quase todas as cidades).
// Gera só os pedaços do prédio achado, revista e confere que o papel sai uma vez, com o saque de sempre. Os textos sem prédio no mapa são listados, não falham.
// Nem todo prédio do plano nasce: onde cai uma cidade de outro mod, o Lost Cities cede o lugar (avoidStructures). Por isso tenta o seguinte.
const INT_N = { cidade: 26, solto: 6, voltas: 240, tenta: 4 }                                    // raios em chunks; voltas de 60 ticks à espera do vale

function intNotasOnde(level) {                                                       // [x, z, raio em chunks], em blocos
  var h = level.getSharedSpawnPos(), l = [[h.getX(), h.getZ(), INT_N.cidade]], r = VD.r, k
  for (k in r.pueblos) if (r.pueblos[k] && r.pueblos[k].length) l.push([Number(r.pueblos[k][0]), Number(r.pueblos[k][1]), INT_N.cidade])
  r.lugares.filter(q => vlHay(q)).forEach(q => l.push([Number(q.x), Number(q.z), INT_N.solto]))
  for (k in (r.zonas || {})) r.zonas[k].m.forEach(q => l.push([q[1] * 16, q[2] * 16, INT_N.solto]))
  return l
}
function intNotasAcha(level, o, r) {
  var info = Java.loadClass('mcjty.lostcities.LostCities').lostCitiesImp.getLostInfo(level), ci, m, l, id, sx = Math.floor(o[0] / 16), sz = Math.floor(o[1] / 16), a, b
  for (a = -o[2]; a <= o[2]; a++) for (b = -o[2]; b <= o[2]; b++) {
    ci = info.getChunkInfo(sx + a, sz + b)
    if (!ci.isCity()) continue
    m = ci.getMultiBuildingInfo(); if (m == null || Number(m.offsetX()) != 0 || Number(m.offsetZ()) != 0) continue
    id = String(m.buildingType()).replace('apocalypse:', ''); l = notaDados(id); if (l == null) continue
    l.forEach(q => {
      var v = r[q[0]] = r[q[0]] || [], x = (sx + a) * 16, z = (sz + b) * 16
      if (v.length < INT_N.tenta && !v.some(o => o.x == x && o.z == z)) v.push({ id: id, q: q, x: x, z: z, y: Number(info.getRealHeight(ci.getCityLevel())), giro: 0 })
    })
  }
}

intSuite('notas', c => {
  var L = c.level, passos = [[0, () => {
    c.v.p = intBot(c.server, 'BotNotas', 0, 200, 0)
    c.server.persistentData.remove('notas'); global.NOTAS.buscas = {}
    c.v.acha = {}; c.v.saiu = {}; c.v.pag = {}; c.v.t = 0      // contadas por texto na suíte toda: a igreja e o cemitério dividem os mesmos móveis, e o papel de um sai na vez do outro
    c.ok('as notas compridas se partem em duas páginas', notaChaves('foundry').length == 2 && notaChaves('farm').length == 1, notaChaves('foundry').join(' '))
  }], [20, espera]], pronto = () => typeof VD != 'undefined' && !!VD.r && VD.fase == 'listo'
  function espera() {
    if (!pronto() && ++c.v.t < INT_N.voltas) { passos.push([60, espera]); return }
    c.ok('o vale está pronto', pronto(), c.v.t + ' esperas'); if (!pronto()) { passos.push([1, () => intSai(c.server, 'BotNotas')]); return }
    intNotasOnde(L).forEach(o => passos.push([1, () => intNotasAcha(L, o, c.v.acha)]))      // um lugar por passo: tudo de uma vez parava o servidor por dois minutos
    passos.push([1, revista])
  }
  // os móveis escolhidos que existem mesmo: [x, y, z, tipo]. Gera os pedaços do prédio
  function dePe(a) {
    var l = a.q[5].map(p => { var w = a.giro ? notaGira(a.giro, p[0], p[2]) : [p[0], p[2]]; return [a.x + w[0], a.y + p[1], a.z + w[1]] })
    l.forEach(w => { L.getChunk(w[0] >> 4, w[2] >> 4) })
    return l.map(w => [w[0], w[1], w[2], global.REGISTRO.TIPO[String(L.getBlock(w[0], w[1], w[2]).id)]]).filter(w => w[3])
  }
  function chega(a) {
    return () => {
      if (c.v.represa) return
      var w = a.giro ? notaGira(a.giro, 48, 16) : [48, 16]; intLeva(c.v.p, a.x + w[0], a.y + 60, a.z + w[1]); c.v.p.setInvulnerable(true); L.getChunkSource().move(c.v.p); c.v.represa = dePe(a).length > 0
    }
  }
  function revista() {
    var todas = {}, faltam = [], rep = typeof notaRepresa == 'function' ? notaRepresa(L) : null      // a represa não é peça do Lost Cities
    if (rep && rep.lotes) rep.lotes.forEach(q => { c.v.acha[q[0]] = [{ id: 'cutler_represa', q: q, x: rep.x, z: rep.z, y: rep.y, giro: rep.giro }] })
    for (var id in global.NOTAS_SITIO) global.NOTAS_SITIO[id].forEach(q => { todas[q[0]] = 1 })
    for (var k in todas) if (!c.v.acha[k]) faltam.push(k)
    console.info('[INT] textos com prédio neste mundo: ' + Object.keys(c.v.acha).length + ' de ' + Object.keys(todas).length + '; sem prédio: ' + faltam.join(' '))
    c.ok('há textos no mapa', Object.keys(c.v.acha).length > 0)
    // a represa só se monta quando alguém chega perto (valle_ruta.js): o jogador vai até lá e espera
    if (rep && rep.lotes) for (var n = 0; n < 40; n++) passos.push([20, chega(c.v.acha[rep.lotes[0][0]][0])])
    Object.keys(c.v.acha).forEach(k => {
      passos.push([1, () => {
        var a = c.v.acha[k].filter(o => dePe(o).length)[0] || c.v.acha[k][0], pes = dePe(a).length
        dePe(a).forEach(w => {
          var x = w[0], y = w[1], z = w[2], tipo = w[3]
          regSaca(L, x, y, z, tipo, c.v.p).forEach(s => { var q = s.nbt == null ? '' : String(s.nbt.getString('apoc_nota')); if (q) { c.v.saiu[q] = (c.v.saiu[q] || 0) + 1; c.v.pag[q] = Number(s.nbt.getList('pages', 8).size()) } })
        })
        c.ok(k + ' em ' + a.id + ': algum móvel escolhido está de pé', pes > 0, pes + ' de ' + a.q[5].length + ' em ' + c.v.acha[k].map(o => o.x + ',' + o.y + ',' + o.z).join(' ou '))
        if (pes) { c.igual(k + ' sai uma vez só', c.v.saiu[k] || 0, 1); c.igual(k + ' tem todas as suas páginas', c.v.pag[k] || 0, global.notaPaginas(k).en_us.length); c.ok(k + ' fica guardado para o diário', String(notaGuarda(c.server).getString(k)).indexOf('|') > 0) }
      }])
    })
    passos.push([1, () => {
      c.igual('nenhum papel sai de novo quando se revista outro lugar', Object.keys(c.v.saiu).filter(k => c.v.saiu[k] != 1).join(' '), '')
      intSai(c.server, 'BotNotas')
    }])
  }
  c.folga = 1500000
  return passos
})
