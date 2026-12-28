// El mod de autos choca con una caja de 0,9 a 2 m de lado, y la camioneta mide 5,5 de largo: sin esto, la trompa entra hasta 2 m en la pared.
// Mientras alguien maneja, se mira el terreno desde el centro hasta la punta. Una pared de dos bloques frena el auto; un escalon de uno, no, porque lo sube.

// Distancia a la primera pared en ese rumbo, o -1 si no hay hasta `largo`. solido(x, y, z) dice si ese bloque frena
function vtrPared(solido, x, y, z, fx, fz, largo) {
  var piso = Math.floor(y + 0.01), cx = null, cz = null, d, bx, bz
  for (d = 0.5; d <= largo + 0.24; d += 0.25) {
    if (d > largo) d = largo
    bx = Math.floor(x + fx * d); bz = Math.floor(z + fz * d)
    if (bx !== cx || bz !== cz) {
      cx = bx; cz = bz
      if (solido(bx, piso, bz)) { if (solido(bx, piso + 1, bz)) return d; piso++ }
      else if (solido(bx, piso + 1, bz)) return d
      else if (!solido(bx, piso - 1, bz)) piso--
    }
    if (d == largo) break
  }
  return -1
}

function vtrMide(auto) {
  var inv = auto.getPartInventory(), k, q
  for (k = 0; k < inv.getContainerSize(); k++) if (!inv.getItem(k).isEmpty()) { q = global.veiCarroceria(inv.getItem(k)); if (q != null) return global.VEHICULOS_INSTALADOS[q[0]].medio }
  return null
}

function vtrFrena(auto) {
  var v = Number(auto.getSpeed())
  if (Math.abs(v) < 0.005) return false
  var m = vtrMide(auto)
  if (m == null) return false
  if (auto.setMaxUpStep) auto.setMaxUpStep(1)      // la rueda chica del mod sube medio bloque: el sedan y la furgoneta quedaban clavados en el primer escalon de una ruta en pendiente
  var BP = Java.loadClass('net.minecraft.core.BlockPos'), L = auto.level, s = v > 0 ? 1 : -1, r = Number(auto.getYaw()) * 0.0174532925, fx = -Math.sin(r) * s, fz = Math.cos(r) * s
  var solido = function (x, y, z) { var p = new BP(x, y, z), b = L.getBlockState(p); return !b.isAir() && !b.getCollisionShape(L, p).isEmpty() }
  var mira = function (a) { return vtrPared(solido, Number(auto.getX()) - fz * a, Number(auto.getY()), Number(auto.getZ()) + fx * a, fx, fz, m[1] + Math.abs(v) + 0.05) }
  if (mira(0) < 0) {      // solo roza una esquina: sigue despacio, para poder terminar de doblar en vez de quedar clavado
    if (Math.abs(v) > 0.12 && (mira(-m[0] * 0.95) >= 0 || mira(m[0] * 0.95) >= 0)) auto.setSpeed(0.12 * s)
    return false
  }
  if (L.isClientSide() && Math.abs(v) > 0.1) auto.onCollision(v)      // el golpe, el ruido y el dano son los del mod
  auto.setSpeed(0)
  if (s > 0) auto.setForward(false); else auto.setBackward(false)     // si no, el motor lo sigue empujando de a poco. Hay que volver a apretar la tecla
  return true
}

var VTR = { roto: false }
if (Platform.isLoaded('car')) ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$PlayerTickEvent', function (event) {
  if (VTR.roto || String(event.phase) != 'END') return
  try {
    var v = event.player.getVehicle()
    if (v != null && v.getPartInventory && String(v.getControllingPassenger()) == String(event.player)) vtrFrena(v)
  } catch (e) { VTR.roto = true; console.warn('[Apocalypse] vehiculos, trompa contra la pared: ' + e) }
})
