// Nenhum chefe do Apotheosis nos 3 minutos depois de uma cena.
//   node --test testes/unit/chefes_apos_cena.test.js
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega } = require('./ambiente')

class Mapa { constructor(o) { this.o = Object.assign({}, o) } isEmpty() { return Object.keys(this.o).length == 0 } clear() { this.o = {} } putAll(m) { Object.assign(this.o, m.o) } }
function monta(guardado, regras) {
  const cine = { n: 0 }, tono = { v: {} }, mapa = regras || new Mapa({ overworld: 0.018, nether: 0.025 }), disco = guardado || {}
  const s = carrega(['server_scripts/chefes_apos_cena.js'], {
    java: { 'dev.shadowsoffire.apotheosis.adventure.AdventureConfig': { BOSS_SPAWN_RULES: mapa }, 'java.util.HashMap': Mapa },
    globais: { DIF_ZUMBIS: { 'minecraft:zombie': true }, CTONO: tono, lootForgeData: e => (e.marcas ? { contains: k => e.marcas.includes(k) } : null) }
  })
  s.global.CINE = cine
  const server = { t: 1000, overworld() { return { getLevelData: () => ({ getGameTime: () => this.t }) } }, persistentData: { getDouble: k => disco[k] || 0, putDouble: (k, v) => { disco[k] = v } } }
  const passa = n => { for (let i = 0; i < n; i++) { server.t++; s.dispara('ServerEvents.tick', { server }) } }
  const nasce = e => { let c = false; s.dispara('EntityEvents.spawned', { entity: Object.assign({ type: 'minecraft:zombie', persistentData: { getBoolean: () => !!e.velho } }, e), cancel: () => { c = true } }); return !c }
  return { s, cine, tono, mapa, disco, server, passa, nasce }
}
const MINI = { marcas: ['apoth.miniboss'] }

describe('server_scripts/chefes_apos_cena.js', () => {
  test('sem cena, tudo como antes', () => {
    const m = monta(); m.passa(100)
    assert.deepEqual(m.mapa.o, { overworld: 0.018, nether: 0.025 }); assert.equal(m.nasce(MINI), true)
  })
  test('durante a cena e 3 minutos depois não nasce nenhum; depois voltam as mesmas regras', () => {
    const m = monta(); m.cine.n = 1; m.passa(700)
    assert.equal(m.mapa.isEmpty(), true); assert.equal(m.nasce(MINI), false)
    m.cine.n = 0; m.passa(3590)
    assert.equal(m.mapa.isEmpty(), true); assert.equal(m.nasce(MINI), false)
    m.passa(20)
    assert.deepEqual(m.mapa.o, { overworld: 0.018, nether: 0.025 }); assert.equal(m.nasce(MINI), true)
  })
  test('basta que um jogador veja a cena, e outra cena recomeça a conta', () => {
    const m = monta(); m.cine.n = 2; m.passa(20); m.cine.n = 1; m.passa(20); m.cine.n = 0; m.passa(3000)
    m.cine.n = 1; m.passa(20); m.cine.n = 0; m.passa(3000)
    assert.equal(m.mapa.isEmpty(), true)
    m.passa(620); assert.equal(m.mapa.isEmpty(), false)
  })
  test('The Tone, que não tira o controle, também conta', () => {
    const m = monta(); m.tono.v = { a: 1 }; m.passa(20); m.tono.v = {}; m.passa(100)
    assert.equal(m.mapa.isEmpty(), true)
  })
  test('só o minichefe recém-nascido fica fora: nem os comuns nem os que vieram do disco', () => {
    const m = monta(); m.cine.n = 1; m.passa(10)
    assert.equal(m.nasce({}), true); assert.equal(m.nasce({ marcas: ['apoth.boss'] }), true)
    assert.equal(m.nasce({ marcas: ['apoth.miniboss'], velho: true }), true); assert.equal(m.nasce({ marcas: ['apoth.miniboss'], type: 'minecraft:enderman' }), true)
  })
  test('fechar o mundo no meio devolve as regras, e ao voltar a espera continua', () => {
    const m = monta(); m.cine.n = 1; m.passa(10); m.cine.n = 0; m.passa(10)
    m.s.dispara('ServerEvents.unloaded', { server: m.server })
    assert.equal(m.mapa.isEmpty(), false)
    const o = monta(m.disco); o.server.t = m.server.t; o.passa(10); assert.equal(o.mapa.isEmpty(), true)
    o.passa(3600); assert.equal(o.mapa.isEmpty(), false)
  })
  test('se o Apotheosis recarrega a configuração no meio, valem as regras novas', () => {
    const m = monta(); m.cine.n = 1; m.passa(10); m.mapa.o = { overworld: 0.5 }; m.passa(10); assert.equal(m.mapa.isEmpty(), true)
    m.cine.n = 0; m.passa(3620); assert.deepEqual(m.mapa.o, { overworld: 0.5 })
  })
  test('um /reload no meio da espera não perde as regras', () => {
    const m = monta(); m.cine.n = 1; m.passa(10); m.cine.n = 0
    const o = monta(m.disco, m.mapa); o.s.global.cheRegras = m.s.global.cheRegras; o.server.t = m.server.t; o.passa(3620)
    assert.deepEqual(o.mapa.o, { overworld: 0.018, nether: 0.025 })
  })
})
