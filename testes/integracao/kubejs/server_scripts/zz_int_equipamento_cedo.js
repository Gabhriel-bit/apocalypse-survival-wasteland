// SÓ NO SERVIDOR DE TESTE. O que saía cedo demais: armadura de ósmio sem receita, Jetpack com pastilha de polônio, obsidiana refinada em
// 22 de armadura e 12 de resistência, e as 22 receitas do mod de compatibilidade que pulavam o Projeto, a Immersive Engineering e o Núcleo.
// equipamento_cedo_antes e _depois: o que um jogador já tinha na versão anterior (roda.py --antes-com WORKTREE_VELHA --suites equipamento_cedo_antes).
const EQC = {
  x: 2600, y: 200, z: 0, T: ['helmet', 'chestplate', 'leggings', 'boots'], Vaga: Java.loadClass('net.minecraft.world.entity.EquipmentSlot'), Atr: Java.loadClass('net.minecraft.world.entity.ai.attributes.Attributes'),
  F: ['combining', 'compressing', 'crushing', 'enriching', 'infusing', 'injecting', 'purifying', 'sawing', 'smelting'], V: '{Damage:77,RepairCost:3,Enchantments:[{id:"minecraft:protection",lvl:4s}]}'
}
EQC.S = [EQC.Vaga.HEAD, EQC.Vaga.CHEST, EQC.Vaga.LEGS, EQC.Vaga.FEET]
// as 22: item -> a única receita que fica
function eqcPortas() {
  var o = { 'mekanism:metallurgic_infuser': 'apocalypse:projetos/metallurgic_infuser', 'mekanism:steel_casing': 'apocalypse:gates/mekanism_steel_casing' }
  ;['elite', 'ultimate'].forEach(n => { o['mekanism:' + n + '_tier_installer'] = 'apocalypse:gates/tier_installer_' + n; EQC.F.forEach(f => { o['mekanism:' + n + '_' + f + '_factory'] = 'apocalypse:gates/factory_' + n + '_' + f }) })
  return o
}
// { item: [receitas que o dão] }
function eqcReceitas(server) {
  var a = server.registryAccess(), o = {}
  server.getRecipeManager().getRecipes().forEach(r => { var s = ''; try { s = String(r.getResultItem(a).getId()) } catch (e) { return } (o[s] = o[s] || []).push(String(r.getId())) })
  return o
}
function eqcMesa(c, pecas) {
  var g = new (Java.loadClass('net.minecraft.world.inventory.TransientCraftingContainer'))(c.v.p.inventoryMenu, 3, 3), i
  for (i = 0; i < 9; i++) g.setItem(i, pecas[i] ? Item.of(pecas[i]) : Item.of('minecraft:air'))
  var r = c.server.getRecipeManager().getRecipeFor(Java.loadClass('net.minecraft.world.item.crafting.RecipeType').CRAFTING, g, c.level)
  return r.isPresent() ? String(r.get().assemble(g, c.server.registryAccess()).getId()) : 'nada'
}
function eqcVeste(p, antes) { EQC.T.forEach((t, k) => p.setItemSlot(EQC.S[k], antes ? Item.of(antes + t) : Item.of('minecraft:air'))) }
function eqcLe(p) { return Number(p.getAttributeValue(EQC.Atr.ARMOR)) + '/' + Number(p.getAttributeValue(EQC.Atr.ARMOR_TOUGHNESS)) }
// quantos de n infectados nascem com uma peça de cada material do Mekanism Tools, na pior dificuldade do lugar
function eqcNascem(c, n) {
  var Forge = Java.loadClass('net.minecraftforge.event.ForgeEventFactory'), D = Java.loadClass('net.minecraft.world.Difficulty'), DI = Java.loadClass('net.minecraft.world.DifficultyInstance'), Tipo = Java.loadClass('net.minecraft.world.entity.MobSpawnType')
  var d = new DI(D.HARD, 24000 * 100, 24000 * 200, 1), o = {}, i
  for (i = 0; i < n; i++) {
    var e = c.level.createEntity('minecraft:zombie'); e.setPos(EQC.x, EQC.y, EQC.z); Forge.onFinalizeSpawn(e, c.level, d, Tipo.NATURAL, null, null)
    var v = {}; EQC.S.forEach(s => { var m = String(e.getItemBySlot(s).getId()).match(/^mekanismtools:(\w+)_(helmet|chestplate|leggings|boots)$/); if (m) v[m[1]] = 1 })
    for (var k in v) o[k] = (o[k] || 0) + 1
    e.discard()
  }
  return o
}

intSuite('equipamento_cedo', c => [[0, () => {
  intPlataforma(c.server, EQC.x, EQC.y, EQC.z, 8); c.v.p = intBot(c.server, 'BotCedo', EQC.x, EQC.y, EQC.z); c.v.R = eqcReceitas(c.server)
  var R = c.v.R, G = c.server.getRecipeManager(), RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), ha = i => G.byKey(new RL(i)).isPresent()
  // ósmio
  c.igual('a armadura de ósmio não tem receita', EQC.T.filter(t => R['mekanismtools:osmium_' + t]).join(), ''); c.igual('as quatro peças continuam existindo', EQC.T.filter(t => Item.of('mekanismtools:osmium_' + t).isEmpty()).join(), '')
  c.ok('o escudo de ósmio continua', !!R['mekanismtools:osmium_shield']); c.ok('quem tem uma peça ainda a derrete', ha('mekanismtools:osmium/nugget_from_smelting') && ha('mekanismtools:osmium/nugget_from_blasting'))
  var o = 'mekanism:ingot_osmium'; c.igual('na bancada, lingotes de ósmio não dão capacete', eqcMesa(c, [o, o, o, o, 0, o]), 'nada')
  // as 22
  var P = eqcPortas(), ruim = []; c.igual('são 22 itens', Object.keys(P).length, 22)
  for (var i in P) if ((R[i] || []).join() != P[i]) ruim.push(i + ': ' + (R[i] || []).join())
  c.igual('cada um só pela receita do pack', ruim.join(' | '), '')
  // o resto do mod de compatibilidade fica, e as originais, mais baratas, não voltam
  ;['teleportation_core', 'control_circuit/basic', 'control_circuit/advanced', 'control_circuit/elite', 'control_circuit/ultimate', 'metallurgic_infusing/alloy/infused', 'upgrade/speed', 'upgrade/energy', 'tier_installer/basic', 'tier_installer/advanced', 'factory/basic/smelting', 'factory/advanced/smelting']
    .forEach(k => { c.ok('fica a de compatibilidade: ' + k, ha('mekanism_tfmg_compat:mekanism/recipes/' + k)); c.ok('não volta a original: ' + k, !ha('mekanism:' + k)) })
  // Jetpack
  c.igual('o Jetpack tem uma receita só', (R['mekanism:jetpack'] || []).join(), 'apocalypse:gates/jetpack'); c.igual('o Armored Jetpack parte dele', (R['mekanism:jetpack_armored'] || []).join(), 'mekanism:jetpack_armored')
  var S = 'tfmg:steel_ingot', K = 'mekanism:basic_control_circuit', N = 'mekanism:ingot_tin', T = 'mekanism:basic_chemical_tank', J = x => eqcMesa(c, [S, K, S, N, T, N, 0, x, 0])
  c.igual('com a pastilha de polônio sai o Jetpack', J('mekanism:pellet_polonium'), 'mekanism:jetpack'); c.igual('com estanho, como antes, não sai', J(N), 'nada')
  var d = 'mekanism:dust_diamond', b = 'mekanism:ingot_bronze', A = x => eqcMesa(c, [d, 0, d, b, 'tfmg:steel_block', b, 0, x, 0]); console.info('[CEDO] blindado: ' + A('mekanism:jetpack') + ' / sem jetpack: ' + A('minecraft:iron_chestplate'))
  c.igual('o blindado não sai sem o Jetpack', A('minecraft:iron_chestplate'), 'nada')
}], [5, () => {
  // a pastilha: uma receita só, a da câmara de reação
  var l = []; c.server.getRecipeManager().getRecipes().forEach(r => { try { if (r.getOutputDefinition && /pellet_polonium/.test(String(r.getOutputDefinition()))) l.push(String(r.getId())) } catch (e) { } })
  c.igual('a pastilha de polônio só sai da câmara de reação', (c.v.R['mekanism:pellet_polonium'] || []).concat(l).filter((x, i, v) => v.indexOf(x) == i).join(), 'mekanism:processing/lategame/polonium_pellet/from_reaction')
  eqcVeste(c.v.p, 'mekanismtools:refined_obsidian_')
}], [5, () => {
  c.igual('obsidiana refinada: 22 de armadura e 12 de resistência', eqcLe(c.v.p), '22/12'); var u = EQC.T.map(t => Item.of('mekanismtools:refined_obsidian_' + t).getMaxDamage()).join()
  c.igual('e os usos não mudaram', u, '825,1200,1125,975'); eqcVeste(c.v.p, 'minecraft:netherite_')
}], [5, () => { console.info('[CEDO] netherita ' + eqcLe(c.v.p)); eqcVeste(c.v.p, null); c.v.n = {} }]].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(() => [2, () => { var o = eqcNascem(c, 2000); for (var k in o) c.v.n[k] = (c.v.n[k] || 0) + o[k] }]), [[1, () => {
  var t = 0; for (var k in c.v.n) t += c.v.n[k]; console.info('[CEDO] nascem com armadura do Mekanism, de 24000: ' + t + ' ' + JSON.stringify(c.v.n))
  c.ok('na pior dificuldade, 1 de cada 10 continua nascendo com uma (2400 de 24000, quatro desvios)', t > 2215 && t < 2585, t)
  c.ok('os infectados ainda nascem com as outras', (c.v.n.bronze || 0) > 5, JSON.stringify(c.v.n)); c.igual('nenhum nasce com a de ósmio nem a de obsidiana refinada', (c.v.n.osmium || 0) + (c.v.n.refined_obsidian || 0), 0)
  c.igual('o Improved Mobs não solta o que veste', /"Should drop equipment" = false/.test(String(Java.loadClass('java.lang.String').valueOf(eqcConfigImproved()))), true); intSai(c.server, 'BotCedo')
}]]))
function eqcConfigImproved() { try { return '"Should drop equipment" = ' + Java.loadClass('io.github.flemmli97.improvedmobs.config.Config$CommonConfig').shouldDropEquip } catch (e) { return String(e) } }

intSuite('equipamento_cedo_antes', c => [[0, () => {
  intPlataforma(c.server, EQC.x, EQC.y, EQC.z, 8); var p = c.v.p = intBot(c.server, 'BotCedoV', EQC.x + 2, EQC.y, EQC.z), b = c.level.getBlock(EQC.x, EQC.y, EQC.z), i; b.set('minecraft:chest'); i = b.inventory
  EQC.T.forEach((t, k) => { i.setStackInSlot(k, Item.of('mekanismtools:osmium_' + t, EQC.V)); i.setStackInSlot(k + 9, Item.of('mekanismtools:refined_obsidian_' + t, EQC.V)) })
  i.setStackInSlot(20, Item.of('mekanism:jetpack', '{mekData:{GasTanks:[{Tank:0b,stored:{amount:12345L,gasName:"mekanism:hydrogen"}}],mode:1}}')); b.entity.setChanged(); eqcVeste(p, 'mekanismtools:refined_obsidian_')
}], [5, () => {
  console.info('[CEDO] antes: obsidiana refinada ' + eqcLe(c.v.p)); c.igual('na versão anterior a obsidiana refinada dá 31/20', eqcLe(c.v.p), '31/20')
  c.server.persistentData.putString('cedo_antes', eqcBau(c)); eqcVeste(c.v.p, null); c.v.n = eqcNascem(c, 1500)
}], [1, () => { console.info('[CEDO] antes, de 1500 nascem com: ' + JSON.stringify(c.v.n)); c.ok('e havia infectados com a de ósmio: a prova enxerga', (c.v.n.osmium || 0) > 0, JSON.stringify(c.v.n)); intSai(c.server, 'BotCedoV'); c.server.runCommandSilent('save-all flush') }]])
function eqcBau(c) { var i = c.level.getBlock(EQC.x, EQC.y, EQC.z).inventory, l = []; [0, 1, 2, 3, 9, 10, 11, 12, 20].forEach(k => { var s = i.getStackInSlot(k); l.push(String(s.getId()) + String(s.nbt)) }); return l.join('|') }
intSuite('equipamento_cedo_depois', c => [[20, () => {
  c.igual('o baú volta igual: ósmio, obsidiana refinada e Jetpack com o gás', eqcBau(c), String(c.server.persistentData.getString('cedo_antes')))
  var p = c.v.p = intBot(c.server, 'BotCedoV', EQC.x + 2, EQC.y, EQC.z), i = c.v.i = c.level.getBlock(EQC.x, EQC.y, EQC.z).inventory; EQC.S.forEach((s, k) => p.setItemSlot(s, i.getStackInSlot(k + 9).copy()))
}], [5, () => { c.igual('a obsidiana refinada já feita toma os números novos', eqcLe(c.v.p), '22/12'); EQC.S.forEach((s, k) => c.v.p.setItemSlot(s, c.v.i.getStackInSlot(k).copy())) }], [5, () => {
  c.igual('a de ósmio de quem já tinha continua protegendo', eqcLe(c.v.p), '21/12'); var s = c.v.i.getStackInSlot(0), o = Item.of('mekanism:ingot_osmium'); c.ok('e se conserta com ósmio', s.getItem().isValidRepairItem(s, o))
  c.igual('nada mais a faz', EQC.T.filter(t => eqcReceitas(c.server)['mekanismtools:osmium_' + t]).join(), ''); intSai(c.server, 'BotCedoV')
}]])
