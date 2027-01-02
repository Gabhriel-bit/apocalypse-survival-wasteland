// priority: -12
// SÓ NO SERVIDOR DE TESTE. M1 Keep the Lights On sobre un puesto de mentira: apagado, girado, segundo jugador, reinicio y mundo sin puesto.
function ilzPrepara(c, quien, hay) {
  ipCasa(c); ipLimpio(c); PS.fingeHorda = false; EN.apagado = true; PS.finge = () => null; c.v.lug = {}
  c.v.hl = global.histLugar; global.histLugar = (s, id) => id == 'lights_puesto' ? hay ? { x: IPX, z: IPZ, hay: true, zf: IPZ + 6 } : null : null
  c.server.persistentData.remove('apoc_sec_lights'); SL.on = null; ismCero(c)
  c.server.runCommandSilent('setblock ' + (IPX - 2) + ' ' + IPY + ' ' + IPZ + ' doomsday_decoration:corkboard'); c.server.runCommandSilent('setblock ' + (IPX + 2) + ' ' + IPY + ' ' + IPZ + ' doomsday_decoration:generator')
  intDia(c.server, 9, 10000); c.v.a = intBot(c.server, quien, IPX + 10, IPY, IPZ - 6); c.v.a.setGameMode('creative'); ismOlvida(c, c.v.a)
}
function ilzCuenta(c, id) { var n = 0, x, y, z; for (x = -30; x <= 30; x++) for (z = -30; z <= 30; z++) for (y = 0; y <= 5; y++) if (String(c.level.getBlockState(new INT_BlockPos(IPX + x, IPY + y, IPZ + z)).getBlock().getId()) == id) n++; return n }
function ilzZombi(c, x, z) { return intMob(c.level, 'minecraft:zombie', x, IPY, z, { PersistenceRequired: true, Tags: ['ilz'], ArmorItems: [{}, {}, {}, { id: 'minecraft:leather_helmet', Count: 1 }] }) }
function ilzLejos(e, x, z) { return Math.sqrt(Math.pow(Number(e.x) - x, 2) + Math.pow(Number(e.z) - z, 2)) }
function ilzElige(c, p, cual) { global.histUsa(p, 'usa', 'lights_fusibles', false); hwCtx(p).pregunto -= 5000; global.histUsa(p, 'usa', 'lights_fusibles', cual == 1) }
function ilzFin(c, n) { global.histLugar = c.v.hl; c.server.persistentData.remove('apoc_sec_lights'); ipDevuelve(c); EN.apagado = false; n.forEach(q => intSai(c.server, q)); ismCero(c) }

intSuite('lights_off', c => [
  [0, () => { ilzPrepara(c, 'ilza', true) }],
  [50, () => { c.igual('dos reflectores del pack', ilzCuenta(c, 'doomsday_decoration:floodlight'), 2); c.igual('de día, apagados', ilzCuenta(c, 'minecraft:light'), 0); c.ok('no se anuncia de día', !ismHecho(c.v.a, 'lights_see')); intDia(c.server, 9, 13000) }],
  [60, () => { c.ok('de noche se encienden solos', ilzCuenta(c, 'minecraft:light') >= 5, ilzCuenta(c, 'minecraft:light')); c.ok('y se ven', ismHecho(c.v.a, 'lights_see')); c.v.z = ilzZombi(c, IPX + 28, IPZ - 24); c.v.d = ilzLejos(c.v.z, IPX, IPZ) }],
  [260, () => { c.ok('la luz llama a los muertos', !c.v.z.isAlive() || ilzLejos(c.v.z, IPX, IPZ) < c.v.d - 8, Math.round(c.v.d) + ' a ' + Math.round(ilzLejos(c.v.z, IPX, IPZ))); c.v.z.discard(); global.histUsa(c.v.a, 'usa', 'lights_tablero', false); c.ok('lee la orden', ismHecho(c.v.a, 'lights_order')); ilzElige(c, c.v.a, 0); c.igual('saca los fusibles', SC.dato(c.v.a, 'lights'), 'off') }],
  [60, () => { c.igual('queda a oscuras', ilzCuenta(c, 'minecraft:light'), 0); ;['floodlight', 'floodlight_2', 'floodlight_3', 'floodlight_4', 'floodlight_5', 'floodlight_6', 'spotlight', 'spotlight_2'].forEach(k => { console.info('[SELFTEST] INFO luz propia de ' + k + ': ' + Block.getBlock('doomsday_decoration:' + k).defaultBlockState().getLightEmission()) }); c.igual('se lleva el cobre una vez', intConta(c.v.a, 'minecraft:copper_ingot'), 6); global.histUsa(c.v.a, 'usa', 'lights_fusibles', false) }],
  [5, () => { c.igual('no se cobra dos veces', intConta(c.v.a, 'minecraft:copper_ingot'), 6); c.v.pan = intConta(c.v.a, 'minecraft:bread'); SL.on = null; ismReinicia(); intDia(c.server, 10, 14000) }],
  [80, () => { c.igual('tras un reinicio sigue apagado', ilzCuenta(c, 'minecraft:light'), 0); c.igual('y no se plantan más reflectores', ilzCuenta(c, 'doomsday_decoration:floodlight'), 2); c.ok('la noche siguiente cierra la misión', ismHecho(c.v.a, 'lights_after')); c.igual('pan en la puerta, una vez', intConta(c.v.a, 'minecraft:bread') - c.v.pan, 4) }],
  [0, () => { c.v.b = intBot(c.server, 'ilzb', IPX + 12, IPY, IPZ - 8); c.v.b.setGameMode('creative'); ismOlvida(c, c.v.b) }],
  [40, () => { global.histUsa(c.v.b, 'usa', 'lights_tablero', false); c.ok('un segundo jugador todavía puede leer la orden', ismHecho(c.v.b, 'lights_order')); ilzElige(c, c.v.b, 1) }],
  [60, () => { c.igual('pero no vuelve a encender lo apagado', ilzCuenta(c, 'minecraft:light'), 0); ilzFin(c, ['ilza', 'ilzb']) }]
])
intSuite('lights_campo', c => [
  [0, () => { ilzPrepara(c, 'ilzc', true) }],
  [50, () => { intDia(c.server, 9, 13500) }],
  [40, () => {
    ilzElige(c, c.v.a, 1); c.igual('gira la luz', SC.dato(c.v.a, 'lights'), 'campo')
    var t = String(c.server.persistentData.getString('apoc_sec_lights')).split(';'); c.v.m = t[t.length - 1].split(',').map(Number); intPlataforma(c.server, c.v.m[0], IPY, c.v.m[1], 14)
    c.v.z = ilzZombi(c, IPX + Math.round((c.v.m[0] - IPX) * 0.4), IPZ + Math.round((c.v.m[1] - IPZ) * 0.4)); c.v.d = ilzLejos(c.v.z, c.v.m[0], c.v.m[1])
  }],
  [300, () => { c.ok('sigue encendida', ilzCuenta(c, 'minecraft:light') >= 5); c.ok('y se los lleva al campo', ilzLejos(c.v.z, c.v.m[0], c.v.m[1]) < c.v.d - 6, Math.round(c.v.d) + ' a ' + Math.round(ilzLejos(c.v.z, c.v.m[0], c.v.m[1]))); intDia(c.server, 11, 3000) }],
  [60, () => { c.igual('de día se apaga sola', ilzCuenta(c, 'minecraft:light'), 0); ilzFin(c, ['ilzc']) }]
])
intSuite('lights_sin_puesto', c => [
  [0, () => { ilzPrepara(c, 'ilzd', false); intDia(c.server, 9, 13500) }],
  [80, () => { c.igual('un mundo sin puesto no planta nada', ilzCuenta(c, 'doomsday_decoration:floodlight') + ilzCuenta(c, 'minecraft:light'), 0); c.ok('ni ofrece la misión', !ismHecho(c.v.a, 'lights_see')); c.ok('ni marca un lugar', global.histSitio(c.server, 'lights_tablero') == null); ilzFin(c, ['ilzd']) }]
])
