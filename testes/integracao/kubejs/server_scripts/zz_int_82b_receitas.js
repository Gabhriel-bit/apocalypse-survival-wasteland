// SÓ NO SERVIDOR DE TESTE. Chapa de ferro no forno, entulho no inventário e o custo do palé, com as receitas que o jogo carregou.
intSuite('receitas', ctx => {
  var s = ctx.server, v = ctx.v, RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var receita = id => { var r = s.getRecipeManager().byKey(new RL(id)); return r.isPresent() ? r.get() : null }
  // [x, forno, o que entra]
  var F = [[3302, 'minecraft:furnace', 'create:iron_sheet'], [3304, 'minecraft:furnace', 'immersiveengineering:plate_iron'], [3306, 'minecraft:furnace', 'minecraft:raw_iron'],
    [3308, 'ironfurnaces:iron_furnace', 'create:iron_sheet'], [3310, 'ironfurnaces:iron_furnace', 'minecraft:raw_iron'], [3312, 'ironfurnaces:gold_furnace', 'create:iron_sheet'], [3314, 'ironfurnaces:gold_furnace', 'minecraft:raw_iron']]
  var passos = [
    [0, () => { intPlataforma(s, 3308, 150, 3300, 10); intBot(s, 'RecUm', 3308, 150, 3303); F.forEach(f => s.runCommandSilent('setblock ' + f[0] + ' 150 3300 ' + f[1])) }],
    [20, () => {
      var chapa = receita('apocalypse:chapa_entulho/iron_ingot_smelting'), pedra = receita('apocalypse:chapa_entulho/cobblestone'), pale = receita('apocalypse:defensa/pale')
      ctx.ok('a receita da chapa carregou', chapa != null); ctx.ok('a do entulho carregou', pedra != null); ctx.ok('a do palé carregou', pale != null)
      if (chapa != null) ctx.igual('a chapa não dá experiência', Number(chapa.getExperience()), 0)
      var i = INT.bots.RecUm.inventoryMenu, T = ['full', 'high', 'mid', 'low']
      T.forEach((t, k) => { i.getSlot(k + 1).set(Item.of('apocalypse:rubble_' + t)) })
    }],
    // o FastWorkbench só calcula o resultado a cada dois ticks
    [6, () => {
      var i = INT.bots.RecUm.inventoryMenu, sai = i.getSlot(0).getItem()
      ctx.igual('quatro entulhos diferentes dão dois pedregulhos no inventário', String(sai.id) + ' x' + sai.count, 'minecraft:cobblestone x2')
      i.getSlot(4).set(Item.of('minecraft:air'))
    }],
    [6, () => {
      var i = INT.bots.RecUm.inventoryMenu
      ctx.ok('três não dão nada', i.getSlot(0).getItem().isEmpty())
      ;[1, 2, 3].forEach(k => { i.getSlot(k).set(Item.of('minecraft:air')) })
      F.forEach(f => {
        var b = ctx.level.getBlock(f[0], 150, 3300)
        // posto com setblock, o forno do Iron Furnaces nasce com os lados fechados; é isto que o mod chama quando um jogador coloca
        if (f[1].indexOf('ironfurnaces:') == 0) b.entity.placeConfig()
        s.runCommandSilent('item replace block ' + f[0] + ' 150 3300 container.1 with minecraft:coal 2')      // o lado do combustível muda de um forno para outro
        ctx.ok(f[2] + ' entra em ' + f[1], b.getInventory('up').insertItem(0, Item.of(f[2]), false).isEmpty())
      })
      v.t0 = Number(s.getTickCount()); v.fim = {}
    }]
  ]
  // anota o tick em que cada lingote aparece
  for (var n = 0; n < 52; n++) passos.push([5, () => {
    F.forEach(f => { if (!v.fim[f[0]] && String(ctx.level.getBlock(f[0], 150, 3300).entityData).indexOf('minecraft:iron_ingot') >= 0) v.fim[f[0]] = Number(s.getTickCount()) - v.t0 })
  }])
  passos.push([5, () => {
    console.info('[RECEITAS] ticks ' + JSON.stringify(v.fim))
    var t = x => v.fim[x] || 9999, perto = (a, b) => Math.abs(a - b) <= 10
    ctx.ok('a chapa do Create funde em uns 200 ticks', perto(t(3302), 200), t(3302)); ctx.ok('a do Immersive Engineering também', perto(t(3304), 200), t(3304))
    ctx.ok('no forno de ferro, a chapa demora o mesmo que o ferro bruto', t(3308) < 9999 && perto(t(3308), t(3310)), t(3308) + ' e ' + t(3310))
    ctx.ok('e menos que no forno comum', t(3308) < t(3302), t(3308) + ' e ' + t(3302))
    ctx.ok('no forno de ouro também é igual ao ferro bruto', t(3312) < 9999 && perto(t(3312), t(3314)), t(3312) + ' e ' + t(3314))
    intSai(s, 'RecUm')
  }])
  return passos
})
