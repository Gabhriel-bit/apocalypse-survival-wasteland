'use strict'
// Cada prédio comum tem a versão da região, com o mesmo tamanho; se faltasse, a cidade ficaria com um lote vazio.
const test = require('node:test')
const assert = require('node:assert')
const fs = require('node:fs')
const path = require('node:path')
const SERVER = path.join(__dirname, '..', '..', 'pack', 'kubejs', 'server_scripts')
const MULTI = path.join(SERVER, '..', 'data', 'apocalypse', 'lostcities', 'multibuildings')
const { paredeDaRegiao, PAREDE_REGIOES } = require(path.join(SERVER, 'a_paredes_region.js'))
const { VZ_PIEZAS } = require(path.join(SERVER, 'a_valle_zona.js'))
const le = id => { const p = path.join(MULTI, id + '.json'); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null }

test('toda peça do vale tem a sua versão em cada região', () => {
  let trocadas = 0
  for (const [id] of VZ_PIEZAS) for (const r of Object.keys(PAREDE_REGIOES)) {
    const base = le(id), n = paredeDaRegiao(id, r); if (!base) continue
    const v = le(n); assert.ok(v, n); assert.deepStrictEqual([v.dimx, v.dimz], [base.dimx, base.dimz], n); if (n !== id) trocadas++
  }
  assert.ok(trocadas >= 50, String(trocadas))
})

test('em Larkin e nos prédios que são iguais em todo lugar, nada muda', () => {
  for (const [id] of VZ_PIEZAS) assert.strictEqual(paredeDaRegiao(id, 'haven'), id)
  for (const id of ['pueblo_comisaria_0_3n', 'pueblo_deposito', 'larkin_plaza_0_3', 'aceria']) assert.strictEqual(paredeDaRegiao(id, 'mills'), id)
})

test('o vale usa a versão da região ao colocar a peça', () => {
  assert.match(fs.readFileSync(path.join(SERVER, 'valle_datos.js'), 'utf8'), /'apocalypse:' \+ paredeDaRegiao\(VZ_PIEZAS\[q\[0\]\]\[0\], k\)/)
})
