// Zombis y vehiculos. Los numeros estan en global.VZO, para ajustarlos en un solo lugar.
// 1) Atropellar: el mod de autos solo mira su caja de 0,9 a 2 m, y a 40 km/h saca 5 de vida. Aca cuenta el largo y el ancho del vehiculo que se ve, y el golpe crece con la velocidad.
// 2) La chapa cubre: el golpe cuerpo a cuerpo a quien va adentro lo recibe el auto, hasta que su dano llega a VZO.roto y los vidrios ya no estan. En moto, siempre alcanza a quien maneja.
// No rompe ningun bloque: los cercos frenan al auto como cualquier pared.
global.VZO = {
  apagado: false, golpes: 0, tapados: 0, golpe: 0,
  minimo: 3,                          // bloques por segundo; mas despacio empuja sin lastimar
  fuerza: 0.22, tope: 40,             // golpe = fuerza x velocidad al cuadrado, en puntos de vida (2 = un corazon), hasta el tope
  moto: 0.45,                         // la moto pega con menos de la mitad
  gasto: 0.5, gastoMoto: 1.5,         // dano del vehiculo por cada zombi atropellado; a 100 no arranca mas
  freno: 0.9, frenoMoto: 0.7,         // velocidad que le queda despues del golpe
  roto: 60,                           // dano del auto desde el que la chapa ya no cubre
  parte: 0.1, topeGolpe: 1.5          // cuanto gasta el auto cada golpe parado: una parte de lo que iba a lastimar, con tope
}

// golpe a quien esta delante, en puntos de vida. v en bloques por tick
function vzoGolpe(v, moto) { var V = global.VZO, m = Math.abs(v) * 20; return m < V.minimo ? 0 : Math.min(V.tope, m * m * V.fuerza) * (moto ? V.moto : 1) }

// esta debajo o delante de la trompa? dx y dz desde el centro del auto, fx y fz hacia donde va, m = [medio ancho, medio largo]
function vzoToca(dx, dz, fx, fz, m, v, radio) {
  var largo = dx * fx + dz * fz, lado = Math.abs(dx * fz - dz * fx)
  return lado < m[0] + radio && largo > -m[1] * 0.5 && largo < m[1] + radio + Math.abs(v)
}

function vzoMide(auto) {
  if (!global.veiCarroceria || !global.VEHICULOS_INSTALADOS) return null      // sin los vehiculos de tamano real queda todo como en el mod
  var inv = auto.getPartInventory(), k, q
  for (k = 0; k < inv.getContainerSize(); k++) if (!inv.getItem(k).isEmpty()) { q = global.veiCarroceria(inv.getItem(k)); if (q != null) return global.VEHICULOS_INSTALADOS[q[0]] }
  return null
}

// A quien puede golpear: solo monstruos. Quedan afuera los personajes (son comerciantes errantes), la gente de las filas (soportes de armadura, o cualquier cuerpo con apoc_standing),
// todos los animales, mansos o no, y el monstruo que tiene dueno o va con correa
function vzoVale(e) {
  if (!e.isLiving() || e.isPlayer() || !e.isAlive() || !e.isMonster() || e.getVehicle() != null) return false
  if (e.getTags().contains('apoc_standing') || String(e.persistentData.getString('apoc_persona')) != '') return false
  if (e.getOwner && e.getOwner() != null) return false
  return !(e.isLeashed && e.isLeashed())
}

// El golpe lo da el auto y lo firma quien maneja: la muerte cuenta para el jugador, pero el critico, el fuego, el frio y el robo de vida de su arma y sus talentos no entran
function vzoFuente(p, auto) {
  var DS = Java.loadClass('net.minecraft.world.damagesource.DamageSource')
  return new DS(auto.level.damageSources().playerAttack(p).typeHolder(), auto, p)
}

function vzoPega(e, fuente, dano) {
  var V = global.VZO
  V.golpe = dano
  try { return e.attack(fuente, dano) } finally { V.golpe = 0 }
}

function vzoAtropella(p, auto) {
  var v = Number(auto.getSpeed()), V = global.VZO
  if (Math.abs(v) * 20 < V.minimo) return 0
  var T = vzoMide(auto)
  if (T == null) return 0
  var s = v > 0 ? 1 : -1, r = Number(auto.getYaw()) * 0.0174532925, fx = -Math.sin(r) * s, fz = Math.cos(r) * s, x = Number(auto.getX()), z = Number(auto.getZ()), dano = vzoGolpe(v, T.dos_ruedas), n = 0, fuente = null
  auto.level.getEntitiesWithin(auto.getBoundingBox().inflate(T.medio[1] + 1, 0.5, T.medio[1] + 1)).forEach(function (e) {
    if (!vzoVale(e) || e.invulnerableTime > 10) return
    if (!vzoToca(Number(e.getX()) - x, Number(e.getZ()) - z, fx, fz, T.medio, v, Number(e.getBbWidth()) / 2)) return
    if (fuente == null) fuente = vzoFuente(p, auto)
    if (!vzoPega(e, fuente, dano)) return
    e.addMotion(fx * Math.abs(v) * 0.9, 0.25, fz * Math.abs(v) * 0.9); n++
  })
  if (n > 0) {
    V.golpes += n; auto.setSpeed(v * (T.dos_ruedas ? V.frenoMoto : V.freno)); auto.addDamage(n * (T.dos_ruedas ? V.gastoMoto : V.gasto))
    auto.playSound('minecraft:entity.zombie.attack_iron_door', 0.5, 0.7)
  }
  return n
}

// true si la chapa paro el golpe
function vzoTapa(p, fuente, cuanto) {
  var auto = p.getVehicle(), quien = fuente.getImmediate(), V = global.VZO
  if (auto == null || !auto.getPartInventory || quien == null || !quien.isLiving() || String(quien) != String(fuente.getActual())) return false      // flechas, balas y explosiones pasan
  var T = vzoMide(auto)
  if (T == null || T.dos_ruedas || Number(auto.getDamage()) >= V.roto) return false
  auto.addDamage(Math.min(V.topeGolpe, cuanto * V.parte)); auto.playSound('minecraft:entity.zombie.attack_iron_door', 0.6, 1)
  V.tapados++
  return true
}

if (Platform.isLoaded('car')) {
  ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$PlayerTickEvent', function (event) {
    var V = global.VZO, p = event.player, auto
    if (V.apagado || String(event.phase) != 'END' || p.level.isClientSide()) return
    try {
      auto = p.getVehicle()
      if (auto != null && auto.getPartInventory && String(auto.getControllingPassenger()) == String(p)) vzoAtropella(p, auto)
    } catch (e) { V.apagado = true; console.warn('[Apocalypse] zombis y vehiculos: ' + e) }
  })
  // el critico de Apothic Attributes mira a quien firma el golpe y llega antes (prioridad alta): se vuelve al numero de la tabla. Si algo lo bajo, queda bajo
  ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingHurtEvent', function (event) {
    var V = global.VZO, q
    if (!(V.golpe > 0) || V.apagado) return
    try { q = event.getSource().getImmediate(); if (q != null && q.getPartInventory && Number(event.getAmount()) > V.golpe) event.setAmount(V.golpe) } catch (e) { V.apagado = true; console.warn('[Apocalypse] zombis y vehiculos, golpe: ' + e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingAttackEvent', function (event) {
    var V = global.VZO, p = event.getEntity()
    if (V.apagado || !p.isPlayer() || p.level.isClientSide()) return
    try { if (vzoTapa(p, event.getSource(), Number(event.getAmount()))) event.setCanceled(true) } catch (e) { V.apagado = true; console.warn('[Apocalypse] zombis y vehiculos, chapa: ' + e) }
  })
}
