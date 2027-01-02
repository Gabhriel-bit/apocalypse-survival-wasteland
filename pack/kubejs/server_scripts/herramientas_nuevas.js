// Apocalypse Survival - uso de la cinta, el matafuego de mano y la regadera. Solo corre al hacer clic derecho; nada por tick.
global.H3 = {
  CINTA_MAX: 3, CINTA_PARTE: 0.3, REGAR_CRECE: 0.1, REGADERA_VIEJA: 30, REGADERA_ROTA: 60,
  PROPIOS: { 'kubejs:duct_tape': 1, 'kubejs:hand_extinguisher': 1, 'kubejs:watering_can': 1 },
  // qué pasa con un objeto encintado: texto de error, o el desgaste nuevo
  cinta: (id, desgaste, max, veces, armadura) => {
    if (id == 'minecraft:air') return { no: 'empty' }
    if (max <= 0 || armadura || global.H3.PROPIOS[id]) return { no: 'useless' }
    if (desgaste <= 0) return { no: 'whole' }
    if (veces >= global.H3.CINTA_MAX) return { no: 'limit' }
    return { no: '', desgaste: Math.max(0, desgaste - Math.ceil(max * global.H3.CINTA_PARTE)) }
  },
  // el polvo alcanza 5 bloques en un cono de unos 35 grados a cada lado
  alcanza: (dx, dy, dz, vx, vy, vz) => { var d = Math.sqrt(dx * dx + dy * dy + dz * dz); return d < 1.2 || (d <= 5.5 && (dx * vx + dy * vy + dz * vz) / d > 0.82) }
}

function h3Diz(p, k) { p.setStatusMessage(Text.translate('apocalypse_tools.' + k)) }
function h3Som(p, som, vol, tom) { p.server.runCommandSilent('execute as ' + p.getUuid() + ' at @s run playsound ' + som + ' player @a[distance=..16] ~ ~ ~ ' + vol + ' ' + tom) }
// gasta uno. No rompe: el matafuego y la regadera quedan vacíos en la mano
function h3Gasta(p, s) { if (!p.isCreative()) s.setDamageValue(s.getDamageValue() + 1) }

function h3Cinta(p, cinta) {
  var o = p.getOffHandItem(), t = o.isEmpty() ? null : o.nbt, n = t == null ? 0 : t.getInt('apoc_tape')
  var r = global.H3.cinta(String(o.id), o.getDamageValue(), o.getMaxDamage(), n, o.isEmpty() ? false : o.hasTag('forge:armors'))
  p.addItemCooldown('kubejs:duct_tape', r.no ? 10 : 40)
  if (r.no) { h3Diz(p, 'tape.' + r.no); return }
  o.setDamageValue(r.desgaste)
  o.getOrCreateTag().putInt('apoc_tape', n + 1)
  h3Som(p, 'apocalypse_tools:tape', 0.7, 1)
  if (p.isCreative()) return
  if (cinta.getDamageValue() + 1 >= cinta.getMaxDamage()) cinta.shrink(1)
  else cinta.setDamageValue(cinta.getDamageValue() + 1)
}

function h3Polvo(p, s) {
  if (s.getDamageValue() >= s.getMaxDamage() - 1) { h3Diz(p, 'extinguisher.empty'); p.addItemCooldown('kubejs:hand_extinguisher', 20); return }
  var E = Java.loadClass('net.minecraft.core.Direction$Axis'), v = p.getLookAngle(), vx = v.get(E.X), vy = v.get(E.Y), vz = v.get(E.Z)
  var x0 = p.getX(), y0 = p.getY() + 1.4, z0 = p.getZ(), lv = p.getLevel(), i, a, b, c, q
  for (i = 0; i < 3; i++) for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) for (c = -1; c <= 1; c++) {
    q = lv.getBlock(Math.floor(x0 + vx * (1.5 + i * 1.6)) + a, Math.floor(y0 + vy * (1.5 + i * 1.6)) + b, Math.floor(z0 + vz * (1.5 + i * 1.6)) + c)
    if (q.id == 'minecraft:fire' || q.id == 'minecraft:soul_fire') q.set('minecraft:air')
  }
  lv.getEntitiesWithin(AABB.of(x0 - 6, y0 - 6, z0 - 6, x0 + 6, y0 + 6, z0 + 6)).forEach(e => {
    if (!e.isLiving() || String(e.getUuid()) == String(p.getUuid())) return
    if (!global.H3.alcanza(e.getX() - x0, e.getY() + 0.9 - y0, e.getZ() - z0, vx, vy, vz)) return
    e.extinguish()
    if (e.isMonster()) e.potionEffects.add('minecraft:slowness', 60, 2, false, false)
  })
  p.extinguish()
  p.server.runCommandSilent('execute as ' + p.getUuid() + ' at @s anchored eyes positioned ^-0.2 ^-0.35 ^0.9 run particle minecraft:cloud ^ ^ ^0.6 0.15 0.12 0.15 0.02 5 force')
  p.server.runCommandSilent('execute as ' + p.getUuid() + ' at @s anchored eyes run particle minecraft:poof ^ ^-0.2 ^3 0.6 0.4 0.6 0.02 9 force')
  if (s.getDamageValue() % 2 == 0) h3Som(p, 'apocalypse_tools:extinguisher', 0.6, 1)
  h3Gasta(p, s)
}

function h3Regar(p, s) {
  var h = p.pick(4.5, 1, true), lv = p.getLevel(), i, a, b, c, q, edad, bl, t, n, mojo = false
  if (String(h.getType()) != 'BLOCK') return
  var o = h.getBlockPos(), x = o.getX(), y = o.getY(), z = o.getZ(); q = lv.getBlock(x, y, z)
  p.addItemCooldown('kubejs:watering_can', 10)
  if (q.id == 'minecraft:water' || q.id == 'minecraft:water_cauldron') {
    if (s.getDamageValue() == 0) return
    if (q.id == 'minecraft:water_cauldron') q.set('minecraft:cauldron')
    t = s.getOrCreateTag(); n = t.getInt('apoc_fills') + 1
    if (n >= global.H3.REGADERA_ROTA && !p.isCreative()) { s.shrink(1); h3Som(p, 'minecraft:entity.item.break', 0.6, 0.8); h3Diz(p, 'can.rusted'); return }
    t.putInt('apoc_fills', n)
    if (n >= global.H3.REGADERA_VIEJA) t.putInt('CustomModelData', 1)
    s.setDamageValue(0); h3Som(p, 'minecraft:item.bucket.fill', 0.7, 1.2); return
  }
  if (s.getDamageValue() >= s.getMaxDamage() - 1) { h3Diz(p, 'can.empty'); return }
  for (a = -1; a <= 1; a++) for (c = -1; c <= 1; c++) for (b = 1; b >= -1; b--) {
    q = lv.getBlock(x + a, y + b, z + c)
    if (q.id == 'minecraft:fire') { q.set('minecraft:air'); mojo = true; continue }
    if (q.id != 'minecraft:farmland') continue
    q.set('minecraft:farmland', { moisture: '7' }); mojo = true
    q = lv.getBlock(x + a, y + b + 1, z + c)
    if (!q.hasTag('minecraft:crops') || Math.random() >= global.H3.REGAR_CRECE) break
    bl = q.getBlock(); edad = q.getProperties().get('age')
    if (edad != null && q.getProperties().size() == 1 && typeof bl.getMaxAge == 'function' && Number(edad) < bl.getMaxAge()) q.set(q.id, { age: String(Number(edad) + 1) })
    break
  }
  if (!mojo) return
  p.server.runCommandSilent('execute in ' + lv.getDimension() + ' run particle minecraft:splash ' + (x + 0.5) + ' ' + (y + 1.4) + ' ' + (z + 0.5) + ' 0.8 0.1 0.8 0 30')
  h3Som(p, 'apocalypse_tools:watering_can', 0.6, 1)
  h3Gasta(p, s)
}

ItemEvents.rightClicked('kubejs:duct_tape', event => { if (String(event.hand) == 'MAIN_HAND') h3Cinta(event.player, event.item) })
ItemEvents.rightClicked('kubejs:hand_extinguisher', event => { if (String(event.hand) == 'MAIN_HAND') h3Polvo(event.player, event.item) })
ItemEvents.rightClicked('kubejs:watering_can', event => { if (String(event.hand) == 'MAIN_HAND') h3Regar(event.player, event.item) })

// El de la pared se descuelga con la mano vacía. Nadie sabe cuánto le queda
BlockEvents.rightClicked('doomsday_decoration:fire_extinguisher', event => {
  if (String(event.hand) != 'MAIN_HAND' || !event.player.getMainHandItem().isEmpty()) return
  var s = Item.of('kubejs:hand_extinguisher')
  s.setDamageValue(Math.floor(Math.random() * 50))
  event.block.set('minecraft:air')
  event.player.give(s)
  event.cancel()
})

ServerEvents.recipes(event => {
  event.shapeless('kubejs:duct_tape', ['immersiveengineering:hemp_fabric', 'minecraft:slime_ball', 'minecraft:paper']).id('apocalypse:duct_tape')
  event.shapeless('kubejs:hand_extinguisher', ['kubejs:hand_extinguisher', 'minecraft:bone_meal', 'minecraft:bone_meal', 'minecraft:bone_meal', 'minecraft:bone_meal']).id('apocalypse:hand_extinguisher_refill')
  event.shaped('kubejs:watering_can', ['P  ', 'PBP', ' P '], { P: '#forge:plates/iron', B: 'minecraft:bucket' }).id('apocalypse:watering_can')
})
