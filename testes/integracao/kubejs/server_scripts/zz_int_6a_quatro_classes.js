// Integração: Ex-Con, Carpenter, Electrician e Diner Cook (classes.js) com jogadores conectados. Cada bônus se mede com a classe e sem ela
// (Miner sem extras), nos mesmos blocos, golpes e comidas. Usa as funções de zz_int_69_desarme.js. Dentro de funções é var (Rhino).

const QCL = { PALE: 'doomsday_decoration:woodenpallets', ouve: false, metade: false, TIPOS: ['minecraft:on_fire', 'minecraft:in_fire', 'minecraft:lava', 'minecraft:hot_floor', 'minecraft:lightning_bolt', 'immersiveengineering:wire_shock', 'immersiveengineering:razor_shock',
  'immersiveengineering:tesla', 'createaddition:tesla_coil', 'securitycraft:electricity', 'securitycraft:taser', 'attributeslib:fire_damage', 'tfmg:blast_furnace'] }
// faz o que o Tree Harvester faz ao derrubar uma árvore: refaz a velocidade a partir da original e apaga o que outros puseram antes
Java.loadClass('net.minecraftforge.common.MinecraftForge').EVENT_BUS.addListener(Java.loadClass('net.minecraftforge.eventbus.api.EventPriority').NORMAL, false,
  Java.loadClass('net.minecraftforge.event.entity.player.PlayerEvent$BreakSpeed'), ev => { if (QCL.metade) { QCL.ouve = true; ev.setNewSpeed(ev.getOriginalSpeed() / 2) } })

function qclVira(p, classe) { clsGrava(p, classe, []); p.setHealth(p.getMaxHealth()) }
function qclAttr(p, id) { clsAplica(p); return Number(clsInst(p, id).getValue()) }
function qclCorte(p, c, i) { return Number(p.getDigSpeed(c.level.getBlock(DSM.x + i, DSM.y, DSM.z).getBlockState(), new INT_BlockPos(DSM.x + i, DSM.y, DSM.z))) }
// o dano que chega: a vida antes menos a de depois. Sem efeitos: peito ferido (Legendary Survival Overhaul) dá Vulnerability, que dobra todo dano
function qclDano(c, p, tipo, n) {
  c.server.runCommandSilent('effect clear ' + p.getUsername())
  p.setHealth(20); p.invulnerableTime = 0
  c.server.runCommandSilent('damage ' + p.getUsername() + ' ' + (n || 6) + ' ' + tipo)
  var d = 20 - Number(p.getHealth())
  p.setHealth(20); p.invulnerableTime = 0
  return Math.round(d * 1000) / 1000
}
function qclPerto(a, b, t) { return Math.abs(a - b) <= (t || 0.001) }
// desmonta n móveis de uma vez, sem esperar o trabalho: [soma do item, maior quantidade de uma vez, vezes ímpares]
function qclDesmonta(c, p, movel, item, n, posto) {
  var soma = 0, maior = 0, impar = 0, i, q
  for (i = 0; i < n; i++) {
    intLimpa(c.level, DSM.x, DSM.y, DSM.z, 4)
    c.level.getBlock(DSM.x, DSM.y, DSM.z).set('minecraft:air')
    dsmPoe(c, 0, movel)
    if (posto) regGuarda(c.server).putString('p' + regChave(c.level, DSM.x, DSM.y, DSM.z), String(p.getUuid()))
    global.DES.termina(p, c.level.getBlock(DSM.x, DSM.y, DSM.z), { player: p, level: c.level, x: DSM.x, y: DSM.y, z: DSM.z, id: movel, item: String(p.getMainHandItem().getId()), t: 20, n: 2, resto: global.DES.resto(movel), h: 'sierra', ruido: 'bajo', total: 20, leva: false })
    q = Number(dsmChao(c, 0)[item] || 0)
    soma += q; maior = Math.max(maior, q); impar += q % 2
  }
  intLimpa(c.level, DSM.x, DSM.y, DSM.z, 4)
  return [soma, maior, impar]
}
function qclBate(c, p, alvo) { alvo.setHealth(alvo.getMaxHealth()); alvo.invulnerableTime = 0; p.attack(alvo) }
function qclCome(p, item) { p.eat(p.level, Item.of(item)) }

intSuite('quatro_classes', c => {
  var passos = [
    [0, () => {
      intPlataforma(c.server, DSM.x + 40, DSM.y, DSM.z, 60)
      intDia(c.server, 1, 6000)
      c.v.a = intBot(c.server, 'BotQuatroA', DSM.x + 5, DSM.y, DSM.z + 6)
      c.v.b = intBot(c.server, 'BotQuatroB', DSM.x + 8, DSM.y, DSM.z + 6)
      ;[c.v.a, c.v.b].forEach(p => p.getInventory().clearContent())
      dsmPoe(c, 60, 'minecraft:oak_log'); dsmPoe(c, 61, 'minecraft:stone'); dsmPoe(c, 62, 'minecraft:oak_planks')
    }],
    // quem acaba de entrar fica 3 segundos sem levar dano
    [100, () => {
      var a = c.v.a, faltam = []
      global.CLASSES.CLASSES.forEach(k => k.kit.forEach(i => { if (Item.of(i[0]).isEmpty()) faltam.push(i[0]) }))
      c.igual('todo item inicial existe', faltam.join(','), '')
      // atributos: o valor com a classe contra o valor sem ela
      var mede = (classe, id, mao) => { dsmMao(a, mao || 'minecraft:air'); qclVira(a, 'miner'); a.doTick(); var antes = qclAttr(a, id); qclVira(a, classe); var depois = qclAttr(a, id); return [antes, depois] }
      var d = mede('ex_con', 'minecraft:generic.attack_damage', 'kubejs:crowbar'), k = mede('ex_con', 'minecraft:generic.knockback_resistance')
      c.ok('Ex-Con: +20% de dano corpo a corpo', qclPerto(d[1] / d[0], 1.2), d.join(' -> '))
      c.ok('Ex-Con: +15% contra empurrão', qclPerto(k[1] - k[0], 0.15), k.join(' -> '))
      qclVira(a, 'medic'); var r0 = qclAttr(a, 'forge:block_reach'); qclVira(a, 'electrician'); var r1 = qclAttr(a, 'forge:block_reach')
      c.ok('Electrician: +1 bloco de alcance', qclPerto(r1 - r0, 1), r0 + ' -> ' + r1)
      var v = mede('diner_cook', 'minecraft:generic.max_health'); c.ok('Diner Cook: +1 coração', qclPerto(v[1] - v[0], 2), v.join(' -> '))
      var m = mede('carpenter', 'minecraft:generic.attack_speed', 'minecraft:iron_axe'), e = mede('carpenter', 'minecraft:generic.attack_speed', 'minecraft:iron_sword')
      c.ok('Carpenter: +10% de velocidade com machado', qclPerto(m[1] / m[0], 1.1), m.join(' -> ')); c.ok('Carpenter: com espada, nada', qclPerto(e[1], e[0]), e.join(' -> '))
    }],
    [2, () => {
      var a = c.v.a, l = (classe, mao) => { qclVira(a, classe); dsmMao(a, mao); return [60, 62, 61].map(i => qclCorte(a, c, i)) }
      ;['minecraft:iron_axe', 'minecraft:air'].forEach(mao => {
        var sem = l('miner', mao), com = l('carpenter', mao)
        // o Miner cava 25% mais rápido: compara com quem não mexe nisso
        sem = l('athlete', mao)
        c.ok('Carpenter: +30% em tronco e tábua com ' + mao, qclPerto(com[0] / sem[0], 1.3) && qclPerto(com[1] / sem[1], 1.3), sem + ' -> ' + com)
        c.ok('Carpenter: pedra igual com ' + mao, qclPerto(com[2], sem[2]), sem[2] + ' -> ' + com[2])
      })
      QCL.metade = true
      var s = l('athlete', 'minecraft:iron_axe'), k = l('carpenter', 'minecraft:iron_axe')
      QCL.metade = false
      c.ok('Carpenter: o bônus fica mesmo quando outro mod refaz a velocidade (Tree Harvester)', QCL.ouve && qclPerto(k[0] / s[0], 1.3), s[0] + ' -> ' + k[0])
    }],
    [2, () => {
      var a = c.v.a, linhas = [], ruim = []
      QCL.TIPOS.forEach(t => {
        qclVira(a, 'athlete'); var sem = qclDano(c, a, t); qclVira(a, 'electrician'); var com = qclDano(c, a, t)
        linhas.push(t + ' ' + sem + ' -> ' + com); if (!(sem > 0) || !qclPerto(com / sem, 0.5, 0.01)) ruim.push(t)
      })
      c.igual('Electrician: metade de cada dano de choque e de fogo (' + linhas.join('; ') + ')', ruim.join(','), '')
      ;['minecraft:cactus', 'minecraft:mob_attack', 'tacz:bullet'].forEach(t => { qclVira(a, 'athlete'); var s = qclDano(c, a, t); qclVira(a, 'electrician'); var k = qclDano(c, a, t); c.ok('Electrician: ' + t + ' inteiro', s > 0 && qclPerto(s, k), s + ' -> ' + k) })
    }],
    [2, () => {
      var a = c.v.a
      // madeira: a mesa dá de 1 a 3 tábuas. Com o dobro toda conta é par
      qclVira(a, 'athlete'); dsmMao(a, 'minecraft:iron_axe'); var sem = qclDesmonta(c, a, 'doomsday_decoration:table', 'minecraft:oak_planks', 60)
      qclVira(a, 'carpenter'); dsmMao(a, 'minecraft:iron_axe'); var com = qclDesmonta(c, a, 'doomsday_decoration:table', 'minecraft:oak_planks', 60)
      c.ok('Carpenter: o dobro de tábuas em 60 mesas', com[2] == 0 && com[1] == 6 && com[0] >= 200 && com[0] <= 280 && sem[1] == 3 && sem[2] > 5, 'sem ' + sem + ', com ' + com)
      var posto = qclDesmonta(c, a, 'doomsday_decoration:table', 'minecraft:oak_planks', 60, true)
      c.ok('Carpenter: mesa posta por jogador rende o de sempre', posto[1] <= 3 && posto[2] > 5, String(posto))
      // o palé é o único móvel do mod que se fabrica: 4 tábuas e 4 pepitas. Posto na mão, ele devolve no máximo 3 tábuas e 3 pepitas também ao Carpenter
      var pt = qclDesmonta(c, a, QCL.PALE, 'minecraft:oak_planks', 60, true), pf = qclDesmonta(c, a, QCL.PALE, 'minecraft:iron_nugget', 60, true)
      c.ok('Carpenter: fabricar palé e desmontar não dá lucro', pt[1] >= 2 && pt[1] <= 3 && pf[1] >= 1 && pf[1] <= 3, 'tábuas ' + pt + ', pepitas ' + pf)
      dsmMao(a, 'minecraft:iron_axe'); dsmPoe(c, 0, 'doomsday_decoration:table'); dsmQuebra(c, a, 0)
      var g = dsmChao(c, 0); c.ok('Carpenter: ao quebrar, os paus saem em dobro', g['minecraft:stick'] == 2 || g['minecraft:stick'] == 4, JSON.stringify(g)); intLimpa(c.level, DSM.x, DSM.y, DSM.z, 5)
    }],
    [2, () => {
      var a = c.v.a
      qclVira(a, 'athlete'); dsmMao(a, 'tfmg:screwdriver'); var sem = qclDesmonta(c, a, 'doomsday_decoration:fridge_2', 'create:iron_sheet', 100)
      qclVira(a, 'electrician'); dsmMao(a, 'tfmg:screwdriver'); var com = qclDesmonta(c, a, 'doomsday_decoration:fridge_2', 'create:iron_sheet', 400)
      c.ok('Electrician: 20% mais chapas em 400 geladeiras', sem[0] == 100 && com[1] == 2 && com[0] >= 448 && com[0] <= 512, 'sem 1 cada, com ' + com[0] / 400)
      var posto = qclDesmonta(c, a, 'doomsday_decoration:fridge_2', 'create:iron_sheet', 100, true); c.igual('Electrician: geladeira posta por jogador rende o de sempre', posto[0], 100)
    }],
    // o ciclo de verdade: levar a mesa inteira, pôr no chão com a mão, desmontar, e tentar de novo com o resto
    [2, () => { var a = c.v.a; qclVira(a, 'carpenter'); a.getInventory().clearContent(); dsmPoe(c, 0, 'doomsday_decoration:table'); dsmMao(a, 'minecraft:iron_axe'); a.setShiftKeyDown(true); dsmClica(c, a, 0) }],
    [160, () => {
      var a = c.v.a, o; a.setShiftKeyDown(false); o = dsmCaiu(c, 0, a)
      c.igual('levar inteira dá a mesa e nada mais', JSON.stringify(Object.keys(o)) + Number(o['doomsday_decoration:table']).toFixed(0), '["doomsday_decoration:table"]1')
      intLimpa(c.level, DSM.x, DSM.y, DSM.z, 5); a.getInventory().clearContent(); dsmMao(a, 'doomsday_decoration:table'); dsmPerto(a, 0)
      a.gameMode.useItemOn(a, c.level, a.getMainHandItem(), INT_Mao.MAIN_HAND, new INT_Toque(new INT_Vec3(DSM.x + 0.5, DSM.y, DSM.z + 0.5), INT_Dir.UP, new INT_BlockPos(DSM.x, DSM.y - 1, DSM.z), false))
      c.igual('ele a pôs com a mão', dsmId(c, 0) + ' ' + regGuarda(c.server).contains('p' + regChave(c.level, DSM.x, DSM.y, DSM.z)), 'doomsday_decoration:table true')
      dsmMao(a, 'minecraft:iron_axe'); dsmClica(c, a, 0)
    }],
    [160, () => {
      var a = c.v.a, o = dsmCaiu(c, 0, a), t = Number(o['minecraft:oak_planks'] || 0)
      c.ok('levar, pôr e desmontar não dobra', dsmId(c, 0) == 'apocalypse:wrecked_table' && t >= 1 && t <= 3, dsmId(c, 0) + ' ' + JSON.stringify(o))
      intLimpa(c.level, DSM.x, DSM.y, DSM.z, 5); a.getInventory().clearContent(); dsmMao(a, 'minecraft:iron_axe'); dsmClica(c, a, 0); dsmQuebra(c, a, 0)
    }],
    [5, () => {
      c.igual('e o resto não dá nada', JSON.stringify(dsmChao(c, 0)), '{}')
      // o que se fabrica: nenhum móvel que dê material pode sair de uma receita mais barata
      var fab = {}, J = c.server.getRecipeManager().getRecipes().iterator(), r, id
      while (J.hasNext()) { r = J.next(); try { id = String(r.getResultItem(c.server.registryAccess()).getId()); if (global.DES_MUEBLE[id]) fab[id] = 1 } catch (e) {} }
      // o palé custa mais do que devolve (acima e desmonte_sem_lucro.test.js); os do Minecraft contam como postos
      c.igual('só o palé, dos móveis do mod, tem receita', Object.keys(fab).filter(i => i.indexOf('minecraft:') != 0).join(','), QCL.PALE)
      console.info('[SELFTEST] móveis com receita: ' + Object.keys(fab).join(', '))
      // mesa de reciclagem do Apotheosis: não aceita os móveis nem o que eles largam, e a conta dela não olha quem usa
      var S = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.affix.salvaging.SalvagingMenu'), aceita = []
      Object.keys(global.DES_MUEBLE).filter(i => !Item.of(i).isEmpty()).concat(global.CLASSES.MADEIRAS, global.CLASSES.PECAS).concat(['ex_con', 'carpenter', 'electrician', 'diner_cook'].map(k => global.CLASSES.classe(k).kit.map(q => q[0])).reduce((x, y) => x.concat(y), []))
        .forEach(i => { if (S.findMatch(c.level, Item.of(i)) != null) aceita.push(i) })
      c.igual('a mesa de reciclagem não aceita móveis, material deles nem itens iniciais', aceita.join(','), '')
    }],
    // afixo que quebra em área: cada móvel ao lado é desfeito uma vez, com o resto no lugar
    [2, () => {
      var a = c.v.a; qclVira(a, 'carpenter'); a.getInventory().clearContent(); dsmMao(a, 'minecraft:iron_axe'); a.setPositionAndRotation(DSM.x + 20.5, DSM.y, DSM.z + 2.5, 180, 20)
      ;[19, 20, 21].forEach(i => dsmPoe(c, i, 'doomsday_decoration:table'))
      Java.loadClass('dev.shadowsoffire.apotheosis.adventure.affix.effect.RadialAffix').breakBlockRadius(a, new INT_BlockPos(DSM.x + 20, DSM.y, DSM.z), 3, 1, 0, 0, 50)
    }],
    [3, () => {
      var ids = [19, 20, 21].map(i => dsmId(c, i)), o = intItensNoChao(c.level, DSM.x + 20, DSM.y, DSM.z, 4)
      c.ok('afixo em área: nenhum móvel cai inteiro nem rende mais que o golpe em dobro', !o['doomsday_decoration:table'] && !o['minecraft:oak_planks'] && Number(o['minecraft:stick'] || 0) <= 12, ids + ' ' + JSON.stringify(o))
      intLimpa(c.level, DSM.x + 20, DSM.y, DSM.z, 6); c.v.a.getInventory().clearContent()
      c.v.boneco = intMob(c.level, 'minecraft:iron_golem', DSM.x + 40, DSM.y, DSM.z, { NoAI: true, PersistenceRequired: true })
      c.v.gasto = {}
    }]
  ]
  // desgaste: 300 golpes, um por tick, com a arma na mão
  ;['ex_con', 'athlete'].forEach(k => {
    passos.push([3, () => { qclVira(c.v.a, k); intLeva(c.v.a, DSM.x + 40, DSM.y, DSM.z + 2); dsmMao(c.v.a, 'minecraft:diamond_sword') }])
    passos.push([3, () => { c.v.gasto[k] = -Number(c.v.a.getMainHandItem().getDamageValue()) }])
    for (var n = 0; n < 300; n++) passos.push([1, () => qclBate(c, c.v.a, c.v.boneco)])
    passos.push([3, () => { c.v.gasto[k] += Number(c.v.a.getMainHandItem().getDamageValue()) }])
  })
  passos.push([2, () => {
    var g = c.v.gasto; c.ok('Ex-Con: a arma gasta 25% menos em 300 golpes', g.athlete == 300 && g.ex_con >= 195 && g.ex_con <= 255, 'sem ' + g.athlete + ', com ' + g.ex_con)
    // o mesmo Ex-Con cortando madeira gasta o de sempre
    var a = c.v.a; qclVira(a, 'ex_con'); dsmMao(a, 'minecraft:diamond_axe'); c.v.corta = 0
  }])
  for (var t = 0; t < 40; t++) passos.push([1, () => { dsmPoe(c, 60, 'minecraft:oak_planks'); intLeva(c.v.a, DSM.x + 60, DSM.y, DSM.z + 3); c.v.a.gameMode.destroyBlock(new INT_BlockPos(DSM.x + 60, DSM.y, DSM.z)) }])
  passos.push([3, () => {
    var a = c.v.a; c.igual('Ex-Con: cortar 40 tábuas gasta 40', a.getMainHandItem().getDamageValue(), 40); c.v.boneco.discard(); a.getInventory().clearContent()
    c.v.come = {}
  }])
  // dez pães, um de cada vez, com a barra em 6. Começa cheia: depois de tantos golpes ela chega quase vazia, e subir até 6 também contaria como comida
  ;['diner_cook', 'athlete'].forEach(k => {
    passos.push([2, () => { c.v.a.getFoodData().setFoodLevel(20); qclVira(c.v.a, k); c.v.come[k] = 0; c.v.come[k + '_cada'] = [] }])
    for (var n = 0; n < 10; n++) {
      passos.push([2, () => { var f = c.v.a.getFoodData(); f.setFoodLevel(6); f.setSaturation(0); f.setExhaustion(0) }])
      passos.push([2, () => qclCome(c.v.a, 'minecraft:bread')])
      passos.push([2, () => { var q = Number(c.v.a.getFoodData().getFoodLevel()) - 6; c.v.come[k] += q; c.v.come[k + '_cada'].push(q) }])
    }
  })
  passos.push([2, () => {
    c.ok('Diner Cook: dez pães enchem 60 em vez de 50', c.v.come.diner_cook == 60 && c.v.come.athlete == 50, 'com ' + c.v.come.diner_cook + ' (' + c.v.come.diner_cook_cada + '), sem ' + c.v.come.athlete)
    c.v.sede = {}
  }])
  ;['diner_cook', 'athlete'].forEach(k => {
    passos.push([2, () => { qclVira(c.v.a, k); clsJ().Sede.getThirstCapability(c.v.a).setExhaustion(0) }])
    passos.push([3, () => { var s = clsJ().Sede.getThirstCapability(c.v.a); s.setExhaustion(Number(s.getThirstExhaustion()) + 2) }])
    passos.push([2, () => { c.v.sede[k] = Number(clsJ().Sede.getThirstCapability(c.v.a).getThirstExhaustion()) }])
  })
  // fome e sede em passos pequenos, como no jogo: o arredondamento do cansaço não pode virar economia
  var QP = [['diner_cook', []], ['athlete', ['camel', 'light_eater']], ['athlete', []]]
  QP.forEach((q, i) => {
    passos.push([2, () => { clsGrava(c.v.a, q[0], q[1]); c.v.a.getFoodData().setExhaustion(0); clsJ().Sede.getThirstCapability(c.v.a).setExhaustion(0) }])
    for (var n = 0; n < 40; n++) passos.push([3, () => { var s = clsJ().Sede.getThirstCapability(c.v.a), f = c.v.a.getFoodData(); s.setExhaustion(Number(s.getThirstExhaustion()) + 0.07); f.setExhaustion(Number(f.getExhaustionLevel()) + 0.07) }])
    passos.push([3, () => { c.v.pouco = c.v.pouco || []; c.v.pouco[i] = [Number(clsJ().Sede.getThirstCapability(c.v.a).getThirstExhaustion()), Number(c.v.a.getFoodData().getExhaustionLevel())] }])
  })
  passos.push([2, () => {
    var k = c.v.pouco, diz = JSON.stringify(k)
    c.ok('Diner Cook: 20% menos sede também aos poucos', qclPerto(k[0][0] / k[2][0], 0.8, 0.03), diz)
    c.ok('Camel: 20% menos sede aos poucos', qclPerto(k[1][0] / k[2][0], 0.8, 0.03), diz)
    c.ok('Light Eater: 20% menos fome aos poucos', qclPerto(k[1][1] / k[2][1], 0.8, 0.03), diz)
  }])
  // tiros de verdade num golem parado: o bônus do Ex-Con e do Brawler não chega às balas; a poção de força e as gemas chegam iguais
  passos.push([2, () => {
    ITC.Op = Java.loadClass('com.tacz.guns.api.entity.IGunOperator'); ITC.Gun = Java.loadClass('com.tacz.guns.api.item.IGun')
    var a = c.v.a; a.getInventory().clearContent(); clsInst(a, 'attributeslib:crit_chance').setBaseValue(-10); a.setGameMode('creative')
    dsmMao(a, 'minecraft:air'); a.setItemSlot(ITC.Mao.MAINHAND, Item.of('tacz:modern_kinetic_gun', '{GunId:"tacz:glock_17",GunCurrentAmmoCount:17,HasBulletInBarrel:1b,GunFireMode:"SEMI"}'))
    intLeva(a, DSM.x + 40, DSM.y, DSM.z - 4); ITC.Op.fromLivingEntity(a).draw(() => c.v.a.getMainHandItem())
    c.v.golem = intMob(c.level, 'minecraft:iron_golem', DSM.x + 40, DSM.y, DSM.z, { NoAI: true, PersistenceRequired: true, Silent: true }); c.v.golem.getAttribute(ITC.At.MAX_HEALTH).setBaseValue(1000); c.v.bala = {}
  }])
  passos.push([50, () => { ITC.Op.fromLivingEntity(c.v.a).aim(true) }])
  ;[['athlete', []], ['ex_con', []], ['athlete', ['brawler']], ['ex_con', ['brawler']]].forEach(q => ['nada', 'forca', 'soma', 'vezes'].forEach(o => {
    var nome = q[0] + (q[1].length ? '+brawler' : '') + ' ' + o
    passos.push([6, () => {
      var a = c.v.a, D = Java.loadClass('net.minecraft.world.entity.ai.attributes.AttributeModifier'), g = clsInst(a, 'gunsmithlib:bullet_damage'), u = clsJ().UUID.fromString('00000000-0000-4000-8000-0000000000aa')
      clsGrava(a, q[0], q[1]); clsAplica(a); g.removeModifier(u); c.server.runCommandSilent('effect clear BotQuatroA'); if (o == 'forca') c.server.runCommandSilent('effect give BotQuatroA minecraft:strength 60 0 true')
      if (o == 'soma') g.addTransientModifier(new D(u, 'prova', 4, clsJ().Op.ADDITION)); if (o == 'vezes') g.addTransientModifier(new D(u, 'prova', 0.5, clsJ().Op.MULTIPLY_TOTAL))
    }])
    passos.push([2, () => { var g = c.v.golem; g.setHealth(g.getMaxHealth()); c.v.antes = Number(g.getHealth()); c.v.saiu = itcTira(c.v.a, g, 1) }])
    passos.push([5, () => { c.v.bala[nome] = Math.round((c.v.antes - Number(c.v.golem.getHealth())) * 1000) / 1000; if (o == 'vezes') clsInst(c.v.a, 'gunsmithlib:bullet_damage').removeModifier(clsJ().UUID.fromString('00000000-0000-4000-8000-0000000000aa')) }])
  }))
  passos.push([2, () => {
    var b = c.v.bala, diz = JSON.stringify(b), n = b['athlete nada']
    c.ok('a força, a gema que soma e a que multiplica aumentam a bala', n > 0 && b['athlete forca'] > n + 1 && b['athlete soma'] > n + 1 && qclPerto(b['athlete vezes'] / n, 1.5, 0.02), diz)
    ;['ex_con', 'athlete+brawler', 'ex_con+brawler'].forEach(k => c.ok(k + ': a bala dói o mesmo que sem o bônus, com e sem poção e gemas', ['nada', 'forca', 'soma', 'vezes'].every(o => b[k + ' ' + o] > 0 && qclPerto(b[k + ' ' + o], b['athlete ' + o], 0.02)), diz))
    var a = c.v.a; c.v.golem.discard(); c.server.runCommandSilent('effect clear BotQuatroA'); a.setGameMode('survival'); clsInst(a, 'attributeslib:crit_chance').setBaseValue(0.05); a.getInventory().clearContent()
    // e com a mão ele continua batendo 20% e 15% mais
    clsGrava(a, 'athlete', []); clsAplica(a); var s = Number(clsInst(a, 'minecraft:generic.attack_damage').getValue()); clsGrava(a, 'ex_con', ['brawler']); clsAplica(a)
    c.ok('corpo a corpo: os dois bônus continuam', qclPerto(Number(clsInst(a, 'minecraft:generic.attack_damage').getValue()) / s, 1.38, 0.001), s)
  }])
  passos.push([2, () => {
    c.ok('Diner Cook: 20% menos sede', qclPerto(c.v.sede.diner_cook / c.v.sede.athlete, 0.8, 0.02), 'sem ' + c.v.sede.athlete + ', com ' + c.v.sede.diner_cook)
    // dois jogadores de classes diferentes, ao mesmo tempo
    qclVira(c.v.a, 'diner_cook'); qclVira(c.v.b, 'electrician')
  }])
  passos.push([60, () => {
    var a = c.v.a, b = c.v.b
    c.igual('dois jogadores: cada um só com o seu', [Number(a.getMaxHealth()), Number(b.getMaxHealth()), Number(clsInst(b, 'forge:block_reach').getValue()) - Number(clsInst(a, 'forge:block_reach').getValue())].join(' '), '22 20 1')
    c.igual('dois jogadores: o fogo só dói menos no Electrician', qclDano(c, a, 'minecraft:on_fire') + ' ' + qclDano(c, b, 'minecraft:on_fire'), '6 3')
    c.v.a = intRenasce(c.server, 'BotQuatroA'); c.v.b = intRenasce(c.server, 'BotQuatroB')
  }])
  passos.push([100, () => {
    c.igual('morrer e renascer: os bônus voltam', [clsClasse(c.v.a), Number(c.v.a.getMaxHealth()), clsClasse(c.v.b), qclDano(c, c.v.b, 'minecraft:on_fire')].join(' '), 'diner_cook 22 electrician 3')
    qclVira(c.v.a, 'ex_con'); qclVira(c.v.b, 'carpenter'); intSai(c.server, 'BotQuatroA'); intSai(c.server, 'BotQuatroB')
  }])
  passos.push([20, () => { c.v.a = intBot(c.server, 'BotQuatroA', DSM.x + 5, DSM.y, DSM.z + 6); c.v.b = intBot(c.server, 'BotQuatroB', DSM.x + 8, DSM.y, DSM.z + 6) }])
  passos.push([60, () => {
    var a = c.v.a, b = c.v.b; dsmMao(b, 'minecraft:iron_axe'); clsAplica(b)
    c.igual('sair e entrar: a classe continua', clsClasse(a) + ' ' + clsClasse(b), 'ex_con carpenter')
    c.ok('sair e entrar: e os bônus também', qclPerto(Number(clsInst(a, 'minecraft:generic.knockback_resistance').getValue()), 0.15) && clsInst(b, 'minecraft:generic.attack_speed').getModifier(clsUuid(15)) != null, clsInst(a, 'minecraft:generic.knockback_resistance').getValue())
    c.igual('nenhum erro das classes no registro', Object.keys(CLS.erros).join(','), '')
    intSai(c.server, 'BotQuatroA'); intSai(c.server, 'BotQuatroB')
  }])
  return passos
})
