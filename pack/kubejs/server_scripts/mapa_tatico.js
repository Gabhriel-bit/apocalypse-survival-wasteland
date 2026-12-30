// La terminal táctica, lado servidor: cuál está encendida, la pila, las marcas de cada jugador y la receta.
// El mapa lo dibuja el mod propio (mods-propios/infectados, paquete mapa); acá no se lee terreno. Lo explorado queda en el juego de cada uno.
var MT = { ID: 'apocalypse:tactical_terminal', DATO: 'apoc_tatico', MAX: 64, ICONOS: 8, COLORES: 5, LEJOS: 30000000 }, MT_EST = {}, MT_DIJO = {}, MT_CLIC = {}

function mtPila(s) { return s.getMaxDamage() - s.getDamageValue() - 1 }
function mtEnc(s) { return !!(s.nbt && s.nbt.getBoolean('on')) }
// todos los objetos de un tipo que lleva encima, en la mochila o en Curios
function mtLleva(p, id) {
  var l = [], i, s, o, e, inv = p.inventory
  for (i = 0; i < inv.getContainerSize(); i++) { s = inv.getItem(i); if (String(s.id) == id) l.push(s) }
  if (MJ_Curios) try { o = MJ_Curios.getCuriosInventory(p).resolve(); if (o.isPresent()) { e = o.get().getEquippedCurios(); for (i = 0; i < e.getSlots(); i++) { s = e.getStackInSlot(i); if (String(s.id) == id) l.push(s) } } } catch (x) {}
  return l
}
// la que manda: la primera encendida y con pila. Si hay más de una encendida (llegó otra del suelo), las demás se apagan solas y no gastan
function mtCual(p) {
  var l = mtLleva(p, MT.ID), i, r = null
  for (i = 0; i < l.length; i++) if (l[i].nbt && l[i].nbt.contains('Enchantments')) l[i].nbt.remove('Enchantments')     // la mesa y el yunque ya no la encantan (startup_scripts/mapa_jugador.js); esto es para la que llegue encantada de otro lado
  for (i = 0; i < l.length; i++) if (mtEnc(l[i])) { if (r == null && mtPila(l[i]) > 0) r = l[i]; else l[i].getOrCreateTag().putBoolean('on', false) }
  return r
}
function mtActiva(p) { return MT_EST[p.username] === true }
function mtSuelta(p, id) { var l = mtLleva(p, id), i; for (i = 0; i < l.length; i++) if (mtEnc(l[i])) l[i].getOrCreateTag().putBoolean('on', false) }
function mtApaga(p) { mtSuelta(p, MT.ID); if (mtActiva(p)) mtEstado(p) }
function mtDice(p, k) { p.sendData('apoc_tac', { k: k }) }
function mtManda(p, o) { p.sendData('apoc_tac', { j: JSON.stringify(o) }) }
// mira qué lleva y se lo cuenta a su juego, solo si cambió algo
function mtEstado(p) {
  var s = mtCual(p), on = s != null, o = { on: on, senal: on && mtSenal(p), pila: on ? mtPila(s) : 0, lleno: on ? s.getMaxDamage() - 1 : 1 }, j = JSON.stringify(o)
  MT_EST[p.username] = on; if (MT_DIJO[p.username] !== j) { MT_DIJO[p.username] = j; mtManda(p, o) }
}
function mtSenal(p) { return String(p.level.dimension) == 'minecraft:overworld' }

// ---------- marcas ----------
function mtLee(p) { try { var d = JSON.parse(String(p.persistentData.getString(MT.DATO))); if (d && d.m && d.m.length >= 0) return d } catch (e) {} return { n: 0, m: [] } }
function mtEntero(v, tope) { v = Math.floor(Number(v)); return v >= 0 && v < tope ? v : 0 }
// aplica un pedido del jugador y dice si cambió algo. Puro: todo lo que llega se revisa, porque lo manda el juego del otro
function mtCambia(d, o) {
  var x = Math.floor(Number(o.x)), z = Math.floor(Number(o.z)), i = Number(o.i), m = null, k
  for (k = 0; k < d.m.length; k++) if (d.m[k].i === i) m = d.m[k]
  if (o.op == 'borra') { if (m == null) return false; d.m = d.m.filter(q => q.i !== i); return true }
  if (o.op == 'pon') { if (d.m.length >= MT.MAX || !(Math.abs(x) <= MT.LEJOS && Math.abs(z) <= MT.LEJOS)) return false; d.n = (Number(d.n) || 0) + 1; m = { i: d.n, x: x, z: z }; d.m.push(m) } else if (o.op != 'cambia' || m == null) return false
  m.s = mtEntero(o.s, MT.ICONOS); m.c = mtEntero(o.c, MT.COLORES); m.t = mjsLimpia(String(o.t === undefined ? '' : o.t)).trim(); return true
}
NetworkEvents.dataReceived('apoc_tac', event => {
  var p = event.player, j = String(event.data.getString('j')), o, d; if (j.length > 400 || !mtActiva(p)) return
  try { o = JSON.parse(j) } catch (e) { return } if (!o) return
  if (o.op == 'apaga') { mtApaga(p); mtDice(p, 'off'); return }
  d = mtLee(p); if (mtCambia(d, o)) p.persistentData.putString(MT.DATO, JSON.stringify(d)); mtManda(p, { marcas: d.m })
})

// ---------- encender, gastar y avisar ----------
// el número de este mundo: con él, el juego de cada uno separa lo explorado en un servidor de lo de otro
function mtMundo(server) {
  var d = server.persistentData, v = String(d.getString('apoc_tatico_mundo')), a = 'abcdefghijklmnopqrstuvwxyz0123456789', i
  if (!/^[a-z0-9]{6,40}$/.test(v)) { v = ''; for (i = 0; i < 16; i++) v += a.charAt(Math.floor(Math.random() * 36)); d.putString('apoc_tatico_mundo', v) }
  return v
}
function mtEntra(p) { mtManda(p, { mundo: mtMundo(p.server), marcas: mtLee(p).m }); delete MT_DIJO[p.username]; mtEstado(p) }
PlayerEvents.loggedIn(event => { mtEntra(event.player) })
PlayerEvents.respawned(event => { mtEntra(event.player) })
PlayerEvents.loggedOut(event => { delete MT_EST[event.player.username]; delete MT_DIJO[event.player.username]; delete MT_CLIC[event.player.username] })

ItemEvents.rightClicked(MT.ID, event => {
  var p = event.player, s = event.item, t = p.server.getTickCount(), on, antes = MT_CLIC[p.username]
  MT_CLIC[p.username] = t; if (antes !== undefined && t - antes >= 0 && t - antes < 4) return      // un solo clic llega por las dos manos
  if (mtPila(s) <= 0) { s.getOrCreateTag().putBoolean('on', false); mtDice(p, 'empty'); return }
  on = !mtEnc(s); if (on) { mtSuelta(p, MT.ID); mtSuelta(p, MJ_NAV) }                               // una sola encendida, y nunca junto con el navegador
  s.getOrCreateTag().putBoolean('on', on); mjsMini(p); mtEstado(p); mtDice(p, on ? 'on' : 'off')
})
ServerEvents.tick(event => {
  var t = event.server.getTickCount(); if (t % 20 != 13) return
  event.server.players.forEach(p => {
    var s = mtCual(p), vacia = false; if (s == null && !mtActiva(p)) return
    if (s != null && t % 80 == 13 && mtSenal(p)) { s.setDamageValue(s.getDamageValue() + 1); vacia = mtPila(s) <= 0 }   // un punto cada 4 s: dos horas por pila. Sin señal no gasta
    mtEstado(p); if (vacia) mtDice(p, 'empty')
  })
})

// Todo se fabrica desde cero, sin la historia. La brújula va sin datos propios: la que lleva al Laboratorio Zero no se gasta acá.
// Sale con la carga de la pila que se pone, y ninguna receta la deshace: no hay carga gratis
ServerEvents.recipes(event => {
  event.shaped(MT.ID, ['PMP', 'ECE', 'PBP'], { P: '#forge:plates/steel', M: 'securitycraft:camera_monitor', E: 'immersiveengineering:component_electronic', C: Item.of('minecraft:compass').strongNBT(), B: 'apocalypse:radio_battery' }).id('apocalypse:tactical_terminal')
  event.shapeless(MT.ID, [Item.of(MT.ID).ignoreNBT(), 'apocalypse:radio_battery']).id('apocalypse:terminal_nueva_pila')
})
