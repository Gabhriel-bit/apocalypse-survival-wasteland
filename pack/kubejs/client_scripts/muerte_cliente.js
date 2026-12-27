// Morir y volver (prototipo), lado del cliente: solo teclas y postura. El tiempo y el resultado los decide el servidor.
const MTC = { caido: false, garra: false, antes: {} }
const MTC_Pose = Java.loadClass('net.minecraft.world.entity.Pose')
function mtcManda(a, v) { Client.player.sendData('apoc_muerte', { a: a, v: v }) }
// avisa solo cuando la tecla cambia
function mtcTecla(nombre, tecla, soloAprieta) {
  var b = Boolean(tecla.isDown())
  if (MTC.antes[nombre] === b) return
  MTC.antes[nombre] = b
  if (b || !soloAprieta) mtcManda(nombre, b)
}
NetworkEvents.dataReceived('apoc_muerte', event => {
  var d = event.data, a = String(d.getString('a')), v = Boolean(d.getBoolean('v'))
  MTC.antes = {}
  if (a == 'caido') { MTC.caido = v; Client.player.setForcedPose(v ? MTC_Pose.SWIMMING : null) }
  else if (a == 'garra') { MTC.garra = v; if (v && Client.screen != null) Client.player.closeContainer() }
})
ClientEvents.loggedOut(event => { MTC.caido = false; MTC.garra = false })
ClientEvents.tick(event => {
  if (Client.player == null || (!MTC.caido && !MTC.garra)) return
  var o = Client.options
  if (MTC.garra) mtcTecla('toque', o.keyJump, global.MT_MANTIENE !== true)
  else { mtcTecla('cura', o.keyUse, false); mtcTecla('rinde', o.keyShift, false) }
})
