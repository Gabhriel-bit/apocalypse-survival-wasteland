// priority: 40
// Un cartel frente a cada lugar del papel, con su mismo ícono y su misma palabra (bloques de carteles_lugar.js). Se pone una vez, al acercarse alguien.
var VC_PASOS = [0, 3, -3, 6, -6, 9, -9]
function vcSitio(lv, l) {                                          // delante de la puerta (los edificios miran al sur) o al lado del camino
  var z = l.f ? l.f[2] * 16 + (l.z - l.f[2] * 16) * 2 + 1 : l.b ? l.b + 2 : l.z + 7, i, x, y, m = null
  for (i = 0; i < VC_PASOS.length; i++) { x = Math.round(l.x) + VC_PASOS[i]; y = Number(lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z)); if (m === null || y < m[1]) m = [x, y, z] }
  return m                                                         // el hueco más bajo: así no queda arriba de un auto ni de un poste
}
// El camino de la plaza a la parada de Larkin, por la avenida que pasa entre las dos: [id, chunk x, chunk z, flecha, cara]. De la plaza se sale por
// cualquier lado, así que hay uno en cada esquina suya y uno al medio; después, uno cada tres chunks, y el último donde empieza el lote
function vcSenda(k) {
  var a = k && k.m ? k.m.filter(m => m[3] == 'plaza')[0] : null, b = k && k.m ? k.m.filter(m => m[3] == 'parada')[0] : null, z, l, x
  if (!a || !b || b[1] - a[1] < 8 || b[2] != a[2] + a[6] + 1) return []                 // solo con el plano de siempre: la parada al este, cruzando la avenida
  z = b[2] - 1; l = [[a[1] - 1, 'left'], [a[1] + 1, 'left'], [a[1] + a[5], 'left']]
  for (x = a[1] + a[5] + 2; x < b[1] - 2; x += 3) l.push([x, 'ahead'])
  l.push([b[1] - 1, 'right'])
  return l.map((q, i) => ['way' + i, q[0], z, q[1], q[1] == 'left' ? 'north' : 'west'])
}
// el lugar más despejado del chunk, y para los que miran al oeste también del siguiente: el cartel ocupa tres de ancho y se tiene que ver desde diez bloques. h(x, z) es la primera altura libre
function vcHueco(q, h, otro) {
  var n = q[4] == 'north', m = null, y0 = 999, i, j, u, w, x, z, p, x0 = q[1] * 16, z0 = q[2] * 16, H = {}, alto = (a, b) => { var c = a + ',' + b; return H[c] === undefined ? H[c] = h(a, b) : H[c] }
  for (i = 1; i < 16; i += 3) for (j = 1; j < 15; j += 3) y0 = Math.min(y0, alto(x0 + i, z0 + j))
  ;(n ? [13, 12, 11] : [12, 13, 11, 3, 2, 4]).forEach((w0, r) => { for (i = 2; i < 14; i++) {
    x = x0 + i; z = z0 + w0; p = r * 2 + Math.abs(i - 8) / 4
    for (u = -1; u <= 1; u++) for (w = 0; w <= 10; w++) p += Math.max(0, alto(n ? x + u : x - w, n ? z - w : z + u) - y0 - (w ? 1 : 0)) * (w ? 1 : 12)
    if (m === null || p < m[3]) m = [x, y0, z, p]
  } })
  if (!n && !otro) { p = vcHueco([q[0], q[1] + 1, q[2], q[3], q[4]], h, true); if (p[3] < m[3]) return p }
  return [m[0], alto(m[0], m[2]), m[2], m[3]]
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
  vcSenda(VD.r.larkin).forEach(q => {
    if (h.indexOf(q[0]) >= 0 || !s.players.some(p => String(p.level.dimension) == 'minecraft:overworld' && Math.abs(q[1] * 16 + 8 - p.x) < 90 && Math.abs(q[2] * 16 + 8 - p.z) < 90)) return
    for (var i = -1; i <= 1; i++) if (!lv.hasChunk(q[1] + i, q[2])) return                       // el de atrás se mira, el de adelante puede ser el elegido
    var c = vcHueco(q, (x, z) => Number(lv.getHeight(VR_Tipo.WORLD_SURFACE, x, z))); h.push(q[0])
    s.runCommandSilent('setblock ' + c[0] + ' ' + (c[1] + 1) + ' ' + c[2] + ' apocalypse:way_bus_' + q[3] + '[facing=' + q[4] + ']')
  })
  if (h.length != n) s.persistentData.putString('apoc_carteles', h.join(';'))
})
