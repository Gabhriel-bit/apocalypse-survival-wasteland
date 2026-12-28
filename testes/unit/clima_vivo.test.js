// Goteiras, vapor, cinza e aviso de chuva.  node --test testes/unit/clima_vivo.test.js
const test = require('node:test'), assert = require('node:assert'), path = require('path')
const { carrega } = require('./ambiente')
const RAIZ = path.join(process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), 'pack', 'kubejs')
const c = require(path.join(RAIZ, 'client_scripts', 'clima_vivo.js'))
const s = () => carrega(['server_scripts/clima_avisos.js'])

test('molha em um minuto e seca em um minuto e meio', () => {
  let m = 0; for (let i = 0; i < 600; i++) m = c.cvMoja(m, true, 2)
  assert.ok(m > 0.99); for (let i = 0; i < 450; i++) m = c.cvMoja(m, false, 2)
  assert.ok(m > 0.45 && m < 0.55); for (let i = 0; i < 460; i++) m = c.cvMoja(m, false, 2)
  assert.equal(m, 0)
})
test('a média das tentativas é a quantidade pedida', () => {
  let n = 0; for (let i = 0; i < 1000; i++) n += c.cvVeces(1.5, i / 1000)
  assert.equal(n, 1500); assert.equal(c.cvVeces(0, 0), 0)
})
test('só pinga onde o teto termina e perto do jogador', () => {
  assert.ok(c.cvAlero(70, 64, 64)); assert.ok(!c.cvAlero(65, 64, 64)); assert.ok(!c.cvAlero(64, 70, 64)); assert.ok(!c.cvAlero(100, 64, 64)); assert.ok(!c.cvAlero(40, 30, 64))
})
test('a cinza some com a distância, sem degrau', () => {
  assert.equal(c.cvCeniza(0), 1); assert.equal(c.cvCeniza(420), 0); let a = 1
  for (let d = 0; d < 500; d += 5) { const b = c.cvCeniza(d); assert.ok(b <= a && a - b < 0.03); a = b }
})
test('cada estação põe algo no ar, e a chuva limpa', () => {
  for (const e of ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER']) { assert.ok(c.cvEpoca(e, false, true) > 0); assert.ok(c.cvEpoca(e, false, true) <= 1.5); assert.equal(c.cvEpoca(e, true, true), 0) }
  assert.equal(c.cvEpoca('SUMMER', false, false), 0); assert.ok(c.cvEpoca('AUTUMN', false, false) > 0); assert.equal(c.cvEpoca('', false, true), 0)
})
test('avisa só quando falta pouco e ainda não chove', () => {
  const f = s().cavAviso
  assert.equal(f(true, 900, false, 9000), null); assert.equal(f(false, 5000, false, 9000), null); assert.equal(f(false, 0, false, 9000), null)
  assert.deepEqual({ ...f(false, 1200, false, 90000) }, { s: 60, t: false })
})
test('anuncia trovoada quando ela cai junto com a chuva', () => {
  const f = s().cavAviso
  assert.ok(f(false, 1000, true, 5000).t); assert.ok(f(false, 1000, false, 1500).t); assert.ok(!f(false, 1000, true, 500).t)
})
test('um aviso por chuva, a todos os jogadores', () => {
  const e = s(), foi = []; let falta = 1700, chove = false
  const server = { getWorldData: () => ({ overworldData: () => ({ isRaining: () => chove, getRainTime: () => falta, isThundering: () => false, getThunderTime: () => 99999 }) }), players: [{ sendData: (q, d) => foi.push(q) }, { sendData: q => foi.push(q) }] }
  const anda = n => { for (let i = 0; i < n; i++) { falta--; e.dispara('ServerEvents.tick', { server }) } }
  anda(100); assert.equal(foi.length, 2); anda(1500); assert.deepEqual(foi, ['apoc_clima', 'apoc_clima'])
  chove = true; falta = 12000; anda(200); chove = false; falta = 1000; anda(100); assert.equal(foi.length, 4)
})
