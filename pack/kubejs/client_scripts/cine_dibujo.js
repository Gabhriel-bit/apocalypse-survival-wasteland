// Apocalypse Survival - Cinemáticas: malhas, câmera e desenho pela GPU.
// Cada malha sobe uma única vez para a memória da placa (VertexBuffer). Por quadro só vão matrizes e
// luzes, por isso o custo não depende da quantidade de faces.

const CineJ = {
  VB: Java.loadClass('com.mojang.blaze3d.vertex.VertexBuffer'), Uso: Java.loadClass('com.mojang.blaze3d.vertex.VertexBuffer$Usage'),
  BB: Java.loadClass('com.mojang.blaze3d.vertex.BufferBuilder'), Modo: Java.loadClass('com.mojang.blaze3d.vertex.VertexFormat$Mode'),
  F: Java.loadClass('com.mojang.blaze3d.vertex.DefaultVertexFormat'), RS: Java.loadClass('com.mojang.blaze3d.systems.RenderSystem'),
  M4: Java.loadClass('org.joml.Matrix4f'), RT: Java.loadClass('com.mojang.blaze3d.pipeline.TextureTarget'), RL: Java.loadClass('net.minecraft.resources.ResourceLocation'),
  GL30: Java.loadClass('org.lwjgl.opengl.GL30'), GL11: Java.loadClass('org.lwjgl.opengl.GL11'), Orden: Java.loadClass('com.mojang.blaze3d.vertex.VertexSorting'), Lado: Java.loadClass('net.minecraft.core.Direction'),
  Estado: Java.loadClass('net.minecraft.commands.arguments.blocks.BlockStateParser'), Reg: Java.loadClass('net.minecraft.core.registries.BuiltInRegistries')
}
const CINED = { sin: {}, malla: {}, modelo: {}, tex: [], fila: [], rt: null, mundo: null, hud: null, quad: null, cubo: null, escala: 2, mide: null }
const CINE_RAD = 0.017453292

function cineRL(p) { return new CineJ.RL('kubejs', p) }
function cineLee(n) { return JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/' + n + '.json'))) }

// ---------- carga por partes, para a imagem preta do começo não travar ----------
function cineSube(b) {
  var vb = new CineJ.VB(CineJ.Uso.STATIC)
  vb.bind()
  vb.upload(b.end())
  CineJ.VB.unbind()
  return vb
}
function cineBuilder(n) {
  var b = new CineJ.BB(n * 32 + 256)
  b.begin(CineJ.Modo.QUADS, CineJ.F.POSITION_COLOR_TEX_LIGHTMAP)
  return b
}
// a imagem também sobe antes: senão o primeiro quadro que a usa trava
function cinePideTex(n) { CINED.fila.push(function () { var r = cineRL('textures/cine/' + n + '.png'); CINED.tex.push(r); Client.getTextureManager().getTexture(r); return true }) }
// Desenha algo transparente sobre a cena. A mistura fica apagada enquanto se desenha: é preciso ligá-la, não basta escolher como mistura.
// Sem isso o vidro sai opaco e tapa o que há atrás. O shader já está posto, então não a apaga de novo.
function cineMezcla(dibuja) {
  CineJ.RS.enableBlend(); CineJ.GL30.glBlendFuncSeparate(770, 771, 0, 1)
  try { dibuja() } finally { CineJ.GL30.glBlendFuncSeparate(1, 0, 1, 0); CineJ.RS.disableBlend() }
}
// trabalho pendente: função que devolve true ao terminar
function cinePide(nombre, sinImagen) {
  if (CINED.malla[nombre] !== undefined) return
  CINED.malla[nombre] = null
  if (!sinImagen) { cinePideTex(nombre); cinePideTex(nombre + '_luz') }
  var st = { v: null, i: 0, b: null }
  CINED.fila.push(function () {
    if (st.v == null) { st.v = cineLee(nombre).v; if (CINED.sin[nombre]) st.v = CINED.sin[nombre](st.v); st.b = cineBuilder(st.v.length / 8); return false }
    var v = st.v, i = st.i, fim = Math.min(v.length, i + 8 * 3200), b = st.b
    for (; i < fim; i += 8) {
      var t = v[i + 7] / 255
      b.vertex(v[i] / 1000, v[i + 1] / 1000, v[i + 2] / 1000).color(t, t, t, 1).uv(v[i + 3] / 8192, v[i + 4] / 8192).uv2(v[i + 5], v[i + 6]).endVertex()
    }
    st.i = i
    if (i < v.length) return false
    CINED.malla[nombre] = cineSube(b)
    return true
  })
}
function cinePideModelo(nombre) {
  if (CINED.modelo[nombre] !== undefined) return
  CINED.modelo[nombre] = null
  cinePideTex(nombre)
  CINED.fila.push(function () {
    var d = cineLee(nombre)
    d.huesos.forEach(h => {
      h.vb = null
      if (h.v.length == 0) return
      var b = cineBuilder(h.v.length / 5), v = h.v
      for (var i = 0; i < v.length; i += 5) b.vertex(v[i], v[i + 1], v[i + 2]).color(0.9, 0.9, 0.9, 1).uv(v[i + 3], v[i + 4]).uv2(0, 0).endVertex()
      h.vb = cineSube(b)
      h.v = null
    })
    CINED.modelo[nombre] = d
    return true
  })
}
// ---------- objetos do pack ----------
// A cena usa o modelo do mod que já está instalado: é lido no jogo e nada é copiado. Se um pacote de recursos melhora o modelo, aqui também sai melhor.
// o: uma entrada de bus_prestados.json. Devolve os pontos [x, y, z, u, v, cor] em metros em relação ao osso, ou null se o objeto não existe ou não tem malha.
const CINE_ATLAS = new CineJ.RL('minecraft', 'textures/atlas/blocks.png')
function cineBits(b) { return (b & 2147483647) == 0 ? 0 : (b < 0 ? -1 : 1) * ((b & 8388607) | 8388608) * Math.pow(2, ((b >>> 23) & 255) - 150) }
// leva a malha à medida real: centro em c, girada, e o lado mais comprido mede largo
function cineAjusta(ps, o) {
  var a = [9e9, 9e9, 9e9], b = [-9e9, -9e9, -9e9], r = o.giro.map(g => g * CINE_RAD), cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2])
  ps.forEach(p => { for (var i = 0; i < 3; i++) { a[i] = Math.min(a[i], p[i]); b[i] = Math.max(b[i], p[i]) } })
  var k = o.largo / Math.max(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  return ps.map(p => {
    var x = (p[0] - (a[0] + b[0]) / 2) * k, y = (p[1] - (a[1] + b[1]) / 2) * k, z = (p[2] - (a[2] + b[2]) / 2) * k
    var y1 = y * cx - z * sx, z1 = y * sx + z * cx, x2 = x * cy + z1 * sy, z2 = z1 * cy - x * sy
    return [x2 * cz - y1 * sz + o.c[0], x2 * sz + y1 * cz + o.c[1], z2 + o.c[2], p[3], p[4], p[5]]
  })
}
function cineDelPack(o) {
  if (!Item.exists(o.id)) return null
  var st = Item.of(o.id), m = Client.getItemRenderer().getModel(st, Client.level, null, 0), ps = [], lados = [null], cj = o.caja
  CineJ.Lado.values().forEach(l => { lados.push(l) })
  lados.forEach(l => {
    m.getQuads(null, l, Client.player.getRandom()).forEach(q => {
      var v = q.getVertices(), n = v.length / 4, cor = q.isTinted() ? Client.getItemColors().getColor(st, q.getTintIndex()) : -1, c = []
      for (var i = 0; i < 4; i++) { var k = i * n; c.push([cineBits(v[k]), cineBits(v[k + 1]), cineBits(v[k + 2]), cineBits(v[k + 4]), cineBits(v[k + 5]), cor]) }
      if (!cj || c.every(p => p[0] > cj[0] - 0.001 && p[1] > cj[1] - 0.001 && p[2] > cj[2] - 0.001 && p[0] < cj[3] + 0.001 && p[1] < cj[4] + 0.001 && p[2] < cj[5] + 0.001)) c.forEach(p => { ps.push(p) })
    })
  })
  return ps.length == 0 ? null : cineAjusta(ps, o)
}

// ---------- cenário feito com os blocos do pack ----------
// larkin.json: que bloco vai em cada lugar e quanta luz chega a cada célula. As formas e texturas saem dos mods instalados.
const CINE_LADOS = [[0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]], CINE_PASTO = 0x9C9462       // a grama seca da cena; as outras tintas, as do jogo
// As placas não têm modelo: o jogo as desenha à parte. São montadas com a tábua da mesma madeira, na medida do jogo
function cineCartel(txt) {
  var L = { south: 0, west: 90, north: 180, east: 270 }, pared = /facing=/.test(txt), a = (pared ? L[txt.replace(/.*facing=([a-z]+).*/, '$1')] : Number(txt.replace(/.*rotation=([0-9]+).*/, '$1')) * 22.5) * CINE_RAD, s = Math.sin(a), k = Math.cos(a), r = []
  var tabla = cineCaras(txt.replace(/_(wall_)?sign.*/, '_planks'))
  ;(pared ? [[0, 0.271, 0.021, 1, 0.5, 0.083]] : [[0, 0.583, 0.458, 1, 0.5, 0.083], [0.458, 0, 0.458, 0.083, 0.583, 0.083]]).forEach(b => tabla.forEach(q => {
    var w = q[3] < 4 ? b[3] : b[5], h = q[3] < 2 ? b[5] : b[4], u = Math.min(q[1][0][3], q[1][2][3]), v = Math.min(q[1][0][4], q[1][2][4])
    r.push([-1, q[1].map(p => { var x = b[0] + p[0] * b[3] - 0.5, z = b[2] + p[2] * b[5] - 0.5; return [x * k - z * s + 0.5, b[1] + p[1] * b[4], z * k + x * s + 0.5, u + (p[3] - u) * w, v + (p[4] - v) * h] }), q[2], q[3]])
  }))
  return r
}
// as faces de um estado de bloco: [lado ou -1, [[x, y, z, u, v] x 4], tinta, direção]
function cineCaras(txt) {
  if (/_sign\[/.test(txt)) return cineCartel(txt)
  var st = CineJ.Estado.parseForBlock(CineJ.Reg.BLOCK.asLookup(), txt, false).blockState(), m = Client.getBlockRenderer().getBlockModel(st), r = [], az = Client.player.getRandom()
  ;[null].concat(CineJ.Lado.values().map(l => l)).forEach((l, i) => {
    m.getQuads(st, l, az).forEach(q => {
      var v = q.getVertices(), n = v.length / 4, c = [], cor = 0xFFFFFF
      if (q.isTinted()) cor = /grass|fern/.test(txt) ? CINE_PASTO : Client.getBlockColors().getColor(st, null, null, q.getTintIndex())
      for (var j = 0; j < 4; j++) { var k = j * n; c.push([cineBits(v[k]), cineBits(v[k + 1]), cineBits(v[k + 2]), cineBits(v[k + 4]), cineBits(v[k + 5])]) }
      r.push([i - 1, c, cor, Number(q.getDirection().ordinal())])
    })
  })
  return r
}
// luz num ponto do lote: mistura das oito células em volta; as cheias não dão luz, e isso escurece os cantos. Fora do lote, campo aberto
function cineLuzEn(d, x, y, z) {
  var X = d.dim[0], Y = d.dim[1], Z = d.dim[2], r = [0, 0, 0, 0]
  if (x < 0 || z < 0 || x > X || z > Z || y > Y) return [1, 0, 1, 1]
  x -= 0.5; y -= 0.5; z -= 0.5
  var a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), f = x - a, g = y - b, h = z - c
  for (var i = 0; i < 8; i++) {
    var p = (i & 1 ? f : 1 - f) * (i & 2 ? g : 1 - g) * (i & 4 ? h : 1 - h)
    if (p < 0.001) continue
    var u = Math.min(X - 1, Math.max(0, a + (i & 1))), v = Math.min(Y - 1, Math.max(0, b + (i >> 1 & 1))), w = Math.min(Z - 1, Math.max(0, c + (i >> 2))), o = ((u * Y + v) * Z + w) * 4
    for (var k = 0; k < 4; k++) { var q = (d.luz.codePointAt(o + k) - 40) / 63; r[k] += q * q * p }
  }
  return r
}
// põe o lote na cena: a torre ao fundo e as filas do lado da câmera
function cineLote(x, y, z) { return [z - 7.5, y - 2, 27.5 - x] }
function cinePideLote(nombre) {
  if (CINED.malla[nombre] !== undefined) return
  CINED.malla[nombre] = null
  var s = { d: null, i: 0, caras: [], n: 0, b: null, falta: [] }
  CINED.fila.push(function () {
    if (s.d == null) { s.d = cineLee(nombre); return false }
    var d = s.d, t0 = Date.now()
    if (s.caras.length < d.pal.length) {
      while (s.caras.length < d.pal.length && Date.now() - t0 < 4) { var e = String(d.pal[s.caras.length]); try { s.caras.push(cineCaras(e)) } catch (x) { s.falta.push(e); s.caras.push([]) } }
      return false
    }
    if (s.b == null) { s.b = cineBuilder(180000) }
    while (s.i < d.b.length && Date.now() - t0 < 4) {
      var i = s.i, l = s.caras[d.b[i]], x = d.b[i + 1], y = d.b[i + 2], z = d.b[i + 3], m = d.b[i + 4]
      s.i += 5
      l.forEach(q => {
        if (q[0] >= 0 && (m >> q[0] & 1) == 0) return
        var n = CINE_LADOS[q[3]], c = q[2]
        q[1].forEach(v => {
          var L = q[0] < 0 ? cineLuzEn(d, x + 0.5, y + 0.5, z + 0.5) : cineLuzEn(d, x + v[0] + n[0] * 0.5, y + v[1] + n[1] * 0.5, z + v[2] + n[2] * 0.5), p = cineLote(x + v[0], y + v[1], z + v[2])
          s.b.vertex(p[0], p[1], p[2]).color((c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255, 1).uv(v[3], v[4]).uv2(Math.round(L[0] * 127) << 8 | Math.round(L[1] * 255), Math.round(L[2] * 127) << 8 | Math.round(L[3] * 255)).endVertex()
          s.n++
        })
      })
    }
    if (s.i < d.b.length) return false
    CINED.malla[nombre] = cineSube(s.b)
    console.info('[Cine] ' + nombre + ': ' + d.b.length / 5 + ' bloques del pack, ' + s.n / 4 + ' caras' + (s.falta.length > 0 ? '; no están: ' + s.falta.join(', ') : ''))
    return true
  })
}

// devolve true quando não falta nada por carregar; trabalha até ms milissegundos
global.cineCarga = ms => {
  var ini = Date.now()
  while (CINED.fila.length > 0 && Date.now() - ini < ms) if (CINED.fila[0]() === true) CINED.fila.shift()
  return CINED.fila.length == 0
}
global.cineLibera = () => {
  Object.keys(CINED.malla).forEach(k => { if (CINED.malla[k] != null) CINED.malla[k].close() })
  Object.keys(CINED.modelo).forEach(k => { if (CINED.modelo[k] != null) CINED.modelo[k].huesos.forEach(h => { if (h.vb != null) h.vb.close() }) })
  if (CINED.cubo != null) CINED.cubo.close()
  if (CINED.quad != null) CINED.quad.close()
  ;['rt', 'mundo', 'hud'].forEach(k => { if (CINED[k] != null) CINED[k].destroyBuffers(); CINED[k] = null })
  CINED.tex.forEach(r => Client.getTextureManager().release(r))       // fora da cena não ocupa memória da placa
  CINED.sin = {}; CINED.malla = {}; CINED.modelo = {}; CINED.fila = []; CINED.tex = []; CINED.cubo = null; CINED.quad = null
}

function cineCubo() {
  if (CINED.cubo != null) return CINED.cubo
  var b = cineBuilder(24), r = 100, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  for (var ax = 0; ax < 3; ax++) for (var s = -1; s < 2; s += 2) for (var k = 0; k < 4; k++) {
    var p = [0, 0, 0]
    p[ax] = s * r; p[(ax + 1) % 3] = q[k][0] * r; p[(ax + 2) % 3] = q[k][1] * r
    b.vertex(p[0], p[1], p[2]).color(1, 1, 1, 1).uv(0, 0).uv2(0, 0).endVertex()
  }
  CINED.cubo = cineSube(b)
  return CINED.cubo
}
function cineQuad() {
  if (CINED.quad != null) return CINED.quad
  var b = new CineJ.BB(256)
  b.begin(CineJ.Modo.QUADS, CineJ.F.POSITION_TEX)
  b.vertex(-1, -1, 0).uv(0, 0).endVertex(); b.vertex(1, -1, 0).uv(1, 0).endVertex(); b.vertex(1, 1, 0).uv(1, 1).endVertex(); b.vertex(-1, 1, 0).uv(0, 1).endVertex()
  CINED.quad = cineSube(b)
  return CINED.quad
}

// ---------- desenho ----------
function cineU(sh, n, a, b, c, d) { sh.safeGetUniform(n).set(a, b, c, d) }

// interpola as chaves de uma animação: {osso: [rx, ry, rz, px, py, pz]} em radianos e blocos
function cinePose(d, nome, t) {
  var a = d.anims[nome], r = {}
  if (!a) return r
  t = a.bucle ? t % a.dur : Math.min(t, a.dur - 0.0001)
  Object.keys(a.huesos).forEach(h => {
    var k = a.huesos[h], i = 0
    while (i < k.length - 2 && k[i + 1][0] < t) i++
    var f = (t - k[i][0]) / (k[i + 1][0] - k[i][0]), o = []
    for (var j = 1; j < 7; j++) o.push(k[i][j] + (k[i + 1][j] - k[i][j]) * f)
    r[h] = o
  })
  return r
}
global.cinePose = cinePose

function cineObjeto(sh, vp, o) {
  var d = CINED.modelo[o.m]
  if (d == null) return
  CineJ.RS.setShaderTexture(0, cineRL('textures/cine/' + o.m + '.png'))
  var pose = o.anim ? cinePose(d, o.anim, o.t || 0) : {}, mat = {}
  if (o.pose) Object.keys(o.pose).forEach(k => { pose[k] = o.pose[k] })
  var e = o.esc || 1
  var raiz = new CineJ.M4().translation(o.p[0], o.p[1], o.p[2]).rotateY((o.giro || 0) * CINE_RAD).rotateX((o.incl || 0) * CINE_RAD).scale(e)
  d.huesos.forEach(h => {
    var k = pose[h.n], m = new CineJ.M4(h.padre == null ? raiz : mat[h.padre])
    if (k) m.translate(h.pivote[0] + k[3], h.pivote[1] + k[4], h.pivote[2] + k[5]).rotateZ(k[2]).rotateY(k[1]).rotateX(k[0])
    else m.translate(h.pivote[0], h.pivote[1], h.pivote[2])
    mat[h.n] = m
    if (h.vb == null || (o.oculta && o.oculta.indexOf(h.n) >= 0)) return
    h.vb.bind()
    h.vb.drawWithShader(m, vp, sh)
  })
}

function cineVP(e, asp) {
  return new CineJ.M4().perspective(e.fov * CINE_RAD, asp, 0.05, 400).lookAt(e.cam[0], e.cam[1], e.cam[2], e.mira[0], e.mira[1], e.mira[2], 0, 1, 0)
}
function cineModo(sh, e, m, t) { cineU(sh, 'Modo', m, t, e.dia, e.ambar) }

function cineAlvo(k, w, h, fundo) {
  var r = CINED[k]
  if (r == null) { r = CINED[k] = new CineJ.RT(w, h, fundo, false); r.setFilterMode(CineJ.GL11.GL_LINEAR) } else if (Number(r.width) != w || Number(r.height) != h) { r.resize(w, h, false); r.setFilterMode(CineJ.GL11.GL_LINEAR) }
  return r
}
// copia o que o jogo já desenhou: 'mundo' antes da interface, 'hud' com ela por cima
global.cineCopia = k => {
  var main = Client.getMainRenderTarget(), w = Number(main.width), h = Number(main.height), r = cineAlvo(k, w, h, false), gl = CineJ.GL30
  gl.glBindFramebuffer(36008, main.frameBufferId)
  gl.glBindFramebuffer(36009, r.frameBufferId)
  gl.glBlitFramebuffer(0, 0, w, h, 0, 0, w, h, 16384, 9728)
  main.bindWrite(true)
}

// o mundo de verdade como fundo: o que o jogo acaba de desenhar passa para a imagem da cena, e as pessoas são desenhadas por cima
function cineFondoReal(RT) {
  var gl = CineJ.GL30, m = CINED.mundo
  if (m == null) return
  gl.glBindFramebuffer(36008, m.frameBufferId); gl.glBindFramebuffer(36009, RT.frameBufferId)
  gl.glBlitFramebuffer(0, 0, Number(m.width), Number(m.height), 0, 0, Number(RT.width), Number(RT.height), 16384, 9729)
}
// sombra suave no chão, por pixels: sem ela as pessoas parecem coladas por cima. l: [x, y, z, largura]
function cineSombras(sh, vp, l) {
  if (CINED.malla.sombra === undefined) {
    var b = cineBuilder(4), q = [[-1, 1], [1, 1], [1, -1], [-1, -1]]
    q.forEach(p => { b.vertex(p[0] / 2, 0, p[1] / 2).color(1, 1, 1, 1).uv(p[0], p[1]).uv2(0, 0).endVertex() })
    CINED.malla.sombra = cineSube(b)
  }
  cineU(sh, 'Modo', 6, 0, 0, 0)
  CineJ.RS.disableDepthTest()
  cineMezcla(() => l.forEach(s => { CINED.malla.sombra.bind(); CINED.malla.sombra.drawWithShader(new CineJ.M4().translation(s[0], s[1], s[2]).scale(s[3]), vp, sh) }))
  CineJ.RS.enableDepthTest()
}

function cineEscena(g, e, t, w, h) {
  var RS = CineJ.RS, sh = global.CINE.sh, RT = cineAlvo('rt', w * CINED.escala, h * CINED.escala, true), vp = cineVP(e, w / h)
  RT.setClearColor(0, 0, 0, 0)
  RT.clear(false)
  if (e.real) cineFondoReal(RT)
  RT.bindWrite(true)
  if (e.sombras) cineSombras(global.CINE.cabina, vp, e.sombras)
  cineU(sh, 'Camara', e.cam[0], e.cam[1], e.cam[2], e.niebla)
  cineU(sh, 'Lampara', e.lampara[0], e.lampara[1], e.lampara[2], e.halo)
  cineU(sh, 'Extra', e.expo, e.altn, e.propio, e.luna)
  if (e.set) RS.setShaderTexture(0, cineRL('textures/cine/' + e.set + '.png'))
  if (e.set) RS.setShaderTexture(1, cineRL('textures/cine/' + e.set + '_luz.png'))
  if (e.cielo) {
    RS.disableDepthTest(); RS.depthMask(false); cineModo(sh, e, 2, t)
    cineCubo().bind(); CINED.cubo.drawWithShader(new CineJ.M4().translation(e.cam[0], e.cam[1], e.cam[2]), vp, sh)
    RS.depthMask(true)
  }
  RS.enableDepthTest(); RS.depthFunc(515)
  if (e.set && CINED.malla[e.set] != null) { cineModo(sh, e, 0, t); CINED.malla[e.set].bind(); CINED.malla[e.set].drawWithShader(new CineJ.M4(), vp, sh) }
  if (!e.real && e.lote && CINED.malla[e.lote] != null) { CineJ.RS.setShaderTexture(0, CINE_ATLAS); cineModo(sh, e, 5, t); CINED.malla[e.lote].bind(); CINED.malla[e.lote].drawWithShader(new CineJ.M4(), vp, sh) }
  e.objetos.forEach(o => {
    cineModo(sh, e, o.modo === undefined ? 1 : o.modo, t)
    cineObjeto(sh, vp, o)
  })
  CineJ.VB.unbind()
  if (e.textos && e.textos.length > 0) cineTextos3D(g, vp, e.textos)
  RS.disableDepthTest()
}

// e: estado da cena no segundo t ou null; c: curvas de entrada e saída
global.cineQuadro = (g, e, c, t) => {
  var RS = CineJ.RS, main = Client.getMainRenderTarget(), w = Number(main.width), h = Number(main.height), p = global.CINE.post
  if (c.k <= 0 && c.peso <= 0) return                       // nos olhos do jogador: não se toca em nada
  g.flush()
  if (c.hud > 0.001) global.cineCopia('hud')
  try { cineCompone(g, e, c, t, RS, main, w, h, p) } finally {
    CineJ.VB.unbind(); main.bindWrite(true)
    RS.enableBlend(); RS.defaultBlendFunc(); RS.enableCull(); RS.enableDepthTest(); RS.depthMask(true)
  }
}
function cineCompone(g, e, c, t, RS, main, w, h, p) {
  RS.disableBlend(); RS.disableCull(); RS.depthMask(true)
  if (e != null) { if (CINEA.c.pinta) CINEA.c.pinta(g, e, t, w, h); else cineEscena(g, e, t, w, h) }
  main.bindWrite(true)
  var q = Math.max(c.k, c.peso), m = CINED.mundo, rt = e != null ? CINED.rt : m
  if (m == null) m = rt
  // por nome e não com setShaderTexture(n, id): essa chamada tem duas versões e o Rhino escolhe a errada
  p.setSampler('Escena', rt)
  p.setSampler('Mundo', m)
  p.setSampler('Hud', c.hud > 0.001 ? CINED.hud : m)
  cineU(p, 'Pant', w, h, t, e != null && c.peso > 0.5 ? e.fundido : 1)
  cineU(p, 'Acab', (e != null ? e.destello : 0.4) * q, (e != null ? e.vineta : 0.75) * q, (e != null ? e.grano : 0.04) * q, 2.35)
  var fo = e != null && e.enfoque ? e.enfoque : [0, 0]
  cineU(p, 'Ojos', 1, 0, 0, fo[1] * h / 1080)
  cineU(p, 'Mezc', e != null ? c.peso : 0, c.hud, c.oscuro, c.franjas)
  var pa = c.papel || [0, 0, 0, 0]
  cineU(p, 'Papel', pa[0], pa[1], pa[2], fo[0] / 10)
  RS.disableDepthTest()
  var id = new CineJ.M4()
  cineQuad().bind(); CINED.quad.drawWithShader(id, id, p)
}

// Letras. width e drawString têm várias versões e o Rhino não sabe qual usar com um texto de letra própria. Escolher a
// versão pela assinatura serve para construtores, mas não para métodos do Minecraft: ele procura pelo nome deformado e não
// encontra. Por isso são usadas duas chamadas que têm uma versão só.
const $CineAncho = Java.loadClass('net.minecraft.client.gui.screens.inventory.tooltip.ClientTextTooltip')
function cineLargo(c) { return Number(new $CineAncho(c.getVisualOrderText()).getWidth(Client.font)) }
// desenha com contorno; o contorno vai quase transparente (4 de 255: com 0 o jogo o deixaria opaco)
function cineLetra(g, c, x, y, cor) { Client.font.drawInBatch8xOutline(c.getVisualOrderText(), Math.round(x), Math.round(y), cor | 0, 0x04000000, g.pose().last().pose(), g.bufferSource(), 15728880) }

// Texto dentro da cena (tela do painel): m = matriz do plano, x/y em pixels de letra
function cineTextos3D(g, vp, textos) {
  var RS = CineJ.RS, mv = RS.getModelViewStack()
  RS.backupProjectionMatrix()
  RS.setProjectionMatrix(vp, CineJ.Orden.DISTANCE_TO_ORIGIN)
  mv.pushPose(); mv.setIdentity(); RS.applyModelViewMatrix()
  RS.enableBlend(); RS.defaultBlendFunc()
  // aconteça o que acontecer as matrizes voltam ao lugar: senão o jogo para de desenhar seres e mãos até reiniciar
  try { textos.forEach(o => {
    var p = g.pose()
    p.pushPose(); p.setIdentity()
    p.mulPoseMatrix(o.m)
    p.scale(o.esc, -o.esc, o.esc)
    try { cineLetra(g, o.c, o.x || 0, o.y || 0, o.cor) } finally { p.popPose() }
  })
  g.flush() } finally {
    mv.popPose(); RS.applyModelViewMatrix()
    RS.restoreProjectionMatrix()
  }
}

global.cinePide = cinePide
global.cinePideModelo = cinePideModelo
global.cineEscala = n => { CINED.escala = n }
