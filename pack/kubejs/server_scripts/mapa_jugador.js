// Prototipo del mapa del jugador, lado servidor: qué hojas leyó cada uno, sus marcas, los lugares donde estuvo y cuánto sabe de dónde está.
// Todo vive en los datos del jugador: morir o perder el papel no lo borra. Cada uno recibe solo lo suyo.
const MJS = { HOJAS: { 'apocalypse:valley_leaflet': 'folleto', 'apocalypse:road_map': 'ruta', 'apocalypse:army_sheet': 'ejercito' }, SELLOS: ['peligro', 'comida', 'agua', 'refugio', 'nota'], MAX: 64, LARGO: 24,
  GPS: 'apocalypse:army_gps', RADIO_MAX: 620, RADIO_MIN: 140 }
var MJ_Curios = Platform.isLoaded('curios') ? Java.loadClass('top.theillusivec4.curios.api.CuriosApi') : null

function mjsLee(p) { try { var d = JSON.parse(String(p.persistentData.getString('apoc_mapa'))); d.vistos = d.vistos || []; if (d.v != 2) { d.v = 2; d.marcas = [] } return d } catch (e) { return { v: 2, hojas: [], marcas: [], vistos: [], n: 0 } } }
function mjsGuarda(p, d) { p.persistentData.putString('apoc_mapa', JSON.stringify(d)) }
function mjsManda(p, abre) { p.sendData('apoc_mapa', { datos: JSON.stringify(mjsLee(p)), abre: abre || '', papel: mjsPapel(p) }) }
// Xaero queda en el pack y sus puntos no se tocan: se apaga por jugador, con los efectos que el propio mod trae. El mapa grande no vuelve nunca: M abre el papel.
// El minimapa vuelve al final, con el navegador encendido y con pila, y siempre sin enemigos, sin cuevas y sin puntos marcados
// Quien ya jugaba este mundo antes de los papeles no pierde nada: conserva su mapa y su minimapa, y el papel se le abre con la hoja en la mano
var MJ_VIEJO = 'apoc_mapa_viejo', MJ_NUEVO = 1200                   // ticks jugados: menos que esto es alguien que recién entra
function mjsDecide(p) { if (!p.persistentData.contains(MJ_VIEJO)) p.persistentData.putBoolean(MJ_VIEJO, Number(p.stats.getPlayTime()) > MJ_NUEVO); return mjsPapel(p) }
function mjsPapel(p) { return !p.persistentData.getBoolean(MJ_VIEJO) }
var MJ_NAV = 'apocalypse:drone_navigator', MJ_SIEMPRE = ['xaeroworldmap:no_world_map', 'xaerominimap:no_entity_radar', 'xaerominimap:no_cave_maps', 'xaerominimap:no_waypoints'], MJ_MINI = 'xaerominimap:no_minimap', MJ_EST = {}
function mjsEfecto(p, id) { p.server.runCommandSilent('effect give ' + p.username + ' ' + id + ' infinite 0 true') }
function mjsApaga(p) { if (!mjsDecide(p)) return; MJ_SIEMPRE.forEach(id => { mjsEfecto(p, id) }); MJ_EST[p.username] = null; mjsMini(p) }
// decide si este jugador tiene minimapa ahora y lo cambia solo si hace falta
function mjsMini(p) {
  var n = mjsBusca(p, MJ_NAV), on = n != null && !!(n.nbt && n.nbt.getBoolean('on')) && n.getMaxDamage() - n.getDamageValue() > 1 && String(p.level.dimension) == 'minecraft:overworld' && !mtActiva(p)   // con la terminal encendida manda ella (mapa_tatico.js)
  if (!mjsPapel(p) || MJ_EST[p.username] === on) return n
  MJ_EST[p.username] = on; if (!on) mjsEfecto(p, MJ_MINI); else { global.mapaSuelta1 = true; try { p.server.runCommandSilent('effect clear ' + p.username + ' ' + MJ_MINI) } finally { global.mapaSuelta1 = false } }
  return n
}
// La carga es el desgaste, así que un encanto que repara la llenaría gratis (startup_scripts/mapa_jugador.js). El que ya venía encantado lo suelta entero en un libro; si no hay lugar, el libro cae al lado.
// Primero se quita y después se entrega: el libro sale una sola vez
function mjsDesencanta(p, s) {
  if (s.isEmpty() || !s.nbt || !s.nbt.contains('Enchantments') || !global.mapaEsAPila(s)) return
  var l = s.nbt.get('Enchantments').copy(), b; s.nbt.remove('Enchantments'); if (l.size() == 0) return
  b = Item.of('minecraft:enchanted_book'); b.getOrCreateTag().put('StoredEnchantments', l); p.give(b); p.sendData('apoc_nav', { k: 'book' })
}
function mjsSinEncantos(p) {
  var i, o, e, inv = p.inventory; for (i = 0; i < inv.getContainerSize(); i++) mjsDesencanta(p, inv.getItem(i))
  if (MJ_Curios) try { o = MJ_Curios.getCuriosInventory(p).resolve(); if (o.isPresent()) { e = o.get().getEquippedCurios(); for (i = 0; i < e.getSlots(); i++) mjsDesencanta(p, e.getStackInSlot(i)) } } catch (x) {}
}
ServerEvents.tick(event => {
  var t = event.server.getTickCount(); if (t % 20 != 11) return
  event.server.players.forEach(p => {
    mjsSinEncantos(p)
    if (t % 200 == 11 && mjsPapel(p)) { MJ_SIEMPRE.forEach(id => { mjsEfecto(p, id) }); if (MJ_EST[p.username] === false) mjsEfecto(p, MJ_MINI) }   // la leche no los borra (startup_scripts/mapa_jugador.js); esto cubre lo que los quite por otro camino
    var n = mjsMini(p); if (!MJ_EST[p.username] || t % 80 != 11) return
    n.setDamageValue(n.getDamageValue() + 1); if (n.getMaxDamage() - n.getDamageValue() <= 1) p.sendData('apoc_nav', { k: 'empty' })
  })
})
ItemEvents.rightClicked(MJ_NAV, event => {
  var p = event.player, s = event.item, on; if (s.getMaxDamage() - s.getDamageValue() <= 1) { p.sendData('apoc_nav', { k: 'empty' }); return }
  on = !(s.nbt && s.nbt.getBoolean('on')); s.getOrCreateTag().putBoolean('on', on); if (on) mtApaga(p); mjsMini(p); p.sendData('apoc_nav', { k: on ? 'on' : 'off' })
})

// ---------- posición ----------
function mjsBusca(p, id) {                                       // en la mochila o en Curios
  var i, s, inv = p.inventory
  for (i = 0; i < inv.getContainerSize(); i++) { s = inv.getItem(i); if (String(s.id) == id) return s }
  if (MJ_Curios) try { var o = MJ_Curios.getCuriosInventory(p).resolve(); if (o.isPresent()) { var e = o.get().getEquippedCurios(); for (i = 0; i < e.getSlots(); i++) { s = e.getStackInSlot(i); if (String(s.id) == id) return s } } } catch (e) {}
  return null
}
// Lo que cada paso deja saber. Puro: el círculo del paso 1 nunca lleva el punto real, solo su propio centro corrido.
function mjsPaso(x, z, rumbo, vistos, brujula, pila) {
  if (pila > 0) return { paso: 2, x: Math.round(x), z: Math.round(z), g: Math.round(rumbo), pila: pila }
  if (!brujula) return { paso: 0, pila: pila }
  var r = Math.max(MJS.RADIO_MIN, MJS.RADIO_MAX - 40 * vistos), c = r * 0.9, i = Math.round(x / c), j = Math.round(z / c), a = Math.abs((i * 73856093) ^ (j * 19349663)) % 628 / 100
  return { paso: 1, x: Math.round(i * c + r * 0.3 * Math.cos(a)), z: Math.round(j * c + r * 0.3 * Math.sin(a)), r: r, pila: pila }
}
function mjsPosicion(p, gasta) {
  var d = mjsLee(p), nav = mjsBusca(p, MJ_NAV), gps = nav || mjsBusca(p, MJS.GPS), pila = -1, o
  if (String(p.level.dimension) != 'minecraft:overworld') { p.sendData('apoc_donde', { d: '{"paso":0,"pila":-1}' }); return }
  if (gps) { pila = gps.getMaxDamage() - gps.getDamageValue() - 1; if (gasta && pila > 0) gps.setDamageValue(gps.getDamageValue() + 1) }
  o = mjsPaso(p.x, p.z, Number(p.getYaw()), d.vistos.length, mjsBusca(p, 'minecraft:compass') != null, pila); if (nav) o.nav = 1; p.sendData('apoc_donde', { d: JSON.stringify(o) })
}

ItemEvents.rightClicked(event => {
  var h = MJS.HOJAS[String(event.item.id)], p = event.player
  if (!h) return
  var d = mjsLee(p), nueva = d.hojas.indexOf(h) < 0
  if (nueva) { d.hojas.push(h); mjsGuarda(p, d) }                // una vez leído queda aprendido
  mjsManda(p, h + (nueva ? '!' : ''))
})
NetworkEvents.dataReceived('apoc_mapa', event => {
  var p = event.player, t = event.data, op = String(t.getString('op')), d
  if (op == 'donde') { mjsPosicion(p, true); return }
  if (op == 'espera') { p.sendData('apoc_va', { v: vdApura(p.server) }); return }
  d = mjsLee(p)
  if (op == 'marca') {
    var s = String(t.getString('sello')), x = Number(t.getDouble('x')), z = Number(t.getDouble('z'))
    if (!d.hojas.length || MJS.SELLOS.indexOf(s) < 0 || !(Math.abs(x) <= 4800 && Math.abs(z) <= 3200) || d.marcas.length >= MJS.MAX) { mjsManda(p); return }
    d.n = (d.n || 0) + 1
    d.marcas.push({ i: d.n, s: s, x: Math.round(x), z: Math.round(z), t: mjsLimpia(String(t.getString('texto'))) }); mjsGuarda(p, d)
  }
  if (op == 'borra') { var id = Number(t.getDouble('id')); d.marcas = d.marcas.filter(m => m.i != id); mjsGuarda(p, d) }
  mjsManda(p)
})
function mjsLimpia(s) { return s.replace(/[^ -~\u00a1-\u00ff]/g, '').substring(0, MJS.LARGO) }
PlayerEvents.loggedIn(event => { mjsApaga(event.player); mjsManda(event.player) })
PlayerEvents.respawned(event => { mjsApaga(event.player); mjsManda(event.player) })
// llegar a un lugar lo anota a lápiz en todas las hojas y mejora la orientación
ServerEvents.tick(event => {
  if (event.server.getTickCount() % 40 != 7 || !VD.r) return
  event.server.players.forEach(p => {
    if (String(p.level.dimension) != 'minecraft:overworld') return
    var c = VD.r.lugares.filter(l => vlHay(l) && Math.abs(l.x - p.x) < 40 && Math.abs(l.z - p.z) < 40)[0]
    if (!c) return
    var d = mjsLee(p); if (!d.hojas.length || d.vistos.indexOf(c.id) >= 0) return
    d.vistos.push(c.id); mjsGuarda(p, d); mjsManda(p); p.sendData('apoc_llega', { q: c.q, id: c.id })
  })
})
ServerEvents.recipes(event => { event.shapeless(MJS.GPS, [Item.of(MJS.GPS).ignoreNBT(), 'apocalypse:radio_battery']).id('apocalypse:gps_nueva_pila')
  event.shapeless(MJ_NAV, [MJS.GPS, 'apocalypse:drone_board', 'apocalypse:radio_battery']).id('apocalypse:drone_navigator')
  event.shapeless(MJ_NAV, [Item.of(MJ_NAV).ignoreNBT(), 'apocalypse:radio_battery']).id('apocalypse:navigator_nueva_pila')
  // a pila de rádio: 4 zinco, 1 chapa de cobre, 2 redstone e carvão; dura cerca de 1 h de GPS. O GPS e a placa do drone seguem vindo só da história
  event.shaped('apocalypse:radio_battery', ['ZPZ', 'RCR', 'Z Z'], { Z: '#forge:ingots/zinc', P: '#forge:plates/copper', R: 'minecraft:redstone', C: '#minecraft:coals' }).id('apocalypse:radio_battery')
})
