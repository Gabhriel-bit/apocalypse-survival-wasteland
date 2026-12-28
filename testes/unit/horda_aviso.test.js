// O aviso da horda pelo que o The Hordes guarda.   node --test testes/unit/horda_aviso.test.js
const { test } = require('node:test'), assert = require('node:assert'), { carrega } = require('./ambiente')
const cfg = v => ({ get: () => v })
function mundo(o) {
  const enviados = [], p = { getUuid: () => 'u1', sendData: (canal, d) => enviados.push([canal, d.d]) }
  const s = carrega(['server_scripts/horda_aviso.js'], { globais: { global: { HISTC: o } }, java: {
    'net.smileycorp.hordes.hordeevent.capability.HordeSavedData': { getData: () => ({ 'getEvent(net.minecraft.server.level.ServerPlayer)': () => ({ getNextDay: () => o.proxima, isActive: () => o.ativa }) }) },
    'net.smileycorp.hordes.config.HordeEventConfig': { hordeStartTime: cfg(18000), hordeStartBuffer: cfg(1200) } } })
  const server = { overworld: () => ({ getDayTime: () => o.t }), players: [p] }; p.server = server
  return { s, enviados, passa: n => { for (let i = 0; i < n; i++) s.dispara('ServerEvents.tick', { server }) } }
}
const conta = o => mundo({}).s.havConta({ dia: 7, hora: 1000, proxima: 7, ativa: false, apagada: false, ultima: 19200, ...o })

test('conta até o dia que o mod guarda', () => {
  assert.deepEqual([0, 5, 6, 7].map(dia => conta({ dia })), [7, 2, 1, 0])
  assert.equal(conta({ dia: 8, proxima: 14 }), 6)
})
test('quem dormiu na noite do dia 7 tem a horda no dia 8, e quem chega tarde a tem logo', () => {
  assert.equal(conta({ dia: 8 }), 0); assert.equal(conta({ dia: 30 }), 0)
})
test('passada a hora de sair, fica para a noite seguinte', () => {
  assert.equal(conta({ hora: 19200 }), 0); assert.equal(conta({ hora: 19201 }), 1); assert.equal(conta({ hora: 19201, proxima: 14 }), 7)
})
test('com a horda na rua avisa até a meia-noite do relógio, mesmo já marcada a próxima', () => {
  assert.equal(conta({ hora: 18500, proxima: 14, ativa: true }), 0); assert.equal(conta({ dia: 8, hora: 500, proxima: 14, ativa: true }), 6)
})
test('apagada pela história, não há aviso', () => { assert.equal(conta({ apagada: true }), -1); assert.equal(conta({ apagada: true, ativa: true }), -1) })
test('manda ao mudar e repete a cada 10 s', () => {
  const o = { t: 24000 * 7 + 13000, proxima: 7, ativa: false, sinJueves: false }, m = mundo(o)
  m.passa(60); assert.deepEqual(m.enviados, [['apoc_horda', 0]]); m.passa(140); assert.equal(m.enviados.length, 2)
  o.sinJueves = true; m.passa(20); assert.deepEqual(m.enviados[2], ['apoc_horda', -1])
})
