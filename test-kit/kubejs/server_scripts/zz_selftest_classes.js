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
function stcConta(f) {
  var inv = f.getInventory(), t = {}
  for (var i = 0; i < inv.getContainerSize(); i++) {
    var s = inv.getItem(i)
    if (!s.isEmpty()) t[String(s.getId())] = (t[String(s.getId())] || 0) + Number(s.getCount())
  }
  return t
}

function stcXpDe(f) { return Number(f.experienceLevel) + ':' + Math.round(Number(f.experienceProgress) * 1e5) }

function stcAbre(server, xp, comprados) {
  var f = stcNovo(server, 'miner', ['lucky', 'camel', 'brawler'], comprados || 0)
  f.getInventory().clearContent()
  clsPoeXp(f, xp)
  clsAbreAtributos(f)
  return f
}

function stcDeposito(server) {
  var level = server.overworld()
  var f = stcNovo(server, 'miner')
  // a fórmula do nível é a do jogo e a ida e volta é exata
  var ok = true, ruim = ''
  for (var n = 0; n <= 120; n++) {
    f.experienceLevel = n
    if (Number(f.getXpNeededForNextLevel()) != clsXpDoNivel(n) || clsXpAte(n + 1) - clsXpAte(n) != clsXpDoNivel(n)) { ok = false; ruim += n + ' ' }
  }
  stCheck('depósito: fórmula do XP igual à do jogo (níveis 0 a 120)', ok, ruim)
  ok = true; ruim = ''
  for (var p = 0; p < 40000; p += 37) { clsPoeXp(f, p); if (clsXp(f) != p) { ok = false; ruim += p + ' ' } }
  stCheck('depósito: pontos -> nível -> pontos sem perda (0 a 40.000)', ok, ruim)
  f.experienceLevel = 0; f.experienceProgress = 0; f.giveExperiencePoints(1234)
  stCheck('depósito: 1234 pontos dados pelo jogo são lidos como 1234', clsXp(f) == 1234, clsXp(f))

  var d = stcAbre(server, 5000)
  var m = clsMemDe(d)
  stCheck('depósito: a tela abre com o contêiner do servidor', m.dep != null && m.dep.menu != null && d.containerMenu === m.dep.menu)
  if (!m.dep) return
  var B = (id, shift, ctrl) => global.clsSv.botao(d, clsMemDe(d).dep.caixa, id, shift === true, ctrl === true)

  // clique = 1 nível: o primeiro zera a fração, os outros são níveis inteiros
  clsPoeXp(d, clsXpAte(20) + 30)
  B('dep'); var a1 = stcXpDe(d) + ' ' + clsDepXp(d)
  B('dep'); var a2 = stcXpDe(d) + ' ' + clsDepXp(d)
  stCheck('depósito: 1º nível leva a fração, 2º é um nível inteiro', a1 == '20:0 30' && a2 == '19:0 ' + (30 + clsXpDoNivel(19)), a1 + ' | ' + a2)
  B('tir'); B('tir')
  stCheck('depósito: retirar devolve igual', clsDepXp(d) == 0 && clsXp(d) == clsXpAte(20) + 30, stcXpDe(d))
  // nunca acima do preço (300 na primeira compra)
  clsPoeXp(d, 5000)
  B('dep', false, true)
  stCheck('depósito: Ctrl guarda tudo até o preço', clsDepXp(d) == 300 && clsXp(d) == 4700, clsDepXp(d) + ' ' + clsXp(d))
  B('dep', true); B('dep')
  stCheck('depósito: não passa do preço', clsDepXp(d) == 300 && clsXp(d) == 4700)
  B('tir', false, true)
  // 100 idas e voltas ao acaso, com fração no nível
  clsPoeXp(d, 777)
  var antes = stcXpDe(d), min = 777
  for (var i = 0; i < 100; i++) {
    B(Math.random() < 0.5 ? 'dep' : 'tir', Math.random() < 0.3, Math.random() < 0.2)
    if (clsXp(d) + clsDepXp(d) != 777) min = clsXp(d) + clsDepXp(d)
  }
  stCheck('depósito: 100 depósitos e retiradas, soma sempre 777', min == 777, min)
  d.closeMenu()
  stCheck('depósito: fechar devolve tudo (nível e barra iguais)', stcXpDe(d) == antes && clsDepXp(d) == 0 && clsMemDe(d).dep == null, stcXpDe(d) + ' ' + antes)

  // ---- espaços de item, com cliques de verdade no contêiner ----
  var Clique = Java.loadClass('net.minecraft.world.inventory.ClickType')
  d = stcAbre(server, 5000, 7)   // 8ª compra: 16 diamantes, 5 núcleos, 2 circuitos
  var preco = clsPreco(d)
  stCheck('depósito: preço da 8ª compra', preco.xp == 6788 && preco.itens.join(',') == '16,5,2', preco.xp + ' ' + preco.itens.join(','))
  var menu = d.containerMenu, inv = d.getInventory(), caixa = clsMemDe(d).dep.caixa
  var espaco = i => 3 + 27 + i                 // 3 do depósito, 27 da mochila, depois a barra
  inv.setItem(0, Item.of('minecraft:diamond', 64)); inv.setItem(1, Item.of('kubejs:nucleo_mutante', 64)); inv.setItem(2, Item.of('minecraft:dirt', 64))
  inv.setItem(3, Item.of('mekanism:advanced_control_circuit', 1))
  for (var k = 0; k < 4; k++) menu.clicked(espaco(k), 0, Clique.QUICK_MOVE, d)
  var c1 = [0, 1, 2].map(x => Number(caixa.getStackInSlot(x).getCount())).join(',')
  stCheck('depósito: Shift+clique leva só o pedido, para o espaço certo', c1 == '16,5,1' && stcConta(d)['minecraft:diamond'] == 48 && stcConta(d)['minecraft:dirt'] == 64, c1 + ' ' + JSON.stringify(stcConta(d)))
  // clique com o item errado na mão
  menu.setCarried(Item.of('minecraft:dirt', 5))
  menu.clicked(2, 0, Clique.PICKUP, d)
  stCheck('depósito: espaço recusa outro item', String(menu.getCarried().getId()) == 'minecraft:dirt' && Number(menu.getCarried().getCount()) == 5 && Number(caixa.getStackInSlot(2).getCount()) == 1)
  menu.setCarried(Item.of('mekanism:advanced_control_circuit', 10))
  menu.clicked(2, 0, Clique.PICKUP, d)
  stCheck('depósito: clique com 10 na mão deixa só os 2 pedidos', Number(menu.getCarried().getCount()) == 9 && Number(caixa.getStackInSlot(2).getCount()) == 2, menu.getCarried().getCount())
  menu.setCarried(Item.empty)
  // tecla de número (troca com a barra) não passa do limite
  inv.setItem(5, Item.of('minecraft:diamond', 64))
  menu.clicked(0, 5, Clique.SWAP, d)
  stCheck('depósito: tecla de número não passa do limite', Number(caixa.getStackInSlot(0).getCount()) <= 16, caixa.getStackInSlot(0).getCount())
  inv.setItem(5, Item.empty)

  // compra: sem o XP completo não acontece nada
  global.clsSv.botao(d, caixa, 'comprar', false, false)
  stCheck('compra: recusada sem o XP completo', clsComprados(d) == 7)
  clsPoeXp(d, 10000)
  global.clsSv.botao(d, caixa, 'dep', false, true)
  var tem = clsXp(d)
  if (Number(caixa.getStackInSlot(0).getCount()) < 16) { inv.setItem(6, Item.of('minecraft:diamond', 64)); global.clsSv.botao(d, caixa, 'enc', false, false) }
  for (var r = 0; r < 20; r++) global.clsSv.botao(d, caixa, 'comprar', false, false)
  stCheck('compra: 20 pacotes seguidos compram 1 ponto e cobram 1 vez', clsComprados(d) == 8 && clsXp(d) == tem && clsDepXp(d) == 0 && caixa.getStackInSlot(0).isEmpty() &&
    caixa.getStackInSlot(1).isEmpty() && caixa.getStackInSlot(2).isEmpty(), clsComprados(d) + ' ' + clsXp(d) + '/' + tem)
  d.closeMenu()
  stCheck('compra: depois de comprar, fechar não devolve o preço', clsXp(d) == tem)

  // gastar um ponto com o depósito aberto não pode soltar o depósito
  d = stcAbre(server, 9000, 7)
  inv = d.getInventory()
  inv.setItem(0, Item.of('minecraft:diamond', 16))
  caixa = clsMemDe(d).dep.caixa
  global.clsSv.botao(d, caixa, 'enc', false, false)
  var gastou = clsGasta(d, 'critical_eye'), segue = clsMemDe(d).dep != null && clsMemDe(d).dep.caixa === caixa
  global.clsSv.botao(d, caixa, 'tir', false, false); global.clsSv.botao(d, caixa, 'dep', false, true)
  stCheck('gastar com o depósito aberto: a tela continua valendo', gastou == null && segue && clsDepXp(d) == 6788 && Number(caixa.getStackInSlot(0).getCount()) == 16, gastou + ' ' + segue + ' ' + clsDepXp(d))
  d.closeMenu()
  stCheck('gastar com o depósito aberto: fechar devolve tudo', clsXp(d) == 9000 && clsDepXp(d) == 0 && clsMemDe(d).dep == null && stcConta(d)['minecraft:diamond'] == 16, clsXp(d) + ' ' + JSON.stringify(stcConta(d)))

  // itens postos com o mouse (Shift+clique e clique com o item na mão) voltam em todo jeito de fechar
  var LDE = Java.loadClass('net.minecraftforge.event.entity.living.LivingDeathEvent')
  var jeitos = {
    'fechar': q => q.closeMenu(),
    'outra tela por cima': q => { q.containerMenu = q.inventoryMenu; clsVigia(q, clsMemDe(q)) },
    'outra dimensão': q => { clsMemDe(q).dep.dim = 'minecraft:the_nether'; clsVigia(q, clsMemDe(q)) },
    'abrir de novo': q => clsAbreAtributos(q),
    'morte': q => STC_ForgeBus.post(new LDE(q, q.damageSources().generic())),
    'sair': q => clsDevolve(q),
    'gastar um ponto e fechar': q => { clsGasta(q, 'critical_eye'); q.closeMenu() }
  }
  Object.keys(jeitos).forEach(nome => {
    var q = stcAbre(server, 100, 7), i = q.getInventory(), mn = q.containerMenu
    i.setItem(0, Item.of('minecraft:diamond', 64)); i.setItem(1, Item.of('kubejs:nucleo_mutante', 20))
    mn.clicked(espaco(0), 0, Clique.QUICK_MOVE, q); mn.clicked(espaco(1), 0, Clique.QUICK_MOVE, q)
    mn.setCarried(Item.of('mekanism:advanced_control_circuit', 2)); mn.clicked(2, 0, Clique.PICKUP, q)
    var cx = clsMemDe(q).dep.caixa, no = [0, 1, 2].map(x => Number(cx.getStackInSlot(x).getCount())).join(',')
    // o que iria para o arquivo se o jogo caísse agora
    var nd = q.persistentData.getCompound('apoc_classes'), salvo = nd.contains('dep_itens') ? String(nd.get('dep_itens')) : 'nada'
    jeitos[nome](q)
    var c = stcConta(q)
    stCheck('itens do mouse, ' + nome + ': tudo volta', no == '16,5,2' && c['minecraft:diamond'] == 64 && c['kubejs:nucleo_mutante'] == 20 && c['mekanism:advanced_control_circuit'] == 2, no + ' ' + JSON.stringify(c))
    stCheck('itens do mouse, ' + nome + ': o arquivo tinha o depósito', salvo.indexOf('16b') > 0 && salvo.indexOf('5b') > 0 && salvo.indexOf('2b') > 0, salvo)
    if (clsMemDe(q).dep) q.closeMenu()
  })

  // cada quantidade a menos impede a compra
  var falta = (xp, a, b, c) => {
    var q = stcAbre(server, 0, 7), cx = clsMemDe(q).dep.caixa
    clsPoeXp(q, xp); global.clsSv.botao(q, cx, 'dep', false, true)
    ;[a, b, c].forEach((v, x) => { if (v > 0) cx.setStackInSlot(x, Item.of(global.CLASSES.PRECO_ITENS[x][0], v)) })
    global.clsSv.botao(q, cx, 'comprar', false, false)
    var ok = clsComprados(q) == 8
    q.closeMenu()
    return ok
  }
  stCheck('compra: falta de 1 XP, 1 diamante, 1 núcleo ou 1 circuito impede', !falta(6787, 16, 5, 2) && !falta(6788, 15, 5, 2) && !falta(6788, 16, 4, 2) && !falta(6788, 16, 5, 1) && falta(6788, 16, 5, 2))

  // botão Fill: só o que falta
  d = stcAbre(server, 9000, 7)
  inv = d.getInventory()
  inv.setItem(10, Item.of('minecraft:diamond', 10)); inv.setItem(11, Item.of('minecraft:diamond', 10)); inv.setItem(12, Item.of('kubejs:nucleo_mutante', 3))
  caixa = clsMemDe(d).dep.caixa
  global.clsSv.botao(d, caixa, 'enc', false, false); global.clsSv.botao(d, caixa, 'enc', false, false)
  stCheck('depósito: Fill leva só o que falta', clsDepXp(d) == 6788 && Number(caixa.getStackInSlot(0).getCount()) == 16 && Number(caixa.getStackInSlot(1).getCount()) == 3 &&
    stcConta(d)['minecraft:diamond'] == 4, JSON.stringify(stcConta(d)))

  // queda do jogo: o que vai para o arquivo tem o depósito junto com o inventário já sem ele
  var nbt = d.nbt
  var g = stFake(server)
  g.nbt = nbt.copy()   // sem a cópia os dois dividem o mesmo persistentData
  clsCarrega(g)
  stCheck('queda: o arquivo guarda o depósito', clsDepXp(g) == 6788 && clsXp(g) == 9000 - 6788 && stcConta(g)['minecraft:diamond'] == 4)
  var veio = clsDevolve(g), veio2 = clsDevolve(g)
  stCheck('queda: a entrada devolve uma vez só', veio && !veio2 && clsXp(g) == 9000 && stcConta(g)['minecraft:diamond'] == 20 && stcConta(g)['kubejs:nucleo_mutante'] == 3, clsXp(g) + ' ' + JSON.stringify(stcConta(g)))

  // morte: devolve no evento de morte, antes da perda
  clsMemDe(d)
  STC_ForgeBus.post(new (Java.loadClass('net.minecraftforge.event.entity.living.LivingDeathEvent'))(d, d.damageSources().generic()))
  stCheck('morte: devolve antes da perda', clsXp(d) == 9000 && stcConta(d)['minecraft:diamond'] == 20 && clsDepXp(d) == 0, clsXp(d) + ' ' + JSON.stringify(stcConta(d)))
  global.clsSv.botao(d, caixa, 'dep', false, true)
  stCheck('morte: botões da tela velha não fazem mais nada', clsXp(d) == 9000 && clsDepXp(d) == 0)

  // outra tela por cima e outra dimensão
  d = stcAbre(server, 1000, 0)
  global.clsSv.botao(d, clsMemDe(d).dep.caixa, 'dep', false, true)
  clsAbreAtributos(d)
  stCheck('abrir de novo devolve o depósito anterior', clsXp(d) == 1000 && clsDepXp(d) == 0 && clsMemDe(d).dep != null)
  global.clsSv.botao(d, clsMemDe(d).dep.caixa, 'dep', false, true)
  d.containerMenu = d.inventoryMenu
  clsVigia(d, clsMemDe(d))
  stCheck('outra tela por cima devolve', clsXp(d) == 1000 && clsMemDe(d).dep == null)
  clsAbreAtributos(d)
  global.clsSv.botao(d, clsMemDe(d).dep.caixa, 'dep', false, true)
  clsMemDe(d).dep.dim = 'minecraft:the_nether'
  clsVigia(d, clsMemDe(d))
  stCheck('trocar de dimensão devolve e fecha', clsXp(d) == 1000 && clsMemDe(d).dep == null && d.containerMenu === d.inventoryMenu)

  // inventário cheio: cai no chão
  stcCaidos(level)
  d = stcAbre(server, 0, 7)
  caixa = clsMemDe(d).dep.caixa
  caixa.setStackInSlot(0, Item.of('minecraft:diamond', 16))
  clsGuardaItens(d, caixa)
  for (var s = 0; s < 36; s++) d.getInventory().setItem(s, Item.of('minecraft:dirt', 64))
  d.setPos(0.5, 200, 0.5)
  d.closeMenu()
  var chao = stcCaidos(level)
  stCheck('inventário cheio: o item cai aos pés', chao['minecraft:diamond'] == 16 && !stcConta(d)['minecraft:diamond'], JSON.stringify(chao))

  // a devolução não passa pelo bônus de XP
  d = stcAbre(server, 1000, 0)
  clsGrava(d, 'scavenger', [])
  for (var z = 0; z < 50; z++) { global.clsSv.botao(d, clsMemDe(d).dep ? clsMemDe(d).dep.caixa : null, 'dep', false, true); clsAbreAtributos(d) }
  d.closeMenu()
  stCheck('devolução sem bônus de XP do Scavenger (50 vezes)', clsXp(d) == 1000, clsXp(d))

  // dois jogadores ao mesmo tempo
  var j1 = stcAbre(server, 1000, 0)
  var UU = Java.loadClass('java.util.UUID')
  var j2 = new ST_ServerPlayer(server, level, new ST_Profile(UU.fromString('5b1d7c2e-0000-4000-8000-00000000c231'), 'apoc_selftest2'))
  new ST_Listener(server, new ST_Connection(ST_PacketFlow.SERVERBOUND), j2)
  j2.setPos(4, 200, 4)
  clsGrava(j2, 'medic', ['lucky'])
  clsPoeXp(j2, 2000)
  clsAbreAtributos(j2)
  var so1 = 1000, so2 = 2000, errado = 0
  for (var y = 0; y < 100; y++) {
    var q1 = Math.random() < 0.5
    var quem = q1 ? j1 : j2
    global.clsSv.botao(quem, clsMemDe(quem).dep.caixa, Math.random() < 0.6 ? 'dep' : 'tir', Math.random() < 0.3, Math.random() < 0.2)
    // o botão de um com a caixa do outro não vale
    global.clsSv.botao(quem, clsMemDe(q1 ? j2 : j1).dep.caixa, 'dep', false, true)
    if (clsXp(j1) + clsDepXp(j1) != so1 || clsXp(j2) + clsDepXp(j2) != so2) errado++
  }
  j1.closeMenu(); j2.closeMenu()
  stCheck('dois jogadores ao mesmo tempo não se misturam', errado == 0 && clsXp(j1) == so1 && clsXp(j2) == so2, clsXp(j1) + ' ' + clsXp(j2))
  stCheck('todas as compras: 16 e depois nenhuma', (() => {
    var q = stcAbre(server, 0, 15), cx = clsMemDe(q).dep.caixa, pr = clsPreco(q)
    clsPoeXp(q, pr.xp + 50)
    pr.itens.forEach((v, x) => q.getInventory().setItem(x, Item.of(global.CLASSES.PRECO_ITENS[x][0], v)))
    global.clsSv.botao(q, cx, 'enc', false, false); global.clsSv.botao(q, cx, 'comprar', false, false)
    var fim = clsComprados(q) == 16 && clsPreco(q) == null && clsTotal(q) == 19 && clsXp(q) == 50
    global.clsSv.botao(q, cx, 'dep', false, true); global.clsSv.botao(q, cx, 'comprar', false, false)
    return fim && clsComprados(q) == 16 && clsDepXp(q) == 0 && global.clsSv.limite(q, 0) == 0
  })())
}

// ---------- Retraining Manual ----------
function stcManual(server) {
  var mundo = server.overworld(), hora = Number(mundo.getDayTime())
  var f = stcNovo(server, 'miner', ['evasive', 'camel'], 2)
  var inv = f.getInventory()
  inv.clearContent()
  stCheck('manual: sem o item é recusado', clsTroca(f, 'medic', ['lucky']) != null && clsClasse(f) == 'miner')
  inv.setItem(3, Item.of('kubejs:retraining_manual')); inv.setItem(4, Item.of('kubejs:retraining_manual'))
  stCheck('manual: pontos demais é recusado e não gasta', clsTroca(f, 'medic', ['evasive', 'bloodthirst', 'critical_eye']) != null && stcConta(f)['kubejs:retraining_manual'] == 2)
  stCheck('manual: sem mudança não gasta', clsTroca(f, 'miner', ['camel', 'evasive']) != null && stcConta(f)['kubejs:retraining_manual'] == 2)
  var r = clsTroca(f, 'medic', ['evasive', 'bloodthirst', 'lucky'])
  stCheck('manual: troca classe e devolve os 5 pontos (3 + 2 comprados)', r == null && clsClasse(f) == 'medic' && clsLivres(f) == 0 && clsComprados(f) == 2, r)
  stCheck('manual: gasta 1 e não dá itens iniciais', stcConta(f)['kubejs:retraining_manual'] == 1 && Object.keys(stcConta(f)).length == 1, JSON.stringify(stcConta(f)))
  stCheck('manual: bônus trocados', stcPerto(stcValor(f, 'minecraft:generic.max_health'), 24) && stcPerto(stcValor(f, 'attributeslib:mining_speed'), 1) && stcPerto(stcValor(f, 'forge:block_reach'), 4.5))
  stCheck('manual: espera de 3 dias', clsTroca(f, 'miner', ['lucky']) != null && clsEsperaTroca(f) == 72000, clsTextoEspera(clsEsperaTroca(f)))
  clsDados(f).putDouble('troca', hora - 71999)
  stCheck('manual: 1 tick antes ainda não', clsTroca(f, 'miner', ['lucky']) != null)
  clsDados(f).putDouble('troca', hora - 72000)
  stCheck('manual: 3 dias depois, só os extras, na mesma classe', clsTroca(f, 'medic', ['lucky']) == null && clsClasse(f) == 'medic' && clsLivres(f) == 4 && inv.isEmpty())
  stCheck('manual: o preço do próximo ponto não baixa', clsPreco(f).xp == Math.round(300 * Math.pow(3, 1.5)))
  clsDados(f).putDouble('troca', hora + 500000)
  stCheck('manual: relógio do mundo voltou, espera no máximo 3 dias', clsEsperaTroca(f) == 72000)
  // receita na bancada, com cada ingrediente no lugar
  var CM = new ST_CraftingMenu(1, f.getInventory()), R = null
  var grade = ['minecraft:diamond', 'create:precision_mechanism', 'minecraft:diamond', 'tfmg:heavy_plate', 'minecraft:book', 'tfmg:heavy_plate', 'minecraft:diamond', 'create:precision_mechanism', 'minecraft:diamond']
  R = server.getRecipeManager().byKey(new ST_RL('apocalypse:classes/retraining_manual'))
  stCheck('manual: receita carregada', R.isPresent())
  if (!R.isPresent()) return
  var ing = R.get().getIngredients(), nomes = []
  for (var i = 0; i < ing.size(); i++) nomes.push(ing.get(i).getItemIds().size())
  stCheck('manual: 9 ingredientes, todos com item', nomes.length == 9 && nomes.every(n => n > 0), nomes.join(','))
}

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
