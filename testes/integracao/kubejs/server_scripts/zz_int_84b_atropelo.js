// SÓ NO SERVIDOR DE TESTE. Atropelar e a proteção da lataria com o carro de verdade do Ultimate Car Mod e um jogador ao volante. Precisa dos veículos de tamanho real; sem eles, confere que nada muda.
intSuite('atropelo', ctx => {
  var s = ctx.server, L = ctx.level, v = ctx.v, X = 520, Y = 200, Z = 400, P = () => INT.bots.Volante, r = n => Math.round(Number(n) * 10) / 10, tem = !!global.veiCarroceria, passos = []
  var DS = () => L.damageSources(), cerca = () => String(L.getBlock(X, Y, Z + 5).id)
  var monta = pecas => { var c = L.createEntity('car:car'), inv = c.getPartInventory(), i = 0; c.setPosition(X + 0.5, Y, Z + 0.5); pecas.forEach(q => { for (var k = 0; k < q[1]; k++) inv.setItem(i++, Item.of(q[0])) }); c.setPartSerializer(); c.spawn(); return c }
  var base = (e, atr, n) => s.runCommandSilent('attribute ' + e.getUuid() + ' ' + atr + ' base set ' + n)
  // o husk não queima ao sol; com 200 de vida dá para medir o golpe
  var husk = (z, arm) => { var e = L.createEntity('minecraft:husk'); e.setPosition(X + 0.5, Y, z); e.setNoAi(true); e.spawn(); e.setMaxHealth(200); e.setHealth(200); base(e, 'minecraft:generic.armor', arm || 0); return e }
  // o pack sorteia capacete e botas para os infectados ao nascer: a armadura mudaria a conta do golpe
  var Slot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot'), despe = e => { [Slot.HEAD, Slot.CHEST, Slot.LEGS, Slot.FEET, Slot.MAINHAND, Slot.OFFHAND].forEach(q => e.setItemSlot(q, Item.of('minecraft:air'))) }
  var SUV = [['car:green_suv_body', 1], ['car:engine_6_cylinder', 1], ['car:big_wheel', 4], ['car:medium_tank', 1]], MOTO = [['kubejs:motorcycle_frame', 1], ['car:engine_3_cylinder', 1], ['car:big_wheel', 2], ['car:small_tank', 1]]
  // o atrito tira 0,02 da velocidade antes do golpe
  var pega = (nome, pecas, kmh, dist, espera, gasto, arm) => {
    passos.push([5, () => { v.c = monta(pecas); v.h = husk(Z + 0.5 + dist, arm); v.atras = husk(Z - 4) }]); passos.push([15, () => { P().startRiding(v.c, true); despe(v.h) }])
    passos.push([10, () => { v.d0 = Number(v.c.getDamage()); v.vida = Number(v.h.getHealth()); ctx.igual(nome + ' a ' + kmh + ' km/h: armadura do zumbi', v.h.getArmorValue(), arm || 0); v.c.setSpeed(kmh / 72 + 0.02) }])
    passos.push([3, () => { v.c.setSpeed(0); var tirou = r(v.vida - v.h.getHealth()); console.info('[ATROPELO] ' + nome + ' ' + kmh + ' km/h' + (arm ? ', armadura ' + arm : '') + ': tirou ' + tirou + ', carro gastou ' + r(v.c.getDamage() - v.d0)); ctx.ok(nome + ' a ' + kmh + ' km/h', Math.abs(tirou - espera) <= Math.max(0.6, espera * 0.12), tirou + ', esperado ' + espera); ctx.igual(nome + ' a ' + kmh + ' km/h: gasto do veículo', r(v.c.getDamage() - v.d0), gasto); ctx.igual('quem está atrás fica inteiro', r(v.atras.getHealth()), 200) }])
    passos.push([2, () => { P().stopRiding(); v.c.discard(); v.h.discard(); v.atras.discard() }])
  }
  if (tem) { pega('caminhonete', SUV, 8, 2.9, 0, 0); pega('caminhonete', SUV, 18, 2.9, 5.5, 0.5); pega('caminhonete', SUV, 36, 2.9, 22, 0.5); pega('caminhonete', SUV, 40, 2.9, 27.2, 0.5); pega('caminhonete, zumbi com a armadura de sempre,', SUV, 36, 2.9, 18.6, 0.5, 2); pega('moto', MOTO, 36, 1.4, 9.9, 1.5) } else pega('sem os veículos novos, caminhonete', SUV, 18, 2.9, 0, 0)
  passos.push([5, () => { v.c = monta(SUV); v.h = husk(Z + 6); P().heal(100) }]); passos.push([70, () => { P().startRiding(v.c, true) }])
  // na vida de cada jogador, o primeiro golpe de um infectado não vale nem os do segundo seguinte (primeiro_encontro.js): sem este, os quatrocentos cairiam nesse segundo
  passos.push([10, () => { P().attack(DS().mobAttack(v.h), 3) }])
  passos.push([30, () => {
    if (!tem) return
    v.c.setDamage(0); P().heal(100)
    var vida = Number(P().getHealth()), n = 0; while (n < 400 && Number(v.c.getDamage()) < 60) { P().attack(DS().mobAttack(v.h), 3); n++ }
    console.info('[ATROPELO] golpes de 3 que a cabine segurou: ' + n); ctx.ok('duzentos golpes de 3 até os vidros quebrarem', Math.abs(n - 200) <= 2, String(n)); ctx.igual('ninguém se machuca lá dentro', r(P().getHealth()), r(vida))
    P().attack(DS().mobAttack(v.h), 3); ctx.ok('com os vidros quebrados, o golpe chega', Number(P().getHealth()) < vida, P().getHealth() + ' de ' + vida)
  }])
  passos.push([20, () => { if (!tem) return; v.c.setDamage(0); P().heal(100); var vida = Number(P().getHealth()); P().attack(DS().explosion(null, null), 4); ctx.ok('explosão passa pela lataria', Number(P().getHealth()) < vida, P().getHealth() + ' de ' + vida) }])
  passos.push([5, () => { P().heal(100); L.getBlock(X, Y, Z + 5).set('minecraft:oak_fence'); L.getBlock(X, Y, Z + 3).set('minecraft:glass'); v.c.setSpeed(0.55) }])
  passos.push([10, () => { ctx.igual('a cerca e o vidro continuam ali', cerca() + ' ' + L.getBlock(X, Y, Z + 3).id, 'minecraft:oak_fence minecraft:glass'); ctx.igual('nenhum erro escondido', global.VZO.apagado, false) }])
  // todo golpe do jogador sai crítico e com fogo: se o atropelo herdar isso, os números saem da tabela
  return [[0, () => { intPlataforma(s, X, Y, Z, 10); intBot(s, 'Volante', X + 5, Y, Z + 1); base(P(), 'attributeslib:crit_chance', 1); base(P(), 'attributeslib:fire_damage', 5) }], [60, () => {}]].concat(passos).concat([[0, () => { base(P(), 'attributeslib:crit_chance', 0.05); base(P(), 'attributeslib:fire_damage', 0); P().stopRiding(); v.c.discard(); v.h.discard(); intSai(s, 'Volante') }]])
})
