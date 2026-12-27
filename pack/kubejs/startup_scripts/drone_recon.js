// Apocalypse Survival - drone de reconocimiento. Vuelo: server_scripts/drone_recon.js; mandos: client_scripts/drone_recon.js; textos: assets/apocalypse_recon/lang
// la vida del objeto es la batería: 240 segundos de vuelo
global.DRONE_R = { BATERIA: 240, ALCANCE: 96, CANAL: 'apoc_drone_r', id: 0 }
StartupEvents.registry('item', event => { event.create('apocalypse:recon_drone').unstackable().maxDamage(240) })
if (Platform.isClientEnvironment()) {
  // mientras se mira por la cámara: el giro responde al mouse sin esperar al servidor, y no se ve la mano
  ForgeEvents.onEvent('net.minecraftforge.client.event.ViewportEvent$ComputeCameraAngles', event => {
    if (!global.DRONE_R.id) return
    var p = Java.loadClass('net.minecraft.client.Minecraft').getInstance().player
    if (p) { event.setYaw(p.getYaw()); event.setPitch(p.getPitch()) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderHandEvent', event => { if (global.DRONE_R.id) event.setCanceled(true) })
}
