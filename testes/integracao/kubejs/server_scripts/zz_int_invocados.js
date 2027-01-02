// SÓ NO SERVIDOR DE TESTE. O que os mobs permitidos trazem com eles: a múmia chama escaravelhos ao lutar e ao morrer, o Dead Beard
// chama tripulantes. O pack só tem zumbis e mutantes, então nada fora da lista do In Control pode aparecer em volta deles.

// quem tentou entrar no mundo, antes de o In Control decidir
const INV = { tenta: null }
EntityEvents.spawned(event => { if (INV.tenta) { var t = String(event.entity.type); INV.tenta[t] = (INV.tenta[t] || 0) + 1 } })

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
  var nasce = (id, dx, dz) => intMob(c.level, id, X + dx, Y, Z + dz, { PersistenceRequired: true })
  // o Mob Senses recusa, de noite, um alvo que o mob não tenha notado. Um golpe recente vale como notado, mas não o do tick em que ele nasce:
  // por isso o alvo se dá nas leituras, a quem estiver sem nenhum. Devolve quantos ficaram com alvo
  var provoca = l => l.filter(e => {
    if (!e.isAlive()) return false
    if (e.getTarget() == null) { e.setLastHurtByMob(INT.bots.BotInvocado); e.setTarget(INT.bots.BotInvocado) }
    return e.getTarget() != null
  }).length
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
  for (var i = 0; i < 24; i++) passos.push([5, () => { olha(); provoca(c.v.mumias); c.v.mumias.forEach(e => { if (e.isCastingSpell()) c.v.lancou++ }) }])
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
  // 3. o tripulante zumbi entra no mundo; e os Dead Beard os chamam. Cada chamada traz de 1 a 4, metade zumbi e metade esqueleto ao acaso: uma em
  // quatro vem sem zumbi. Com oito chamando ao mesmo tempo, nenhuma trazer é uma vez em 50 mil; com três era uma em 57
  passos.push([5, () => { c.v.trip = intMob(c.level, 'rottencreatures:zombie_lackey', X, Y, Z + 5, {}) }])
  passos.push([5, () => { c.ok('o tripulante zumbi entra no mundo', intPerto(c.level, X, Y, Z, 30).some(e => String(e.getType()) == 'rottencreatures:zombie_lackey'), String(c.v.trip.getType())); intLimpa(c.level, X, Y, Z, 30) }])
  passos.push([5, () => { visto = {}; INV.tenta = {}; c.v.barba = [-7, -5, -3, -1, 1, 3, 5, 7].map(d => nasce('rottencreatures:dead_beard', d, 7)); c.v.trip = 0; c.v.chama = 0; c.v.alvo = 0 }])
  // a chamada leva uns 80 ticks de gesto e só então os tripulantes nascem: com 24 leituras o teste acabava no meio do gesto
  for (var i = 0; i < 48; i++) passos.push([5, () => {
    olha()
    c.v.alvo += provoca(c.v.barba); c.v.barba.forEach(e => { if (e.isCastingSpell()) c.v.chama++ })
    intPerto(c.level, X, Y, Z, 30).forEach(e => { if (String(e.getType()) == 'rottencreatures:zombie_lackey') c.v.trip++ })
  }])
  passos.push([1, () => {
    var e = estranhos(), n = INV.tenta; INV.tenta = null
    console.info('[INVOCADOS] Dead Beard: vivos ' + c.v.barba.filter(q => q.isAlive() && !q.isRemoved()).length + ' de 8, com alvo ' + c.v.alvo + ' e chamando ' + c.v.chama + ' de 384 leituras, tentaram entrar ' + JSON.stringify(n))
    c.ok('os Dead Beard fazem a chamada', c.v.chama > 0, c.v.chama + ' leituras, com alvo ' + c.v.alvo)
    c.ok('Dead Beard chama zumbis', c.v.trip > 0, c.v.trip + ' leituras; tentaram entrar ' + (n['rottencreatures:zombie_lackey'] || 0) + ' zumbis e ' + (n['rottencreatures:skeleton_lackey'] || 0) + ' esqueletos')
    c.ok('e nenhum esqueleto', e == '', e)
    intLimpa(c.level, X, Y, Z, 30)
  }])
  // 4. cada um dos outros, ao alcance do jogador, lutando e morrendo. Um nome da lista que o mod não registra faz o jogo criar um porco no lugar: fica fora e no log
  BONS.filter(id => FORA.indexOf(id) < 0 && id != 'rottencreatures:mummy' && id != 'rottencreatures:dead_beard').forEach(id => {
    passos.push([4, () => {
      visto = {}; c.v.alvo = 0; intLeva(INT.bots.BotInvocado, X, Y, Z); c.v.l = [nasce(id, -4, 4), nasce(id, 4, 4)]
      if (String(c.v.l[0].getType()) != id) { console.info('[INVOCADOS] não existe no jogo: ' + id + ' (nasceu ' + c.v.l[0].getType() + ')'); c.v.l.forEach(e => e.discard()); c.v.l = [] }
    }])
    for (var k = 0; k < 10; k++) passos.push([5, () => { olha(); c.v.alvo += provoca(c.v.l) }])
    passos.push([1, () => { if (c.v.l.length && c.v.alvo < 10) console.info('[INVOCADOS] ' + id + ': com alvo só ' + c.v.alvo + ' de 20 leituras'); mata(c.v.l) }])
    olhadas(4, 5).forEach(q => passos.push(q))
    passos.push([1, () => { var e = estranhos(); c.ok(id + ' não traz nada de fora da lista', e == '', e); intLimpa(c.level, X, Y, Z, 30) }])
  })
  // 5. com o jogador no alto, ninguém ganha montaria: as duas chances do Improved Mobs estão em zero
  passos.push([5, () => {
    c.server.runCommandSilent('fill ' + X + ' ' + Y + ' ' + Z + ' ' + X + ' ' + (Y + 9) + ' ' + Z + ' stone')
    intLeva(INT.bots.BotInvocado, X, Y + 10, Z); forte(); visto = {}
    c.v.l = []; for (var i = 0; i < 12; i++) c.v.l.push(nasce('minecraft:zombie', i * 2 - 11, 8))
    c.v.montou = 0
  }])
  for (var i = 0; i < 30; i++) passos.push([10, () => { olha(); provoca(c.v.l); c.v.l.forEach(e => { if (e.isPassenger()) c.v.montou++ }) }])
  passos.push([1, () => { var e = estranhos(); c.igual('com o jogador no alto, ninguém monta', c.v.montou, 0); c.ok('e nada de fora da lista aparece', e == '', e) }])
  passos.push([1, () => { intLimpa(c.level, X, Y, Z, 30); c.level.setDayTime(c.v.hora); intSai(c.server, 'BotInvocado') }])
  return passos
})
