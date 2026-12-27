// Disparos ao longe: quem vai, até onde, e quando deixa de ir.
//   node --test testes/unit/disparos_infectados.test.js
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega } = require('./ambiente')

function monta() {
  const s = carrega(['server_scripts/disparos_infectados.js'], { globais: { DIF_ZUMBIS: { 'minecraft:zombie': true } } })
  const mobs = [], pedidos = []
  const L = { dimension: 'minecraft:overworld', getHeight: () => 64, hasChunk: () => true, getEntitiesWithin: () => ({ size: () => mobs.length, get: i => mobs[i] }) }
  const server = { t: 0, dia: 3 * 24000 + 18000, getTickCount() { return this.t }, getLevel: () => L, overworld() { return { getDayTime: () => this.dia } } }
  const zumbi = (x, z, mais) => {
    const e = Object.assign({ type: 'minecraft:zombie', x, y: 64, z, level: L, alvo: null, tags: [], isAlive: () => true, isRemoved: () => false, isLiving: () => true, hasCustomName: () => false, isPersistenceRequired: () => false,
      isPassenger: () => false, isNoAi: () => false, getTarget() { return this.alvo }, getTags() { return this.tags }, getNavigation: () => ({ moveTo: (a, b, c, v) => { pedidos.push([a, b, c, v]); e.vai = [a, c] }, stop: () => { e.parou = true } }) }, mais)
    mobs.push(e); return e
  }
  const passa = n => { for (let i = 0; i < n; i++) { server.t++; s.dispara('ServerEvents.tick', { server }) } }
  // cada segundo avança dois blocos na direção pedida
  const anda = n => { for (let i = 0; i < n; i++) { passa(20); mobs.forEach(e => { if (!e.vai || e.parou) return; const dx = e.vai[0] - e.x, dz = e.vai[1] - e.z, k = Math.hypot(dx, dz) || 1; e.x += dx / k * Math.min(2, k); e.z += dz / k * Math.min(2, k) }) } }
  return { s, server, L, mobs, pedidos, zumbi, passa, anda, tiro: d => s.disOuve(server, Object.assign({ x: 0, z: 0, alcance: 96, dim: 'minecraft:overworld' }, d)) }
}

describe('server_scripts/disparos_infectados.js', () => {
  test('vão os 12 mais próximos, e só até 96 blocos', () => {
    const m = monta(); for (let i = 1; i <= 20; i++) m.zumbi(i * 6, 0)
    assert.equal(m.tiro(), 12)
    m.passa(20); assert.deepEqual(m.mobs.map(e => !!e.vai), m.mobs.map(e => e.x > 8 && e.x <= 78))
    const o = monta(); o.zumbi(97, 0); o.zumbi(0, 95); assert.equal(o.tiro(), 1)
  })
  test('pede o caminho de 14 em 14 blocos e para a 8 do ponto', () => {
    const m = monta(), e = m.zumbi(50, 0); m.tiro(); m.passa(20)
    assert.deepEqual(m.pedidos[0], [36, 64, 0, 1])
    m.anda(30); assert.ok(e.x <= 8 && e.x > 5, e.x); assert.equal(e.parou, true); assert.equal(m.s.DIS.vai, null)
  })
  test('quem vê um jogador deixa de ir: o script não lhe mexe mais', () => {
    const m = monta(), e = m.zumbi(60, 0); m.tiro(); m.anda(3); e.alvo = { isPlayer: () => true }; m.passa(20)
    const n = m.pedidos.length; m.passa(100); assert.equal(m.pedidos.length, n); assert.equal(m.s.DIS.vai, null)
  })
  test('ao minuto, para de insistir', () => {
    const m = monta(); m.zumbi(90, 0); m.tiro(); m.passa(1220)
    const n = m.pedidos.length; m.passa(200); assert.equal(m.pedidos.length, n); assert.equal(m.s.DIS.vai, null)
  })
  test('ficam os dos prédios, os que têm nome, os guardados, os que perseguem, os que não estão na rua e os outros bichos', () => {
    const m = monta()
    m.zumbi(30, 0, { tags: ['_ls_/minecraft:overworld/1/2'] }); m.zumbi(30, 1, { hasCustomName: () => true }); m.zumbi(30, 2, { isPersistenceRequired: () => true }); m.zumbi(30, 3, { alvo: {} })
    m.zumbi(30, 4, { y: 40 }); m.zumbi(30, 5, { type: 'minecraft:cow' }); m.zumbi(30, 6, { tags: ['apoc_standing'] }); m.zumbi(30, 7, { isNoAi: () => true })
    assert.equal(m.tiro(), 0)
  })
  test('atrai um a cada 20 minutos; um que ninguém ouve não gasta a espera', () => {
    const m = monta(); assert.equal(m.tiro(), 0)
    m.zumbi(30, 0); assert.equal(m.tiro(), 1); m.passa(1300); m.mobs[0].x = 30
    assert.equal(m.tiro(), 0); m.passa(22699); assert.equal(m.tiro(), 0); m.passa(1); assert.equal(m.tiro(), 1)
  })
  test('em noite de horda não vai ninguém', () => {
    const m = monta(); m.zumbi(30, 0); m.server.dia = 7 * 24000 + 18500; assert.equal(m.tiro(), 0); m.server.dia = 7 * 24000 + 9000; assert.equal(m.tiro(), 1)
  })
  test('entra uma vez na lista de quem avisa, carregue antes ou depois, e de novo se a lista é outra', () => {
    const m = monta(); m.passa(40); m.s.global.DISPAROS = { oyen: [], ultimo: null }; m.passa(200)
    assert.equal(m.s.global.DISPAROS.oyen.length, 1); m.zumbi(30, 0); assert.equal(m.s.global.DISPAROS.oyen[0](m.server, { x: 0, z: 0 }), 1)
    m.s.global.DISPAROS = { oyen: [] }; m.passa(20); assert.equal(m.s.global.DISPAROS.oyen.length, 1)
  })
})
