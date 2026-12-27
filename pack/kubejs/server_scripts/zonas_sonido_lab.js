// Dónde está Laboratory Zero, solo para el sonido y solo estando cerca. lzLab es de lazaro.js.
var ZL_CERCA = {}
ServerEvents.tick(event => {
  var s = event.server
  if (s.getTickCount() % 60 != 31 || typeof lzLab != 'function') return
  s.players.forEach(p => {
    var l = lzLab(s), n = String(p.username), c = String(p.level.dimension) == 'minecraft:overworld' && Math.abs(l[0] - p.x) < 220 && Math.abs(l[1] - p.z) < 220
    if (c == (ZL_CERCA[n] === true)) return
    ZL_CERCA[n] = c; p.sendData('apoc_labo', c ? { x: l[0], z: l[1] } : {})
  })
})
PlayerEvents.loggedOut(event => { delete ZL_CERCA[String(event.player.username)] })
