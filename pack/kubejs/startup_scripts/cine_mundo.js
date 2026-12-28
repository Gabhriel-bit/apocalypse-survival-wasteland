// Apocalypse Survival - modelos 3D próprios, com ossos e animação, desenhados dentro do mundo. Sem mod novo e sem item ou bloco para cada um.
// Aqui ficam só as peças; quem desenha chama global.cine3dDesenha no evento de renderização do ser.
// Modelo: assets/kubejs/cine/<nome>.json (ossos, faces e animações) e textures/cine/<nome>.png. A textura é um arquivo solto: pelos modelos do
// jogo, a figura ficava invisível depois de recarregar os recursos (troca de idioma). Cada quadro da animação é montado uma vez, com todos os
// ossos no lugar, e sai numa chamada só (ItemRenderer.renderQuadList), na mesma passada dos outros seres: recebe luz, sombra e shader.

// CUADROS: quadros de animação por segundo (uma animação pode pedir os seus com `cuadros`); variantes: nome -> { osso: true } dos ossos que não são desenhados
global.CINE3D = { variantes: { '': null }, CUADROS: 20, d: {}, q: {}, t: {}, j: null }

function c3J() {
  var G = global.CINE3D
  if (G.j) return G.j
  G.j = {
    RL: Java.loadClass('net.minecraft.resources.ResourceLocation'), Axis: Java.loadClass('com.mojang.math.Axis'),
    MC: Java.loadClass('net.minecraft.client.Minecraft'),
    Vazio: Java.loadClass('net.minecraft.world.item.ItemStack').EMPTY,
    M4: Java.loadClass('org.joml.Matrix4f'), Transf: Java.loadClass('com.mojang.math.Transformation'), Mueve: Java.loadClass('net.minecraftforge.client.model.QuadTransformers'), Lista: Java.loadClass('java.util.ArrayList'),
    Tipos: Java.loadClass('net.minecraft.client.renderer.RenderType'), Cara: Java.loadClass('net.minecraft.client.renderer.block.model.BakedQuad'), Dir: Java.loadClass('net.minecraft.core.Direction').UP,
    Flo: Java.loadClass('java.lang.Float')
  }
  return G.j
}
function c3Le(n) {
  var G = global.CINE3D
  if (!G.d[n]) G.d[n] = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/' + n + '.json')))
  return G.d[n]
}
function c3Tipo(n) { var G = global.CINE3D, J = c3J(); if (!G.t[n]) G.t[n] = J.Tipos.entityCutoutNoCull(new J.RL('kubejs', 'textures/cine/' + n + '.png')); return G.t[n] }
// v: x, y, z, u, v por vértice, quatro por face -> lista de faces do jogo (8 inteiros por vértice: posição, cor, uv, luz, normal)
function c3Caras(v, dibujo) {
  var J = c3J(), l = new J.Lista(), B = x => J.Flo.floatToRawIntBits(x), n = Math.floor(v.length / 20)
  for (var i = 0; i < n; i++) {
    var o = i * 20, a = [v[o + 5] - v[o], v[o + 6] - v[o + 1], v[o + 7] - v[o + 2]], b = [v[o + 10] - v[o], v[o + 11] - v[o + 1], v[o + 12] - v[o + 2]]
    var N = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], L = Math.sqrt(N[0] * N[0] + N[1] * N[1] + N[2] * N[2]) || 1, q = []
    var no = (Math.round(N[0] / L * 127) & 255) | ((Math.round(N[1] / L * 127) & 255) << 8) | ((Math.round(N[2] / L * 127) & 255) << 16)
    for (var k = 0; k < 4; k++) { var p = o + k * 5, w = k * 8; q[w] = B(v[p]); q[w + 1] = B(v[p + 1]); q[w + 2] = B(v[p + 2]); q[w + 3] = -1; q[w + 4] = B(v[p + 3]); q[w + 5] = B(v[p + 4]); q[w + 6] = 0; q[w + 7] = no }
    l.add(new J.Cara(q, -1, J.Dir, dibujo, true))
  }
  return l
}
function c3Hueso(n, h) {
  var G = global.CINE3D, k = n + '//' + h.n
  if (!G.q[k]) G.q[k] = c3Caras(h.v, c3J().MC.getInstance().getModelManager().getMissingModel().getParticleIcon())      // o desenho não é usado: alguns mods de desempenho exigem um
  return G.q[k]
}
// chaves -> [rx, ry, rz, px, py, pz] do osso no segundo t
function c3Pose(a, h, t) {
  var k = a.huesos[h]
  if (!k) return null
  var i = 0
  while (i < k.length - 2 && k[i + 1][0] < t) i++
  var p = k[i], q = k[i + 1], f = (t - p[0]) / (q[0] - p[0]), o = []
  for (var j = 1; j < 7; j++) o.push(p[j] + (q[j] - p[j]) * f)
  return o
}
// O corpo inteiro numa pose, numa lista só de faces. É montado na primeira vez e guardado: mover os ossos a cada quadro
// custava mais de 1 ms por figura (3 figuras baixavam de 261 para 134 quadros por segundo).
// oculta: { osso: true } não é desenhado, nem os filhos dele.
function c3Hornea(n, a, t, oculta) {
  var J = c3J(), d = c3Le(n), lista = new J.Lista(), mat = {}
  d.huesos.forEach(h => {
    if (oculta && (oculta[h.n] || (h.padre != null && !mat[h.padre]))) return
    var k = a ? c3Pose(a, h.n, t) : null, m = h.padre == null ? new J.M4() : new J.M4(mat[h.padre]), p = h.pivote
    if (k) m.translate(p[0] + k[3], p[1] + k[4], p[2] + k[5]).rotateZ(k[2]).rotateY(k[1]).rotateX(k[0])
    else m.translate(p[0], p[1], p[2])
    mat[h.n] = m
    if (h.v.length > 0) lista.addAll(J.Mueve.applying(new J.Transf(m)).process(c3Hueso(n, h)))
  })
  return lista
}
// Desenha o modelo n (origem nos pés, frente para -Z) numa chamada só. variante: nome em CINE3D.variantes ou ''.
global.cine3dDesenha = (n, anim, t, pose, buf, luz, overlay, variante) => {
  var G = global.CINE3D, J = c3J(), a = c3Le(n).anims[anim], q = a ? Math.max(1, Math.round(a.dur * (a.cuadros || G.CUADROS))) : 1
  var i = a ? (a.bucle ? Math.floor(t % a.dur / a.dur * q) % q : Math.min(q - 1, Math.floor(t / a.dur * q))) : 0, k = n + '/' + anim + '/' + variante + '/' + i
  if (!G.q[k]) G.q[k] = c3Hornea(n, a, a ? (i + 0.5) / q * a.dur : 0, G.variantes[variante])
  J.MC.getInstance().getItemRenderer().renderQuadList(pose, buf.getBuffer(c3Tipo(n)), G.q[k], J.Vazio, luz, overlay)
}
