// priority: -10
// SÓ NO SERVIDOR DE TESTE. Personas: aparecen una sola vez, rutina, charla, miedo, muerte, seguir a alguien y guardado.
// sobre el punto de inicio, muy alto: terreno ya generado. La horda se finge, para no despertar a la de verdad
var IPX = 40, IPY = 230, IPZ = 40
function ipCuerpos(c, id) { return intPerto(c.level, IPX, IPY, IPZ, 60).filter(e => String(e.persistentData.getString('apoc_persona')) == id) }
function ipPose(id) { var v = PS.vivos[id]; return v ? String(v.e.persistentData.getString('apoc_pose')) : '-' }
function ipLimpio(c) { Object.keys(PS.vivos).forEach(k => PS.quita(c.server, k)); PS.d = {}; PS.suelo = {}; PS.avisos = {}; intLimpa(c.level, IPX, IPY, IPZ, 60) }
function ipFinge(c) {
  // tres lugares de mentira: una casa con techo, una vereda y uno que existe en la lista pero no tiene piso
  var L = { casa: [IPX, IPZ], calle: [IPX + 20, IPZ], vacio: [IPX + 400, IPZ + 400] }
  // esta suite mira la rutina simple, la de quien no tiene mente. Las que la tienen, en zz_int_c0_vidas.js
  global.CUERPO.apagado = true
  PS.finge = q => L[q] ? { id: q, x: L[q][0], z: L[q][1] } : null
  c.v.lug = {}; ['odell', 'ruth', 'dace'].forEach(k => { c.v.lug[k] = [PS.gente[k].lugar, PS.gente[k].recorre] })
  PS.gente.odell.lugar = ['casa']; PS.gente.ruth.lugar = ['noexiste', 'casa']; PS.gente.dace.lugar = ['calle']
}
function ipDevuelve(c) { PS.finge = null; global.CUERPO.apagado = false; delete PS.fingeHorda; Object.keys(c.v.lug).forEach(k => { PS.gente[k].lugar = c.v.lug[k][0] }); ipLimpio(c); intSai(c.server, 'ipana'); intSai(c.server, 'ipbeto') }
function ipCasa(c) {
  var r = t => c.server.runCommandSilent(t), y, a = (IPX - 48) + ' ', b = ' ' + (IPZ - 48) + ' ' + (IPX + 48) + ' ', z = ' ' + (IPZ + 48)
  // un `fill` admite 32768 bloques: de a tres capas. Con uno solo no limpiaba nada y quedaban cosas de la suite anterior
  r('forceload add ' + a + (IPZ - 48) + ' ' + (IPX + 48) + z); for (y = 0; y < 12; y += 3) r('fill ' + a + (IPY + y) + b + (IPY + y + 2) + z + ' air'); r('fill ' + a + (IPY - 1) + b + (IPY - 1) + z + ' stone')
  r('fill ' + (IPX - 6) + ' ' + (IPY + 4) + ' ' + (IPZ - 6) + ' ' + (IPX + 6) + ' ' + (IPY + 4) + ' ' + (IPZ + 6) + ' oak_planks')
  r('setblock ' + (IPX - 3) + ' ' + IPY + ' ' + (IPZ + 3) + ' red_bed[part=foot,facing=south]'); r('setblock ' + (IPX - 3) + ' ' + IPY + ' ' + (IPZ + 4) + ' red_bed[part=head,facing=south]')
  r('gamerule doMobSpawning false')
}
intSuite('personas', c => [
  [0, () => { ipCasa(c); intDia(c.server, 1, 3000) }],
  [40, () => { ipLimpio(c); ipFinge(c); c.v.a = intBot(c.server, 'ipana', IPX + 14, IPY, IPZ + 14); PS.mide = { n: 0, t: 0, max: 0 } }],
  [60, () => {
    ;['odell', 'ruth', 'caleb', 'dace'].forEach(k => c.igual('hay un solo cuerpo de ' + k, ipCuerpos(c, k).length, 1))
    c.igual('Ruth, con el primer lugar inexistente, va al segundo', PS.dato(c.server, 'ruth').l, 'casa')
    var e = PS.vivos.odell.e, i = e.getCustomName().getStyle().getInsertion()
    c.ok('el nombre dice quién es', String(i).indexOf('persona:odell:') == 0, i); c.igual('y se lee', e.getCustomName().getString(), 'Odell Pruitt')
    c.ok('Odell bajo techo', !c.level.canSeeSky(e.blockPosition()), e.blockPosition()); c.igual('Ruth, herida', ipPose('ruth'), 'hurt')
    c.igual('no quedan costumbres de comerciante en Odell', e.goalSelector.getAvailableGoals().size(), 2)
  }],
  // la gente de pie no asusta a nadie; un zombi cualquiera, sí
  [0, () => { var e = PS.vivos.dace.e, r = 'execute in minecraft:overworld run summon minecraft:zombie ' + (e.x + 2) + ' ' + e.y + ' ' + e.z + ' '; c.server.runCommandSilent(r + '{NoAI:1b,Silent:1b,Tags:["apoc_standing"]}') }],
  [60, () => {
    var v = PS.vivos.dace, e = v.e; c.igual('hay una persona de pie al lado', intPerto(c.level, e.x, e.y, e.z, 12).filter(o => o.getTags().contains('apoc_standing')).length, 1)
    c.igual('Dace no la toma por enemiga', psMonstruo(e, 10), null); c.igual('una sola meta de huir', e.goalSelector.getAvailableGoals().size(), 3)
    c.server.runCommandSilent('execute in minecraft:overworld run summon minecraft:zombie ' + (e.x + 3) + ' ' + e.y + ' ' + e.z + ' {NoAI:1b,Silent:1b,Tags:["ip_malo"]}')
  }],
  [5, () => { var e = PS.vivos.dace.e; c.ok('del zombi común sí huye', psMonstruo(e, 10) != null); c.v.dl = intPerto(c.level, e.x, e.y, e.z, 16).filter(o => o.getTags().contains('ip_malo'))[0]; c.v.d0 = c.v.dl ? Number(e.distanceToEntitySqr(c.v.dl)) : -1 }],
  [60, () => { var e = PS.vivos.dace.e; c.ok('y se aleja', c.v.dl && Number(e.distanceToEntitySqr(c.v.dl)) > c.v.d0, c.v.d0 + ' -> ' + (c.v.dl ? Number(e.distanceToEntitySqr(c.v.dl)) : '-')); intPerto(c.level, IPX, IPY, IPZ, 60).forEach(o => { if (o.isMonster()) o.discard() }) }],
  [5, () => { PS.habla(c.server, c.v.a, 'odell', false); c.igual('cuenta la charla', PS.dato(c.server, 'odell').p[String(c.v.a.uuid)].n, 1) }],
  [10, () => { c.igual('Odell atiende', ipPose('odell'), 'talk'); PS.habla(c.server, c.v.a, 'dace', false); c.ok('lo primero de Dace queda dicho', PS.dato(c.server, 'dace').p[String(c.v.a.uuid)].v['apocalypse.side.dace.first1'] !== undefined) }],
  [0, () => { intDia(c.server, 1, 15000) }],
  [400, () => { c.ok('de noche alguien usa la cama', ['odell', 'caleb'].some(k => ipPose(k) == 'sleep'), ipPose('odell') + ' ' + ipPose('caleb')); c.ok('una cama, una persona', ['odell', 'caleb'].filter(k => PS.dato(c.server, k).cama).length == 1) }],
  [0, () => { intDia(c.server, 1, 3000); PS.fingeHorda = true }],
  [260, () => { c.igual('noche de horda: Odell se esconde', ipPose('odell'), 'hide'); c.ok('Dace no se deja ver, o ya no elige lugar', PS.donde(c.server, PS.gente.dace) == null); PS.fingeHorda = false }],
  // un guardado con cuerpos en el mundo no los duplica
  [20, () => { var e = c.level.createEntity('minecraft:wandering_trader'); e.setPos(IPX, IPY, IPZ - 10); e.persistentData.putString('apoc_persona', 'odell'); e.spawn() }],
  [5, () => { c.igual('un cuerpo viejo no entra', ipCuerpos(c, 'odell').length, 1) }],
  // los que la historia necesita no mueren; los otros sí, y el primer golpe de un jugador es un aviso
  [0, () => { PS.vivos.odell.e.attack(c.v.a.damageSources().playerAttack(c.v.a), 50); PS.vivos.dace.e.attack(c.v.a.damageSources().playerAttack(c.v.a), 50) }],
  [15, () => { c.ok('Odell sigue', PS.vivos.odell && PS.vivos.odell.e.isAlive()); c.ok('Dace avisa antes', PS.vivos.dace && PS.vivos.dace.e.isAlive()); c.v.dz = PS.vivos.dace.e; c.v.dz.attack(c.v.a.damageSources().playerAttack(c.v.a), 50) }],
  [40, () => { c.ok('Dace muere de verdad', PS.dato(c.server, 'dace').m > 0); c.igual('queda quién fue', PS.dato(c.server, 'dace').por, 'jugador'); c.igual('ya no se cuenta con él', PS.hay(c.server, 'dace'), false); c.igual('deja lo suyo', intItensNoChao(c.level, IPX, IPY, IPZ, 40)['minecraft:iron_nugget'], 1) }],
  [60, () => { c.igual('y no vuelve', ipCuerpos(c, 'dace').length, 0) }],
  // seguir y quedarse a vivir
  [0, () => { PS.sigue(c.server, 'ruth', c.v.a); intLeva(c.v.a, IPX + 24, IPY, IPZ + 20) }],
  [300, () => { var v = PS.vivos.ruth; c.ok('Ruth llega con el jugador', v && Math.sqrt(Number(v.e.distanceToEntitySqr(c.v.a))) < 7, v ? Math.sqrt(Number(v.e.distanceToEntitySqr(c.v.a))) : 'sin cuerpo'); delete PS.dato(c.server, 'ruth').herida; PS.vive(c.server, 'ruth', IPX + 24, IPY, IPZ + 20) }],
  [40, () => { c.igual('vive donde quedó', PS.dato(c.server, 'ruth').l, 'hogar'); PS.guarda(c.server); c.v.txt = String(c.server.persistentData.getString('apoc_personas')); PS.d = null; c.igual('se guarda entero', JSON.stringify(PS.dato(c.server, 'ruth').hogar), JSON.stringify([IPX + 24, IPY, IPZ + 20])); c.ok('y el muerto sigue muerto', PS.dato(c.server, 'dace').m > 0) }],
  // lejos no hay cuerpos; al volver, uno de cada uno. Dos jugadores no duplican
  [0, () => { c.v.b = intBot(c.server, 'ipbeto', IPX + 10, IPY, IPZ - 12); intLeva(c.v.a, IPX + 600, IPY + 40, IPZ) }],
  [60, () => { c.igual('con dos jugadores, un Odell', ipCuerpos(c, 'odell').length, 1); intLeva(c.v.b, IPX + 620, IPY + 40, IPZ) }],
  [80, () => { c.igual('sin nadie cerca no hay cuerpos', Object.keys(PS.vivos).length, 0) }],
  [0, () => { var m = PS.mide; PS.mide = null; c.ok('cuesta poco por tick', m.t / m.n < 800, Math.round(m.t / m.n) + ' us de media, ' + Math.round(m.max) + ' de máximo, ' + m.n + ' ticks'); ipDevuelve(c) }]
])
// Eli murió el día 0 a 75 bloques de alguien que no lo conocía, y Toby contestaba de espaldas. Con un infectado y un cuerpo de verdad
// Un golpe que mata, sin que lo dé un jugador. Devuelve todo lo que puede hacer que no entre: así la falla dice sola por qué
function ipMata(c, id, p) {
  var v = PS.vivos[id], e, o; if (!v) return 'sin cuerpo'
  e = v.e; e.setInvulnerable(false); e.invulnerableTime = 0
  o = { removido: !!e.isRemoved(), vivo: !!e.isAlive(), vida: Number(e.getHealth()), testigo: psTestigo(c.server, e, id), conoce: PS.conoce(c.server, p, id), ve: !!p.hasLineOfSight(e), lejos: Math.round(Math.sqrt(Number(p.distanceToEntitySqr(e)))), mira: !!p.isSpectator(), en: [e.x, e.y, e.z].map(n => Number(n).toFixed(1)).join(','), cuerpos: ipCuerpos(c, id).length, pose: ipPose(id) }
  o.entra = !!e.attack(p.damageSources().generic(), 90); o.queda = Number(e.getHealth()); o.m = PS.dato(c.server, id).m || 0
  return JSON.stringify(o)
}
function ipPegaZumbi(c) { var e = PS.vivos.dace.e, z = c.level.createEntity('minecraft:zombie'); z.setPos(e.x + 1, e.y, e.z); e.invulnerableTime = 0; e.attack(z.damageSources().mobAttack(z), 90) }
function ipDeFrente(e, p) { var g = Math.atan2(Number(p.z) - Number(e.z), Number(p.x) - Number(e.x)) * 57.29578 - 90; return [Number(e.getYaw()), Number(e.getYHeadRot())].map(y => { var d = Math.abs((g - y) % 360); return Math.round(d > 180 ? 360 - d : d) }) }
intSuite('personas_a_salvo', c => [
  [0, () => { ipCasa(c); intDia(c.server, 1, 3000) }],
  [40, () => { ipLimpio(c); ipFinge(c); c.v.a = intBot(c.server, 'ipana', IPX + 14, IPY, IPZ + 14) }],
  [60, () => { c.ok('Dace está', !!PS.vivos.dace); intLeva(c.v.a, IPX + 95, IPY, IPZ) }],
  [5, () => { var v = PS.vivos.dace, d = Math.sqrt(Number(v.e.distanceToEntitySqr(c.v.a))); c.ok('el jugador está a más de 60 bloques', d > 60 && d < 100, d); c.v.vida = Number(v.e.getHealth()); ipPegaZumbi(c) }],
  [30, () => { var v = PS.vivos.dace; c.ok('lejos, un infectado no lo mata', !!v && v.e.isAlive() && !PS.dato(c.server, 'dace').m); if (v) c.igual('ni lo lastima', Number(v.e.getHealth()), c.v.vida) }],
  // de espaldas: primero gira, después contesta, y se queda mirando
  [0, () => { var e = PS.vivos.odell.e; PS.vivos.odell.habla = null; intLeva(c.v.a, Number(e.x), Number(e.y), Number(e.z) - 3) }],
  [3, () => { var e = PS.vivos.odell.e, u = String(c.v.a.uuid), p = PS.dato(c.server, 'odell').p; e.getNavigation().stop(); psGiro(e, 0); c.v.n = p && p[u] ? p[u].n : 0; PS.llama(c.server, c.v.a, 'odell', false); p = PS.dato(c.server, 'odell').p; c.igual('de espaldas todavía no contesta', p && p[u] ? p[u].n : 0, c.v.n) }],
  [14, () => { var g = ipDeFrente(PS.vivos.odell.e, c.v.a); c.igual('ya contestó', PS.dato(c.server, 'odell').p[String(c.v.a.uuid)].n, c.v.n + 1); c.ok('de frente', g[0] < 15 && g[1] < 15, g.join(' y ')) }],
  [70, () => { var g = ipDeFrente(PS.vivos.odell.e, c.v.a); c.ok('y sigue mirándolo', g[0] < 15 && g[1] < 15, g.join(' y ')) }],
  // con alguien cerca que lo ve, el peligro es el de siempre
  [0, () => { var e = PS.vivos.dace.e; intLeva(c.v.a, Number(e.x) + 4, Number(e.y), Number(e.z)) }],
  [5, () => { ipPegaZumbi(c) }],
  [40, () => { c.ok('cerca y a la vista, muere', PS.dato(c.server, 'dace').m > 0); c.igual('por los infectados', PS.dato(c.server, 'dace').por, 'muertos'); ipDevuelve(c) }]
])
// En el mundo de verdad de esta semilla: dónde cae cada persona. Ninguna en un punto vacío
intSuite('personas_mundo', c => {
  var pasos = [[0, () => { c.v.t = 0; PS.finge = null; PS.d = {}; intDia(c.server, 1, 3000); c.v.p = intBot(c.server, 'ipmira', 0, 200, 0); c.v.p.setGameMode('spectator') }]], i
  for (i = 0; i < 40; i++) pasos.push([60, () => { if (typeof VD != 'undefined' && VD.r && VD.fase == 'listo') c.espera = 0; else c.v.t++ }])
  pasos.push([20, () => { c.ok('el valle está listo', typeof VD != 'undefined' && !!VD.r, c.v.t + ' esperas') }])
  PS.orden.forEach(id => {
    var d = PS.gente[id]; if (d.con || !(d.lugar || []).length) return        // los de un encuentro no tienen lugar fijo
    pasos.push([5, () => {
      var l = PS.lugares(c.server, d); c.ok(id + ': este mundo le da un lugar', l.length > 0, l.map(o => o.id + ' ' + o.x + ',' + o.z).join(' | ')); c.v[id] = l
      if (l.length) { c.server.runCommandSilent('forceload add ' + (l[0].x - 32) + ' ' + (l[0].z - 32) + ' ' + (l[0].x + 32) + ' ' + (l[0].z + 32)); c.v.l = l[0] }
    }])
    pasos.push([200, () => {
      var l = c.v[id][0], q, b; if (!l) return
      q = PS.piso(c.level, l.x, l.z, d.aire ? 20 : 26, !d.aire) || PS.piso(c.level, l.x, l.z, 26, false)
      c.ok(id + ': hay piso en ' + l.id, !!q, q ? q.x + ' ' + q.y + ' ' + q.z + ', a ' + Math.round(Math.sqrt(Math.pow(q.x - l.x, 2) + Math.pow(q.z - l.z, 2))) + ' bloques, sobre ' + c.level.getBlockState(new INT_BlockPos(q.x, q.y - 1, q.z)).getBlock().getId() + (c.level.canSeeSky(new INT_BlockPos(q.x, q.y + 1, q.z)) ? ', al aire' : ', con techo') : 'nada')
      c.server.runCommandSilent('forceload remove all')
    }])
  })
  // cada misión: o este mundo le confirma un lugar con edificio, o no se ofrece
  pasos.push([5, () => {
    var v = VD.r; Object.keys(global.HIST.lugares).forEach(k => {
      var l = global.HIST.lugares[k], o; if (!l.sec && !l.persona) return
      o = global.histLugar(c.server, k); c.ok('lugar ' + k + ': ' + (o ? 'está en el mundo' : 'no está, y la misión no se ofrece'), !o || (l.persona ? true : v.lugares.some(q => q.x == o.x && q.z == o.z && vlHay(q))), o ? o.x + ' ' + o.z : 'null')
    })
    JsonIO.write('local/valle.json', { pueblos: v.pueblos, menores: v.menores, caminos: v.caminos.map(q => ({ t: q.t, p: q.p })), lugares: v.lugares.map(q => ({ id: q.id, q: q.q, x: q.x, z: q.z, hay: vlHay(q) ? 1 : 0 })), larkin: v.larkin ? v.larkin.m : [] })
  }])
  // los encuentros encuentran dónde ponerse sobre la ruta de verdad
  pasos.push([0, () => { c.v.en = 0; c.v.pr = 0 }])
  for (i = 1; i <= 6; i++) (function (k) {
    pasos.push([0, () => { var r = VD.r.caminos.filter(q => q.t == 0), q = r[k % r.length].p, m = q[Math.floor(q.length * k / 7)]; c.v.r = m; c.server.runCommandSilent('forceload remove all'); c.server.runCommandSilent('forceload add ' + (m[0] - 96) + ' ' + (m[1] - 96) + ' ' + (m[0] + 96) + ' ' + (m[1] + 96)) }])
    pasos.push([240, () => { var m = c.v.r, o = EN.punto(c.server, { x: m[0], z: m[1] }, 48, 76); c.v.pr++; if (o) { c.v.en++; if (Math.abs(Number(c.level.getHeight(PS_Alto.MOTION_BLOCKING_NO_LEAVES, o.x, o.z)) - o.y) > 1) c.ok('encuentro al nivel del suelo', false, o.x + ' ' + o.y + ' ' + o.z) } }])
  })(i)
  pasos.push([5, () => { c.ok('un encuentro tiene sitio en la ruta', c.v.en >= 2, c.v.en + ' de ' + c.v.pr); c.server.runCommandSilent('forceload remove all'); intSai(c.server, 'ipmira') }])
  return pasos
})
