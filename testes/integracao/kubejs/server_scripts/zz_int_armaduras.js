// SÓ NO SERVIDOR DE TESTE. O escudo comum ganha o desenho uma vez; ids, proteção e resistência das armaduras não mudam.
intSuite('armaduras', ctx => [
  [0, () => {
    intPlataforma(ctx.server, 3000, 150, 3000, 4)
    ctx.v.p = intBot(ctx.server, 'Escudeiro', 3000, 150, 3000)
  }],
  [20, () => {
    ctx.v.p.getInventory().clearContent()
    ctx.v.p.give(Item.of('minecraft:shield'))
    ctx.v.p.give(Item.of('minecraft:shield', '{CustomModelData:2,Damage:7}'))
    ctx.v.p.give(Item.of('mekanismtools:steel_shield'))
  }],
  [20, () => {
    var inv = ctx.v.p.getInventory(), nu = null, dois = null, aco = null
    for (var i = 0; i < inv.getContainerSize(); i++) {
      var s = inv.getItem(i), id = String(s.getId())
      if (id == 'mekanismtools:steel_shield') aco = s
      if (id == 'minecraft:shield') { if (Number(s.getDamageValue()) == 7) dois = s; else nu = s }
    }
    ctx.ok('os três escudos chegam', nu != null && dois != null && aco != null)
    var n = nu.nbt == null ? 0 : Number(nu.nbt.getInt('CustomModelData'))
    ctx.ok('escudo comum sem desenho recebe 1, 2 ou 3', n >= 1 && n <= 3, 'tem ' + n + ', dados ' + nu.nbt)
    ctx.igual('desenho que já existe fica', dois.nbt.getInt('CustomModelData'), 2)
    ctx.ok('escudo de outro mod não é marcado', aco.nbt == null || !aco.nbt.contains('CustomModelData'))
    ctx.igual('resistência do escudo comum', nu.getMaxDamage(), 336)
    ctx.v.nu = nu; ctx.v.n = n
    ctx.v.p.give(Item.of('minecraft:dirt'))
  }],
  [20, () => {
    ctx.igual('mexer no inventário não troca o desenho', ctx.v.nu.nbt.getInt('CustomModelData'), ctx.v.n)
    ;[['leather', 7], ['chainmail', 12], ['iron', 15], ['golden', 11], ['diamond', 20], ['netherite', 20]].forEach(q => {
      var soma = 0
      ;['helmet', 'chestplate', 'leggings', 'boots'].forEach(p => { soma += Number(Item.of('minecraft:' + q[0] + '_' + p).getItem().getDefense()) })
      ctx.igual('proteção do conjunto ' + q[0], soma, q[1])
    })
    intSai(ctx.server, 'Escudeiro')
  }]
])
