// As armas fora do pack: sem receita, fora do JEI e de tudo que dá arma; e o que fica continua podendo ser feito.  node --test testes/unit/armas_retiradas.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), le = p => fs.readFileSync(path.join(R, p), 'utf8')
const SCRIPT = 'pack/kubejs/server_scripts/tiers_armas.js', JEI = 'pack/kubejs/client_scripts/armas_retiradas_jei.js'

function receitas() {
  const feitas = {}, tiradas = new Set(), g = {}
  const cadeia = o => ({ id(i) { feitas[i] = o; return this } })
  vm.runInNewContext(le(SCRIPT), { global: g, console: { info() {} }, ServerEvents: { recipes: f => f({ remove: r => tiradas.add(r.id), custom: cadeia }) } })
  return { feitas: Object.values(feitas), tiradas, ficam: [...g.APOC_ARMAS], saem: [...g.APOC_ARMAS_RETIRADAS] }
}
const X = receitas(), armas = X.feitas.filter(r => r.result.type == 'gun')
const cita = (texto, id) => new RegExp(id.replace(/[.:]/g, '\\$&') + '(?![a-z0-9_])').test(texto)

test('saem 26 armas e ficam 102, sem repetir', () => { assert.equal(X.saem.length, 26); assert.equal(X.ficam.length, 102); assert.equal(new Set(X.saem.concat(X.ficam)).size, 128) })
test('cada arma que fica tem uma receita e nenhuma retirada tem', () => assert.deepEqual(armas.map(r => r.result.id).sort(), X.ficam.slice().sort()))
test('as 128 receitas originais dos mods são apagadas', () => assert.equal([...X.tiradas].filter(i => /:gun\//.test(i)).length, 128))
test('nenhuma receita pede uma arma retirada, e toda arma-base pode ser feita', () => {
  const pede = armas.flatMap(r => r.materials.map(m => (m.item.nbt || {}).GunId).filter(Boolean).map(b => [r.result.id, b]))
  assert.ok(pede.length > 5); assert.deepEqual(pede.filter(([, b]) => !X.ficam.includes(b)), [])
  assert.deepEqual(pede.filter(([a]) => a == 'daffas_arsenal:aksopmod'), [['daffas_arsenal:aksopmod', 'tacz:ak47']])
})
test('baús, quests, prêmios, classes e drops não dão nenhuma', () => {
  const ruim = [], anda = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name), r = path.relative(R, p).replace(/\\/g, '/')
    if (e.isDirectory()) return anda(p)
    if (!/\.(js|json|snbt|toml|mcfunction)$/.test(e.name) || r == SCRIPT || r == JEI) return
    const t = fs.readFileSync(p, 'utf8'); X.saem.forEach(i => { if (cita(t, i)) ruim.push(r + ' ' + i) })
  })
  ;['pack/kubejs', 'pack/config', 'pack/defaultconfigs'].filter(d => fs.existsSync(path.join(R, d))).forEach(d => anda(path.join(R, d)))
  assert.deepEqual(ruim, [])
})
test('o JEI esconde exatamente as retiradas, e a receita de revestimento delas', () => {
  const some = [], rec = []
  vm.runInNewContext(le(JEI), { Item: { of: (i, n) => ({ weakNBT: () => [i, n.GunId] }) }, JEIEvents: { hideItems: f => f({ hide: x => some.push(x) }), removeRecipes: f => f({ remove: (t, l) => rec.push(...l) }) } })
  assert.ok(some.every(x => x[0] == 'tacz:modern_kinetic_gun')); assert.deepEqual(some.map(x => x[1]).sort(), X.saem.slice().sort())
  assert.deepEqual([...rec].sort(), ['lingering', 'potion', 'splash'].map(p => 'apocalypse:revestimento/retiradas_' + p))
})
