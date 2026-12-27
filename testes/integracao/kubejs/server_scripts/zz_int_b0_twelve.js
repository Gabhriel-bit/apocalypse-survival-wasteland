// priority: -20
// SÓ NO SERVIDOR DE TESTE. A7 Twelve Names: las dos maneras, el cartel de verdad con sus textos, reinicio y dos jugadores.
function itElige(p, cual) { global.histUsa(p, 'usa', 'los_doce', false); hwCtx(p).pregunto -= 5000; global.histUsa(p, 'usa', 'los_doce', cual == 1) }
function itCartel(c) { var b = c.level.getBlock(IPX + 8, IPY + 1, IPZ + 17), d = b.getEntityData(); return d == null ? '' : String(d) }
intSuite('twelve_mina', c => [
  [0, () => {
    irPrepara(c, 'itaa'); c.server.persistentData.remove('apoc_sec_twelve'); global.TWELVE.finge = null
    c.server.runCommandSilent('setblock ' + [IPX + 8, IPY + 1, IPZ + 16].join(' ') + ' minecraft:bricks'); c.server.runCommandSilent('setblock ' + [IPX + 8, IPY + 1, IPZ + 17].join(' ') + ' minecraft:birch_wall_sign[facing=south]')
    c.v.hb = hwBase(c.server, 'mina'); HW.base.mina = null; inHaz(c.v.a, 'a9_lund')
  }],
  [90, () => { c.ok('sin mina no se ofrece', !ismHecho(c.v.a, 'twelve_see')); global.TWELVE.finge = [IPX, IPY - 38, IPZ, 0] }],
  [90, () => { c.ok('con la mina, el diario la abre', ismHecho(c.v.a, 'twelve_see')); global.histUsa(c.v.a, 'usa', 'twelve_tablero', false); c.ok('la planilla', ismHecho(c.v.a, 'twelve_sheet')); global.histUsa(c.v.a, 'usa', 'los_doce', false); c.ok('todavía no se dicen', !ismHecho(c.v.a, 'twelve_say')); inHaz(c.v.a, 'a9_doce') }],
  [5, () => { itElige(c.v.a, 1); c.igual('empieza por el siete', SC.dato(c.v.a, 'twelve'), 'siete'); c.ok('el cartel sigue igual', itCartel(c).indexOf('sign_1') < 0); global.histUsa(c.v.a, 'usa', 'twelve_tablero', false); c.ok('cuelga las chapas', ismHecho(c.v.a, 'twelve_board')) }],
  [90, () => { c.ok('el cartel cambió', itCartel(c).indexOf('apocalypse.side.twelve.sign_1') >= 0, itCartel(c)); ismReinicia(); c.ok('tras un reinicio sigue hecha', ismHecho(c.v.a, 'twelve_board')); c.v.b = intBot(c.server, 'itab', IPX + 4, IPY, IPZ - 30); ismOlvida(c, c.v.b); inHaz(c.v.b, 'a9_lund'); inHaz(c.v.b, 'a9_doce') }],
  [90, () => { global.histUsa(c.v.b, 'usa', 'twelve_chapas', false); itElige(c.v.b, 0); global.histUsa(c.v.b, 'usa', 'twelve_tablero', false); c.ok('el segundo, por las chapas', ismHecho(c.v.b, 'twelve_tags') && ismHecho(c.v.b, 'twelve_board')); c.igual('en el orden de la planilla', SC.dato(c.v.b, 'twelve'), 'lista'); c.igual('sin errores de la historia', JSON.stringify(HW.err), '{}') }],
  [5, () => { global.TWELVE.finge = null; HW.base.mina = c.v.hb; c.server.persistentData.remove('apoc_sec_twelve'); [IPZ + 16, IPZ + 17].forEach(z => c.server.runCommandSilent('setblock ' + [IPX + 8, IPY + 1, z].join(' ') + ' air')); irFin(c, ['itaa', 'itab']) }]
])
