// Integração: o que a torre mata não dá corações nem Mutant Core, o gerador não se leva, os infectados sem armadura do fim do jogo e os pedidos
// da torre de rádio pela metade. Usa o palco e as contas de zz_int_87d_coracoes.js.
//   roda.py --raiz NOVO --suites eq_torre,eq_gerador,eq_listas
//   roda.py --raiz NOVO --antes-com ANTERIOR --suites ger_antes,ger_depois

intSuite('eq_torre', c => {
  var L = c.level, X = IEQ.x, Y = IEQ.y, Z = IEQ.z
  var E = Java.loadClass('net.minecraft.world.entity.EquipmentSlot'), mata = (e, p) => { e.invulnerableTime = 0; e.attack(L.damageSources().playerAttack(p), 9999) }
  // o que levam na mão e no peito entra depois de nascer: ao nascer o pack troca o que têm, e a chance de cair pelo NBT do KubeJS vira double, que o jogo lê como 0
  var poe = (id, dx, dz, leva) => {
    var e = intMob(L, id, X + dx, Y, Z + dz, { NoAI: true, PersistenceRequired: true })
    if (leva) [[E.MAINHAND, IEQ_R], [E.OFFHAND, IEQ_T], [E.CHEST, 'minecraft:iron_chestplate']].forEach(q => { e.setItemSlot(q[0], Item.of(q[1])); e.setDropChance(q[0], 2) })
    return e
  }
  return [
    [0, () => { ieqPalco(c); c.server.runCommandSilent('gamerule doMobLoot true') }],
    [20, () => { c.v.p = ieqBot(c); intLimpa(L, X, Y, Z, 24); L.getBlock(X, Y, Z).set('kubejs:torre_monitoramento') }],
    [10, () => {
      var m = INT_IMachine.ofMachine(L, new INT_BlockPos(X, Y, Z)).get(), cd = m.getCustomData().copy(); cd.putString('dono', String(c.v.p.getUuid())); cd.putString('donoNome', IEQ.nome); m.setCustomData(cd)
      m.getTraitByName('arma').storage.setStackInSlot(1, intArma('tacz:glock_17', 17)); m.getTraitByName('municao').storage.setStackInSlot(0, Item.of('tacz:ammo', 60, '{AmmoId:"tacz:9mm"}')); m.getTraitByName('energy').storage.receiveEnergy(1000000, false)
      c.v.l = [poe('minecraft:zombie', 7, 0, true), poe('minecraft:zombie', 7, 3, true), poe('mutantszombies:mutant_brute', 7, -3)]; c.v.n = 0
    }],
    [20, () => { c.v.l[2].setHealth(Math.min(5, Number(c.v.l[2].getHealth()))) }],
    [20, () => { if (c.v.l.some(e => e.isAlive()) && ++c.v.n < 60) { c.i--; return } }],      // até um minuto
    [5, () => {
      console.info('[EQUIL] em ' + (c.v.n + 2) + ' s; de pé: ' + c.v.l.filter(e => e.isAlive()).map(e => String(e.type) + ' ' + e.getHealth()).join(', ')); c.igual('a torre matou os três', c.v.l.filter(e => e.isAlive()).length, 0)
      var o = ieqCaidos(L, X + 8, Z, 12); console.info('[EQUIL] a torre atirando: ' + JSON.stringify(o))
      c.ok('sem Rotten Heart, sem trozo e sem Mutant Core', !o[IEQ_R] && !o[IEQ_T] && !o[IEQ_N], JSON.stringify(o)); c.igual('o resto cai igual: o peitoral dos dois', o['minecraft:iron_chestplate'], 2); c.ok('e a carne', o['minecraft:rotten_flesh'] > 0)
      // o jogador ao lado da torre ligada
      ;[poe('minecraft:zombie', 7, 0, true), poe('minecraft:zombie', 7, 3, true), poe('mutantszombies:mutant_brute', 9, -3)].forEach(e => mata(e, c.v.p))
    }],
    [20, () => {
      var o = ieqCaidos(L, X + 8, Z, 12), r, i, n = { t: 0, p: 0 }, fp; console.info('[EQUIL] o jogador ao lado da torre: ' + JSON.stringify(o))
      c.ok('o jogador ganha os corações e o trozo', o[IEQ_R] >= 2 && o[IEQ_T] >= 2, JSON.stringify(o)); c.ok('e os dois Mutant Core', o[IEQ_N] >= 2, o[IEQ_N]); c.igual('e o peitoral', o['minecraft:iron_chestplate'], 2)
      // muitos, com a tabela de verdade: o mesmo atirador que a torre usa, e o jogador
      r = global.torreDebug()[tmsChave(INT_IMachine.ofMachine(L, new INT_BlockPos(X, Y, Z)).get())]; fp = r.faces.filter(f => f.fp)[0].fp; c.v.fp = fp; L.getBlock(X, Y, Z).set('minecraft:air')
      for (i = 0; i < 400; i++) mata(poe('minecraft:zombie', 7, 0), fp)
    }],
    [20, () => { c.v.o = ieqCaidos(L, X + 7, Z, 12); for (var i = 0; i < 400; i++) mata(poe('minecraft:zombie', 7, 0), c.v.p) }],
    [20, () => {
      var o = c.v.o, q = ieqCaidos(L, X + 7, Z, 12); console.info('[EQUIL] 400 zumbis, torre: ' + JSON.stringify(o)); console.info('[EQUIL] 400 zumbis, jogador: ' + JSON.stringify(q))
      c.igual('400 mortes da torre, nenhum coração', (o[IEQ_R] || 0) + (o[IEQ_T] || 0), 0); c.ok('400 do jogador, com corações', (q[IEQ_R] || 0) > 0 && (q[IEQ_T] || 0) > 0); c.ok('a carne é a mesma', Math.abs(o['minecraft:rotten_flesh'] / q['minecraft:rotten_flesh'] - 1) < 0.15, o['minecraft:rotten_flesh'] + ' e ' + q['minecraft:rotten_flesh'])
      intLimpa(L, X, Y, Z, 24); intSai(c.server, IEQ.nome)
    }]
  ]
})

intSuite('eq_gerador', c => {
  var L = c.level, X = IEQ.x + 5, Y = IEQ.y, Z = IEQ.z + 5, pico = (enc) => { c.v.p.setItemInHand(IEQ_M.MAIN_HAND, Item.of('minecraft:diamond_pickaxe', enc ? '{Enchantments:[{id:"minecraft:silk_touch",lvl:' + enc + 's}]}' : '{}')) }
  return [
    [0, () => ieqPalco(c)], [20, () => { c.v.p = ieqBot(c); intLeva(c.v.p, IEQ.x + 3, Y, Z); intLimpa(L, IEQ.x, Y, IEQ.z, 24); c.server.runCommandSilent('setblock ' + X + ' ' + Y + ' ' + Z + ' minecraft:spawner{SpawnData:{entity:{id:"minecraft:zombie"}}}'); L.getBlock(X, Y, Z + 1).set('minecraft:glass') }],
    [5, () => { pico(3); c.v.p.gameMode.destroyBlock(new INT_BlockPos(X, Y, Z)); c.v.p.gameMode.destroyBlock(new INT_BlockPos(X, Y, Z + 1)) }],
    [5, () => { var o = ieqCaidos(L, X, Z, 8); c.ok('Silk Touch III quebra o gerador e não o leva', String(L.getBlock(X, Y, Z).id) == 'minecraft:air' && !o['minecraft:spawner'], JSON.stringify(o)); c.igual('o mesmo pico leva o vidro', o['minecraft:glass'], 1); c.igual('nível pedido', Number(Java.loadClass('dev.shadowsoffire.apotheosis.spawn.SpawnerModule').spawnerSilkLevel), -1); intSai(c.server, IEQ.nome) }]
  ]
})

// armaduras que nenhum infectado usa (os escudos de ósmio e de obsidiana refinada ficam)
const EQL_FORA = /netherite|mekasuit|mekanismtools:(osmium|refined_obsidian)_(helmet|chestplate|leggings|boots)/, EQL_S = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
intSuite('eq_listas', c => [
  [0, () => { ieqPalco(c) }],
  [5, () => {
    var E = Java.loadClass('io.github.flemmli97.improvedmobs.config.EquipmentList'), S = Java.loadClass('net.minecraft.world.entity.EquipmentSlot'), L = c.level, z = intMob(L, 'minecraft:zombie', IEQ.x, IEQ.y, IEQ.z, { NoAI: true }), ruim = {}, o = {}, n = 0, i, s
    ;[0, 50, 250].forEach(d => ['HEAD', 'CHEST', 'LEGS', 'FEET'].forEach(q => { for (i = 0; i < 2500; i++) { s = E.getEquip(z, S[q], d); if (s.isEmpty()) continue; n++; s = String(s.getId()); o[s] = (o[s] || 0) + 1; if (EQL_FORA.test(s)) ruim[s] = (ruim[s] || 0) + 1 } }))
    console.info('[EQUIL] armaduras sorteadas ' + n + ': ferro ' + Object.keys(o).filter(k => k.indexOf('minecraft:iron_') == 0).reduce((a, k) => a + o[k], 0) + ', diamante ' + Object.keys(o).filter(k => k.indexOf('minecraft:diamond_') == 0).reduce((a, k) => a + o[k], 0))
    console.info('[EQUIL] das que saíram da lista: ' + JSON.stringify(ruim))
    c.ok('30.000 sorteios de armadura, nenhuma de netherite, MekaSuit, ósmio nem obsidiana refinada', n > 20000 && !Object.keys(ruim).length, n + ' ' + JSON.stringify(ruim)); z.discard()
    var A = JsonIO.read('config/improvedmobs/equipment.json'); c.igual('a lista continua sem elas depois de ligar', ['HEAD', 'CHEST', 'LEGS', 'FEET'].map(q => Object.keys(A[q]).filter(k => EQL_FORA.test(String(k))).length).join(), '0,0,0,0'); c.v.w = { z: 0, n: 0, fora: {} }
  }]].concat([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => [1, () => {
    // e nascendo de verdade no mundo, com tudo o que o pack faz ao nascer: 300 por vez
    for (var i = 0; i < 300; i++) {
      var e = intMob(c.level, 'minecraft:zombie', IEQ.x, IEQ.y, IEQ.z, { NoAI: true }), v = false
      ;['HEAD', 'CHEST', 'LEGS', 'FEET'].forEach(q => { var s = String(e.getItemBySlot(EQL_S[q]).getId()); if (s == 'minecraft:air') return; v = true; c.v.w.n++; if (EQL_FORA.test(s)) c.v.w.fora[s] = (c.v.w.fora[s] || 0) + 1 })
      if (v) c.v.w.z++; e.discard()
    }
  }]), [[1, () => {
    console.info('[EQUIL] 3000 infectados nascidos: ' + c.v.w.z + ' com armadura, ' + c.v.w.n + ' peças; das que saíram da lista: ' + JSON.stringify(c.v.w.fora))
    c.ok('3.000 infectados nascidos: há armaduras', c.v.w.n > 300, c.v.w.n); c.igual('e nenhuma de netherite, MekaSuit, ósmio nem obsidiana refinada', Object.keys(c.v.w.fora).join(), '')
  }],
  [5, () => { var T = Java.loadClass('net.mcreator.radiotowers.integration.AirdropDifficultyTier'), w = p => { var t = T.getTier(p); return Number(t.numWaves) * Number(T.getZombiesPerWaveForTier(t.apiDifficulty)) }; c.igual('infectados por pedido de 10, 50 e 100 pontos: uma onda a cada 10 pontos, até cinco', [w(10), w(50), w(100)].join(), '10,150,275') }]
]))

// ---------- mundo antigo: o gerador que alguém já levou para a base ----------
const GER_BOT = 'BotGerador'      // outro boneco: eq_depois mata o BotEquil e a mochila dele se perde
intSuite('ger_antes', c => [
  [0, () => ieqPalco(c)],
  [20, () => {
    var X = IEQ.x + 5, Y = IEQ.y, Z = IEQ.z + 5; c.v.p = ieqBot(c, GER_BOT); intLimpa(c.level, IEQ.x, Y, IEQ.z, 24)
    c.server.runCommandSilent('setblock ' + X + ' ' + Y + ' ' + Z + ' minecraft:spawner{SpawnData:{entity:{id:"minecraft:zombie"}},Delay:20s}'); c.v.p.getInventory().add(Item.of('minecraft:spawner')); c.igual('colocado', String(c.level.getBlock(X, Y, Z).id), 'minecraft:spawner')
  }],
  [20, () => intSai(c.server, GER_BOT)]
])
intSuite('ger_depois', c => {
  var L = c.level, X = IEQ.x + 5, Y = IEQ.y, Z = IEQ.z + 5
  return [
    [60, () => { c.v.p = ieqBot(c, GER_BOT) }],
    [40, () => {
      var n = 0; c.v.p.getInventory().items.forEach(s => { if (String(s.getId()) == 'minecraft:spawner') n += Number(s.getCount()) })
      c.igual('o gerador colocado segue ali', String(L.getBlock(X, Y, Z).id), 'minecraft:spawner'); c.igual('e o que estava na mochila também', n, 1)
      intLimpa(L, IEQ.x, Y, IEQ.z, 24); c.server.runCommandSilent('gamerule doMobSpawning true'); intDia(c.server, 3, 18000); intLeva(c.v.p, IEQ.x + 3, Y, Z + 3); c.v.p.setInvulnerable(true)      // se o primeiro infectado o mata, o gerador para: só trabalha com um jogador vivo perto
    }],
    [900, () => { var n = intPerto(L, X, Y, Z, 12).filter(e => String(e.type) != 'minecraft:player' && e.isLiving()).length; c.ok('e continua soltando infectados', n > 0, n); c.v.p.setInvulnerable(false); intLimpa(L, IEQ.x, Y, IEQ.z, 24); intSai(c.server, GER_BOT) }]
  ]
})
