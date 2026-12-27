// Modelos 3D no mundo (startup_scripts/cine_mundo.js), sem abrir o jogo.
// Rodar:  node --test testes/unit/cine_mundo.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path')

// matriz só com translação: basta para ver onde cada osso fica
const M4 = function (o) { const m = { p: o ? o.p.slice() : [0, 0, 0], translate(x, y, z) { m.p = [m.p[0] + x, m.p[1] + y, m.p[2] + z]; return m }, rotateX: () => m, rotateY: () => m, rotateZ: () => m }; return m }
function carrega(modelo) {
  const feito = { faces: [], leituras: 0 }, Lista = function () { const a = []; return { a, add: x => a.push(x), addAll: o => a.push(...(o.a || o)) } }
  const classe = {
    'org.joml.Matrix4f': M4, 'java.util.ArrayList': Lista, 'java.lang.Float': { floatToRawIntBits: x => x }, 'com.mojang.math.Transformation': function (m) { return { p: m.p } },
    'net.minecraftforge.client.model.QuadTransformers': { applying: t => ({ process: l => ({ a: l.a.map(q => ({ v: q.v, em: t.p })) }) }) },
    'net.minecraft.client.renderer.block.model.BakedQuad': function (v) { return { v } }, 'net.minecraft.core.Direction': { UP: 1 }, 'net.minecraft.world.item.ItemStack': { EMPTY: 0 },
    'net.minecraft.client.renderer.RenderType': { entityCutoutNoCull: r => r }, 'net.minecraft.resources.ResourceLocation': function (a, b) { this.nome = a + ':' + b }, 'com.mojang.math.Axis': {},
    'net.minecraft.client.Minecraft': { getInstance: () => ({ getModelManager: () => ({ getMissingModel: () => ({ getParticleIcon: () => 0 }) }), getItemRenderer: () => ({ renderQuadList: (p, tipo, l) => feito.faces.push({ tipo, l: l.a }) }) }) }
  }
  const c = { global: {}, console, Java: { loadClass: n => { assert.ok(n in classe, 'classe nova sem teste: ' + n); return classe[n] } }, JsonIO: { readString: () => { feito.leituras++; return JSON.stringify(modelo) } } }
  vm.createContext(c); vm.runInContext(fs.readFileSync(path.join(__dirname, '../../pack/kubejs/startup_scripts/cine_mundo.js'), 'utf8'), c)
  return { G: c.global, feito }
}
// um quadrado de frente para +Z
const face = [0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1, 1, 0, 1, 0, 0, 1, 0, 0, 0]
const modelo = { huesos: [{ n: 'corpo', padre: null, pivote: [0, 1, 0], v: face }, { n: 'braco', padre: 'corpo', pivote: [.5, .2, 0], v: face }, { n: 'mao', padre: 'braco', pivote: [0, -.4, 0], v: face }],
  anims: { anda: { dur: 1, bucle: true, huesos: { corpo: [[0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, 1, 0]] } }, cai: { dur: 1, bucle: false, huesos: { corpo: [[0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 0, -1, 0]] } } } }
const buf = { getBuffer: t => t }

test('cada osso fica no lugar do pai, e a face leva posição, uv e a direção certa', () => {
  const k = carrega(modelo); k.G.cine3dDesenha('x', '', 0, {}, buf, 0, 0, ''); const l = k.feito.faces[0].l
  assert.equal(k.feito.faces[0].tipo.nome, 'kubejs:textures/cine/x.png'); assert.deepEqual(l.map(q => q.em.map(n => +n.toFixed(3))), [[0, 1, 0], [.5, 1.2, 0], [.5, .8, 0]])
  const v = l[0].v; assert.equal(v.length, 32); assert.equal([...v.slice(8, 11)].join(), '1,0,0'); assert.equal(v[3], -1); assert.equal(v[7], 127 << 16)
})
test('a animação anda, repete quando é em laço e para no fim quando não é', () => {
  const k = carrega(modelo), alto = (a, t) => { k.feito.faces.length = 0; k.G.cine3dDesenha('x', a, t, {}, buf, 0, 0, ''); return k.feito.faces[0].l[0].em[1] }
  assert.ok(alto('anda', .1) < alto('anda', .9)); assert.equal(alto('anda', .33), alto('anda', 5.33)); assert.equal(alto('cai', 1), alto('cai', 9)); assert.ok(alto('cai', 9) < .1)
})
test('cada quadro é montado uma vez só, e o arquivo é lido uma vez', () => {
  const k = carrega(modelo); for (let i = 0; i < 50; i++) k.G.cine3dDesenha('x', 'anda', .5, {}, buf, 0, 0, '')
  assert.equal(new Set(k.feito.faces.map(f => f.l)).size, 1); assert.equal(k.feito.leituras, 1)
})
test('esconder um osso esconde também os filhos', () => {
  const k = carrega(modelo); k.G.CINE3D.variantes.sem_braco = { braco: true }; k.G.cine3dDesenha('x', '', 0, {}, buf, 0, 0, 'sem_braco'); assert.equal(k.feito.faces[0].l.length, 1)
})
test('Math.PI não existe no Rhino do pack', () => { assert.ok(!/Math\.(PI|E)\b/.test(fs.readFileSync(path.join(__dirname, '../../pack/kubejs/startup_scripts/cine_mundo.js'), 'utf8'))) })
