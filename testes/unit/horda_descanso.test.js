// Cama com as hordas apagadas, sem horda atrasada ao voltar.   node --test testes/unit/horda_descanso.test.js
const { test } = require('node:test'), assert = require('node:assert'), { carrega } = require('./ambiente')
// a parte do The Hordes que importa: entrar no servidor refaz a próxima a partir do dia da última
function evento(o = {}) {
  const h = { day: 0, nextDay: 7, ativa: false, ...o, getNextDay: () => h.nextDay, isActive: () => h.ativa, entra: () => { h.nextDay = h.day + 7 }, readFromNBT: n => { for (const k in n.d) h[k] = n.d[k] } }
  return h
}
function mundo(dia, apagadas, eventos) {
  const pd = {}, HISTC = { sinJueves: apagadas }, w = { dia, sujo: 0 }
  function Tag() { this.d = {}; this.putInt = (k, v) => { this.d[k] = v } }
  const s = carrega(['server_scripts/horda_descanso.js'], { globais: { global: { HISTC } }, java: { 'net.minecraft.nbt.CompoundTag': Tag,
    'net.smileycorp.hordes.hordeevent.capability.HordeSavedData': { getData: () => ({ setDirty: () => { w.sujo++ }, 'getEvent(net.minecraft.server.level.ServerPlayer)': p => p.h }) } } })
  const server = { persistentData: { getInt: k => pd[k] || 0, putInt: (k, v) => { pd[k] = v } }, overworld: () => ({ getDayTime: () => w.dia * 24000 + 13000 }), players: [] }
  server.players = eventos.map(h => ({ h, server }))
  return { ...w, HISTC, pd, server, vai: d => { w.dia = d }, sujo: () => w.sujo, passa: () => { for (let i = 0; i < 20; i++) s.dispara('ServerEvents.tick', { server }) }, entra: h => { h.entra(); server.players.push({ h, server }); s.dispara('PlayerEvents.loggedIn', { server, player: { h } }) }, s }
}
test('num mundo que nunca as apagou não toca em nada', () => {
  const h = evento(), m = mundo(8, false, [h]); m.passa(); assert.equal(h.nextDay, 7); assert.equal(m.sujo(), 0); assert.deepEqual(m.pd, {})
})
test('apagadas, a próxima fica sempre depois de hoje, também num dia múltiplo de 7 e num mundo que já as tinha apagadas', () => {
  const h = evento({ day: 7, nextDay: 14 }), m = mundo(40, true, [h]); m.passa(); assert.equal(h.nextDay, 42)
  for (const [d, quer] of [[41, 42], [42, 49], [43, 49], [70, 77]]) { m.vai(d); m.passa(); assert.equal(h.nextDay, quer, 'dia ' + d) }
  h.entra(); assert.equal(h.nextDay, 77, 'sair e voltar não a traz de volta')
})
test('acesas de novo, conta-se desde esse dia, também para quem estava fora', () => {
  const h = evento({ day: 7, nextDay: 14 }), fora = evento({ day: 7, nextDay: 14 }), m = mundo(44, true, [h]); m.passa()
  m.HISTC.sinJueves = false; m.vai(46); m.passa(); assert.equal(h.nextDay, 49); m.entra(fora); assert.equal(fora.nextDay, 49)
  h.day = 49; h.nextDay = 56; m.vai(50); m.passa(); assert.equal(h.nextDay, 56, 'daí em diante manda o The Hordes')
})
test('a horda que está na rua não se toca', () => { const h = evento({ ativa: true }), m = mundo(16, true, [h]); m.passa(); assert.equal(h.nextDay, 7) })
