// O papel de cada lugar: de que móvel sai, uma vez só, e que todo texto existe nos três idiomas.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { carrega, RAIZ } = require('./ambiente')
const s = carrega(['server_scripts/notas_datos.js', 'server_scripts/notas_lugares.js'])
const D = s.global.NOTAS_SITIO
const LOTE = [['farm', 0, 0, 48, 48, [[5, 1, 5], [9, 1, 9]]]]
const conta = () => { const n = {}; return k => n[k] = (n[k] || 0) + 1 }
const nada = () => false, tudo = () => true

test('sai do móvel escolhido e não dos outros enquanto ele está de pé', () => {
  assert.equal(s.notaEscolhe(LOTE, 5, 1, 5, nada, tudo, conta()), 'farm')
  assert.equal(s.notaEscolhe(LOTE, 20, 1, 20, nada, tudo, conta()), null)
  assert.equal(s.notaEscolhe(LOTE, 60, 1, 5, nada, tudo, conta()), null, 'fora do lote')
})
test('se a ruína levou o melhor, passa ao seguinte; se levou todos, sai do que se está revistando', () => {
  assert.equal(s.notaEscolhe(LOTE, 9, 1, 9, nada, (x) => x == 9, conta()), 'farm')
  assert.equal(s.notaEscolhe(LOTE, 20, 1, 20, nada, nada, conta()), 'farm')
})
test('quem revista muitos móveis sem achar o escolhido leva o papel igual', () => {
  const c = conta(), r = []
  for (let i = 0; i < 6; i++) r.push(s.notaEscolhe(LOTE, 20, 1, 20 + i, nada, tudo, c))
  assert.deepEqual(r, [null, null, null, null, null, 'farm'])
})
test('o mesmo texto não sai duas vezes', () => assert.equal(s.notaEscolhe(LOTE, 5, 1, 5, k => k == 'farm', tudo, conta()), null))
test('dois lugares no mesmo prédio: cada um com o seu papel', () => {
  const l = [['church', 0, 0, 48, 48, [[1, 1, 1]]], ['cemetery', 0, 0, 48, 48, [[2, 1, 2]]]]
  assert.equal(s.notaEscolhe(l, 2, 1, 2, nada, tudo, conta()), 'cemetery')
  assert.equal(s.notaEscolhe(l, 1, 1, 1, nada, tudo, conta()), 'church')
})
test('a mesma peça com a parede de outra região usa os mesmos móveis', () => {
  const id = Object.keys(D).find(k => k.startsWith('pueblo_comercios'))
  assert.ok(id); assert.equal(s.notaDados(id.replace('pueblo_', 'ridge_')), D[id]); assert.equal(s.notaDados('nao_existe'), null)
})
test('todo lugar tem móveis dentro do seu pedaço, e a peça existe no pack', () => {
  for (const id in D) {
    assert.ok(fs.existsSync(path.join(RAIZ, 'data/apocalypse/lostcities/multibuildings', id + '.json')), id)
    for (const [k, x0, z0, x1, z1, c] of D[id]) {
      assert.ok(c.length >= 2, id + ' ' + k)
      for (const [x, , z] of c) assert.ok(x >= x0 && x < x1 && z >= z0 && z < z1, id + ' ' + k)
    }
  }
})
test('todo papel tem título e texto nos três idiomas, e o livro leva a chave', () => {
  const chaves = new Set(Object.values(D).flat().map(l => l[0]))
  assert.ok(chaves.size >= 44, String(chaves.size))
  for (const i of ['en_us', 'es_es', 'pt_br']) {
    const t = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/apocalypse_story/lang', i + '.json'), 'utf8'))
    for (const k of chaves) for (const q of ['title', 'note']) assert.ok(t[`apocalypse.place.${k}.${q}`], `${i} ${k}.${q}`)
  }
})
