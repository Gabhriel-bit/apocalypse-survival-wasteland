// Defensa de base, cálculo puro: formas por aguante, grietas, guardado y columnas que toca un zombie.   node --test testes/unit/defensa.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), vm = require('vm'), fs = require('fs'), path = require('path')
const K = path.join(__dirname, '../../pack/kubejs'), nada = () => {}, ev = new Proxy({}, { get: () => nada })
const c = vm.createContext({ console, Java: { loadClass: () => class { constructor() {} } }, ServerEvents: ev, BlockEvents: ev, StartupEvents: ev, ItemEvents: ev, EntityEvents: ev, NetworkEvents: ev, Platform: { isClientEnvironment: () => false } })
c.global = c
for (const f of ['startup_scripts/defensa.js', 'server_scripts/defensa.js']) vm.runInContext(fs.readFileSync(path.join(K, f), 'utf8'), c, { filename: f })
const T = c.DEFENSA.PIEZA, S = 'doomsday_decoration:sandbag'

test('el muro de 2 m baja una fila por vez y al final desaparece', () => {
  const id = h => { const i = c.defForma(T[S], h); return i < 0 ? null : T[S].f[i][1] }
  assert.deepEqual([175, 126, 125, 75, 25, 1, 0].map(id), [S, S, S + '_4', S + '_3', S + '_5', S + '_5', null])
})
test('toda forma termina en 0, baja en orden y tiene sonido y reparación', () => {
  for (const [id, P] of Object.entries(T)) {
    assert.equal(P.f.at(-1)[0], 0, id); assert.equal(P.f[0][1], id)
    for (let i = 1; i < P.f.length; i++) assert.ok(P.f[i][0] < P.f[i - 1][0], id)
    assert.ok(P.f[0][0] < P.t && P.r.length && c.DEFENSA.SONIDO[P.son], id)
  }
})
test('la grieta va de ninguna a 9 y vuelve a empezar en cada fila', () => {
  assert.equal(c.defGrieta(T[S], 175), -1); assert.equal(c.defGrieta(T[S], 125.5), 8); assert.equal(c.defGrieta(T[S], 125), -1)
  for (let h = 0.5; h <= 175; h += 0.5) { const g = c.defGrieta(T[S], h); assert.ok(g >= -1 && g <= 9) }
})
test('lo guardado vale solo si el bloque sigue siendo de esa pieza', () => {
  assert.equal(c.defLee(S + '|60', S + '_3').h, 60)
  assert.equal(c.defLee(S + '|60', 'doomsday_decoration:hesco').h, 900)
  assert.equal(c.defLee('', S + '_2').h, 100)
  assert.equal(c.defLee('apocalypse:door_bar|20', 'apocalypse:door_bar_open').h, 20)
  assert.equal(c.defLee('', 'minecraft:stone'), null)
})
test('un zombie toca lo que tiene adelante, y en diagonal también cada costado', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(c.defDelante(0.5, 0.5, 0, 10))), [[0.5, 1.35], [0.5, 1.3]])
  assert.equal(c.defDelante(0.5, 0.5, 5, 5).length, 3)
  assert.equal(c.defDelante(0.5, 0.5, 0.1, 0.1).length, 0)
})
test('de lejos llega al muro desde el borde del bloque pegado, y nunca a dos bloques', () => {
  const celdas = (f, x, z, dx, dz) => f(x, z, dx, dz).map(q => q.map(Math.floor).join())
  assert.ok(!celdas(c.defDelante, 0.5, -6.01, 0, -4).includes('0,-8'), 'así fallaba: a 1,0 del muro no lo tocaba')
  assert.ok(celdas(c.defDelanteLejos, 0.5, -6.01, 0, -4).includes('0,-8'))
  for (let x = 0; x < 1; x += 0.05) for (let z = 0; z < 1; z += 0.05) for (let a = 0; a < 6.28; a += 0.1)
    for (const q of c.defDelanteLejos(x, z, Math.cos(a) * 9, Math.sin(a) * 9)) assert.ok(q.every(v => v >= -1 && v < 2), [x, z, a, q].join(' '))
})
// mundo mínimo: un muro en z = -8, la celda del medio dice qué hay entre el mob y el muro
function pasada(zs, enMedio) {
  const id = (x, y, z) => x == 0 && z == -8 && y < 202 ? S : 'minecraft:air', golpes = [], gente = zs.map(z => ({ getX: () => 0.5, getY: () => 200, getZ: () => z, getMaxHealth: () => 20, swing: nada, getId: () => z, isMonster: () => true, isAlive: () => true }))
  const nivel = { getBlock: (x, y, z) => ({ id: id(x, y, z), x, y, z, dimension: 'd' }), getEntitiesWithin: () => ({ size: () => gente.length, get: i => gente[i] }), clip: () => ({ getType: () => 'BLOCK', getBlockPos: () => ({ getX: () => 0, getY: () => 200, getZ: () => enMedio ? -7 : -8 }) }) }
  const jugador = { isSpectator: () => false, level: nivel, getBoundingBox: () => ({ inflate: nada }), isAlive: () => true, getX: () => 0.5, getZ: () => -10 }
  gente.forEach(e => { e.level = nivel; e.getTarget = () => jugador })
  const antes = [c.defCambia, c.defSuena]; c.defCambia = (s, b, n) => golpes.push(n); c.defSuena = nada
  c.defPasada({ getPlayers: () => ({ size: () => 1, get: () => jugador }) })
  ;[c.defCambia, c.defSuena] = antes
  return golpes.reduce((a, b) => a + b, 0)
}
test('uno solo en el borde golpea como uno pegado; una segunda fila no suma; a través de otro bloque no llega', () => {
  assert.equal(pasada([-6.7]), 0.5); assert.equal(pasada([-6.01]), 0.5)
  assert.equal(pasada([-6.7, -6.01]), 0.5); assert.equal(pasada([-6.01, -6.7]), 0.5)
  assert.equal(pasada([-6.7, -6.6, -6.5]), 1.5)
  assert.equal(pasada([-6.01], true), 0); assert.equal(pasada([-5.9]), 0)
})
test('la tranca cuenta si estuvo puesta toda la noche', () => {
  assert.ok(c.defAguanto(3 * 24000 + 13000, 4)); assert.ok(c.defAguanto(0, 4))
  assert.ok(!c.defAguanto(3 * 24000 + 13001, 4)); assert.ok(!c.defAguanto(-1, 4))
})
