// priority: -11
// SÓ NO SERVIDOR DE TESTE. R1 Smoke Off Route 9 por todas sus salidas, sobre una casa y una parada de mentira.
function ismPrepara(c, quien) {
  ipCasa(c); ipLimpio(c); PS.fingeHorda = false
  c.v.hb = hwLee(c.server, 'b:parada')
  c.v.hl = global.histLugar; global.histLugar = (s, id) => id == 'parada' ? { x: IPX + 26, z: IPZ + 26, hay: true, zf: IPZ + 30 } : c.v.hl(s, id)
  PS.finge = q => q == 'casa' ? { id: 'casa', x: IPX, z: IPZ } : null
  c.v.lug = { odell: [PS.gente.odell.lugar], ruth: [PS.gente.ruth.lugar], dace: [PS.gente.dace.lugar] }; PS.gente.odell.lugar = []; PS.gente.dace.lugar = []; PS.gente.ruth.lugar = ['casa']
  // techo sobre la parada de mentira, para que haya dónde poner las camas
  c.server.runCommandSilent('fill ' + (IPX + 20) + ' ' + (IPY + 4) + ' ' + (IPZ + 20) + ' ' + (IPX + 32) + ' ' + (IPY + 4) + ' ' + (IPZ + 32) + ' oak_planks')
  c.server.runCommandSilent('fill ' + (IPX - 6) + ' ' + (IPY + 1) + ' ' + (IPZ - 6) + ' ' + (IPX + 6) + ' ' + (IPY + 1) + ' ' + (IPZ - 6) + ' glass_pane')
  intDia(c.server, 2, 2000)
  ismCero(c); c.v.a = intBot(c.server, quien, IPX + 14, IPY, IPZ - 10); ismOlvida(c, c.v.a)
}
function ismCero(c) { hwPD(c.server).remove('m'); delete HW.mem.m }
function ismOlvida(c, p) { var x = hwCtx(p); ['j:' + x.uuid, 'g:' + x.g].forEach(k => { hwPD(c.server).remove(k); delete HW.mem[k] }) }
// la historia puede haber puesto sus marcas en la parada de mentira: vuelve lo que había, para que la de verdad se busque después
function ismFin(c, nombres) { global.histLugar = c.v.hl; if (c.v.hb === '') hwPD(c.server).remove('b:parada'); else if (c.v.hb) hwGuarda(c.server, 'b:parada', c.v.hb); delete HW.base.parada; ipDevuelve(c); nombres.forEach(n => intSai(c.server, n)); ismCero(c) }
function ismHabla(c, p, id, agachado) { PS.habla(c.server, p, id, !!agachado); var v = PS.vivos[id]; if (v && v.habla) v.habla.t0 -= 100 }
// un reinicio: se olvida lo que estaba en memoria. Las dos juntas, porque cada ctx guarda la memoria con la que nació
function ismReinicia() { HW.mem = {}; HW.ctx = {} }
// le habla hasta que se cumpla el paso: con un personaje nuevo, primero sale lo que la historia tenga pendiente con esa persona
function ismHasta(p, id, paso) { for (var i = 0; i < 12 && !SC.hecho(p, paso); i++) { hwCtx(p).pregunto -= 5000; global.histUsa(p, 'habla', id, false) } }
function ismHecho(p, k) { return SC.hecho(p, k) }
// ningún paso abierto: ni para la historia ni en el libro de FTB Quests
function ismCerrada(c, p, cuando) {
  var l = ['smoke_ruth', 'smoke_splint', 'smoke_pick', 'smoke_walk', 'smoke_fix'], x = hwCtx(p), h = global.HIST.avance(x).h, d, t
  c.igual(cuando + ': la misión no queda abierta', l.filter(k => h[k] === undefined && !(global.HIST.pasos[k].alterna && h[global.HIST.pasos[k].alterna] !== undefined)).join(), '')
  HW.marcado[x.g || x.uuid] = -1; hwLibro(x); d = eqpLivro(x.g || x.uuid)
  c.igual(cuando + ': ni en el libro', l.filter(k => { t = HW.libro && HW.libro[k]; return !t || Number(d.getProgress(t)) < 1 }).join(), '')
}
function ismSinPremio(p) { return intConta(p, 'minecraft:white_wool') + intConta(p, 'minecraft:string') + intConta(p, 'legendarysurvivaloverhaul:bandage') == 0 }
function ismRuth(c) { return PS.dato(c.server, 'ruth') }
function ismCura(c, p) { ismHabla(c, p, 'ruth'); p.give(Item.of('legendarysurvivaloverhaul:plaster')); ismHabla(c, p, 'ruth') }
function ismElige(c, p, cual) { ismHabla(c, p, 'ruth'); hwCtx(p).pregunto -= 5000; ismHabla(c, p, 'ruth', cual == 1) }

intSuite('smoke_larkin', c => [
  [0, () => { ismPrepara(c, 'isma') }],
  [70, () => { c.ok('ve el humo', ismHecho(c.v.a, 'smoke_see')); c.igual('Ruth está herida', ipPose('ruth'), 'hurt') }],
  [5, () => { ismHabla(c, c.v.a, 'ruth'); c.ok('habla con Ruth', ismHecho(c.v.a, 'smoke_ruth')); ismHabla(c, c.v.a, 'ruth'); c.ok('sin férula no avanza', !ismHecho(c.v.a, 'smoke_splint')) }],
  [5, () => { c.v.a.give(Item.of('legendarysurvivaloverhaul:plaster')); ismHabla(c, c.v.a, 'ruth'); c.ok('entablillada', ismHecho(c.v.a, 'smoke_splint')); c.igual('se lleva la férula', intConta(c.v.a, 'legendarysurvivaloverhaul:plaster'), 0) }],
  [5, () => { ismElige(c, c.v.a, 0); c.igual('elige Larkin', SC.dato(c.v.a, 'smoke'), 'larkin') }],
  [40, () => { c.igual('Ruth va con el jugador', ismRuth(c).sigue, String(c.v.a.uuid)); intLeva(c.v.a, IPX + 26, IPY, IPZ + 26) }],
  // se corta a la mitad: el jugador sale y vuelve
  [30, () => { intSai(c.server, 'isma'); c.v.a = intBot(c.server, 'isma', IPX + 26, IPY, IPZ + 26) }],
  [500, () => {
    c.ok('llegan aunque el jugador se desconecte', ismHecho(c.v.a, 'smoke_walk'), JSON.stringify(ismRuth(c))); c.igual('viven ahí', ismRuth(c).l, 'hogar'); c.igual('Caleb también', PS.dato(c.server, 'caleb').l, 'hogar')
    var n = 0, x, z; for (x = 18; x <= 34; x++) for (z = 18; z <= 34; z++) if (String(c.level.getBlockState(new INT_BlockPos(IPX + x, IPY, IPZ + z)).getBlock().getId()) == 'minecraft:gray_bed') n++
    c.igual('dos camas a la vista', n, 4); c.ok('premio una vez', intConta(c.v.a, 'minecraft:white_wool') == 6, intConta(c.v.a, 'minecraft:white_wool'))
  }],
  [0, () => { intDia(c.server, 3, 15000) }],
  // cada uno se acuesta cuando tiene sueño, no a la misma hora: se mira un minuto y pico, y cada uno tiene que haber estado acostado en una cama
  [20, () => {
    c.v.dur = c.v.dur || {}; c.v.nd = (c.v.nd || 0) + 1
    ;['ruth', 'caleb'].forEach(k => { var v = PS.vivos[k], x, z, n = 0; if (!v || ipPose(k) != 'sleep') return; for (x = -1; x <= 1; x++) for (z = -1; z <= 1; z++) if (String(c.level.getBlockState(new INT_BlockPos(Math.floor(v.e.x) + x, Math.floor(v.e.y), Math.floor(v.e.z) + z)).getBlock().getId()) == 'minecraft:gray_bed') n++; if (n) c.v.dur[k] = c.v.nd })
    // cada cambio, con el segundo: si falla, se ve qué hizo cada uno
    c.v.tr = c.v.tr || { ruth: [], caleb: [] }; ['ruth', 'caleb'].forEach(k => { var y = CU.de(k), l = c.v.tr[k], h = (y && y.plan ? y.plan.a.id + (y.plan.llego ? '' : ' (va)') + ' ' + y.plan.s.id : '-') + ' ' + ipPose(k); if (c.v.trU != undefined && c.v.trU[k] == h) return; c.v.trU = c.v.trU || {}; c.v.trU[k] = h; l.push(c.v.nd + 's ' + (y ? Number(y.n.sueno).toFixed(2) : '?') + ' ' + h) })
    if (!(c.v.dur.ruth && c.v.dur.caleb) && c.v.nd < 75) { c.passos.splice(c.i + 1, 0, c.passos[c.i]); return }
    c.ok('duermen en sus camas', !!c.v.dur.ruth && !!c.v.dur.caleb, JSON.stringify(c.v.dur) + ' ' + ['ruth', 'caleb'].map(k => { var v = PS.vivos[k], y = CU.de(k); return k + ' ' + ipPose(k) + ' en ' + (v ? [v.e.x, v.e.y, v.e.z].map(n => Number(n).toFixed(1)).join(',') : '-') + ' ' + (y ? 'sueño ' + Number(y.n.sueno).toFixed(2) + ' casa ' + !!(y.casa && y.casa.fin) + ' hace ' + (y.plan ? y.plan.a.id : '-') : 'sin mente') + ' [' + c.v.tr[k].slice(-12).join(' > ') + ']' }).join(' | '))
  }],
  [0, () => { ismFin(c, ['isma']) }]
])
intSuite('smoke_casa', c => [
  [0, () => { ismPrepara(c, 'ismb') }],
  [70, () => { ismCura(c, c.v.a) }],
  [5, () => { ismElige(c, c.v.a, 1); c.igual('elige la casa', SC.dato(c.v.a, 'smoke'), 'casa'); ismHabla(c, c.v.a, 'ruth'); c.ok('sin tablas no', !ismHecho(c.v.a, 'smoke_fix')); c.v.a.give(Item.of('minecraft:oak_planks', 7)); c.v.a.give(Item.of('minecraft:birch_planks', 6)); ismHabla(c, c.v.a, 'ruth') }],
  [40, () => {
    c.ok('casa asegurada, con maderas mezcladas', ismHecho(c.v.a, 'smoke_fix')); c.igual('usa doce tablas', intConta(c.v.a, 'minecraft:oak_planks') + intConta(c.v.a, 'minecraft:birch_planks'), 1)
    var n = 0, x; for (x = -6; x <= 6; x++) if (String(c.level.getBlockState(new INT_BlockPos(IPX + x, IPY + 1, IPZ - 6)).getBlock().getId()) == 'just_barricades:spruce_barricade') n++
    c.igual('ventanas con barricada', n, 8); c.ok('Ruth se queda', ismRuth(c).l == 'casa' && !ismRuth(c).sigue && !ismRuth(c).herida)
  }],
  // un segundo jugador, solo, encuentra la casa ya cerrada
  [0, () => { c.v.b = intBot(c.server, 'ismc', IPX + 10, IPY, IPZ - 12); ismOlvida(c, c.v.b) }],
  [40, () => { ismHabla(c, c.v.b, 'ruth'); c.ok('el segundo jugador puede hablar con ella', ismHecho(c.v.b, 'smoke_ruth')); c.igual('una sola Ruth', ipCuerpos(c, 'ruth').length, 1) }],
  [0, () => { ismFin(c, ['ismb', 'ismc']) }]
])
intSuite('smoke_abandono', c => [
  [0, () => { ismPrepara(c, 'ismd') }],
  [70, () => { ismCura(c, c.v.a); ismElige(c, c.v.a, 0) }],
  [40, () => { c.ok('salen', !!ismRuth(c).sigue); intDia(c.server, 6, 2000) }],
  [60, () => { c.ok('a los tres días vuelven a su casa', !ismRuth(c).sigue && ismRuth(c).l == 'casa', JSON.stringify(ismRuth(c))); c.ok('vivos los dos', !ismRuth(c).m && !PS.dato(c.server, 'caleb').m); ismHabla(c, c.v.a, 'ruth') }],
  [40, () => { c.ok('y se puede retomar', !!ismRuth(c).sigue) ; c.v.golpe = ipMata(c, 'ruth', c.v.a) }],
  [30, () => { c.ok('Ruth muere', !!ismRuth(c).m, c.v.golpe); ismHabla(c, c.v.a, 'caleb'); intLeva(c.v.a, IPX + 26, IPY, IPZ + 26) }],
  [400, () => { c.igual('Caleb llega solo a Larkin', PS.dato(c.server, 'caleb').l, 'hogar'); c.ok('sin premio por Ruth', ismSinPremio(c.v.a)); ismCerrada(c, c.v.a, 'muerta en el camino'); ismFin(c, ['ismd']) }],
  // nadie fue nunca
  [20, () => { ismPrepara(c, 'isme'); intLeva(c.v.a, IPX + 600, IPY + 20, IPZ); intDia(c.server, 28, 2000) }],
  [60, () => { c.ok('el día 28 ya no están, y no murió nadie', ismRuth(c).ida == 1 && ismRuth(c).por == 'se fueron'); c.ok('no se ofrece', !PS.hay(c.server, 'ruth')); c.ok('ni aparece en el libro', !ismHecho(c.v.a, 'smoke_see') && !ismHecho(c.v.a, 'smoke_ruth')); intDia(c.server, 1, 2000); ismFin(c, ['isme']) }],
  // vio el humo y no fue nunca
  [20, () => { ismPrepara(c, 'isme2') }],
  [70, () => { c.ok('ve el humo', ismHecho(c.v.a, 'smoke_see')); c.ok('y no le habló', !ismHecho(c.v.a, 'smoke_ruth')); intLeva(c.v.a, IPX + 600, IPY + 20, IPZ); intDia(c.server, 28, 2000) }],
  [120, () => { c.ok('se fueron, y no murió nadie', ismRuth(c).ida == 1 && global.HIST.cumple(hwCtx(c.v.a), { vivo: 'ruth' })); ismCerrada(c, c.v.a, 'se fueron'); c.ok('sin premio', ismSinPremio(c.v.a)); intDia(c.server, 1, 2000); ismFin(c, ['isme2']) }]
])
// Ruth muere antes de que el jugador decida: habló con ella una vez y nada más
intSuite('smoke_muere_antes', c => [
  [0, () => { ismPrepara(c, 'ismf') }],
  [70, () => { ismHabla(c, c.v.a, 'ruth'); c.ok('habla con Ruth', ismHecho(c.v.a, 'smoke_ruth')); c.ok('y no decidió', !ismHecho(c.v.a, 'smoke_pick')); c.v.golpe = ipMata(c, 'ruth', c.v.a) }],
  [100, () => { c.ok('Ruth muere', !!ismRuth(c).m, c.v.golpe); ismCerrada(c, c.v.a, 'muerta antes'); c.ok('sin premio', ismSinPremio(c.v.a)); ismFin(c, ['ismf']) }]
])
