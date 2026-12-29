// Integração: "[O] Interact" (interagir.js). Pergunta à função do próprio TaCZ, com o palpite do GunsmithLib por cima, se cada bloco do jogo mostra o
// texto, e confere o que o servidor responde sobre um móvel antes e depois de revistado. A lista inteira fica em local/tecla.json.
intSuite('tecla', c => {
  var Le = Java.loadClass('com.tacz.guns.config.util.InteractKeyConfigRead'), F = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').BLOCKS, RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var mostra = id => { var i = id.indexOf(':'), k = new RL(id.substring(0, i), id.substring(i + 1)); return !F.containsKey(k) ? 'não existe' : !!Le.canInteractBlock(F.getValue(k).defaultBlockState()) }
  var X = 940, Y = 200, Z = 0, FR = 'doomsday_decoration:freezer', CARRO = 'doomsday_decoration:discardblackvan_1', p, est = x => intEstado(p, c.level.getBlock(x, Y, Z)), errados = (l, quer) => l.filter(i => mostra(i) !== quer).map(i => i + '=' + mostra(i)).join(' ')
  return [
    [0, () => {
      c.igual('parede, cerca, escada e concreto não convidam', errados(['immersiveengineering:sheetmetal_colored_light_gray', 'immersiveengineering:sheetmetal_steel', 'immersiveengineering:concrete', 'minecraft:oak_fence', 'minecraft:stone_stairs',
        'minecraft:iron_trapdoor', 'tfmg:concrete', 'apocalypse:rolling_stock_46', 'minecraft:stone'], false), '')
      c.igual('o que abre ou responde continua', errados(['minecraft:chest', 'minecraft:oak_door', 'minecraft:oak_trapdoor', 'minecraft:lever', 'minecraft:crafting_table', 'minecraft:red_bed', 'minecraft:iron_door', 'immersiveengineering:crate',
        'lootr:lootr_chest', 'create:mechanical_crafter', 'mekanism:digital_miner', 'radiotowers:radio_panel', 'apocalypse:engineer_note', 'kubejs:war_drone_core', FR, CARRO, 'doomsday_decoration:vehicle_collision'], true), '')
      var R = global.REGISTRO, falta = Object.keys(R.TIPO).filter(i => mostra(i) !== true); c.igual('todo móvel que se revista aceita a tecla', falta.join(' '), '')
      var todos = {}; F.getKeys().forEach(k => { var id = String(k), n = id.split(':')[0]; if (Le.canInteractBlock(F.getValue(k).defaultBlockState())) (todos[n] = todos[n] || []).push(id.split(':')[1]) })
      JsonIO.write('local/tecla.json', { conta: global.INT_CONTA, mostra: todos })
      c.ok('a lista de bloqueio tem bastante coisa', global.INT_CONTA && global.INT_CONTA.nao > 300, JSON.stringify(global.INT_CONTA))
      intPlataforma(c.server, X, Y, Z, 16); [[0, FR], [5, CARRO], [10, FR]].forEach(q => c.server.runCommandSilent('setblock ' + (X + q[0]) + ' ' + Y + ' ' + Z + ' ' + q[1] + '[facing=north]'))
      p = intBot(c.server, 'BotTecla', X, Y, Z + 1)
    }],
    [10, () => {
      regGuarda(c.server).putString('p' + regChave(c.level, X + 10, Y, Z), 'outro')
      c.igual('por revistar convida; o de um jogador não', [est(X), est(X + 5), est(X + 10)].join(), 'sim,sim,nao')
      var guarda = regGuarda(c.server); [X, X + 5].forEach(x => { var b = c.level.getBlock(x, Y, Z), m = regMarca('', String(b.id), regChave(c.level, x, Y, Z), ''); if (m) guarda.putBoolean(m, true); regAbre(c.level, b) })
      c.igual('revistado e sem nada dentro: vazio', [est(X), est(X + 5)].join(), 'vazio,vazio')
      regCaja(c.level, X, Y, Z, [Item.of('minecraft:apple')]); c.igual('com algo dentro volta a convidar', est(X), 'sim')
      regCaja(c.level, X, Y, Z, null).setItem(0, Item.empty); c.igual('levou tudo: vazio', est(X), 'vazio')
      ;[0, 5, 10].forEach(q => { var k = regChave(c.level, X + q, Y, Z); ['', 'v', 'p'].forEach(a => guarda.remove(a + k)); c.level.getBlock(X + q, Y, Z).set('minecraft:air') })
      intSai(c.server, 'BotTecla')
    }]
  ]
})
