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
