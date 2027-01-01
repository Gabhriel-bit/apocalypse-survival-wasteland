// Un mundo nuevo elige su punto de inicio antes de generar el primer chunk. Ese es el único momento en que Larkin puede reservarse entera (server_scripts/valle_datos.js, vdNace).
// Solo pasa una vez en la vida del mundo. Si algo falla, el mundo nace como siempre.
// Lost Cities guarda la semilla, las calles, las ciudades y las alturas del mundo abierto. Al salir de un mundo las tira, pero si mientras se cierra queda un chunk a medio hacer las arma otra vez,
// y el mundo que se abra después sin cerrar el juego las hereda: nace con las calles de otra semilla, y cambian al reiniciar. Lost Cities solo lo corrige al elegir el punto de inicio, y ese evento se cancela acá abajo.
// Por eso se tiran siempre antes de cargar un mundo, nuevo o viejo. En un servidor dedicado no hay nada que tirar.
ForgeEvents.onEvent('net.minecraftforge.event.server.ServerAboutToStartEvent', event => {
  try { Java.loadClass('mcjty.lostcities.setup.Registration').LOSTCITY_FEATURE.get().cleanUp() } catch (e) { console.error('[Apocalypse] Lost Cities: no se pudieron tirar los datos del mundo anterior. ' + e) }
})
// Al cerrar un mundo, Lost Cities limpia con City.cleanCache() aunque otros hilos sigan calculando la ciudad: retiene la clase City y espera la memoria de estilos, y el hilo que tiene una parte de esa memoria espera la clase.
// Se esperan para siempre y el juego queda en "Guardando el mundo" (el mismo choque de vdOlvida, en server_scripts/valle_datos.js; 01/01/2027: pasó en la primera prueba de cerrar mientras se calculaba la ciudad).
// Por eso, antes de esa limpieza, la memoria de estilos pasa a un mapa que calcula sin retener nada: la limpieza ya no tiene a quién esperar. Ese mapa olvida más seguido, así que el próximo mundo vuelve a empezar con el normal.
// En el juego de un jugador la limpieza también puede venir antes, del propio hilo que genera terreno, apenas alguien sale del mundo.
var VN_Campos = Java.loadClass('org.apache.commons.lang3.reflect.FieldUtils'), VN_Prioridad = Java.loadClass('net.minecraftforge.eventbus.api.EventPriority')
function vnEstilos(mapa) { VN_Campos.writeField(VN_Campos.readStaticField(Java.loadClass('mcjty.lostcities.worldgen.lost.City'), 'CITY_STYLE_CACHE', true), 'cache', mapa, true) }
function vnCierra() { try { vnEstilos(new (Java.loadClass('com.google.common.collect.MapMaker'))().weakValues().makeMap()) } catch (e) { console.error('[Apocalypse] Lost Cities: no se pudo preparar el cierre del mundo. ' + e) } }
function vnAbre() { try { vnEstilos(new (Java.loadClass('java.util.concurrent.ConcurrentHashMap'))()) } catch (e) { console.error('[Apocalypse] Lost Cities: la memoria de estilos sigue en modo de cierre. ' + e) } }
ForgeEvents.eventBus().addListener(VN_Prioridad.HIGHEST, false, Java.loadClass('net.minecraftforge.event.server.ServerStoppingEvent'), event => { vnCierra() })
if (Platform.isClientEnvironment()) ForgeEvents.eventBus().addListener(VN_Prioridad.HIGHEST, false, Java.loadClass('net.minecraftforge.event.entity.player.PlayerEvent$PlayerLoggedOutEvent'), event => { vnCierra() })
ForgeEvents.eventBus().addListener(VN_Prioridad.LOWEST, false, Java.loadClass('net.minecraftforge.event.server.ServerAboutToStartEvent'), event => { vnAbre() })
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
