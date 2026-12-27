// priority: 40
// Un cartel frente a cada lugar del papel, con su mismo ícono y su misma palabra (bloques de carteles_lugar.js). Se pone una vez, al acercarse alguien.
var VC_PASOS = [0, 3, -3, 6, -6, 9, -9]
function vcSitio(lv, l) {                                          // delante de la puerta (los edificios miran al sur) o al lado del camino
  var z = l.f ? l.f[2] * 16 + (l.z - l.f[2] * 16) * 2 + 1 : l.b ? l.b + 2 : l.z + 7, i, x, y, m = null
  for (i = 0; i < VC_PASOS.length; i++) { x = Math.round(l.x) + VC_PASOS[i]; y = Number(lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z)); if (m === null || y < m[1]) m = [x, y, z] }
  return m                                                         // el hueco más bajo: así no queda arriba de un auto ni de un poste
}
ServerEvents.tick(event => {
  var s = event.server
  if (s.getTickCount() % 40 != 23 || !VD.r) return
  var lv = s.overworld(), g = String(s.persistentData.getString('apoc_carteles')), h = g ? g.split(';') : [], n = h.length
  s.players.forEach(p => {
    if (String(p.level.dimension) != 'minecraft:overworld') return
    VD.r.lugares.forEach(l => {
      if (!vlHay(l) || h.indexOf(l.id) >= 0 || Math.abs(l.x - p.x) > 90 || Math.abs(l.z - p.z) > 90 || !lv.hasChunk(Math.floor(l.x / 16), Math.floor((l.z + 26) / 16))) return
      var q = vcSitio(lv, l); h.push(l.id)
      s.runCommandSilent('setblock ' + q[0] + ' ' + (q[1] + 1) + ' ' + q[2] + ' apocalypse:place_' + l.q + '[facing=south]')
    })
  })
  if (h.length != n) s.persistentData.putString('apoc_carteles', h.join(';'))
})
