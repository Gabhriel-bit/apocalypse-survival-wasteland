// Apocalypse Survival - mandos del drone de reconocimiento. El servidor mueve el drone; acá solo se mandan teclas y dirección de la mirada.
// W A S D mueve, espacio sube, correr (Ctrl) baja, agacharse (Shift) devuelve el drone.
NetworkEvents.dataReceived(global.DRONE_R.CANAL, event => { global.DRONE_R.id = Number(event.data.getInt('id')) })
ClientEvents.tick(event => {
  var D = global.DRONE_R, mc = Client, o, p = mc.player
  if (!D.id || p == null) return
  o = mc.options
  if (mc.screen != null) { p.sendData(D.CANAL, { f: 0, l: 0, u: 0, y: p.getYRot(), x: p.getXRot(), fin: false }); return }
  p.sendData(D.CANAL, {
    f: (o.keyUp.isDown() ? 1 : 0) - (o.keyDown.isDown() ? 1 : 0), l: (o.keyLeft.isDown() ? 1 : 0) - (o.keyRight.isDown() ? 1 : 0),
    u: (o.keyJump.isDown() ? 1 : 0) - (o.keySprint.isDown() ? 1 : 0), y: p.getYRot(), x: p.getXRot(), fin: o.keyShift.isDown()
  })
})
ClientEvents.loggedOut(event => { global.DRONE_R.id = 0 })
ItemEvents.tooltip(event => {
  event.add('apocalypse:recon_drone', Text.gray(Text.translate('apocalypse.defense.tip.drone')))
})
