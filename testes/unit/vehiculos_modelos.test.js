// Carros, moto e helicópteros: tabela de modelos, frente contra a parede, escala e receita da moto. Sem abrir o jogo.  node --test testes/unit/vehiculos_modelos.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const P = path.join(__dirname, '../../pack/kubejs'), le = f => fs.readFileSync(path.join(P, f), 'utf8')
function carrega(fs_, java) {
  const log = [], ev = {}, on = (n, f) => { (ev[n] = ev[n] || []).push(f) }, item = (id, nbt) => ({ id, nbt }), receitas = []
  const recipes = { shaped: (r, p, k) => ({ id: i => receitas.push({ r, p, k, i }) }) }
  const c = vm.createContext({ Math, Object, Number, String, console: { info() {}, warn: e => log.push(e), error: e => log.push(e) }, Platform: { isLoaded: () => true, isClientEnvironment: () => false }, Java: { loadClass: n => java[n] || function () {} },
    ForgeEvents: { onEvent: on }, ForgeModEvents: { onEvent: on }, StartupEvents: { registry() {} }, ServerEvents: { recipes: f => f(recipes) }, Item: { of: item } })
  c.global = {}; fs_.forEach(f => vm.runInContext(le(f), c)); return { c, G: c.global, log, receitas, dispara: n => (ev[n] || []).forEach(f => f({})) }
}
const V = carrega(['startup_scripts/vehiculos_instalados_tabla.js', 'startup_scripts/vehiculos_trompa.js'], {})

test('as 16 cores de cada carroceria do mod de carros têm desenho', () => {
  const C = 'white black blue brown cyan gray green light_blue light_gray lime magenta orange pink purple red yellow'.split(' ')
  for (const k of ['car:suv', 'car:sport', 'car:transporter']) assert.deepEqual(C.filter(c => !V.G.VEHICULOS_INSTALADOS[k].colores[c]), [], k)
})
test('as carrocerias de madeira também mudam: a pequena é o sedã, a grande a caminhonete, no tom da madeira', () => {
  const c = carrega(['startup_scripts/vehiculos_instalados_tabla.js', 'startup_scripts/vehiculos_instalados.js'], {}).c, cor = id => c.veiColor({ getItem: () => ({ id }) }), tons = new Set()
  for (const m of ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'crimson', 'warped']) {
    const p = cor(`car:${m}_body`), g = cor(`car:big_${m}_body`); assert.equal(p[0], 'car:sport', m); assert.equal(g[0], 'car:suv', m); assert.deepEqual([...p[2]], [...g[2]], m); tons.add([...p[2]].join())
  }
  assert.equal(tons.size, 8, 'cada madeira tem o seu tom')
  assert.equal(cor('car:red_sport_body')[1], 'red'); assert.equal(cor('car:light_blue_transporter_body')[0], 'car:transporter'); for (const id of ['car:wheel', 'car:tank', 'car:maple_body', 'minecraft:oak_log']) assert.equal(cor(id), null, id)
})
test('o modelo e a textura só são citados pelo id', () => {
  assert.deepEqual(JSON.parse(le('assets/kubejs/models/item/motorcycle_frame.json')), { parent: 'doomsday_decoration:item/motorcycle' })
  for (const k in V.G.VEHICULOS_INSTALADOS) { const T = V.G.VEHICULOS_INSTALADOS[k]; assert.equal(T.mod, 'doomsday_decoration', k); for (const m of T.mitades) assert.ok(/^custom\/\w+$/.test(m.modelo) && /^block\/[\w{}]+$/.test(m.textura), k) }
})
test('a frente para antes da parede, e um degrau de um bloco passa', () => {
  const olha = alto => V.c.vtrPared((x, y, z) => y < alto(x, z), 0.5, 64, 0.5, 0, 1, 2.8)
  assert.equal(olha(() => 64), -1); const d = olha((x, z) => z >= 3 ? 68 : 64); assert.ok(d >= 2.4 && d <= 2.8, d); assert.equal(olha((x, z) => z >= 4 ? 68 : 64), -1)
  assert.equal(olha((x, z) => z >= 2 ? 65 : 64), -1); assert.equal(olha((x, z) => 64 + Math.max(0, z)), -1); assert.notEqual(olha((x, z) => z >= 2 ? 66 : 64), -1)
  assert.equal(olha((x, z) => 64 - Math.max(0, z)), -1); assert.notEqual(V.c.vtrPared((x, y, z) => y < 64 || y === 65 && z === 2, 0.5, 64, 0.5, 0, 1, 2.8), -1)
})
test('helicópteros a 0,87 uma vez só; as outras aeronaves ficam iguais', () => {
  const lista = l => ({ l, size() { return l.length }, get: i => l[i], set(i, v) { l[i] = v } }), rec = (...k) => function (...v) { k.forEach((n, i) => { this[n] = () => v[i] }) }
  const Pos = rec('x', 'y', 'z', 'yaw', 'pitch', 'roll'), Caj = rec('width', 'height', 'x', 'y', 'z'), nave = () => { const a = lista([lista([new Pos(0, 0.925, 1.55, 0, 0, 0)])]), c = lista([new Caj(2, 2, 0, 1.6, -8)]); return { a, c, getPassengerPositions: () => a, getBoundingBoxes: () => c, getTrails: () => lista([]), getWeaponMounts: () => new Map() } }
  const R = new Map(['bell206_olive', 'bell47g', 'comanche_red', 'skyhawk_blue'].map(n => ['civilian_aviation:' + n, nave()])), m = 'immersive_aircraft.entity.misc.'
  const h = carrega(['startup_scripts/aeronaves_escala.js'], { 'immersive_aircraft.data.VehicleDataLoader': { REGISTRY: { forEach: f => R.forEach((d, id) => f(id, d)) } }, 'java.util.WeakHashMap': function () { const q = new Map(); return { containsKey: k => q.has(k), put: (k, v) => q.set(k, v) } }, [m + 'PositionDescriptor']: Pos, [m + 'BoundingBoxDescriptor']: Caj })
  h.dispara('net.minecraftforge.event.TagsUpdatedEvent'); h.dispara('net.minecraftforge.event.TagsUpdatedEvent'); assert.deepEqual(h.log, [])
  const y = n => R.get('civilian_aviation:' + n).a.get(0).get(0).y(); assert.deepEqual(['bell206_olive', 'bell47g', 'comanche_red', 'skyhawk_blue'].map(y), [0.598, 0.782, 0.755, 0.925])
  assert.ok(Math.abs(R.get('civilian_aviation:bell47g').c.get(0).z() + 6.96) < 1e-9)
})
test('a moto tem receita nas sete cores, sem repetir nenhuma', () => {
  const r = carrega(['server_scripts/veiculos_moto.js'], {}).receitas; assert.equal(r.length, 7); assert.equal(new Set(r.map(x => x.k.D)).size, 7); assert.equal(new Set(r.map(x => x.i)).size, 7)
  assert.deepEqual(r.map(x => typeof x.r === 'string' ? '' : x.r.nbt.match(/"(\d)"/)[1]).sort(), ['', '2', '3', '4', '5', '6', '7'])
})
test('nomes nos três idiomas com as mesmas chaves', () => { const k = l => Object.keys(JSON.parse(le(`assets/apocalypse_vehiculos/lang/${l}.json`))).sort(); assert.deepEqual(k('es_es'), k('en_us')); assert.deepEqual(k('pt_br'), k('en_us')) })
test('no arranque ninguém chama console.error nem o getTag dos itens', () => {
  // um console.error no arranque impede o jogo de abrir; e o KubeJS troca o nome de ItemStack.getTag para getNbt
  for (const f of ['vehiculos_instalados.js', 'vehiculos_trompa.js', 'vehiculos_moto.js', 'aeronaves_escala.js']) { const t = le('startup_scripts/' + f); assert.ok(!/console\.error/.test(t), f); assert.ok(!/\.getTag\(/.test(t), f) }
})
test('a parede de frente para o carro; só um canto encostado o deixa devagar, para terminar a curva', () => {
  const anda = (parede, v) => {
    const c = carrega(['startup_scripts/vehiculos_instalados_tabla.js', 'startup_scripts/vehiculos_trompa.js'], { 'net.minecraft.core.BlockPos': function (x, y, z) { this.x = x; this.y = y; this.z = z } })
    c.G.veiCarroceria = () => ['car:suv']; const a = { v, golpes: 0, getSpeed: () => a.v, setSpeed: x => { a.v = x }, getYaw: () => 0, getX: () => 0.5, getY: () => 64, getZ: () => 0.5, onCollision() { a.golpes++ }, setMaxUpStep: x => { a.sobe = x }, setForward() {}, setBackward() {},
      getPartInventory: () => ({ getContainerSize: () => 1, getItem: () => ({ isEmpty: () => false }) }), level: { isClientSide: () => true, getBlockState: p => ({ isAir: () => !(p.y < 64 || parede(p.x, p.z)), getCollisionShape: () => ({ isEmpty: () => false }) }) } }
    c.c.vtrFrena(a); if (v !== 0) assert.equal(a.sobe, 1, 'todo carro sobe um degrau inteiro, mesmo com a roda pequena'); return [a.v, a.golpes]
  }
  assert.deepEqual(anda((x, z) => z >= 3, 0.5), [0, 1]); assert.deepEqual(anda((x, z) => z >= 3 && x >= 1, 0.5), [0.12, 0]); assert.deepEqual(anda((x, z) => z >= 3 && x >= 1, 0.08), [0.08, 0]); assert.deepEqual(anda(() => false, 0.5), [0.5, 0])
})
test('cada cor tingida é clara o bastante e só a lataria é tingida', () => {
  for (const k of ['car:suv', 'car:sport', 'car:transporter']) {
    const T = V.G.VEHICULOS_INSTALADOS[k]; for (const c in T.colores) if (typeof T.colores[c] != 'string') { const [, r, g, b] = T.colores[c]; assert.ok(Math.max(r, g, b) <= 1 && Math.max(r, g, b) >= 0.45, k + ' ' + c) }
    for (const m of T.mitades) { assert.ok(m.chapa.length > 20, m.modelo); for (const f in m.mixtas) { assert.ok(!m.chapa.includes(Number(f)), m.modelo + ' ' + f); assert.ok(new Set(m.mixtas[f].map(g => g[4])).size === 2, m.modelo + ' ' + f) } }
  }
})
test('no sedã, que é baixo, as pernas de quem dirige ficam acima do piso', () => {
  const T = V.G.VEHICULOS_INSTALADOS['car:sport'], px = 0.9375 / 16
  for (const k of ['leftLeg', 'rightLeg']) { const [giro, , , , sobe] = T.pose[k], quadril = (12 + sobe) * px + T.asiento[1], pe = quadril - Math.cos(giro) * 12 * px; assert.ok(Math.min(quadril, pe) - 2 * px > 0.2, k + ' ' + Math.min(quadril, pe)) }
})
test('as peças chegam do servidor depois do carro: no quadro seguinte já é o nosso desenho', () => {
  const c = carrega(['startup_scripts/vehiculos_instalados_tabla.js', 'startup_scripts/vehiculos_instalados.js'], {}).c, pecas = [], vazio = { isEmpty: () => true }
  const corpo = { isEmpty: () => false, getItem: () => ({ id: 'car:green_suv_body' }) }, of = [0, 1].map(() => ({ setComponent() {} }))
  const ent = { getType: () => 'car:car', getId: () => 7, getModels: () => ({ isEmpty: () => true }), getPlayerOffsets: () => of, getPartInventory: () => ({ getContainerSize: () => 3, getItem: k => pecas[k] || vazio }) }
  assert.equal(c.veiCual(ent), null); pecas[1] = corpo; assert.equal(c.veiCual(ent)[0], 'car:suv')
})

test('o desenho de uma vez só pula apenas caras que existem, e nunca a maior parte de um modelo', () => {
  for (const k in V.G.VEHICULOS_INSTALADOS) for (const m of V.G.VEHICULOS_INSTALADOS[k].mitades) { const o = m.ocultas; assert.ok(o.length > 0 && o.length < m.cajas * 3, m.modelo); assert.equal(new Set(o).size, o.length, m.modelo); assert.ok(o.every(n => Number.isInteger(n) && n >= 0 && n < m.cajas * 6), m.modelo) }
})
