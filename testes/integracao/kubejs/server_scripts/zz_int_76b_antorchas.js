// SÓ NO SERVIDOR DE TESTE. O que cada classe entrega a um jogador: as tochas do começo e nada em dobro.
intSuite('antorchas', ctx => {
  var s = ctx.server, ESPERA = { athlete: 8, marksman: 8, medic: 8, scavenger: 8, miner: 32 }
  var passos = [[0, () => { intPlataforma(s, 3340, 150, 3300, 6); intBot(s, 'TocUm', 3340, 150, 3300) }]]
  Object.keys(ESPERA).forEach(id => {
    passos.push([10, () => {
      var p = INT.bots.TocUm, inv = p.getInventory()
      var conta = q => { var n = 0; for (var i = 0; i < inv.getContainerSize(); i++) { var x = inv.getItem(i); if (String(x.getId()) == q) n += Number(x.getCount()) } return n }
      inv.clearContent(); p.persistentData.remove('apoc_classes'); clsCarrega(p)
      ctx.igual(id + ': a escolha é aceita', clsEscolhe(p, id, ['lucky', 'camel', 'brawler']), null)
      var tem = {}; global.CLASSES.classe(id).kit.forEach(k => { tem[k[0]] = conta(k[0]) })
      console.info('[ANTORCHAS] ' + id + ' ' + JSON.stringify(tem))
      ctx.igual(id + ': tochas', conta('minecraft:torch'), ESPERA[id])
      ctx.ok(id + ': o resto do kit chega inteiro', global.CLASSES.classe(id).kit.every(k => tem[k[0]] == k[1]), JSON.stringify(tem))
      clsEscolhe(p, id, ['lucky', 'camel', 'brawler']); clsKit(p, id)
      ctx.igual(id + ': escolher outra vez não dá mais tochas', conta('minecraft:torch'), ESPERA[id])
    }])
  })
  passos.push([5, () => { INT.bots.TocUm.getInventory().clearContent(); intSai(s, 'TocUm') }])
  return passos
})
