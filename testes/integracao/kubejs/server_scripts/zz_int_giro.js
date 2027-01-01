// SÓ NO SERVIDOR DE TESTE. Gyrodyne: pede mecanismo de aço e o Projeto: Oficina Mecânica, que volta; nenhum baú o dá, e a missão dele se cumpre.
// giro_antes e _depois: o que já estava feito na versão anterior (roda.py --antes-com WORKTREE_VELHA --suites giro_antes,giro_depois).
const GIRO = { x: 3000, y: 200, z: 0, id: 'immersive_aircraft:gyrodyne', rec: 'apocalypse:veiculos/gyrodyne', proj: 'kubejs:projeto_oficina', quest: '26F5D8463499949B', nbt: '{display:{Name:\'{"text":"Velho"}\'},Inventory:[{Slot:0b,id:"minecraft:coal",Count:5b}]}' }
function giroMesa(c, pecas) {
  var g = new (Java.loadClass('net.minecraft.world.inventory.TransientCraftingContainer'))(c.v.p.inventoryMenu, 3, 3), i
  for (i = 0; i < 9; i++) g.setItem(i, pecas[i] ? Item.of(pecas[i]) : Item.of('minecraft:air'))
  var r = c.server.getRecipeManager().getRecipeFor(Java.loadClass('net.minecraft.world.item.crafting.RecipeType').CRAFTING, g, c.level)
  if (!r.isPresent()) return { da: 'nada', volta: '' }
  var l = []; r.get().getRemainingItems(g).forEach(s => { if (!s.isEmpty()) l.push(s.getCount() + ' ' + s.getId()) })
  return { da: String(r.get().assemble(g, c.server.registryAccess()).getId()), volta: l.join() }
}
function giroQuest() { var r = null; Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE.forAllQuests(q => { if (String(q.getCodeString()) == GIRO.quest) r = q }); return r }
function giroDados(p) { return Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE['getOrCreateTeamData(net.minecraft.world.entity.Entity)'](p) }
function giroAbre(d, q, visto) { Java.loadClass('dev.ftb.mods.ftbquests.quest.ServerQuestFile').INSTANCE.forAllQuests(y => { var k = String(y.getCodeString()); if (visto[k] || !q.hasDependency(y)) return; visto[k] = 1; giroAbre(d, y, visto); y.getTasks().forEach(t => { d.setProgress(t, t.getMaxProgress()) }) }) }
function giroReceitas(c) { var a = c.server.registryAccess(), l = []; c.server.getRecipeManager().getRecipes().forEach(r => { try { if (String(r.getResultItem(a).getId()) == GIRO.id) l.push(String(r.getId())) } catch (e) { } }); return l.join() }
const GIRO_A = 'immersive_aircraft:', GIRO_S = GIRO_A + 'sail', GIRO_H = GIRO_A + 'hull', GIRO_P = GIRO_A + 'propeller', GIRO_M = 'tfmg:steel_mechanism'

intSuite('giro', c => [[0, () => {
  intPlataforma(c.server, GIRO.x, GIRO.y, GIRO.z, 8); var p = c.v.p = intBot(c.server, 'BotGiro', GIRO.x, GIRO.y, GIRO.z); p.getInventory().clearContent()
  c.igual('uma receita só', giroReceitas(c), GIRO.rec)
  var m = giroMesa(c, [0, GIRO_S, 0, GIRO_H, GIRO_P, GIRO_H, GIRO_M, GIRO_S, GIRO.proj]); c.igual('com o mecanismo e o Projeto sai o Gyrodyne', m.da, GIRO.id); c.igual('e só o Projeto volta', m.volta, '1 ' + GIRO.proj)
  c.igual('a receita de antes não o faz', giroMesa(c, [0, GIRO_S, 0, GIRO_H, GIRO_P, GIRO_H, 0, GIRO_S, 0]).da, 'nada')
  c.igual('sem o Projeto não sai', giroMesa(c, [0, GIRO_S, 0, GIRO_H, GIRO_P, GIRO_H, GIRO_M, GIRO_S, 0]).da, 'nada'); c.igual('sem o mecanismo não sai', giroMesa(c, [0, GIRO_S, 0, GIRO_H, GIRO_P, GIRO_H, 0, GIRO_S, GIRO.proj]).da, 'nada')
}], [1, () => {
  // todas as tabelas de saque carregadas, escritas de volta em JSON
  var D = Java.loadClass('net.minecraft.world.level.storage.loot.LootDataType').TABLE, L = c.server.getLootData(), G = D.parser(), n = 0, mal = 0, quem = [], ve = 0, am = ''
  L.getKeys(D).forEach(k => { n++; try { var j = String(G['toJson(java.lang.Object)'](L.getLootTable(k))); if (!am && /pools\/projetos$/.test(String(k))) am = String(k) + ' ' + j.substring(0, 300); if (j.indexOf('gyrodyne') >= 0) quem.push(String(k)); if (j.indexOf(GIRO.proj) >= 0) ve++ } catch (e) { mal++ } })
  console.info('[GIRO] tabelas ' + n + ', sem ler ' + mal + ', com o Projeto ' + ve + '; amostra: ' + am); c.ok('leu as tabelas de saque (enxerga as do Projeto)', n > 1000 && ve > 0 && mal < n / 20, n + ' / ' + mal + ' / ' + ve); c.igual('nenhuma dá o Gyrodyne', quem.join(), '')
}], [1, () => {
  var q = giroQuest(), d = giroDados(c.v.p); c.ok('a missão existe', q != null, q); giroAbre(d, q, {}); c.ok('abre com o que vem antes dela e ainda não está feita', d.canStartTasks(q) && !d.isCompleted(q), '')
  c.v.p.give(Item.of(GIRO.id))
}], [130, () => { c.ok('fazer o Gyrodyne cumpre a missão', giroDados(c.v.p).isCompleted(giroQuest()), ''); intSai(c.server, 'BotGiro') }]])

// ---------- mundo antigo ----------
function giroNave(c) { var l = []; c.level.getEntities().forEach(e => { if (String(e.type) == GIRO.id && Math.abs(e.x - GIRO.x) < 12 && Math.abs(e.z - GIRO.z) < 12) l.push(e) }); return l }
function giroBau(c) { var s = c.level.getBlock(GIRO.x, GIRO.y, GIRO.z).inventory.getStackInSlot(0); return s.getCount() + ' ' + s.getId() + ' ' + s.nbt }
intSuite('giro_antes', c => [[0, () => {
  intPlataforma(c.server, GIRO.x, GIRO.y, GIRO.z, 8); var p = c.v.p = intBot(c.server, 'BotGiroV', GIRO.x + 2, GIRO.y, GIRO.z), b = c.level.getBlock(GIRO.x, GIRO.y, GIRO.z)
  c.igual('na versão anterior a receita é a do mod', giroReceitas(c), GIRO.id); c.igual('e sai com casco, hélice e vela', giroMesa(c, [0, GIRO_S, 0, GIRO_H, GIRO_P, GIRO_H, 0, GIRO_S, 0]).da, GIRO.id)
  b.set('minecraft:chest'); b.inventory.setStackInSlot(0, Item.of(GIRO.id, GIRO.nbt)); b.entity.setChanged(); p.getInventory().clearContent()
  giroAbre(giroDados(p), giroQuest(), {})
  c.server.runCommandSilent('summon ' + GIRO.id + ' ' + (GIRO.x + 4) + ' ' + GIRO.y + ' ' + (GIRO.z + 4))
}], [40, () => {
  var l = giroNave(c); c.igual('um Gyrodyne pousado', l.length, 1); c.server.persistentData.putString('giro_bau', giroBau(c)); c.server.persistentData.putString('giro_nave', l.length ? String(l[0].getStringUuid()) : ''); c.v.n = {}
}]].concat([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(() => [1, () => { var o = eqcNascem(c, 500); for (var k in o) c.v.n[k] = (c.v.n[k] || 0) + o[k] }]), [[1, () => {
  var t = 0; for (var k in c.v.n) t += c.v.n[k]; console.info('[GIRO] antes, de 6000 nascem com armadura do Mekanism: ' + t + ' ' + JSON.stringify(c.v.n)); c.ok('e havia a de obsidiana refinada: a prova enxerga', (c.v.n.refined_obsidian || 0) > 0, JSON.stringify(c.v.n))
  intSai(c.server, 'BotGiroV'); c.server.runCommandSilent('save-all flush')
}], [40, () => { }]]))
intSuite('giro_depois', c => [[0, () => { c.v.p = intBot(c.server, 'BotGiroV', GIRO.x + 2, GIRO.y, GIRO.z) }], [60, () => {
  c.igual('o do baú volta igual, com nome e carga', giroBau(c), String(c.server.persistentData.getString('giro_bau'))); var l = giroNave(c); c.igual('o pousado continua lá', l.map(e => String(e.getStringUuid())).join(), String(c.server.persistentData.getString('giro_nave')))
  if (l.length) { c.ok('e se sobe nele', c.v.p.startRiding(l[0]), ''); c.v.p.stopRiding() }
  c.ok('a missão segue aberta', giroDados(c.v.p).canStartTasks(giroQuest()), ''); c.v.p.give(c.level.getBlock(GIRO.x, GIRO.y, GIRO.z).inventory.getStackInSlot(0).copy())
}], [130, () => { c.ok('e um Gyrodyne feito antes a cumpre', giroDados(c.v.p).isCompleted(giroQuest()), ''); intSai(c.server, 'BotGiroV') }]])
