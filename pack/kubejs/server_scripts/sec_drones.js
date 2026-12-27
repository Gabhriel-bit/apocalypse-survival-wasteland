// priority: 24
// A2 · los tres drones que quedan. Cada uno es el War Drone del pack sin inteligencia y sin daño: lo mueve este archivo, solo mientras hay alguien cerca.
// De día da vueltas; de noche baja a cargar al lado de su batería. Tocarlo mientras carga lo espanta hasta mañana. Una valija a la vista lo hace bajar veinte segundos.
// Guardado: apoc_sec_drones = {1: {n: dónde duerme, c: la batería, corte: día, susto: día, r: dónde quedó}, ...}. Desarmado, no vuelve nunca.
global.JOAN = { D: null, V: {}, MAL: {}, LUGAR: { 1: ['puerto', 'a4_dron'], 2: ['puesto', 'a6_llega'], 3: ['base', 'a8_llega'] }, PASO: { 1: 'joan_harbor', 2: 'joan_post', 3: 'joan_camp' },
  BATERIA: 'immersiveengineering:capacitor_lv', RADIO: 18, TORNILLOS: 4, ESPERA: 400, NOMBRE: 'apocalypse.side.drones.name' }
var JO = global.JOAN
JO.datos = s => { if (!JO.D) try { JO.D = JSON.parse(String(s.persistentData.getString('apoc_sec_drones')) || '{}') } catch (e) { JO.D = {} } return JO.D }
JO.guarda = s => { s.persistentData.putString('apoc_sec_drones', JSON.stringify(JO.D)) }
// el centro del lugar, cuando la historia ya puso allí lo suyo. Antes no: el dron dormiría donde después va una casa
JO.centro = (s, i) => { var id = JO.LUGAR[i][0]; if (JO.finge) return JO.finge(i); if (typeof hwBase == 'undefined' || hwBase(s, id) == null) return null; return global.histLugar(s, id) }
JO.noche = s => { var h = PS.hora(s); return h >= 13000 && h < 23000 }
function joSuena(s, p, son, vol, tono) { s.runCommandSilent('execute in minecraft:overworld run playsound ' + son + ' neutral @a ' + p.map(v => Number(v).toFixed(1)).join(' ') + ' ' + vol + ' ' + tono) }
function joHumo(s, p, que, n) { s.runCommandSilent('execute in minecraft:overworld run particle ' + que + ' ' + p.map(v => Number(v).toFixed(1)).join(' ') + ' 0.6 0.5 0.6 0.02 ' + n) }
function joDice(p, k, a) { p.displayClientMessage(a ? Text.translate('apocalypse.side.drones.' + k, a) : Text.translate('apocalypse.side.drones.' + k), true) }
// un claro de tres por tres a cielo abierto y, al lado, sitio para la batería. Cada vuelta sin suerte acepta un terreno más desparejo
JO.nido = (s, l, flojo) => {
  var lv = s.overworld(), r, i, a, q, x, z, bien, lado, m = psSueloMedio(lv, l.x, l.z)
  for (r = 16; r <= 44 + flojo * 8; r += 4) for (i = 0; i < 12; i++) {
    a = i * 0.5236 + r; q = PS.piso(lv, l.x + Math.cos(a) * r, l.z + Math.sin(a) * r, 0, false); if (!q || Math.abs(q.y - m) > 4 + flojo * 6) continue
    bien = true; for (x = -1; x <= 1 && bien; x++) for (z = -1; z <= 1 && bien; z++) bien = psPiso(lv, q.x + x, q.y, q.z + z) && lv.canSeeSky(new PS_Pos(q.x + x, q.y + 1, q.z + z))
    if (!bien) continue
    lado = [[3, 0], [-3, 0], [0, 3], [0, -3]].filter(d => psPiso(lv, q.x + d[0], q.y, q.z + d[1]))[0]
    if (lado) return { n: [q.x + 0.5, q.y, q.z + 0.5], c: [q.x + lado[0], q.y, q.z + lado[1]] }
  }
  return null
}
function joSuyos(s, i, l) { var r = [], L = s.overworld().getEntitiesWithin(new PS_AABB(l.x - 80, -64, l.z - 80, l.x + 80, 320, l.z + 80)), k, e; for (k = 0; k < L.size(); k++) { e = L.get(k); if (String(e.type) == 'minecraft:wither' && e.getTags().contains('apoc_joan_' + i) && !e.isRemoved()) r.push(e) } return r }
JO.borra = i => { var v = JO.V[i]; if (v && v.e && !v.e.isRemoved()) v.e.discard(); delete JO.V[i] }
function joCrea(s, i, l, d) {
  var ya = joSuyos(s, i, l), e = ya[0], n = JO.noche(s) && d.susto != PS.dia(s)
  if (!e) {
    e = s.overworld().createEntity('minecraft:wither')
    e.mergeNbt({ NoAI: true, NoGravity: true, Invulnerable: true, Silent: true, PersistenceRequired: true, Tags: ['apoc_joan', 'apoc_joan_' + i], CustomName: '{"translate":"' + JO.NOMBRE + '"}' })
    if (n) e.setPos(d.n[0], d.n[1], d.n[2]); else e.setPos(l.x + JO.RADIO, joAlto(s, l, d), l.z)
    e.spawn()
  }
  return JO.V[i] = { e: e, est: n ? 'posado' : 'vuela', a: 0, l: l, alto: joAlto(s, l, d), t: 0, tor: 0 }
}
function joAlto(s, l, d) { return Math.max(d.n[1] + 20, Number(s.overworld().getHeight(PS_Alto.MOTION_BLOCKING_NO_LEAVES, Math.floor(l.x), Math.floor(l.z))) + 14) }
JO.cortado = (s, d) => d.corte === PS.dia(s) || String(s.overworld().getBlock(d.c[0], d.c[1], d.c[2]).id) != JO.BATERIA       // si alguien se llevó la batería, tampoco carga
JO.avisa = (s, x, z, i) => {
  s.players.forEach(p => { if (p.isSpectator() || String(p.level.dimension) != 'minecraft:overworld' || SC.dist(p, { x: x, z: z }) > 48 || SC.hecho(p, JO.PASO[i]) || global.HIST.avance(hwCtx(p)).n['evento:joan_d' + i]) return; SC.evento(p, 'joan_d' + i) })
}

SC.tick.drones = (s, n) => {
  if (n % 20 != 3) return
  var i, d, l, v, D, lv = s.overworld(), q
  for (i = 1; i <= 3; i++) {
    if (!SC.mundo(s, JO.LUGAR[i][1])) continue
    D = JO.datos(s); d = D[i]
    if (d && d.r) { JO.avisa(s, d.r[0], d.r[2], i); continue }          // ya está en el piso: quien llega después encuentra la lista en los restos
    l = JO.centro(s, i); if (!l) continue
    if (!psCerca(s, l.x, l.z, JO.V[i] ? 112 : 96) || String(lv.getDifficulty()).toLowerCase() == 'peaceful') { JO.borra(i); continue }
    if (!psCargado(lv, l.x - 48, l.z - 48) || !psCargado(lv, l.x + 48, l.z + 48) || !psCargado(lv, l.x - 48, l.z + 48) || !psCargado(lv, l.x + 48, l.z - 48)) continue
    if (!d) {
      if (n % 200 != 3 && !JO.finge) continue
      q = JO.nido(s, l, JO.MAL[i] || 0); if (!q) { JO.MAL[i] = Math.min(4, (JO.MAL[i] || 0) + 1); continue }
      D[i] = d = q; JO.guarda(s); s.runCommandSilent('execute in minecraft:overworld run setblock ' + q.c.join(' ') + ' ' + JO.BATERIA + ' keep')
    }
    v = JO.V[i]; if (!v || v.e.isRemoved()) v = joCrea(s, i, l, d)
    if (n % 100 == 3) joSuyos(s, i, l).forEach(e => { if (e != v.e) e.discard() })            // uno solo, aunque el servidor se haya cortado
    // la hora manda, salvo mientras mira una valija
    if (v.est == 'vuela' && JO.noche(s) && d.susto != PS.dia(s)) { v.est = 'posado'; v.llego = false; v.tor = 0 }
    if (v.est == 'posado' && !JO.noche(s)) { v.est = 'sube'; v.tor = 0 }
    if (v.est == 'posado' && v.llego && !JO.cortado(s, d)) { joHumo(s, [d.c[0] + 0.5, d.c[1] + 1.1, d.c[2] + 0.5], 'minecraft:electric_spark', 4); if (n % 60 == 3) joSuena(s, d.n, 'minecraft:block.beacon.ambient', 0.7, 1.6) }
    if (i == 1) s.players.forEach(p => { if (!p.isSpectator() && String(p.level.dimension) == 'minecraft:overworld' && SC.hecho(p, 'a4_dron') && !SC.hecho(p, 'joan_see') && SC.dist(p, { x: Number(v.e.x), z: Number(v.e.z) }) < 56) SC.evento(p, 'joan_visto') })
  }
}
// un paso de vuelo: primero alto, después de lado, después abajo. Así no atraviesa casas
JO.vuela = (s, i, v) => {
  var e = v.e, x = Number(e.x), y = Number(e.y), z = Number(e.z), d = JO.datos(s)[i], m, dx, dz, q, h, cruza
  v.t++
  if (v.est == 'vuela' || v.est == 'sube') {
    if (v.est == 'sube' && y >= v.alto - 0.5) { v.est = 'vuela'; v.a = Math.atan2(z - v.l.z, x - v.l.x) }
    if (v.est == 'vuela') v.a += 0.02
    m = v.est == 'sube' ? [x, v.alto, z] : [v.l.x + Math.cos(v.a) * JO.RADIO, v.alto, v.l.z + Math.sin(v.a) * JO.RADIO]
  } else m = v.est == 'posado' ? d.n : [v.cebo[0] + 0.5, v.cebo[1] + 1.2, v.cebo[2] + 0.5]
  dx = m[0] - x; dz = m[2] - z; h = Math.sqrt(dx * dx + dz * dz); cruza = h > 0.6 && v.est != 'vuela'
  q = Math.min(1, 0.45 / (h || 1)); m = [x + dx * q, y + Math.max(-0.3, Math.min(0.3, (cruza ? Math.max(v.alto, m[1]) : m[1]) - y)), z + dz * q]
  if (cruza && y < v.alto - 1) { m[0] = x; m[2] = z }                         // todavía está bajo: sube derecho
  if (v.est != 'vuela' && v.est != 'sube' && !v.llego && h < 0.3 && Math.abs(m[1] - y) < 0.05) { v.llego = true; v.hasta = v.t + JO.ESPERA; if (v.est == 'cebo') joSuena(s, v.cebo, 'minecraft:block.note_block.bit', 1, 0.8) }
  var posado = v.est == 'posado' && v.llego ? 220 : 0; if (Number(e.getInvulnerableTicks()) != posado) e.setInvulnerableTicks(posado)       // 220: rotores y luces apagados
  if (!v.llego || v.est == 'vuela' || v.est == 'sube') { e.setPos(m[0], m[1], m[2]); if (h > 0.05) { q = Math.atan2(dz, dx) * 57.29578 - 90; e.setYaw(q); e.setYBodyRot(q); e.setYHeadRot(q) } }
  if (v.t % 30 == 0 && !posado) joSuena(s, [x, y, z], 'immersive_aircraft:propeller_small', 0.8, 1.2)
  if (v.est == 'cebo' && v.llego && v.t >= v.hasta) {                                  // nadie lo tocó: quema la valija y se va
    if (String(s.overworld().getBlock(v.cebo[0], v.cebo[1], v.cebo[2]).id).indexOf('luggage') > 0) s.runCommandSilent('execute in minecraft:overworld run setblock ' + v.cebo.join(' ') + ' minecraft:air')
    joHumo(s, v.cebo, 'minecraft:flame', 30); joSuena(s, v.cebo, 'minecraft:entity.blaze.shoot', 0.8, 0.7); s.players.forEach(p => { if (SC.dist(p, { x: x, z: z }) < 32) joDice(p, 'burned') }); v.est = 'sube'; v.llego = false; v.tor = 0
  }
}
ServerEvents.tick(event => {
  for (var i in JO.V) try { if (JO.V[i].e.isRemoved()) delete JO.V[i]; else JO.vuela(event.server, i, JO.V[i]) } catch (x) { console.error('[Sec] dron ' + i + ': ' + x); JO.borra(i) }
})
// el señuelo: cualquier valija puesta a cielo abierto mientras da vueltas
JO.valija = (s, x, y, z) => {
  for (var i in JO.V) { var v = JO.V[i]; if (v.est != 'vuela' || SC.dist({ x: x, z: z }, v.l) > 40 || !s.overworld().canSeeSky(new PS_Pos(x, y + 1, z))) continue; v.est = 'cebo'; v.cebo = [x, y, z]; v.llego = false; v.tor = 0; return i }
  return null
}
BlockEvents.placed(event => { var b = event.block; if (String(b.id).indexOf('luggage') < 0 || String(event.level.dimension) != 'minecraft:overworld') return; JO.valija(event.server, Number(b.x), Number(b.y), Number(b.z)) })
JO.toca = (s, p, i) => {
  var v = JO.V[i], d = JO.datos(s)[i], q
  if (!v || !d || !v.llego || (v.est != 'posado' && v.est != 'cebo')) return 'nada'
  if (v.est == 'posado' && !JO.cortado(s, d)) { d.susto = PS.dia(s); JO.guarda(s); v.est = 'sube'; v.llego = false; v.tor = 0; joSuena(s, d.n, 'minecraft:block.beacon.deactivate', 1.2, 1.6); joDice(p, 'scared'); return 'susto' }
  if (v.ult !== undefined && v.t - v.ult < 12) return 'espera'                  // un tornillo por vez
  v.ult = v.t; v.tor++; q = [Number(v.e.x), Number(v.e.y) + 1, Number(v.e.z)]; joSuena(s, q, 'minecraft:block.iron_trapdoor.open', 0.8, 1.4 + v.tor * 0.1)
  if (v.tor < JO.TORNILLOS) { joDice(p, 'screw', [String(v.tor), String(JO.TORNILLOS)]); return 'tornillo' }
  d.r = [Math.floor(q[0]), Math.floor(q[1] - 1), Math.floor(q[2])]; JO.guarda(s); JO.borra(i); joHumo(s, q, 'minecraft:large_smoke', 24); joSuena(s, q, 'minecraft:block.beacon.deactivate', 1.4, 0.6)
  if (!v.cebo || v.est == 'posado') s.runCommandSilent('execute in minecraft:overworld run setblock ' + d.r.join(' ') + ' apocalypse:wreck_part keep')
  if (!SC.hecho(p, JO.PASO[i])) SC.evento(p, 'joan_d' + i)
  JO.avisa(s, d.r[0], d.r[2], i); return 'listo'
}
ItemEvents.entityInteracted(event => {
  var e = event.target, i; if (!e || String(e.type) != 'minecraft:wither' || !e.getTags().contains('apoc_joan')) return
  if (String(event.hand) == String(PS_Mano)) for (i in JO.V) if (JO.V[i].e == e) try { JO.toca(event.server, event.player, i) } catch (x) { console.error('[Sec] desarmar: ' + x) }
  event.cancel()
})
JO.corta = (s, p, x, y, z) => {
  var D = JO.datos(s), i, d
  for (i in D) { d = D[i]; if (d.r || d.c[0] != x || d.c[1] != y || d.c[2] != z) continue; if (!JO.noche(s)) { joDice(p, 'idle'); return true } if (d.corte !== PS.dia(s)) { d.corte = PS.dia(s); JO.guarda(s); joSuena(s, d.c, 'minecraft:block.lever.click', 1, 0.6) } joDice(p, 'cut'); return true }
  return false
}
BlockEvents.rightClicked(JO.BATERIA, event => { if (String(event.hand) != 'MAIN_HAND' || String(event.level.dimension) != 'minecraft:overworld' || event.player.isCrouching()) return; var b = event.block; if (JO.corta(event.server, event.player, Number(b.x), Number(b.y), Number(b.z))) event.cancel() })
ServerEvents.loaded(event => { JO.D = null; JO.V = {}; JO.MAL = {} })
