// Zumbis e veículos: atropelar e a proteção da lataria. Sem abrir o jogo.  node --test testes/unit/vehiculos_zombis.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const A = [path.join(__dirname, '../../pack/kubejs/startup_scripts/vehiculos_zombis.js'), path.join(__dirname, '../../../entorno/startup_scripts/vehiculos_zombis.js')].find(f => fs.existsSync(f)), fonte = fs.readFileSync(A, 'utf8'), avisos = [], ev = {}
const c = vm.createContext({ Math, String, Number, console: { warn: x => avisos.push(x) }, Platform: { isLoaded: () => true }, Java: { loadClass: () => function (tipo, direto, autor) { return { tipo, getImmediate: () => direto, getActual: () => autor } } }, ForgeEvents: { onEvent: (n, f) => { ev[n.split('.').pop()] = f } } }); c.global = {}
vm.runInContext(fonte, c)
const V = c.global.VZO, liga = () => { c.global.veiCarroceria = i => i.q ? [i.q] : null; c.global.VEHICULOS_INSTALADOS = { 'car:suv': { medio: [1.15, 2.76] }, 'car:sport': { medio: [1, 2.35] }, 'car:moto': { medio: [0.35, 1.22], dos_ruedas: true } } }; liga()
function cena(q, v, dano, zs) {
  const L = { isClientSide: () => false, damageSources: () => ({ playerAttack: () => ({ typeHolder: () => 'golpe de jogador' }) }), getEntitiesWithin: () => zs }      // sem destroyBlock: se o script tentar quebrar um bloco, a prova cai
  const auto = { v, dano, level: L, toString: () => 'auto', getSpeed: () => auto.v, setSpeed: x => { auto.v = x }, getDamage: () => auto.dano, addDamage: x => { auto.dano += x }, getYaw: () => 0, getX: () => 0, getY: () => 65, getZ: () => 0, playSound() {}, getBoundingBox: () => ({ inflate: () => 0 }),
    getPartInventory: () => ({ getContainerSize: () => 1, getItem: () => ({ q, isEmpty: () => false }) }), getControllingPassenger: () => p }
  const p = { level: L, toString: () => 'jogador', isPlayer: () => true, getVehicle: () => auto }
  return { auto, p }
}
const zumbi = (x, z, vida = 20) => { const d = {}, e = { d, vida, golpe: 0, isLiving: () => true, isPlayer: () => false, isMonster: () => true, getTags: () => ({ contains: k => k === e.marca }), persistentData: { getString: k => d[k] || '' }, isLeashed: () => false, isAlive: () => e.vida > 0, getVehicle: () => null, invulnerableTime: 0, getX: () => x, getZ: () => z, getBbWidth: () => 0.6, attack(f, n) { let q = n * (e.critico || 1); ev.LivingHurtEvent({ getSource: () => f, getAmount: () => q, setAmount: x => { q = x } }); e.fonte = f; e.vida -= q; e.golpe++; return true }, addMotion(...a) { e.sai = a }, toString: () => 'zumbi' }; return e }
const passa = (q, v, zs, dano = 0) => { const s = cena(q, v, dano, zs); ev.TickEvent$PlayerTickEvent({ player: s.p, phase: 'END' }); assert.deepEqual(avisos, []); return s }
const kmh = k => k / 72      // o carro anda em blocos por tick
const zarpaco = (q, dano, quanto, imm, act) => { const s = cena(q, 0, dano, []); let nao = false; ev.LivingAttackEvent({ getEntity: () => s.p, getAmount: () => quanto, setCanceled: x => { nao = x }, getSource: () => ({ getImmediate: () => imm, getActual: () => act }) }); assert.deepEqual(avisos, []); return [nao, s.auto.dano - dano] }

test('atropela quem toca a frente, em toda a largura, e não quem está atrás nem ao lado', () => {
  const zs = [zumbi(0, 3), zumbi(1.2, 2.9), zumbi(2, 2), zumbi(0, -3), zumbi(0, 6)], s = passa('car:suv', kmh(40), zs)
  assert.deepEqual(zs.map(z => z.golpe), [1, 1, 0, 0, 0]); assert.ok(zs[0].sai[2] > 0); assert.ok(Math.abs(s.auto.v - kmh(40) * 0.9) < 1e-9); assert.equal(s.auto.dano, 1, 'meio ponto por zumbi')
})
test('dano por velocidade: nada a passo, cresce com o quadrado da velocidade, e há um limite', () => {
  const tira = (q, k, z = 3) => { const e = zumbi(0, z, 1000); passa(q, kmh(k), [e]); return Math.round((1000 - e.vida) * 10) / 10 }
  assert.deepEqual([10, 18, 25, 36, 40, 54, 200].map(k => tira('car:suv', k)), [0, 5.5, 10.6, 22, 27.2, 40, 40]); assert.equal(tira('car:suv', -25, -3), 10.6, 'de ré também')
  assert.deepEqual([10, 25, 36, 47].map(k => tira('car:moto', k, 1.3)), [0, 4.8, 9.9, 16.9])
})
test('o crítico e a arma do jogador não entram no atropelo, e a morte conta para ele', () => {
  const tira = critico => { const e = zumbi(0, 3, 1000); e.critico = critico; const s = passa('car:suv', kmh(36), [e]); assert.equal(e.fonte.getImmediate(), s.auto); assert.equal(e.fonte.getActual(), s.p); return Math.round((1000 - e.vida) * 10) / 10 }
  assert.deepEqual([1, 1.5, 0.5].map(tira), [22, 22, 11], 'o que aumenta volta ao número da tabela; o que protege o zumbi continua valendo'); assert.equal(V.golpe, 0)
  let q = 33; ev.LivingHurtEvent({ getSource: () => ({ getImmediate: () => 'jogador' }), getAmount: () => q, setAmount: x => { q = x } }); assert.equal(q, 33, 'fora do atropelo, o crítico fica')
})
test('a moto se gasta mais e perde mais velocidade', () => { const s = passa('car:moto', kmh(40), [zumbi(0, 1.3)]); assert.equal(s.auto.dano, 1.5); assert.ok(Math.abs(s.auto.v - kmh(40) * 0.7) < 1e-9) })
test('a lataria segura o zarpaço até os vidros quebrarem; na moto não, e flechas e explosões passam', () => {
  const z = zumbi(0, 0), flecha = { isLiving: () => false, toString: () => 'flecha' }
  assert.deepEqual(zarpaco('car:suv', 0, 3, z, z), [true, 0.30000000000000004]); assert.equal(zarpaco('car:suv', 0, 40, z, z)[1], 1.5, 'nenhum golpe gasta mais que isto')
  for (const [q, d, i, a] of [['car:suv', 60, z, z], ['car:moto', 0, z, z], ['car:sport', 0, flecha, z], ['car:sport', 0, null, null]]) assert.deepEqual(zarpaco(q, d, 3, i, a), [false, 0], q + d)
})
test('quantos zarpaços o carro novo aguenta', () => {
  const z = zumbi(0, 0), conta = q => { let d = 0, n = 0; for (;;) { const [nao, g] = zarpaco('car:suv', d, q, z, z); if (!nao) return n; d += g; n++ } }
  assert.ok(Math.abs(conta(3) - 200) <= 1); assert.ok(Math.abs(conta(5.25) - 115) <= 1); assert.equal(conta(15), 40)
})
test('não toca personagens, gente das filas, animais nem monstros com dono', () => {
  const casos = { personagem: e => { e.isMonster = () => false; e.d.apoc_persona = 'nine' }, 'personagem com corpo de monstro': e => { e.d.apoc_persona = 'nine' }, 'gente da fila': e => { e.marca = 'apoc_standing' }, animal: e => { e.isMonster = () => false }, 'com dono': e => { e.getOwner = () => 'jogador' }, 'na coleira': e => { e.isLeashed = () => true } }
  for (const k in casos) { const e = zumbi(0, 3); casos[k](e); const s = passa('car:suv', 0.525, [e]); assert.equal(e.golpe, 0, k); assert.equal(s.auto.v, 0.525, k) }
  const solto = zumbi(0, 3); solto.getOwner = () => null; passa('car:suv', 0.525, [solto]); assert.equal(solto.golpe, 1)
})
test('sem os veículos de tamanho real, ou em outro carro, fica tudo como no mod', () => {
  const e = zumbi(0, 1), z = zumbi(0, 0); passa(null, 0.5, [e]); delete c.global.veiCarroceria; passa('car:suv', 0.5, [e]); assert.equal(e.golpe, 0); assert.deepEqual(zarpaco('car:suv', 0, 3, z, z), [false, 0]); liga()
})
test('com a armadura do pack, um zumbi do primeiro dia cai com um golpe a 40 km/h e com dois a 36', () => {
  const chega = (d, arm) => { const a = d < 20 ? 10 : 10 + (d - 20) / 2; return d * a / (a + arm) }      // fórmula de config/attributeslib.cfg; o zumbi tem 20 de vida e 2 de armadura
  const golpes = k => Math.ceil(20 / chega(c.vzoGolpe(kmh(k), false), 2)); assert.deepEqual([18, 25, 36, 40, 54].map(golpes), [5, 3, 2, 1, 1])
})
test('nenhum bloco é quebrado', () => { assert.ok(!/destroyBlock|setBlock|BlockEvent|removeBlock/.test(fonte)) })
