// Cinto: receitas, ligar a lanterna e pôr aparelhos no cinto com agachar + clique direito.
// O rádio não tem receita: é achado raro.
const CINS_ITENS = ['nolandoapocalypse:radio', 'mekanism:geiger_counter', 'minecraft:clock', 'minecraft:compass', 'kubejs:flashlight', 'kubejs:amuleto_alerta']

function cinsSlot(player, slot) {
  var o = Java.loadClass('top.theillusivec4.curios.api.CuriosApi').getCuriosInventory(player).resolve()
  if (!o.isPresent()) return null
  var h = o.get().getStacksHandler(slot)
  return h.isPresent() ? h.get().getStacks() : null
}

NetworkEvents.dataReceived('apoc_linterna', event => {
  var p = cinsSlot(event.player, 'tool_belt')
  if (p == null) return
  for (var i = 0; i < p.getSlots(); i++) {
    var s = p.getStackInSlot(i)
    if (String(s.id) != 'kubejs:flashlight') continue
    var novo = s.copy(), acesa = novo.nbt != null && novo.nbt.getBoolean('on')
    novo.getOrCreateTag().putBoolean('on', !acesa)
    p.setStackInSlot(i, novo)
    // Level.playSound não aceita texto no lugar do som; o comando sim
    event.player.server.runCommandSilent('execute as ' + event.player.getUuid() + ' at @s run playsound minecraft:block.lever.click player @a[distance=..8] ~ ~ ~ 0.35 ' + (acesa ? 1.5 : 1.8))
    return
  }
})

CINS_ITENS.forEach(id => {
  ItemEvents.rightClicked(id, event => {
    var pl = event.player
    if (!pl.isCrouching()) return
    var p = cinsSlot(pl, 'tool_belt')
    if (p == null) return
    if (id == 'kubejs:amuleto_alerta' && global.amuletoAlertaEquipado(pl)) return     // um por jogador, também no slot de amuleto
    for (var i = 0; i < p.getSlots(); i++) if (String(p.getStackInSlot(i).id) == id) return     // um de cada
    for (var i = 0; i < p.getSlots(); i++) {
      if (!p.getStackInSlot(i).isEmpty()) continue
      var um = event.item.copy()
      um.setCount(1)
      p.setStackInSlot(i, um)
      event.item.shrink(1)
      event.cancel()
    }
  })
})

ServerEvents.recipes(event => {
  event.shaped('kubejs:flashlight', [' V ', 'CTC', ' F '], { V: 'minecraft:glass_pane', C: 'minecraft:copper_ingot', T: 'minecraft:redstone_torch', F: 'minecraft:iron_ingot' }).id('apocalypse:flashlight')
  event.shaped('kubejs:work_belt', ['LLL', 'SFS'], { L: 'minecraft:leather', S: 'minecraft:string', F: 'minecraft:iron_ingot' }).id('apocalypse:work_belt')
  event.shaped('kubejs:military_belt', ['TAT', 'TCT'], { T: 'immersiveengineering:hemp_fabric', A: '#forge:ingots/steel', C: 'kubejs:work_belt' }).id('apocalypse:military_belt')
})
