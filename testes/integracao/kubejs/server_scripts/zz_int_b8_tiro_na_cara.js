// Tiro na cara dos infectados especiais com um fuzil de verdade do TaCZ (hk416d): conta como cabeça à altura dos olhos desenhados.
// Cada tipo leva três tiros na cara e três na barriga, parado, e quatro deles também andando. Quem atira fica sem
// acerto crítico: com três tiros ao acaso, os três da barriga saíram críticos no Burned e pareceram iguais aos da cara.
// Fica a uns 800 blocos do centro, na zona Z1, no dia 3: a mesma conta de tiros para matar do estudo. Precisa do jar do mod infectados.
const ITC = { Op: null, Gun: null, Num: Java.loadClass('java.lang.Float'), Mao: Java.loadClass('net.minecraft.world.entity.EquipmentSlot'), At: Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes'), r: {} }
// [mob, altura da cara desenhada, quanto a cara fica à frente do centro]. O terceiro só importa em quem tem a caixa muito larga
const ITC_LISTA = [['minecraft:zombie_villager', 1.43], ['hordes:zombie_player', 1.43], ['hordes:husk_player', 1.43], ['hordes:drowned_player', 1.43], ['rottencreatures:swampy', 1.42], ['rottencreatures:undead_miner', 1.42],
  ['rottencreatures:zap', 1.43], ['rottencreatures:zombie_lackey', 1.44], ['rottencreatures:burned', 1.45], ['rottencreatures:frostbitten', 1.39], ['rottencreatures:immortal', 1.48], ['rottencreatures:dead_beard', 1.6], ['rottencreatures:mummy', 1.65],
  ['mutantszombies:mutant_zombie', 1.42], ['mutantszombies:blister_zombie', 1.78], ['mutantszombies:split_head_zombie', 1.78], ['mutantszombies:spitter', 1.75], ['mutantszombies:rotten_mutant', 1.99], ['mutantszombies:zombie_brute', 1.96],
  ['mutantszombies:mutant_brute', 2.82, 0.55], ['mutantmonsters:mutant_zombie', 2.23], ['Patient Zero', 2.4]]
function itcTira(p, e, alto, frente) {
  var g = p.getMainHandItem(), dx = Number(e.getX()) - Number(p.getX()), dz = Number(e.getZ()) - Number(p.getZ()), k = Math.sqrt(dx * dx + dz * dz) - (frente || 0)
  var yaw = ITC.Num.valueOf(String(Math.atan2(-dx, dz) * 57.29578)), pitch = ITC.Num.valueOf(String(-Math.atan2(Number(e.getY()) + alto - Number(p.getEyeY()), k) * 57.29578))
  ITC.Gun.getIGunOrNull(g).setCurrentAmmoCount(g, 30)
  return String(ITC.Op.fromLivingEntity(p).shoot(() => pitch, () => yaw))
}
function itcNasce(c, id, x, y, z, anda) {
  var zero = id == 'Patient Zero', nbt = { PersistenceRequired: true, Silent: true, NoAI: !anda }
  if (zero) { nbt.CustomName = JSON.stringify({ text: 'Patient Zero' }); nbt.Lives = 0 }
  var e = intMob(c.level, zero ? 'mutantmonsters:mutant_zombie' : id, x, y, z, nbt)
  return e
}
// sem o que os mods lhe vestem, com vida de sobra para os tiros
function itcPrepara(e, r) {
  ;[ITC.Mao.HEAD, ITC.Mao.CHEST, ITC.Mao.LEGS, ITC.Mao.FEET, ITC.Mao.MAINHAND, ITC.Mao.OFFHAND].forEach(s => e.setItemSlot(s, Item.of('minecraft:air')))
  r.vida = Number(e.getMaxHealth()); r.arm = Number(e.getAttributeValue(ITC.At.ARMOR)); r.olhos = Number(e.getEyeHeight())
  e.getAttribute(ITC.At.MAX_HEALTH).setBaseValue(1000); e.setHealth(e.getMaxHealth())
}
intSuite('tiro_na_cara', c => {
  var X = 800, Y = 200, Z = 0, S = c.server, L = c.level, P = () => INT.bots.BotTiro, passos = []
  passos.push([0, () => {
    ITC.Op = Java.loadClass('com.tacz.guns.api.entity.IGunOperator'); ITC.Gun = Java.loadClass('com.tacz.guns.api.item.IGun')
    c.v.hora = L.getDayTime(); intDia(S, 3, 18000); intPlataforma(S, X, Y, Z, 16); intBot(S, 'BotTiro', X, Y, Z - 4)
  }])
  passos.push([20, () => {
    var p = P(); p.setGameMode('creative')
    clsInst(p, 'attributeslib:crit_chance').setBaseValue(-10)
    c.igual('quem atira não tem acerto crítico', Number(clsInst(p, 'attributeslib:crit_chance').getValue()), 0)
    p.setItemSlot(ITC.Mao.MAINHAND, Item.of('tacz:modern_kinetic_gun', '{GunId:"tacz:hk416d",GunCurrentAmmoCount:30,HasBulletInBarrel:1b,GunFireMode:"SEMI"}'))
    ITC.Op.fromLivingEntity(p).draw(() => P().getMainHandItem())
  }])
  passos.push([50, () => { ITC.Op.fromLivingEntity(P()).aim(true) }])
  ITC_LISTA.forEach((q, i) => {
    var r = ITC.r[q[0]] = { cara: [], corpo: [], dis: [] }
    passos.push([i ? 1 : 20, () => { c.v.e = itcNasce(c, q[0], X, Y, Z, false) }])
    passos.push([4, () => { itcPrepara(c.v.e, r) }])
    ;[['cara', q[1], q[2]], ['cara', q[1], q[2]], ['cara', q[1], q[2]], ['corpo', 0], ['corpo', 0], ['corpo', 0]].forEach(t => {
      passos.push([0, () => { var e = c.v.e; e.setHealth(e.getMaxHealth()); c.v.antes = Number(e.getHealth()); r.dis.push(itcTira(P(), e, t[1] || Number(e.getBbHeight()) * 0.4, t[2])) }])
      passos.push([4, () => { r[t[0]].push(c.v.antes - Number(c.v.e.getHealth())) }])
    })
    passos.push([0, () => {
      var cara = Math.min.apply(null, r.cara), corpo = Math.min.apply(null, r.corpo), n = d => Math.ceil(r.vida / d - 0.001)
      c.v.e.discard()
      console.info('[TIRO] ' + q[0] + ' olhos ' + r.olhos.toFixed(2) + ' vida ' + r.vida.toFixed(1) + '/' + r.arm.toFixed(1) + ' | corpo ' + r.corpo.map(d => d.toFixed(2)).join(' ') + ' | cara ' + r.cara.map(d => d.toFixed(2)).join(' ') + ' | para matar ' + n(corpo) + ' -> ' + n(cara) + ' | ' + r.dis.filter(s => s != 'SUCCESS').join(' '))
      c.ok(q[0] + ': os tiros saem', r.dis.every(s => s == 'SUCCESS'), r.dis.join(' '))
      c.ok(q[0] + ': na barriga é corpo e machuca', corpo > 0, corpo); c.ok(q[0] + ': na cara é cabeça', cara > corpo * 1.35, (cara / corpo).toFixed(2))
    }])
  })
  // andando na direção dele, à altura da cara. Os dois tiros na barriga do final são a medida: o mesmo tipo pode nascer
  // com outra armadura, e aí o que ficou parado não serve de comparação. Vale o maior dos dois, porque andando um pode errar
  ;['minecraft:zombie_villager', 'rottencreatures:frostbitten', 'mutantszombies:spitter', 'mutantszombies:zombie_brute', 'mutantszombies:mutant_brute'].forEach(id => {
    var a = { cara: [], passo: [], corpo: [] }, alto = ITC_LISTA.filter(q => q[0] == id)[0]
    passos.push([1, () => { c.v.e = itcNasce(c, id, X, Y, Z + 11, true) }])
    passos.push([4, () => { itcPrepara(c.v.e, a); c.v.e.getNavigation().moveTo(X + 0.5, Y, Z - 2, 1) }])
    for (var k = 0; k < 6; k++) {
      passos.push([5, () => { var e = c.v.e; e.setHealth(e.getMaxHealth()); c.v.antes = Number(e.getHealth()); c.v.z = Number(e.getZ()); itcTira(P(), e, alto[1], alto[2]) }])
      passos.push([4, () => { a.cara.push(c.v.antes - Number(c.v.e.getHealth())); a.passo.push(Math.abs(c.v.z - Number(c.v.e.getZ())) * 5) }])
    }
    for (var j = 0; j < 2; j++) {
      passos.push([5, () => { var e = c.v.e; e.setHealth(e.getMaxHealth()); c.v.antes = Number(e.getHealth()); itcTira(P(), e, Number(e.getBbHeight()) * 0.4) }])
      passos.push([4, () => { a.corpo.push(c.v.antes - Number(c.v.e.getHealth())) }])
    }
    passos.push([0, () => {
      var corpo = Math.max.apply(null, a.corpo), arm = Number(c.v.e.getAttributeValue(ITC.At.ARMOR)), n = a.cara.filter(d => d > corpo * 1.35).length
      c.v.e.discard()
      console.info('[TIRO] andando ' + id + ': ' + n + ' de 6 na cabeça, danos ' + a.cara.map(d => d.toFixed(2)).join(' ') + ', corpo ' + a.corpo.map(d => d.toFixed(2)).join(' ') + ', armadura ' + arm.toFixed(1) + ' (parado ' + ITC.r[id].arm.toFixed(1) + '), m/s ' + a.passo.map(d => d.toFixed(1)).join(' '))
      c.ok(id + ' andando: na barriga é corpo e machuca', corpo > 0, corpo)
      c.ok(id + ' andando: 4 ou mais de 6 na cabeça', n >= 4, n)
    }])
  })
  passos.push([1, () => { intLimpa(L, X, Y, Z, 30); intSai(S, 'BotTiro'); L.setDayTime(c.v.hora) }])
  return passos
})
