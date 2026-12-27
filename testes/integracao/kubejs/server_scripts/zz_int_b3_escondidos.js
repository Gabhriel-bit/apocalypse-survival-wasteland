// SÓ NO SERVIDOR DE TESTE. Os blocos fora da lista do JEI contra as receitas finais e o livro: nenhum pode ser o único jeito de cumprir um pedido.
intSuite('escondidos', ctx => {
  var FORA = JSON.parse(String(JsonIO.readString('kubejs/provas/blocos_escondidos.json'))).escondidos, fora = {}
  FORA.forEach(i => { fora[i] = 1 })
  return [[0, () => {
    var sem = FORA.filter(i => !Item.exists(i)), pedem = [], lidas = 0, ingr = 0
    ctx.igual('todos existem como item', sem.join(', '), '')
    ctx.server.getRecipeManager().getRecipes().forEach(r => {
      try {
        var da = String(r.getResultItem(ctx.server.registryAccess()).getId()); lidas++
        if (fora[da]) return                         // a laje, o tingido e a volta ao branco do próprio bloco
        r.getIngredients().forEach(g => {
          var l = g.getItems, so = l.length > 0; ingr += l.length
          for (var k = 0; k < l.length && so; k++) if (!fora[String(l[k].getId())]) so = false
          if (so) pedem.push(String(r.getId()) + ' (' + l[0].getId() + ')')
        })
      } catch (e) { }
    })
    ctx.ok('leu as receitas finais', lidas > 5000 && ingr > 5000, lidas + ' receitas, ' + ingr + ' itens aceitos')
    ctx.igual('nenhuma receita só aceita um bloco escondido', pedem.join(', '), '')
    var livro = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE, q0 = [], n = 0
    livro.forAllQuests(q => { q.getTasks().forEach(t => { if (String(t.getType().getTypeId()) == 'ftbquests:item') { n++; if (fora[String(t.getItemStack().getId())]) q0.push(String(q.getCodeString())) } }) })
    ctx.ok('leu as tarefas de item', n > 250, n); ctx.igual('nenhuma quest pede um bloco escondido', q0.join(', '), '')
  }]]
})
