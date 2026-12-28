// SÓ NO SERVIDOR DE TESTE. As receitas das ferramentas como o jogo as carregou: aço no lugar do diamante, sem outra receita na mesma grade.
intSuite('ferramentas_aco', ctx => [
  [0, () => {
    var tipos = ['axe', 'pickaxe', 'sword', 'shovel', 'hoe'], todas = ctx.server.getRecipeManager().getRecipes(), acesso = ctx.server.registryAccess()
    var sai = id => { var l = []; todas.forEach(r => { try { if (String(r.getResultItem(acesso).id) == id) l.push(r) } catch (e) { } }); return l }
    // some() de uma lista de Java devolve um Boolean embrulhado, e outro some() por fora o toma sempre por verdadeiro
    var aceita = (r, id) => { var s = false; r.getIngredients().forEach(g => { if (g.test(Item.of(id))) s = true }); return s }
    tipos.forEach(t => {
      var l = sai('minecraft:diamond_' + t)
      ctx.igual('receitas de diamond_' + t, l.map(r => String(r.getId())).join(' '), 'apocalypse:aco_' + t)
      ctx.ok(t + ' pede aço', l.length > 0 && aceita(l[0], 'immersiveengineering:ingot_steel'))
      ctx.ok(t + ' não pede diamante', l.length > 0 && !aceita(l[0], 'minecraft:diamond'))
      ctx.igual('aço repetido ' + t, sai('mekanismtools:steel_' + t).concat(sai('tfmg:steel_' + t)).length, 0)
      ctx.ok('netherite_' + t + ' continua a partir da de aço', sai('minecraft:netherite_' + t).length > 0)
    })
    var m = sai('minecraft:wooden_axe')
    ctx.igual('uma receita do machadinho', m.length, 1)
    ctx.ok('machadinho de tábua e graveto', aceita(m[0], 'minecraft:oak_planks') && aceita(m[0], 'minecraft:stick'))
    ctx.igual('machadinho com a receita do jogo', m.map(r => String(r.getId())).join(' '), 'minecraft:wooden_axe')
    ctx.igual('machadinho sem metal nem pedra', ['minecraft:iron_ingot', 'minecraft:cobblestone', 'immersiveengineering:ingot_steel'].filter(i => aceita(m[0], i)).join(' '), '')
  }]
])
