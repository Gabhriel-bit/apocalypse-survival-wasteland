// Um java.lang.Boolean que sai de um método genérico (BlockState.getValue, Option.get...) chega ao script como objeto. Conferido no Rhino do pack:
// if, !, &&, || e == leem o valor certo, mas Boolean(v) dá true até com false, e o mesmo acontece com o que uma função devolve a filter, some, every ou find.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path')
const { RAIZ } = require('./ambiente')
const RUINS = [/\bBoolean\(\s*[\w.$]+(?:\([^()]*(?:\([^()]*\)[^()]*)*\)[\w.$]*)*\.getValue\([^()]*\)\s*\)/, /\bBoolean\([^;]*\.get\(\)\s*\)/,
  /\.(?:filter|some|every|find|findIndex)\(\s*\(?[\w, ]*\)?\s*=>(?!\s*(?:String|Number)\()[^;{}=<>!]*(?:\.getValue\([^()]*\)|\.get\(\))\s*\)/]
const acusa = s => s.split('\n').map((l, i) => [i + 1, l.replace(/(^|\s)\/\/.*$/, '')]).filter(([, l]) => RUINS.some(r => r.test(l))).map(q => q[0])

test('nenhum script pergunta a um valor de Java com Boolean(...) nem o devolve cru a filter, some, every ou find', () => {
  const ruins = []
  for (const d of ['startup_scripts', 'server_scripts', 'client_scripts']) for (const a of fs.readdirSync(path.join(RAIZ, d)).filter(a => a.endsWith('.js')))
    acusa(fs.readFileSync(path.join(RAIZ, d, a), 'utf8')).forEach(n => ruins.push(d + '/' + a + ':' + n))
  assert.deepEqual(ruins, [], 'compare o texto: String(v) == \'true\'')
})
test('a busca acha as formas ruins e deixa passar as boas', () => {
  assert.deepEqual(acusa(['x = Boolean(b.getBlockState().getValue(P.LIT))', 'l.filter(s => s.getValue(P.LIT))', 'Boolean(o.showSubtitles().get())', 'l.some(q => q.get())'].join('\n')), [1, 2, 3, 4])
  assert.deepEqual(acusa(['if (a || b.getValue(P.O)) continue', 'String(s.getValue(P.LIT)) == \'true\'', 'l.filter(s => String(s.getValue(P.X)) == \'a\')', 'if (o.showSubtitles().get()) f()', 'Boolean(d.getBoolean(\'v\'))'].join('\n')), [])
})

// setLookAt(entidade, a, b) tem duas formas de três dados e o KubeJS recusa a chamada: com x, y, z, a, b só há uma. O erro parava o agarre no primeiro tick e o jogador ficava preso.
const olha = s => (s.replace(/(^|\s)\/\/.*$/gm, '').match(/\.setLookAt\((?:[^()]|\((?:[^()]|\([^()]*\))*\))*\)/g) || []).filter(m => { let n = 0, k = 1; for (const q of m.slice(m.indexOf('(') + 1, -1)) { if (q == '(') n++; else if (q == ')') n--; else if (q == ',' && !n) k++ } return k != 5 })
test('setLookAt leva sempre os cinco números', () => {
  assert.equal(olha('z.getLookControl().setLookAt(p, 90, 90)').length, 1)
  assert.equal(olha('z.getLookControl().setLookAt(Number(p.getX()), Number(p.getEyeY()), Number(p.getZ()), 90, 90)').length, 0)
  const ruins = []
  for (const a of fs.readdirSync(path.join(RAIZ, 'server_scripts')).filter(a => a.endsWith('.js'))) olha(fs.readFileSync(path.join(RAIZ, 'server_scripts', a), 'utf8')).forEach(m => ruins.push(a + ': ' + m))
  assert.deepEqual(ruins, [])
})
