// priority: -22
// SÓ NO SERVIDOR DE TESTE. A5 The Last Trip: la gente de verdad en una cubierta, un canal con agua y una barranca; remar, la luz, los tablones, reinicio, dos jugadores y la función del sábado.
var IVX = IPX - 46, IVZ = IPZ - 16, IVP = [IPX + 25, IPY, IPZ - 5]
function ivCubo(c, a, b, t) { c.server.runCommandSilent('fill ' + a.join(' ') + ' ' + b.join(' ') + ' ' + t) }
function ivBorra(c) { global.TRIP.D = null; global.TRIP.VA = {}; c.server.persistentData.remove('apoc_sec_trip'); global.TRIP.GENTE.concat(['deegan']).forEach(id => { PS.quita(c.server, id); var q = PS.dato(c.server, id); Object.keys(q).forEach(k => { delete q[k] }) }) }
function ivPrepara(c, quien) {
  irPrepara(c, quien); ivBorra(c); global.TRIP.finge = { g: 'e', x: IVX, z: IVZ }
  ivCubo(c, [IPX - 21, IPY - 4, IPZ - 17], [IPX - 7, IPY - 1, IPZ + 17], 'stone'); ivCubo(c, [IPX - 20, IPY - 1, IPZ - 16], [IPX - 8, IPY - 1, IPZ + 16], 'air'); ivCubo(c, [IPX - 20, IPY - 3, IPZ - 16], [IPX - 8, IPY - 2, IPZ + 16], 'water'); ivCubo(c, [IPX - 7, IPY, IPZ - 9], [IPX - 1, IPY + 2, IPZ - 1], 'stone')
  global.histSitio = (s, id) => id == 'deegan' ? { x: IVP[0] + 0.5, y: IVP[1], z: IVP[2] + 0.5, lugar: 'puerto' } : null; inHaz(c.v.a, 'a4_deegan'); intLeva(c.v.a, IVP[0], IPY, IVP[2] + 6)
}
function ivPide(p, solo) { for (var i = 0; i < 14 && !SC.hecho(p, 'trip_ask'); i++) { hwCtx(p).pregunto -= 5000; global.histUsa(p, 'habla', 'deegan', !!solo) } }
function ivIsla(p) { intLeva(p, IVX + 16, IPY, IVZ + 14) }
function ivMedio(p) { intLeva(p, IPX + 1, IPY, IPZ + 4) }
function ivPuerto(p) { intLeva(p, IVP[0], IPY, IVP[2] + 6) }
function ivNora(c, p) { var v = PS.vivos.nora; if (v) intLeva(p, Number(v.e.x) + 1.5, IPY, Number(v.e.z)); ismHabla(c, p, 'nora') }
function ivFin(c, l) { ivBorra(c); global.TRIP.finge = null; ivCubo(c, [IPX - 21, IPY - 4, IPZ - 17], [IPX - 7, IPY - 2, IPZ + 17], 'air'); irFin(c, l) }

// por qué no aparece quien falta
function ivFalta(c) { return global.TRIP.GENTE.filter(id => !PS.vivos[id]).map(id => { var q = PS.dato(c.server, id), w = PS.espera[id], y = CU.de(id), n = Number(c.server.getTickCount()); return id + ' lugar ' + q.l + ' ' + q.c + ' espera ' + (w ? n - w.t : '-') + ' casa ' + (y && y.casa ? !!y.casa.fin : '-') + ' cargado ' + (q.c ? psCargado(c.level, q.c[0], q.c[2]) : '-') }).join(' | ') }

intSuite('trip_remo', c => [
  [0, () => { ivPrepara(c, 'ivaa') }],
  [80, () => { c.ok('Deegan le da la espalda a algo', ismHecho(c.v.a, 'trip_see')); c.igual('la cubierta, medida', global.TRIP.datos(c.server).y, IPY); ivPide(c.v.a, true); c.igual('va solo', SC.dato(c.v.a, 'trip'), 'solo'); ivIsla(c.v.a) }],
  [80, () => { c.ok('los tres están', global.TRIP.GENTE.every(id => !!PS.vivos[id]), ivFalta(c)); ivNora(c, c.v.a); c.ok('Nora explica', ismHecho(c.v.a, 'trip_meet')); intDia(c.server, 5, 14000); ivIsla(c.v.a) }],
  [60, () => { c.v.a.setItemInHand('main_hand', Item.of('minecraft:torch')); ivMedio(c.v.a) }],
  [60, () => { ivPuerto(c.v.a) }],
  [60, () => { c.ok('con una antorcha se vuelven', !global.TRIP.datos(c.server).casa); c.v.a.setItemInHand('main_hand', Item.of('minecraft:air')); ivIsla(c.v.a) }],
  [60, () => { ivMedio(c.v.a) }],
  [60, () => { ivPuerto(c.v.a) }],
  [80, () => {
    c.igual('sin luz, llegan', global.TRIP.datos(c.server).casa, 'remo'); c.ok('paso del remo', ismHecho(c.v.a, 'trip_row')); global.TRIP.D = null; ismReinicia(); ismHasta(c.v.a, 'deegan', 'trip_home'); c.ok('Deegan los cuenta, también tras un reinicio', ismHecho(c.v.a, 'trip_home')); c.igual('un bote', intConta(c.v.a, 'minecraft:oak_chest_boat'), 1)
    global.TRIP.GENTE.forEach(id => { var v = PS.vivos[id]; c.ok(id + ' en el puerto', v && Math.abs(Number(v.e.x) - IVP[0]) < 14, v ? Number(v.e.x) : ivFalta(c)) }); c.v.b = intBot(c.server, 'ivab', IVP[0], IPY, IVP[2] + 7); ismOlvida(c, c.v.b); inHaz(c.v.b, 'a4_deegan'); ['trip_see', 'trip_ask', 'trip_meet'].forEach(k => inHaz(c.v.b, k))
  }],
  [80, () => { ismHasta(c.v.b, 'deegan', 'trip_home'); c.ok('el segundo jugador también termina', ismHecho(c.v.b, 'trip_home')); var q = PS.dato(c.server, 'deegan'); q.l = 'puerto'; q.c = IVP.slice(); intDia(c.server, 9, 7650); ivPuerto(c.v.a) }],
  [300, () => { c.ok('todavía no son las dos', !ismHecho(c.v.a, 'trip_show')) }],                    // 7650 + 300: la función es a las 8000
  [200, () => { global.TRIP.GENTE.forEach(id => { c.igual(id + ' se sentó', PS.dato(c.server, id).quieta, 'sit') }); intDia(c.server, 9, 8100) }],
  [80, () => { c.ok('la función', ismHecho(c.v.a, 'trip_show')); intDia(c.server, 9, 11200) }],
  [60, () => { global.TRIP.GENTE.forEach(id => { c.ok(id + ' sigue con su vida', !PS.dato(c.server, id).quieta && !PS.dato(c.server, id).sale) }); ivFin(c, ['ivaa', 'ivab']) }]
])
intSuite('trip_tablas', c => [
  [0, () => { ivPrepara(c, 'ivba') }],
  [80, () => { ivPide(c.v.a, false); c.igual('va con Deegan', SC.dato(c.v.a, 'trip'), 'con'); ivIsla(c.v.a) }],
  [100, () => { var v = PS.vivos.deegan; c.ok('Deegan está en la cubierta', v && Number(v.e.x) < IPX - 20, v ? Number(v.e.x) : 'sin cuerpo'); ivNora(c, c.v.a); c.ok('Nora le habla', ismHecho(c.v.a, 'trip_meet')); ivNora(c, c.v.a); c.ok('sin tablones, nada', !global.TRIP.datos(c.server).paso); c.v.a.give('20x minecraft:birch_planks'); ivNora(c, c.v.a) }],
  [60, () => {
    c.ok('con tablones, el paso', ismHecho(c.v.a, 'trip_planks')); c.igual('gastó dieciséis', intConta(c.v.a, 'minecraft:birch_planks'), 4); var n = 0, x; for (x = IPX - 20; x <= IPX - 8; x++) for (var z = IPZ - 5; z <= IPZ - 4; z++) if (String(c.level.getBlock(x, IPY - 1, z).id) == 'minecraft:spruce_planks') n++
    c.igual('de lado a lado, de dos de ancho', n, 26); c.igual('escalón junto a la barranca', String(c.level.getBlock(IPX - 8, IPY + 1, IPZ - 5).id), 'minecraft:spruce_planks'); c.igual('y el anterior, más bajo', String(c.level.getBlock(IPX - 9, IPY + 1, IPZ - 5).id), 'minecraft:air'); ivPuerto(c.v.a)
  }],
  [80, () => { c.igual('llegan a pie', global.TRIP.datos(c.server).casa, 'tablas'); c.ok('Deegan volvió', !PS.dato(c.server, 'deegan').visita); ismHasta(c.v.a, 'deegan', 'trip_home'); c.ok('contados', ismHecho(c.v.a, 'trip_home')); ivFin(c, ['ivba']) }]
])
