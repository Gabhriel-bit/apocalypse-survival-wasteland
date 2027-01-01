// SÓ NO SERVIDOR DE TESTE. Round Assembler com um jogador na tela: shift-clique, arrastar, o que o visor mostra em cada estado e, no par
// prensa_antes/prensa_depois (--antes-com), a máquina de um mundo de outra versão com tudo o que tinha dentro.
// Receita usada: .22 WMR, 5 lingotes de cobre + 1 pólvora = 50 balas em 333 ticks a 100 FE/t
const IRA = { rec: 'kubejs:ammo_matrix_recipe_tacz_22wmr', GUARDA: ['9mm', '556x45', '308', '50bmg'].map(n => 'kubejs:ammo_matrix_recipe_tacz_' + n), Click: Java.loadClass('net.minecraft.world.inventory.ClickType'), Int: Java.loadClass('net.minecraft.nbt.IntTag'), IM: Java.loadClass('com.lowdragmc.mbd2.api.machine.IMachine') }

function iraMaquina(ctx, x, z) { return IRA.IM.ofMachine(ctx.level, new INT_BlockPos(x, 150, z)).get() }
function iraEnergia(m, n) { m.getTraitByName('energy').storage.deserializeNBT(IRA.Int.valueOf(n)) }
function iraFe(m) { return Number(m.getTraitByName('energy').storage.getEnergyStored()) }
function iraTem(m, trait, i) { var s = m.getTraitByName(trait).storage.getStackInSlot(i || 0); return s.isEmpty() ? '' : String(s.getId()) + ' ' + Number(s.getCount()) }
// o que foi guardado no baú (um de cada nível)
function iraBau(ctx) { var inv = ctx.level.getBlock(3282, 150, 3000).getInventory('up'); return IRA.GUARDA.map((n, i) => { var s = inv.getStackInSlot(i); return s.getId() + ' ' + Number(s.getCount()) }).join(', ') }
// o visor: cinco medidores invisíveis, na ordem estado, %, ticks que faltam, FE, FE/t
function iraVisor(p) {
  var l = [], ws = p.containerMenu.getModularUI().mainGroup.widgets
  for (var i = 0; i < ws.size(); i++) if (!ws.get(i).isVisible()) l.push(Number(ws.get(i).getLastProgressValue()))
  return l
}
function iraIdDe(p, slot) { var w = p.containerMenu.getModularUI().getSlotMap().get(slot); return w == null ? '' : String(w.getId()) }
// o slot da tela com esse id de widget, ou (sem id) o do inventário do jogador que tem o item
function iraSlot(p, id, item) {
  var ss = p.containerMenu.slots
  for (var i = 0; i < ss.size(); i++) {
    var d = iraIdDe(p, ss.get(i))
    if (id ? d == id : d.indexOf('player_inv') == 0 && String(ss.get(i).getItem().getId()) == item) return i
  }
  return -1
}
function iraShift(p, id, item) { var i = iraSlot(p, id, item); if (i >= 0) p.containerMenu.clicked(i, 0, IRA.Click.QUICK_MOVE, p); return i }

intSuite('prensa_tela', ctx => [
  [0, () => {
    intPlataforma(ctx.server, 3240, 150, 3000, 4)
    ctx.server.runCommandSilent('setblock 3240 150 3000 kubejs:ammo_matrix')
    ctx.v.p = intBot(ctx.server, 'BotPrensa', 3240, 150, 3002)
    ctx.v.p.setInvulnerable(true)
  }],
  [20, () => {
    var p = ctx.v.p, m = iraMaquina(ctx, 3240, 3000)
    ctx.v.m = m
    ;[[IRA.rec, 4], ['minecraft:copper_ingot', 20], ['minecraft:gunpowder', 4], ['mekanism:upgrade_speed', 2], ['mekanism:upgrade_energy', 1]].forEach((i, k) => p.getInventory().setItem(9 + k, Item.of(i[0], i[1])))
    m.openUI(p)
  }],
  [5, () => {
    var p = ctx.v.p, ui = p.containerMenu.getModularUI()
    ctx.ok('a tela abre', ui != null)
    ctx.igual('tamanho da tela', ui.getWidth() + 'x' + ui.getHeight(), '240x210')
    ctx.igual('slots na tela', p.containerMenu.slots.size(), 49)
    ctx.igual('visor com a máquina vazia e sem energia', iraVisor(p).join(' '), '2 0 0 0 0')
    iraShift(p, null, IRA.rec); iraShift(p, null, 'minecraft:copper_ingot'); iraShift(p, null, 'minecraft:gunpowder')
    iraShift(p, null, 'mekanism:upgrade_speed'); iraShift(p, null, 'mekanism:upgrade_energy')
    ctx.igual('shift-clique: a receita vai para o slot dela', iraTem(ctx.v.m, 'pattern'), IRA.rec + ' 4')
    ctx.igual('shift-clique: os materiais vão para o grid', iraTem(ctx.v.m, 'input', 0) + ', ' + iraTem(ctx.v.m, 'input', 1), 'minecraft:copper_ingot 20, minecraft:gunpowder 4')
    ctx.igual('shift-clique: cada upgrade no seu slot', iraTem(ctx.v.m, 'upgrade_speed') + ', ' + iraTem(ctx.v.m, 'upgrade_energy'), 'mekanism:upgrade_speed 2, mekanism:upgrade_energy 1')
  }],
  [15, () => {
    // 2 Speed e 1 Energy: 100 x 10^(3/8) = 237 FE/t
    ctx.igual('visor com tudo no lugar e sem energia', iraVisor(ctx.v.p).join(' '), '2 0 0 0 237')
    iraEnergia(ctx.v.m, 400000)
  }],
  [40, () => {
    var v = iraVisor(ctx.v.p), l = ctx.v.m.getRecipeLogic()
    ctx.ok('trabalha com energia', l.isWorking())
    ctx.igual('visor: trabalhando, com o consumo da receita', v[0] + ' ' + v[4], '1 237')
    ctx.ok('visor: progresso e tempo batem com a máquina', v[1] > 0 && Math.abs(v[2] - (l.getDuration() - l.getProgress())) <= 1 && Math.abs(v[1] - Math.floor(100 * l.getProgress() / l.getDuration())) <= 1, v.join(' ') + ' de ' + l.getProgress() + '/' + l.getDuration())
    ctx.ok('visor: a energia cai', v[3] < 400000 && Math.abs(v[3] - iraFe(ctx.v.m)) <= 237, v[3])
    ctx.igual('os upgrades valem: 333 x 10^(-2/8) ticks', Number(l.getDuration()), 187)
    ctx.igual('o lote gastou uma receita e os materiais', iraTem(ctx.v.m, 'pattern') + ', ' + iraTem(ctx.v.m, 'input', 0) + ', ' + iraTem(ctx.v.m, 'input', 1), IRA.rec + ' 3, minecraft:copper_ingot 15, minecraft:gunpowder 3')
    iraEnergia(ctx.v.m, 100)
  }],
  [5, () => {
    var v = iraVisor(ctx.v.p)
    ctx.ok('visor: sem energia no meio do lote, com o que falta', v[0] == 2 && v[1] > 0 && v[2] > 0 && v[3] == 100 && v[4] == 237, v.join(' '))
    iraEnergia(ctx.v.m, 400000)
    // arrastar 9 pólvoras por três lugares vazios do grid
    var p = ctx.v.p, g = p.containerMenu
    g.setCarried(Item.of('minecraft:iron_nugget', 9))
    g.clicked(-999, 0, IRA.Click.QUICK_CRAFT, p)
    ;[6, 7, 8].forEach(i => g.clicked(iraSlot(p, 'ui:input_' + i), 1, IRA.Click.QUICK_CRAFT, p))
    g.clicked(-999, 2, IRA.Click.QUICK_CRAFT, p)
    ctx.igual('arrastar reparte pelos lugares do grid', [6, 7, 8].map(i => iraTem(ctx.v.m, 'input', i)).join(', '), 'minecraft:iron_nugget 3, minecraft:iron_nugget 3, minecraft:iron_nugget 3')
    ctx.ok('nada fica no cursor', g.getCarried().isEmpty())
    ;[6, 7, 8].forEach(i => iraShift(p, 'ui:input_' + i))
    ctx.igual('shift-clique no grid devolve ao jogador', intConta(p, 'minecraft:iron_nugget'), 9)
    g.setCarried(Item.of(IRA.rec, 1)); g.clicked(iraSlot(p, 'ui:input_5'), 0, IRA.Click.PICKUP, p)
    ctx.igual('o grid recusa a receita', iraTem(ctx.v.m, 'input', 5), '')
    g.setCarried(Item.of('minecraft:dirt', 1)); g.clicked(iraSlot(p, 'ui:output_0'), 0, IRA.Click.PICKUP, p)
    ctx.igual('a saída não aceita item', iraTem(ctx.v.m, 'output'), '')
    g.setCarried(Item.empty)
  }],
  [230, () => {
    ctx.igual('um lote: 50 balas', iraTem(ctx.v.m, 'output'), 'tacz:ammo 50')
    ctx.igual('visor: saída cheia', iraVisor(ctx.v.p).slice(0, 3).join(' '), '3 0 0')
    ctx.v.shift = iraShift(ctx.v.p, 'ui:output_0')
    ctx.igual('shift-clique na saída leva as balas', iraTem(ctx.v.m, 'output') + '|' + intConta(ctx.v.p, 'tacz:ammo'), '|50')
  }],
  [20, () => {
    ctx.igual('com a saída livre volta a trabalhar', iraVisor(ctx.v.p)[0], 1)
    ctx.v.p.closeMenu()
    intSai(ctx.server, 'BotPrensa')
  }]
])

// mundo de outra versão: monta a máquina com o pack antigo e a confere com o novo
intSuite('prensa_antes', ctx => [
  [0, () => { intPlataforma(ctx.server, 3280, 150, 3000, 4); ctx.server.runCommandSilent('setblock 3280 150 3000 kubejs:ammo_matrix'); ctx.server.runCommandSilent('setblock 3282 150 3000 minecraft:barrel') }],
  [20, () => {
    var m = iraMaquina(ctx, 3280, 3000), poe = (t, i, s) => m.getTraitByName(t).storage.setStackInSlot(i, s), bau = ctx.level.getBlock(3282, 150, 3000).getInventory('up')
    IRA.GUARDA.forEach((n, i) => bau.setStackInSlot(i, Item.of(n, 3 + i)))
    poe('upgrade_speed', 0, Item.of('mekanism:upgrade_speed', 3)); poe('upgrade_energy', 0, Item.of('mekanism:upgrade_energy', 5))
    poe('input', 0, Item.of('minecraft:copper_ingot', 40)); poe('input', 8, Item.of('minecraft:gunpowder', 9)); poe('pattern', 0, Item.of(IRA.rec, 7)); iraEnergia(m, 123456)
  }],
  [30, () => {
    var m = iraMaquina(ctx, 3280, 3000)
    ctx.ok('trabalha na versão antiga', m.getRecipeLogic().isWorking())
    iraEnergia(m, 0)      // para no meio do lote: o que se guarda não muda até fechar
  }],
  [20, () => { ctx.igual('guardado', iraTem(iraMaquina(ctx, 3280, 3000), 'pattern'), IRA.rec + ' 6'); ctx.igual('no baú', iraBau(ctx), IRA.GUARDA.map((n, i) => n + ' ' + (3 + i)).join(', ')) }]
])
intSuite('prensa_depois', ctx => [
  [0, () => { ctx.server.runCommandSilent('forceload add 3276 2996 3284 3004'); ctx.v.p = intBot(ctx.server, 'BotPrensa', 3280, 150, 3002); ctx.v.p.setInvulnerable(true) }],
  [40, () => {
    var m = iraMaquina(ctx, 3280, 3000)
    ctx.igual('o bloco continua', ctx.level.getBlock(3280, 150, 3000).id, 'kubejs:ammo_matrix')
    ctx.igual('com tudo dentro', ['pattern', 'upgrade_speed', 'upgrade_energy'].map(t => iraTem(m, t)).concat([iraTem(m, 'input', 0), iraTem(m, 'input', 8)]).join(', '),
      IRA.rec + ' 6, mekanism:upgrade_speed 3, mekanism:upgrade_energy 5, minecraft:copper_ingot 35, minecraft:gunpowder 8')
    ctx.igual('o baú também', iraBau(ctx), IRA.GUARDA.map((n, i) => n + ' ' + (3 + i)).join(', '))
    m.openUI(ctx.v.p)
  }],
  [10, () => { ctx.igual('a tela nova abre, sem energia', iraVisor(ctx.v.p)[0], 2); iraEnergia(iraMaquina(ctx, 3280, 3000), 400000) }],
  [30, () => { ctx.ok('e volta a trabalhar', iraMaquina(ctx, 3280, 3000).getRecipeLogic().isWorking()); ctx.igual('visor', iraVisor(ctx.v.p)[0], 1) }],
  [260, () => { ctx.ok('termina o lote', iraTem(iraMaquina(ctx, 3280, 3000), 'output').indexOf('tacz:ammo') == 0, iraTem(iraMaquina(ctx, 3280, 3000), 'output'))
    ctx.igual('o lote que estava no meio não gasta outro', iraTem(iraMaquina(ctx, 3280, 3000), 'pattern'), IRA.rec + ' 6')
    // um dos guardados no baú faz munição como os novos
    var m = iraMaquina(ctx, 3280, 3000), st = (t, i, s) => m.getTraitByName(t).storage.setStackInSlot(i, s)
    st('output', 0, Item.empty); for (var i = 0; i < 9; i++) st('input', i, Item.empty)
    st('pattern', 0, ctx.level.getBlock(3282, 150, 3000).getInventory('up').extractItem(0, 1, false)); st('input', 0, Item.of('minecraft:copper_block')); st('input', 1, Item.of('minecraft:copper_ingot')); st('input', 2, Item.of('minecraft:gunpowder', 2)); iraEnergia(m, 400000)
  }],
  [300, () => {
    ctx.igual('o do baú faz a munição dele', iraTem(iraMaquina(ctx, 3280, 3000), 'output') + iraTem(iraMaquina(ctx, 3280, 3000), 'pattern'), 'tacz:ammo 50'); ctx.v.p.closeMenu(); intSai(ctx.server, 'BotPrensa') }]
])
