// Helicópteros a 0,87 do tamanho. Sem abrir o jogo.  node --test testes/unit/aeronaves_escala.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const P = path.join(__dirname, '../../pack/kubejs'), le = f => fs.readFileSync(path.join(P, f), 'utf8')
function carrega(fs_, java) {
  const log = [], ev = {}, on = (n, f) => { (ev[n] = ev[n] || []).push(f) }, item = (id, nbt) => ({ id, nbt }), receitas = []
  const recipes = { shaped: (r, p, k) => ({ id: i => receitas.push({ r, p, k, i }) }) }
  const c = vm.createContext({ Math, Object, Number, String, console: { info() {}, warn: e => log.push(e), error: e => log.push(e) }, Platform: { isLoaded: () => true, isClientEnvironment: () => false }, Java: { loadClass: n => java[n] || function () {} },
    ForgeEvents: { onEvent: on }, ForgeModEvents: { onEvent: on }, StartupEvents: { registry() {} }, ServerEvents: { recipes: f => f(recipes) }, Item: { of: item } })
  c.global = {}; fs_.forEach(f => vm.runInContext(le(f), c)); return { c, G: c.global, log, receitas, dispara: n => (ev[n] || []).forEach(f => f({})) }
}

test('helicópteros a 0,87 uma vez só; as outras aeronaves ficam iguais', () => {
  const lista = l => ({ l, size() { return l.length }, get: i => l[i], set(i, v) { l[i] = v } }), rec = (...k) => function (...v) { k.forEach((n, i) => { this[n] = () => v[i] }) }
  const Pos = rec('x', 'y', 'z', 'yaw', 'pitch', 'roll'), Caj = rec('width', 'height', 'x', 'y', 'z'), nave = () => { const a = lista([lista([new Pos(0, 0.925, 1.55, 0, 0, 0)])]), c = lista([new Caj(2, 2, 0, 1.6, -8)]); return { a, c, getPassengerPositions: () => a, getBoundingBoxes: () => c, getTrails: () => lista([]), getWeaponMounts: () => new Map() } }
  const R = new Map(['bell206_olive', 'bell47g', 'comanche_red', 'skyhawk_blue'].map(n => ['civilian_aviation:' + n, nave()])), m = 'immersive_aircraft.entity.misc.'
  const h = carrega(['startup_scripts/aeronaves_escala.js'], { 'immersive_aircraft.data.VehicleDataLoader': { REGISTRY: { forEach: f => R.forEach((d, id) => f(id, d)) } }, 'java.util.WeakHashMap': function () { const q = new Map(); return { containsKey: k => q.has(k), put: (k, v) => q.set(k, v) } }, [m + 'PositionDescriptor']: Pos, [m + 'BoundingBoxDescriptor']: Caj })
  h.dispara('net.minecraftforge.event.TagsUpdatedEvent'); h.dispara('net.minecraftforge.event.TagsUpdatedEvent'); assert.deepEqual(h.log, [])
  const y = n => R.get('civilian_aviation:' + n).a.get(0).get(0).y(); assert.deepEqual(['bell206_olive', 'bell47g', 'comanche_red', 'skyhawk_blue'].map(y), [0.598, 0.782, 0.755, 0.925])
  assert.ok(Math.abs(R.get('civilian_aviation:bell47g').c.get(0).z() + 6.96) < 1e-9)
})
test('no arranque ninguém chama console.error', () => { assert.ok(!/console\.error/.test(le('startup_scripts/aeronaves_escala.js'))) })
