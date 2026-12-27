// SÓ NO SERVIDOR DE TESTE. O que o livro pede contra as receitas finais, depois do Almost Unified, e a quest da chapa de aço com um jogador.
intSuite('missoes', ctx => {
  var RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), livro = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE
  var ORIGEM = JSON.parse(String(JsonIO.readString('kubejs/provas/origem_das_missoes.json'))), CHAPAS = '7DB4237AE79606DD', ROTOR = '04CA06E8EB382387'
  var receita = id => { var r = ctx.server.getRecipeManager().byKey(new RL(id)); return r.isPresent() ? r.get() : null }
  var tarefas = f => { livro.forAllQuests(q => { q.getTasks().forEach(t => { if (String(t.getType().getTypeId()) == 'ftbquests:item') f(q, t, String(t.getItemStack().getId())) }) }) }
  var quest = id => { var r = null; livro.forAllQuests(q => { if (String(q.getCodeString()) == id) r = q }); return r }
  var dados = p => livro['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](p)
  // completa tudo o que vem antes da quest. Sem streamDependencies: o Rhino não consegue chamar os métodos de um Stream de Java
  var abre = (d, q, visto) => { livro.forAllQuests(y => { var k = String(y.getCodeString()); if (visto[k] || !q.hasDependency(y)) return; visto[k] = 1; abre(d, y, visto); y.getTasks().forEach(t => { d.setProgress(t, t.getMaxProgress()) }) }) }
  var chapa = q => { var r = null; q.getTasks().forEach(t => { if (/plate/.test(String(t.getItemStack().getId()))) r = t }); return r }
  var da = r => { var l = [String(r.getResultItem(ctx.server.registryAccess()).getId())]; if (r.getRollableResultsAsItemStacks) r.getRollableResultsAsItemStacks().forEach(s => { l.push(String(s.getId())) }); return l.filter(i => i != 'minecraft:air') }
  var liga = n => { if (typeof QEQ != 'undefined') QEQ.TICKS = n }
  return [
    [0, () => {
      var mapa = Java.loadClass('com.almostreliable.unified.AlmostUnified').getRuntime().getReplacementMap().get(), ruins = [], n = 0
      tarefas((q, t, i) => { n++; var r = mapa.getReplacementForItem(new RL(i)); if (r != null && String(r) != i) ruins.push(String(q.getCodeString()) + ' ' + i + ' -> ' + r) })
      ctx.ok('leu as tarefas de item', n > 250, n); ctx.igual('nenhuma quest pede item trocado pelo Almost Unified', ruins.join(', '), '')
      ruins = []; for (var v in ORIGEM.trocado) { var x = mapa.getReplacementForItem(new RL(v)); if (String(x) != ORIGEM.trocado[v]) ruins.push(v + ' -> ' + x) }
      ctx.igual('a lista de trocados da prova está em dia', ruins.join(', '), '')
    }],
    [1, () => {
      var falta = [], outro = [], muda = 0
      for (var i in ORIGEM.receita) {
        var r = receita(ORIGEM.receita[i]); if (r == null) { falta.push(i + ': ' + ORIGEM.receita[i]); continue }
        var l = da(r); if (!l.length) muda++; else if (l.indexOf(i) < 0) outro.push(i + ': ' + ORIGEM.receita[i] + ' dá ' + l.join('+'))
      }
      ctx.igual('toda receita anotada existe', falta.join(', '), ''); ctx.igual('e dá o item pedido', outro.join(', '), ''); console.info('[missoes] receitas que não dizem o que dão: ' + muda)
      ;['immersiveengineering:crafting/plate_steel_hammering', 'create:pressing/compat/immersiveengineering/plate_steel', 'immersiveengineering:metalpress/plate_steel'].forEach(k => { var c = receita(k); ctx.igual(k, c == null ? 'sem receita' : da(c)[0], 'tfmg:heavy_plate') })
      var ie = []; ctx.server.getRecipeManager().getRecipes().forEach(c => { try { if (da(c).indexOf('immersiveengineering:plate_steel') >= 0) ie.push(String(c.getId())) } catch (e) {} })
      ctx.igual('nenhuma receita dá a chapa do Immersive Engineering', ie.join(), '')
    }],
    [0, () => {
      intPlataforma(ctx.server, 3600, 200, 3600, 4)
      ctx.v.a = intBot(ctx.server, 'BotChapa', 3600, 200, 3600); ctx.v.b = intBot(ctx.server, 'BotChapaVelha', 3602, 200, 3600)
      ;[ctx.v.a, ctx.v.b].forEach(p => { p.setGameMode('creative'); p.getInventory().clearContent(); var d = dados(p); abre(d, quest(CHAPAS), {}) })
      liga(1000000000)
    }],
    [20, () => {
      var d = dados(ctx.v.a), t = chapa(quest(CHAPAS))
      ctx.ok('a quest das chapas está aberta e vazia', d.canStartTasks(quest(CHAPAS)) && Number(d.getProgress(t)) == 0, d.getProgress(t))
      var s = receita('immersiveengineering:crafting/plate_steel_hammering').getResultItem(ctx.server.registryAccess()).copy(), serve = x => String(t['test(net.minecraft.world.item.ItemStack)'](x)); s.setCount(16)
      // como era: a tarefa com a chapa do Immersive Engineering recusa a do martelo
      var pedia = t.getItemStack().copy(); t.setStackAndCount(Item.of('immersiveengineering:plate_steel'), 16); ctx.v.antes = serve(s); t.setStackAndCount(pedia, 16)
      ctx.igual('pedindo a do Immersive Engineering, a do martelo não servia', ctx.v.antes, 'false'); ctx.igual('agora serve', serve(s), 'true')
      ctx.v.a.give(s)
    }],
    [80, () => {
      var d = dados(ctx.v.a); ctx.ok('16 chapas do martelo cumprem a quest', d.isCompleted(quest(CHAPAS)), d.getProgress(chapa(quest(CHAPAS))) + ' de 16')
      liga(100); abre(d, quest(ROTOR), {}); ctx.v.b.give(Item.of('immersiveengineering:plate_steel', 5)); dados(ctx.v.b).setProgress(chapa(quest(CHAPAS)), 7)
    }],
    [130, () => {
      var a = dados(ctx.v.a), b = dados(ctx.v.b), t = chapa(quest(CHAPAS))
      ctx.ok('as que já tinha contam para o rotor', a.isCompleted(chapa(quest(ROTOR))), a.getProgress(chapa(quest(ROTOR))) + ' de 2')
      ctx.igual('o avanço de antes não diminui', b.getProgress(t), 7)
      ctx.v.b.give(Item.of('immersiveengineering:plate_steel', 5)); ctx.v.b.give(Item.of('tfmg:heavy_plate', 6))
    }],
    [130, () => {
      var b = dados(ctx.v.b); ctx.ok('10 chapas velhas e 6 novas cumprem a quest', b.isCompleted(quest(CHAPAS)), b.getProgress(chapa(quest(CHAPAS))) + ' de 16')
      intSai(ctx.server, 'BotChapa'); intSai(ctx.server, 'BotChapaVelha')
    }]
  ]
})
