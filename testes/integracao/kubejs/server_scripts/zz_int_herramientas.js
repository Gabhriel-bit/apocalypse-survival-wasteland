// SÓ NO SERVIDOR DE TESTE. O aviso do movimento da mão sai para o jogador sem erro e nenhum item novo entra.
intSuite('herramientas', ctx => [
  [0, () => {
    intPlataforma(ctx.server, 3100, 150, 3000, 4)
    ctx.v.p = intBot(ctx.server, 'Ferramenteiro', 3100, 150, 3000)
  }],
  [20, () => {
    ctx.igual('ferramentas com movimento', Object.keys(global.HER_PERIODO).length, 6)
    Object.keys(global.HER_PERIODO).forEach(h => {
      var erro = ''
      try { global.herramientaMano(ctx.v.p, h, 100); global.herramientaMano(ctx.v.p, h, 0) } catch (e) { erro = String(e) }
      ctx.igual('aviso de ' + h, erro, '')
    })
    ;['kubejs:crowbar', 'immersiveengineering:hammer', 'immersiveengineering:screwdriver'].forEach(id => ctx.ok('existe ' + id, Item.exists(id)))
    ctx.ok('a serra de mão não entra', !Item.exists('kubejs:hand_saw'))
    intSai(ctx.server, 'Ferramenteiro')
  }]
])
