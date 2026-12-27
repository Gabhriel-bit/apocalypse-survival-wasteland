// priority: -16
// SÓ NO SERVIDOR DE TESTE. A6 Seven from the Road, A4 Sayre and the Order, y la gente que va al muro.
function irCuenta(c, x, z, r, id) { var n = 0, a, b, y; for (a = -r; a <= r; a++) for (b = -r; b <= r; b++) for (y = -1; y <= 2; y++) if (String(c.level.getBlockState(new INT_BlockPos(x + a, IPY + y, z + b)).getBlock().getId()) == id) n++; return n }
function irPrepara(c, quien) {
  ipCasa(c); ipLimpio(c); PS.fingeHorda = false; EN.apagado = true; ismCero(c); c.v.lug = {}; PS.finge = () => null
  c.v.hs = global.histSitio; c.v.hl = global.histLugar; intDia(c.server, 5, 3000)
  c.v.a = intBot(c.server, quien, IPX, IPY, IPZ - 30); ismOlvida(c, c.v.a)
}
function irFin(c, n) { global.histSitio = c.v.hs; global.histLugar = c.v.hl; RO.finge = null; RO.d = null; c.server.persistentData.remove('apoc_sec_road'); c.server.persistentData.remove('apoc_sec_order'); ipDevuelve(c); EN.apagado = false; n.forEach(q => intSai(c.server, q)); ismCero(c) }

intSuite('road_siete', c => [
  [0, () => { irPrepara(c, 'irta'); c.server.persistentData.remove('apoc_sec_road'); RO.d = null; RO.MAL = {}; RO.finge = f => ({ x: IPX + (f == 0.5 ? 24 : f == 0.76 ? -24 : 0), z: IPZ + 24 }) }],
  [50, () => { c.igual('tres piedras', irCuenta(c, IPX + 24, IPZ + 24, 9, 'doomsday_decoration:gravestone'), 3); c.igual('dos piedras', irCuenta(c, IPX - 24, IPZ + 24, 9, 'doomsday_decoration:gravestone'), 2); c.igual('dos valijas sin piedras', irCuenta(c, IPX, IPZ + 24, 9, 'doomsday_decoration:gravestone'), 0); c.ok('de lejos no cuenta', !ismHecho(c.v.a, 'road_three')); c.ok('la carta tiene lugar', !!global.histLugar(c.server, 'road_vuelta')); intLeva(c.v.a, IPX + 24, IPY, IPZ + 20) }],
  [45, () => { c.ok('ve las tres', ismHecho(c.v.a, 'road_three')); c.ok('las otras no', !ismHecho(c.v.a, 'road_two')); intLeva(c.v.a, IPX - 24, IPY, IPZ + 20) }],
  [45, () => { c.ok('ve las dos', ismHecho(c.v.a, 'road_two')); global.histUsa(c.v.a, 'usa', 'road_carta', false); c.ok('lee la carta', ismHecho(c.v.a, 'road_letter')) }],
  [45, () => { c.igual('siete marcas en la ruta', irCuenta(c, IPX, IPZ + 24, 9, 'doomsday_decoration:gravestone'), 2); RO.d = null; ismReinicia() }],
  [45, () => { c.igual('tras un reinicio no se repiten', irCuenta(c, IPX, IPZ + 24, 9, 'doomsday_decoration:gravestone'), 2); inHaz(c.v.a, 'a5_ana'); inHaz(c.v.a, 'a1_cierre'); global.histUsa(c.v.a, 'habla', 'ana', false); hwCtx(c.v.a).pregunto -= 5000; global.histUsa(c.v.a, 'habla', 'ana', true); c.igual('Ana lo sabe por la carta', SC.dato(c.v.a, 'road'), 'carta'); c.igual('el catalejo', intConta(c.v.a, 'minecraft:spyglass'), 1); global.histUsa(c.v.a, 'habla', 'toby', false); c.ok('contárselo a Toby ya no hace falta', !ismHecho(c.v.a, 'road_toby')) }],
  [5, () => { c.v.b = intBot(c.server, 'irtb', IPX + 4, IPY, IPZ - 30); ismOlvida(c, c.v.b); global.histUsa(c.v.b, 'usa', 'road_carta', false); inHaz(c.v.b, 'a1_cierre'); c.v.n = intConta(c.v.b, 'immersiveengineering:lantern'); ismHasta(c.v.b, 'toby', 'road_toby'); c.ok('el segundo jugador la cierra con Toby, sin Ana', ismHecho(c.v.b, 'road_toby')); c.igual('su premio, una vez', intConta(c.v.b, 'immersiveengineering:lantern') - c.v.n, 1); irFin(c, ['irta', 'irtb']) }]
])
// una ruta sin sitio: nadie manda a un punto vacío
intSuite('road_sin_sitio', c => [
  [0, () => { irPrepara(c, 'irtc'); c.server.persistentData.remove('apoc_sec_road'); RO.d = null; RO.MAL = {}; RO.finge = () => null }],
  [60, () => { c.ok('sin ruta no hay lugar para la carta', global.histLugar(c.server, 'road_vuelta') === null); c.igual('ni piedras', irCuenta(c, IPX, IPZ + 24, 30, 'doomsday_decoration:gravestone'), 0); irFin(c, ['irtc']) }]
])
intSuite('order_muro', c => [
  [0, () => { irPrepara(c, 'irtd'); c.server.persistentData.remove('apoc_sec_order'); global.histLugar = (s, id) => id == 'base' ? { x: IPX, z: IPZ, hay: true, zf: IPZ + 6 } : c.v.hl(s, id); inHaz(c.v.a, 'a3_aviso') }],
  [50, () => { c.ok('sigue la firma', ismHecho(c.v.a, 'order_spill')); c.igual('la base sigue a oscuras', irCuenta(c, IPX, IPZ, 26, 'immersiveengineering:lantern'), 0); inHaz(c.v.a, 'a9_decide_sayre'); HWM.mundo(hwCtx(c.v.a)).d.sayre = 'lee' }],
  [90, () => { c.ok('faroles en el patio', irCuenta(c, IPX, IPZ, 26, 'immersiveengineering:lantern') >= 5, irCuenta(c, IPX, IPZ, 26, 'immersiveengineering:lantern')); c.igual('un solo depósito', irCuenta(c, IPX, IPZ, 26, 'minecraft:barrel'), 1); c.ok('se cierra sin haber leído los otros papeles', ismHecho(c.v.a, 'order_door') && !ismHecho(c.v.a, 'order_six')) }],
  // el muro: noche de horda, dos soldados y Rosa al aire libre
  [0, () => { intDia(c.server, 7, 18500); PS.fingeHorda = true; global.histSitio = (s, id) => id == 'soldado_1' ? { x: IPX + 20.5, y: IPY, z: IPZ - 20 + 0.5, lugar: 'muro' } : id == 'rosa' ? { x: IPX + 24.5, y: IPY, z: IPZ - 20 + 0.5, lugar: 'muro' } : null; PS.finge = null }],
  [100, () => {
    c.igual('el soldado está', ipCuerpos(c, 'soldado_1').length, 1); c.igual('con el fusil hacia el suelo', ipPose('soldado_1'), 'fusil'); c.igual('Rosa no se esconde ni duerme', ipPose('rosa'), 'otea'); c.igual('el otro no vino', ipCuerpos(c, 'soldado_2').length, 0)
    PS.vivos.soldado_1.e.attack(c.v.a.damageSources().generic(), 90)
  }],
  [20, () => { c.ok('no puede morir ahí', PS.vivos.soldado_1 && PS.vivos.soldado_1.e.isAlive()); global.histSitio = () => null; intLeva(c.v.a, IPX, IPY, IPZ + 30) }],
  [80, () => { c.igual('cuando termina, se van', ipCuerpos(c, 'soldado_1').length, 0); irFin(c, ['irtd']) }]
])
