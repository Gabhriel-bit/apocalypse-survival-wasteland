// Integração: o papel de cada lugar, no mundo de verdade. Procura no mapa, sem gerar nada, o primeiro prédio de cada texto; gera só os pedaços dele,
// revista e confere que o papel sai uma vez, com o saque de sempre. Os textos sem prédio no mapa são listados, não falham.
const INT_N = { raio: 130, porPasso: 3 }

function intNotasAcha(level) {
  var info = Java.loadClass('mcjty.lostcities.LostCities').lostCitiesImp.getLostInfo(level), ci, m, id, l, r = {}, visto = {}, h = level.getSharedSpawnPos(), sx = h.getX() >> 4, sz = h.getZ() >> 4
  for (var a = -INT_N.raio; a <= INT_N.raio; a++) for (var b = -INT_N.raio; b <= INT_N.raio; b++) {
    ci = info.getChunkInfo(sx + a, sz + b)
    if (!ci.isCity()) continue
    m = ci.getMultiBuildingInfo(); if (m == null || Number(m.offsetX()) != 0 || Number(m.offsetZ()) != 0) continue
    id = String(m.buildingType()).replace('apocalypse:', ''); visto[id] = 1; l = notaDados(id); if (l == null) continue
    l.forEach(q => { if (!r[q[0]]) r[q[0]] = { id: id, q: q, x: (sx + a) * 16, z: (sz + b) * 16, y: Number(info.getRealHeight(ci.getCityLevel())) } })
  }
  return r
}

intSuite('notas', c => {
  var L = c.level, passos = [[0, () => {
    c.v.p = intBot(c.server, 'BotNotas', 0, 200, 0)
    c.server.persistentData.remove('notas'); global.NOTAS.buscas = {}
    c.v.acha = intNotasAcha(L); c.v.saiu = {}; c.v.pag = {}      // contadas por texto na suíte toda: a igreja e o cemitério dividem os mesmos móveis, e o papel de um sai na vez do outro
    var todas = {}, faltam = []
    for (var id in global.NOTAS_SITIO) global.NOTAS_SITIO[id].forEach(q => { todas[q[0]] = 1 })
    for (var k in todas) if (!c.v.acha[k]) faltam.push(k)
    console.info('[INT] textos com prédio neste mundo: ' + Object.keys(c.v.acha).length + ' de ' + Object.keys(todas).length + '; sem prédio: ' + faltam.join(' '))
    c.ok('as notas compridas se partem em duas páginas', notaChaves('foundry').length == 2 && notaChaves('farm').length == 1, notaChaves('foundry').join(' '))
    c.ok('há textos no mapa', Object.keys(c.v.acha).length > 0)
    Object.keys(c.v.acha).forEach(k => {
      passos.push([1, () => {
        var a = c.v.acha[k], pes = 0
        a.q[5].forEach(p => { L.getChunk((a.x + p[0]) >> 4, (a.z + p[2]) >> 4) })
        a.q[5].forEach(p => {
          var x = a.x + p[0], y = a.y + p[1], z = a.z + p[2], tipo = global.REGISTRO.TIPO[String(L.getBlock(x, y, z).id)]
          if (!tipo) return
          pes++
          regSaca(L, x, y, z, tipo, c.v.p).forEach(s => { var q = s.nbt == null ? '' : String(s.nbt.getString('apoc_nota')); if (q) { c.v.saiu[q] = (c.v.saiu[q] || 0) + 1; c.v.pag[q] = Number(s.nbt.getList('pages', 8).size()) } })
        })
        c.ok(k + ' em ' + a.id + ': algum móvel escolhido está de pé', pes > 0, pes + ' de ' + a.q[5].length + ' em ' + a.x + ',' + a.y + ',' + a.z)
        if (pes) { c.igual(k + ' sai uma vez só', c.v.saiu[k] || 0, 1); c.igual(k + ' tem todas as suas páginas', c.v.pag[k] || 0, global.notaPaginas(k).en_us.length); c.ok(k + ' fica guardado para o diário', String(notaGuarda(c.server).getString(k)).indexOf('|') > 0) }
      }])
    })
    passos.push([1, () => {
      c.igual('nenhum papel sai de novo quando se revista outro lugar', Object.keys(c.v.saiu).filter(k => c.v.saiu[k] != 1).join(' '), '')
      intSai(c.server, 'BotNotas')
    }])
  }]]
  c.folga = 1500000
  return passos
})
