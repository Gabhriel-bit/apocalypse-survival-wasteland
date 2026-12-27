// Integração: saque por lugar (registro.js, gen_botin.py). Dois jogadores no mesmo móvel e no mesmo baú, portões de dia e
// capítulo, magia do Apotheosis e um mundo da versão anterior.
// Dentro de funções é var (Rhino).

const BOT_N = 8
function botClica(c, nome, x, y, z) {
  var p = INT.bots[nome]
  p.closeMenu()
  intLeva(p, x, y, z + 1)
  p.gameMode.useItemOn(p, c.level, p.getMainHandItem(), INT_Mao.MAIN_HAND, new INT_Toque(new INT_Vec3(x + 0.5, y + 0.5, z + 0.5), INT_Dir.UP, new INT_BlockPos(x, y, z), false))
  return p.containerMenu != p.inventoryMenu
}
function botId(c, x, y, z) { return String(c.level.getBlock(x, y, z).id) }
function botProp(c, x, y, z, k) { return String(c.level.getBlock(x, y, z).properties.get(k)) }
// {rótulo: vezes} do que sai de uma tabela rolada n vezes por um jogador; arma e munição do TaCZ pelo id de dentro
function botRola(tabela, player, n) {
  var r = { afixo: 0, itens: 0 }
  for (var i = 0; i < n; i++) Utils.rollChestLoot(tabela, player).forEach(s => {
    if (s.isEmpty()) return
    var t = s.nbt, id = String(s.id)
    if (t != null && t.contains('GunId')) id = String(t.getString('GunId'))
    else if (t != null && t.contains('AmmoId')) id = String(t.getString('AmmoId'))
    if (t != null && t.contains('affix_data') && id != 'apotheosis:gem') r.afixo++      // a gema também leva affix_data
    r.itens++
    r[id] = (r[id] || 0) + 1
  })
  return r
}
function botLimpaTags(p) { ['cap2_ok', 'cap3_ok', 'cap5_ok'].forEach(t => p.removeTag(t)) }

intSuite('botin_dois', c => {
  var X = 900, Y = 200, Z = 0
  var FILAS = [['doomsday_decoration:freezer', 0], ['doomsday_decoration:discardblackvan_1', 4], ['doomsday_decoration:frontredsedan', 8]]
  var cada = f => FILAS.forEach(q => { for (var i = 0; i < BOT_N; i++) f(X + i * 3, Z + q[1], q[0]) })
  var passo = 0, mira = (nome, k) => { var q = FILAS[Math.floor(k / BOT_N)]; return botClica(c, nome, X + (k % BOT_N) * 3, Y, Z + q[1]) }
  var passos = [
    [0, () => {
      intPlataforma(c.server, X + 12, Y, Z + 6, 24)
      cada((x, z, id) => c.server.runCommandSilent('setblock ' + x + ' ' + Y + ' ' + z + ' ' + id + '[facing=north]'))
      intBot(c.server, 'BotUm', X, Y, Z + 1); intBot(c.server, 'BotDois', X, Y, Z + 1)
      botLimpaTags(INT.bots.BotUm); botLimpaTags(INT.bots.BotDois); intDia(c.server, 1, 1000)
      INT.bots.BotUm.getInventory().clearContent(); INT.bots.BotDois.getInventory().clearContent()
      c.v.abre0 = global.REG.conta.abre; c.v.menus = 0
      c.igual('os blocos do mod estão no lugar', botId(c, X, Y, Z) + ' ' + botId(c, X, Y, Z + 8), FILAS[0][0] + ' ' + FILAS[2][0])
    }]
  ]
  for (var k = 0; k < BOT_N * 3; k++) (k => {       // um por vez: 45 ticks cobrem a busca mais longa
    passos.push([2, () => { if (k > 0 && INT.bots.BotUm.containerMenu != INT.bots.BotUm.inventoryMenu) c.v.menus++; mira('BotUm', k) }])
    passos.push([45, () => { }])
  })(k)
  return passos.concat([
    [2, () => {
      c.igual('o primeiro revista os ' + BOT_N * 3 + ' móveis', global.REG.conta.abre - c.v.abre0, BOT_N * 3)
      c.ok('e acha coisa em alguns', c.v.menus > 0, c.v.menus + ' com algo dentro')
      c.igual('o freezer muda para a versão aberta', botId(c, X, Y, Z) + ' ' + botProp(c, X, Y, Z, 'facing'), 'apocalypse:searched_freezer north')
      c.igual('a van fica aberta', botId(c, X, Y, Z + 4) + ' ' + botProp(c, X, Y, Z + 4, 'facing'), 'apocalypse:searched_discardblackvan_1 north')
      c.igual('todos os carros foram registrados', global.AUTOS_REVISADOS.filter(n => !global.AUTOS_OK[n]).join(' '), '')
      c.igual('o sedã fica com a porta aberta', botId(c, X, Y, Z + 8) + ' ' + botProp(c, X, Y, Z + 8, 'parts') + ' ' + botProp(c, X, Y, Z + 8, 'facing'), FILAS[2][0] + ' 1 north')
      c.igual('o jogo guarda os que não mudam de bloco', Object.keys(botMarcas(c.server)).length, BOT_N)
      c.v.abre1 = global.REG.conta.abre
      // o segundo passa por todos, dentro do mesmo tick
      for (var k = 0; k < BOT_N * 3; k++) mira('BotDois', k)
    }],
    [60, () => {
      c.igual('para o segundo não há nada novo', global.REG.conta.abre, c.v.abre1)
      // os dois no mesmo carro, ao mesmo tempo
      c.server.runCommandSilent('setblock ' + X + ' ' + Y + ' ' + (Z + 12) + ' doomsday_decoration:discardbluejeep_1[facing=north]')
      botClica(c, 'BotUm', X, Y, Z + 12); botClica(c, 'BotDois', X, Y, Z + 12)
    }],
    [60, () => {
      c.igual('os dois no mesmo carro: só um leva', global.REG.conta.abre - c.v.abre1, 1)
      // posto por jogador não dá nada
      c.level.getBlock(X, Y, Z + 12).set('minecraft:air')
      INT.bots.BotUm.setItemInHand(INT_Mao.MAIN_HAND, Item.of('doomsday_decoration:discardbluejeep_1'))
      // o carro ocupa um bloco a mais para cada lado: com alguém ali o jogo não deixa pôr
      intLeva(INT.bots.BotUm, X, Y, Z + 15); intLeva(INT.bots.BotDois, X - 6, Y, Z + 15)
      INT.bots.BotUm.gameMode.useItemOn(INT.bots.BotUm, c.level, INT.bots.BotUm.getMainHandItem(), INT_Mao.MAIN_HAND, new INT_Toque(new INT_Vec3(X + 0.5, Y, Z + 12.5), INT_Dir.UP, new INT_BlockPos(X, Y - 1, Z + 12), false))
      c.igual('o jogador põe um carro', botId(c, X, Y, Z + 12), 'doomsday_decoration:discardbluejeep_1')
      c.v.abre2 = global.REG.conta.abre
      botClica(c, 'BotDois', X, Y, Z + 12)
    }],
    [60, () => {
      c.igual('o móvel de um jogador não se revista', global.REG.conta.abre, c.v.abre2)
      // Lootr: o mesmo baú, cada um o seu
      for (var i = 0; i < BOT_N; i++) c.server.runCommandSilent('setblock ' + (X + i) + ' ' + Y + ' ' + (Z + 16) + ' lootr:lootr_chest{LootTable:"minecraft:chests/simple_dungeon"}')
    }],
    [5, () => {
      var soma = { BotUm: 0, BotDois: 0 }, difere = 0, ids = {}
      for (var i = 0; i < BOT_N; i++) {
        var visto = []
        ;['BotUm', 'BotDois'].forEach(n => {
          var ok = botClica(c, n, X + i, Y, Z + 16), b = ok ? intNoBau(INT.bots[n]) : {}
          Object.keys(b).forEach(k => { ids[k] = 1 })
          soma[n] += intSoma(b); visto.push(JSON.stringify(b)); if (ok) intPegaTudo(INT.bots[n])
          INT.bots[n].closeMenu(); INT.bots[n].getInventory().clearContent()
        })
        if (visto[0] != visto[1]) difere++
      }
      c.ok('no mesmo baú, os dois acham o seu', soma.BotUm > 0 && soma.BotDois > 0 && difere > 0, soma.BotUm + ' e ' + soma.BotDois + ' itens, ' + difere + ' baús diferentes')
      c.ok('o porão dá coisa de refúgio, não tesouro', !ids['minecraft:saddle'] && !ids['minecraft:golden_apple'] && !ids['minecraft:enchanted_book'], Object.keys(ids).join(' '))
      intSai(c.server, 'BotDois')
    }]
  ])
})
function botMarcas(server) {
  var d = regGuarda(server), r = {}
  d.getAllKeys().forEach(k => { if (String(k).charAt(0) == 'v') r[String(k)] = 1 })
  return r
}

intSuite('botin_portoes', c => {
  var p, T3 = ['armas_t3', 'mekanism', 'escavadeira', 'oficina', 'reforcador'], T5 = ['armas_t4', 'rede_me']
  var projetos = r => Object.keys(r).filter(k => k.indexOf('kubejs:projeto_') == 0).map(k => k.substring(15)).sort().join(' ')
  var nenhum = (r, l) => l.every(k => !r[k])
  // o prêmio de verdade: a recompensa do livro, entregue pelo FTB Quests
  var premio = n => {
    var arq = Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE, achou = null
    arq.forAllQuests(q => { q.getRewards().forEach(r => { if (achou == null && String(r.getClass().getSimpleName()) == 'CommandReward') achou = r }) })
    if (achou == null) return null
    p.getInventory().clearContent()
    var r = {}
    for (var i = 0; i < n; i++) {
      achou.claim(p, false)
      var inv = p.getInventory()
      for (var j = 0; j < inv.getContainerSize(); j++) { var s = inv.getItem(j); if (!s.isEmpty()) r[String(s.getId())] = 1 }
      inv.clearContent()
    }
    return r
  }
  return [
    [0, () => {
      p = intBot(c.server, 'BotUm', 900, 200, 1); botLimpaTags(p); intDia(c.server, 1, 1000)
      var r = botRola('apocalypse:registro/grupo_arma_militar', p, 200)
      c.igual('dia 1, sem capítulo: nenhum fuzil', r.itens, 0)
      // o TaCZ empilha pelo tipo: munição sem tipo tem pilha de 1, e a quantidade posta antes dele se perde
      r = { achados: 0, balas: 0 }
      for (var i = 0; i < 150; i++) Utils.rollChestLoot('apocalypse:registro/grupo_bala', p).forEach(s => { if (!s.isEmpty()) { r.achados++; r.balas += Number(s.count) } })
      c.ok('a munição dos móveis sai em punhados', r.achados > 100 && r.balas > r.achados * 3, JSON.stringify(r))
      r = botRola('apocalypse:registro/grupo_quirurgico', p, 300)
      c.ok('dia 1: remédio sim, morfina e medkit não', r.itens > 0 && nenhum(r, ['legendarysurvivaloverhaul:morphine', 'legendarysurvivaloverhaul:medkit']), JSON.stringify(r))
      r = botRola('apocalypse:pools/pecas_t2', p, 300)
      c.ok('dia 1: peças simples sim, aço e mecanismos não', r.itens > 0 && nenhum(r, ['create:precision_mechanism', 'tfmg:steel_mechanism', 'tfmg:steel_ingot']), JSON.stringify(r))
      r = botRola('radiotowers:chests/airdrop_loot', p, 400)
      c.igual('dia 1: o airdrop só traz os Blueprints livres', projetos(r), 'armas_t2 refinaria')
      c.ok('dia 1: o airdrop não traz medkit, morfina, 5.56 nem .357', nenhum(r, ['legendarysurvivaloverhaul:medkit', 'legendarysurvivaloverhaul:morphine', 'tacz:556x45', 'tacz:357mag']))
      r = premio(80)
      c.ok('o livro tem o prêmio "Random blueprint"', r != null)
      c.igual('sem capítulo, o prêmio só dá os livres', projetos(r || {}), 'armas_t2 refinaria')
    }],
    [2, () => {
      intDia(c.server, 41, 1000)
      var r = botRola('apocalypse:registro/grupo_quirurgico', p, 300)
      c.ok('dia 41: morfina e medkit saem', r['legendarysurvivaloverhaul:morphine'] > 0 && r['legendarysurvivaloverhaul:medkit'] > 0)
      r = botRola('apocalypse:pools/pecas_t2', p, 300)
      c.ok('dia 41: os mecanismos saem', r['create:precision_mechanism'] > 0 && r['tfmg:steel_mechanism'] > 0)
      c.igual('dia 41 sem capítulo 3: ainda nenhum fuzil', botRola('apocalypse:registro/grupo_arma_militar', p, 200).itens, 0)
      intDia(c.server, 1, 1000); p.addTag('cap2_ok'); p.addTag('cap3_ok')
      c.ok('capítulo 3: os fuzis saem', botRola('apocalypse:registro/grupo_arma_militar', p, 200).itens > 0)
      c.ok('capítulo 2 no dia 1: os mecanismos saem', botRola('apocalypse:pools/pecas_t2', p, 300)['create:precision_mechanism'] > 0)
      var q = projetos(premio(250) || {})
      c.ok('capítulo 3: o prêmio dá os do capítulo 3 e nenhum do 5', T3.every(k => q.indexOf(k) >= 0) && T5.every(k => q.indexOf(k) < 0), q)
      p.addTag('cap5_ok')
      q = projetos(premio(250) || {})
      c.ok('capítulo 5: dá todos', T5.every(k => q.indexOf(k) >= 0), q)
      botLimpaTags(p)
    }],
    [2, () => {      // Apotheosis: 5% nos baús, zero nos móveis. Em 600 baús da delegacia: 30 peças a mais e umas 20 das que já saíam
      var r = botRola('apocalypse:registro/grupo_herramienta', p, 600)
      c.igual('ferramenta de móvel nunca sai mágica', r.afixo, 0)
      r = botRola('nolandoapocalypse:chests/prison_common', p, 600)
      var gemas = r['apotheosis:gem'] || 0
      c.ok('baú: magia rara', r.afixo > 25 && r.afixo < 80 && gemas > 2 && gemas < 42, r.afixo + ' com afixo e ' + gemas + ' gemas em 600 baús')
      c.ok('a rádio do cinto sai, e pouco', r['nolandoapocalypse:radio'] > 4 && r['nolandoapocalypse:radio'] < 60, String(r['nolandoapocalypse:radio']) + ' em 600 baús')
      intSai(c.server, 'BotUm')
    }]
  ]
})

// Mundo da versão anterior: a primeira parte roda com o pack de antes, a segunda com este, no mesmo mundo.
const BOTV = { X: 1300, Y: 200, Z: 0, L: 1600 }
function botvPoe(c, x, y, z, id) { c.server.runCommandSilent('setblock ' + x + ' ' + y + ' ' + z + ' ' + id) }
intSuite('botin_velho_antes', c => [
  [0, () => {
    var X = BOTV.X, Y = BOTV.Y, Z = BOTV.Z
    ;[X, BOTV.L].forEach(x => {
      intPlataforma(c.server, x, Y, Z, 16)
      botvPoe(c, x, Y, Z, 'doomsday_decoration:discardblackvan_1[facing=north]'); botvPoe(c, x + 3, Y, Z, 'doomsday_decoration:freezer[facing=north]'); botvPoe(c, x + 6, Y, Z, 'minecraft:bookshelf')
    })
    c.level.getChunk(X >> 4, Z >> 4).setInhabitedTime(200000)
    c.level.getChunk((X + 6) >> 4, Z >> 4).setInhabitedTime(200000)
    botvPoe(c, X, Y, Z + 4, 'minecraft:barrel{Items:[{Slot:0b,id:"minecraft:iron_ingot",Count:7b}]}')
    ;[0, 1, 2, 3, 4, 5].forEach(i => botvPoe(c, X + i, Y, Z + 8, 'lootr:lootr_chest{LootTable:"apocalypse:chests/mercado"}'))
    ;[0, 1, 2, 3, 4, 5].forEach(i => botvPoe(c, X + i, Y, Z + 10, 'lootr:lootr_chest{LootTable:"minecraft:chests/simple_dungeon"}'))
    intBot(c.server, 'BotVelho', X, Y, Z + 1).getInventory().clearContent()
  }],
  [20, () => {
    var r = []
    for (var i = 0; i < 6; i++) { r.push(intAbre(c, (intLeva(INT.bots.BotVelho, BOTV.X + i, BOTV.Y, BOTV.Z + 9), INT.bots.BotVelho), BOTV.X + i, BOTV.Y, BOTV.Z + 8) ? JSON.stringify(intNoBau(INT.bots.BotVelho)) : 'fechado'); INT.bots.BotVelho.closeMenu() }
    c.ok('o jogador deixou baús abertos com coisas', r.some(t => t.length > 4), r.join(' '))
    c.server.persistentData.putString('botin_velho', r.join('\n'))
  }],
  [220, () => { intSai(c.server, 'BotVelho'); c.server.runCommandSilent('save-all flush'); c.ok('mundo guardado', true) }]
])
intSuite('botin_velho_depois', c => {
  var X = BOTV.X, Y = BOTV.Y, Z = BOTV.Z, L = BOTV.L
  return [
    [0, () => {
      c.igual('o mundo é reconhecido como de antes', String(regGuarda(c.server).getString('mundo')), 'velho')
      intBot(c.server, 'BotVelho', X, Y, Z + 1)
      c.igual('o barril do jogador segue com as coisas dele', intAbre(c, INT.bots.BotVelho, X, Y, Z + 4) ? JSON.stringify(intNoBau(INT.bots.BotVelho)) : 'fechado', '{"minecraft:iron_ingot":7}')
      var r = []
      for (var i = 0; i < 6; i++) { intLeva(INT.bots.BotVelho, X + i, Y, Z + 9); r.push(intAbre(c, INT.bots.BotVelho, X + i, Y, Z + 8) ? JSON.stringify(intNoBau(INT.bots.BotVelho)) : 'fechado'); INT.bots.BotVelho.closeMenu() }
      c.igual('os baús já abertos têm o mesmo que tinham', r.join('\n'), String(c.server.persistentData.getString('botin_velho')))
      var ids = {}
      for (var j = 0; j < 6; j++) { intLeva(INT.bots.BotVelho, X + j, Y, Z + 11); if (intAbre(c, INT.bots.BotVelho, X + j, Y, Z + 10)) Object.keys(intNoBau(INT.bots.BotVelho)).forEach(k => { ids[k] = 1 }); INT.bots.BotVelho.closeMenu() }
      c.ok('os baús que ninguém abriu já dão o de agora', Object.keys(ids).length > 0 && !ids['minecraft:saddle'] && !ids['minecraft:golden_apple'], Object.keys(ids).join(' '))
      c.v.n = global.REG.conta.abre
      botClica(c, 'BotVelho', X, Y, Z)
    }],
    [50, () => { botClica(c, 'BotVelho', X + 3, Y, Z) }],
    [50, () => { botClica(c, 'BotVelho', X + 6, Y, Z) }],
    [50, () => {
      c.igual('na base, nada se revista', global.REG.conta.abre - c.v.n, 0)
      c.igual('e os móveis seguem iguais', botId(c, X + 3, Y, Z) + ' ' + botId(c, X + 6, Y, Z), 'doomsday_decoration:freezer minecraft:bookshelf')
      botClica(c, 'BotVelho', L, Y, Z)
    }],
    [50, () => { botClica(c, 'BotVelho', L + 3, Y, Z) }],
    [50, () => { botClica(c, 'BotVelho', L + 6, Y, Z) }],
    [50, () => {
      c.igual('longe da base, a van e o freezer se revistam, e a estante não', global.REG.conta.abre - c.v.n, 2)
      c.igual('a estante segue inteira', botId(c, L + 6, Y, Z), 'minecraft:bookshelf')
      intSai(c.server, 'BotVelho')
    }]
  ]
})
