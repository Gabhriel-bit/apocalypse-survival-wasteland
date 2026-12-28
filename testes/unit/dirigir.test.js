// Mãos no volante e subir ou descer de um veículo: roda o script de verdade com o jogo de mentira em volta.
//   node --test testes/unit/dirigir.test.js
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const K = path.join(__dirname, '..', '..', 'pack', 'kubejs')
const CLIPES = JSON.parse(fs.readFileSync(path.join(K, 'assets/apocalypse/player_animation/dirigir.json'), 'utf8')).animations

function cliente(mod) {
  const mundo = { level: { players: [] } }, ev = {}, erros = []
  class Capa { constructor() { this.v = [] } setAnimation(a) { this.v.push(a && a.nome) } replaceAnimationWithFade(n, a, nada) { assert.equal(nada, true); assert.ok(n >= 4); this.v.push(a && a.nome) } }
  const java = { PlayerAnimationAccess: { getPlayerAnimLayer: p => ({ addAnimLayer: (n, c) => { p.capas[n] = c } }) }, PlayerAnimationRegistry: { getAnimation: r => CLIPES[r.nome] ? { nome: r.nome } : null }, ModifierLayer: Capa,
    KeyframeAnimationPlayer: class { constructor(a) { this.nome = a.nome } }, AbstractFadeModifier: { standardFadeIn: n => n }, Ease: {}, ResourceLocation: class { constructor(e, n) { this.nome = n } } }
  vm.runInNewContext(fs.readFileSync(path.join(K, 'client_scripts/dirigir_jogador.js'), 'utf8'), { Platform: { isLoaded: () => mod !== false }, Client: mundo, console: { error: e => erros.push(e) }, ClientEvents: { tick: f => { ev.tick = f } }, Java: { loadClass: n => java[n.split('.').pop()] } })
  const p = { uuid: 'a', capas: {}, v: null, usa: false, mainHandItem: { id: 'minecraft:air' }, getVehicle: () => p.v, isUsingItem: () => p.usa }; mundo.level.players.push(p)
  return { ev, p, passa: () => { ev.tick({}); assert.deepEqual(erros, []) } }
}
const carro = (p, tipo) => { const v = { type: tipo || 'car:car', dono: p, l: false, r: false, getDriver: () => v.dono, isLeft: () => v.l, isRight: () => v.r }; return v }

test('sem o Player Animator não registra nada', () => assert.equal(cliente(false).ev.tick, undefined))
test('quem dirige acompanha as curvas e solta o volante ao descer', () => {
  const c = cliente(), p = c.p; c.passa(); assert.deepEqual(p.capas, {}); const v = p.v = carro(p); c.passa(); v.l = true; c.passa(); c.passa(); v.l = false; v.r = true; c.passa(); v.r = false; c.passa(); p.v = null; c.passa()
  assert.deepEqual(p.capas[54].v, ['volante_centro', 'volante_izq', 'volante_der', 'volante_centro', null]); assert.deepEqual(p.capas[53].v, ['sube', null, 'baja', null])
})
test('passageiro, outro veículo, arma ou comida na mão: braços do jogo', () => {
  for (const f of [(p, v) => { v.dono = null }, (p, v) => { v.type = 'minecraft:boat' }, p => { p.mainHandItem.id = 'tacz:modern_kinetic_gun' }, p => { p.mainHandItem.id = 'lrtactical:melee' }, p => { p.usa = true }]) { const c = cliente(), p = c.p; p.v = carro(p); f(p, p.v); c.passa(); assert.equal(p.capas[54], undefined) }
})
test('os clipes só mexem no que devem', () => {
  for (const [n, c] of Object.entries(CLIPES)) assert.deepEqual(Object.keys(c.bones).sort(), /volante/.test(n) ? ['left_arm', 'right_arm'] : ['left_leg', 'right_leg'], n)
})
