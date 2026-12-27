// priority: -15
// SÓ NO SERVIDOR DE TESTE. A1 Toby and Number Nine: las cinco visitas, las dos maneras de leer, sillas a la vista, reinicio y dos jugadores.
var inG = [IPX, IPY, IPZ + 14]      // el pasillo de mentira: (10, 12) de la parada cae acá
function inPrepara(c, quien) {
  ipCasa(c); ipLimpio(c); PS.fingeHorda = false; EN.apagado = true; ismCero(c); NQ.hay = {}; NQ.t = {}
  PS.finge = q => q == 'casa' ? { id: 'casa', x: inG[0], z: inG[2] } : null; NQ.finge = (x, z) => [inG[0] + x - 10, inG[1], inG[2] + z - 12]
  c.v.lug = { toby: [PS.gente.toby.lugar] }; PS.gente.toby.lugar = ['casa']
  intDia(c.server, 2, 3000); c.v.a = intBot(c.server, quien, IPX + 2, IPY, IPZ + 18); ismOlvida(c, c.v.a)
}
function inHaz(p, k) { var x = hwCtx(p); HWM.avance(x).h[k] = 2; HWM.mundo(x).h[k] = 2 }
function inSillas(c) { var n = 0, x, y, z; for (x = -16; x <= 20; x++) for (z = -4; z <= 4; z++) for (y = 0; y <= 1; y++) if (/foldingchair|bookpile/.test(String(c.level.getBlockState(new INT_BlockPos(inG[0] + x, inG[1] + y, inG[2] + z)).getBlock().getId()))) n++; return n }
function inElige(c, p, cual) { ismHabla(c, p, 'toby'); hwCtx(p).pregunto -= 5000; ismHabla(c, p, 'toby', cual == 1) }
function inFin(c, n) { NQ.finge = null; ipDevuelve(c); EN.apagado = false; n.forEach(q => intSai(c.server, q)); ismCero(c) }

intSuite('nine_libro', c => [
  [0, () => { inPrepara(c, 'inaa') }],
  [70, () => { c.igual('un solo Toby', ipCuerpos(c, 'toby').length, 1); c.igual('sin sillas todavía', inSillas(c), 0); ismHabla(c, c.v.a, 'toby'); c.ok('cuenta las filas', ismHecho(c.v.a, 'nine_see')) }],
  [5, () => { c.v.a.give(Item.of('minecraft:book')); ismHabla(c, c.v.a, 'toby'); c.ok('antes de la escuela no pide libro', !ismHecho(c.v.a, 'nine_book')); c.igual('y no se lo queda', intConta(c.v.a, 'minecraft:book'), 1); inHaz(c.v.a, 'a2_gimnasio') }],
  [5, () => { ismHabla(c, c.v.a, 'toby'); c.ok('recibe el libro', ismHecho(c.v.a, 'nine_book')); c.igual('se lo queda', intConta(c.v.a, 'minecraft:book'), 0) }],
  [50, () => { c.igual('una silla y un libro entre las filas', inSillas(c), 2); ismHabla(c, c.v.a, 'toby'); c.ok('no pregunta por la fila antes de tiempo', !ismHecho(c.v.a, 'nine_ask') && !hwCtx(c.v.a).pregunta); inHaz(c.v.a, 'a7_fila') }],
  [5, () => { inElige(c, c.v.a, 0); c.igual('le cuenta cómo es', SC.dato(c.v.a, 'nine'), 'oye'); inHaz(c.v.a, 'a8_fila5') }],
  [5, () => { ismHabla(c, c.v.a, 'toby'); c.ok('casi la pierde', ismHecho(c.v.a, 'nine_lost')); inHaz(c.v.a, 'a9_lista') }],
  [5, () => { inElige(c, c.v.a, 1); c.igual('la verdad', SC.dato(c.v.a, 'nine_fin'), 'quiza'); c.igual('la mochila, una vez', intConta(c.v.a, 'sophisticatedbackpacks:backpack'), 1); ismHabla(c, c.v.a, 'toby') }],
  [50, () => { c.igual('no se repite el premio', intConta(c.v.a, 'sophisticatedbackpacks:backpack'), 1); c.igual('ocho asientos y pilas', inSillas(c), 8); NQ.hay = {}; HW.mem = {}; HW.ctx = {} }],
  [50, () => { c.igual('tras un reinicio, los mismos', inSillas(c), 8); inFin(c, ['inaa']) }]
])
intSuite('nine_lee', c => [
  [0, () => { inPrepara(c, 'inab') }],
  [70, () => { ismHabla(c, c.v.a, 'toby'); inHaz(c.v.a, 'a2_gimnasio'); intDia(c.server, 2, 11500); c.v.b = intBot(c.server, 'inac', IPX - 3, IPY, IPZ + 18); ismOlvida(c, c.v.b) }],
  [300, () => { c.ok('quince segundos no alcanzan', !ismHecho(c.v.a, 'nine_read')) }],
  [700, () => { c.ok('leyó hasta que se fue la luz', ismHecho(c.v.a, 'nine_read')); c.ok('el libro ya no hace falta', !ismHecho(c.v.a, 'nine_book')); c.ok('quien no conoce a Toby no suma', !ismHecho(c.v.b, 'nine_read')) }],
  // solo quedarse, sin seguir: nada se pierde
  [0, () => { intDia(c.server, 40, 3000) }],
  [40, () => { ismHabla(c, c.v.b, 'toby'); c.ok('el segundo empieza cuando quiere, un mes después', ismHecho(c.v.b, 'nine_see')); c.igual('un solo Toby con dos jugadores', ipCuerpos(c, 'toby').length, 1); PS.vivos.toby.e.attack(c.v.b.damageSources().playerAttack(c.v.b), 90) }],
  [15, () => { c.ok('Toby no se puede perder', PS.vivos.toby && PS.vivos.toby.e.isAlive() && !PS.dato(c.server, 'toby').m); inFin(c, ['inab', 'inac']) }]
])
