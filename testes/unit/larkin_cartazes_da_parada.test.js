// Os cartazes que levam da praça à parada de Larkin: existem, apontam para o lado certo e ficam onde se veem
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { servidor, B } = require('./apoio_mapa.js')
const s = servidor(), K = { c: [0, 0], m: [['a:p', 1, -3, 'plaza', 1, 3, 3], ['a:b', 13, 1, 'parada', 1, 3, 3]] }
s.ctx.F = { K }
const senda = JSON.parse(s.v('JSON.stringify(vcSenda(F.K))'))
test('há um cartaz em cada saída da praça, no meio do caminho e onde o lote da parada começa', () => {
  as.deepEqual(senda.map(q => q.slice(1)), [[0, 0, 'left', 'north'], [2, 0, 'left', 'north'], [4, 0, 'left', 'north'], [6, 0, 'ahead', 'west'], [9, 0, 'ahead', 'west'], [12, 0, 'right', 'west']])
})
test('a seta aponta para a parada, vista por quem lê', () => {
  // quem lê olha contra a face do cartaz. A esquerda de quem olha para (dx, dz) é (dz, -dx)
  const cara = { north: [0, 1], west: [1, 0] }, lado = { left: ([x, z]) => [z, -x], right: ([x, z]) => [-z, x], ahead: q => q }
  senda.forEach(([id, x, z, seta, face]) => { const d = lado[seta](cara[face]), alvo = [14.5 - x, 2.5 - z]; as.ok(d[0] * alvo[0] + d[1] * alvo[1] > 0, id) })
})
test('escolhe um lugar sem carro nem poste à frente, na altura da rua', () => {
  s.ctx.F.h = (x, z) => (x >= 96 && x < 102 && z > 8 ? 87 : 84); const c = JSON.parse(s.v('JSON.stringify(vcHueco(["w", 6, 0, "ahead", "west"], F.h))'))
  as.equal(c[1], 84); for (let u = -1; u <= 1; u++) for (let w = 0; w <= 10; w++) as.equal(s.ctx.F.h(c[0] - w, c[2] + u), 84)
})
test('sem o plano de sempre não há cartazes', () => {
  for (const m of [[], [K.m[0]], [K.m[0], ['a:b', 5, 1, 'parada', 1, 3, 3]], [K.m[0], ['a:b', 13, 5, 'parada', 1, 3, 3]]]) { s.ctx.F.K = { c: [0, 0], m }; as.equal(s.v('vcSenda(F.K).length'), 0) } as.equal(s.v('vcSenda(null).length'), 0)
})
test('os três cartazes estão registrados e têm modelo e imagem', () => {
  const l = fs.readFileSync(path.join(B, 'startup_scripts/carteles_lugar.js'), 'utf8')
  for (const d of ['left', 'ahead', 'right']) { as.ok(l.includes(`'apocalypse:way_bus_${d}'`)); ['blockstates/', 'models/block/', 'models/item/'].forEach(p => JSON.parse(fs.readFileSync(path.join(B, `assets/apocalypse/${p}way_bus_${d}.json`), 'utf8'))); as.ok(fs.existsSync(path.join(B, `assets/apocalypse/textures/block/cartel/way_bus_${d}.png`))) }
})
