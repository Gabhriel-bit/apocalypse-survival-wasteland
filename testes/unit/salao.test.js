// Ginásio e salão: desenho completo, medidas reais e nomes nas três línguas.  node --test testes/unit/salao.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const K = path.join(__dirname, '../../pack/kubejs'), A = K + '/assets/apocalypse', le = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const ID = ['weight_bench', 'squat_rack', 'salon_dryer'], elementos = id => { const m = le(`${A}/models/block/${id}.json`); return m.elements }
const mede = (l, i) => (Math.max(...l.map(e => e.to[i])) - Math.min(...l.map(e => e.from[i]))) / 16

test('cada bloco tem as quatro direções, o modelo, a textura e o registro', () => {
  const js = fs.readFileSync(K + '/startup_scripts/ginasio_e_salao.js', 'utf8')
  for (const id of ID) {
    assert.ok(js.includes(`'apocalypse:${id}', 'cardinal'`)); assert.equal(Object.keys(le(`${A}/blockstates/${id}.json`).variants).length, 4); assert.ok(le(`${A}/models/item/${id}.json`).parent)
    for (const e of elementos(id)) for (const q of [...e.from, ...e.to]) assert.ok(q >= -16 && q <= 32, id)      // fora disso o jogo recusa o modelo
  }
  for (const t of ['gym', 'salon_dryer']) assert.ok(fs.existsSync(`${A}/textures/block/${t}.png`))
})
test('a barra tem 2,20 m, a gaiola 2,20 de altura e o capacete 0,40 por 0,30', () => {
  assert.ok(Math.abs(mede(elementos('squat_rack'), 0) - 2.2) < 0.01)
  assert.ok(Math.abs(mede(elementos('squat_rack'), 1) - 2.2) < 0.01)
  const casco = elementos('salon_dryer').filter(e => e.to[1] <= 7.2 && e.from[2] >= 3.6 && e.to[0] <= 11.2)
  assert.ok(Math.abs(mede(casco, 0) - 0.4) < 0.01); assert.ok(Math.abs(mede(casco, 1) - 0.3) < 0.01)
})
test('os nomes existem e são diferentes nas três línguas', () => {
  const n = ['en_us', 'es_es', 'pt_br'].map(l => le(`${K}/assets/apocalypse_salao/lang/${l}.json`)); for (const id of ID) assert.equal(new Set(n.map(x => x['block.apocalypse.' + id])).size, 3, id)
})
