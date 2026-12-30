// Xaero está en el pack solo del lado del cliente. En un servidor dedicado sus efectos no existen, y server_scripts/mapa_jugador.js no puede apagarlo:
// ahí los pone este juego (los guarda startup_scripts/xaero_dedicado.js), solo para quien lo usa. En un mundo local no hace nada, y a quien conserva Xaero de un mundo viejo no se le toca.
var XD = { SIEMPRE: ['xaeroworldmap:no_world_map', 'xaerominimap:no_entity_radar', 'xaerominimap:no_cave_maps', 'xaerominimap:no_waypoints'], MINI: 'xaerominimap:no_minimap', NAV: 'apocalypse:drone_navigator', t: 0, nav: false, erro: false }
var XD_Efecto = Java.loadClass('net.minecraft.world.effect.MobEffectInstance'), XD_Curios = Platform.isLoaded('curios') ? Java.loadClass('top.theillusivec4.curios.api.CuriosApi') : null
// en global para que una recarga de recursos no los pierda. papel: lo dice el servidor al entrar; mios: los efectos puestos desde acá, que son los únicos que se quitan
if (!global.xaeroDedicado) global.xaeroDedicado = { papel: false, mios: {} }

// la misma cuenta que hace el servidor en mjsMini: el primero que se encuentra, encendido, con pila y en la superficie
function xdSirve(s) { return !!(s.nbt && s.nbt.getBoolean('on')) && s.getMaxDamage() - s.getDamageValue() > 1 }
function xdNavega(p) {
  if (String(p.level.dimension) != 'minecraft:overworld') return false
  var i, s, inv = p.inventory
  for (i = 0; i < inv.getContainerSize(); i++) { s = inv.getItem(i); if (String(s.id) == XD.NAV) return xdSirve(s) }
  if (XD_Curios) { var o = XD_Curios.getCuriosInventory(p).resolve(); if (o.isPresent()) { var e = o.get().getEquippedCurios(); for (i = 0; i < e.getSlots(); i++) { s = e.getStackInSlot(i); if (String(s.id) == XD.NAV) return xdSirve(s) } } }
  return false
}
function xdPone(p, id, si) {
  var e = global.xaeroEfectos[id], m = global.xaeroDedicado.mios
  if (!e) return                                                 // Xaero no está
  if (si) { if (!p.hasEffect(e)) { m[id] = new XD_Efecto(e, -1, 0, true, false, false); p.forceAddEffect(m[id], null) } }
  else if (m[id]) { if (p.getEffect(e) == m[id]) p.removeEffectNoUpdate(e); m[id] = false }
}
function xdTic(p) {
  if (Client.getSingleplayerServer() != null) return
  var papel = global.xaeroDedicado.papel
  if (papel && XD.t++ % 10 == 0) XD.nav = xdNavega(p)
  XD.SIEMPRE.forEach(id => { xdPone(p, id, papel) }); xdPone(p, XD.MINI, papel && !XD.nav)
}
NetworkEvents.dataReceived('apoc_mapa', event => { global.xaeroDedicado.papel = event.data.getBoolean('papel') === true })
ClientEvents.loggedOut(event => { global.xaeroDedicado.papel = false; global.xaeroDedicado.mios = {}; XD.t = 0; XD.nav = false })
ClientEvents.tick(event => { if (Client.player == null) return; try { xdTic(Client.player) } catch (e) { if (!XD.erro) console.error('Xaero en servidor dedicado: ' + e); XD.erro = true } })   // se anota una sola vez
