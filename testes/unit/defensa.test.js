// Defensa de base, cálculo puro: formas por aguante, grietas, guardado y columnas que toca un zombie.   node --test testes/unit/defensa.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), vm = require('vm'), fs = require('fs'), path = require('path')
const K = path.join(__dirname, '../../pack/kubejs'), nada = () => {}, ev = new Proxy({}, { get: () => nada })
const c = vm.createContext({ console, Java: { loadClass: () => ({}) }, ServerEvents: ev, BlockEvents: ev, StartupEvents: ev, ItemEvents: ev, EntityEvents: ev, NetworkEvents: ev, Platform: { isClientEnvironment: () => false } })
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
test('la tranca cuenta si estuvo puesta toda la noche', () => {
  assert.ok(c.defAguanto(3 * 24000 + 13000, 4)); assert.ok(c.defAguanto(0, 4))
  assert.ok(!c.defAguanto(3 * 24000 + 13001, 4)); assert.ok(!c.defAguanto(-1, 4))
})
