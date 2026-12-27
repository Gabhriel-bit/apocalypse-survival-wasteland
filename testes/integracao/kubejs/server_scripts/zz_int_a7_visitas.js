// priority: -17
// SÓ NO SERVIDOR DE TESTE. Visitas y notas en la base propia, y un repaso rápido de 100 días para medir cuántas hay.
function ivBuzon(c) { c.server.runCommandSilent('setblock ' + (IPX + 5) + ' ' + IPY + ' ' + (IPZ + 5) + ' doomsday_decoration:mailbox_1') }
function ivNotas(c) { return Number(intItensNoChao(c.level, IPX, IPY, IPZ, 24)['minecraft:paper'] || 0) + intConta(c.v.a, 'minecraft:paper') }
intSuite('base_visitas', c => [
  [0, () => { ibaPrepara(c, 'ivaa'); intLeva(c.v.a, IPX, IPY, IPZ); intDia(c.server, 1, 3000) }],
  [90, () => { c.ok('el primer día no viene nadie', !PS.orden.some(k => PS.dato(c.server, k).visita)); PS.dato(c.server, 'dace').m = 1; intDia(c.server, 3, 3000) }],
  [120, () => { var q = PS.dato(c.server, 'marisol'); c.ok('Marisol viene de visita', !!q.visita, JSON.stringify(q)); c.igual('una sola Marisol', ipCuerpos(c, 'marisol').length, 1); c.igual('sin buzón no hay notas', ivNotas(c), 0); PS.habla(c.server, c.v.a, 'marisol', false); c.igual('deja algo chico', intConta(c.v.a, 'minecraft:paper'), 6); if (PS.vivos.marisol) PS.vivos.marisol.habla = null; PS.habla(c.server, c.v.a, 'marisol', false); c.igual('una sola vez', intConta(c.v.a, 'minecraft:paper'), 6); c.server.runCommandSilent('clear ivaa minecraft:paper'); ivBuzon(c) }],
  [120, () => { c.igual('con buzón, una nota', ivNotas(c), 1); intDia(c.server, 3, 10800) }],
  [500, () => { var q = PS.dato(c.server, 'marisol'); c.ok('antes de la noche se fue a su casa', !q.visita && !!q.hogar && q.l == 'hogar', JSON.stringify(q)) }],
  // la nota espera: un mes después se cumple igual
  [0, () => { intDia(c.server, 33, 11000); c.v.t = bvDe(c.server, BS.de(c.v.a).k); c.v.de = BV.PED.filter(o => o.id == c.v.t.abre)[0] }],
  [60, () => { var o = c.v.de; c.ok('el pedido sigue abierto', !!o, JSON.stringify(c.v.t)); if (o.pide) { PS.habla(c.server, c.v.a, o.de, false); c.ok('sin lo pedido no se cumple', c.v.t.abre == o.id); if (PS.vivos[o.de]) PS.vivos[o.de].habla = null; c.v.a.give(Item.of(o.pide[0], o.pide[1])) } PS.habla(c.server, c.v.a, o.de, false); c.ok('se cumple', !!c.v.t.h[o.id] && !c.v.t.abre); c.igual('y da lo suyo', intConta(c.v.a, o.da[0][0]) >= o.da[0][1], true) }],
  // cien días de base: visitas y muertos de más
  [0, () => {
    var g, d, s = []; [1, 7, 14, 30, 60, 100].forEach(k => { var n = 0; for (d = 1; d <= k; d++) if (d % 7 != 0) n += BS.noche(BS.TOPE); s.push('día ' + k + ': ' + n) }); console.info('[SELFTEST] INFO muertos de más acumulados con la base llena: ' + s.join(', '))
    c.igual('nunca más de tres por noche', Math.max.apply(null, [0, 2, 4, 6, 40].map(BS.noche)), 3); ibaFin(c, ['ivaa'])
  }]
])
