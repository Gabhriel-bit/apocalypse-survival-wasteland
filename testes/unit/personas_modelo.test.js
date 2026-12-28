// Pessoas do vale: roda o desenho de verdade (cine_mundo.js + personas_modelo.js) com matrizes de mentira e segue as mãos quadro a quadro.
//   node --test testes/unit/personas_modelo.test.js
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const K = path.join(__dirname, '..', '..', 'pack', 'kubejs')
const FPS = 60

class M4 {       // só o que os scripts usam de joml: linhas x colunas
  constructor(m) { this.m = m ? m.m.slice() : [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0] }
  vezes(b) { const a = this.m, r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) r.push(a[i * 4] * b[j] + a[i * 4 + 1] * b[4 + j] + a[i * 4 + 2] * b[8 + j] + (j == 3 ? a[i * 4 + 3] : 0)); this.m = r; return this }
  translate(x, y, z) { return this.vezes([1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z]) }
  rotateX(a) { const s = Math.sin(a), c = Math.cos(a); return this.vezes([1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]) }
  rotateY(a) { const s = Math.sin(a), c = Math.cos(a); return this.vezes([c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]) }
  rotateZ(a) { const s = Math.sin(a), c = Math.cos(a); return this.vezes([c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0]) }
  ponto(p) { const a = this.m; return [0, 1, 2].map(i => a[i * 4] * p[0] + a[i * 4 + 1] * p[1] + a[i * 4 + 2] * p[2] + a[i * 4 + 3]) }
}
class Lista { constructor() { this.l = [] } add(x) { this.l.push(x) } addAll(o) { this.l.push(...o.l) } }

function mundo(arquivo) {
  let ms = 5000, montou = 0; const nada = () => undefined, visto = {}
  const java = { 'org.joml.Matrix4f': M4, 'com.mojang.math.Transformation': class { constructor(m) { this.m = m } }, 'java.util.ArrayList': Lista }
  const ctx = { console, global: {}, Date: { now: () => ms }, Java: { loadClass: n => java[n] || { EMPTY: 0 } }, JsonIO: { readString: f => fs.readFileSync(path.join(K, '..', f), 'utf8') }, Platform: { isClientEnvironment: () => false },
    StartupEvents: { registry: nada }, ForgeEvents: { onEvent: nada }, ForgeModEvents: { onEvent: nada }, ClientEvents: { tick: nada } }
  vm.createContext(ctx)
  vm.runInContext(fs.readFileSync(path.join(K, 'startup_scripts/cine_mundo.js'), 'utf8') + '\n' + fs.readFileSync(arquivo || path.join(K, 'startup_scripts/personas_modelo.js'), 'utf8'), ctx)
  const G = ctx.global.CINE3D, eixo = { rotationDegrees: g => { visto.giros.push(g) } }
  G.j = { M4, Transf: java['com.mojang.math.Transformation'], Lista, Vazio: 0, Axis: { XP: eixo, YP: eixo }, MC: { getInstance: () => ({ getItemRenderer: () => ({ renderQuadList: (p, b, l) => visto.listas.push(l) }), getModelManager: () => ({ getMissingModel: () => ({ getParticleIcon: nada }) }) }) },
    RL: class {}, Tipos: { entityCutoutNoCull: nada }, Flo: { floatToRawIntBits: x => x }, Cara: class { constructor(q) { this.q = q } }, Dir: 0,
    Mueve: { applying: t => ({ process: l => { montou++; const o = new Lista(); l.l.forEach(c => o.add([0, 8, 16, 24].map(w => t.m.ponto([c.q[w], c.q[w + 1], c.q[w + 2]])))); return o } }) } }
  const pose = { pushPose: nada, popPose: nada, scale: nada, mulPose: nada, pushTransformation: t => { visto.cuello = t.m.ponto([0, 0, 0]) } }
  return {
    M: ctx.global.PERSM, montou: () => montou, espera: t => { ms += t },
    quadro: (anim, t, quien) => {
      visto.listas = []; visto.giros = []
      ctx.global.persDibuja('june', anim, t === undefined ? ms / 1000 : t, pose, { getBuffer: nada }, 0, 0, 30, 0, quien); ms += 1000 / FPS
      return { corpo: visto.listas[0].l.flat(), pescoco: visto.cuello, giros: visto.giros }
    }
  }
}
const salto = (a, b) => { let m = 0; a.corpo.forEach((p, i) => { m = Math.max(m, Math.hypot(p[0] - b.corpo[i][0], p[1] - b.corpo[i][1], p[2] - b.corpo[i][2])) }); return m * 100 }       // centímetros
module.exports = { mundo, salto, FPS }

test('trocar de pose leva um tempo: o corpo não salta', () => {
  for (const [de, para] of [['idle', 'talk'], ['talk', 'idle'], ['idle', 'walk'], ['walk', 'work'], ['work', 'hide']]) {
    const w = mundo(); let a; for (let i = 0; i < 90; i++) a = w.quadro(de, undefined, '7')
    const direto = mundo().quadro(para, 5, null); assert.ok(salto(a, direto) > 25, 'sem a passagem saltaria')
    let pior = 0, cuello = 0; for (let i = 0; i < 40; i++) { const b = w.quadro(para, undefined, '7'); pior = Math.max(pior, salto(a, b)); cuello = Math.max(cuello, Math.hypot(...b.pescoco.map((x, k) => (x - a.pescoco[k]) * 100))); a = b }
    assert.ok(pior < 20, `${de} -> ${para}: ${pior.toFixed(1)} cm`); assert.ok(cuello < 10, `pescoço ${cuello.toFixed(1)}`); assert.equal(w.M.va['7'].de, null, 'termina na pose certa')
  }
})
test('mudar de ideia no meio continua de onde estava', () => {
  const w = mundo(); let a, pior = 0; for (let i = 0; i < 60; i++) a = w.quadro('idle', undefined, '7')
  for (const anim of ['walk', 'idle', 'walk', 'talk']) for (let i = 0; i < 8; i++) { const b = w.quadro(anim, undefined, '7'); pior = Math.max(pior, salto(a, b)); a = b }
  assert.ok(pior < 20, pior.toFixed(1))
})
test('falar e trabalhar não andam aos trancos', () => {
  for (const anim of ['talk', 'work']) { const w = mundo(); let a = w.quadro(anim, 0, '7'), pior = 0; for (let i = 1; i < 140; i++) { const b = w.quadro(anim, i / FPS, '7'); pior = Math.max(pior, salto(a, b)); a = b } assert.ok(pior < 3.2, anim + ' ' + pior.toFixed(1)) }
})
test('escrever, vigiar e esquentar as mãos também não andam aos trancos', () => {
  for (const anim of ['anota', 'otea', 'calienta_manos']) { const w = mundo(); let a = w.quadro(anim, 0, '7'), pior = 0; for (let i = 1; i < 390; i++) { const b = w.quadro(anim, i / FPS, '7'); pior = Math.max(pior, salto(a, b)); a = b } assert.ok(pior < 1.3, anim + ' ' + pior.toFixed(1)) }
})
test('andando, o pé apoiado quase não treme contra o chão', () => {
  // o corpo avança a cada quadro do jogo e as pernas vão por quadros guardados: a diferença é o tremor do pé
  for (const v of [1.2, 1.6, 2]) {
    const w = mundo(), M = w.M; w.quadro('walk', 0, '7'); const A = M.an.anims.walk; let a = null, treme = []
    for (let i = 0; i < 240; i++) {
      const d = v * i / FPS, b = w.quadro('walk', d / A.metros * A.dur, '7').corpo.map(p => [p[0], p[1], p[2] - d])
      if (a) { let k = 0; b.forEach((p, j) => { if (p[1] + a[j][1] < b[k][1] + a[k][1]) k = j }); treme.push(Math.abs(b[k][2] - a[k][2]) * 100) } a = b      // o ponto mais baixo é o que apoia
    }
    const meio = treme.sort((x, y) => x - y)[120]; assert.ok(meio < 1.6, `a ${v} m/s o pé treme ${meio.toFixed(1)} cm`)
  }
})
test('parado na mesma pose não monta o corpo de novo', () => {
  const w = mundo(); for (let i = 0; i < 300; i++) w.quadro('talk', undefined, '7')
  const n = w.montou(); for (let i = 0; i < 300; i++) w.quadro('talk', undefined, '7'); assert.equal(w.montou(), n)
})
test('dormir, ou aparecer de novo na tela, vai direto', () => {
  const w = mundo(); w.quadro('idle', undefined, '7'); w.quadro('sleep', undefined, '7'); assert.equal(w.M.va['7'].de, null)
  w.quadro('idle', undefined, '7'); w.espera(2000); w.quadro('walk', undefined, '7'); assert.equal(w.M.va['7'].de, null)
})
test('a cabeça segue quem fala, e esconder tira o olhar aos poucos', () => {
  const w = mundo(); for (let i = 0; i < 30; i++) assert.equal(w.quadro('idle', undefined, '7').giros[0], -30)
  const g = []; for (let i = 0; i < 30; i++) g.push(-(w.quadro('hide', undefined, '7').giros[0] || 0)); for (let i = 1; i < g.length; i++) assert.ok(g[i] <= g[i - 1] + 1e-9 && g[i - 1] - g[i] < 5); assert.equal(Math.abs(g[29]), 0)
})

// o desenho no jogo: chama o evento de verdade com uma pessoa de mentira
function desenhista() {
  const nada = () => undefined, eventos = {}, erros = [], eixo = { rotationDegrees: g => g }, log = { fundo: 0, cancelado: 0, desenhos: 0 }; let ms = 5000
  const ctx = { console: { error: x => erros.push(String(x)), log: nada }, global: {}, Date: { now: () => ms }, Java: { loadClass: () => ({}) }, JsonIO: { readString: f => fs.readFileSync(path.join(K, '..', f), 'utf8') }, Platform: { isClientEnvironment: () => true },
    ForgeEvents: { onEvent: (n, f) => { eventos[n.split('$').pop()] = f } } }
  vm.createContext(ctx); vm.runInContext("var c3J = () => global.J, c3Tipo = () => 0\n" + fs.readFileSync(path.join(K, 'startup_scripts/personas_modelo.js'), 'utf8') + "\npmLe = id => { global.PERSM.an = { anims: { walk: { metros: 1, dur: 1 }, idle: { dur: 1 } }, esc: {} } }; pmCuello = () => 0; pmCambia = () => null", ctx)
  ctx.global.J = { Axis: { XP: eixo, YP: eixo, ZP: eixo } }; ctx.global.CINE3D = { CUADROS: 8 }
  ctx.global.cine3dDesenha = id => { if (log.quebra && String(id).endsWith(log.quebra)) throw new Error('quebrou'); log.desenhos++ }
  const pose = { pushPose: () => { log.fundo++ }, popPose: () => { log.fundo-- }, pushTransformation: () => { log.fundo++ }, mulPose: nada, scale: nada }
  const pessoa = { type: 'minecraft:wandering_trader', hasCustomName: () => true, getCustomName: () => ({ getStyle: () => ({ getInsertion: () => 'persona:june:idle' }) }), yBodyRotO: 0, yBodyRot: 0, yHeadRotO: 0, yHeadRot: 0, getId: () => 7, getPitch: () => 10, deathTime: 0, hurtTime: 0, walkAnimation: { speed: () => 0, position: () => 0 } }
  return { log, erros, pessoa, espera: t => { ms += t }, desenha: () => { log.cancelado = 0; log.desenhos = 0; eventos.Pre({ getEntity: () => pessoa, getPartialTick: () => 0.5, getPoseStack: () => pose, getMultiBufferSource: () => 0, getPackedLight: () => 0, setCanceled: () => { log.cancelado++ } }); return log } }
}
test('a pessoa é desenhada no lugar do comerciante', () => {
  const d = desenhista(), r = d.desenha(); assert.deepEqual(d.erros, []); assert.equal(r.cancelado, 1); assert.equal(r.desenhos, 2); assert.equal(r.fundo, 0)
})
test('se algo falha antes de desenhar, o comerciante aparece: nunca um vazio', () => {
  const d = desenhista(); d.pessoa.getPitch = undefined; const r = d.desenha(); assert.equal(r.cancelado, 0); assert.equal(r.fundo, 0); assert.equal(d.erros.length, 1)
})
test('se o desenho falha no meio, a pilha fica em ordem e tenta de novo depois', () => {
  for (const onde of ['june', '_c']) {
    const d = desenhista(); d.log.quebra = onde; assert.equal(d.desenha().fundo, 0, onde); assert.equal(d.desenha().cancelado, 0, 'enquanto espera aparece o comerciante')
    d.log.quebra = null; d.espera(6000); const r = d.desenha(); assert.equal(r.cancelado, 1); assert.equal(r.desenhos, 2); assert.equal(d.erros.length, 1, 'avisa uma vez só')
  }
})
test('nomes que o KubeJS troca ou esconde não voltam', () => {
  for (const f of ['server_scripts/personas.js', 'server_scripts/base.js', 'server_scripts/encuentros.js', 'server_scripts/encuentros_techo.js', 'startup_scripts/personas_modelo.js']) {
    const t = fs.readFileSync(path.join(K, f), 'utf8')
    for (const n of [/\.[gs]etXRot\(/, /\.[gs]etYRot\(/, /source\.getEntity\(/, /\.getStep[XYZ]\(/, /\.toYRot\(/, /\.setDeltaMovement\(/, /\.distanceToSqr\(/, /setLookAt\((?!Number)/]) assert.doesNotMatch(t, n, f)
  }
})
