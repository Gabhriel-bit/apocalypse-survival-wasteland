// W.I.T.H.E.R. War Drone: roda o desenho de verdade com um jogo de mentira e olha os ângulos quadro a quadro.
//   node --test testes/unit/war_drone.test.js
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const DIR = path.join(__dirname, '..', '..', 'pack', 'kubejs', 'startup_scripts')
const VOLTA = 2 * Math.PI, FPS = 60
const curto = d => Math.abs(((d % VOLTA) + 1.5 * VOLTA) % VOLTA - VOLTA / 2)

function drone(relogio) {
  let ms = relogio, usos = 0
  const nada = () => undefined, matematica = {}
  for (const k of ['sin', 'cos', 'min', 'max', 'exp', 'floor', 'abs']) matematica[k] = Math[k]     // sem Math.PI, como no Rhino do pack
  const ctx = { console, Math: matematica, global: {}, Date: { now: () => ms }, Platform: { isClientEnvironment: () => false }, StartupEvents: { registry: nada }, ForgeEvents: { onEvent: nada }, ForgeModEvents: { onEvent: nada } }
  vm.createContext(ctx)
  vm.runInContext(fs.readFileSync(path.join(DIR, 'drone_wither_modelo.js'), 'utf8') + fs.readFileSync(path.join(DIR, 'drone_wither.js'), 'utf8') + '\n;global.t = { WD, wdDesenha }', ctx)
  const { WD, wdDesenha } = ctx.global.t, eixo = { rotationDegrees: nada }
  ctx.global.WAR_DRONE_MODELO.partes.forEach(p => { WD.p[p[0]] = { xRot: 0, yRot: 0, zRot: 0 } })
  WD.j = { RenderType: { entityCutoutNoCull: nada, eyes: nada, energySwirl: nada }, Axis: { YP: eixo, ZP: eixo } }
  WD.raiz = { render: () => usos++ }
  const pose = { pushPose: nada, popPose: nada, translate: nada, scale: nada, mulPose: nada }
  const passa = (segundos, o, cada) => {
    for (let f = 0; f < segundos * FPS; f++) {
      const t = f / FPS * 20, tick = Math.floor(t + 1e-6), p = o.pos ? o.pos(tick) : [0, 0]
      wdDesenha({ getId: () => o.id || 1, tickCount: tick, getX: () => p[0], getZ: () => p[1], getInvulnerableTicks: () => Math.max(0, (o.invul || 0) - tick), deathTime: o.morto ? Math.min(20, tick + 1) : 0, hurtTime: 0, isPowered: () => false,
        getVisualRotationYInDegrees: () => o.corpo || 0, getViewYRot: () => 0, getViewXRot: () => 0, getHeadYRot: () => 0, getHeadXRot: () => 0 }, t - tick, pose, { getBuffer: nada }, 0)
      for (const k in WD.p) for (const e of ['xRot', 'yRot', 'zRot']) assert.ok(Number.isFinite(WD.p[k][e]), k + ' ' + e)
      if (cada) cada(f, WD.p)
      ms += 1000 / FPS
    }
  }
  return { passa, WD, usos: () => usos }
}

test('na partida os rotores aceleram sem saltar, com o relógio em qualquer hora', () => {
  for (const relogio of [0, 900000, 3500000]) {
    const passos = []; let antes = null
    drone(relogio).passa(11, { invul: 220 }, (f, p) => { if (antes !== null) passos.push(curto(p.rotor0.yRot - antes)); antes = p.rotor0.yRot })
    assert.ok(Math.max(...passos.slice(0, 2 * FPS)) < 0.03, 'começa devagar: ' + Math.max(...passos.slice(0, 2 * FPS)))
    for (let i = 1; i < passos.length; i++) assert.ok(Math.abs(passos[i] - passos[i - 1]) < 0.05, 'salto no quadro ' + i)
    assert.ok(passos[passos.length - 1] > 0.38, 'chega à velocidade de voo')
  }
})
test('inclina o nariz para onde voa, deita para o lado e volta', () => {
  const mede = (pos, corpo) => { const d = drone(1000); let q; d.passa(3, { pos, corpo }, (f, p) => { q = p }); return [d.WD.voo[1].frente, d.WD.voo[1].lado, q.head.xRot] }
  const [f, l, cabeca] = mede(t => [0, t * 0.35]); assert.ok(f > 0.25 && f <= 0.3 && Math.abs(l) < 0.01); assert.ok(Math.abs(cabeca + f) < 1e-6, 'a mira desconta a inclinação')
  assert.ok(mede(t => [0, -t * 0.35])[0] < -0.25, 'de ré, levanta o nariz')
  assert.ok(mede(t => [-t * 0.35, 0], 90)[0] > 0.25, 'virado para oeste e voando para oeste é para a frente')
  assert.ok(mede(t => [t * 0.35, 0])[1] > 0.25); assert.ok(Math.abs(mede(() => [0, 0])[0]) < 1e-6)
})
test('cada drone tem o seu voo, e os que se foram não ficam na memória', () => {
  const d = drone(1000)
  for (let i = 1; i < 60; i++) d.passa(0.1, { id: i, pos: t => [0, t] })
  assert.ok(Object.keys(d.WD.voo).length <= 17)
})
test('na queda os rotores vão parando', () => {
  const passos = []; let antes = null
  drone(1000).passa(1, { morto: true }, (f, p) => { if (antes !== null) passos.push(curto(p.rotor0.yRot - antes)); antes = p.rotor0.yRot })
  assert.ok(passos[passos.length - 1] < passos[0] * 0.3)
})
