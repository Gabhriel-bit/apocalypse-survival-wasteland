// La historia: el casete que se puede guardar y volver a escuchar (el papel es el del juego, con NBT { historia: clave }), y el dibujo de los diálogos sobre la interfaz.
// El contenido va en el NBT: { n: número de cinta }. Los usa server_scripts/historia_mundo.js.
StartupEvents.registry('item', event => {
  event.create('apocalypse:story_tape').texture('apocalypse_historia:item/tape').maxStackSize(1).translationKey('item.apocalypse_historia.tape')
})
global.HISTC = { err: '', sinJueves: false, cortadas: 0 }
// Terminada la historia, los jueves no suenan, salvo que alguien encienda el simulacro en el panel de Larkin. Lo decide historia_mundo.js (sinJueves)
ForgeEvents.onEvent('net.smileycorp.hordes.common.event.HordeStartEvent', event => { if (global.HISTC.sinJueves) { event.setCanceled(true); global.HISTC.cortadas++ } })
if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Post', event => {
    if (!global.histDibuja || global.HISTC.err != '') return
    try { global.histDibuja(event.getGuiGraphics()) } catch (e) { global.HISTC.err = String(e); console.error('[Historia] dibujo: ' + e) }
  })
}
