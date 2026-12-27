// Passo do jogador: os clipes não escorregam e o script escolhe o clipe certo. Roda o script de verdade com o jogo de mentira em volta.
//   node --test testes/unit/passo.test.js
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const K = path.join(__dirname, '..', '..', 'pack', 'kubejs')
const CLIPES = JSON.parse(fs.readFileSync(path.join(K, 'assets/apocalypse/player_animation/paso.json'), 'utf8')).animations
const FONTE = fs.readFileSync(path.join(K, 'client_scripts/paso_jogador.js'), 'utf8')
const PASSADA = vm.runInNewContext('(' + FONTE.match(/PJ_PASSADA = (\{.*?\})/)[1] + ')')

function cliente(mod) {
  const mundo = { level: { players: [] }, player: null }, ev = {}, erros = []
  class Vel { constructor(s) { this.speed = s } }
  class Capa { constructor() { this.a = null; this.trocas = []; this.mods = [] } get vel() { return this.mods[0] } addModifierLast(m) { this.mods.push(m) } addModifierBefore(m) { this.mods.unshift(m) } removeModifier(i) { assert.ok(this.mods[i] instanceof Vel, 'só sai o de velocidade'); this.mods.splice(i, 1) } setAnimation(a) { this.a = a; this.trocas.push([a && a.nome, 0]) } replaceAnimationWithFade(f, a, nada) { this.veio = this.a; assert.ok(nada === true || this.a, 'sem true a mistura não acontece'); this.a = a; this.trocas.push([a && a.nome, f]) } }
  const java = { PlayerAnimationAccess: { getPlayerAnimLayer: p => ({ addAnimLayer: (n, c) => { p.capas[n] = c } }) }, PlayerAnimationRegistry: { getAnimation: r => CLIPES[r.nome] ? { nome: r.nome } : null }, ModifierLayer: Capa, SpeedModifier: Vel,
    KeyframeAnimationPlayer: class { constructor(a, t) { this.nome = a.nome; this.t = t } }, AbstractFadeModifier: { standardFadeIn: n => n }, AdjustmentModifier: class { constructor(f) { this.f = f } }, AdjustmentModifier$PartModifier: class { constructor(r, o) { this.r = r; this.o = o } }, Vec3f: class { constructor(x, y, z) { this.v = [x, y, z] } }, Optional: { empty: () => null, of: x => x }, Ease: {}, ResourceLocation: class { constructor(e, n) { this.nome = n } } }
  vm.runInNewContext(FONTE, { Platform: { isLoaded: () => mod !== false }, Client: mundo, console: { error: e => erros.push(e) }, ClientEvents: { tick: f => { ev.tick = f } }, Java: { loadClass: n => java[n.split('.').pop()] } })
  const jogador = (uuid, x) => {
    const w = { s: 0, p: 0, speed: () => w.s, setSpeed: v => { w.s = v }, update: (v, f) => { w.s += (v - w.s) * f; w.p += w.s }, position: () => w.p }
    const p = { uuid, age: 0, x: x || 0, z: 0, yBodyRot: 0, chao: true, ag: false, hurtTime: 0, capas: {}, mainHandItem: { id: 'minecraft:air' }, walkAnimation: w, getX: () => p.x, getZ: () => p.z, onGround: () => p.chao, isCrouching: () => p.ag, isAlive: () => true }
    for (const f of ['isSpectator', 'isPassenger', 'isSleeping', 'isFallFlying', 'isVisuallySwimming', 'isInWater', 'onClimbable']) p[f] = () => p[f + 'V'] === true
    mundo.level.players.push(p); if (!mundo.player) mundo.player = p
    p.clipe = () => { const c = p.capas[50]; return c && c.a ? c.a.nome : '' }; return p
  }
  const anda = (n, v, lado) => { for (let i = 0; i < n; i++) { for (const p of mundo.level.players) { p.age++; p.z += (v || 0) / 20; p.x += (lado || 0) / 20; p.walkAnimation.update(Math.min(1, Math.hypot(v || 0, lado || 0) / 5), 0.4) } ev.tick({}); assert.deepEqual(erros, []) } }
  return { ev, mundo, jogador, anda }
}

describe('clipes', () => {
  // de onde o quadril olha: canto mais baixo da sola em cada tick, em metros
  const pe = (c, osso, t) => { const k = t ? t.toFixed(2) : '0.0', b = c.bones, a = -b[osso].rotation[k].vector[0] * Math.PI / 180, sobe = b[osso].position[k].vector[1], y = b.body.position[k].vector[1] / 16
    const canto = s => ({ s, x: (12 * Math.sin(a) + s * 2 * Math.cos(a)) * 0.9375 / 16, y: y + (12 + sobe - 12 * Math.cos(a) + s * 2 * Math.sin(a)) * 0.9375 / 16 }); return [canto(-1), canto(1)] }
  for (const m of ['lento', 'medio', 'camina', 'corre']) for (const atras of m == 'corre' ? [''] : ['', '_atras']) test('pé apoiado recua o mesmo que o corpo avança: ' + m + atras, () => {
    const c = CLIPES['paso_' + m + atras]; let apoiados = 0
    for (const osso of ['right_leg', 'left_leg']) for (let i = 0; i < 20; i++) {
      const p = pe(c, osso, i / 20), q = pe(c, osso, (i + 1) % 20 / 20)
      for (const p1 of p) { assert.ok(p1.y > -0.012, 'sola no chão: ' + p1.y); const q1 = q.find(o => o.s == p1.s); if (Math.abs(p1.y) > 0.006 || Math.abs(q1.y) > 0.006) continue
        apoiados++; assert.ok(Math.abs(q1.x - p1.x + (atras ? -1 : 1) * PASSADA[m] / 20) < 0.12 * PASSADA[m] / 20, [osso, i, q1.x - p1.x].join(' ')) }
    }
    assert.ok(apoiados >= 8, 'quase nunca apoia: ' + apoiados)
  })
  test('ciclo de 20 chaves, em laço, sem mexer nos braços nem na cabeça', () => {
    for (const [n, c] of Object.entries(CLIPES)) { if (/quieto|de_|golpe/.test(n)) continue; assert.equal(c.loop, true); assert.equal(c.animation_length, 0.95); assert.deepEqual(Object.keys(c.bones).sort(), ['body', 'left_leg', 'right_leg'], n); assert.equal(Object.keys(c.bones.right_leg.rotation).length, 20) }
  })
})

describe('script', () => {
  test('sem o Player Animator não registra nada', () => assert.equal(cliente(false).ev.tick, undefined))
  test('marcha e cadência saem da velocidade', () => {
    for (const [v, m] of [[1, 'lento'], [2.4, 'medio'], [4.317, 'camina'], [5.612, 'corre']]) { const c = cliente(), p = c.jogador('a'); c.anda(20, v); assert.equal(p.clipe(), 'paso_' + m); assert.ok(Math.abs(p.capas[50].vel.speed - v / PASSADA[m]) < 1e-6) }
  })
  test('de costas, de lado e agachado', () => {
    const c = cliente(), p = c.jogador('a'); c.anda(10, -4.3); assert.equal(p.clipe(), 'paso_camina_atras')
    c.anda(10, 3.3, 2.8); assert.equal(p.clipe(), 'paso_camina_izq'); c.anda(10, 3.3, -2.8); assert.equal(p.clipe(), 'paso_camina_der')
    p.ag = true; c.anda(10, 1.3); assert.equal(p.clipe(), 'paso_agachado'); c.anda(10, 0); assert.equal(p.clipe(), 'paso_agachado_quieto'); p.ag = false; c.anda(10, 0); assert.equal(p.clipe(), '')
  })
  test('agachar e levantar: os braços partem da pose anterior e pernas e corpo começam no mesmo tick', () => {
    const c = cliente(), p = c.jogador('a'); c.anda(3)
    for (const [ag, giro, clipe] of [[true, -0.4, 'paso_de_pie'], [false, 0.4, 'paso_de_cuclillas']]) {
      const vel = p.capas[50] && p.capas[50].vel, n = p.capas[51] ? p.capas[51].trocas.length : 0; p.ag = ag; c.anda(1)
      assert.notEqual(p.capas[50].vel, vel); assert.equal(p.capas[50].vel.speed, 1); assert.equal(p.capas[50].mods.length, 1)
      const antes = p.capas[51].veio, soma = antes.mods[0].f; assert.equal(antes.a.a.nome, clipe); assert.equal(p.capas[51].trocas.length, n + 2)
      for (const b of ['rightArm', 'leftArm']) { assert.deepEqual(soma(b).r.v, [giro, 0, 0]); assert.deepEqual(soma(b).o.v, [0, 0, 0]) }
      for (const b of ['head', 'torso', 'body', 'rightLeg', 'leftLeg', 'rightItem']) assert.equal(soma(b), null, b)
      c.anda(8)
    }
  })
  test('parado não deixa nada ligado', () => { const c = cliente(), p = c.jogador('a'); c.anda(5, 0); assert.deepEqual(p.capas, {}); c.anda(10, 4.3); c.anda(12, 0); assert.equal(p.clipe(), '') })
  test('braços no mesmo compasso das pernas', () => {
    const c = cliente(), p = c.jogador('a'); c.anda(6, 4.317); const w = p.walkAnimation, volta = 2 * Math.PI / 0.6662, a = w.p; c.anda(20, 4.317); const ciclos = (w.p - a) / volta; assert.ok(Math.abs(ciclos - 4.317 / PASSADA.camina) < 0.01, String(ciclos))
  })
  test('arma do TaCZ ou do LRTactical, montado, nadando e voando: pernas de sempre', () => {
    for (const f of [p => { p.mainHandItem.id = 'tacz:modern_kinetic_gun' }, p => { p.mainHandItem.id = 'lrtactical:melee' }, p => { p.isPassengerV = true }, p => { p.isVisuallySwimmingV = true }, p => { p.isFallFlyingV = true }]) {
      const c = cliente(), p = c.jogador('a'); f(p); c.anda(10, 4.3); assert.deepEqual(p.capas, {}); const d = cliente(), q = d.jogador('a'); d.anda(10, 4.3); f(q); d.anda(1, 4.3); assert.equal(q.clipe(), '')
    }
  })
  test('pulo: mantém o clipe e para com as pernas abertas; queda longa solta', () => {
    const c = cliente(), p = c.jogador('a'); c.anda(13, 4.317); p.chao = false; c.anda(11, 4.317); assert.equal(p.clipe(), 'paso_camina'); assert.ok(p.capas[50].vel.speed < 0.3); c.anda(6, 4.317); assert.equal(p.clipe(), '')
  })
  test('golpe: o corpo quebra para onde foi empurrado, sem pedalar no ar, com qualquer coisa na mão', () => {
    for (const [f, l, q] of [[-8, 0, 'atras'], [8, 0, 'frente'], [0, 8, 'izq'], [0, -8, 'der'], [0, 0, 'atras']]) for (const mao of ['minecraft:air', 'tacz:modern_kinetic_gun']) {
      const c = cliente(), p = c.jogador('a'); p.mainHandItem.id = mao; c.anda(3); p.hurtTime = 10; p.walkAnimation.s = 1.5; p.chao = false; c.anda(1, f, l); if (mao == 'minecraft:air') assert.ok(p.walkAnimation.s <= 0.2)
      p.hurtTime = 9; c.anda(4, f, l); assert.deepEqual(p.capas[52].trocas, [['paso_golpe_' + q, 2]]); assert.deepEqual(Object.keys(CLIPES['paso_golpe_' + q].bones), ['body'])
    }
  })
  test('teleporte e jogador longe não mexem', () => { const c = cliente(), p = c.jogador('a'), q = c.jogador('b', 200); c.anda(1); p.x += 500; q.x += 500; c.anda(1); assert.equal(p.clipe(), ''); c.anda(10, 4.3); assert.equal(q.clipe(), '') })
})
