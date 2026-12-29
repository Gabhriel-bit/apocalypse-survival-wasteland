// Apocalypse Survival - drone de reconocimiento, de prueba: mira desde arriba mientras el cuerpo queda donde está, indefenso.
//
// - Clic derecho: despega y la vista pasa a su cámara. Shift: vuelve solo y cae en la mano. Si golpean al piloto, la vista vuelve al cuerpo.
// - Batería: 240 s (con lluvia, la mitad); con tormenta no despega. Alcance: 96 m. Hace ruido cada 3 s: los zombies lo oyen.
// - Sin batería, en el agua o tras chocar fuerte cae y queda como objeto en el lugar. Se recarga agachado y con clic en algo con energía.
// - El drone es un soporte de armadura invisible con el objeto en la cabeza: sin entidad nueva. Los sueltos (servidor cortado) se vuelven objeto.
// Dentro de funciones es var (Rhino).

const DR = global.DRONE_R, DR_ITEM = 'apocalypse:recon_drone', DR_VUELOS = {}
const DR_Pk = Java.loadClass('net.minecraft.network.protocol.game.ClientboundSetCameraPacket'), DR_Slot = Java.loadClass('net.minecraft.world.entity.EquipmentSlot'), DR_Mover = Java.loadClass('net.minecraft.world.entity.MoverType')
const DR_V = Java.loadClass('net.minecraft.world.phys.Vec3'), DR_Ev = Java.loadClass('net.minecraft.world.level.gameevent.GameEvent'), DR_Cap = Java.loadClass('net.minecraftforge.common.capabilities.ForgeCapabilities')
const DR_Datos = Java.loadClass('net.minecraft.network.protocol.game.ClientboundSetEntityDataPacket'), DR_Dato = Java.loadClass('net.minecraft.network.syncher.SynchedEntityData$DataValue'), DR_Tipos = Java.loadClass('net.minecraft.network.syncher.EntityDataSerializers')
const DR_Son = Java.loadClass('net.minecraft.network.protocol.game.ClientboundSoundEntityPacket'), DR_Canal = Java.loadClass('net.minecraft.sounds.SoundSource')
const DR_Reg = Java.loadClass('net.minecraft.core.registries.BuiltInRegistries'), DR_Sonidos = Java.loadClass('net.minecraft.sounds.SoundEvents')
const DR_RAD = 0.017453292519943295

// velocidad pedida según teclas y mirada [x, y, z]; 0,4 m por tick = 8 m/s en llano (testes/unit/defensa.test.js)
function drQuiere(f, l, u, yaw) {
  var n = Math.sqrt(f * f + l * l) || 1, s = Math.sin(yaw * DR_RAD), c = Math.cos(yaw * DR_RAD)
  n = 0.4 / Math.max(1, n)
  return [(l * c - f * s) * n, u * 0.25, (f * c + l * s) * n]
}
function drVista(p, e) { p.connection.send(new DR_Pk(e || p)); p.sendData(DR.CANAL, { id: e ? e.getId() : 0 }) }
function drSuena(e, id, vol, tono) { e.level.getServer().runCommandSilent('execute in ' + e.level.dimension + ' run playsound ' + id + ' neutral @a ' + e.getX() + ' ' + e.getY() + ' ' + e.getZ() + ' ' + vol + ' ' + tono) }

// zumbido pegado al drone: una copia cada 2 s, que dura de 2,3 a 3,3 s (nunca más de dos a la vez), y se corta cuando el drone se guarda.
// El soporte es mudo y el cliente no toca sonidos de entidades mudas: el dato 4 (Silent) va en falso solo a los clientes; en el servidor sigue mudo y no hace ruido de pasos.
function drZumba(server, p, e) {
  var l = Utils.newList(), ps = server.getPlayers(), son = DR_Reg.SOUND_EVENT.wrapAsHolder(DR_Sonidos.BEE_LOOP), i, q, dx, dy, dz
  l.add(new DR_Dato(4, DR_Tipos.BOOLEAN, false))
  for (i = 0; i < ps.size(); i++) {
    q = ps.get(i); dx = q.getX() - e.getX(); dy = q.getY() - e.getY(); dz = q.getZ() - e.getZ()
    if (q != p && (q.level != e.level || dx * dx + dy * dy + dz * dz > 256)) continue      // quien pilotea oye desde la cámara, aunque su cuerpo esté lejos
    q.connection.send(new DR_Datos(e.getId(), l))
    q.connection.send(new DR_Son(son, DR_Canal.NEUTRAL, e, 0.35, 1.8, server.getTickCount()))
  }
}

function drTermina(p, v, enMano) {   // guarda la batería gastada en el objeto y lo entrega o lo deja en el lugar
  var s = v.e.getItemBySlot(DR_Slot.HEAD).copy()
  delete DR_VUELOS[String(p.getUuid())]
  if (v.ve) drVista(p, null)
  s.setDamageValue(Math.min(DR.BATERIA - 1, Math.round(v.gasto)))
  if (enMano) p.give(s); else v.e.block.popItem(s)
  v.e.discard()
}
function drCae(p, v, clave) {
  drSuena(v.e, 'minecraft:entity.item.break', 1.2, 0.6); v.e.gameEvent(DR_Ev.BLOCK_DESTROY)
  defAviso(p, clave, [String(Math.floor(v.e.getX())), String(Math.floor(v.e.getY())), String(Math.floor(v.e.getZ()))])
  drTermina(p, v, false)
}

ItemEvents.rightClicked(DR_ITEM, e => {
  var p = e.player, L = e.level, k = String(p.getUuid()), s = e.item, a
  if (p.isFake() || DR_VUELOS[k] || p.shiftKeyDown) return
  if (L.isThundering()) { defAviso(p, 'drone_storm'); return }
  if (s.getDamageValue() >= DR.BATERIA - 5) { defAviso(p, 'drone_battery'); return }
  a = L.createEntity('minecraft:armor_stand')
  a.mergeNbt({ Invisible: true, NoGravity: true, Small: true, Silent: true, DisabledSlots: 4144959, Tags: ['apoc_drone_r'] })
  a.setPos(p.getX(), p.getY() + 1.6, p.getZ()); a.setYaw(p.getYaw())
  a.setItemSlot(DR_Slot.HEAD, s.copy())
  DR_VUELOS[k] = { e: a, gasto: s.getDamageValue(), m: [0, 0.2, 0], q: [0, 0, 0], yaw: p.getYaw(), pitch: 0, ve: true, vuelve: false, vida: p.getHealth(), n: 0, x: p.getX(), z: p.getZ() }
  a.spawn(); s.shrink(1)
  drSuena(a, 'minecraft:block.piston.extend', 0.6, 2)
  L.getServer().scheduleInTicks(3, () => { var v = DR_VUELOS[k]; if (v && v.e == a) drVista(p, a) })     // el cliente ya tiene que conocer la entidad
})

NetworkEvents.dataReceived(DR.CANAL, e => {
  var v = DR_VUELOS[String(e.player.getUuid())], d = e.data, c = x => Math.max(-1, Math.min(1, Number(x) || 0))
  if (!v || v.vuelve) return
  v.yaw = Number(d.getFloat('y')) || 0; v.pitch = Math.max(-90, Math.min(90, Number(d.getFloat('x')) || 0))
  v.q = drQuiere(c(d.getInt('f')), c(d.getInt('l')), c(d.getInt('u')), v.yaw)
  if (d.getBoolean('fin') && v.n > 20) drVuelve(e.player, v)
})
function drVuelve(p, v) { v.vuelve = true; if (v.ve) { v.ve = false; drVista(p, null) } defAviso(p, 'drone_back') }

function drPaso(server, p, v) {
  var e = v.e, dx, dy, dz, d, x0 = e.getX(), y0 = e.getY(), z0 = e.getZ(), i, pide
  v.n++; v.gasto += (e.level.isRainingAt(e.blockPosition()) ? 2 : 1) / 20
  dx = p.getX() - x0; dy = p.getY() + 1.4 - y0; dz = p.getZ() - z0; d = Math.sqrt(dx * dx + dy * dy + dz * dz)
  if (p.getHealth() < v.vida && !v.vuelve) drVuelve(p, v)
  v.vida = p.getHealth()
  if (v.vuelve) {
    if (d < 1.8) return drTermina(p, v, true)
    // vuelve por arriba: primero sube 6 m sobre el jugador, y baja cuando está encima
    i = Math.sqrt(dx * dx + dz * dz)
    pide = i > 2 ? [dx / i * 0.4, y0 < p.getY() + 6 ? 0.25 : 0, dz / i * 0.4] : [dx * 0.2, -0.25, dz * 0.2]
  } else {
    pide = v.q
    if (d > DR.ALCANCE && pide[0] * dx + pide[1] * dy + pide[2] * dz < 0) pide = [0, 0, 0]       // borde de la señal: solo deja volver
  }
  for (i = 0; i < 3; i++) v.m[i] += (pide[i] - v.m[i]) * 0.18
  e.noPhysics = false
  e.move(DR_Mover.SELF, new DR_V(v.m[0], v.m[1], v.m[2]))
  e.setYaw(v.yaw); e.setYHeadRot(v.yaw); e.setPitch(v.pitch)
  dx = e.getX() - x0 - v.m[0]; dz = e.getZ() - z0 - v.m[2]; d = Math.sqrt(dx * dx + dz * dz)
  if (d > 0.3) return drCae(p, v, 'drone_crash')                                           // choque a más de 6 m/s
  v.m = [e.getX() - x0, e.getY() - y0, e.getZ() - z0]
  if (e.isInWater()) return drCae(p, v, 'drone_crash')
  if (v.gasto >= DR.BATERIA - 1) return drCae(p, v, 'drone_empty')
  if (v.n % 40 == 4) drZumba(server, p, e)
  if (v.n % 60 == 0) e.gameEvent(DR_Ev.BLOCK_DESTROY)
  if (v.n % 10 == 0 && v.ve) {
    dx = p.getX() - e.getX(); dz = p.getZ() - e.getZ()
    defAviso(p, 'drone_hud', [String(Math.ceil((1 - v.gasto / DR.BATERIA) * 100)), String(Math.round(Math.sqrt(dx * dx + dz * dz)))])
  }
}
ServerEvents.tick(event => {
  var k, v, p, ps
  for (k in DR_VUELOS) {
    v = DR_VUELOS[k]; p = null; ps = event.server.getPlayers()
    for (var i = 0; i < ps.size(); i++) if (String(ps.get(i).getUuid()) == k) p = ps.get(i)
    try {
      if (!p || !p.isAlive() || p.level != v.e.level || v.e.isRemoved()) { if (p && v.ve) drVista(p, null); delete DR_VUELOS[k]; drSuelto(v.e, v.gasto) } else drPaso(event.server, p, v)
    } catch (err) { console.error('[defensa] drone: ' + err); delete DR_VUELOS[k]; if (p) drVista(p, null); drSuelto(v.e, v.gasto) }
  }
})
// un drone sin piloto se vuelve objeto donde quedó
function drSuelto(e, gasto) {
  if (e.isRemoved()) return
  var s = e.getItemBySlot(DR_Slot.HEAD).copy()
  if (gasto !== undefined) s.setDamageValue(Math.min(DR.BATERIA - 1, Math.round(gasto)))
  if (!s.isEmpty()) e.block.popItem(s)
  e.discard()
}
EntityEvents.spawned('minecraft:armor_stand', event => {
  var e = event.entity, k
  if (!e.getTags().contains('apoc_drone_r')) return
  for (k in DR_VUELOS) if (DR_VUELOS[k].e == e) return
  event.server.scheduleInTicks(2, () => drSuelto(e))
})

// recarga: agachado, clic derecho con el drone en algo que guarde energía. 200 FE por segundo de vuelo
BlockEvents.rightClicked(e => {
  var c, h, falta, n
  if (String(e.item.id) != DR_ITEM || !e.player.shiftKeyDown || String(e.hand) != 'MAIN_HAND' || !e.block.entity) return
  falta = Math.min(40, e.item.getDamageValue()); n = 0
  c = [e.facing, null].map(lado => e.block.entity.getCapability(DR_Cap.ENERGY, lado).orElse(null)).filter(x => x != null)     // la cara tocada; si no entrega, la batería entera
  if (c.length == 0) return
  for (h = 0; h < c.length && n == 0; h++) n = Math.floor(c[h].extractEnergy(falta * 200, false) / 200)
  if (n > 0) { e.item.setDamageValue(e.item.getDamageValue() - n); defSuena(e.block, 'minecraft:block.note_block.bit', 0.5, 1.6) }
  defAviso(e.player, falta == 0 || n > 0 ? 'drone_charge' : 'drone_no_power', falta == 0 || n > 0 ? [String(Math.ceil((1 - e.item.getDamageValue() / DR.BATERIA) * 100))] : undefined)
  e.cancel()
})
ServerEvents.recipes(event => {
  event.shaped(DR_ITEM, ['PCP', 'EME', 'PBP'], { P: 'immersive_aircraft:propeller', C: 'securitycraft:security_camera', E: 'immersiveengineering:component_electronic', M: 'securitycraft:camera_monitor', B: 'immersiveengineering:capacitor_lv' }).id('apocalypse:defensa/drone')
})
