// Quebrar e desmontar móveis (server_scripts/desarme.js) sem o jogo: mundo mínimo com blocos, jogador e relógio.
// Usa registro.js (saque por lugar) e ruina_moveis.js; enquanto não estão no pack, as provas são puladas.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const D = path.join(__dirname, '../../pack/kubejs'), S = path.join(D, 'server_scripts'), LE = f => fs.readFileSync(f, 'utf8')
const ARQ = [path.join(D, 'startup_scripts/ruina_moveis.js'), path.join(S, 'registro_datos.js'), path.join(S, 'desarme_datos.js'), path.join(S, 'desarme.js'), path.join(S, 'registro.js')]
const falta = ARQ.filter(f => !fs.existsSync(f)).map(f => path.basename(f))
// mundo mínimo: bloques en un mapa, jugador, reloj y objetos que caen
function mundo(op = {}) {
  const ev = { clic: {}, rompe: {} }, g = {}, reloj = [], caidos = [], ruidos = [], pasos = [], blocos = {}, datos = {}
  const comp = o => ({ contains: k => k in o, getString: k => o[k] || '', putString: (k, v) => { o[k] = v }, putBoolean: (k, v) => { o[k] = v }, getInt: k => o[k] || 0, getBoolean: k => !!o[k], remove: k => { delete o[k] }, getCompound: k => comp(o[k] || {}), put: (k, v) => { o[k] = v.o || v }, getList: () => [], o })
  const esc = new Proxy({}, { get: (t, k) => k === 'then' ? undefined : typeof k === 'symbol' ? undefined : (...a) => esc })
  const G = { EAT: 'bajo', CONTAINER_OPEN: 'medio', BLOCK_DESTROY: 'alto' }
  const c = { global: g, console, Math: Object.create(Math), Text: { translate: k => ({ k, gray() { return this }, red() { return this }, append() { return this } }), of: k => ({ k }), yellow: () => 0, darkGray: () => 0 }, Item: { of: (i, n) => ({ id: i, n: n || 1 }) }, Utils: { rollChestLoot: () => [] },
    Java: { loadClass: n => n.endsWith('CollisionHelpers') ? { pickOwner: () => op.dono ? { getX: () => 0, getY: () => 0, getZ: () => 0 } : null } : n.endsWith('GameEvent') ? G : n.endsWith('BlockPos') || n.endsWith('Vec3') || n.endsWith('$Context') ? function (...a) { this.clase = n; this.a = a } : n.endsWith('FTBTeamsAPI') ? { api: () => ({ isManagerLoaded: () => true, getManager: () => ({ arePlayersInSameTeam: (a, b) => !!op.equipo }) }) } : esc },
    StartupEvents: { registry() { } }, ServerEvents: { loaded() { } }, EntityEvents: { spawned() { } }, PlayerEvents: { loggedOut() { } },
    BlockEvents: { rightClicked: (i, f) => { if (f) (ev.clic[i] ||= []).push(f) }, broken: (i, f) => { if (f) (ev.rompe[i] ||= []).push(f) }, placed() { } } }
  vm.createContext(c)
  for (const f of ARQ) vm.runInContext(LE(f), c)
  const server = { persistentData: comp(datos), scheduleInTicks: (n, f) => reloj.push(f) }
  datos.registro = {}
  const level = { getDimension: () => 'd', getServer: () => server, getMinBuildHeight: () => 0, getLevelData: () => ({ getDayTime: () => op.hora || 1000 }), isThundering: () => false, getBlock: (x, y, z) => bloco(x, y, z), // como en el juego: con (jugador, evento, posición) KubeJS no sabe elegir y falla
    gameEvent: () => { throw Error('is ambiguous') },   // con posición, KubeJS no sabe cuál es: ver registro/Sobrecargas.java
    registryAccess: () => ({ registryOrThrow: () => ({ getKey: s => s }) }), structureManager: () => ({ getAllStructuresAt: () => ({ keySet: () => op.zona ? [op.zona] : [] }) }) }
  function bloco(x, y, z) { const k = [x, y, z].join(); return { x, y, z, level, get id() { return blocos[k] || 'minecraft:air' }, properties: { containsKey: q => q === 'facing', get: () => 'east' }, set: (i) => { blocos[k] = i }, popItem: i => caidos.push(i) } }
  const mano = { id: 'minecraft:air', enchantments: { containsKey: k => !!op.seda && k === 'minecraft:silk_touch' }, isDamageableItem: () => true, isEmpty: () => mano.id === 'minecraft:air' }
  const player = { uuid: 'yo', x: .5, y: 0, z: .5, level, server, mainHandItem: mano, hurtTime: 0, shiftKeyDown: false, persistentData: comp({ oficios: op.oficios || {} }), gasto: 0, dano: 0, avisos: [], gameEvent: (e, ...x) => { assert.equal(x.length, 0); ruidos.push(e) }, isAlive: () => true, isFake: () => false, isCreative: () => false, hasPermissions: () => false, damageHeldItem: (h, n) => { player.gasto += n }, attack: n => { player.dano += n }, displayClientMessage: t => { if (t.k) player.avisos.push(t.k) } }
  player.getLevel = () => level
  player.golpes = 0; player.swing = (h, propio) => { assert.deepEqual([h, propio], ['main_hand', false]); player.golpes++ }
  g.rotura = op.semAnim ? null : { paso: (l, x, y, z, n) => { pasos.push(n); return false }, cancela: () => pasos.push('x') }
  const fila = (l, e) => { for (const f of l || []) if (f(e), e.cancelado) break; return e }, E = b => ({ hand: 'MAIN_HAND', player, server, block: b, level, cancelado: false, cancel() { this.cancelado = true } })
  return { c, g, blocos, caidos, ruidos, pasos, player, mano, datos, server, bloco,
    clic: (x = 0) => fila(ev.clic[blocos[x + ',0,0']], E(bloco(x, 0, 0))), rompe: (x = 0) => fila(ev.rompe[blocos[x + ',0,0']], E(bloco(x, 0, 0))), corre: n => { for (let i = 0; i < n && reloj.length; i++) reloj.shift()() }, pon: i => { blocos['0,0,0'] = i } }
}
const DD = 'doomsday_decoration:', o = { skip: falta.length > 0 && 'falta no pack: ' + falta.join(', ') }

test('desarmar: revisa antes, tarda lo suyo, da la tabla buena, deja el resto y no se repite', o, () => {
  const m = mundo(); m.pon(DD + 'fridge'); m.mano.id = 'immersiveengineering:screwdriver'
  assert.equal(m.clic().cancelado, false, 'cerrada: la atiende registro.js')
  m.pon(DD + 'fridge_2'); assert.equal(m.clic().cancelado, true)
  m.corre(9e3 / 250 - 1); assert.equal(m.blocos['0,0,0'], DD + 'fridge_2'); m.corre(5)
  assert.equal(m.blocos['0,0,0'], 'apocalypse:wrecked_fridge'); assert.ok(m.caidos.some(i => i.id === 'create:iron_sheet'))
  assert.deepEqual(m.pasos, [1, 2, 3]); assert.ok(m.ruidos.every(r => r === 'bajo')); assert.equal(m.player.gasto, 5)
  const n = m.caidos.length; m.clic(); m.rompe(); m.corre(99); assert.equal(m.caidos.length, n, 'el resto no da nada')
})
test('romper: al instante, se oye lejos, da poco y saca lo de adentro', o, () => {
  const m = mundo(); let dentro = 0; m.c.regVacia = () => { dentro++ }; m.pon(DD + 'fridge')
  assert.equal(m.rompe().cancelado, true); assert.equal(dentro, 1); assert.deepEqual(m.ruidos, ['alto']); assert.equal(m.blocos['0,0,0'], 'apocalypse:wrecked_fridge')
  assert.ok(m.caidos.every(i => i.id === 'minecraft:iron_nugget'))
})
test('alejarse, recibir un golpe o cambiar de herramienta corta el trabajo sin dar nada', o, () => {
  for (const f of [m => { m.player.x = 9 }, m => { m.player.hurtTime = 5 }, m => { m.mano.id = 'minecraft:stick' }]) {
    const m = mundo(); m.pon(DD + 'fridge_2'); m.mano.id = 'immersiveengineering:screwdriver'; m.clic(); m.corre(3); f(m); m.corre(99)
    assert.equal(m.blocos['0,0,0'], DD + 'fridge_2'); assert.equal(m.caidos.length, 0); assert.ok(m.pasos.includes('x')); assert.equal(m.player.avisos.at(-1), 'apocalypse.salvage.stopped')
  }
})
test('herramienta equivocada: avisa cuál hace falta', o, () => {
  const m = mundo(); m.pon(DD + 'sofa'); m.g.REGISTRO.TIPO = {}; m.mano.id = 'create:wrench'; m.clic(); assert.equal(m.player.avisos[0], 'apocalypse.salvage.need.tijera')
})
test('lo ajeno y los lugares de la historia no se rompen ni se desarman', o, () => {
  let m = mundo(); m.pon(DD + 'table'); m.datos.registro['pd|0,0,0'] = 'otro'; m.mano.id = 'minecraft:iron_axe'
  assert.equal(m.rompe().cancelado, true); m.clic(); m.corre(99); assert.equal(m.blocos['0,0,0'], DD + 'table'); assert.equal(m.caidos.length, 0)
  m = mundo({ equipo: true }); m.pon(DD + 'table'); m.datos.registro['pd|0,0,0'] = 'otro'; m.rompe(); assert.equal(m.blocos['0,0,0'], 'apocalypse:wrecked_table', 'el equipo sí puede')
  m = mundo({ zona: 'radiotowers:tower' }); m.pon(DD + 'table'); m.rompe(); assert.equal(m.blocos['0,0,0'], DD + 'table'); assert.equal(m.player.avisos[0], 'apocalypse.salvage.story')
})
test('llevarse entero devuelve uno y nada más; lo fabricable no se lleva así', o, () => {
  const m = mundo(); m.pon(DD + 'table'); m.mano.id = 'minecraft:iron_axe'; m.player.shiftKeyDown = true; m.clic(); m.corre(99)
  assert.equal(m.blocos['0,0,0'], 'minecraft:air'); assert.deepEqual(m.caidos.map(i => i.id), [DD + 'table'])
  const b = mundo(); b.pon('minecraft:chiseled_bookshelf'); b.mano.id = 'minecraft:iron_axe'; b.player.shiftKeyDown = true; b.clic(); b.corre(99); assert.ok(b.caidos.every(i => i.id === 'minecraft:oak_planks'))
})
test('una cama, biblioteca o ventana puesta por un jugador se rompe como siempre', o, () => {
  for (const i of ['minecraft:red_bed', 'minecraft:glass_pane']) { const m = mundo(); m.pon(i); m.datos.registro['pd|0,0,0'] = 'yo'; assert.equal(m.rompe().cancelado, false); assert.equal(m.caidos.length, 0) }
  const m = mundo({ seda: true }); m.pon('minecraft:glass_pane'); assert.equal(m.rompe().cancelado, false, 'Toque Suave leva o vidro')
  const v = mundo(); v.pon('minecraft:glass_pane'); v.rompe(); assert.equal(v.blocos['0,0,0'], 'apocalypse:broken_window')
})
test('oficio: cada nivel tarda menos, nunca hace más ruido, y los saltos son chicos', o, () => {
  const S = mundo().g.DES, O = ['', 'bajo', 'medio']
  for (const r of ['wrecked_dresser', 'wrecked_fridge', 'wrecked_sofa']) {
    const h = mundo().g.DESARME.DA[r].h[0]; let a = null
    for (let n = 0; n <= 4; n++) { const p = S.plan(r, h, n); if (a) { assert.ok(p[0] < a[0] && p[0] > a[0] * .85, r + n); assert.ok(O.indexOf(p[1]) <= O.indexOf(a[1])) } a = p }
  }
})
test('todo mueble tiene tabla, y cada herramienta pedida tiene aviso en los tres idiomas', o, () => {
  const m = mundo(), k = new Set(['doing', 'moving', 'stopped', 'owned', 'story', 'cut'])
  for (const i of m.g.DES.ids) { const d = m.g.DESARME.DA[m.g.DES.resto(i)]; assert.ok(d, i); assert.ok(d.h.every(h => h === 'mano' || Object.values(m.g.DESARME.HERR).includes(h)), i); k.add('need.' + d.h[0]) }
  for (const l of ['en_us', 'es_es', 'pt_br']) { const j = JSON.parse(LE(path.join(D, 'assets/apocalypse_salvage/lang', l + '.json'))); for (const x of k) assert.ok(j['apocalypse.salvage.' + x], l + ' ' + x) }
})
// lo que oye el jugador y lo que atrae zombis es la misma distancia
test('sonido: cada paso y cada herramienta suenan hasta donde los oyen los zombis', o, () => {
  const R = { bajo: 8, medio: 12, alto: 18 }
  for (const [mueble, h, nivel, espera] of [['fridge_2', 'immersiveengineering:screwdriver', 0, 'bajo'], ['table', 'minecraft:iron_axe', 0, 'medio'], ['table', 'minecraft:iron_axe', 2, 'bajo'], ['table', null, 0, 'alto']]) {
    const m = mundo({ oficios: { carpentry: nivel } }), oye = []; m.g.REGISTRO.TIPO = {}
    m.g.rotura = { paso: (l, x, y, z, n, mat, r) => { oye.push(r); return false } }; m.g.herramientaSonido = (l, x, y, z, q, r) => { oye.push(r) }
    m.pon(DD + mueble); if (h) { m.mano.id = h; m.clic(); m.corre(99) } else m.rompe()
    assert.ok(oye.length >= 1); assert.ok(oye.every(r => r === R[espera]), mueble + ' ' + oye); assert.ok(m.ruidos.every(r => r === espera), m.ruidos.join())
  }
})
test('gesto de la mano: arranca con lo que tarda y se corta con el trabajo', o, () => {
  for (const corta of [false, true]) {
    const m = mundo(), g = []; m.g.herramientaMano = (p, h, t) => { g.push([h, t]) }
    m.pon(DD + 'fridge_2'); m.mano.id = 'immersiveengineering:screwdriver'; m.clic(); m.corre(3); if (corta) m.player.x = 9; m.corre(99)
    assert.deepEqual(g, corta ? [['destornillador', 180], ['destornillador', 0]] : [['destornillador', 180]]); assert.equal(m.player.golpes, corta ? 0 : 2)
  }
})
test('o móvel revistado e o da altura dos prédios contam como o do mod', o, () => {
  const m = mundo(), S = m.g.DES
  assert.equal(S.original('apocalypse:searched_freezer'), DD + 'freezer'); assert.equal(S.original('apocalypse:low_desk'), DD + 'desk'); assert.equal(S.original('apocalypse:searched_low_desk'), DD + 'desk')
  for (const i in m.g.ROTO.DE) if (m.g.REGISTRO.ABRE[i]) assert.equal(S.resto(m.g.REGISTRO.ABRE[i]), S.resto(i), i)
  m.pon('apocalypse:low_desk'); m.g.REGISTRO.TIPO = {}; m.mano.id = 'immersiveengineering:screwdriver'; m.player.shiftKeyDown = true; m.clic(); m.corre(99); assert.deepEqual(m.caidos.map(i => i.id), [DD + 'desk'])
})
test('móvel já revistado que não muda de aspecto também se desmonta; sem revistar, não', o, () => {
  const m = mundo(), i = Object.keys(m.g.REGISTRO.TIPO).find(k => m.g.ROTO.DE[k] && !m.g.REGISTRO.ABRE[k] && m.g.DESARME.DA[m.g.ROTO.DE[k]].h[0] !== 'mano'), h = Object.keys(m.g.DESARME.HERR).find(k => m.g.DESARME.HERR[k] === m.g.DESARME.DA[m.g.ROTO.DE[i]].h[0])
  m.pon(i); m.mano.id = h; assert.equal(m.clic().cancelado, false, i); m.datos.registro['vd|0,0,0'] = true; assert.equal(m.clic().cancelado, true, i); m.corre(99); assert.equal(m.blocos['0,0,0'], 'apocalypse:' + m.g.ROTO.DE[i])
})
test('todo móvel fica fora da quebra em cadeia', o, () => {
  const l = new Set(JSON.parse(LE(path.join(D, 'data/ftbultimine/tags/blocks/excluded_blocks.json'))).values.map(v => v.id))
  for (const i of mundo().g.DES.ids) if (!i.startsWith('minecraft:')) assert.ok(l.has(i), i)
})
test('carros, máquinas e geladeiras de loja também se desmontam, cada metade com o seu resto', o, () => {
  const g = mundo().g
  assert.deepEqual(['blue_jeep_1', 'blue_jeep_2', 'policecar_1', 'freezer', 'vendingmachine', 'goodsshelves_3', 'atm'].map(i => g.DES.resto(DD + i)), ['stripped_car_1', 'stripped_car_2', 'stripped_car_1', 'wrecked_fridge', 'wrecked_fridge', 'wrecked_shelf', 'wrecked_machine'])
  for (const t in g.DESARME.TIPO) { assert.ok(g.DESARME.DA[g.DESARME.TIPO[t]], t); assert.ok(Object.values(g.REGISTRO.TIPO).includes(t), t) }
  const m = mundo(); m.pon(DD + 'discardredcar_2'); m.g.REGISTRO.TIPO = {}; m.mano.id = 'create:wrench'; m.player.shiftKeyDown = true; m.clic(); m.corre(999); assert.equal(m.blocos['0,0,0'], 'apocalypse:stripped_car_2', 'carro não vai inteiro para a mochila')
  for (const i of ['bodybag', 'safe', 'packed_bag']) assert.equal(g.DES.resto(DD + i) || g.DES.resto('apocalypse:' + i), null, i)
})
test('regressão: carro golpeado ou desmontado de lado, pela celda invisível, rende igual e respeita o que é de outro', o, () => {
  const celda = (op, h) => { const m = mundo({ dono: true, ...op }); m.g.REGISTRO.TIPO = {}; m.pon(DD + 'discardredcar_2'); m.blocos['1,0,0'] = DD + 'vehicle_collision'; if (h) m.mano.id = h; return m }
  let m = celda(); assert.equal(m.rompe(1).cancelado, true, 'sem cancelar, o mod quebra o carro e não cai nada')
  assert.equal(m.blocos['0,0,0'], 'apocalypse:stripped_car_2'); assert.ok(m.caidos.length && m.caidos.every(i => i.id === 'minecraft:iron_nugget'))
  m = celda({}, 'create:wrench'); m.clic(1); m.corre(999); assert.equal(m.blocos['0,0,0'], 'apocalypse:stripped_car_2'); assert.ok(m.caidos.some(i => i.id === 'create:iron_sheet'))
  // a distância se mede do lado tocado: a 4,4 blocos do centro do carro e 3,4 da celda continua; bem longe, para
  m = celda({}, 'create:wrench'); m.clic(1); m.corre(3); m.player.x = 4.9; m.corre(999); assert.equal(m.blocos['0,0,0'], 'apocalypse:stripped_car_2', 'do lado do carro o trabalho não para')
  m = celda({}, 'create:wrench'); m.clic(1); m.corre(3); m.player.x = 9; m.corre(999); assert.equal(m.blocos['0,0,0'], DD + 'discardredcar_2', 'longe, para')
  m = celda(); m.datos.registro['pd|0,0,0'] = 'outro'; assert.equal(m.rompe(1).cancelado, true); assert.equal(m.blocos['0,0,0'], DD + 'discardredcar_2'); assert.equal(m.caidos.length, 0)
  // celda sem dono, ou de uma coisa que não se desmonta: fica para o mod
  m = celda({ dono: false }); assert.equal(m.rompe(1).cancelado, false); m.clic(1); assert.equal(m.caidos.length, 0)
})
test('placa, semáforo e lousa saem do lugar sem deixar resto, e soam', o, () => {
  for (const [i, h, mat] of [[DD + 'stop', 'immersiveengineering:screwdriver', 'chapa'], [DD + 'trafficlight', 'create:wrench', 'aparato'], [DD + 'blackboard', 'kubejs:crowbar', 'madera']]) for (const golpe of [false, true]) {
    const m = mundo(), sons = []; m.g.roturaSonido = (l, x, y, z, n, q) => { sons.push(n + q) }; m.g.REGISTRO.TIPO = {}; m.pon(i); m.mano.id = h
    if (golpe) assert.equal(m.rompe().cancelado, true); else { m.clic(); m.corre(999); assert.ok(m.caidos.length > 0, i) }
    assert.equal(m.blocos['0,0,0'], 'minecraft:air', i); assert.ok(sons.includes('3' + mat), sons.join()); assert.deepEqual(m.pasos, [], 'não procura um bloco de resto que não existe')
    const n = m.caidos.length; m.corre(999); assert.equal(m.caidos.length, n)
  }
})
test('cama: de noite o clique é para dormir; a do jogador nunca se desmonta por engano', o, () => {
  const cama = (op, dono) => { const m = mundo(op); m.pon('minecraft:red_bed'); m.datos.registro['vd|0,0,0'] = true; if (dono) { delete m.datos.registro['vd|0,0,0']; m.datos.registro['pd|0,0,0'] = 'yo' } m.mano.id = 'minecraft:shears'; const c = m.clic().cancelado; m.corre(999); return [c, m.blocos['0,0,0']] }
  assert.deepEqual(cama({}), [true, 'apocalypse:wrecked_bed']); assert.deepEqual(cama({ hora: 14000 }), [false, 'minecraft:red_bed']); assert.deepEqual(cama({}, true), [false, 'minecraft:red_bed'])
})

// Carpenter e Electrician (classes.js): o bônus está na primeira vez que um móvel do mundo é desfeito, e em nenhuma outra
const { carrega } = require('./ambiente'), CLS = carrega(['startup_scripts/classes.js', 'server_scripts/classes.js'])
function comClasse(classe, op) { const m = mundo(op); CLS.global.CLS_MEM.yo = { classe, extras: {} }; m.player.getUuid = () => 'yo'; m.g.clsMovel = CLS.global.clsMovel; m.c.Math.random = () => 0; return m }
const soma = (m, id) => m.caidos.filter(i => i.id === id).reduce((a, i) => a + i.n, 0), TABUA = 'minecraft:oak_planks', FIO = 'createaddition:copper_wire'
const desmonta = (m, movel, ferr) => { m.pon(DD + movel); m.datos.registro['v|d|0,0,0'] = 1; m.mano.id = ferr; m.clic(); m.corre(99) }
test('Carpenter: o dobro de madeira ao desmontar e ao quebrar; Electrician: mais peças; outra classe, o de sempre', o, () => {
  const faz = (c, movel, ferr, id) => { const m = comClasse(c); m.g.REGISTRO.TIPO = {}; desmonta(m, movel, ferr); return soma(m, id) }, bate = (c, movel, id) => { const m = comClasse(c); m.pon(DD + movel); m.rompe(); return soma(m, id) }
  assert.deepEqual([faz('miner', 'table', 'minecraft:iron_axe', TABUA), faz('carpenter', 'table', 'minecraft:iron_axe', TABUA)], [1, 2]); assert.deepEqual([bate('miner', 'table', 'minecraft:stick'), bate('carpenter', 'table', 'minecraft:stick')], [1, 2])
  assert.deepEqual([faz('miner', 'fridge_2', 'tfmg:screwdriver', FIO), faz('electrician', 'fridge_2', 'tfmg:screwdriver', FIO)], [1, 2])
})
test('sem material infinito: levar inteiro, pôr e desmontar rende o de sempre, e o resto não rende nada', o, () => {
  for (const [c, movel, ferr, id] of [['carpenter', 'table', 'minecraft:iron_axe', TABUA], ['electrician', 'fridge_2', 'tfmg:screwdriver', FIO]]) {
    const m = comClasse(c); m.g.REGISTRO.TIPO = {}; m.player.shiftKeyDown = true; desmonta(m, movel, ferr); assert.equal(m.caidos.length, 1, 'levou o móvel e só ele'); assert.match(m.caidos[0].id, /^doomsday/)
    m.player.shiftKeyDown = false; m.caidos.length = 0; m.datos.registro['pd|0,0,0'] = 'yo'; desmonta(m, movel, ferr); assert.equal(soma(m, id), 1, c + ' ganhou em móvel posto'); assert.match(m.blocos['0,0,0'], /^apocalypse:wrecked/)
    const n = m.caidos.length; m.clic(); m.rompe(); m.corre(99); assert.equal(m.caidos.length, n)
    const q = comClasse(c); q.pon(DD + movel); q.datos.registro['pd|0,0,0'] = 'yo'; q.rompe(); assert.ok(q.caidos.every(i => i.n === 1), 'quebrar um móvel posto')
  }
})
