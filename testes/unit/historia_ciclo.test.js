// La historia avanza sola: por día, por llegar a un lugar y por eventos. node --test testes/unit/historia_ciclo.test.js
// Pasó en el juego: el ciclo no corría para nadie. La lista de jugadores es de Java y su forEach da solo el jugador, sin el índice; en Node, con una lista común, no se veía.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')
const RAIZ = path.resolve(__dirname, '..', '..'), S = path.join(RAIZ, 'pack/kubejs/server_scripts'), A = path.join(__dirname, 'apoio_historia')
const ARCHIVOS = [path.join(A, 'antes.js'), ...['historia_motor.js', 'historia_lugares.js', 'historia_actos.js', 'historia_libro.js', 'historia_sec_smoke.js', 'historia_mundo.js'].map(f => path.join(S, f)), path.join(A, 'prueba.js')]

function mira(r) {
  assert.deepEqual(r.err, []); assert.equal(r.turnos, 60, 'cada jugador, una vez por segundo')
  assert.deepEqual(r.nada, [], 'sin hacer nada no avanza'); assert.ok(r.escena.includes('a1_turno'), 'después de ver la escena del ómnibus'); assert.deepEqual(r.beto, [], 'el otro jugador no la vio')
  assert.ok(r.dia.includes('a1_june'), 'por el paso de los días'); assert.ok(r.recibe > 0, 'y le llega el premio')
  assert.ok(r.llega.includes('a2_llega'), 'por llegar a la escuela'); assert.ok(r.evento.includes('smoke_see'), 'por un evento de otro script'); assert.deepEqual(r.caro, [], 'un espectador no avanza')
}
// Pasó en una prueba: la búsqueda ya se había dado por terminada, el aviso le pedía el nombre a la que ya no estaba y fallaba también
function avisa(r) {
  assert.deepEqual(r.cae, [], 'el error no sale del tic'); assert.deepEqual(r.toca, [1, 1], 'a quien le tocaba en ese tic le toca igual')
  assert.equal(r.aviso.length, 1, 'se avisa una sola vez: ' + r.aviso); assert.match(r.aviso[0], /^\[Historia\] search at smoke_casa: /); assert.equal(r.busca, false, 'y la búsqueda queda libre')
}
// lo mismo que Ciclo.java, para cuando no hay Java: la lista se porta como la de Java en lo que importa
function finge() {
  class Lista { constructor(l) { this.l = l } forEach(f) { for (const p of this.l) f(p) } some(f) { return this.l.some(p => f(p)) } size() { return this.l.length } get(i) { return this.l[i] } }
  const nbt = () => { const m = {}; return { contains: k => k in m, put: (k, v) => { m[k] = v }, getCompound: k => m[k] || nbt(), getString: k => m[k] || '', putString: (k, v) => { m[k] = v }, getInt: k => m[k] || 0, putInt: (k, v) => { m[k] = v }, getBoolean: k => !!m[k], remove: k => { delete m[k] } } }
  const lv = { hora: 1000, dimension: 'minecraft:overworld', getDayTime: () => lv.hora, hasChunk: () => false }, l = []
  const s = { nbt, persistentData: nbt(), overworld: () => lv, runCommandSilent: () => 0, get players() { return new Lista(l) } }
  s.entra = n => { const e = new Set(), recibe = [], p = { x: 9000, z: 9000, vivo: true, mira: false, username: n, server: s, level: lv, persistentData: nbt(), recibe: { size: () => recibe.length }, stages: { has: x => e.has(x), add: x => e.add(x) }, getUuid: () => n, isAlive: () => p.vivo, isSpectator: () => p.mira, isRemoved: () => false, getX: () => p.x, getZ: () => p.z, distanceToEntity: o => Math.hypot(p.x - o.x, p.z - o.z), getInventory: () => ({ getContainerSize: () => 0 }), give: i => { recibe.push(i) }, sendData: c => { recibe.push(c) } }; l.push(p); return p }
  return s
}
describe('la historia avanza sola', () => {
  test('con una lista que se porta como la de Java', () => {
    const c = vm.createContext({ SERVIDOR: finge() }); let r; ARCHIVOS.forEach(f => { r = vm.runInContext(fs.readFileSync(f, 'utf8'), c, { filename: f }) }); r = JSON.parse(r); mira(r); avisa(r)
  })
  test('en el Rhino del pack, con servidor y jugadores de Java', t => {
    const r = require('./apoio_historia/rhino').corre(ARCHIVOS); if (!r) return t.skip('falta Java o el Rhino del pack (APOC_FERRAMENTAS)'); mira(r); avisa(r)
  })
  test('ningún script pide el índice al recorrer una lista del juego', () => {
    const mal = [], d = path.join(RAIZ, 'pack/kubejs')
    for (const c of ['server_scripts', 'startup_scripts', 'client_scripts']) for (const f of fs.readdirSync(path.join(d, c), { recursive: true }).filter(f => f.endsWith('.js'))) fs.readFileSync(path.join(d, c, f), 'utf8').split('\n').forEach((l, i) => {
      if (/(\bplayers|getPlayers\(\)|getAllLevels\(\)|getEntities\(\)|getEntitiesWithin\(.*\))\.(forEach|map|filter|some|every|find|findIndex)\(\s*(\(\s*\w+\s*,|function\s*\(\s*\w+\s*,)/.test(l)) mal.push(f + ':' + (i + 1))
    })
    assert.deepEqual(mal, [])
  })
})
