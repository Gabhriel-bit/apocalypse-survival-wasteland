// Livro de quests com a tela do tablet: o script numa tela de mentira e o tema conferido com o pack.   node --test testes/unit/livro_tablet.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), A = path.join(R, 'pack/kubejs/assets'), le = p => fs.readFileSync(p, 'utf8')
const TEMA = le(path.join(A, 'ftbquests/ftb_quests_theme.txt')), JS = path.join(R, 'pack/kubejs/startup_scripts/livro_tablet.js')

test('lugar, zoom, vista guardada, cores e casas, em três tamanhos de tela', () => {
  const c = vm.createContext({})
  let r
  for (const f of [path.join(__dirname, 'falso/livro.js'), JS, path.join(__dirname, 'falso/livro_uso.js')]) r = vm.runInContext(le(f), c, { filename: f })
  assert.deepStrictEqual(JSON.parse(r), [])
})

test('abre no capítulo do objetivo, com as quests à vista', () => {
  const c = vm.createContext({})
  let r
  for (const f of [path.join(__dirname, 'falso/livro.js'), JS, path.join(__dirname, 'falso/livro_abre.js')]) r = vm.runInContext(le(f), c, { filename: f })
  assert.deepStrictEqual(JSON.parse(r), [])
})

test('todo título de capítulo tem o próprio texto nos três idiomas, e o da história está traduzido', () => {
  const d = path.join(R, 'pack/config/ftbquests/quests/chapters'), T = {}
  for (const l of ['en_us', 'es_es', 'pt_br']) { T[l] = {}; for (const p of fs.readdirSync(A)) { const f = path.join(A, p, 'lang', l + '.json'); if (fs.existsSync(f)) Object.assign(T[l], JSON.parse(le(f))) } }
  for (const f of fs.readdirSync(d)) { const k = /^\ttitle: "\{([\w.]+)\}"/m.exec(le(path.join(d, f))); assert.ok(k, f); for (const l in T) assert.ok(T[l][k[1]], f + ' ' + l) }
  const k = /^\ttitle: "\{([\w.]+)\}"/m.exec(le(path.join(d, 'historia.snbt')))[1]
  assert.strictEqual(new Set(Object.values(T).map(t => t[k])).size, 3)
})

test('um erro desliga só o script, avisa uma vez e não derruba a tela', () => {
  const c = vm.createContext({})
  vm.runInContext(le(path.join(__dirname, 'falso/livro.js')), c); vm.runInContext(le(JS), c)
  const e = vm.runInContext("PINTA({ getScreen: function () { throw 'mudou' } }); PINTA({ getScreen: function () { throw 'mudou' } }); JSON.stringify([global.LIVRO, ERRORES.length])", c)
  assert.deepStrictEqual(JSON.parse(e), [false, 1])
})

test('cada capítulo do pack tem o seu espaçamento no tema, e nenhum sobra', () => {
  const d = path.join(R, 'pack/config/ftbquests/quests/chapters')
  const ids = fs.readdirSync(d).map(f => /^\s*id: "([0-9A-F]+)"/m.exec(le(path.join(d, f)))[1]).sort()
  assert.deepStrictEqual([...TEMA.matchAll(/^\[([0-9A-F]{16})\]/gm)].map(m => m[1]).sort(), ids)
})

test('toda textura do tema e do script existe', () => {
  const t = new Set([...TEMA.matchAll(/apocalypse:(textures\/[\w/]+\.png)/g)].map(m => m[1]))
  for (const n of /\[('boton'[^\]]*)\]/.exec(le(JS))[1].match(/\w+/g)) t.add('textures/gui/livro/' + n + '.png')
  assert.ok(t.size > 15)
  assert.deepStrictEqual([...t].filter(p => !fs.existsSync(path.join(A, 'apocalypse', p))), [])
})

test('os três idiomas têm as mesmas chaves, e o script usa todas', () => {
  const l = ['en_us', 'es_es', 'pt_br'].map(n => Object.keys(JSON.parse(le(path.join(A, 'apocalypse_livro/lang', n + '.json')))).sort()), js = le(JS)
  assert.deepStrictEqual(l[0], l[1]); assert.deepStrictEqual(l[0], l[2])
  for (const k of l[0]) assert.ok(js.includes("'" + k.split('.').pop() + "'") || js.includes(k), k)
})
