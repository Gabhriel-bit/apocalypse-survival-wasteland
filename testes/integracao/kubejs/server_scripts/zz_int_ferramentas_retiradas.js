// SÓ NO SERVIDOR DE TESTE. As 87 ferramentas retiradas como o jogo carregou tudo: nenhuma receita as dá, nenhum baú as sorteia,
// nenhum mob nasce com elas, e a que já existe num mundo antigo continua inteira.
intSuite('ferramentas_retiradas', ctx => [
  [0, () => {
    var fora = {}, acesso = ctx.server.registryAccess(), dao = [], n = 0
    global.APOC_FERRAMENTAS_RETIRADAS.forEach(i => { fora[i] = 1 })
    ctx.server.getRecipeManager().getRecipes().forEach(r => {
      var s = ''
      try { s = String(r.getResultItem(acesso).id) } catch (e) { return }
      n++
      if (fora[s]) dao.push(String(r.getId()))
    })
    ctx.ok('leu as receitas', n > 5000, n)
    ctx.igual('nenhuma receita dá uma retirada', dao.join(' '), '')
    ctx.igual('os 87 ids continuam existindo', global.APOC_FERRAMENTAS_RETIRADAS.filter(i => Item.of(i).isEmpty()).join(' '), '')
  }],
  [1, () => {
    var ruim = {}, total = 0
    ;['bastion_bridge', 'bastion_hoglin_stable', 'bastion_other', 'nether_bridge'].forEach(t => {
      var RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), P = Java.loadClass('net.minecraft.world.level.storage.loot.LootParams$Builder')
      var LCP = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParams'), LCS = Java.loadClass('net.minecraft.world.level.storage.loot.parameters.LootContextParamSets')
      var tabela = ctx.server.getLootData().getLootTable(new RL('minecraft:chests/' + t)), Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3')
      var quer = new P(ctx.server.overworld()).withParameter(LCP.ORIGIN, new Vec3(0, 100, 0)).create(LCS.CHEST), itens = 0
      for (var i = 0; i < 300; i++) tabela.getRandomItems(quer).forEach(s => { itens++; if (global.APOC_FERRAMENTAS_RETIRADAS.indexOf(String(s.id)) >= 0) ruim[s.id] = 1 })
      ctx.ok(t + ' continua dando itens', itens > 300, itens)
    })
    ctx.igual('nenhum baú do Nether sorteia uma retirada', Object.keys(ruim).join(' '), '')
  }],
  [2, () => {
    var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
    var saque = Java.loadClass('dev.shadowsoffire.apotheosis.adventure.loot.AffixLootRegistry').INSTANCE, conj = Java.loadClass('dev.shadowsoffire.placebo.json.GearSetRegistry').INSTANCE
    ctx.ok('Apotheosis: o saque de diamante continua', saque.getValue(new RL('apotheosis:the_nether/diamond_sword')) != null)
    ;['axe', 'sword', 'pickaxe', 'shovel'].forEach(t => ctx.ok('Apotheosis: sem saque de golden_' + t, saque.getValue(new RL('apotheosis:the_nether/golden_' + t)) == null))
    ctx.ok('Apotheosis: o conjunto de ouro dos chefes carrega', conj.getValue(new RL('apotheosis:the_nether/gold')) != null)
  }],
  [3, () => {
    var nivel = ctx.server.overworld(), mao = (tipo, id, fixo) => {
      var e = nivel.createEntity(tipo); e.setPosition(8, 250, 8); e.setNoGravity(true); e.setMainHandItem(Item.of(id))
      if (fixo) e.setPersistenceRequired()
      e.spawn(); var fica = String(e.getMainHandItem().id); e.discard(); return fica
    }
    ctx.igual('piglin troca a espada de ouro', mao('minecraft:zombified_piglin', 'minecraft:golden_sword'), 'minecraft:wooden_sword')
    ctx.igual('zumbi troca o paxel de aço', mao('minecraft:zombie', 'mekanismtools:steel_paxel'), 'minecraft:iron_axe')
    ;['stone', 'iron', 'diamond', 'netherite'].forEach(m => ctx.igual('a pá dobrável de ' + m + ' não vira outra coisa', mao('minecraft:zombie', 'mekanismtools:' + m + '_paxel'), 'mekanismtools:' + m + '_paxel'))
    ctx.igual('quem pegou do chão fica com ela', mao('minecraft:zombie', 'minecraft:golden_sword', true), 'minecraft:golden_sword')
    ctx.igual('a que não saiu não muda', mao('minecraft:zombie', 'immersiveengineering:axe_steel'), 'immersiveengineering:axe_steel')
  }],
  [4, () => {
    // mundo antigo: num baú, com encantamento e nome, a ferramenta volta igual
    var b = ctx.server.overworld().getBlock(8, 250, 8); b.set('minecraft:chest')
    var antes = Item.of('mekanismtools:bronze_sword', '{Damage:7,display:{Name:\'{"text":"Velha"}\'},Enchantments:[{id:"minecraft:sharpness",lvl:3s}]}')
    b.inventory.setStackInSlot(0, antes); b.entity.load(b.entity.saveWithFullMetadata())
    var volta = b.inventory.getStackInSlot(0)
    ctx.ok('a ferramenta guardada volta igual', String(volta.id) == 'mekanismtools:bronze_sword' && String(volta.nbt) == String(antes.nbt), volta.nbt)
    b.set('minecraft:air')
    var L = JsonIO.read('config/improvedmobs/equipment.json'), ruins = []
    Object.keys(L.MAINHAND).forEach(i => { if (global.APOC_FERRAMENTAS_RETIRADAS.indexOf(String(i)) >= 0 || String(i).endsWith('_paxel')) ruins.push(i) })
    ctx.igual('a lista dos infectados continua sem elas depois de ligar', ruins.join(' '), '')
  }]
])
