// Los efectos que apagan a Xaero, tomados al arrancar el juego: al entrar a un servidor dedicado sin Xaero, Forge los saca del registro y ya no se pueden buscar.
// Los usa client_scripts/xaero_dedicado.js. Pedir el nombre acá lo deja guardado: después saldría vacío, y mapaEsEfecto (mapa_jugador.js) no los apartaría del inventario.
global.xaeroEfectos = {}
StartupEvents.postInit(event => {
  if (!Platform.isClientEnvironment()) return
  var R = Java.loadClass('net.minecraftforge.registries.ForgeRegistries').MOB_EFFECTS, L = Java.loadClass('net.minecraft.resources.ResourceLocation')
  ;['xaeroworldmap:no_world_map', 'xaerominimap:no_entity_radar', 'xaerominimap:no_cave_maps', 'xaerominimap:no_waypoints', 'xaerominimap:no_minimap'].forEach(id => {
    var r = new L(id); if (!R.containsKey(r)) return
    global.xaeroEfectos[id] = R.getValue(r); global.xaeroEfectos[id].getDescriptionId()
  })
})
