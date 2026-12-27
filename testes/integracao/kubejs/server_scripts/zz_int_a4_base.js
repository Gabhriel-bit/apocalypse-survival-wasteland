// priority: -14
// SÓ NO SERVIDOR DE TESTE. Vida en la base propia: mudarse, comer, dejar algo, irse sin comida, volver, y el tope de la noche.
function ibaPrepara(c, quien) {
  ismPrepara(c, quien); EN.apagado = true; EN.preg = {}; c.server.persistentData.remove('apoc_base'); BS.d = null; c.v.a.setGameMode('creative')
  c.server.runCommandSilent('setblock ' + (IPX + 3) + ' ' + IPY + ' ' + (IPZ + 3) + ' blue_bed[part=foot,facing=south]'); c.server.runCommandSilent('setblock ' + (IPX + 3) + ' ' + IPY + ' ' + (IPZ + 4) + ' blue_bed[part=head,facing=south]')
  c.server.runCommandSilent('spawnpoint ' + quien + ' ' + (IPX + 3) + ' ' + IPY + ' ' + (IPZ + 4)); c.server.runCommandSilent('setblock ' + IPX + ' ' + IPY + ' ' + (IPZ - 5) + ' barrel')
  PS.vive(c.server, 'marisol', IPX + 26, IPY, IPZ + 26); PS.dato(c.server, 'marisol').pueblo = 'larkin'; intLeva(c.v.a, IPX + 22, IPY, IPZ + 12)
}
function ibaPide(c, id, cual) { PS.habla(c.server, c.v.a, id, true); var k = String(c.v.a.uuid); if (EN.preg[k]) { EN.preg[k].t -= 2000; PS.habla(c.server, c.v.a, id, cual == 1) } }
function ibaBarril(c, t) { c.server.runCommandSilent('data merge block ' + IPX + ' ' + IPY + ' ' + (IPZ - 5) + ' {Items:[' + t + ']}') }
function ibaPan(c) { var i = c.level.getBlock(IPX, IPY, IPZ - 5).getInventory(), n = 0, k; for (k = 0; k < i.getSlots(); k++) n += Number(i.getStackInSlot(k).getCount()); return n }
function ibaFin(c, n) { c.server.persistentData.remove('apoc_base'); BS.d = null; EN.apagado = false; ismFin(c, n) }
intSuite('base_vida', c => [
  [0, () => { ibaPrepara(c, 'ibaa'); c.server.runCommandSilent('fill ' + (IPX - 3) + ' ' + IPY + ' ' + (IPZ + 3) + ' ' + (IPX - 3) + ' ' + IPY + ' ' + (IPZ + 4) + ' air') }],
  [60, () => { c.ok('la base es la cama del jugador', !!BS.de(c.v.a), JSON.stringify(BS.de(c.v.a))); c.igual('la cama propia no cuenta', BS.camas(c.server, BS.de(c.v.a)), 0); ibaPide(c, 'marisol', 0); c.ok('sin cama no se muda', !PS.dato(c.server, 'marisol').va_base) }],
  [5, () => { c.server.runCommandSilent('setblock ' + (IPX - 3) + ' ' + IPY + ' ' + (IPZ + 3) + ' red_bed[part=foot,facing=south]'); c.server.runCommandSilent('setblock ' + (IPX - 3) + ' ' + IPY + ' ' + (IPZ + 4) + ' red_bed[part=head,facing=south]') }],
  [20, () => { ibaPide(c, 'marisol', 1); c.ok('"todavía no" no la mueve', !PS.dato(c.server, 'marisol').sigue) }],
  [20, () => { ibaPide(c, 'marisol', 0); c.ok('con cama, viene', !!PS.dato(c.server, 'marisol').va_base && !!PS.dato(c.server, 'marisol').sigue); intLeva(c.v.a, IPX, IPY, IPZ) }],
  [500, () => { var q = PS.dato(c.server, 'marisol'); c.ok('vive en la base', !!q.base && q.pueblo == 'base', JSON.stringify(q)); c.igual('una sola Marisol', ipCuerpos(c, 'marisol').length, 1); ibaBarril(c, '{Slot:0b,id:"minecraft:bread",Count:2b},{Slot:1b,id:"minecraft:stone",Count:5b}'); intDia(c.server, 3, 2000) }],
  [90, () => { c.igual('come una comida del barril', ibaPan(c), 6); PS.habla(c.server, c.v.a, 'marisol', false); c.igual('y deja algo de su oficio', intConta(c.v.a, 'minecraft:leather'), 1) }],
  [30, () => { PS.habla(c.server, c.v.a, 'marisol', false); c.igual('una sola vez por día', intConta(c.v.a, 'minecraft:leather'), 1); intLeva(c.v.a, IPX + 600, IPY + 20, IPZ); intDia(c.server, 20, 2000) }],
  [90, () => { c.ok('irse tres semanas no castiga', PS.dato(c.server, 'marisol').base && !PS.dato(c.server, 'marisol').hambre); intLeva(c.v.a, IPX, IPY, IPZ); ibaBarril(c, '{Slot:1b,id:"minecraft:stone",Count:5b}'); intDia(c.server, 22, 2000) }],
  [160, () => { c.igual('sin comida, avisa', PS.dato(c.server, 'marisol').hambre, 1); intDia(c.server, 23, 2000) }],
  [90, () => { intDia(c.server, 24, 2000) }],
  [120, () => { var q = PS.dato(c.server, 'marisol'); c.ok('al tercer día vuelve a Larkin, viva', !q.m && !q.base && q.pueblo == 'larkin' && !!q.hogar, JSON.stringify(q)); ibaFin(c, ['ibaa']) }]
])
intSuite('base_noche', c => [
  [0, () => { ibaPrepara(c, 'ibab'); c.igual('muertos de más según la gente', [0, 1, 2, 3, 4, 5, 6, 12].map(BS.noche).join(' '), '0 0 1 1 2 2 3 3'); intLeva(c.v.a, IPX, IPY, IPZ); c.server.runCommandSilent('forceload add ' + (IPX - 48) + ' ' + (IPZ - 48) + ' ' + (IPX + 48) + ' ' + (IPZ + 48)) }],
  [80, () => { var b = BS.de(c.v.a).k; ['marisol', 'pete', 'ruth', 'caleb'].forEach((k, i) => { PS.vive(c.server, k, IPX + i - 2, IPY, IPZ); PS.dato(c.server, k).base = b; PS.dato(c.server, k).comio = 2 }); c.v.cuenta = () => intPerto(c.level, IPX, 120, IPZ, 130).filter(e => e.persistentData.getBoolean('apoc_base')).length; intDia(c.server, 2, 15000) }],
  [90, () => { c.v.n = c.v.cuenta(); c.ok('con cuatro, a lo sumo dos', c.v.n <= 2, c.v.n) }],
  [100, () => { c.ok('una sola vez por noche', c.v.cuenta() <= c.v.n); PS.fingeHorda = true; intDia(c.server, 7, 15000); BS.d = {} }],
  [90, () => { c.ok('en noche de horda no suma nada', c.v.cuenta() <= c.v.n); PS.fingeHorda = false; var b = BS.de(c.v.a); c.igual('lleno: no entra el séptimo', (BS.TOPE = 4, BS.caben(c.server, b, 'dace')), 'full'); BS.TOPE = 6; intPerto(c.level, IPX, 120, IPZ, 130).forEach(e => { if (e.persistentData.getBoolean('apoc_base')) e.discard() }); ibaFin(c, ['ibab']) }]
])
