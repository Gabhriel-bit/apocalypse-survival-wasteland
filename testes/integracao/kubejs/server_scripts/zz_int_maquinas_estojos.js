// SÓ NO SERVIDOR DE TESTE. Jogos de estojos (Casing Set): a fabricação de cada nível na bancada, um lote por nível gastando um só,
// duas munições seguidas na mesma máquina (à mão e com funil), tirar e trocar o item, e o que a automação pode tirar.
// Usa iraMaquina, iraSlot, iraShift, iraTem e iraEnergia de zz_int_maquinas_tela.js
const IES = { Mao: Java.loadClass('net.minecraft.world.InteractionHand'),
  Toque: Java.loadClass('net.minecraft.world.phys.BlockHitResult'), V3: Java.loadClass('net.minecraft.world.phys.Vec3'), Dir: Java.loadClass('net.minecraft.core.Direction'),
  X: 3320, Z: 3000, B: 'minecraft:oak_button' }
// nível: [munição, quantos sai da bancada, grade, materiais de um lote, balas]
const IES_N = [
  ['tacz_9mm', 4, 'BMB MDM BMB', { M: 'minecraft:iron_ingot', D: 'minecraft:green_dye' }, [['minecraft:copper_block', 1], ['minecraft:copper_ingot', 1], ['minecraft:gunpowder', 2]], 50],
  ['tacz_556x45', 3, 'BMB MDM BMB', { M: '#forge:ingots/bronze', D: 'minecraft:blue_dye' }, [['minecraft:copper_block', 2], ['minecraft:gunpowder', 3]], 45],
  ['tacz_308', 1, 'BLB MDM B_B', { M: 'create:brass_ingot', D: 'minecraft:yellow_dye', L: 'ae2:logic_processor' },
    [['#forge:storage_blocks/steel', 1], ['#forge:ingots/steel', 3], ['createtaczauto:large_gunpowder_pile', 1], ['minecraft:gunpowder', 2], ['minecraft:lapis_lazuli', 1]], 48],
  ['tacz_50bmg', 1, 'BCB MDM _E_', { M: 'tfmg:heavy_plate', D: 'minecraft:yellow_dye', C: 'mekanism:advanced_control_circuit', E: 'ae2:engineering_processor' },
    [['#forge:storage_blocks/steel', 2], ['createtaczauto:large_gunpowder_pile', 1], ['minecraft:lapis_lazuli', 4], ['minecraft:blaze_rod', 1]], 7]
]
function iesId(n) { return 'kubejs:ammo_matrix_recipe_' + n }
function iesItem(id, q) { var s = id.charAt(0) == '#' ? Ingredient.of(id).getFirst().copy() : Item.of(id); s.setCount(q || 1); return s }
// tudo o que há num bloco com inventário: 'id quantidade' (a munição com a AmmoId), em ordem
function iesDentro(level, x, y, z) {
  var inv = level.getBlock(x, y, z).getInventory('up'), c = {}
  for (var i = 0; i < inv.getSlots(); i++) {
    var s = inv.getStackInSlot(i)
    if (s.isEmpty()) continue
    var k = String(s.getId()); if (k == 'tacz:ammo') k = String(s.nbt.getString('AmmoId'))
    c[k] = (c[k] || 0) + Number(s.getCount())
  }
  return Object.keys(c).sort().map(k => k + ' ' + c[k]).join(', ')
}
function iesAbre(ctx, p, x, y, z) {
  p.closeMenu()
  p.gameMode.useItemOn(p, ctx.level, p.getMainHandItem(), IES.Mao.MAIN_HAND, new IES.Toque(new IES.V3(x + 0.5, y + 0.5, z + 0.5), IES.Dir.UP, new INT_BlockPos(x, y, z), false))
  return p.containerMenu != p.inventoryMenu
}
function iesGrade(p, desenho, chaves) {
  desenho.split(' ').join('').split('').forEach((c, i) => p.containerMenu.getSlot(1 + i).set(c == '_' ? Item.empty : iesItem(c == 'B' ? IES.B : chaves[c])))
  p.containerMenu.slotsChanged(p.containerMenu.getSlot(1).container)
}
function iesSaida(m) { var s = m.getTraitByName('output').storage.getStackInSlot(0); return s.isEmpty() ? '' : String(s.nbt.getString('AmmoId')) + ' ' + Number(s.getCount()) }

intSuite('estojos_bancada', ctx => {
  var passos = [[0, () => {
    intPlataforma(ctx.server, IES.X, 150, IES.Z, 4)
    ctx.server.runCommandSilent('setblock ' + IES.X + ' 150 ' + IES.Z + ' minecraft:crafting_table')
    ctx.v.p = intBot(ctx.server, 'BotEstojo', IES.X, 150, IES.Z + 2); ctx.v.p.setInvulnerable(true)
  }], [20, () => ctx.ok('a bancada abre', iesAbre(ctx, ctx.v.p, IES.X, 150, IES.Z))]]
  IES_N.forEach((n, i) => {
    passos.push([5, () => iesGrade(ctx.v.p, n[2], n[3])])
    passos.push([10, () => {
      var g = ctx.v.p.containerMenu, s = g.getSlot(0).getItem()
      ctx.igual('nível ' + (i + 1) + ': sai da bancada', String(s.getId()) + ' ' + Number(s.getCount()), iesId(n[0]) + ' ' + n[1])
      g.clicked(0, 0, IRA.Click.PICKUP, ctx.v.p)
      ctx.igual('nível ' + (i + 1) + ': na mão', String(g.getCarried().getId()) + ' ' + Number(g.getCarried().getCount()), iesId(n[0]) + ' ' + n[1])
      var sobra = 0; for (var k = 1; k < 10; k++) if (g.getSlot(k).hasItem()) sobra++
      ctx.igual('nível ' + (i + 1) + ': a grade fica vazia', sobra, 0)
      g.setCarried(Item.empty)
    }])
  })
  // a de papel de antes não vale mais
  passos.push([5, () => iesGrade(ctx.v.p, 'BPB PDP BPB', { P: 'minecraft:paper', D: 'minecraft:green_dye' })])
  passos.push([10, () => {
    ctx.ok('a receita de papel não faz mais nada', ctx.v.p.containerMenu.getSlot(0).getItem().isEmpty())
    for (var k = 1; k < 10; k++) ctx.v.p.containerMenu.getSlot(k).set(Item.empty)
    ctx.v.p.closeMenu(); intSai(ctx.server, 'BotEstojo')
  }])
  return passos
})

intSuite('estojos_lotes', ctx => [
  [0, () => {
    intPlataforma(ctx.server, IES.X + 20, 150, IES.Z, 5)
    IES_N.forEach((n, i) => ctx.server.runCommandSilent('setblock ' + (IES.X + 16 + 2 * i) + ' 150 ' + IES.Z + ' kubejs:ammo_matrix'))
  }],
  [20, () => {
    ctx.v.m = IES_N.map((n, i) => iraMaquina(ctx, IES.X + 16 + 2 * i, IES.Z))
    IES_N.forEach((n, i) => {
      var m = ctx.v.m[i]
      n[4].forEach((q, k) => m.getTraitByName('input').storage.setStackInSlot(k, iesItem(q[0], 2 * q[1])))      // dois lotes, para ver que gasta um de cada vez
      m.getTraitByName('pattern').storage.setStackInSlot(0, Item.of(iesId(n[0]), 2)); iraEnergia(m, 400000)
    })
  }],
  [30, () => IES_N.forEach((n, i) => {
    var m = ctx.v.m[i]
    ctx.ok('nível ' + (i + 1) + ': trabalha', m.getRecipeLogic().isWorking())
    ctx.igual('nível ' + (i + 1) + ': o lote gastou um', iraTem(m, 'pattern'), iesId(n[0]) + ' 1')
    ctx.igual('nível ' + (i + 1) + ': e os materiais de um lote', n[4].map((q, k) => iraTem(m, 'input', k).split(' ')[1]).join(' '), n[4].map(q => q[1]).join(' '))
  })],
  [325, () => {
    IES_N.forEach((n, i) => ctx.igual('nível ' + (i + 1) + ': a munição do lote', iesDentro(ctx.level, IES.X + 16 + 2 * i, 149, IES.Z) || iesSaida(ctx.v.m[i]), n[0].replace('_', ':') + ' ' + n[5]))
  }],
  [5, () => {
    // pelas seis faces e sem face, nada do que entra pode sair
    var tira = []
    ;['up', 'down', 'north', 'south', 'east', 'west'].forEach(f => {
      var inv = ctx.level.getBlock(IES.X + 16, 150, IES.Z).getInventory(f)
      ctx.v.m[0].getTraitByName('pattern').storage.setStackInSlot(0, Item.of(iesId('tacz_9mm'), 5))
      if (inv) for (var k = 0; k < inv.getSlots(); k++) { var s = inv.extractItem(k, 64, true); if (!s.isEmpty() && String(s.getId()) != 'tacz:ammo') tira.push(f + ' ' + s.getId()) }
    })
    ctx.igual('a automação não tira o jogo de estojos nem os materiais', tira.join(', '), '')
  }]
])

// 8 Speed Upgrades: 33 ticks por lote
intSuite('estojos_troca', ctx => [
  [0, () => {
    intPlataforma(ctx.server, IES.X + 40, 150, IES.Z, 4)
    ctx.server.runCommandSilent('setblock ' + (IES.X + 40) + ' 150 ' + IES.Z + ' kubejs:ammo_matrix')
    ctx.v.p = intBot(ctx.server, 'BotTroca', IES.X + 40, 150, IES.Z + 2); ctx.v.p.setInvulnerable(true)
  }],
  [20, () => {
    var p = ctx.v.p, m = ctx.v.m = iraMaquina(ctx, IES.X + 40, IES.Z)
    m.getTraitByName('upgrade_speed').storage.setStackInSlot(0, Item.of('mekanism:upgrade_speed', 8))
    ;[[iesId('tacz_9mm'), 1], ['minecraft:copper_block', 1], ['minecraft:copper_ingot', 6], ['minecraft:gunpowder', 3], [iesId('tacz_22wmr'), 1]].forEach((i, k) => p.getInventory().setItem(9 + k, Item.of(i[0], i[1])))
    m.openUI(p)
  }],
  [5, () => {
    var p = ctx.v.p
    ;[iesId('tacz_9mm'), 'minecraft:copper_block', 'minecraft:copper_ingot', 'minecraft:gunpowder'].forEach(i => iraShift(p, null, i))
    iraEnergia(ctx.v.m, 400000)
  }],
  [25, () => {
    ctx.igual('à mão: o primeiro já foi gasto e o lugar está livre', iraTem(ctx.v.m, 'pattern'), '')
    iraShift(ctx.v.p, null, iesId('tacz_22wmr'))
    ctx.igual('à mão: a outra munição entra com o lote andando', iraTem(ctx.v.m, 'pattern'), iesId('tacz_22wmr') + ' 1')
  }],
  [30, () => {
    ctx.igual('à mão: sai a primeira munição', iesSaida(ctx.v.m), 'tacz:9mm 50')
    iraEnergia(ctx.v.m, 400000); iraShift(ctx.v.p, 'ui:output_0')
  }],
  [60, () => {
    ctx.igual('à mão: depois a segunda, sem mexer na máquina', iesSaida(ctx.v.m), 'tacz:22wmr 50')
    ctx.igual('à mão: um de cada gasto, nada sobra', iraTem(ctx.v.m, 'pattern') + '|' + intConta(ctx.v.p, iesId('tacz_9mm')) + intConta(ctx.v.p, iesId('tacz_22wmr')), '|00')
    iraShift(ctx.v.p, 'ui:output_0')
    // tirar e trocar: 3 de um parados, sem materiais
    ctx.v.m.getTraitByName('pattern').storage.setStackInSlot(0, Item.of(iesId('tacz_9mm'), 3))
  }],
  [5, () => {
    var p = ctx.v.p, g = p.containerMenu, lugar = iraSlot(p, 'ui:pattern_0')
    g.setCarried(Item.of(iesId('tacz_308'), 2)); g.clicked(lugar, 0, IRA.Click.PICKUP, p)
    ctx.igual('clicar com outro na mão troca os dois', iraTem(ctx.v.m, 'pattern') + ' / ' + g.getCarried().getId() + ' ' + Number(g.getCarried().getCount()), iesId('tacz_308') + ' 2 / ' + iesId('tacz_9mm') + ' 3')
    g.setCarried(Item.empty); g.clicked(lugar, 0, IRA.Click.PICKUP, p)
    ctx.igual('e com a mão vazia ele sai', iraTem(ctx.v.m, 'pattern') + '/' + g.getCarried().getId() + ' ' + Number(g.getCarried().getCount()), '/' + iesId('tacz_308') + ' 2')
    g.setCarried(Item.of(iesId('tacz_9mm'), 2)); g.clicked(lugar, 0, IRA.Click.PICKUP, p); g.setCarried(Item.empty)
    iraShift(p, 'ui:pattern_0')
    ctx.igual('shift-clique o devolve ao jogador', iraTem(ctx.v.m, 'pattern') + '|' + intConta(p, iesId('tacz_9mm')), '|2')
    p.closeMenu(); intSai(ctx.server, 'BotTroca')
  }]
])

// baú > funil > máquina > baú: as duas munições seguidas, sem ninguém mexer
intSuite('estojos_funil', ctx => [
  [0, () => {
    var x = IES.X + 60
    intPlataforma(ctx.server, x, 150, IES.Z, 4)
    ;[['150', 'minecraft:barrel'], ['151', 'kubejs:ammo_matrix'], ['152', 'minecraft:hopper[facing=down]'], ['153', 'minecraft:barrel']].forEach(b => ctx.server.runCommandSilent('setblock ' + x + ' ' + b[0] + ' ' + IES.Z + ' ' + b[1]))
    // outra máquina, parada e cheia, com um funil embaixo: nada pode descer
    ctx.server.runCommandSilent('setblock ' + (x + 2) + ' 150 ' + IES.Z + ' minecraft:hopper[facing=down]')
    ctx.server.runCommandSilent('setblock ' + (x + 2) + ' 151 ' + IES.Z + ' kubejs:ammo_matrix')
  }],
  [20, () => {
    var x = IES.X + 60, m = ctx.v.m = IRA.IM.ofMachine(ctx.level, new INT_BlockPos(x, 151, IES.Z)).get(), q = IRA.IM.ofMachine(ctx.level, new INT_BlockPos(x + 2, 151, IES.Z)).get()
    ctx.v.parada = q
    q.getTraitByName('pattern').storage.setStackInSlot(0, Item.of(iesId('tacz_9mm'), 4)); q.getTraitByName('input').storage.setStackInSlot(0, Item.of('minecraft:copper_block', 4))
    m.getTraitByName('upgrade_speed').storage.setStackInSlot(0, Item.of('mekanism:upgrade_speed', 8)); iraEnergia(m, 400000)
    var bau = ctx.level.getBlock(x, 153, IES.Z).getInventory('up')
    ;[[iesId('tacz_9mm'), 1], ['minecraft:copper_block', 1], ['minecraft:copper_ingot', 1], ['minecraft:gunpowder', 2], [iesId('tacz_22wmr'), 1], ['minecraft:copper_ingot', 5], ['minecraft:gunpowder', 1]].forEach((i, k) => bau.setStackInSlot(k, Item.of(i[0], i[1])))
  }],
  [100, () => iraEnergia(ctx.v.m, 400000)],
  [100, () => iraEnergia(ctx.v.m, 400000)],
  [150, () => {
    var x = IES.X + 60
    ctx.igual('com funil: saem as duas munições, uma depois da outra', iesDentro(ctx.level, x, 150, IES.Z), 'tacz:22wmr 50, tacz:9mm 50')
    ctx.igual('com funil: nada fica pelo caminho', iesDentro(ctx.level, x, 153, IES.Z) + '|' + iesDentro(ctx.level, x, 152, IES.Z) + '|' + iraTem(ctx.v.m, 'pattern'), '||')
    ctx.igual('funil embaixo de uma máquina parada não tira nada', iesDentro(ctx.level, x + 2, 150, IES.Z) + '|' + iraTem(ctx.v.parada, 'pattern'), '|' + iesId('tacz_9mm') + ' 4')
    // sobra de uma munição no lugar: a outra espera no funil, e entra quando a sobra é gasta ou sai à mão
    ctx.v.m.getTraitByName('pattern').storage.setStackInSlot(0, Item.of(iesId('tacz_9mm'), 1))
    ctx.level.getBlock(x, 153, IES.Z).getInventory('up').setStackInSlot(0, Item.of(iesId('tacz_22wmr'), 1))
  }],
  [60, () => {
    ctx.igual('com sobra de outra munição, o novo espera no funil sem se perder', iesDentro(ctx.level, IES.X + 60, 152, IES.Z) + '|' + iraTem(ctx.v.m, 'pattern'), iesId('tacz_22wmr') + ' 1|' + iesId('tacz_9mm') + ' 1')
    ctx.v.m.getTraitByName('pattern').storage.setStackInSlot(0, Item.empty)
  }],
  [40, () => ctx.igual('tirada a sobra, ele entra', iraTem(ctx.v.m, 'pattern'), iesId('tacz_22wmr') + ' 1')]
])
