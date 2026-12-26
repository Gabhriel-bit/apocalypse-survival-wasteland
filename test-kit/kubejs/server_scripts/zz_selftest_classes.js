// SÓ NO SERVIDOR DE TESTE: autoteste das classes do jogador (docs/CLASSES.md).
//   /kubejs custom_command apoc_selftest_classes
// Usa jogadores falsos (stFake, zz_selftest.js) e as funções de server_scripts/classes*.js. O que precisa de jogador
// de verdade (telas, balas, reconexão) é testado no cliente.
// Dentro de funções é var (Rhino).

const STC_ForgeBus = Java.loadClass('net.minecraftforge.common.MinecraftForge').EVENT_BUS

function stcNovo(server, classe, extras, comprados) {
  var f = stFake(server)
  f.setPos(0.5, 200, 0.5)
  f.persistentData.remove('apoc_classes')
  if (comprados) clsDados(f).putInt('comprados', comprados)
  if (classe) clsGrava(f, classe, extras || [])
  else { clsCarrega(f); clsAplica(f) }
  return f
}

function stcValor(f, id) { var i = clsInst(f, id); return i == null ? NaN : Number(i.getValue()) }
function stcPerto(a, b, tol) { return Math.abs(a - b) <= (tol || 1e-6) }

function stcAtributos(server) {
  var f = stcNovo(server)
  // bases que os mods só põem com o jogador no mundo ou com a arma na mão
  clsInst(f, 'hordes:infection_resistance').setBaseValue(0.25)
  clsInst(f, 'gunsmithlib:headshot_multiplier').setBaseValue(2)
  var testa = (nome, liga, linhas) => {
    linhas.forEach(l => {
      clsDados(f).putString('classe', ''); clsDados(f).putString('extras', ''); clsCarrega(f); clsAplica(f)
      var antes = stcValor(f, l[1])
      liga()
      clsAplica(f); clsAplica(f); clsAplica(f)
      var depois = stcValor(f, l[1])
      var base = Number(clsInst(f, l[1]).getBaseValue())
      var espera = l[2] == 'soma' ? antes + l[3] : antes * (1 + l[3])
      stCheck('classes: ' + nome + ' ' + l[1] + ' ' + antes + ' -> ' + depois, stcPerto(depois, espera, 1e-4), 'esperado ' + espera + ' base ' + base)
      clsDados(f).putString('classe', ''); clsDados(f).putString('extras', ''); clsCarrega(f); clsAplica(f)
      stCheck('classes: ' + nome + ' ' + l[1] + ' volta ao normal', stcPerto(stcValor(f, l[1]), antes))
    })
  }
  global.CLASSES.CLASSES.forEach(c => testa(c.nome, () => clsGrava(f, c.id, []), c.attrs))
  global.CLASSES.EXTRAS.forEach(x => testa(x.nome, () => clsGrava(f, 'athlete', [x.id]), x.attrs))
  // 100 trocas seguidas não deixam resto
  for (var i = 0; i < 100; i++) clsGrava(f, global.CLASSES.CLASSES[i % 5].id, [global.CLASSES.EXTRAS[i % 15].id])
  clsGrava(f, 'medic', ['lucky'])
  stCheck('classes: 100 trocas não acumulam', stcPerto(stcValor(f, 'minecraft:generic.max_health'), 24) && stcPerto(stcValor(f, 'minecraft:generic.luck'), 1) &&
    stcPerto(stcValor(f, 'minecraft:generic.armor'), 0), stcValor(f, 'minecraft:generic.max_health') + ' ' + stcValor(f, 'minecraft:generic.luck'))
  tierAplica(f, 3)
  stCheck('classes: Lucky soma com a sorte do tier 3 (4 + 1)', stcPerto(stcValor(f, 'minecraft:generic.luck'), 5), stcValor(f, 'minecraft:generic.luck'))
  // vida acima de 20 sobrevive a salvar e carregar
  f.setHealth(24)
  var nbt = f.nbt
  var g = stFake(server)
  g.nbt = nbt.copy()   // sem a cópia os dois dividem o mesmo persistentData
  stCheck('classes: Medic com 24 de vida salva e carrega', stcPerto(Number(g.getHealth()), 24) && stcPerto(Number(g.getMaxHealth()), 24), g.getHealth() + '/' + g.getMaxHealth())
}

function stcValidacao(server) {
  var T = (nome, c, x, total, tudo, ok) => stCheck('classes: validação ' + nome, (clsInvalida(c, x, total, tudo) == null) == ok, clsInvalida(c, x, total, tudo))
  T('3 de 1 ponto', 'miner', ['lucky', 'camel', 'brawler'], 3, true, true)
  T('2 + 1', 'miner', ['evasive', 'camel'], 3, true, true)
  T('duas de 2 pontos', 'miner', ['evasive', 'bloodthirst'], 3, true, false)
  T('sobrou ponto na criação', 'miner', ['evasive'], 3, true, false)
  T('nenhum extra na criação', 'miner', [], 3, true, false)
  T('repetido', 'miner', ['lucky', 'lucky', 'lucky'], 3, true, false)
  T('extra inventado', 'miner', ['lucky', 'camel', 'xyz'], 3, true, false)
  T('classe inventada', 'god', ['lucky', 'camel', 'brawler'], 3, true, false)
  T('troca com ponto sobrando', 'miner', ['evasive'], 6, false, true)
  T('todos os 15 com 19 pontos', 'miner', global.CLASSES.EXTRAS.map(x => x.id), 19, true, true)
  T('todos os 15 com 18 pontos', 'miner', global.CLASSES.EXTRAS.map(x => x.id), 18, false, false)
  stCheck('classes: a lista custa 19 e permite 16 compras', global.CLASSES.custoTotal == 19 && global.CLASSES.maxCompras == 16, global.CLASSES.custoTotal)
  var f = stcNovo(server)
  stCheck('classes: escolha inválida não grava nada', clsEscolhe(f, 'miner', ['evasive', 'bloodthirst']) != null && clsClasse(f) == '' && f.getInventory().isEmpty())
  stCheck('classes: escolha válida', clsEscolhe(f, 'miner', ['evasive', 'camel']) == null && clsClasse(f) == 'miner')
  stCheck('classes: segunda escolha é recusada', clsEscolhe(f, 'medic', ['evasive', 'camel']) != null && clsClasse(f) == 'miner')
  stCheck('classes: gastar sem ponto livre é recusado', clsGasta(f, 'lucky') != null && clsExtras(f).length == 2)
  clsDados(f).putInt('comprados', 1)
  stCheck('classes: gastar o ponto comprado', clsLivres(f) == 1 && clsGasta(f, 'bloodthirst') != null && clsGasta(f, 'camel') != null && clsGasta(f, 'lucky') == null && clsLivres(f) == 0)
}

function stcKits(server) {
  global.CLASSES.CLASSES.forEach(c => {
    var f = stcNovo(server)
    clsEscolhe(f, c.id, ['lucky', 'camel', 'brawler'])
    var inv = f.getInventory(), tem = {}
    for (var i = 0; i < inv.getContainerSize(); i++) {
      var s = inv.getItem(i)
      if (!s.isEmpty()) tem[String(s.getId())] = (tem[String(s.getId())] || 0) + Number(s.getCount())
    }
    var ok = Object.keys(tem).length == c.kit.length && c.kit.every(k => tem[k[0]] == k[1])
    stCheck('classes: itens de ' + c.nome, ok, JSON.stringify(tem))
    clsDados(f).putString('classe', '')
    inv.clearContent()
    clsEscolhe(f, c.id, ['lucky', 'camel', 'brawler'])
    stCheck('classes: itens de ' + c.nome + ' só uma vez', inv.isEmpty())
  })
}

function stcEventos(server) {
  var Queda = Java.loadClass('net.minecraftforge.event.entity.living.LivingFallEvent')
  var Xp = Java.loadClass('net.minecraftforge.event.entity.living.LivingExperienceDropEvent')
  var level = server.overworld()
  var queda = f => { var e = new Queda(f, 20, 1); STC_ForgeBus.post(e); return Number(e.getDamageMultiplier()) }
  stCheck('classes: queda do Athlete pela metade', stcPerto(queda(stcNovo(server, 'athlete')), 0.5))
  stCheck('classes: queda das outras classes normal', stcPerto(queda(stcNovo(server, 'miner')), 1))
  var z = level.createEntity('minecraft:zombie')
  var soma = (classe, xp, n) => {
    var f = stcNovo(server, classe), t = 0
    for (var i = 0; i < n; i++) { var e = new Xp(z, f, xp); STC_ForgeBus.post(e); t += Number(e.getDroppedExperience()) }
    return t
  }
  var a = soma('scavenger', 5, 100), b = soma('miner', 5, 100), c = soma('scavenger', 7, 100)
  stCheck('classes: 100 zumbis de 5 XP dão 550 ao Scavenger e 500 aos outros', Math.abs(a - 550) <= 1 && b == 500, a + ' ' + b)
  stCheck('classes: 100 mobs de 7 XP dão 770 ao Scavenger', Math.abs(c - 770) <= 1, c)
}

function stcEconomia(server) {
  var gasto = extra => {
    var f = stcNovo(server, 'athlete', extra ? [extra] : [])
    var m = clsMemDe(f), food = f.getFoodData(), pontos = 0
    for (var i = 0; i < 20000; i++) {
      food.addExhaustion(0.1 + (i % 7) * 0.05)
      if (Number(food.getExhaustionLevel()) > 4) { food.setExhaustion(food.getExhaustionLevel() - 4); pontos++ }
      if (extra) clsFome(f, m)
    }
    return pontos
  }
  var g0 = gasto(null), g1 = gasto('light_eater')
  stCheck('classes: Light Eater gasta 20% menos fome', stcPerto(g1 / g0, 0.8, 0.005), g1 + '/' + g0)
  var sede = extra => {
    var f = stcNovo(server, 'athlete', extra ? [extra] : [])
    var m = clsMemDe(f), s = clsJ().Sede.getThirstCapability(f), pontos = 0
    for (var i = 0; i < 20000; i++) {
      s.addThirstExhaustion(0.1 + (i % 5) * 0.06)
      if (Number(s.getThirstExhaustion()) > 4) { s.addThirstExhaustion(-4); pontos++ }
      if (extra) clsSede(f, m)
    }
    return pontos
  }
  var s0 = sede(null), s1 = sede('camel')
  stCheck('classes: Camel gasta 20% menos sede', stcPerto(s1 / s0, 0.8, 0.005), s1 + '/' + s0)
  var desgaste = item => {
    var f = stcNovo(server, 'athlete', ['caretaker'])
    var m = clsMemDe(f), total = 0
    f.setMainHandItem(Item.of(item))
    clsDesgaste(f, m)
    for (var i = 0; i < 8000; i++) {
      var s = f.getMainHandItem(), antes = Number(s.getDamageValue())
      s.setDamageValue(antes + 1)
      clsDesgaste(f, m)
      total += Number(s.getDamageValue()) - antes
      if (Number(s.getDamageValue()) > 100) { s.setDamageValue(0); clsDesgaste(f, m) }
    }
    return total / 8000
  }
  var d = desgaste('minecraft:iron_pickaxe')
  stCheck('classes: Caretaker gasta 25% menos', stcPerto(d, 0.75, 0.025), d)
  var f = stcNovo(server, 'athlete', ['caretaker']), m = clsMemDe(f)
  var a = Item.of('minecraft:iron_sword'), b = Item.of('minecraft:iron_sword')
  b.setDamageValue(50)
  var mudou = false
  for (var i = 0; i < 200; i++) { f.setMainHandItem(i % 2 ? b : a); clsDesgaste(f, m) }
  stCheck('classes: Caretaker não conserta ao trocar de item', a.getDamageValue() == 0 && b.getDamageValue() == 50, a.getDamageValue() + ' ' + b.getDamageValue())
}

function stcRuido(server) {
  var R = clsJ().Ruido, K = Java.loadClass('com.kasper.mobsenses.NoiseModel$Kind')
  var f = stcNovo(server, 'athlete', ['quiet_steps']), m = clsMemDe(f)
  var outro = Java.loadClass('java.util.UUID').fromString('5b1d7c2e-0000-4000-8000-00000000b231')
  var mundo = String(f.level.getDimension())
  var c = R.coalescer()
  c.drainWorld(mundo)
  c.record(mundo, K.GUNSHOT, 'teste:meu', 0, 64, 0, 40, f.getUuid())
  c.record(mundo, K.GUNSHOT, 'teste:outro', 100, 64, 0, 40, outro)
  c.record(mundo, K.GUNSHOT, 'teste:mundo', 200, 64, 0, 40, null)
  clsRuido(f, m)
  var l = c.drainWorld(mundo), r = {}
  for (var i = 0; i < l.size(); i++) r[String(l.get(i).eventId())] = Number(l.get(i).range())
  stCheck('classes: Quiet Steps só reduz o próprio barulho (32, 40, 40)', stcPerto(r['teste:meu'], 32) && r['teste:outro'] == 40 && r['teste:mundo'] == 40, JSON.stringify(r))
  var arma = Item.of('tacz:modern_kinetic_gun', 1).withNBT('{GunId:"tacz:glock_17",GunFireMode:"SEMI",GunCurrentAmmoCount:7}')
  f.setMainHandItem(arma)
  var chave = clsJ().Ouvido.itemId(arma) + ' ' + clsJ().Ouvido.itemTagSummary(arma)
  var alto = Number(R.settings().gunRangeFor(chave, false)), baixo = Number(R.settings().gunRangeFor(chave, true))
  m.tiro = 3
  clsRuido(f, m)
  var alto2 = Number(R.settings().gunRangeFor(chave, false)), baixo2 = Number(R.settings().gunRangeFor(chave, true))
  stCheck('classes: Quiet Steps reduz o tiro (' + alto + ' -> ' + alto2 + ', silenciado ' + baixo + ' -> ' + baixo2 + ')', stcPerto(alto2, alto * 0.8, 1e-3) && stcPerto(baixo2, baixo * 0.8, 1e-3))
  clsRuido(f, m)
  stCheck('classes: dois tiros da mesma arma no tick não somam a redução', stcPerto(R.settings().gunRangeFor(chave, false), alto * 0.8, 1e-3))
  clsSoltaTiros(-2)   // tick seguinte, com o jogador já fora
  stCheck('classes: o alcance do tiro volta ao normal', Number(R.settings().gunRangeFor(chave, false)) == alto && Number(R.settings().gunRanges().size()) == 0 || Number(R.settings().gunRangeFor(chave, false)) == alto, R.settings().gunRangeFor(chave, false))
}

// itens caídos perto de (0, 200, 0): { id: quantidade } e limpa
function stcCaidos(level) {
  var tem = {}
  level.getEntities().forEach(e => {
    if (String(e.type) != 'minecraft:item' || Math.abs(e.getY() - 200) > 12) return
    var s = e.getItem()
    tem[String(s.getId())] = (tem[String(s.getId())] || 0) + Number(s.getCount())
    e.discard()
  })
  return tem
}

// O jogador falso não pode matar (o FTB Quests pede uma equipe de verdade): o evento de drops é postado à mão
function stcDrops(server) {
  var level = server.overworld()
  var Drops = Java.loadClass('net.minecraftforge.event.entity.living.LivingDropsEvent')
  var Caido = Java.loadClass('net.minecraft.world.entity.item.ItemEntity'), Lista = Java.loadClass('java.util.ArrayList')
  var solta = (marca, itens, segura) => {
    stcCaidos(level)
    var z = level.createEntity('minecraft:zombie')
    z.setPos(0.5, 200, 0.5)
    if (segura) z.setMainHandItem(Item.of(segura, 10))
    global.CLS_DOBRO = false
    if (marca) clsMarcaDobro(z)
    var l = new Lista()
    itens.forEach(i => l.add(new Caido(level, 0.5, 200, 0.5, Item.of(i[0], i[1]))))
    STC_ForgeBus.post(new Drops(z, z.damageSources().generic(), l, 0, true))
    return stcCaidos(level)
  }
  var itens = [['minecraft:rotten_flesh', 2], ['minecraft:iron_ingot', 1], ['minecraft:iron_sword', 1]]
  var nada = solta(false, itens), dobro = solta(true, itens), mao = solta(true, [['minecraft:diamond', 10], ['minecraft:rotten_flesh', 1]], 'minecraft:diamond')
  stCheck('classes: sem sorteio nada a mais cai', Object.keys(nada).length == 0, JSON.stringify(nada))
  stCheck('classes: o dobro repete os drops empilháveis', dobro['minecraft:rotten_flesh'] == 2 && dobro['minecraft:iron_ingot'] == 1 && !dobro['minecraft:iron_sword'], JSON.stringify(dobro))
  stCheck('classes: o item na mão do zumbi não dobra', !mao['minecraft:diamond'] && mao['minecraft:rotten_flesh'] == 1, JSON.stringify(mao))
  stCheck('classes: o sorteio vale para uma morte só', global.CLS_DOBRO === false)
  var id = t => clsPodeDobrar(level.createEntity(t))
  stCheck('classes: chefes e zumbis de jogador não dobram', id('minecraft:zombie') && id('mutantszombies:crawler') && !id('rottencreatures:immortal') &&
    !id('mutantmonsters:mutant_zombie') && !id('hordes:zombie_player') && !id('minecraft:cow'))
}

function stcMinerio(server) {
  var level = server.overworld()
  var b = level.getBlock(0, 205, 0)
  var pick = (bloco, item) => {
    var f = stcNovo(server, 'miner')
    f.setMainHandItem(typeof item == 'string' ? Item.of(item) : item)
    b.set(bloco)
    var s = clsMinerio(f, b)
    b.set('minecraft:air')
    return s == null ? null : String(s.getId()) + ' ' + s.getCount()
  }
  var ferro = pick('minecraft:iron_ore', 'minecraft:iron_pickaxe'), redstone = pick('minecraft:redstone_ore', 'minecraft:iron_pickaxe')
  var toque = pick('minecraft:iron_ore', Item.of('minecraft:iron_pickaxe').withNBT('{Enchantments:[{id:"minecraft:silk_touch",lvl:1s}]}'))
  stCheck('classes: minério extra (ferro, redstone)', ferro == 'minecraft:raw_iron 1' && redstone == 'minecraft:redstone 1', ferro + ' ' + redstone)
  stCheck('classes: sem extra com toque suave, sem a picareta certa e em pedra', toque == null && pick('minecraft:diamond_ore', 'minecraft:stone_pickaxe') == null &&
    pick('minecraft:stone', 'minecraft:iron_pickaxe') == null, toque)
}

function stcBau(server) {
  var f = stcNovo(server, 'scavenger')
  var achou = 0
  for (var i = 0; i < 30; i++) {
    var s = clsRolaTabela(f, 'minecraft:chests/simple_dungeon')
    if (s != null && !s.isEmpty() && s.getCount() == 1) achou++
  }
  stCheck('classes: item extra sai da tabela do baú, 1 unidade', achou == 30, achou)
  stCheck('classes: Lootr responde se o jogador já abriu o baú', clsJ().Lootr.isScored(f.getUuid(), f.getUuid()) == false)
}

// ---------- depósito e compra ----------
function stcRoda(server) {
  stOk = 0; stFalha = 0; stLinhas = []
  stTenta('classes: atributos', () => stcAtributos(server))
  stTenta('classes: validação', () => stcValidacao(server))
  stTenta('classes: itens iniciais', () => stcKits(server))
  stTenta('classes: eventos', () => stcEventos(server))
  stTenta('classes: fome, sede e desgaste', () => stcEconomia(server))
  stTenta('classes: ruído', () => stcRuido(server))
  stTenta('classes: drops', () => stcDrops(server))
  stTenta('classes: minério', () => stcMinerio(server))
  stTenta('classes: baú', () => stcBau(server))
  if (typeof stcDeposito != 'undefined') stTenta('classes: depósito', () => stcDeposito(server))
  if (typeof stcManual != 'undefined') stTenta('classes: manual', () => stcManual(server))
  stResumo('classes')
}

ServerEvents.customCommand('apoc_selftest_classes', event => stcRoda(event.server))
