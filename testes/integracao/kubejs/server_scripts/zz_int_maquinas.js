// SÓ NO SERVIDOR DE TESTE. A prensa carrega com o modelo novo, não tapa o vizinho e continua com o inventário; os fornos seguem funcionando.
intSuite('maquinas', ctx => [
  [0, () => {
    intPlataforma(ctx.server, 3200, 150, 3000, 4)
    ctx.server.runCommandSilent('setblock 3200 150 3000 kubejs:ammo_matrix')
    ;['minecraft:furnace', 'ironfurnaces:iron_furnace', 'ironfurnaces:obsidian_furnace'].forEach((id, i) => ctx.server.runCommandSilent('setblock ' + (3202 + i) + ' 150 3000 ' + id))
  }],
  [20, () => {
    var b = ctx.level.getBlock(3200, 150, 3000)
    ctx.igual('a prensa existe', b.id, 'kubejs:ammo_matrix')
    ctx.ok('a prensa não esconde o bloco ao lado', !b.blockState.canOcclude())
    ctx.ok('a prensa tem inventário', b.inventory != null)
    ctx.igual('forno comum', ctx.level.getBlock(3202, 150, 3000).id, 'minecraft:furnace')
    ctx.igual('forno de ferro', ctx.level.getBlock(3203, 150, 3000).id, 'ironfurnaces:iron_furnace')
    ctx.igual('forno de obsidiana', ctx.level.getBlock(3204, 150, 3000).id, 'ironfurnaces:obsidian_furnace')
    ctx.level.getBlock(3202, 150, 3000).mergeEntityData({ Items: [{ Slot: 0, id: 'minecraft:raw_iron', Count: 1 }, { Slot: 1, id: 'minecraft:coal', Count: 1 }] })
  }],
  [260, () => {
    var d = String(ctx.level.getBlock(3202, 150, 3000).entityData)
    ctx.ok('o forno comum funde', d.indexOf('minecraft:iron_ingot') >= 0, d)
  }]
])
