// SÓ NO SERVIDOR DE TESTE. As receitas como o jogo as carregou: nenhuma dá nem pede arma retirada, todas as que ficam têm receita,
// e quem já tem uma retirada ainda consegue revesti-la com poção.
intSuite('armas_retiradas', ctx => [
  [0, () => {
    var gun = s => s.nbt == null ? '' : String(s.nbt.getString('GunId')), dao = {}, pedem = [], n = 0
    var fora = global.APOC_ARMAS_RETIRADAS.map(i => Item.of('tacz:modern_kinetic_gun', { GunId: i }))
    var ficam = global.APOC_ARMAS.map(i => Item.of('tacz:modern_kinetic_gun', { GunId: i }))
    ctx.server.getRecipeManager().getRecipes().forEach(r => {
      if (typeof r.getInputs != 'function' || typeof r.getOutput != 'function') return
      n++
      var sai = gun(r.getOutput())
      if (sai) dao[sai] = true
      r.getInputs().forEach(m => { var g = m.getIngredient(); if (fora.some(s => g.test(s)) && !ficam.some(s => g.test(s))) pedem.push(String(r.getId())) })
    })
    ctx.ok('leu as receitas da mesa de armas', n > 130, n)
    ctx.igual('nenhuma receita dá arma retirada', global.APOC_ARMAS_RETIRADAS.filter(i => dao[i]).join(' '), '')
    ctx.igual('toda arma que fica tem receita', global.APOC_ARMAS.filter(i => !dao[i]).join(' '), '')
    ctx.igual('nenhuma receita pede arma retirada', pedem.join(' '), '')
  }],
  [1, () => {
    var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
    ;['potion', 'splash', 'lingering'].forEach(p => ['', 'retiradas_'].forEach(q => ctx.ok('revestimento ' + q + p, ctx.server.getRecipeManager().byKey(new RL('apocalypse:revestimento/' + q + p)).isPresent())))
    var r = ctx.server.getRecipeManager().byKey(new RL('apocalypse:revestimento/retiradas_potion')).get()
    // o NBT de um objeto do KubeJS não é um CompoundTag puro e a receita não o reconhece; o de um texto é
    var arma = Item.of('tacz:modern_kinetic_gun', '{GunId:"tacz:deagle_golden"}')
    ctx.ok('a poção aceita uma arma retirada', [0, 1, 2].some(i => i < r.getIngredients().size() && r.getIngredients().get(i).test(arma)))
  }]
])
