// SÓ NO SERVIDOR DE TESTE. Fita, extintor de mão e regador com um jogador, itens e blocos de verdade.
intSuite('nuevas', ctx => [
  [0, () => { intPlataforma(ctx.server, 3400, 150, 3000, 6); ctx.v.p = intBot(ctx.server, 'BotOficina', 3400, 150, 3000) }],
  [20, () => {
    var p = ctx.v.p, pa = Item.of('minecraft:iron_shovel'), fita = Item.of('kubejs:duct_tape')
    pa.setDamageValue(240); p.setItemInHand('OFF_HAND', pa); p.setItemInHand('MAIN_HAND', fita)
    for (var i = 0; i < 4; i++) h3Cinta(p, p.getMainHandItem())
    ctx.igual('a fita conserta 30% três vezes e para', p.getOffHandItem().getDamageValue(), 15)
    ctx.igual('o rolo gastou três usos', p.getMainHandItem().getDamageValue(), 3)
    p.setItemInHand('OFF_HAND', Item.of('minecraft:dirt')); h3Cinta(p, p.getMainHandItem())
    ctx.igual('terra não gasta fita', p.getMainHandItem().getDamageValue(), 3)
  }],
  [1, () => {
    var p = ctx.v.p
    p.teleportTo(3400.5, 150, 3000.5); p.setYaw(0); p.setPitch(20)
    ctx.server.runCommandSilent('setblock 3400 150 3003 fire'); ctx.server.runCommandSilent('setblock 3400 150 2997 fire')
    ctx.v.z = intMob(ctx.level, 'minecraft:husk', 3401, 150, 3003, { NoAI: true })
  }],
  [10, () => {      // num chunk recém-carregado o mob só pode ser achado uns ticks depois
    ctx.v.voltas = (ctx.v.voltas || 0) + 1
    if (ctx.v.voltas < 20 && !intPerto(ctx.level, 3401.5, 150, 3003.5, 2).some(e => String(e.type) == 'minecraft:husk')) ctx.i--
  }],
  [1, () => {
    var p = ctx.v.p
    p.teleportTo(3400.5, 150, 3000.5); p.setYaw(0); p.setPitch(20)
    p.setItemInHand('MAIN_HAND', Item.of('kubejs:hand_extinguisher')); h3Polvo(p, p.getMainHandItem())
    ctx.igual('apaga o fogo da frente', ctx.level.getBlock(3400, 150, 3003).id, 'minecraft:air')
    ctx.igual('não apaga o de trás', ctx.level.getBlock(3400, 150, 2997).id, 'minecraft:fire')
    ctx.ok('atrasa o zumbi da frente', ctx.v.z.potionEffects.isActive('minecraft:slowness'))
    ctx.igual('gastou uma carga', p.getMainHandItem().getDamageValue(), 1)
  }],
  [1, () => {
    var p = ctx.v.p
    ctx.v.z.discard()
    ctx.server.runCommandSilent('fill 3399 149 3001 3401 149 3003 farmland[moisture=0]')
    p.teleportTo(3400.5, 150, 3000.5); p.setYaw(0); p.setPitch(39)      // 1,62 de olhos: a 39 graus toca o centro do quadro, a 2 blocos
    p.setItemInHand('MAIN_HAND', Item.of('kubejs:watering_can')); h3Regar(p, p.getMainHandItem())
    ctx.v.n = 0
    for (var x = 3399; x <= 3401; x++) for (var z = 3001; z <= 3003; z++) if (String(ctx.level.getBlock(x, 149, z).getProperties().get('moisture')) == '7') ctx.v.n++
    ctx.igual('o regador molha 3x3', ctx.v.n, 9)
    ctx.igual('gastou uma carga de água', p.getMainHandItem().getDamageValue(), 1)
  }],
  [1, () => {
    ;['duct_tape', 'hand_extinguisher_refill', 'watering_can'].forEach(i => ctx.ok('receita ' + i, ctx.server.getRecipeManager().getRecipeIds().anyMatch(r => String(r) == 'apocalypse:' + i)))
    intSai(ctx.server, 'BotOficina')
  }]
])
