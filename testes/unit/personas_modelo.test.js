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
