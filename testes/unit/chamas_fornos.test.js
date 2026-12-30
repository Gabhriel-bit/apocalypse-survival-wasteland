// A chama do forno nasce na boca do modelo e o vento não a leva.  node --test testes/unit/chamas_fornos.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const PACK = path.join(process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), 'pack'), WORLD = path.join(PACK, 'resourcepacks/Apocalypse Survival - World/assets')
const c = require(path.join(PACK, 'kubejs/client_scripts/chamas_fornos.js')), perto = (a, b) => Math.abs(a - b) < 1e-6
const modelo = id => JSON.parse(fs.readFileSync(path.join(WORLD, id.split(':')[0], 'models/block', id.split(':')[1] + '_on.json'), 'utf8')).elements

test('todo forno com modelo próprio que solta chama tem a sua boca', () => {
  const nossos = fs.readdirSync(path.join(WORLD, 'ironfurnaces/blockstates')).filter(f => f.endsWith('_furnace.json')).map(f => 'ironfurnaces:' + f.slice(0, -5))
  assert.deepEqual(Object.keys(c.CHF_BOCA).sort(), nossos.concat('minecraft:furnace').sort())
})
test('a boca é a do modelo: a caixa de baixo acaba onde ela começa, e a de cima começa onde ela acaba', () => {
  for (const id in c.CHF_BOCA) {
    const b = c.CHF_BOCA[id], e = modelo(id), tem = (de, ate) => e.some(q => q.from.every((v, i) => de[i] === null || perto(v, de[i])) && q.to.every((v, i) => ate[i] === null || perto(v, ate[i])))
    assert.ok(tem([0, 0, 0], [16, b[1], null]), id + ' embaixo'); assert.ok(tem([0, b[3], 0], [16, 16, null]), id + ' em cima')
    assert.ok(tem([0, b[1], 0], [b[0], b[3], null]), id + ' de um lado'); assert.ok(tem([b[2], b[1], 0], [16, b[3], null]), id + ' do outro')
  }
})
// a rotação que o jogo faz no modelo: y = 90 leva o norte para o leste
const GIRO = { north: (x, z) => [x, z], east: (x, z) => [-z, x], south: (x, z) => [-x, -z], west: (x, z) => [z, -x] }
test('nas quatro direções a chama cai dentro da boca, na frente do bloco', () => {
  for (const id in c.CHF_BOCA) for (const l in c.CHF_LADO) for (const a of [0, 0.5, 1]) for (const b of [0, 1]) {
    const m = c.CHF_BOCA[id], p = c.chfPonto(m, l, -7, 64, 12, a, b), y = (p[1] - 64) * 16
    const q = GIRO[{ north: 'north', east: 'west', south: 'south', west: 'east' }[l]](p[0] + 6.5, p[2] - 12.5)      // de volta ao modelo virado para o norte
    const x = (q[0] + 0.5) * 16
    assert.ok(perto(q[1], -0.52), `${id} ${l} frente ${q[1]}`); assert.ok(x > m[0] + 1 && x < m[2] - 1, `${id} ${l} x ${x}`); assert.ok(y > m[1] + 1 && y < m[3] - 1.5, `${id} ${l} y ${y}`)
  }
})
test('a chama do mod é reconhecida em cada lado, também com o desvio de 0.05 que o jogo dá, e a de uma tocha não é', () => {
  for (const l in c.CHF_LADO) for (const v of [-0.05, 0, 0.05]) for (const h of [-0.05, 0.42]) for (const s of [-0.3, 0, 0.3]) {
    const d = c.CHF_LADO[l], de = c.chfDonos(10.5 + d[0] * (0.52 + v) + (d[0] ? 0 : s), 70 + h, -4.5 + d[1] * (0.52 + v) + (d[1] ? 0 : s))
    assert.ok(de.some(q => q.join() == [10, 70, -5, l].join()), `${l} ${v} ${h} ${s}`)
    for (const q of de) assert.ok(q[3] == l || q[0] != 10 || q[2] != -5, 'o mesmo forno só solta chama pela frente')
  }
  for (const v of [-0.05, 0, 0.05]) assert.deepEqual(c.chfDonos(10.5 + v, 70.7, -4.5 - v), [])
})
