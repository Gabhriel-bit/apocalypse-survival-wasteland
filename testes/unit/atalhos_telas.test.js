// Teclas das telas de estatísticas e de atributos, e o cartel dos botões do inventário.   node --test testes/unit/atalhos_telas.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const K = path.join(__dirname, '../../pack'), le = f => fs.readFileSync(path.join(K, f), 'utf8')

function mundo() {
  const ev = {}, reg = [], erros = [], foi = [], on = (n, f) => { ev[n.split('.').pop()] = f }
  class Tecla { constructor(...a) { this.a = a; this.n = 0; this.solta = false } consumeClick() { return this.n > 0 && this.n-- > 0 } isUnbound() { return this.solta } getTranslatedKeyMessage() { return { getString: () => 'Alt + ' + String.fromCharCode(this.a[4]) } } }
  const cls = { 'net.minecraft.client.KeyMapping': Tecla, 'net.minecraftforge.client.settings.KeyConflictContext': { IN_GAME: 'jogo' }, 'net.minecraftforge.client.settings.KeyModifier': { ALT: 'ALT' }, 'com.mojang.blaze3d.platform.InputConstants$Type': { KEYSYM: 'tecla' } }
  const T = s => ({ s, append(o) { return T(this.s + o.s) }, gray() { return this } }), Client = { player: {}, screen: null }
  const c = vm.createContext({ Object, String, console: { error: m => erros.push(m) }, Text: { translate: T, of: T }, Client, Platform: { isClientEnvironment: () => true }, ForgeEvents: { onEvent: on }, ForgeModEvents: { onEvent: on }, Java: { loadClass: k => cls[k] } })
  c.global = { estatAbrir: () => foi.push('stats'), clsPedeAtributos: () => foi.push('attributes') }
  vm.runInContext(le('kubejs/startup_scripts/atalhos_telas.js'), c)
  ev.RegisterKeyMappingsEvent({ register: t => reg.push(t) })
  return { reg, erros, foi, Client, dica: c.global.atalhoDica, passa: () => ev['TickEvent$ClientTickEvent']({ phase: 'END' }) }
}

test('cada tecla abre a sua tela uma vez, e nada com uma tela aberta ou fora do mundo', () => {
  const m = mundo(); assert.deepEqual(m.reg.map(t => t.a[0]), ['key.apocalypse.stats', 'key.apocalypse.attributes'])
  m.reg[0].n = 3; m.passa(); m.passa(); assert.deepEqual(m.foi, ['stats'])
  m.reg[1].n = 1; m.passa(); assert.deepEqual(m.foi, ['stats', 'attributes'])
  m.Client.screen = {}; m.reg[0].n = 1; m.passa(); m.Client.screen = null; m.passa()
  m.Client.player = null; m.reg[1].n = 1; m.passa(); assert.equal(m.foi.length, 2); assert.deepEqual(m.erros, [])
})
test('o cartel diz o nome e a tecla de agora; sem tecla, só o nome', () => {
  const m = mundo(); assert.equal(m.dica('stats').s, 'key.apocalypse.stats\n[Alt + L]'); m.reg[1].solta = true; assert.equal(m.dica('attributes').s, 'key.apocalypse.attributes')
})
test('as teclas não chocam com as do pack', () => {
  const usadas = le('config/defaultoptions/keybindings.txt').split(/\r?\n/).filter(l => /:ALT$/.test(l)).map(l => l.split(':')[1])
  for (const t of mundo().reg) { assert.equal(t.a[2], 'ALT'); assert.ok(!usadas.includes('key.keyboard.' + String.fromCharCode(t.a[4]).toLowerCase()), t.a[0]) }
})
test('os dois botões usam o cartel e os textos existem nos três idiomas', () => {
  assert.ok(le('kubejs/startup_scripts/estatisticas.js').includes("global.atalhoDica('stats')")); assert.ok(le('kubejs/startup_scripts/classes_tela.js').includes("global.atalhoDica('attributes')"))
  const L = ['en_us', 'es_es', 'pt_br'].map(l => JSON.parse(le('kubejs/assets/apocalypse_mochila/lang/' + l + '.json')))
  for (const k of ['key.apocalypse.stats', 'key.apocalypse.attributes']) assert.equal(new Set(L.map(l => l[k])).size, 3, k)
})
