// Os lotes a céu aberto não são prédios infestados do Lost Souls.  node --test testes/unit/lotes_abertos.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
const { carrega, RAIZ } = require('./ambiente')
const LC = path.join(RAIZ, 'data/apocalypse/lostcities'), le = p => JSON.parse(fs.readFileSync(path.join(LC, p), 'utf8'))
const liga = (o = {}) => { const fora = new Set(), s = carrega(['server_scripts/ciudad_datos.js', 'server_scripts/lotes_abertos.js'], { java: { 'mcjty.lostsouls.setup.Config': { getExcludedBuildings: () => { if (o.quebra) throw 'sem lista'; return fora } } } }); s.dispara('ServerEvents.loaded', {}); return { s, fora } }

test('REGRESSÃO: os nove pedaços da parada e os nove da praça ficam fora da infestação, com o nome que o Lost Cities lhes dá', () => {
  const { s, fora } = liga(), C = s.global.CIUDAD
  for (const uso of ['parada', 'plaza']) { const l = C.filter(q => q.uso == uso); assert.equal(l.length, 1, uso); const m = le('multibuildings/' + l[0].id.split(':')[1] + '.json').buildings.flat(); assert.equal(m.length, 9); m.forEach(n => { assert.ok(fora.has(n), n); assert.ok(fs.existsSync(path.join(LC, 'buildings', n.split(':')[1] + '.json')), n) }) }
  assert.deepEqual(s.log.error, [])
})
const ABERTOS = ['pueblo_baldio_0_1', 'pueblo_baldio_0_2', 'pueblo_baldio_1_1', 'larkin_via_2_2', 'larkin_via_3_2', 'pueblo_plaza_0_3']
test('os seis lotes abertos ficam fora em qualquer cidade, inteiros, e mais nenhum', () => {
  const { fora } = liga()
  for (const l of ABERTOS) { const m = le('multibuildings/' + l + '.json').buildings.flat(); assert.equal(m.length, 9, l); m.forEach(n => assert.ok(fora.has(n), n)) }
  // além dos que o pack usa hoje, só os dois nomes de cada pedaço de via: o dos mundos já criados e o de quando a via cruza a cidade
  for (const l of ['larkin_via_2_2', 'larkin_via_3_2']) for (let n = 0; n < 9; n++) for (const fim of ['', '_0_0']) assert.ok(fora.has(`apocalypse:${l}_${Math.floor(n / 3)}_${n % 3}${fim}`))
  assert.equal(fora.size, 18 + 6 * 9 + 2 * 9)
})
test('os prédios de verdade continuam infestados', () => { const { s, fora } = liga(); for (const q of s.global.CIUDAD.filter(q => !/^(parada|plaza)$/.test(q.uso) && !ABERTOS.includes(q.id.split(':')[1]))) assert.ok(![...fora].some(n => n.startsWith(q.id + '_')), q.id) })
test('se o mod mudar, avisa e o servidor liga igual', () => { const { s } = liga({ quebra: 1 }); assert.equal(s.log.error.length, 1) })
