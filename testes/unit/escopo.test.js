// A prova «variável usada fora do bloco» recebe pastas: a lista dos scripts inteira passou do limite de uma linha de comando do Windows
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), { spawnSync } = require('child_process')
const RAIZ = path.join(__dirname, '..', '..'), roda = (...a) => spawnSync(process.execPath, ['--expose-internals', path.join(RAIZ, 'testes', 'junto', 'escopo.js'), ...a], { encoding: 'utf8' })

test('uma pasta vale por todos os scripts dela, também os das subpastas', () => {
  const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'escopo-'))
  try {
    fs.mkdirSync(path.join(d, 'dentro')); fs.writeFileSync(path.join(d, 'bom.js'), 'var a = 1\nconsole.info(a)\n'); fs.writeFileSync(path.join(d, 'nota.txt'), '{{{')
    assert.equal(roda(d).status, 0)
    fs.writeFileSync(path.join(d, 'dentro', 'ruim.js'), 'for (var i = 0; i < 2; i++) { }\nconsole.info(i)\n')
    const r = roda(d); assert.equal(r.status, 1); assert.match(r.stdout, /dentro\/ruim\.js:2 usa i fora do bloco/)
  } finally { fs.rmSync(d, { recursive: true }) }
})
test('sem nenhum script não passa por boa', () => { const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'escopo-')); try { assert.equal(roda(d).status, 2) } finally { fs.rmSync(d, { recursive: true }) } })
test('REGRESSÃO: no cabeçalho do for uma variável não vê as outras (o posto 3 deixava o vale sem estradas)', () => {
  const d = fs.mkdtempSync(path.join(require('os').tmpdir(), 'escopo-')), a = path.join(d, 'a.js'), prova = t => { fs.writeFileSync(a, t); return roda(a) }
  try {
    for (const t of ['function f(q) { for (var p = q.p, n = p.length, j = 0; j < n; j++) g(p[j]) }', 'function f(q) { var p = q; for (var p = q.p, n = p.length; n--;) g(p[n]) }', 'for (var p = [1], t = () => p.length, j = 0; j < t(); j++) g(j)'])
      { const r = prova(t); assert.equal(r.status, 1, t); assert.match(r.stdout, /a\.js:1 usa p fora do bloco/) }
    for (const t of ['function f(q) { var p = q.p, n = p.length; for (var j = 0, m = n; j < m; j++) g(p[j]) }', 'for (var p = [1], t = p => p.length, j = 0; j < 2; j++) g(p, t)'])
      assert.equal(prova(t).status, 0, t)
  } finally { fs.rmSync(d, { recursive: true }) }
})
