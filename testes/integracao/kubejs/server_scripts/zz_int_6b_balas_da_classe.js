// Integração: o bônus de dano do Ex-Con e do Brawler é do corpo a corpo e não chega às balas. Tiros de verdade de uma Glock num alvo parado, com a
// poção de força e com gemas que somam ou multiplicam o dano de bala: essas têm de valer igual com e sem a classe. Usa itcTira (zz_int_b8).
const IBC = { U: '00000000-0000-4000-8000-0000000000aa', b: {}, saiu: {} }
intSuite('balas_da_classe', c => {
  var X = 1000, Y = 200, Z = 0, S = c.server, P = () => INT.bots.BotBala, passos = [], bala = () => clsInst(P(), 'gunsmithlib:bullet_damage')
  passos.push([0, () => { ITC.Op = Java.loadClass('com.tacz.guns.api.entity.IGunOperator'); ITC.Gun = Java.loadClass('com.tacz.guns.api.item.IGun'); intDia(S, 3, 18000); intPlataforma(S, X, Y, Z, 16); intBot(S, 'BotBala', X, Y, Z - 4) }])
  passos.push([20, () => {
    var p = P(); p.setGameMode('creative'); clsInst(p, 'attributeslib:crit_chance').setBaseValue(-10)
    p.setItemSlot(ITC.Mao.MAINHAND, Item.of('tacz:modern_kinetic_gun', '{GunId:"tacz:glock_17",GunCurrentAmmoCount:17,HasBulletInBarrel:1b,GunFireMode:"SEMI"}'))
    ITC.Op.fromLivingEntity(p).draw(() => P().getMainHandItem())
  }])
  passos.push([50, () => { ITC.Op.fromLivingEntity(P()).aim(true) }])
  passos.push([20, () => { c.v.e = intMob(c.level, 'minecraft:zombie_villager', X, Y, Z, { PersistenceRequired: true, Silent: true, NoAI: true }) }])
  passos.push([4, () => { itcPrepara(c.v.e, {}); c.v.e.getAttribute(ITC.At.ARMOR).setBaseValue(0) }])
  ;[['athlete', []], ['ex_con', []], ['athlete', ['brawler']], ['ex_con', ['brawler']]].forEach(q => ['nada', 'forca', 'soma', 'vezes'].forEach(o => {
    var nome = q[0] + (q[1].length ? '+brawler' : '') + ' ' + o
    passos.push([4, () => {
      var D = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier'), u = clsJ().UUID.fromString(IBC.U)
      clsGrava(P(), q[0], q[1]); clsAplica(P()); bala().removeModifier(u); S.runCommandSilent('effect clear BotBala')
      if (o == 'forca') S.runCommandSilent('effect give BotBala minecraft:strength 60 0 true')
      if (o == 'soma') bala().addTransientModifier(new D(u, 'prova', 4, clsJ().Op.ADDITION)); if (o == 'vezes') bala().addTransientModifier(new D(u, 'prova', 0.5, clsJ().Op.MULTIPLY_TOTAL))
    }])
    passos.push([5, () => { var e = c.v.e; e.setHealth(e.getMaxHealth()); c.v.antes = Number(e.getHealth()); IBC.saiu[nome] = itcTira(P(), e, Number(e.getBbHeight()) * 0.4) }])
    passos.push([4, () => { IBC.b[nome] = Math.round((c.v.antes - Number(c.v.e.getHealth())) * 1000) / 1000 }])
  }))
  passos.push([2, () => {
    var b = IBC.b, diz = JSON.stringify(b), n = b['athlete nada'], a = P(), s
    console.info('[BALAS] ' + diz); c.igual('os tiros saem', Object.keys(IBC.saiu).filter(k => IBC.saiu[k] != 'SUCCESS').map(k => k + ' ' + IBC.saiu[k]).join(', '), '')
    c.ok('a força, a gema que soma e a que multiplica aumentam a bala', n > 0 && b['athlete forca'] > n * 1.05 && b['athlete soma'] > n * 1.05 && qclPerto(b['athlete vezes'] / n, 1.5, 0.02), diz)
    ;['ex_con', 'athlete+brawler', 'ex_con+brawler'].forEach(k => c.ok(k + ': a bala dói o mesmo que sem o bônus, com e sem poção e gemas', ['nada', 'forca', 'soma', 'vezes'].every(o => b[k + ' ' + o] > 0 && qclPerto(b[k + ' ' + o], b['athlete ' + o], 0.02)), diz))
    bala().removeModifier(clsJ().UUID.fromString(IBC.U)); S.runCommandSilent('effect clear BotBala')
    clsGrava(a, 'athlete', []); clsAplica(a); s = Number(clsInst(a, 'minecraft:generic.attack_damage').getValue()); clsGrava(a, 'ex_con', ['brawler']); clsAplica(a)
    c.ok('corpo a corpo: os dois bônus continuam', qclPerto(Number(clsInst(a, 'minecraft:generic.attack_damage').getValue()) / s, 1.38, 0.001), s)
    c.v.e.discard(); intSai(S, 'BotBala')
  }])
  return passos
})
