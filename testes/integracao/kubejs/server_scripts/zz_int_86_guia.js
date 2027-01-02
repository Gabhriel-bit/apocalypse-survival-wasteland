// Guia de campo: a primeira quest entrega o livro a quem a lê, uma vez só, com o dado que o Patchouli usa para saber qual livro abrir.
intSuite('guia', ctx => {
  var archivo = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE
  var primera = () => { var r = null; archivo.forAllQuests(q => { if (String(q.getCodeString()) == '318D206C1814C39B') r = q }); return r }
  var libros = p => {
    var l = [], inv = p.getInventory()
    for (var i = 0; i < inv.getContainerSize(); i++) if (String(inv.getItem(i).getId()) == 'patchouli:guide_book' && String(inv.getItem(i).getNbt()).indexOf('apotheosis:') < 0) l.push(String(inv.getItem(i).getNbt()))      // o Apotheosis dá o livro dele a quem entra
    return l
  }
  var datos = p => archivo['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](p)
  return [
    [0, () => { intPlataforma(ctx.server, 400, 200, 400, 4); intBot(ctx.server, 'BotGuia', 400, 200, 400).setGameMode('creative') }],
    [20, () => { ctx.igual('antes de ler não tem o guia', libros(INT.bots['BotGuia']).length, 0) }],
    [0, () => {
      var p = INT.bots['BotGuia'], d = datos(p), q = primera()
      ctx.v.pan = intConta(p, 'minecraft:bread'); ctx.v.luz = intConta(p, 'minecraft:torch')      // a classe do jogador de teste já traz alguns
      q.getTasks().forEach(t => d.setProgress(t, t.getMaxProgress()))
      q.getRewards().forEach(r => d.claimReward(p, r, false))
    }],
    [20, () => {
      var l = libros(INT.bots['BotGuia'])
      ctx.igual('recebe um guia', l.length, 1)
      ctx.ok('é o guia de campo', l.length == 1 && l[0].indexOf('patchouli:guia_de_campo') > 0, l.join())
      ctx.igual('continua recebendo os pães', intConta(INT.bots['BotGuia'], 'minecraft:bread') - ctx.v.pan, 6)
      ctx.igual('continua recebendo as tochas', intConta(INT.bots['BotGuia'], 'minecraft:torch') - ctx.v.luz, 16)
    }],
    [0, () => { var p = INT.bots['BotGuia'], d = datos(p); primera().getRewards().forEach(r => d.claimReward(p, r, false)) }],
    [20, () => { ctx.igual('pedir de novo não dá outro', libros(INT.bots['BotGuia']).length, 1); intSai(ctx.server, 'BotGuia') }]
  ]
})
