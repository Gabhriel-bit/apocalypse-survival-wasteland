// Scripts de arranque: um único erro neles impede o jogo e o servidor de abrir.   node --test testes/unit/arranque.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path')
const D = path.join(__dirname, '../../pack/kubejs/startup_scripts')
// Nos construtores de bloco e item do KubeJS 2001.6.5 estes nomes são campos: q.lootTable = l => ..., nunca q.lootTable(...).
// Tirados com javap -public de BuilderBase, BlockBuilder, ItemBuilder e suas subclasses, menos os que também existem como método.
const CAMPOS = new Set(('afterFallenOnCallback anim armorTier armorType attachments attributes blockBuilder blockEntityInfo blockStateProperties blockstateJson canBeReplacedFunction ' +
  'clientTicker customShape defaultStateModification defaultTags dummyBuilder entityType eventHandlers explodedCallback fallOnCallback foodBuilder id itemBuilder lootTable mapColorFn ' +
  'mirrorStateModification nameGetter pickBlockCallback placementStateModification randomTickCallback rotateStateModification serverTicker stepOnCallback toolTier').split(' '))

// fim do parêntese que abre em i, sem contar os que estão dentro de texto
function fecha(s, i) {
  for (let n = 0, q = null; i < s.length; i++) {
    const c = s[i]
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue }
    if (c === '"' || c === "'" || c === '`') q = c
    else if (c === '(') n++
    else if (c === ')' && --n === 0) return i + 1
  }
  return s.length
}
// [nome, posição] de cada chamada encadeada a partir de i
function cadeia(s, i) {
  const r = []
  for (let m; (m = /^\s*\.\s*(\w+)\s*(\()?/.exec(s.slice(i))); ) { if (!m[2]) break; r.push([m[1], i]); i = fecha(s, i + m[0].length - 1) }
  return r
}
function erros(s) {
  s = s.replace(/\/\*[^]*?\*\/|(^|\s)\/\/[^\n]*/g, t => t.replace(/[^\n]/g, ' '))
  const r = [], nomes = new Set()
  for (const m of s.matchAll(/(?:(?:const|let|var)\s+(\w+)\s*=\s*)?\bevent\.create\s*\(/g)) {
    if (m[1]) nomes.add(m[1])
    r.push(...cadeia(s, fecha(s, m.index + m[0].length - 1)))
  }
  for (const n of nomes) for (const m of s.matchAll(new RegExp('(?<![\\w.])' + n + '(?=\\s*\\.)', 'g'))) r.push(...cadeia(s, m.index + n.length))
  return r.filter(([n]) => CAMPOS.has(n)).map(([n, i]) => s.slice(0, i).split('\n').length + ': ' + n)
}

test('nenhum script de arranque chama um campo do KubeJS como se fosse função', () => {
  let criam = 0
  for (const a of fs.readdirSync(D).filter(a => a.endsWith('.js'))) {
    const s = fs.readFileSync(path.join(D, a), 'utf8')
    if (s.includes('event.create(')) criam++
    assert.deepEqual(erros(s), [], a)
  }
  assert.ok(criam > 10, criam + ' scripts criam blocos ou itens')
})
test('a revisão pega o erro, na cadeia e pela variável, e aceita a forma certa', () => {
  assert.deepEqual(erros("x\nconst q = event.create('a:' + f(1), 'cardinal').displayName(\"(\").lootTable(l => l.addPool(p => {})).box(1)"), ['2: lootTable'])
  assert.deepEqual(erros("let q = event.create('a')\nq.hardness(1).lootTable(l => {})"), ['2: lootTable'])
  assert.deepEqual(erros("const q = event.create('a').box(1); q.lootTable = l => l.addPool(p => {}) // .lootTable(x)\nq.noCollision(); outro.id(3)"), [])
})

test('ninguém pede getGameTime() direto ao mundo: o Rhino não acha e o evento inteiro se perde', () => {
  const K = path.join(D, '..')
  for (const d of ['startup_scripts', 'server_scripts', 'client_scripts']) for (const a of fs.readdirSync(path.join(K, d)).filter(a => a.endsWith('.js'))) {
    const s = fs.readFileSync(path.join(K, d, a), 'utf8').replace(/\/\*[^]*?\*\/|\/\/[^\n]*/g, '')
    assert.doesNotMatch(s.replace(/getLevelData\(\)\.getGameTime\(/g, ''), /\.getGameTime\(/, d + '/' + a)
  }
})
