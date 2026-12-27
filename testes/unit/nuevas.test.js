// Fita, extintor de mão e regador.  node --test testes/unit/nuevas.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const P = path.join(__dirname, '../../pack'), U = {}, B = {}, cmd = [], msg = []
const c = vm.createContext({ Math, Object, Number, String, global: {}, console, Text: { translate: k => k }, AABB: { of: (...a) => a }, Java: { loadClass: () => ({ X: 0, Y: 1, Z: 2 }) }, Item: { of: id => pila(id, 76) },
  ItemEvents: { rightClicked: (id, f) => { U[id] = f } }, BlockEvents: { rightClicked: (id, f) => { B[id] = f } }, ServerEvents: { recipes() {} } })
vm.runInContext(fs.readFileSync(P + '/kubejs/server_scripts/herramientas_nuevas.js', 'utf8'), c)
function nbt(o = {}) { return { o, getInt: k => o[k] || 0, putInt: (k, v) => { o[k] = v } } }
function pila(id, max = 0, d = 0, tags = []) { let t = null, n = 1; return { get id() { return n ? id : 'minecraft:air' }, isEmpty: () => !n || id == 'minecraft:air', get nbt() { return t }, getOrCreateTag: () => t || (t = nbt()), getDamageValue: () => d, setDamageValue: v => { d = v }, getMaxDamage: () => max, hasTag: x => tags.includes(x), shrink: k => { n -= k }, get n() { return n } } }
function mundo() { const M = {}; const g = (x, y, z) => { const k = [x, y, z].join(); return { get id() { return (M[k] || { id: 'minecraft:air' }).id }, set: (id, p) => { M[k] = { id, p } }, hasTag: () => (M[k] || {}).id == 'minecraft:wheat', getBlock: () => ({ getMaxAge: () => 7 }), getProperties: () => ({ get: q => ((M[k] || {}).p || {})[q], size: () => 1 }) } }; return { M, getBlock: g, getDimension: () => 'minecraft:overworld' } }
function jugador(o = {}) { const lv = o.lv || mundo(); return { off: o.off || pila('minecraft:air'), cd: {}, dados: [], getOffHandItem() { return this.off }, getMainHandItem: () => o.main || pila('minecraft:air'), addItemCooldown(i, n) { this.cd[i] = n }, isCreative: () => !!o.crea, setStatusMessage: k => msg.push(k), server: { runCommandSilent: s => cmd.push(s) }, getUuid: () => 'yo', getX: () => .5, getY: () => 0, getZ: () => .5,
  getLookAngle: () => ({ get: a => [0, 0, 1][a] }), getLevel: () => Object.assign(lv, { getEntitiesWithin: () => o.ents || [] }), extinguish() {}, give(s) { this.dados.push(s) }, pick: () => ({ getType: () => o.pos ? 'BLOCK' : 'MISS', getBlockPos: () => ({ getX: () => o.pos[0], getY: () => o.pos[1], getZ: () => o.pos[2] }) }) } }
const usa = (id, p, s) => U[id]({ hand: 'MAIN_HAND', player: p, item: s }), ult = () => msg[msg.length - 1]

test('la cinta arregla 30 %, tres veces y ni una más', () => {
  const pala = pila('minecraft:iron_shovel', 250, 240), p = jugador({ off: pala }), r = pila('kubejs:duct_tape', 6), d = []
  for (let i = 0; i < 4; i++) { usa('kubejs:duct_tape', p, r); d.push(pala.getDamageValue()) }
  assert.deepEqual(d, [165, 90, 15, 15]); assert.match(ult(), /tape\.limit/); assert.equal(r.getDamageValue(), 3)
})
test('la cinta no toca lo sano, lo que no se gasta, la ropa ni a sí misma, y no se gasta por eso', () => {
  for (const [o, m] of [[pila('minecraft:air'), 'empty'], [pila('minecraft:dirt'), 'useless'], [pila('minecraft:iron_axe', 250, 0), 'whole'], [pila('minecraft:iron_helmet', 100, 50, ['forge:armors']), 'useless'], [pila('kubejs:watering_can', 25, 20), 'useless']]) { const r = pila('kubejs:duct_tape', 6); usa('kubejs:duct_tape', jugador({ off: o }), r); assert.match(ult(), new RegExp('tape.' + m)); assert.equal(r.getDamageValue(), 0) }
})
test('el rollo se termina al sexto uso', () => { const r = pila('kubejs:duct_tape', 6); for (let i = 0; i < 6; i++) usa('kubejs:duct_tape', jugador({ off: pila('minecraft:iron_axe', 250, 200) }), r); assert.equal(r.n, 0) })
test('el matafuego apaga lo de adelante, no lo de atrás, y se vacía sin romperse', () => {
  const lv = mundo(); lv.getBlock(0, 1, 3).set('minecraft:fire'); lv.getBlock(0, 1, -3).set('minecraft:fire'); lv.getBlock(1, 1, 3).set('minecraft:stone'); const s = pila('kubejs:hand_extinguisher', 76), p = jugador({ lv }); usa('kubejs:hand_extinguisher', p, s)
  assert.equal(lv.M['0,1,3'].id, 'minecraft:air'); assert.equal(lv.M['0,1,-3'].id, 'minecraft:fire'); assert.equal(lv.M['1,1,3'].id, 'minecraft:stone'); for (let i = 0; i < 100; i++) usa('kubejs:hand_extinguisher', p, s); assert.equal(s.getDamageValue(), 75); assert.equal(s.n, 1); assert.match(ult(), /extinguisher\.empty/)
})
test('frena al zombi de adelante; ni al de atrás ni a un animal ni al que lo usa', () => {
  const e = (z, mon, id = 'x') => ({ f: 0, a: 0, isLiving: () => true, isMonster: () => mon, getUuid: () => id, getX: () => .5, getY: () => 0, getZ: () => z, extinguish() { this.f++ }, potionEffects: { add() { q.a++ } } }), L = [e(4, true), e(-3, true), e(3, false), e(.5, true, 'yo'), e(9, true)]; let q
  L.forEach(x => { x.potionEffects = { add: () => x.a++ } }); usa('kubejs:hand_extinguisher', jugador({ ents: L }), pila('kubejs:hand_extinguisher', 76)); assert.deepEqual(L.map(x => x.a), [1, 0, 0, 0, 0]); assert.deepEqual(L.map(x => x.f), [1, 0, 1, 0, 0])
})
test('la regadera moja 3x3, gasta uno y no gasta si no hay tierra', () => {
  const lv = mundo(); for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) lv.getBlock(x, 0, z).set('minecraft:farmland', { moisture: '0' }); const s = pila('kubejs:watering_can', 25), p = jugador({ lv, pos: [2, 0, 2] }); usa('kubejs:watering_can', p, s)
  assert.equal(Object.values(lv.M).filter(b => b.p && b.p.moisture == '7').length, 9); assert.equal(s.getDamageValue(), 1); usa('kubejs:watering_can', jugador({ lv, pos: [40, 0, 40] }), s); assert.equal(s.getDamageValue(), 1)
})
test('el cultivo crece a veces y nunca pasa del máximo', () => {
  const lv = mundo(); lv.getBlock(0, 0, 0).set('minecraft:farmland'); lv.getBlock(0, 1, 0).set('minecraft:wheat', { age: '6' }); const v = c.Math.random; c.Math.random = () => .5; usa('kubejs:watering_can', jugador({ lv, pos: [0, 0, 0] }), pila('kubejs:watering_can', 25)); assert.equal(lv.M['0,1,0'].p.age, '6'); c.Math.random = () => 0; for (let i = 0; i < 3; i++) usa('kubejs:watering_can', jugador({ lv, pos: [0, 0, 0] }), pila('kubejs:watering_can', 25)); c.Math.random = v; assert.equal(lv.M['0,1,0'].p.age, '7')
})
test('se llena con agua, envejece a las 30 y se rompe a las 60', () => {
  const lv = mundo(); lv.getBlock(0, 0, 0).set('minecraft:water'); const s = pila('kubejs:watering_can', 25), p = jugador({ lv, pos: [0, 0, 0] }); usa('kubejs:watering_can', p, s); assert.equal(s.nbt, null)
  for (let i = 1; i <= 60; i++) { s.setDamageValue(24); usa('kubejs:watering_can', p, s); if (i == 29) assert.ok(!s.nbt.o.CustomModelData); if (i == 30) assert.equal(s.nbt.o.CustomModelData, 1); if (i == 59) assert.equal(s.n, 1) } assert.equal(s.n, 0)
})
test('el de la pared se descuelga solo con la mano vacía', () => {
  const lv = mundo(), b = lv.getBlock(0, 0, 0); b.set('doomsday_decoration:fire_extinguisher'); let can = 0; const f = p => B['doomsday_decoration:fire_extinguisher']({ hand: 'MAIN_HAND', player: p, block: b, cancel: () => can++ }), q = jugador({ main: pila('minecraft:dirt') }); f(q); assert.equal(can, 0); const p = jugador(); f(p); assert.equal(can, 1); assert.equal(p.dados.length, 1); assert.equal(b.id, 'minecraft:air')
})
test('cada texto, aviso y subtítulo existe en los tres idiomas', () => {
  const L = ['en_us', 'es_es', 'pt_br'].map(l => JSON.parse(fs.readFileSync(`${P}/kubejs/assets/apocalypse_tools/lang/${l}.json`))), S = JSON.parse(fs.readFileSync(P + '/kubejs/assets/apocalypse_tools/sounds.json'))
  const js = fs.readFileSync(P + '/kubejs/server_scripts/herramientas_nuevas.js', 'utf8'), pide = [...js.matchAll(/h3Diz\(p, '([a-z.]+)'\)/g)].map(m => 'apocalypse_tools.' + m[1]).concat(['empty', 'useless', 'whole', 'limit'].map(k => 'apocalypse_tools.tape.' + k), Object.values(S).map(s => s.subtitle), ['duct_tape', 'hand_extinguisher', 'watering_can'].flatMap(i => ['item.kubejs.' + i, `apocalypse_tools.${i}.tip`, `apocalypse_tools.${i}.use`]))
  for (const l of L) assert.deepEqual(pide.filter(k => !l[k]), []); assert.ok(L.every(l => Object.keys(l).length == Object.keys(L[0]).length))
  for (const m of js.matchAll(/'apocalypse_tools:([a-z_]+)'/g)) assert.ok(S[m[1]], m[1])
})
test('modelos y texturas: cada estado apunta a un archivo que existe', () => {
  const A = P + '/kubejs/assets/', le = id => { const [n, r] = id.split(':'); return JSON.parse(fs.readFileSync(`${A}${n}/models/${r}.json`)) }
  for (const i of ['duct_tape', 'hand_extinguisher', 'watering_can']) { const j = le('kubejs:item/' + i); for (const m of [j.parent, ...(j.overrides || []).map(o => o.model)]) { const k = le(m); for (const t of Object.values(k.textures || {})) { const [n, r] = t.split(':'); assert.ok(fs.existsSync(`${A}${n}/textures/${r}.png`), t) } } }
})
