// priority: 28
// Lo que las secundarias suman al motor de la historia: lugares que este mundo confirma, y cambios a la vista (camas, faroles, tablas).
// Un lugar con `sec` sale de PS.lugar o de donde vive una persona. Si en este mundo no está, histLugar da null: nadie manda al jugador a un punto vacío.
global.SEC = { tick: {}, habla: {}, lugar: {} }
var SC = global.SEC

SC.donde = (server, l) => {
  var o = null, q, d, i
  if (l.ruta) { q = global.ROAD ? roDatos(server)[l.ruta] : null; return q ? { x: q[0], z: q[2], hay: true, zf: q[2] + 6 } : null }      // un sitio de la ruta: solo cuando ya está puesto
  if (l.persona) { d = PS.gente[l.persona]; q = PS.dato(server, l.persona); if (q.casa) o = { x: q.casa[0], z: q.casa[2] }; else if (q.c && !q.hogar && !q.sigue) o = { x: q.c[0], z: q.c[2] }; else o = PS.lugares(server, d).filter(p => !q.no || !q.no[p.id])[0] || null }
  else for (i = 0; !o && i < l.sec.length; i++) o = PS.lugar(server, l.sec[i], l.pueblo)
  return o ? { x: o.x, z: o.z, hay: true, zf: o.z + 6 } : null
}
if (global.histLugar) {
  var scHistLugar = global.histLugar
  global.histLugar = (server, id) => { var l = global.HIST.lugares[id]; return l && (l.sec || l.persona) ? SC.donde(server, l) : scHistLugar(server, id) }
}
SC.ctx = p => hwCtx(p)
SC.hecho = (p, paso) => global.HIST.hecho(hwCtx(p), paso)
SC.dato = (p, k) => global.HIST.dato(hwCtx(p), k)
SC.mundo = (server, paso) => global.HIST.mundo(hwCtxMundo(server)).h[paso] !== undefined
SC.evento = (p, n) => { global.histEvento(p, n, 1) }
SC.dist = (p, l) => Math.sqrt(Math.pow(Number(p.x) - l.x, 2) + Math.pow(Number(p.z) - l.z, 2))

// saca n objetos de una etiqueta. false si no alcanza
SC.saca = (p, tag, n) => {
  var inv = p.getInventory(), i, it, t = 0, k
  for (i = 0; i < inv.getContainerSize(); i++) { it = inv.getItem(i); if (it.hasTag(tag)) t += Number(it.getCount()) }
  if (t < n) return false
  for (i = 0; i < inv.getContainerSize() && n > 0; i++) { it = inv.getItem(i); if (!it.hasTag(tag)) continue; k = Math.min(n, Number(it.getCount())); it.shrink(k); n -= k }
  return true
}
// dos camas y un farol en un piso libre cerca: lo que se ve cuando alguien se muda. Solo pone bloques en el aire, nunca encima de algo
SC.camas = (server, c, n) => {
  var lv = server.overworld(), hechas = [], r, x, z, y, libre = (a, b, d) => psPiso(lv, a, b, d), pon = (a, b, d, t) => { server.runCommandSilent('execute in minecraft:overworld run setblock ' + a + ' ' + b + ' ' + d + ' ' + t + ' keep') }, luz = false
  for (r = 1; r <= 7 && hechas.length < n; r++) for (x = -r; x <= r && hechas.length < n; x++) for (z = -r; z <= r && hechas.length < n; z++) {
    if (Math.max(Math.abs(x), Math.abs(z)) != r) continue
    y = c.y
    // la cama y un paso libre al lado, para no tapar una puerta
    if (!libre(c.x + x, y, c.z + z) || !libre(c.x + x, y, c.z + z + 1) || !libre(c.x + x + 1, y, c.z + z) || !libre(c.x + x + 1, y, c.z + z + 1)) continue
    if (lv.canSeeSky(new PS_Pos(c.x + x, y + 1, c.z + z))) continue
    pon(c.x + x, y, c.z + z, 'minecraft:gray_bed[part=foot,facing=south]'); pon(c.x + x, y, c.z + z + 1, 'minecraft:gray_bed[part=head,facing=south]')
    hechas.push([c.x + x, y, c.z + z]); if (!luz) { luz = true; pon(c.x + x + 1, y, c.z + z + (x == -1 && z == -1 ? 0 : 1), 'immersiveengineering:lantern') }          // nunca en el punto donde van a vivir
  }
  return hechas
}
// barricadas de Just Barricades en las ventanas de una casa, mirando hacia afuera, y un farol adentro. Los zombis las gastan y se arreglan con palos, como cualquier otra del pack
SC.tapia = (server, c, radio, max) => {
  var lv = server.overworld(), n = 0, x, y, z, p, b
  for (x = -radio; x <= radio && n < max; x++) for (z = -radio; z <= radio && n < max; z++) for (y = 0; y <= 2 && n < max; y++) {
    p = new PS_Pos(c.x + x, c.y + y, c.z + z); b = String(lv.getBlockState(p).getBlock().getId())
    if (b.indexOf('glass') < 0) continue
    server.runCommandSilent('execute in minecraft:overworld run setblock ' + p.getX() + ' ' + p.getY() + ' ' + p.getZ() + ' just_barricades:spruce_barricade[health=3,facing=' + (Math.abs(x) > Math.abs(z) ? x > 0 ? 'east' : 'west' : z > 0 ? 'south' : 'north') + ']'); n++
  }
  server.runCommandSilent('execute in minecraft:overworld run setblock ' + (c.x + 1) + ' ' + c.y + ' ' + c.z + ' immersiveengineering:lantern keep')
  return n
}

PS.alHablar = (server, p, id, agachado) => { var l = SC.habla[id] || [], i; for (i = 0; i < l.length; i++) if (l[i](server, p, agachado)) return true; return false }
SC.alHablar = (id, f) => { (SC.habla[id] = SC.habla[id] || []).push(f) }
ServerEvents.tick(event => {
  var s = event.server, n = Number(s.getTickCount())
  if (n % 10 != 3 || typeof hwCtx != 'function') return
  Object.keys(SC.tick).forEach((k, i) => { try { SC.tick[k](s, n) } catch (e) { if (!SC['mal_' + k]) { SC['mal_' + k] = 1; console.error('[Sec] ' + k + ': ' + e + ' ' + (e.stack || '')) } } })
})
