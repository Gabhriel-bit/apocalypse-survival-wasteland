// SÓ NO SERVIDOR DE TESTE. As quatro pás dobráveis (paxels de pedra, ferro, diamante e netherita): números, receitas, o que cada nível
// quebra, árvore, móvel, Apotheosis. paxels_antes e paxels_depois: a de ferro feita na versão anterior continua igual no mundo atualizado
// (roda.py --antes-com WORKTREE_VELHA --suites paxels_antes).
const PAX = { x: 2400, y: 200, z: 0, N: ['stone', 'iron', 'diamond', 'netherite'], Atr: Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes'), Mao: Java.loadClass('net.minecraft.world.entity.EquipmentSlot'), Acao: Java.loadClass('net.minecraftforge.common.ToolActions') }
function paxId(n) { return 'mekanismtools:' + n + '_paxel' }
function paxSoma(s, atr) { var t = 0; s.getAttributeModifiers(PAX.Mao.MAINHAND).get(atr).forEach(m => { t += Number(m.getAmount()) }); return Math.round(t * 100) / 100 }
// dano e golpes por segundo que o jogador lê no objeto
function paxDano(id) { return 1 + paxSoma(Item.of(id), PAX.Atr.ATTACK_DAMAGE) }
function paxVel(id) { return Math.round((4 + paxSoma(Item.of(id), PAX.Atr.ATTACK_SPEED)) * 100) / 100 }
function paxPoe(c, i, id) { c.server.runCommandSilent('setblock ' + (PAX.x + i) + ' ' + PAX.y + ' ' + PAX.z + ' ' + id) }
function paxB(c, i, y) { return String(c.level.getBlock(PAX.x + i, PAX.y + (y || 0), PAX.z).id) }

intSuite('paxels', c => {
  var P = [[0, () => {
    intPlataforma(c.server, PAX.x + 20, PAX.y, PAX.z, 40); intLimpa(c.level, PAX.x + 20, PAX.y, PAX.z, 40)
    c.v.p = intBot(c.server, 'BotPaxel', PAX.x, PAX.y, PAX.z + 2); c.v.p.getInventory().clearContent()
    var quer = { stone: [8, 0.8, 262, 5], iron: [8, 0.9, 500, 14], diamond: [8, 1, 3122, 10], netherite: [9, 1, 4062, 15] }
    PAX.N.forEach(n => {
      var id = paxId(n), s = Item.of(id), q = quer[n]
      console.info('[PAXEL] ' + n + ' dano ' + paxDano(id) + ' vel ' + paxVel(id) + ' usos ' + s.getMaxDamage() + ' | espada ' + paxDano('minecraft:' + n + '_sword') + ' x ' + paxVel('minecraft:' + n + '_sword') + ' | machado ' + paxDano('minecraft:' + n + '_axe') + ' x ' + paxVel('minecraft:' + n + '_axe') + ' | usos da picareta ' + Item.of('minecraft:' + n + '_pickaxe').getMaxDamage())
      c.igual(n + ': dano, golpes por segundo, usos e encantabilidade', [paxDano(id), paxVel(id), s.getMaxDamage(), s.getItem().getEnchantmentValue(s)].join(), q.join())
      ;['_sword', '_axe'].forEach(t => c.ok(n + ': rende menos que ' + t, paxDano(id) * paxVel(id) < paxDano('minecraft:' + n + t) * paxVel('minecraft:' + n + t) - 0.01 && paxDano(id) <= paxDano('minecraft:' + n + '_axe')))
      ;['axes', 'pickaxes', 'shovels'].forEach(t => c.ok(n + ': etiqueta ' + t, s.hasTag('minecraft:' + t)))
      ;['AXE_DIG', 'PICKAXE_DIG', 'SHOVEL_DIG', 'AXE_STRIP', 'SHOVEL_FLATTEN'].forEach(a => c.ok(n + ': ação ' + a, s.canPerformAction(PAX.Acao[a])))
      c.igual(n + ': desmonta como o machado', global.DES.herramienta(id), 'sierra')
    })
  }], [1, () => {
    // receitas: só a do pack, com as três ferramentas do nível; netherita na mesa de ferraria
    var acesso = c.server.registryAccess(), sai = {}, usa = []
    c.server.getRecipeManager().getRecipes().forEach(r => { var s = ''; try { s = String(r.getResultItem(acesso).id) } catch (e) { return } if (/^mekanismtools:.*_paxel$/.test(s)) (sai[s] = sai[s] || []).push(r) })
    c.igual('só os quatro têm receita', Object.keys(sai).sort().join(), PAX.N.map(paxId).sort().join())
    ;['stone', 'iron', 'diamond'].forEach(n => {
      var l = sai[paxId(n)] || []; c.igual(n + ': uma receita', l.length, 1)
      var pede = []; l[0].getIngredients().forEach(g => { var a = ['minecraft:' + n + '_axe', 'minecraft:' + n + '_pickaxe', 'minecraft:' + n + '_shovel', 'minecraft:stick'].filter(i => g.test(Item.of(i))); if (a.length) pede.push(a[0].split(':')[1]) })
      c.igual(n + ': machado, picareta, pá e dois gravetos', pede.join(), [n + '_axe', n + '_pickaxe', n + '_shovel', 'stick', 'stick'].join())
      c.igual(n + ': sai um só', l[0].getResultItem(acesso).getCount(), 1)
    })
    var t = sai[paxId('netherite')] || []; c.igual('netherita: uma receita', t.length, 1)
    c.ok('netherita: modelo, pá de diamante e um lingote', t[0].isTemplateIngredient(Item.of('minecraft:netherite_upgrade_smithing_template')) && t[0].isBaseIngredient(Item.of(paxId('diamond'))) && t[0].isAdditionIngredient(Item.of('minecraft:netherite_ingot')) && !t[0].isBaseIngredient(Item.of(paxId('iron'))))
  }], [1, () => {
    var LC = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.loot.LootCategory'), EH = Java.loadClass('net.minecraft.world.item.enchantment.Enchantments')
    var cat = id => String(LC.forItem(Item.of(id)).getName())
    PAX.N.forEach(n => { var s = Item.of(paxId(n))
      c.igual(n + ': categoria do Apotheosis igual à da picareta do nível', cat(paxId(n)), cat('minecraft:' + n + '_pickaxe'))
      c.igual(n + ': aceita os encantamentos de ferramenta', ['BLOCK_EFFICIENCY', 'BLOCK_FORTUNE', 'SILK_TOUCH', 'UNBREAKING', 'MENDING'].filter(e => !EH[e].canEnchant(s)).join(), '')
    })
  }]]
  // o que cada nível pode e não pode: [bloco, solta com pedra, ferro, diamante, netherita]
  var T = [['minecraft:stone', 1, 1, 1, 1], ['minecraft:iron_ore', 1, 1, 1, 1], ['minecraft:diamond_ore', 0, 1, 1, 1], ['minecraft:obsidian', 0, 0, 1, 1], ['minecraft:ancient_debris', 0, 0, 1, 1], ['minecraft:oak_planks', 1, 1, 1, 1], ['minecraft:dirt', 1, 1, 1, 1], ['minecraft:gravel', 1, 1, 1, 1], ['minecraft:snow_block', 1, 1, 1, 1]]
  PAX.N.forEach((n, k) => {
    P.push([2, () => {
      c.v.p.setItemInHand(INT_Mao.MAIN_HAND, Item.of(paxId(n))); intLeva(c.v.p, PAX.x + 4, PAX.y, PAX.z + 3)
      T.forEach((q, i) => paxPoe(c, i, q[0]))
      T.forEach((q, i) => { var e = c.level.getBlockState(new INT_BlockPos(PAX.x + i, PAX.y, PAX.z)), ferr = i < 5 ? '_pickaxe' : i == 5 ? '_axe' : '_shovel'
        var v = s => Number(s.getDestroySpeed(e)); c.igual(n + ' em ' + q[0].split(':')[1] + ': mesma velocidade da ferramenta do nível', v(Item.of(paxId(n))), v(Item.of('minecraft:' + n + ferr))) })
      c.v.solta = []
      T.forEach((q, i) => { intLimpa(c.level, PAX.x + 4, PAX.y, PAX.z, 8); c.v.p.getInventory().items.forEach((s, j) => { }); var b = new INT_BlockPos(PAX.x + i, PAX.y, PAX.z); c.v.p.gameMode.destroyBlock(b); c.v.solta.push(Object.keys(intItensNoChao(c.level, PAX.x + 4, PAX.y, PAX.z, 8)).length > 0 ? 1 : 0) })
    }], [1, () => {
      c.igual(n + ': quebra e solta', c.v.solta.join(''), T.map(q => q[k + 1]).join(''))
      c.igual(n + ': gastou um uso por bloco', c.v.p.getMainHandItem().getDamageValue(), T.length); intLimpa(c.level, PAX.x + 4, PAX.y, PAX.z, 8)
    }])
  })
  // clique direito: descasca o tronco e faz o caminho
  P.push([2, () => {
    paxPoe(c, 14, 'minecraft:oak_log'); paxPoe(c, 16, 'minecraft:grass_block'); var p = c.v.p; p.setItemInHand(INT_Mao.MAIN_HAND, Item.of(paxId('iron')))
    intLeva(p, PAX.x + 15, PAX.y, PAX.z + 3)
    ;[14, 16].forEach(i => p.gameMode.useItemOn(p, c.level, p.getMainHandItem(), INT_Mao.MAIN_HAND, new INT_Toque(new INT_Vec3(PAX.x + i + 0.5, PAX.y + 1, PAX.z + 0.5), INT_Dir.UP, new INT_BlockPos(PAX.x + i, PAX.y, PAX.z), false)))
    c.igual('descasca o tronco', paxB(c, 14), 'minecraft:stripped_oak_log'); c.igual('abre caminho na grama', paxB(c, 16), 'minecraft:dirt_path')
  }], [2, () => {
    // árvore: a derrubada inteira do Tree Harvester vale como com o machado
    for (var h = 0; h < 6; h++) c.server.runCommandSilent('setblock ' + (PAX.x + 24) + ' ' + (PAX.y + h) + ' ' + PAX.z + ' minecraft:oak_log')
    c.server.runCommandSilent('setblock ' + (PAX.x + 24) + ' ' + (PAX.y - 1) + ' ' + PAX.z + ' minecraft:dirt')
    c.server.runCommandSilent('fill ' + (PAX.x + 22) + ' ' + (PAX.y + 4) + ' ' + (PAX.z - 2) + ' ' + (PAX.x + 26) + ' ' + (PAX.y + 7) + ' ' + (PAX.z + 2) + ' minecraft:oak_leaves replace minecraft:air')
    var p = c.v.p; p.setItemInHand(INT_Mao.MAIN_HAND, Item.of(paxId('iron'))); intLeva(p, PAX.x + 24, PAX.y, PAX.z + 3)
  }], [5, () => { c.v.p.gameMode.destroyBlock(new INT_BlockPos(PAX.x + 24, PAX.y, PAX.z)) }], [40, () => {
    var ficou = 0; for (var h = 0; h < 6; h++) if (paxB(c, 24, h) == 'minecraft:oak_log') ficou++
    c.igual('a árvore cai inteira', ficou, 0)
    // móvel: a mesa se desmonta com a pá dobrável, e o bônus de machado do Carpenter a reconhece
    paxPoe(c, 32, 'doomsday_decoration:table'); var p = c.v.p, m = new INT_BlockPos(PAX.x + 32, PAX.y, PAX.z)
    regGuarda(c.server).putBoolean('v' + regChave(c.level, PAX.x + 32, PAX.y, PAX.z), true)
    intLeva(p, PAX.x + 32, PAX.y, PAX.z + 3); p.setItemInHand(INT_Mao.MAIN_HAND, Item.of(paxId('netherite')))
    p.gameMode.useItemOn(p, c.level, p.getMainHandItem(), INT_Mao.MAIN_HAND, new INT_Toque(new INT_Vec3(PAX.x + 32.5, PAX.y + 0.5, PAX.z + 1), INT_Dir.SOUTH, m, false))
    c.igual('começa a desmontar a mesa', Object.keys(global.DES.obras).length, 1); c.ok('conta como machado para o Carpenter', clsMachado(p))
  }], [170, () => {
    c.ok('a mesa virou resto', paxB(c, 32) != 'doomsday_decoration:table' && paxB(c, 32).indexOf('wrecked') >= 0, paxB(c, 32)); c.ok('e gastou a ferramenta', c.v.p.getMainHandItem().getDamageValue() > 0)
  }], [1, () => {
    // infectados: nenhum nível na lista deles nem na dos conjuntos por dia
    var L = JsonIO.read('config/improvedmobs/equipment.json'); c.igual('fora da mão dos infectados', Object.keys(L.MAINHAND).filter(i => String(i).indexOf('paxel') >= 0).join(), '')
    intLimpa(c.level, PAX.x + 20, PAX.y, PAX.z, 40)
  }])
  return P
})

const PAX_V = '{Damage:123,RepairCost:3,display:{Name:\'{"text":"A de sempre"}\'},Enchantments:[{id:"minecraft:efficiency",lvl:4s},{id:"minecraft:unbreaking",lvl:3s}]}'
intSuite('paxels_antes', c => [[0, () => {
  intPlataforma(c.server, PAX.x, PAX.y, PAX.z, 6); var b = c.level.getBlock(PAX.x, PAX.y, PAX.z); b.set('minecraft:chest')
  b.inventory.setStackInSlot(0, Item.of('mekanismtools:iron_paxel', PAX_V)); b.inventory.setStackInSlot(1, Item.of('mekanismtools:diamond_paxel', PAX_V)); b.entity.setChanged()
  c.igual('o de ferro está no baú', String(b.inventory.getStackInSlot(0).id), 'mekanismtools:iron_paxel'); console.info('[PAXEL] antes: dano ' + paxDano('mekanismtools:iron_paxel') + ' vel ' + paxVel('mekanismtools:iron_paxel'))
  c.server.persistentData.putString('paxel_antes', String(b.inventory.getStackInSlot(0).nbt)); c.server.runCommandSilent('save-all flush')
}]])
intSuite('paxels_depois', c => [[20, () => {
  var i = c.level.getBlock(PAX.x, PAX.y, PAX.z).inventory
  ;['iron', 'diamond'].forEach((n, k) => { c.igual(n + ' continua no baú', String(i.getStackInSlot(k).id), paxId(n)); c.igual(n + ': nome, encantamentos e desgaste iguais', String(i.getStackInSlot(k).nbt), c.server.persistentData.getString('paxel_antes')) })
  var p = intBot(c.server, 'BotPaxelV', PAX.x + 2, PAX.y, PAX.z), s = i.getStackInSlot(0).copy(); p.setItemInHand(INT_Mao.MAIN_HAND, s)
  c.server.runCommandSilent('setblock ' + (PAX.x + 3) + ' ' + PAX.y + ' ' + PAX.z + ' minecraft:stone'); p.gameMode.destroyBlock(new INT_BlockPos(PAX.x + 3, PAX.y, PAX.z))
  c.igual('e continua picando', String(c.level.getBlock(PAX.x + 3, PAX.y, PAX.z).id), 'minecraft:air'); c.igual('com os números novos', paxDano(paxId('iron')) + ' ' + paxVel(paxId('iron')), '8 0.9')
}]])
