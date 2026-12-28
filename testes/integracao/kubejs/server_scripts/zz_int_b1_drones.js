// priority: -21
// SÓ NO SERVIDOR DE TESTE. A2 Joan and the Drones: el War Drone de verdad, quieto y sin daño; clic real, batería, susto, valija, reinicio y dos jugadores.
function jnVivos(c) { return intPerto(c.level, IPX, IPY + 10, IPZ, 90).filter(e => String(e.type) == 'minecraft:wither') }
function jnBorra(c) { [1, 2, 3].forEach(i => global.JOAN.borra(i)); jnVivos(c).forEach(e => e.discard()); global.JOAN.D = null; global.JOAN.MAL = {}; c.server.persistentData.remove('apoc_sec_drones') }
function jnToca(c, p, veces) { for (var k = 0; k < veces; k++) c.server.scheduleInTicks(1 + k * 14, () => { var v = global.JOAN.V[1]; if (v) { intLeva(p, Number(v.e.x) + 1.5, IPY, Number(v.e.z)); p.interactOn(v.e, PS_Mano) } }) }
function jnBusca(c, x, y, z) { return String(c.level.getBlock(Math.floor(x), Math.floor(y), Math.floor(z)).id) }

intSuite('drones_noche', c => [
  [0, () => { irPrepara(c, 'jnaa'); jnBorra(c); global.JOAN.finge = i => i == 1 ? { x: IPX, z: IPZ } : null; c.server.runCommandSilent('difficulty normal') }],
  [60, () => { c.igual('antes del dron de la historia, ninguno', jnVivos(c).length, 0); inHaz(c.v.a, 'a4_dron') }],
  [120, () => {
    c.igual('uno solo', jnVivos(c).length, 1); var e = global.JOAN.V[1].e; c.ok('lo ve', ismHecho(c.v.a, 'joan_see')); c.ok('sin inteligencia', e.isNoAi()); c.v.vida = Number(e.getHealth())
    c.ok('vuela alto', Number(e.y) > IPY + 12, e.y); c.v.x = [Number(e.x), Number(e.z)]; e.attack(c.v.a.damageSources().playerAttack(c.v.a), 500); c.igual('los golpes no le hacen nada', Number(e.getHealth()), c.v.vida)
    inHaz(c.v.a, 'joan_ask'); var d = global.JOAN.datos(c.server)[1]; c.igual('batería al lado', jnBusca(c, d.c[0], d.c[1], d.c[2]), global.JOAN.BATERIA); c.v.d = JSON.stringify(d)
  }],
  [60, () => { var e = global.JOAN.V[1].e; c.ok('se movió', Math.abs(Number(e.x) - c.v.x[0]) + Math.abs(Number(e.z) - c.v.x[1]) > 3); c.ok('no ataca a nadie', Number(c.v.a.getHealth()) == Number(c.v.a.getMaxHealth())); intDia(c.server, 5, 14000) }],
  [500, () => { var v = global.JOAN.V[1]; c.igual('de noche se posa', v.est + ' ' + v.llego, 'posado true'); c.igual('apagado', Number(v.e.getInvulnerableTicks()), 220) }],
  [200, () => { c.igual('sigue apagado: sin inteligencia la cuenta no baja, así que tampoco explota', Number(global.JOAN.V[1].e.getInvulnerableTicks()), 220); jnToca(c, c.v.a, 1) }],
  [40, () => { c.ok('el clic real lo espanta mientras carga', global.JOAN.V[1].est != 'posado', global.JOAN.V[1].est); intDia(c.server, 6, 14000) }],
  [600, () => { var d = global.JOAN.datos(c.server)[1]; c.igual('a la noche siguiente vuelve', global.JOAN.V[1].est, 'posado'); c.ok('corta la batería', global.JOAN.corta(c.server, c.v.a, d.c[0], d.c[1], d.c[2])); global.JOAN.D = null; global.JOAN.V = {}; ismReinicia() }],
  [120, () => { c.igual('tras un reinicio, uno solo', jnVivos(c).length, 1); c.igual('la batería sigue cortada', global.JOAN.cortado(c.server, global.JOAN.datos(c.server)[1]), true) }],
  [400, () => { jnToca(c, c.v.a, 4) }],
  [120, () => {
    c.igual('desarmado', jnVivos(c).length, 0); c.ok('tiene la lista', ismHecho(c.v.a, 'joan_harbor')); c.igual('el premio, una vez', intConta(c.v.a, 'create:electron_tube'), 4); c.igual('sin estrella del jefe', intConta(c.v.a, 'minecraft:nether_star'), 0)
    var r = global.JOAN.datos(c.server)[1].r; c.igual('quedan los restos', jnBusca(c, r[0], r[1], r[2]), 'apocalypse:wreck_part'); c.v.b = intBot(c.server, 'jnab', IPX, IPY, IPZ + 4); ismOlvida(c, c.v.b); inHaz(c.v.b, 'a4_dron'); inHaz(c.v.b, 'joan_see'); inHaz(c.v.b, 'joan_ask')
  }],
  [100, () => { c.ok('el segundo jugador la lee en los restos', ismHecho(c.v.b, 'joan_harbor')); c.igual('y no vuelve a salir', jnVivos(c).length, 0); jnBorra(c); global.JOAN.finge = null; irFin(c, ['jnaa', 'jnab']) }]
])
intSuite('drones_valija', c => [
  [0, () => { irPrepara(c, 'jnba'); jnBorra(c); global.JOAN.finge = i => i == 1 ? { x: IPX, z: IPZ } : null; inHaz(c.v.a, 'a4_dron'); inHaz(c.v.a, 'joan_ask') }],
  [120, () => { c.v.p = [IPX + 12, IPY, IPZ + 12]; c.server.runCommandSilent('setblock ' + c.v.p.join(' ') + ' doomsday_decoration:greenluggage'); c.ok('la valija lo llama', global.JOAN.valija(c.server, c.v.p[0], c.v.p[1], c.v.p[2]) != null) }],
  [750, () => { c.igual('nadie lo tocó: quemó la valija', jnBusca(c, c.v.p[0], c.v.p[1], c.v.p[2]), 'minecraft:air'); c.server.runCommandSilent('setblock ' + c.v.p.join(' ') + ' doomsday_decoration:greenluggage'); global.JOAN.V[1].est = 'vuela'; global.JOAN.valija(c.server, c.v.p[0], c.v.p[1], c.v.p[2]); c.v.n = 0 }],
  [300, () => { c.ok('bajó', global.JOAN.V[1] && global.JOAN.V[1].llego, global.JOAN.V[1] && global.JOAN.V[1].est); jnToca(c, c.v.a, 4) }],
  [120, () => { c.ok('a tiempo', ismHecho(c.v.a, 'joan_harbor')); c.igual('la valija queda', jnBusca(c, c.v.p[0], c.v.p[1], c.v.p[2]).split(':')[0] != 'minecraft', true); c.igual('ninguno en el cielo', jnVivos(c).length, 0); jnBorra(c); global.JOAN.finge = null; irFin(c, ['jnba']) }]
])
