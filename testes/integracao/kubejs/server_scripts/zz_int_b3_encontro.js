// Integração: o que 200 infectados levam nas mãos em cada degrau de dias, na rua e num prédio infestado de verdade (armas_dos_infectados.js),
// o Zombie Brute só desde o dia 21, e o aviso do primeiro encontro (primeiro_encontro.js).
// Rodar: roda.py --raiz <worktree> --sementes -3590386801903754608 --suites maos_rua,maos_predio_a,maos_predio_b,encontro
const IE = { N: 200, l: null, era: null, Nasce: Java.loadClass('net.minecraft.world.entity.MobSpawnType').NATURAL, Tipo: Java.loadClass('net.minecraft.world.entity.EntityType') }
const IE_Mao = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
function ieItem(e, mao) { var s = e.getItemBySlot(mao); return s.isEmpty() ? '' : String(s.id) == 'lrtactical:melee' ? 'faca' : String(s.id) }
// anota cada infectado antes e depois do script: antes é o que os dois mods deram, ou seja, o pack de hoje
function ieEscuta() {
  IE.l = []; IE.era = armAcerta
  armAcerta = (e, dia) => {
    var ls = false, a; e.getTags().forEach(t => { if (String(t).indexOf('_ls_/') == 0) ls = true })
    a = [ieItem(e, IE_Mao.MAINHAND), ieItem(e, IE_Mao.OFFHAND)]
    IE.era(e, dia)
    if (IE.l) IE.l.push({ t: String(e.type), ls: ls, a: a, d: [ieItem(e, IE_Mao.MAINHAND), ieItem(e, IE_Mao.OFFHAND)], cai: Number(e.nbt.getList('HandDropChances', 5).getFloat(0)) })
  }
}
function ieSolta() { if (IE.era) armAcerta = IE.era; IE.era = null; IE.l = null }
function ieConta(l, qual, mao) { var r = {}; l.forEach(q => { var k = q[qual][mao] || '-'; r[k] = (r[k] || 0) + 1 }); return Object.keys(r).sort((a, b) => r[b] - r[a]).map(k => k.replace('minecraft:', '') + ' ' + r[k]).join(', ') }
function ieConfere(c, onde, dia, l) {
  // o mineiro tem a dele, o jogador transformado as do jogador, e o prêmio do Apotheosis fica: a conta é dos outros
  var tab = armDoDia(dia), nomes = tab ? tab.map(q => q[0]) : [], outros = l.filter(q => q.t != 'rottencreatures:undead_miner'), fora, antes, depois
  console.info('[MAOS] ' + onde + ' dia ' + dia + ' | ' + l.length + ' infectados | antes: ' + ieConta(l, 'a', 0) + ' | agora: ' + ieConta(l, 'd', 0) + ' | outra mão antes: ' + ieConta(l, 'a', 1) + ' | outra mão agora: ' + ieConta(l, 'd', 1))
  c.ok(onde + ', dia ' + dia + ': são ' + IE.N, l.length >= IE.N, l.length)
  antes = outros.filter(q => q.a[0]).length; depois = outros.filter(q => q.d[0]).length
  if (tab == null) {
    c.igual(onde + ', dia ' + dia + ': ninguém com arma na mão', depois, 0)
    c.igual(onde + ', dia ' + dia + ': nem na outra', l.filter(q => q.d[1]).length, 0)
    c.ok(onde + ', dia ' + dia + ': os mods tinham armado vários', antes > IE.N * 0.3, antes)
  } else {
    fora = outros.filter(q => q.d[0] && nomes.indexOf(q.d[0]) < 0 && q.d[0] != q.a[0])
    c.igual(onde + ', dia ' + dia + ': só armas do degrau', fora.map(q => q.d[0]).join(' '), '')
    c.ok(onde + ', dia ' + dia + ': o que ficou fora da tabela é prêmio do Apotheosis', outros.filter(q => q.d[0] && nomes.indexOf(q.d[0]) < 0).length <= IE.N * 0.05, outros.filter(q => q.d[0] && nomes.indexOf(q.d[0]) < 0).map(q => q.d[0]).join(' '))
    c.igual(onde + ', dia ' + dia + ': os mesmos armados de antes', depois, antes)
    c.igual(onde + ', dia ' + dia + ': da outra mão só saem a lava e o isqueiro', l.filter(q => q.d[1] != (ARM_OUTRA_SAI[q.a[1]] ? '' : q.a[1])).length, 0)
    c.igual(onde + ', dia ' + dia + ': diamante e netherite novos não caem', l.filter(q => q.a[0] != q.d[0] && /diamond|netherite/.test(q.d[0]) && q.cai > 0).length, 0)
    c.igual(onde + ', dia ' + dia + ': nada que se atire', l.filter(q => /bow|trident|tnt|potion|snowball|lava|flint/.test(q.d[0] + q.d[1])).length, 0)
  }
  var min = l.filter(q => q.t == 'rottencreatures:undead_miner')
  c.igual(onde + ', dia ' + dia + ': o mineiro tem a picareta com que nasceu (' + min.length + ')', min.filter(q => q.a[0] != q.d[0] || !/pickaxe/.test(q.d[0])).length, 0)
}

intSuite('maos_rua', c => {
  var X = 2600, Y = 200, Z = 2600, S = c.server, L = c.level
  // a mistura de uma planície: os pesos de spawn, sem os que o In Control nega
  var MIX = [['minecraft:zombie', 95], ['minecraft:zombie_villager', 5], ['minecraft:husk', 10], ['mutantszombies:crawler', 15], ['mutantszombies:blister_zombie', 12], ['mutantszombies:split_head_zombie', 12], ['mutantszombies:spitter', 9],
    ['rottencreatures:swampy', 10], ['rottencreatures:burned', 8], ['rottencreatures:undead_miner', 10], ['rottencreatures:mummy', 5]]
  var passos = [[0, () => { c.v.hora = L.getDayTime(); intPlataforma(S, X, Y, Z, 12) }]]
  ;[0, 1, 2, 10, 21, 200].forEach(dia => {
    passos.push([5, () => { intDia(S, dia, 18000); ieEscuta() }])
    for (var k = 0; k < 11; k++) passos.push([2, () => {
      for (var i = 0; i < 20; i++) IE.Tipo.byString(armSorteia(MIX, Math.random())).get().spawn(L, new INT_BlockPos(X + (i % 5) * 4 - 8, Y, Z + Math.floor(i / 5) * 4 - 6), IE.Nasce)
    }])
    passos.push([3, () => { var l = IE.l; ieSolta(); ieConfere(c, 'rua', dia, l); intLimpa(L, X, Y, Z, 40) }])
  })
  // o que era de alguém não se toca, nem no dia 0
  passos.push([2, () => {
    intDia(S, 0, 18000)
    var espada = [{ id: 'minecraft:diamond_sword', Count: 1 }, {}]
    c.v.achou = intMob(L, 'minecraft:zombie', X, Y, Z, { HandItems: espada })
    c.v.achou.setGuaranteedDrop(IE_Mao.MAINHAND)   // como o jogo marca o que o mob recolhe; por NBT, número de JS vira double e o jogo ignora
    c.v.jogador = intMob(L, 'hordes:zombie_player', X + 3, Y, Z, { HandItems: espada })
    c.v.comum = intMob(L, 'minecraft:zombie', X + 6, Y, Z, { HandItems: espada })
  }])
  passos.push([3, () => {
    c.igual('arma recolhida do chão fica', ieItem(c.v.achou, IE_Mao.MAINHAND), 'minecraft:diamond_sword')
    c.igual('a do jogador transformado fica', ieItem(c.v.jogador, IE_Mao.MAINHAND), 'minecraft:diamond_sword')
    c.igual('a que veio de um mod sai', ieItem(c.v.comum, IE_Mao.MAINHAND), '')
    // quanto a faca e a palanca somam num mob de verdade
    ;[['faca', 6], ['kubejs:crowbar', 4], ['minecraft:iron_axe', 8]].forEach(q => {
      c.v.comum.setItemSlot(IE_Mao.MAINHAND, armItem(q[0]))
      var n = 0; c.v.comum.getItemBySlot(IE_Mao.MAINHAND).getAttributeModifiers(IE_Mao.MAINHAND).get(Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes').ATTACK_DAMAGE).forEach(m => { n += Number(m.getAmount()) })
      c.igual(q[0] + ' soma', n, q[1])
    })
    intLimpa(L, X, Y, Z, 40)
  }])
  // Zombie Brute: a pergunta que o jogo faz a cada spawn natural, no mesmo lugar e com o mesmo escuro que serve ao Spitter
  ;[20, 21].forEach(dia => passos.push([2, () => {
    intDia(S, dia, 18000); difSincronizaInControl(S)
    var F = Java.loadClass('net.minecraftforge.event.ForgeEventFactory'), r = {}
    ;['mutantszombies:zombie_brute', 'mutantszombies:spitter'].forEach(id => { r[id] = 0; for (var i = 0; i < 40; i++) { var e = L.createEntity(id); e.setPos(X + 0.5, Y, Z + 0.5); if (F.checkSpawnPosition(e, L, IE.Nasce)) r[id]++ } })
    console.info('[MAOS] dia ' + dia + ' aceitos de 40: ' + JSON.stringify(r))
    c.ok('dia ' + dia + ': o Spitter pode nascer aqui', r['mutantszombies:spitter'] > 0, r['mutantszombies:spitter'])
    c.ok('dia ' + dia + ': o Zombie Brute ' + (dia < 21 ? 'não' : 'já pode'), dia < 21 ? r['mutantszombies:zombie_brute'] == 0 : r['mutantszombies:zombie_brute'] > 0, r['mutantszombies:zombie_brute'])
  }]))
  passos.push([1, () => { L.setDayTime(c.v.hora) }])
  return passos
})

// Lost Souls de verdade: só se zera o relógio dele a cada tick, para não esperar 10 s por infectado; o teto de vizinhos não chega a valer, porque cada um sai do mundo logo. A configuração não se toca: número de JS entra nela como Double e derruba o servidor. De tarde: às 18000 do dia 21 começaria uma horda
function iePredio(c, dias) {
  var L = c.level, S = c.server, k = VD.antes && VD.antes.k, D = Java.loadClass('mcjty.lostsouls.data.LostSoulData'), Relogio = Java.loadClass('mcjty.lostsouls.ForgeEventHandlers'), info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(L)
  var alvo = null, d = null, y = 0, bots = ['BotMaos1', 'BotMaos2', 'BotMaos3'], passos = []
  passos.push([0, () => {
    c.folga = 600000; c.v.hora = L.getDayTime()
    ;(k ? k.m : []).forEach(m => { if (alvo != null || m[3] != 'hotel') return
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) { var x = Number(m[1]) + i, z = Number(m[2]) + j, q = D.getSoulData(L, x, z, info); if (alvo == null && q.isHaunted() && info.getChunkInfo(x, z).getBuildingType() != null) { alvo = [x, z]; d = q; y = Number(info.getRealHeight(info.getChunkInfo(x, z).getCityLevel())) } }
    })
    c.ok('há um hotel infestado', alvo != null); if (alvo == null) { c.passos.splice(1); return }
    for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) L.getChunk(alvo[0] + i, alvo[1] + j)
    S.runCommandSilent('forceload add ' + (alvo[0] * 16 - 32) + ' ' + (alvo[1] * 16 - 32) + ' ' + (alvo[0] * 16 + 47) + ' ' + (alvo[1] * 16 + 47))
    bots.forEach((n, i) => { var p = intBot(S, n, alvo[0] * 16 + 4 + i * 4, y + 2 + i * 5, alvo[1] * 16 + 8); p.setGameMode('creative'); p.getAbilities().flying = true; L.getChunkSource().move(p) })
  }])
  dias.forEach(dia => {
    passos.push([10, () => { intDia(S, dia, 15500); c.v.ini = Number(S.getTickCount()); ieEscuta() }])
    passos.push([1, () => {
      d.setNumberKilled(0); Relogio.timeout = 0
      L.getEntities().forEach(e => { var ls = false; e.getTags().forEach(t => { if (String(t).indexOf('_ls_/') == 0) ls = true }); if (ls && Number(e.age) > 2) e.discard() })
      bots.forEach((n, i) => intLeva(INT.bots[n], alvo[0] * 16 + 4 + i * 4, y + 2 + i * 5, alvo[1] * 16 + 8))
      if (IE.l.filter(q => q.ls).length < IE.N && Number(S.getTickCount()) - c.v.ini < 2000) c.i--     // conforme o prédio saem de 0,14 a 0,2 por tick
    }])
    passos.push([1, () => { var l = IE.l.filter(q => q.ls); ieSolta(); console.info('[MAOS] ' + l.length + ' do Lost Souls em ' + (Number(S.getTickCount()) - c.v.ini) + ' ticks'); ieConfere(c, 'prédio', dia, l) }])
  })
  passos.push([1, () => { bots.forEach(n => intSai(S, n)); L.setDayTime(c.v.hora) }])
  return passos
}
intSuite('maos_predio_a', c => iePredio(c, [0, 1, 2]))
intSuite('maos_predio_b', c => iePredio(c, [10, 21, 200]))

intSuite('encontro', c => {
  var X = 2700, Y = 200, Z = 2700, S = c.server, L = c.level, era = penComeca, rosnou = {}, doeu = {}, vida = {}
  var bots = ['BotSusto1', 'BotSusto2'], agora = () => Number(S.getTickCount())
  var solta = (n, dx) => { var p = INT.bots[n], e = intMob(L, 'minecraft:zombie', Number(p.x) - 0.5 + dx, Y, Number(p.z) - 0.5, { PersistenceRequired: true, IsBaby: false }); e.setLastHurtByMob(p); e.setTarget(p); return e }
  var olha = n => { var p = INT.bots[n], v = Number(p.getHealth()); if (vida[n] !== undefined && v < vida[n] && doeu[n] === undefined) doeu[n] = agora(); vida[n] = v }
  var passos = [
    [0, () => {
      c.v.hora = L.getDayTime(); intDia(S, 0, 18000); intPlataforma(S, X, Y, Z, 20)
      var t = S.persistentData.getCompound('apoc_primeiro'); bots.forEach((n, i) => { intBot(S, n, X, Y, Z + i * 24 - 12); t.remove(String(INT.bots[n].uuid)); delete PEN.feito[String(INT.bots[n].uuid)]; INT.bots[n].invulnerableTime = 0 })
      penComeca = (s, p, e) => { rosnou[String(p.username)] = (rosnou[String(p.username)] || []).concat([agora()]); era(s, p, e) }
      c.ok('o som existe', Java.loadClass('net.minecraftforge.registries.ForgeRegistries').SOUND_EVENTS.containsKey(new (Java.loadClass('net.minecraft.resources.ResourceLocation'))(PEN_SOM)), PEN_SOM)
    }],
    // recém-chegado, o jogador é invulnerável por 60 ticks
    [80, () => { bots.forEach(n => olha(n)); solta('BotSusto1', 5) }]
  ]
  for (var i = 0; i < 160; i++) passos.push([0, () => olha('BotSusto1')])
  passos.push([0, () => {
    var r = rosnou.BotSusto1 || []
    c.igual('rosna uma vez', r.length, 1); c.ok('o golpe chega', doeu.BotSusto1 !== undefined)
    c.ok('e só um segundo depois ou mais', doeu.BotSusto1 - r[0] >= 20, (doeu.BotSusto1 - r[0]) + ' ticks')
    c.igual('o outro jogador ainda não teve o seu', (rosnou.BotSusto2 || []).length, 0)
    intLimpa(L, X, Y, Z, 30)
    // pelas costas: o golpe vem antes de qualquer aviso
    var p = INT.bots.BotSusto2, z = intMob(L, 'minecraft:zombie', X + 12, Y, Z, { NoAI: true }); vida.BotSusto2 = Number(p.getHealth())
    c.v.z = z; p.invulnerableTime = 0
    z.doHurtTarget(p)
    c.igual('o primeiro golpe, sem aviso, não tira vida', Number(p.getHealth()), vida.BotSusto2); c.igual('mas faz rosnar', (rosnou.BotSusto2 || []).length, 1)
  }])
  passos.push([25, () => {
    var p = INT.bots.BotSusto2; p.invulnerableTime = 0; c.v.z.doHurtTarget(p)
    c.ok('passado o segundo, dói', Number(p.getHealth()) < vida.BotSusto2, vida.BotSusto2 + ' -> ' + p.getHealth())
    c.v.z.discard(); intRenasce(S, 'BotSusto2')
  }])
  passos.push([80, () => { solta('BotSusto2', 4) }])
  passos.push([60, () => {
    c.igual('morrer não repete o aviso', (rosnou.BotSusto2 || []).length, 1)
    penComeca = era; intLimpa(L, X, Y, Z, 30); bots.forEach(n => intSai(S, n)); L.setDayTime(c.v.hora)
  }])
  return passos
})
