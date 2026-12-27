// SÓ NO SERVIDOR DE TESTE. O que os mobs permitidos trazem com eles: a múmia chama escaravelhos ao lutar e ao morrer, o Dead Beard
// chama tripulantes. O pack só tem zumbis e mutantes, então nada fora da lista do In Control pode aparecer em volta deles.

intSuite('invocados', c => {
  var X = 2300, Y = 200, Z = 2300, MOB = Java.loadClass('net.minecraft.world.entity.Mob')
  var regras = JSON.parse(String(JsonIO.readString('config/incontrol/spawn.json'))), BONS = []
  // a lista de permitidos é a da própria regra onjoin: mudar lá muda aqui. O Wither fica de fora porque tem prova própria (apoc_selftest_drone)
  for (var r of regras) if (r.when == 'onjoin' && r.result == 'default') for (var m of r.mob) BONS.push(String(m))
  var visto = {}, FORA = ['minecraft:wither', 'hordes:zombie_player', 'hordes:drowned_player', 'hordes:husk_player']
  var olha = () => intPerto(c.level, X, Y, Z, 30).forEach(e => {
    var t = String(e.getType())
    if (e instanceof MOB && BONS.indexOf(t) < 0) visto[t] = (visto[t] || 0) + 1
  })
  var olhadas = (n, cada) => { var l = []; for (var i = 0; i < n; i++) l.push([cada, olha]); return l }
  var estranhos = () => { var l = Object.keys(visto).map(k => k + ' x' + visto[k]); visto = {}; return l.join(', ') }
  var nasce = (id, dx, dz) => {
    var e = intMob(c.level, id, X + dx, Y, Z + dz, { PersistenceRequired: true })
    e.setLastHurtByMob(INT.bots.BotInvocado)      // o Mob Senses recusa, de noite, um alvo que o mob não tenha notado
    e.setTarget(INT.bots.BotInvocado)
    return e
  }
  // o bot aguenta tudo, mas continua sendo um alvo de verdade
  var forte = () => { ['resistance 600 4', 'regeneration 600 4', 'saturation 600 1'].forEach(q => c.server.runCommandSilent('effect give BotInvocado minecraft:' + q + ' true')) }
  var mata = l => l.forEach(e => { if (e.isAlive()) e.attack(c.level.damageSources().playerAttack(INT.bots.BotInvocado), 100000) })

  var passos = [
    [0, () => {
      c.v.hora = c.level.getDayTime()
      intPlataforma(c.server, X, Y, Z, 24)
      c.level.setDayTime(30 * 24000 + 18000)      // de noite: ao sol metade deles pega fogo
      intBot(c.server, 'BotInvocado', X, Y, Z); forte()
      c.ok('a lista de permitidos foi lida', BONS.indexOf('rottencreatures:mummy') >= 0 && BONS.length > 20, BONS.length + ' mobs')
    }],
    // 1. a múmia luta: o feitiço sai uns 15 ticks depois de ela ver o jogador
    [40, () => { c.v.mumias = [-6, -3, 3, 6].map(d => nasce('rottencreatures:mummy', d, 7)); c.v.lancou = 0; visto = {} }]
  ]
  for (var i = 0; i < 24; i++) passos.push([5, () => { olha(); c.v.mumias.forEach(e => { if (e.isCastingSpell()) c.v.lancou++ }) }])
  passos.push(
    [1, () => {
      c.ok('as múmias entram no mundo e lutam', c.v.mumias.every(e => e.isAlive() && !e.isRemoved()), c.v.mumias.length + ' múmias')
      c.ok('e continuam lançando o feitiço', c.v.lancou > 0, c.v.lancou + ' leituras')
      var e = estranhos()
      c.ok('lutando, a múmia não traz escaravelhos', e == '', e)
      mata(c.v.mumias)
    }])
  passos = passos.concat(olhadas(6, 5))
  passos.push([1, () => { var e = estranhos(); c.ok('ao morrer também não', e == '', e); intLimpa(c.level, X, Y, Z, 30) }])
  // 2. o escaravelho por qualquer outro caminho
  passos.push([5, () => { c.v.esc = intMob(c.level, 'rottencreatures:scarab', X, Y, Z + 5, {}) }])
  passos.push([5, () => { olha(); var e = estranhos(); c.ok('um escaravelho invocado não entra no mundo', e == '', e); intLimpa(c.level, X, Y, Z, 30) }])
  // 3. Dead Beard, três vezes: cada tripulante sai zumbi ou esqueleto, ao acaso
  passos.push([5, () => { c.v.barba = [-7, 0, 7].map(d => nasce('rottencreatures:dead_beard', d, 9)); c.v.trip = 0 }])
  for (var i = 0; i < 24; i++) passos.push([10, () => { olha(); intPerto(c.level, X, Y, Z, 30).forEach(e => { if (String(e.getType()) == 'rottencreatures:zombie_lackey') c.v.trip++ }) }])
  passos.push([1, () => {
    var e = estranhos()
    c.ok('Dead Beard chama zumbis', c.v.trip > 0, c.v.trip + ' leituras')
    c.ok('e nenhum esqueleto', e == '', e)
    intLimpa(c.level, X, Y, Z, 30)
  }])
  // 4. cada um dos outros, ao alcance do jogador, lutando e morrendo
  BONS.filter(id => FORA.indexOf(id) < 0 && id != 'rottencreatures:mummy' && id != 'rottencreatures:dead_beard').forEach(id => {
    passos.push([4, () => { visto = {}; c.v.l = [nasce(id, -4, 4), nasce(id, 4, 4)] }])
    olhadas(5, 10).forEach(q => passos.push(q))
    passos.push([1, () => mata(c.v.l)])
    olhadas(4, 5).forEach(q => passos.push(q))
    passos.push([1, () => { var e = estranhos(); c.ok(id + ' não traz nada de fora da lista', e == '', e); intLimpa(c.level, X, Y, Z, 30) }])
  })
  // 5. só mede, não reprova: com o jogador no alto o Improved Mobs dá montaria a quem não chega até ele ("Phantom Chance" em
  // config/improvedmobs/common.toml). Tirar ou deixar essa montaria ainda não foi decidido
  passos.push([5, () => {
    c.server.runCommandSilent('fill ' + X + ' ' + Y + ' ' + Z + ' ' + X + ' ' + (Y + 9) + ' ' + Z + ' stone')
    intLeva(INT.bots.BotInvocado, X, Y + 10, Z); forte(); visto = {}
    c.v.l = []; for (var i = 0; i < 12; i++) c.v.l.push(nasce('minecraft:zombie', i * 2 - 11, 8))
    c.v.montou = 0
  }])
  for (var i = 0; i < 30; i++) passos.push([10, () => { olha(); c.v.l.forEach(e => { if (e.isAlive() && !e.getTarget()) e.setTarget(INT.bots.BotInvocado); if (e.isPassenger()) c.v.montou++ }) }])
  passos.push([1, () => { var e = estranhos(); console.info('[INVOCADOS] torre: montados ' + c.v.montou + ' | ' + e) }])
  passos.push([1, () => { intLimpa(c.level, X, Y, Z, 30); c.level.setDayTime(c.v.hora); intSai(c.server, 'BotInvocado') }])
  return passos
})
