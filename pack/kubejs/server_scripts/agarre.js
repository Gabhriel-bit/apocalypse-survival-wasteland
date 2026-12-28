// priority: 890
// Agarre con mordida, de frente: un infectado común, en vez de pegar, agarra. Números en agarre_regla.js; dibujo en client_scripts/agarre_cliente.js.
// Funciona solo. Si algún día hay un sistema de caída y rescate (global.mtCaido, global.mtProtegido), lo respeta: por eso la prioridad menor que 1000.
// No se le cambia nada al jugador (ni velocidad ni efectos): si algo falla, no queda nada que deshacer. Sin nadie agarrado no hay trabajo por tick.
const AGA = { de: {}, zombi: {}, sale: [], libre: {}, prot: {}, pantalla: {}, tick: 0, morde: false, azar: () => Math.random() }
global.AGA = AGA
const AGA_QUIEN = { 'minecraft:zombie': 1, 'minecraft:zombie_villager': 1, 'minecraft:husk': 1, 'hordes:zombie_player': 1, 'hordes:husk_player': 1 }
const AGA_Vec = Java.loadClass('net.minecraft.world.phys.Vec3')
const AGA_Inf = Platform.isLoaded('infectados') ? { M: Java.loadClass('apocalypse.infectados.Miembros'), D: Java.loadClass('apocalypse.infectados.Datos') } : null

function agaU(p) { return String(p.getUuid()) }
function agaTx(k) { return Text.translate('apocalypse.death.grab.' + k) }
function agaTx1(k, a) { return Text.translate('apocalypse.death.grab.' + k, a) }
function agaDim(e) { return String(e.level.getDimension()) }
global.agaDe = p => AGA.de[agaU(p)] !== undefined
// lo libera sin mordida ni premio: cayó, murió o empezó una escena
global.agaSuelta = p => { agaFin(agaU(p), 'corta') }

// a los que están cerca, para que lo dibujen
function agaAvisa(g, a) {
  g.p.server.players.forEach(q => {
    if (agaDim(q) != g.dim || Number(q.distanceToEntitySqr(g.z)) > 9216) return
    q.sendData('apoc_agarre', { a: a, z: NBT.i(Number(g.z.getId())), p: NBT.i(Number(g.p.getId())) })
  })
}
// sin piernas no llega; sin un brazo no agarra
function agaEntero(z) {
  if (AGA_Inf == null) return true
  var f = Number(AGA_Inf.M.falta(z)); if (f == 0) return true
  for (var k = 2; k < 10; k++) if (AGA_Inf.D.falta(f, k)) return false
  return true
}
function agaEscena(p) { return !!(global.cineProtegido && global.cineProtegido(p)) || (typeof clsPendente == 'function' && !!clsPendente(p)) }
// el primer infectado de cada jugador gruñe y espera un segundo: hasta que eso pase, no agarra nadie
function agaPrimero(p, u) { return typeof penFalta == 'function' && (penFalta(p.server, u) || (PEN.ate[u] !== undefined && Number(p.server.getTickCount()) < PEN.ate[u])) }
function agaPuede(p, z) {
  var u = agaU(p), dx = Number(z.getX()) - Number(p.getX()), dz = Number(z.getZ()) - Number(p.getZ())
  if (!AGA_QUIEN[String(z.type)] || !z.isAlive() || z.isBaby() || z.isPassenger() || z.persistentData.contains('mt_id') || AGA.zombi[Number(z.getId())]) return false
  if (AGA.de[u] || AGA.libre[u] > AGA.tick || AGA.pantalla[u]) return false
  if (!p.isAlive() || p.isCreative() || p.isSpectator() || p.isPassenger() || p.isSleeping() || p.isBlocking() || p.isInWater() || !p.onGround()) return false
  if (Number(p.invulnerableTime) > 10) return false            // ese golpe no iba a doler: no cuenta para el 6 %
  if (Math.abs(Number(z.getY()) - Number(p.getY())) > AGR.ALTO || AGR.angulo(Number(p.getYaw()), dx, dz) > AGR.FRENTE) return false
  if (Math.floor(Number(p.server.overworld().getDayTime()) / 24000) < AGR.DIA) return false
  if (p.containerMenu != p.inventoryMenu || agaEscena(p) || agaPrimero(p, u)) return false
  if ((global.mtCaido && global.mtCaido(p)) || (global.mtProtegido && global.mtProtegido(p))) return false
  return agaEntero(z) && AGA.azar() < AGR.CHANCE
}
function agaAgarra(p, z) {
  var u = agaU(p), x = Number(p.getX()), zz = Number(p.getZ()), dx = Number(z.getX()) - x, dz = Number(z.getZ()) - zz, d = Math.sqrt(dx * dx + dz * dz)
  if (d < 0.05) { var a = Number(p.getYaw()) * 0.0174532925; dx = -Math.sin(a); dz = Math.cos(a); d = 1 }
  var g = AGA.de[u] = { p: p, z: z, dim: agaDim(p), ini: AGA.tick, fim: AGA.tick + AGR.DURA, toques: 0, ult: -9, sosten: 0, aperta: false, muerde: -1, mordio: false,
    x: x, y: Number(p.getY()), zz: zz, dx: dx / d, dz: dz / d, d: d }
  AGA.zombi[Number(z.getId())] = u
  agaAvisa(g, 'ini'); agaSuena(g, 'minecraft:entity.zombie.ambient', 0.7)
  p.server.players.forEach(q => { if (agaU(q) != u && agaDim(q) == g.dim && Number(q.distanceToEntitySqr(p)) < 1024) q.displayClientMessage(agaTx1('mate', p.username).red(), true) })
}
function agaSuena(g, s, tono) { g.p.server.runCommandSilent('execute in ' + g.dim + ' run playsound ' + s + ' hostile @a[distance=..24] ' + g.x.toFixed(2) + ' ' + (g.y + 1.4).toFixed(2) + ' ' + g.zz.toFixed(2) + ' 1 ' + tono) }
// como: 'suelta' ganó, 'mordido' ya mordió, 'mate' alguien mató al zombi, 'corta' dejó de tener sentido
function agaFin(u, como) {
  var g = AGA.de[u]
  if (g === undefined) return
  delete AGA.de[u]; delete AGA.zombi[Number(g.z.getId())]
  AGA.libre[u] = AGA.tick + AGR.DESCANSO
  agaAvisa(g, como)
  if (como == 'suelta') {
    g.z.potionEffects.add('minecraft:slowness', AGR.ATURDE, 9, false, false); g.z.setTarget(null)
    AGA.sale.push({ z: g.z, dx: g.dx, dz: g.dz, t: 0 })
  }
  if (como == 'mordido' && g.z.isAlive()) g.z.potionEffects.add('minecraft:slowness', 10, 9, false, false)       // termina de tragar antes de volver a andar
  if (como == 'suelta' || como == 'mate') { AGA.prot[u] = AGA.tick + AGR.ATURDE; g.p.displayClientMessage(agaTx('loose').green(), true) }
}
function agaPaso(u) {
  var g = AGA.de[u], p = g.p, z = g.z, x, zz, w, d
  if (!p.isAlive() || p.isRemoved() || p.isSpectator() || agaDim(p) != g.dim || agaEscena(p)) return agaFin(u, 'corta')
  if (!z.isAlive() || z.isRemoved() || agaDim(z) != g.dim) return agaFin(u, g.mordio ? 'mordido' : 'mate')
  x = Number(p.getX()) - g.x; zz = Number(p.getZ()) - g.zz; d = x * x + zz * zz
  if (d > AGR.LEJOS * AGR.LEJOS || Math.abs(Number(p.getY()) - g.y) > AGR.LEJOS) return agaFin(u, 'corta')       // lo movió otra cosa: un comando, una explosión, una caída
  if (d > 0.09) p.teleportTo(g.x, Number(p.getY()), g.zz)
  d = g.d + (AGR.DIST - g.d) * AGR.curva((AGA.tick - g.ini) / AGR.LLEGA)
  z.getNavigation().stop(); z.teleportTo(g.x + g.dx * d, Number(p.getY()), g.zz + g.dz * d)
  z.getLookControl().setLookAt(Number(p.getX()), Number(p.getEyeY()), Number(p.getZ()), 90, 90)        // con la entidad, KubeJS no sabe cuál de las formas elegir
  if (g.muerde >= 0) {
    if (!g.mordio && AGA.tick - g.muerde >= AGR.CLAVA) agaMuerde(g)
    if (AGA.tick - g.muerde >= AGR.SUELTA) agaFin(u, 'mordido')
    return
  }
  AGR.pasa(g)
  w = AGR.resuelve(g, AGA.tick, AGA.azar())
  if (w == 'suelta') return agaFin(u, 'suelta')
  if (w == 'muerde') { g.muerde = AGA.tick; agaAvisa(g, 'muerde'); return }
  if (AGA.tick % 4 == 0) { d = AGR.barra(Math.max(g.toques / AGR.TOQUES, g.aperta ? g.sosten / AGR.SOSTIENE : 0), 20); p.displayClientMessage(agaTx1('free', Text.keybind('key.jump')).append(' ').append(Text.yellow(d[0])).append(Text.darkGray(d[1])), true) }
}
// el empujón: con move() se frena en las paredes
function agaSale(s) {
  var d = AGR.EMPUJA * (AGR.curva((s.t + 1) / AGR.SALE) - AGR.curva(s.t / AGR.SALE))
  s.t++
  if (!s.z.isAlive() || s.z.isRemoved()) return false
  s.z.move('self', new AGA_Vec(s.dx * d, 0, s.dz * d))
  return s.t < AGR.SALE
}
// la mordida es un golpe del zombi: The Hordes hace la misma tirada de infección que con cualquier otro
function agaMuerde(g) {
  g.mordio = true; agaSuena(g, 'minecraft:entity.generic.eat', 0.6)
  AGA.morde = true
  try { g.p.invulnerableTime = 0; g.p.attack(g.p.damageSources().mobAttack(g.z), AGR.MORDIDA) } finally { AGA.morde = false }
}
ServerEvents.tick(event => {
  AGA.tick++
  if (AGA.sale.length) try { AGA.sale = AGA.sale.filter(agaSale) } catch (e) { AGA.sale = []; console.error('[agarre] empujón: ' + e) }
  for (var u in AGA.de) {
    try { agaPaso(u) } catch (e) { console.error('[agarre] ' + e); try { agaFin(u, 'corta') } catch (x) { delete AGA.de[u]; AGA.zombi = {} } }        // pase lo que pase, queda libre
  }
})
function agaGolpe(p, fuente) {
  var z = fuente.getActual(), u
  if (z != null && z.isPlayer() && AGA.de[agaU(z)]) return true          // el agarrado no pega
  if (z == null || !p.isPlayer() || AGA.morde || !z.isLiving() || z.isPlayer()) return false
  u = agaU(p)
  if (AGA.prot[u] > AGA.tick && AGA_QUIEN[String(z.type)]) return true
  if (AGA.de[u] && AGA.zombi[Number(z.getId())] == u) return true
  if (fuente.getImmediate() != z || !agaPuede(p, z)) return false
  agaAgarra(p, z)
  return true
}
EntityEvents.hurt(event => {
  var corta = false
  if (event.entity.level.isClientSide()) return
  try { corta = agaGolpe(event.entity, event.source) } catch (e) { console.error('[agarre] golpe: ' + e) }
  if (corta) event.cancel()         // fuera del try: cancel() sale lanzando un error propio de KubeJS
})
NetworkEvents.dataReceived('apoc_agarre', event => {
  var u = agaU(event.player), a = String(event.data.getString('a')), v = event.data.getBoolean('v') == true
  if (a == 'pantalla') { if (v) AGA.pantalla[u] = true; else delete AGA.pantalla[u] }
  else if (a == 'tecla' && AGA.de[u]) AGR.tecla(AGA.de[u], v, AGA.tick)
})
function agaNo(event, p) { if (p != null && p.isPlayer() && !p.level.isClientSide() && AGA.de[agaU(p)]) event.cancel() }
ItemEvents.rightClicked(event => agaNo(event, event.player))
BlockEvents.rightClicked(event => agaNo(event, event.player))
BlockEvents.leftClicked(event => agaNo(event, event.player))
BlockEvents.broken(event => agaNo(event, event.player))
function agaOlvida(u) { agaFin(u, 'corta'); delete AGA.libre[u]; delete AGA.prot[u]; delete AGA.pantalla[u] }
PlayerEvents.loggedOut(event => { agaOlvida(agaU(event.player)) })
PlayerEvents.loggedIn(event => { agaOlvida(agaU(event.player)) })
