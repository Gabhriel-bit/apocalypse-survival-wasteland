// A2 · los drones de Joan son el jefe del pack, quieto: no llevan su barra ni oscurecen el cielo. Sin inteligencia el servidor no la vuelve a mandar, así que alcanza con quitarla una vez.
// Solo a los que llevan este nombre: el War Drone de verdad queda igual.
var SDB = { fuera: [], mal: false }
if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.CustomizeGuiOverlayEvent$BossEventProgress', event => {
    try {
      var b = event.getBossEvent(); if (String(b.getName().getString()) != String(Text.translate('apocalypse.side.drones.name').getString())) return
      event.setCanceled(true); SDB.fuera.push(b.getId())
    } catch (e) { if (!SDB.mal) { SDB.mal = true; console.error('[Sec] barra del dron: ' + e) } }
  })
  // se quita afuera del dibujo: la lista no se puede tocar mientras se recorre
  ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ClientTickEvent', event => {
    if (!SDB.fuera.length) return
    var l = SDB.fuera; SDB.fuera = []
    try {
      var P = Java.loadClass('net.minecraft.network.protocol.game.ClientboundBossEventPacket'), g = Java.loadClass('net.minecraft.client.Minecraft').getInstance().gui.getBossOverlay()
      l.forEach(id => { g.update(P.createRemovePacket(id)) })
    } catch (e) { if (!SDB.mal) { SDB.mal = true; console.error('[Sec] barra del dron: ' + e) } }
  })
}
