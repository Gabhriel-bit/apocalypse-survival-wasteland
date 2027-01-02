// priority: -13
// SÓ NO SERVIDOR DE TESTE. C1 On the Roof por todas sus salidas: a pie, con comida, sin comida, nadie ayuda, se va, muere, reinicio y la nota.
function iteRoof() { return EN.l.filter(e => e.id == 'roof')[0] }
function itePrepara(c, quien) {
  ismPrepara(c, quien); EN.apagado = true; EN.a = null; EN.preg = {}; c.server.persistentData.remove('apoc_encuentros'); EN.d = null
  c.v.x = IPX + 12; c.v.z = IPZ - 16; c.server.runCommandSilent('setblock ' + c.v.x + ' ' + IPY + ' ' + c.v.z + ' air'); EN.finge = () => ({ x: c.v.x, y: IPY, z: c.v.z }); c.v.a.setGameMode('creative'); intLeva(c.v.a, IPX + 12, IPY, IPZ + 6)
}
function iteMata(c) { intPerto(c.level, c.v.x, IPY, c.v.z, 18).forEach(e => { if (e.isMonster()) e.discard() }) }
function iteElige(c, id, cual) { ismHabla(c, c.v.a, id, false); var k = String(c.v.a.uuid); if (EN.preg[k]) EN.preg[k].t -= 2000; ismHabla(c, c.v.a, id, cual == 1) }
function iteFin(c, n) { EN.a = null; EN.finge = null; EN.apagado = false; c.server.persistentData.remove('apoc_encuentros'); EN.d = null; ismFin(c, n) }

intSuite('techo_larkin', c => [
  [0, () => { itePrepara(c, 'itea'); EN.arranca(c.server, c.v.a, iteRoof(), 'marisol') }],
  [100, () => {
    var v = PS.vivos.marisol; c.igual('una sola Marisol', ipCuerpos(c, 'marisol').length, 1); c.ok('arriba del auto, no adentro', v && Math.abs(Number(v.e.y) - EN.a.alto) < 0.2 && Number(v.e.y) > IPY + 0.8, v ? [v.e.x, v.e.y, v.e.z, 'techo', EN.a.tx, EN.a.alto, EN.a.tz].join(' ') : 'sin cuerpo'); c.igual('agachada', ipPose('marisol'), 'hide')
    c.ok('con muertos alrededor', rfMuertos(c.server, EN.a) >= 3, rfMuertos(c.server, EN.a)); c.ok('llama', !!EN.a.grito); c.ok('no empieza otro a la vez', EN.elige(c.server, c.v.a) == null); iteMata(c)
  }],
  [120, () => { var v = PS.vivos.marisol; c.ok('sin muertos, baja', v && Number(v.e.y) < IPY + 0.6, v ? v.e.y : 'sin cuerpo'); iteElige(c, 'marisol', 0); c.igual('da un paquete de Create', intConta(c.v.a, 'create:cardboard_package_10x8'), 1); c.ok('sigue al jugador', !!PS.dato(c.server, 'marisol').sigue) }],
  [30, () => { c.ok('el encuentro cierra', EN.a == null); intLeva(c.v.a, IPX + 26, IPY, IPZ + 20) }],
  [500, () => { var v, q = PS.dato(c.server, 'marisol'); v = PS.vivos.marisol; c.ok('vive en Larkin', !!q.hogar && q.pueblo == 'larkin', (v ? 'en ' + [v.e.x, v.e.y, v.e.z].map(n => Number(n).toFixed(1)).join(',') + ' a ' + Math.round(Math.sqrt(Number(v.e.distanceToEntitySqr(c.v.a)))) + ' del jugador, pose ' + ipPose('marisol') + (v.e.isRemoved() ? ', removida' : '') + ' ' : 'sin cuerpo ') + JSON.stringify(q)); c.igual('un solo paquete', intConta(c.v.a, 'create:cardboard_package_10x8'), 1); c.ok('Marisol no vuelve a quedar en un techo', EN.quedan(c.server, iteRoof()).every(v => v.id != 'marisol')) }],
  [0, () => { intDia(c.server, 5, 3000); c.ok('ni pasa otro igual antes de nueve días', EN.elige(c.server, c.v.a) == null); intDia(c.server, 13, 3000); c.ok('después, sí, con otra persona', EN.elige(c.server, c.v.a) != null); iteFin(c, ['itea']) }]
])
intSuite('techo_solo', c => [
  [0, () => { itePrepara(c, 'iteb'); EN.arranca(c.server, c.v.a, iteRoof(), 'pete') }],
  [60, () => { iteMata(c) }],
  [100, () => { c.v.a.getInventory().clearContent(); c.v.a.give(Item.of('minecraft:bread', 3)); iteElige(c, 'pete', 1); c.igual('le da un pan', intConta(c.v.a, 'minecraft:bread'), 2); c.ok('llega en dos días', PS.dato(c.server, 'pete').viene == PS.dia(c.server) + 2); intLeva(c.v.a, IPX - 30, IPY, IPZ + 30) }],
  [60, () => { c.ok('sale de la vista', !PS.vivos.pete); intDia(c.server, 4, 3000) }],
  [80, () => { c.ok('y aparece en Larkin', !!PS.dato(c.server, 'pete').hogar, JSON.stringify(PS.dato(c.server, 'pete'))); iteFin(c, ['iteb']) }],
  [10, () => { itePrepara(c, 'itec'); EN.arranca(c.server, c.v.a, iteRoof(), 'marisol') }],
  [60, () => { iteMata(c) }],
  [100, () => { c.v.a.getInventory().clearContent(); iteElige(c, 'marisol', 1); c.igual('sin comida, sigue igual su camino', PS.dato(c.server, 'marisol').viene, -1); c.ok('y no se la castiga', !PS.dato(c.server, 'marisol').m); iteFin(c, ['itec']) }]
])
intSuite('techo_nadie', c => [
  [0, () => { itePrepara(c, 'ited'); EN.arranca(c.server, c.v.a, iteRoof(), 'pete') }],
  [60, () => { EN.a.grito -= 5000 }],
  [40, () => { c.ok('si nadie hace nada, salta', EN.a && EN.a.salto === true); c.v.golpe = ipMata(c, 'pete', c.v.a) }],
  [50, () => { c.ok('puede morir de verdad', !!PS.dato(c.server, 'pete').m, c.v.golpe); c.ok('y el encuentro cierra', EN.a == null); iteFin(c, ['ited']) }],
  [10, () => { itePrepara(c, 'itee'); EN.arranca(c.server, c.v.a, iteRoof(), 'marisol') }],
  [60, () => { intLeva(c.v.a, IPX + 600, IPY + 20, IPZ); EN.a.solo = 46 }],
  [60, () => { c.ok('si el jugador se va, termina solo', EN.a == null); c.ok('y ella sigue viva', !PS.dato(c.server, 'marisol').m && !PS.dato(c.server, 'marisol').quieta); iteFin(c, ['itee']) }],
  // reinicio a mitad
  [10, () => { itePrepara(c, 'itef'); EN.arranca(c.server, c.v.a, iteRoof(), 'marisol') }],
  [60, () => { EN.a = null; EN.d = null }],
  [40, () => { c.ok('tras un reinicio no queda atrapada', !PS.dato(c.server, 'marisol').quieta && !PS.vivos.marisol); c.ok('y puede volver a pasar', EN.quedan(c.server, iteRoof()).some(v => v.id == 'marisol')); iteFin(c, ['itef']) }],
  [10, () => { itePrepara(c, 'iteg'); EN.arranca(c.server, c.v.a, iteRoof(), 'nota') }],
  [40, () => { var i = intItensNoChao(c.level, c.v.x, IPY, c.v.z, 6); c.ok('la nota está sobre el techo', i['minecraft:paper'] == 1, JSON.stringify(i)); c.igual('con lo que dejó', String(c.level.getBlockState(new INT_BlockPos(c.v.x + 2, IPY, c.v.z)).getBlock().getId()), 'minecraft:barrel'); iteFin(c, ['iteg']) }]
])
