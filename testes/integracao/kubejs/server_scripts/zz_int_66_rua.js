// SÓ NO SERVIDOR DE TESTE. Integração: objetos de rua registrados, com colisão, cor de mapa e loot de verdade.

const RUA_Regs = Java.loadClass('net.minecraftforge.registries.ForgeRegistries')
const RUA_Ctx = Java.loadClass('net.minecraft.world.phys.shapes.CollisionContext')

intSuite('rua', c => {
  var pos = (x, z) => new INT_BlockPos(x, 200, z)
  var poe = (x, z, q) => c.server.runCommandSilent('setblock ' + x + ' 200 ' + z + ' ' + q)
  var id = (x, z) => String(c.level.getBlock(x, 200, z).id)
  var vazio = (x, z) => c.level.getBlockState(pos(x, z)).getCollisionShape(c.level, pos(x, z), RUA_Ctx.empty()).isEmpty()
  return [
    [0, () => {
      intPlataforma(c.server, 0, 200, 0, 12)
      intLimpa(c.level, 0, 200, 0, 14)
      var n = 0
      RUA_Regs.BLOCKS.getKeys().forEach(k => { if (/^apocalypse:(cargo|dead_tree|leaf_litter|parking_meter|power_pole|sign_|street_light)/.test(String(k))) n++ })
      c.ok('os blocos de rua estão no registro', n > 200, n)
      poe(0, 0, 'apocalypse:cargo_1[facing=east,part=0]')
      poe(2, 0, 'apocalypse:leaf_litter[facing=south,part=3]')
      poe(4, 0, 'apocalypse:puddle[facing=north,part=8]')
      poe(6, 0, 'apocalypse:parking_meter_1[facing=west]')
    }],
    [2, () => {
      c.igual('contêiner', id(0, 0), 'apocalypse:cargo_1')
      c.igual('folhas com a última parte', id(2, 0), 'apocalypse:leaf_litter')
      c.igual('poça com a última parte', id(4, 0), 'apocalypse:puddle')
      c.igual('parquímetro', id(6, 0), 'apocalypse:parking_meter_1')
      c.ok('contêiner segura o jogador', !vazio(0, 0))
      c.ok('folhas não seguram ninguém', vazio(2, 0))
      c.ok('poça não segura ninguém', vazio(4, 0))
      var planta = c.level.getBlockState(pos(2, 0)).getMapColor(c.level, pos(2, 0))
      c.ok('folhas contam como planta para o vento do Weather2', planta == Java.loadClass('net.minecraft.world.level.material.MapColor').PLANT)
      for (var i = 0; i < 40; i++) { poe(8, 0, 'apocalypse:cargo_1[facing=east,part=0]'); c.level.destroyBlock(pos(8, 0), true) }
    }],
    [2, () => {
      var q = intItensNoChao(c.level, 0, 200, 0, 14), l = Object.keys(q)
      c.ok('contêiner quebrado solta sucata de ferro', (q['minecraft:iron_nugget'] || 0) > 0, JSON.stringify(q))
      c.ok('e nada além de ferro', l.every(k => k.indexOf('iron') >= 0), l.join(' '))
      intLimpa(c.level, 0, 200, 0, 14)
      c.server.runCommandSilent('fill 0 200 0 8 200 0 air')
    }]
  ]
})
