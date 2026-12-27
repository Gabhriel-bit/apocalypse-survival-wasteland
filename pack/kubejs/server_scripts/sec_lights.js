// priority: 24
// M1 · Keep the Lights On: los dos reflectores, a quién llaman y qué queda después.
global.SECL = { on: null, quien: {} }
var SL = global.SECL
// los reflectores se plantan una sola vez, en dos puntos libres del patio. Guardado: apoc_sec_lights = "x,y,z;x,y,z;campoX,campoZ"
function slSitio(server, l) {
  var t = String(server.persistentData.getString('apoc_sec_lights')), lv = server.overworld(), o = [], r, i, a, c, k, q
  if (t) return t.split(';').map(p => p.split(',').map(Number))
  if (!psCargado(lv, l.x - 20, l.z - 20) || !psCargado(lv, l.x + 20, l.z + 20)) return null
  for (r = 10; r <= 26 && o.length < 2; r += 4) for (i = 0; i < 12 && o.length < 2; i++) {
    a = i * 0.5236 + r; q = PS.piso(lv, l.x + Math.cos(a) * r, l.z + Math.sin(a) * r, 0, false)
    if (!q || !lv.canSeeSky(new PS_Pos(q.x, q.y + 1, q.z)) || Math.abs(q.y - psSueloMedio(lv, l.x, l.z)) > 4 || (o.length && Math.abs(q.x - o[0][0]) + Math.abs(q.z - o[0][2]) < 8)) continue
    o.push([q.x, q.y, q.z])
  }
  if (!o.length) return null
  // el campo: 44 bloques hacia el lado con menos camino
  c = null; for (i = 0; i < 8; i++) { a = i * 0.7854; k = [Math.round(l.x + Math.cos(a) * 44), Math.round(l.z + Math.sin(a) * 44)]; if (typeof VD == 'undefined' || !VD.r || vlLejos(VD.r.caminos, k[0], k[1], 12)) { c = k; break } }
  c = c || [l.x + 44, l.z]
  o.forEach(p => { [0, 1, 2].forEach(h => { server.runCommandSilent('execute in minecraft:overworld run setblock ' + p[0] + ' ' + (p[1] + h) + ' ' + p[2] + ' minecraft:iron_bars keep') }); server.runCommandSilent('execute in minecraft:overworld run setblock ' + p[0] + ' ' + (p[1] + 3) + ' ' + p[2] + ' doomsday_decoration:floodlight[facing=' + (Math.abs(l.x - p[0]) > Math.abs(l.z - p[2]) ? l.x > p[0] ? 'east' : 'west' : l.z > p[2] ? 'south' : 'north') + '] keep') })
  o.push([c[0], c[1]]); server.persistentData.putString('apoc_sec_lights', o.map(p => p.join(',')).join(';')); return o
}
function slPrende(server, s, si) {
  s.slice(0, -1).forEach(p => { [[1, 3, 0], [-1, 3, 0], [0, 3, 1], [0, 3, -1], [0, 4, 0]].forEach(d => { server.runCommandSilent('execute in minecraft:overworld run ' + (si ? 'setblock ' + (p[0] + d[0]) + ' ' + (p[1] + d[1]) + ' ' + (p[2] + d[2]) + ' minecraft:light[level=15] keep' : 'fill ' + (p[0] + d[0]) + ' ' + (p[1] + d[1]) + ' ' + (p[2] + d[2]) + ' ' + (p[0] + d[0]) + ' ' + (p[1] + d[1]) + ' ' + (p[2] + d[2]) + ' air replace minecraft:light')) }) })
}
SC.tick.lights = (server, n) => {
  var l = global.histLugar(server, 'lights_puesto'), h = PS.hora(server), lv = server.overworld(), s, si, como, cerca, meta
  if (!l || n % 20 != 3) return
  cerca = server.players.filter(p => String(p.level.dimension) == 'minecraft:overworld' && SC.dist(p, l) < 128); if (!cerca.length) { SL.on = null; return }
  s = slSitio(server, l); if (!s) return
  como = global.HIST.mundo(hwCtxMundo(server)).d.lights
  si = (h >= 12500 && h < 23300) && como != 'off'
  if (SL.on !== si && psCargado(lv, s[0][0], s[0][2])) { slPrende(server, s, si); if (SL.on !== null) server.runCommandSilent('execute in minecraft:overworld run playsound minecraft:block.beacon.' + (si ? 'activate' : 'deactivate') + ' block @a ' + s[0].join(' ') + ' 1.4 0.6'); SL.on = si }
  cerca.forEach(p => {
    if (p.isSpectator()) return
    if (si && !como && SC.dist(p, l) < 110 && !SC.hecho(p, 'lights_see')) SC.evento(p, 'lights_vistas')
    if (como && h >= 13500 && h < 23000 && SC.dist(p, l) < 80 && SC.hecho(p, 'lights_pick') && !SC.hecho(p, 'lights_after') && PS.dia(server) >= global.HIST.avance(hwCtx(p)).h.lights_pick) SC.evento(p, 'lights_noche')
  })
  if (!si || n % 100 != 3) return
  // la luz llama: los que no persiguen a nadie van hacia ella; girada, al campo
  meta = como == 'campo' ? s[s.length - 1] : [l.x, l.z]
  var i, e, L = lv.getEntitiesWithin(new PS_AABB(l.x - 64, -64, l.z - 64, l.x + 64, 320, l.z + 64)), k = 0
  for (i = 0; i < L.size() && k < 24; i++) {
    e = L.get(i); if (!e.isMonster() || !e.isAlive() || e.getTarget() != null) continue
    if (Math.pow(Number(e.x) - meta[0], 2) + Math.pow(Number(e.z) - meta[1], 2) < 36) continue
    k++; e.getNavigation().moveTo(meta[0] + (k % 5) - 2, Number(lv.getHeight(PS_Alto.MOTION_BLOCKING_NO_LEAVES, meta[0], meta[1])), meta[1] + (k % 3) - 1, 0.9)
  }
}
