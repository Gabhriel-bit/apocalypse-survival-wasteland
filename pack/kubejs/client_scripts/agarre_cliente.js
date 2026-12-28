// Agarre con mordida, lo que se ve. El servidor avisa (agarre.js); acá se dibujan los dos cuerpos y se le mandan los toques.
// El infectado lo mueve el mod infectados (cliente/Agarre.java); la víctima, Player Animator con player_animation/agarre.json.
const AGV = { de: {}, tick: 0, pantalla: false, baja: false }
const AGV_Mod = Platform.isLoaded('infectados') ? Java.loadClass('apocalypse.infectados.cliente.Agarre') : null
const AGV_CLAVA = 5          // AGR.CLAVA: los dientes llegan al hombro

function agvClip(d, nombre, entra) {
  if (GJ == null) return
  if (d.capa == null) { d.capa = new GJ.Capa(); GJ.Acceso.getPlayerAnimLayer(d.p).addAnimLayer(950, d.capa) }
  var a = nombre == null ? null : GJ.Lista.getAnimation(new GJ.RL('apocalypse', nombre + (d.espejo ? '_m' : '')))
  d.capa.replaceAnimationWithFade(GJ.Funde.standardFadeIn(entra, GJ.Ease.INOUTSINE), a == null ? null : new GJ.Toca(a))
}
function agvAviso(a, z, p) {
  var C = global.AGC, u, d, yo
  if (p == null || !p.isPlayer()) return
  u = String(p.uuid); yo = p == Client.player
  if (yo) {
    if (a == 'ini' && z != null) { C.yo = { z: z, t: 0, muerde: -1 }; AGV.baja = false }
    else if (a == 'muerde' && C.yo != null) C.yo.muerde = C.yo.t
    else if (a != 'ini') C.yo = null
  }
  if (!C.op.scene) return
  d = AGV.de[u]
  if (a == 'ini') {
    if (z == null) return
    if (d == null || d.p != p) d = AGV.de[u] = { p: p, capa: null }
    d.z = z; d.espejo = AGV_Mod != null && AGV_Mod.empieza(z, p) == true
    d.t = 0; d.fin = 90; d.sangra = -1; agvClip(d, 'grab', 5)
    return
  }
  if (d == null || d.fin < 0) return
  if (AGV_Mod != null && z != null) AGV_Mod.pasa(z, a)
  if (a == 'muerde') { agvClip(d, 'grab_bite', 2); d.t = 0; d.fin = 24; d.sangra = AGV_CLAVA }
  else if (a == 'suelta' || a == 'mate') { agvClip(d, 'grab_loose', 3); d.t = 0; d.fin = 22; d.libre = true }
  else if (a == 'mordido') d.libre = true
  else d.fin = d.t
}
function agvPaso(u) {
  var d = AGV.de[u], x, z
  if (d.fin < 0) return
  if (d.p.isRemoved()) { delete AGV.de[u]; return }
  d.t++
  if (d.t == d.sangra && global.AGC.op.blood && AGV_Mod != null) AGV_Mod.sangra(d.z, d.p)
  x = Number(d.p.getX()) - Number(d.p.xo); z = Number(d.p.getZ()) - Number(d.p.zo)
  // ya está libre y echa a andar: la animación no lo sigue
  if (d.t >= d.fin || !d.p.isAlive() || d.libre && x * x + z * z > 0.003) { d.fin = -1; d.libre = false; agvClip(d, null, 6) }
}
// mira de a poco al que lo agarra; con el mouse se puede forcejear contra eso
function agvMira(p, z) {
  var dx = Number(z.getX()) - Number(p.getX()), dz = Number(z.getZ()) - Number(p.getZ()), a
  if (dx * dx + dz * dz < 0.01) return
  a = ((Math.atan2(-dx, dz) * 57.29577951 - Number(p.getYaw())) % 360 + 540) % 360 - 180
  p.setYaw(Number(p.getYaw()) + a * 0.3)
  p.setPitch(Number(p.getPitch()) * 0.75)
}
function agvTick() {
  var C = global.AGC, p = Client.player, abre, yo = C.yo
  if (p == null || Client.level == null) { AGV.de = {}; AGV.pantalla = false; C.yo = null; return }
  abre = Client.screen != null
  if (abre != AGV.pantalla) { AGV.pantalla = abre; p.sendData('apoc_agarre', { a: 'pantalla', v: abre }) }
  for (var u in AGV.de) agvPaso(u)
  if (yo == null) return
  // si el aviso del final se perdió, igual queda libre
  if (++yo.t > 115 || !p.isAlive() || yo.z.isRemoved()) { C.yo = null; return }
  if (C.baja != AGV.baja) { AGV.baja = C.baja; p.sendData('apoc_agarre', { a: 'tecla', v: AGV.baja }) }
  if (C.op.camera) agvMira(p, yo.z)
}
ClientEvents.tick(event => { try { agvTick() } catch (e) { global.agcErro(e) } })
NetworkEvents.dataReceived('apoc_agarre', event => {
  try { agvAviso(String(event.data.getString('a')), Client.level.getEntity(event.data.getInt('z')), Client.level.getEntity(event.data.getInt('p'))) } catch (e) { global.agcErro(e) }
})
