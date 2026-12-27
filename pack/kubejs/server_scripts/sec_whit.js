// priority: 24
// A8 · el uniforme de Whitlock, limpio y colgado en el bloque C, al lado de Boyle. Una sola vez por mundo.
SC.tick.whit = (s, n) => {
  if (n % 40 != 33 || !SC.mundo(s, 'whit_boyle') || s.persistentData.getBoolean('apoc_sec_whit')) return
  var l = global.histSitio(s, 'boyle'), lv = s.overworld(), i, q; if (!l || l.lugar == 'muro' || !psCargado(lv, Math.floor(l.x), Math.floor(l.z))) return
  for (i = 0; i < 12 && !q; i++) q = psPisoEn(lv, Math.floor(l.x) + [2, -2, 0, 0, 2, -2, 2, -2, 3, -3, 0, 0][i], Math.floor(l.y), Math.floor(l.z) + [0, 0, 2, -2, 2, -2, -2, 2, 0, 0, 3, -3][i])
  if (!q) return
  s.runCommandSilent('execute in minecraft:overworld run summon minecraft:armor_stand ' + (q.x + 0.5) + ' ' + q.y + ' ' + (q.z + 0.5) + ' {Invulnerable:1b,NoBasePlate:1b,DisabledSlots:4144959,Tags:["apoc_whit"],ArmorItems:[{},{id:"minecraft:leather_leggings",Count:1b,tag:{display:{color:6713160}}},{id:"minecraft:leather_chestplate",Count:1b,tag:{display:{color:6713160}}},{}]}')
  s.persistentData.putBoolean('apoc_sec_whit', true)
}
