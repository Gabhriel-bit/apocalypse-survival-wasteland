// priority: 24
// A4 · después de la decisión, la base deja de esconderse: faroles encendidos en el patio y el depósito abierto para quien llegue. Se arma una sola vez.
SC.tick.order = (s, n) => {
  if (n % 40 != 23 || !SC.mundo(s, 'a9_decide_sayre')) return
  var l = global.histLugar(s, 'base'), lv = s.overworld(), hecho = String(s.persistentData.getString('apoc_sec_order')), i, a, q, c
  if (!l || !l.hay || !psCargado(lv, l.x - 24, l.z - 24) || !psCargado(lv, l.x + 24, l.z + 24)) return
  if (!hecho && psCerca(s, l.x, l.z, 128)) {
    for (i = 0; i < 8; i++) { a = i * 0.7854; q = PS.piso(lv, l.x + Math.cos(a) * 20, l.z + Math.sin(a) * 20, 2, false); if (q && lv.canSeeSky(new PS_Pos(q.x, q.y + 1, q.z))) s.runCommandSilent('execute in minecraft:overworld run setblock ' + q.x + ' ' + q.y + ' ' + q.z + ' immersiveengineering:lantern keep') }
    c = PS.piso(lv, l.x, l.z, 20, true) || PS.piso(lv, l.x, l.z, 20, false); if (!c) return
    s.runCommandSilent('execute in minecraft:overworld run setblock ' + c.x + ' ' + c.y + ' ' + c.z + ' minecraft:barrel[facing=up]{Items:[{Slot:1b,id:"minecraft:iron_ingot",Count:16b},{Slot:4b,id:"minecraft:gunpowder",Count:12b},{Slot:11b,id:"legendarysurvivaloverhaul:bandage",Count:4b},{Slot:13b,id:"minecraft:cooked_beef",Count:12b},{Slot:22b,id:"minecraft:leather",Count:8b}]} keep')
    hecho = [c.x, c.y, c.z].join(','); s.persistentData.putString('apoc_sec_order', hecho)
  }
  if (hecho) s.players.forEach(p => { if (!p.isSpectator() && String(p.level.dimension) == 'minecraft:overworld' && SC.dist(p, l) < 40 && !SC.hecho(p, 'order_door')) SC.evento(p, 'order_puerta') })
}
