// Drone de reconocimiento, cálculo puro: dirección y velocidad.   node --test testes/unit/drone_recon.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), vm = require('vm'), fs = require('fs'), path = require('path')
const K = path.join(__dirname, '../../pack/kubejs'), nada = () => {}, ev = new Proxy({}, { get: () => nada })
const c = vm.createContext({ console, Java: { loadClass: () => ({}) }, ServerEvents: ev, BlockEvents: ev, StartupEvents: ev, ItemEvents: ev, EntityEvents: ev, NetworkEvents: ev, Platform: { isClientEnvironment: () => false } })
c.global = c
for (const f of ['startup_scripts/drone_recon.js', 'server_scripts/drone_recon.js']) vm.runInContext(fs.readFileSync(path.join(K, f), 'utf8'), c, { filename: f })

test('el drone va hacia donde se mira, a 8 m por segundo también en diagonal', () => {
  const v = (...a) => [...c.drQuiere(...a)].map(n => +n.toFixed(3) + 0)
  assert.deepEqual(v(1, 0, 0, 0), [0, 0, 0.4]); assert.deepEqual(v(1, 0, 0, 90), [-0.4, 0, 0]); assert.deepEqual(v(0, 1, 0, 0), [0.4, 0, 0])
  const d = v(1, 1, 1, 37); assert.ok(Math.abs(Math.hypot(d[0], d[2]) - 0.4) < 0.002); assert.equal(d[1], 0.25)
})
