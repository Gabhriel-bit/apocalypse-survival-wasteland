// Un mundo nuevo elige su punto de inicio antes de generar el primer chunk. Ese es el único momento en que Larkin puede reservarse entera (server_scripts/valle_datos.js, vdNace).
// Solo pasa una vez en la vida del mundo. Si algo falla, el mundo nace como siempre.
ForgeEvents.onEvent('net.minecraftforge.event.level.LevelEvent$CreateSpawnPosition', event => {
  global.mundoNace = true                                         // server_scripts/inicio_seguro.js corrige el punto cuando ya hay terreno
  try {
    var lv = event.getLevel(), p = global.valleNace ? global.valleNace(lv) : null
    if (!p) return
    var Pos = Java.loadClass('net.minecraft.core.BlockPos'); lv.setDefaultSpawnPos(new Pos(p[0], p[1], p[2]), 0); event.setCanceled(true)
  } catch (e) { console.error('[Apocalypse] Larkin al nacer el mundo: ' + e) }
})
// Justo después de elegir el punto de inicio, y antes de generar nada, el juego carga el Nether y el End: es la última ocasión para dejar Larkin sin explosiones.
ForgeEvents.onEvent('net.minecraftforge.event.level.LevelEvent$Load', event => {
  try { if (!event.getLevel().isClientSide() && global.valleOtra) global.valleOtra() } catch (e) { console.error('[Apocalypse] Larkin al cargar las dimensiones: ' + e) }
})
