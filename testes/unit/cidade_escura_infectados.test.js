const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
// Com os postes apagados (PR 353) a cidade fica mais escura e nasciam uns 10 % a mais de infectados à noite. A regra tira essa parte, só na cidade e só à noite.
const REGRAS = JSON.parse(fs.readFileSync(path.join(__dirname, '../../pack/config/incontrol/spawn.json'), 'utf8')).filter(r => !r.when)
const PARTE = 0.1
// a primeira regra que serve decide, como no In Control; devolve a parte que nasce
function nasce(q) {
  let resta = 1
  for (const r of REGRAS) {
    if (r.dimension && !r.dimension.includes(q.dim) || r.mob && !r.mob.includes(q.mob) || r.area && !q.area || r.maxdaycount !== undefined && q.dia >= r.maxdaycount) continue
    if (r.incity && !q.cidade || r.spawntype && r.spawntype != q.tipo || r.mintime !== undefined && q.hora < r.mintime || r.maxtime !== undefined && q.hora > r.maxtime || r.hostile && !q.hostil) continue
    const p = r.random === undefined ? 1 : r.random
    if (r.result == 'deny') resta *= 1 - p; else return resta
    if (p == 1) return 0
  }
  return resta
}
const CIDADE = { dim: 'minecraft:overworld', mob: 'minecraft:zombie', dia: 5, hora: 18000, cidade: true, tipo: 'NATURAL', hostil: true }
const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' e não ' + b)
test('de noite, na cidade, nasce só a parte que nascia com os postes acesos', () => { perto(nasce(CIDADE), 1 - PARTE); perto(nasce({ ...CIDADE, dim: 'lostcities:lostcity' }), 1 - PARTE) })
test('de dia e no campo nada muda', () => { for (const m of [{ hora: 6000 }, { cidade: false }]) perto(nasce({ ...CIDADE, ...m }), 1) })
test('o que não nasce sozinho (horda, gerador, missão) não passa pela regra', () => { for (const tipo of ['SPAWNER', 'EVENT', 'MOB_SUMMONED', 'COMMAND']) perto(nasce({ ...CIDADE, tipo }), 1) })
test('vale para todos os infectados que o pack deixa nascer, e para mais ninguém', () => {
  const r = REGRAS.find(x => x.incity), livre = REGRAS.find(x => x.result == 'default')
  assert.deepEqual(r.mob, livre.mob); assert.ok(REGRAS.indexOf(r) < REGRAS.indexOf(livre)); assert.equal(nasce({ ...CIDADE, mob: 'minecraft:creeper' }), 0)
})
