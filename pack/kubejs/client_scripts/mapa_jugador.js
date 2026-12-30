// Prototipo del mapa del jugador: papel que se despliega y ocupa la pantalla, se acerca con la rueda, se arrastra, y se marca a lápiz.
// Regla de Rhino en el cliente: var en las funciones, estado en un objeto de arriba, reloj con Date.now().
const $MjGrupo = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.WidgetGroup')
const $MjWidget = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.Widget')
const $MjUI = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.ModularUI')
const $MjHolder = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.IUIHolder')
const $MjTela = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.ModularUIGuiContainer')
const $MjRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $MjCadena = Java.loadClass('net.minecraft.client.gui.components.StringWidget')
const $MjMat = Java.loadClass('org.joml.Matrix4f')
const $MjRS = Java.loadClass('com.mojang.blaze3d.systems.RenderSystem')
const $MjTes = Java.loadClass('com.mojang.blaze3d.vertex.Tesselator')
const $MjSube = Java.loadClass('com.mojang.blaze3d.vertex.BufferUploader')
const $MjVB = Java.loadClass('com.mojang.blaze3d.vertex.VertexBuffer')
const $MjUso = Java.loadClass('com.mojang.blaze3d.vertex.VertexBuffer$Usage')
const $MjModo = Java.loadClass('com.mojang.blaze3d.vertex.VertexFormat$Mode')
const $MjFormato = Java.loadClass('com.mojang.blaze3d.vertex.DefaultVertexFormat')
const $MjGR = Java.loadClass('net.minecraft.client.renderer.GameRenderer')
const $MjImagen = Java.loadClass('com.mojang.blaze3d.platform.NativeImage')
const $MjTextura = Java.loadClass('net.minecraft.client.renderer.texture.DynamicTexture')

const MJ_ORDEN = ['folleto', 'ruta', 'ejercito'], MJ_CLAVE = { folleto: 'leaflet', ruta: 'road', ejercito: 'army' }
const MJ_HOJAS = { folleto: { e: 0, nx: 4, ny: 2, tapa: [1420, 0, 420, 535] }, ruta: { e: 1, nx: 6, ny: 2, tapa: [1480, 0, 352, 372] }, ejercito: { e: 2, nx: 4, ny: 3, tapa: [1470, 40, 370, 380] } }
const MJ_SELLOS = ['peligro', 'comida', 'agua', 'refugio', 'nota'], MJ_BOTON = ['danger', 'food', 'water', 'shelter', 'note']
// notas de la historia: hoja, acto desde el que están, clave, pueblo al que se arriman
const MJ_NOTAS = [[0, 1, 'here', 'haven'], [0, 1, 'kovalik', 'mills'], [0, 1, 'thursdays', 'landing'], [0, 2, 'kids', 'gap'], [1, 4, 'bus', 'haven'], [2, 6, 'open', 'gap']]
// marcas de la historia, que ni el agua ni el trapo sacan: hoja, desde qué acto, x, y, giro. Cada cinta tapa un cruce de pliegues roto
const MJ_CINTAS = [[0, 3, 920, 535, 4], [0, 6, 1380, 535, 94], [1, 5, 920, 535, 86], [1, 7, 1227, 535, 3], [2, 7, 1380, 713, -5], [2, 8, 920, 357, 88]]
const MJ = { W: 1840, H: 1070, d: { hojas: [], marcas: [], vistos: [] }, hoja: 'folleto', t0: 0, dura: 0, listo: false, sello: null, borra: false, nueva: null, rl: {}, r: null, erro: false, sonido: 0,
  z: 1, cx: 920, cy: 535, zq: 1, arr: null, valle: null, partes: [], cola: null, tex: false, img: {}, lotes: {}, orden: [], pos: { paso: 0, pila: -1 }, mugre: [0, 0], pide: 0, acto: 1, tecla: 0 }

function mjErr(d, e) { if (MJ.erro) return; MJ.erro = true; console.error('Mapa: ' + d + ': ' + e + ' ' + (e.stack || '')) }
function mjTex(n) { if (!MJ.rl[n]) MJ.rl[n] = new $MjRL('apocalypse', 'textures/mapa/' + n + '.png'); return MJ.rl[n] }
function mjAhora() { return global.mapaReloj ? Number(global.mapaReloj) : Date.now() }   // las pruebas fijan el reloj para sacar el video cuadro por cuadro
function mjSuena(id, vol, tono) { Client.player.playSound(id, vol, tono) }
function mjSuave(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
function mjIdioma() { var c = String(Client.options.languageCode); return c.indexOf('pt') == 0 ? 'pt' : c.indexOf('es') == 0 ? 'es' : 'en' }
function mjDentro(mx, my, x, y, w, h) { return mx >= x && my >= y && mx < x + w && my < y + h }

// ---------- el mundo, a texturas ----------
function mjPrepara(textos) {
  var o = mdJunta(textos), g = {}, C = mdCola(), A, B, D, v = JSON.parse(o.j)
  MJ.valle = v; MJ.tex = false; MJ.cola = C; MJ.lotes = {}; MJ.toby = {}; MJ.agua = g; MJ.van = 0
  A = new $MjImagen(301, 201, false); B = new $MjImagen(MD_W, MD_H, false); D = new $MjImagen(MD_TW, MD_TH, false)
  B.fillRect(0, 0, MD_W, MD_H, 0x00FFFFFF); D.fillRect(0, 0, MD_TW, MD_TH, 0xFFFFFFFF | 0)
  var baja = (im, capa) => { var c = 8 * capa, m = ~(255 << c); return (x, z, n) => { var p = im.getPixelRGBA(x, z); if (n < ((p >> c) & 255)) im.setPixelRGBA(x, z, (p & m) | (n << c)) } }
  var ov = v.sobre || { cordon: [], evac: [], punta: [], controles: [] }, azul = mdAzul(v.caminos), tareas = [() => mdAbre(C, o, g, 301, 201), () => mdMundo(C, g, (x, y, r, gr, b, a) => { A.setPixelRGBA(x, y, ((a << 24) | (b << 16) | (gr << 8) | r) | 0) })]
  v.caminos.forEach(c => { tareas.push(() => mdTrazo(C, c.p, baja(B, c.t), MD_W, MD_H, MD_T, -4800, -3200)) })
  tareas.push(() => { C.luego([C.partes(201, 4, j => { for (var i = 0; i < 301; i++) if (g.casa[j * 301 + i]) for (var a = 0; a < 2; a++) for (var b = 0; b < 2; b++) { var x = i * 4 + a, z = j * 4 + b; if (x < MD_W && z < MD_H) B.setPixelRGBA(x, z, B.getPixelRGBA(x, z) | (255 << 24)) } })]) })
  tareas.push(() => { MJ.cordon = mdCorta(g, ov.cordon); C.luego(MJ.cordon.map(q => () => mdTrazo(C, q, baja(D, 0), MD_TW, MD_TH, 16, -4800, -3200))) }); if (ov.evac.length > 1) tareas.push(() => mdTrazo(C, ov.evac, baja(D, 1), MD_TW, MD_TH, 16, -4800, -3200)); azul.forEach(p => { tareas.push(() => mdTrazo(C, p, baja(D, 2), MD_TW, MD_TH, 16, -4800, -3200)) })
  ov.punta.forEach(p => { tareas.push(() => mdTrazo(C, p, baja(D, 1), MD_TW, MD_TH, 16, -4800, -3200)) })
  tareas.push(() => { [['mundo', A], ['caminos', B], ['trazos', D]].forEach(q => { var t = new $MjTextura(q[1]); MJ.img[q[0]] = new $MjRL('apocalypse', 'mapa_vivo/' + q[0]); t.reset(Client.textureManager, Client.resourceManager, MJ.img[q[0]], null); t.setFilter(true, false)   // reset la sube y la registra: 'register' es ambiguo para Rhino
   }); MJ.tex = true; MJ.cola = null; MJ.tardo = Date.now() - MJ.empezo })
  MJ.empezo = Date.now(); C.luego(tareas)
}
function mjTrabaja(ms) { var t = Date.now(); while (MJ.cola && Date.now() - t < ms) { MJ.van++; if (!MJ.cola.paso()) break } }
ClientEvents.tick(event => { if (MJ.cola) try { mjTrabaja(global.mapaAbierto ? 14 : 6) } catch (e) { MJ.cola = null; mjErr('texturas', e) } })

// ---------- medidas ----------
// el papel ocupa casi toda la pantalla; al costado queda una tira angosta. Todo sale de 1920 x 1080, sin importar la escala de interfaz
function mjMedidas() {
  var W = Number(Client.window.guiScaledWidth), H = Number(Client.window.guiScaledHeight), e = Math.min(W / 1920, H / 1080), r = { W: W, H: H, e: e }
  r.x0 = (W - 66 * e) / 2 - (MJ.ab || 0) * (MJ_PE.abierta - MJ_PE.cerrada) * e * Math.max(0, 1 - (MJ.z - 1) / 0.3); r.y0 = H / 2; r.S = e * MJ.z   // con la hoja entera, las pestañas abiertas corren el papel en vez de taparlo
  return r
}
function mjX(px) { return MJ.r.x0 + (px - MJ.cx) * MJ.r.S }
function mjY(py) { return MJ.r.y0 + (py - MJ.cy) * MJ.r.S }
function mjPx(mx) { return (mx - MJ.r.x0) / MJ.r.S + MJ.cx }
function mjPy(my) { return (my - MJ.r.y0) / MJ.r.S + MJ.cy }
function mjTope() { var r = MJ.r, w = r.W / r.S / 2, h = r.H / r.S / 2; MJ.cx = w >= MJ.W / 2 ? MJ.W / 2 : Math.max(w - 30, Math.min(MJ.W - w + 60, MJ.cx)); MJ.cy = h >= MJ.H / 2 ? MJ.H / 2 : Math.max(h - 30, Math.min(MJ.H - h + 30, MJ.cy)) }
function mjAcerca(mx, my, f) {
  var px = mjPx(mx), py = mjPy(my); MJ.z = Math.max(1, Math.min(5, MJ.z * f)); if (MJ.z < 1.02) MJ.z = 1
  MJ.r = mjMedidas(); MJ.cx = px - (mx - MJ.r.x0) / MJ.r.S; MJ.cy = py - (my - MJ.r.y0) / MJ.r.S; mjTope()
}
var MJ_NIVEL = [1, 1.45, 2.1, 3.05, 4.3]
function mjNivel() { var n = 0; MJ_NIVEL.forEach((v, i) => { if (MJ.z >= v * 0.93) n = i }); return n }

// ---------- dibujo en la gráfica ----------
function mjVertice(b, m, x, y, u, v, c) { b.vertex(m, x, y, 0).uv(u, v).color(c).endVertex() }
// el shader se registra al arrancar; si faltara (recarga de scripts, otro mod), se arma acá la primera vez
function mjShader() {
  if (global.papelShader || MJ.sinShader) return global.papelShader
  try { var SI = Java.loadClass('net.minecraft.client.renderer.ShaderInstance'); global.papelShader = new SI['(net.minecraft.server.packs.resources.ResourceProvider,net.minecraft.resources.ResourceLocation,com.mojang.blaze3d.vertex.VertexFormat)'](Client.resourceManager, new $MjRL('apocalypse', 'papel'), $MjFormato.POSITION_TEX_COLOR) } catch (e) { MJ.sinShader = true; mjErr('shader', e) }
  return global.papelShader
}
function mjPrensa(e) {                                          // deja listo el shader con las texturas de esta hoja
  $MjRS.enableBlend(); $MjRS.defaultBlendFunc(); $MjRS.setShaderTexture(0, mjTex(MJ_ORDEN[e])); $MjRS.setShaderTexture(1, MJ.img.mundo); $MjRS.setShaderTexture(2, MJ.img.caminos); $MjRS.setShaderTexture(3, mjTex('dibujos')); $MjRS.setShaderTexture(4, MJ.img.trazos); $MjRS.setShaderTexture(5, mjTex('letras_' + e + '_' + mjIdioma())); $MjRS.setShaderTexture(6, mjTex('mugre'))
  $MjRS.setShader(() => global.papelShader)
}
// la suciedad la lleva el módulo común de arte-objetos (suciedad.js); acá solo se lee, al abrir y cada dos segundos. Sin ese módulo el papel queda limpio
function mjMugre() { try { MJ.mugre = mdMugre(global.suciedad ? global.suciedad() : null) } catch (e) { MJ.mugre = [0, 0]; mjErr('suciedad', e) } }
function mjColor(e, luz) { var v = MJ.valle; return mdColor(e, luz, MJ.mugre, MJ.acto >= 4, Math.atan2(v.pueblos.ridge[1] - v.pueblos.haven[1], v.pueblos.ridge[0] - v.pueblos.haven[0])) }
function mjHojaEn(g, e, x, y, w, h, u0, v0, u1, v1, luz) {
  g.flush(); mjPrensa(e); var b = $MjTes.getInstance().getBuilder(), m = g.pose().last().pose(), c = mjColor(e, luz)
  b.begin($MjModo.QUADS, $MjFormato.POSITION_TEX_COLOR); mjVertice(b, m, x, y + h, u0, v1, c); mjVertice(b, m, x + w, y + h, u1, v1, c); mjVertice(b, m, x + w, y, u1, v0, c); mjVertice(b, m, x, y, u0, v0, c); $MjSube.drawWithShader(b.end())
}
// un lote queda en la memoria de la gráfica: se arma una vez y después cuesta un solo dibujo por cuadro. q: [x, y, w, h, u0, v0, u1, v1, color]
function mjLote(q) {
  if (!q.length) return null
  var b = $MjTes.getInstance().getBuilder(), m = new $MjMat(), vb = new $MjVB($MjUso.STATIC); b.begin($MjModo.QUADS, $MjFormato.POSITION_TEX_COLOR)
  q.forEach(o => { mjVertice(b, m, o[0], o[1] + o[3], o[4], o[7], o[8]); mjVertice(b, m, o[0] + o[2], o[1] + o[3], o[6], o[7], o[8]); mjVertice(b, m, o[0] + o[2], o[1], o[6], o[5], o[8]); mjVertice(b, m, o[0], o[1], o[4], o[5], o[8]) })
  vb.bind(); vb.upload(b.end()); $MjVB.unbind(); return vb
}
function mjTira(vb, tex, m) { if (!vb) return; $MjRS.enableBlend(); $MjRS.defaultBlendFunc(); $MjRS.setShaderTexture(0, tex); vb.bind(); vb.drawWithShader(m, $MjRS.getProjectionMatrix(), $MjGR.getPositionTexColorShader()); $MjVB.unbind() }
function mjPinta(g, n, x, y, w, h, u, v, uw, vh, tw, th) {       // pedazo de una textura suelta
  var p = g.pose(); p.pushPose(); p.translate(x, y, 0); p.scale(w / uw, h / vh, 1); $MjRS.enableBlend(); $MjRS.defaultBlendFunc()   // el texto dibujado antes la deja apagada: los bordes suaves salían negros y la mancha del dedo, maciza
  g.blit(mjTex(n), 0, 0, Math.round(uw), Math.round(vh), u, v, Math.round(uw), Math.round(vh), tw, th); p.popPose()
}
// rótulos e íconos de la hoja a un acercamiento: se acomodan una vez y quedan en la gráfica
function mjLotes(e, n) {
  var k = e + '|' + n + '|' + mjIdioma(), L = MJ.lotes[k], at, W = 1024, H, ic, ro, W2, bl = 0xFFFFFFFF | 0
  if (L) return L
  L = { d: mrColoca(MAPA_REF, e, mjIdioma(), MJ.valle, MJ.d.vistos || [], MJ_NIVEL[n], mjNotas(e), e == 0 ? mjToby() : null) }; at = MAPA_REF['rotulos_' + mjIdioma()]; H = MAPA_REF.alto_rotulos[mjIdioma()]; W2 = MAPA_REF.placas.length
  L.ro = mjLote(L.d.ro.map(r => { var a = at[r.k]; return [r.x, r.y, r.w, r.h, a[0] / W, a[1] / H, (a[0] + a[2]) / W, (a[1] + a[3]) / H, bl] }))
  L.ic = mjLote(L.d.ic.map(i => { var c = MAPA_REF.placas.indexOf(i.q), f = e == 0 ? 1 : 0; return [i.x - i.s, i.y - i.s, i.s * 2, i.s * 2, c / W2, f / 2, (c + 1) / W2, (f + 1) / 2, i.n && !i.v ? 0xD8FFFFFF | 0 : bl] }))
  if (e == 0) L.di = mjLote(mjDibujos())
  if (e == 2) L.so = mjLote(L.d.sobre.map(q => { var u = q.c < 6 ? [q.c * 64, 0, 64, 64] : [(q.c - 6) * 192, 64, 192, 96]; return [q.x, q.y, q.w, q.h, u[0] / 768, u[1] / 160, (u[0] + u[2]) / 768, (u[1] + u[3]) / 160, bl] }))
  if (e == 1) { ro = []; mrCasillas(MAPA_REF, MJ.valle).forEach(q => { var w = 0, i, s = 0.5, x; for (i = 0; i < q[0].length; i++) w += (MAPA_REF.cifras[q[0].charAt(i)][1] - 2) * s; x = q[3] == 'r' ? q[1] - w : q[1] - w / 2; for (i = 0; i < q[0].length; i++) { var c = MAPA_REF.cifras[q[0].charAt(i)], cw = MAPA_REF.ancho_cifras; ro.push([x - 3 * s, q[2] - 17 * s, 24 * s, 34 * s, c[0] / cw, 0, (c[0] + 24) / cw, 1, bl]); x += (c[1] - 2) * s } }); L.ci = mjLote(ro) }
  MJ.lotes[k] = L; return L
}
// casitas y lomas del folleto: cada una donde el mundo tiene un edificio o una cima (mdCasas, mdLomas). De norte a sur, para que se tapen bien
function mjDibujos() {
  MJ.dib = { casa: [], loma: [] }
  var o = [], bl = 0xFFFFFFFF | 0, ca = {}, k = MJ.valle.larkin, h = MJ.valle.pueblos.haven, pon = (p, t, w, al) => { var q = mrHoja(MAPA_REF, 0, p[0], p[1]); if (mrDentro(MAPA_REF, 0, q[0] - 12, q[1] - 14) && mrDentro(MAPA_REF, 0, q[0] + 12, q[1] + 4) && !(q[0] < 476 && q[1] > 1000)) MJ.dib[t == 8 ? 'loma' : 'casa'].push(p), o.push([q[0] - w / 2, q[1] - al * 0.82, w, al, (t + 0.02) / 10, 0, (t + 0.98) / 10, 1, bl]) }
  MJ.valle.caminos.forEach(c => { c.p.forEach(p => { ca[Math.round(p[0] / 48) + ',' + Math.round(p[1] / 48)] = 1 }) })
  var libre = p => { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) if (ca[(Math.round(p[0] / 48) + a) + ',' + (Math.round(p[1] / 48) + b)]) return false; return !(k && Math.abs(p[0] - h[0]) < 330 && Math.abs(p[1] - h[1]) < 330) }   // encima de una ruta o del plano de Larkin no entra: el edificio existe igual, pero taparía
  mdLomas(MJ.agua).forEach(p => { if (libre(p)) pon(p, 8, 40, 24) }); mdCasas(MJ.agua).forEach(p => { if (libre(p)) pon(p, 4 + Math.abs((p[0] * 7 + p[1] * 13) >> 4) % 4, 24, 28) })
  return o
}
function mjTxt(k) { return Text.translate('apocalypse.map.' + k) }
var MJ_NOTA = 2.6, MJ_LAPIZ = 2.3                               // tamaño de las notas de Odell y de lo que escribe el jugador
function mjToby() {                                              // un solo lugar para todos los acercamientos y todos los actos
  var i = mjIdioma(), g = MJ.agua, en = v => (x, z) => v[Math.max(0, Math.min(200, Math.round((z + 3200) / 32))) * 301 + Math.max(0, Math.min(300, Math.round((x + 4800) / 32)))] == 1
  if (!MJ.toby[i]) MJ.toby[i] = mrFilas(MAPA_REF, i, MJ.valle, mjNotas(0, true), en(g.agua), en(g.bosque), mjDibujos())
  return MJ.toby[i]
}
function mjNotas(e, todas) { return MJ_NOTAS.filter(n => n[0] == e && (todas || MJ.acto >= n[1])).map(n => { var p = mrHoja(MAPA_REF, e, MJ.valle.pueblos[n[3]][0], MJ.valle.pueblos[n[3]][1]); return { k: n[2], x: p[0], y: p[1], w: mjAncho(mjTxt('hand.' + n[2]).font('apocalypse:nota')) * MJ_NOTA, h: 28 } }) }

// ---------- el papel ----------
// t en segundos. La tapa es el panel de arriba a la derecha: de ahí se abre hacia la izquierda y después hacia abajo. Cada panel gira en su bisagra y toma sombra.
function mjPapel(g, r, t) {
  var c = MJ_HOJAS[MJ.hoja], W = MJ.W * r.e, H = MJ.H * r.e, w = W / c.nx, h = H / c.ny, i, j, a, tot = 0, ab = [], bj = [], paso = 0.95 / c.nx
  for (i = 0; i < c.nx; i++) { a = i == c.nx - 1 ? 1 : mjSuave((t - 0.45 - (c.nx - 2 - i) * paso) / (paso * 1.7)); ab.push(a); tot += a }
  for (j = 0; j < c.ny; j++) bj.push(j == 0 ? 1 : mjSuave((t - 1.55 - (j - 1) * 0.42) / 0.6))
  var alto = 0; bj.forEach(b => { alto += b })
  var x1 = r.x0 + tot * w / 2, y = r.y0 - alto * h / 2 + (1 - mjSuave(t / 0.4)) * r.H * 0.55, x, p = g.pose(), m
  for (j = 0; j < c.ny; j++) {
    x = x1
    for (i = c.nx - 1; i >= 0; i--) {
      if (ab[i] > 0.01 && bj[j] > 0.01) {
        p.pushPose(); p.translate(x, y, 0); m = new $MjMat(); m.m00(ab[i]); m.m01((1 - ab[i]) * 0.16); m.m11(bj[j]); m.m10((1 - bj[j]) * 0.05); p.last().pose().mul(m)
        mjHojaEn(g, c.e, -w, 0, w, h, i / c.nx, j / c.ny, (i + 1) / c.nx, (j + 1) / c.ny, 0.45 + 0.55 * ab[i] * bj[j]); p.popPose()
      }
      x -= w * ab[i]
    }
    y += h * bj[j]
  }
  a = Math.floor(t / 0.22)
  if (t < 2.3 && a > MJ.sonido) { MJ.sonido = a; if (a > 1) mjSuena('minecraft:item.book.page_turn', 0.7, 0.62 + 0.09 * (a % 3)) }
}

// Larkin pieza por pieza: las mismas que puso el servidor (VD.r.larkin). Aparece al acercarse; de lejos serían manchas.
// una unidad de dibujo = un bloque. Colores por hoja: calle, vía, casa, edificio, tinta de los nombres
var MJ_TRAMA = [[0xE9D8A8, 0x4A2A22, 0xC79A4A, 0xB4552F, 0x4A2A22], [0xF1E7CB, 0x3A3732, 0x8C8778, 0x55524A, 0x2A2826], [0xE9E0C6, 0x1F1B18, 0x4A423A, 0x1F1B18, 0x1E1A1A]]
var MJ_RUTA = [0xC4452E, 0xB32A20, 0x2A2622]                     // la ruta 9 sobre el plano, del color de cada hoja
var MJ_CASAS = { casas: [[3, 4], [18, 4], [33, 4], [3, 31], [18, 31], [33, 31]], ralo: [[5, 6], [30, 9], [14, 32]], baldio: [], suelta: [[10, 9]], barrio: [[4, 8], [22, 5], [41, 4], [60, 5], [80, 7], [97, 14], [98, 33], [99, 53], [97, 73], [94, 93], [76, 98], [57, 99], [38, 98], [19, 95], [5, 80], [4, 61], [3, 42], [4, 25], [32, 34], [51, 31], [68, 38], [66, 58], [48, 66], [31, 58]] }
var MJ_CON_NOMBRE = ['clinica', 'iglesia', 'hotel', 'bomberos', 'plaza', 'departamentos']
// El ferrocarril: los mismos puntos con los que el servidor lo construye. El folleto es de turismo y no lo trae; el mapa de ruta y la hoja del ejército, sí. Una raya y un durmiente cada tanto
function mjFerro(g, e, a) {
  var v = MJ.valle.via, p = g.pose(), c, K = mjEscala(), i, k, n; if (!v || e == 0 || a < 0.02) return
  c = ((Math.round(200 * a) << 24) | MJ_TRAMA[e][1]) | 0
  mdVia(v.p, (x, z) => { var h = mrHoja(MAPA_REF, e, x, z); return [mjX(h[0]), mjY(h[1])] }).forEach(s => {
    p.pushPose(); p.translate(s[0], s[1], 0); p.last().pose().rotateZ(s[2]); p.scale(K, K, 1); k = s[3] / K
    g.fill(0, -1, Math.ceil(k), 1, c); n = Math.max(1, Math.round(k / 9)); for (i = 0; i < n; i++) g.fill(Math.round((i + 0.5) * k / n), -4, Math.round((i + 0.5) * k / n) + 2, 4, c); p.popPose()
  })
}
function mjLarkin(g, e, r, a) {
  var k = MJ.valle.larkin, v = Math.max(0, Math.min(1, (MJ.z - 1.5) / 0.7)) * a, c = MJ_TRAMA[e], p = g.pose(), o, K = MAPA_REF.K[e] * r.S
  if (!k || v < 0.02) return
  var al = n => ((Math.round(n * v) << 24) | 0), lx = m => (m[1] - k.c[0]) * 16 - 8, lz = m => (m[2] - k.c[1]) * 16 - 8
  o = mrHoja(MAPA_REF, e, k.c[0] * 16 + 8, k.c[1] * 16 + 8); p.pushPose(); p.translate(mjX(o[0]), mjY(o[1]), 0); p.scale(K, K, 1)
  k.m.forEach(m => { if (m[3] == 'suelta') return; var x = lx(m), z = lz(m); g.fill(x - 12, z - 12, x + m[5] * 16 + 12, z + m[6] * 16 + 12, al(235) | c[0]) })
  if (MJ.rutasEn !== k) { MJ.rutasEn = k; MJ.rutas = mdEnPlano(MJ.valle.caminos, k) }   // la ruta pasa por esas calles: sin esto el plano la tapaba al acercar
  MJ.rutas.forEach(q => { var b = q[4] == 0 ? 5 : 3; g.fill(q[0] - b, q[1] - b, q[2] + b, q[3] + b, al(235) | (q[4] == 0 ? MJ_RUTA[e] : c[1])) })
  k.m.forEach(m => {
    var x = lx(m), z = lz(m), w = m[5] * 16, d = m[6] * 16, l = MJ_CASAS[m[3]], i
    if (l) { l.forEach(q => { g.fill(x + q[0], z + q[1], x + q[0] + 11, z + q[1] + 13, al(225) | c[2]) }); return }
    if (m[3] == 'plaza') { g.fill(x + 3, z + 3, x + w - 3, z + d - 3, al(230) | 0x7C9A5A); return }
    if (m[3] == 'parada') { g.fill(x + 3, z + 3, x + w - 3, z + d - 3, al(230) | 0x7C9A5A); g.fill(x + 7, z + 20, x + 19, z + 32, al(240) | c[3]); g.fill(x + 18, z + 7, x + 30, z + 12, al(240) | c[1]); return }   // pasto, la caseta de radio y el refugio
    if (m[3] == 'via') { x += w - 48; for (i = z - 8; i < z + d + 8; i += 7) g.fill(x + 19, i, x + 29, i + 2, al(235) | c[1]); g.fill(x + 21, z - 10, x + 23, z + d + 10, al(235) | c[1]); g.fill(x + 25, z - 10, x + 27, z + d + 10, al(235) | c[1]); return }   // la vía corre de norte a sur
    if (m[3] == 'comercios') { g.fill(x + 1, z + 1, x + w - 1, z + 17, al(235) | c[3]); g.fill(x + 1, z + d - 17, x + w - 1, z + d - 1, al(235) | c[3]); return }
    g.fill(x + 3, z + 3, x + w - 3, z + d - 3, al(240) | c[3])
  })
  p.popPose()
  // los nombres salen de la misma lista que las calles del mundo: primero las avenidas, y de cerca todas y qué es cada edificio sin ícono. Van sobre una tira del color del papel
  mjNombres(e, mjNivel(), k, o).forEach(n => {
    var s = n.q * r.S, v2 = Math.max(0, Math.min(1, (MJ.z - n.z) / 0.3)), m, l = n.w * r.S, h = n.h * r.S; if (v2 < 0.05) return
    p.pushPose(); p.translate(mjX(n.x), mjY(n.y), 0); if (n.gira) { m = new $MjMat(); m.m00(0); m.m01(-1); m.m10(1); m.m11(0); p.last().pose().mul(m) }
    g.fill(Math.round(-h * 0.15), Math.round(-h / 2), Math.round(l + h * 0.15), Math.round(h / 2), al(205 * v2) | c[0]); mjTexto(g, n.t, 0, 0, s, al(245 * v2) | c[4]); p.popPose()
  })
}
// se acomodan una vez por acercamiento. La línea mide 8,6 y las calles están cada 64 bloques: con todas a la vista la letra se achica lo justo
function mjNombres(e, n, k, o) {
  var id = 'n' + e + '|' + n + '|' + mjIdioma(), L, q = n > 3 ? 64 * MAPA_REF.K[e] * 0.92 / 8.6 : 1.5, q2 = 0.85, cj, ca, ed, r, l; if (MJ.lotes[id]) return MJ.lotes[id]; if (n < 2) return []
  L = mjLotes(e, n).d; cj = L.ro.map(b => [b.x, b.y, b.w, b.h]).concat(L.ic.map(b => [b.x - b.s, b.y - b.s, b.s * 2, b.s * 2]), L.notas.map(b => [b.x, b.y, b.w, b.h])); if (e == 0) { r = mjToby(); cj.push([r[0], r[1], r[2], r[3]]) }
  ca = (k.s || []).filter(s => s[3] || n > 3).map(s => { var t = Text.of(s[0]).font('apocalypse:nota'); return { t: t, w: mjAncho(t) * q, h: 8.6 * q, q: q, z: s[3] ? 2.3 : 3.9, gira: !s[1], d: s[2] - (s[1] ? k.c[1] : k.c[0]) * 16 - 8, ea: s[1] } })
  ed = n > 3 ? k.m.filter(m => MJ_CON_NOMBRE.indexOf(m[3]) >= 0).sort((a, b) => MJ_CON_NOMBRE.indexOf(a[3]) - MJ_CON_NOMBRE.indexOf(b[3])).map(m => { var t = mjTxt('block.' + m[3]).font('apocalypse:nota'); return { t: t, w: mjAncho(t) * q2, h: 8.6 * q2, q: q2, z: 3.9, gira: false, bx: (m[1] - k.c[0]) * 16 - 8 + m[5] * 8, bz: (m[2] - k.c[1]) * 16 - 8 + m[6] * 8 } }) : []
  r = mdPlano(k, o, MAPA_REF.K[e], 8.6 * q, cj, ca.map(s => [s.w, s.ea, s.d]), ed.map(s => [s.w, s.bx, s.bz, s.h]))
  l = []; ca.forEach((s, i) => { if (r[0][i]) { s.x = r[0][i][0]; s.y = r[0][i][1]; l.push(s) } }); ed.forEach((s, i) => { if (r[1][i]) { s.x = r[1][i][0]; s.y = r[1][i][1]; l.push(s) } })
  return MJ.lotes[id] = l
}
// ---------- marcas y posición ----------
function mjAncho(t) { return Number(new $MjCadena(t, Client.font).getWidth()) }   // Font.width con un Component es ambiguo para Rhino: mide el widget de texto del juego
function mjMano(s) { return Text.of(s).font('apocalypse:mano') }
function mjTexto(g, t, x, y, k, color) { var p = g.pose(); p.pushPose(); p.translate(x, y, 0); p.scale(k, k, 1); g.drawWordWrap(Client.font, t, 0, -5, 9999, color | 0); p.popPose() }   // drawString es ambiguo para Rhino y elegirlo por firma no anda en métodos; esta tiene una sola versión y no hace sombra
function mjEscala() { return MJ.r.e * 1.05 * Math.pow(MJ.z, 0.35) }  // las marcas crecen poco al acercarse: se leen siempre
// parte: 0 a 1, cuánto del sello ya está dibujado (se descubre de izquierda a derecha, detrás del lápiz)
function mjMarca(g, m, parte) {
  var p = mrHoja(MAPA_REF, MJ_HOJAS[MJ.hoja].e, m.x, m.z), x = mjX(p[0]), y = mjY(p[1]), k = mjEscala(), l = 34 * k, q = Math.max(2, Math.round(96 * parte))
  if (!mjDentro(x, y, -200, -40, MJ.r.W + 220, MJ.r.H + 80)) return
  mjPinta(g, 'sello_' + m.s, x - l / 2, y - l / 2, l * q / 96, l, 0, 0, q, 96, 96, 96)
  if (m.t) mjTexto(g, mjMano(m.t), x + 22 * k, y, k * MJ_LAPIZ, 0xE82C2A2C)
}
// Lo que cambió en el mundo desde que se imprimió la hoja (server_scripts/mapa_cambios.js), escrito con la misma mano que las marcas. El texto va del lado donde no tapa un nombre impreso
var MJ_CAMBIO = { cut: 'peligro', gone: 'peligro', post: 'peligro', clear: 'visto', home: 'refugio', moved: 'nota', body: 'nota', safe: 'visto' }
function mjCambios(L, e, n) {
  var k = 'c' + e + '|' + n + '|' + mjIdioma(); if (MJ.lotes[k]) return MJ.lotes[k]
  var z = MJ_NIVEL[n], s = 1.05 * Math.pow(z, 0.35) / z, cajas = L.d.ro.map(r => [r.x, r.y, r.w, r.h]), sel = [], l = 34 * s, en = (x, y) => mrDentro(MAPA_REF, e, x, y), todas = (MJ.d.cambios || []).filter(c => MJ_CAMBIO[c[0]]), casa = c => c[0] == 'safe', juntos = []
  // los edificios limpios van al final: el visto se corre si cae sobre un nombre o sobre otra nota, y de lejos no dice nada y uno solo vale por los vecinos
  return MJ.lotes[k] = todas.filter(c => !casa(c)).concat(todas.filter(c => { if (!casa(c)) return false; if (n > 2) return true; var p = mrHoja(MAPA_REF, e, c[1], c[2]); if (juntos.some(q => Math.abs(q[0] - p[0]) < l * 1.5 && Math.abs(q[1] - p[1]) < l * 1.5)) return false; juntos.push(p); return true })).map(c => {
    var p = mrHoja(MAPA_REF, e, c[1], c[2]), ocup = casa(c) ? cajas.concat(sel) : cajas, t = null, b = [0, 0], w, h = 22 * s
    if (casa(c)) p = mdCorre(p, l, ocup, en)
    if (!casa(c) || n > 2) { t = mjTxt('hand.' + c[0]).font('apocalypse:mano'); w = mjAncho(t) * MJ_LAPIZ * s; b = mdHueco(p, w, h, h, ocup, en); cajas.push([p[0] + b[0], p[1] + b[1] - h / 2, w, h]) }
    sel.push([p[0] - l / 2, p[1] - l / 2, l, l]); return { k: MJ_CAMBIO[c[0]], x: p[0], y: p[1], t: t, dx: b[0] / s, dy: b[1] / s }
  })
}
function mjCambio(g, q) {
  var x = mjX(q.x), y = mjY(q.y), k = mjEscala(), l = 34 * k; if (!mjDentro(x, y, -300, -60, MJ.r.W + 400, MJ.r.H + 120)) return
  if (q.k == 'visto') mjPinta(g, 'visto', x - l / 2, y - l / 2, l, l, 0, 0, 48, 48, 48, 48); else mjPinta(g, 'sello_' + q.k, x - l / 2, y - l / 2, l, l, 0, 0, 96, 96, 96, 96)
  if (q.t) mjTexto(g, q.t, x + q.dx * k, y + q.dy * k, k * MJ_LAPIZ, 0xE82C2A2C)
}
function mjCerca(mx, my) {
  var b = null, bd = 22 * mjEscala()
  MJ.d.marcas.forEach(m => { var p = mrHoja(MAPA_REF, MJ_HOJAS[MJ.hoja].e, m.x, m.z), d = Math.sqrt(Math.pow(mjX(p[0]) - mx, 2) + Math.pow(mjY(p[1]) - my, 2)); if (d < bd) { bd = d; b = m } })
  return b
}
function mjPosicion(g) {
  var o = MJ.pos, e = MJ_HOJAS[MJ.hoja].e, p, x, y, l, a
  if (!o.paso) return
  p = o.paso == 2 ? mrHoja(MAPA_REF, e, Number(Client.player.x), Number(Client.player.z)) : mrHoja(MAPA_REF, e, o.x, o.z); if (!mrDentro(MAPA_REF, e, p[0], p[1])) return
  x = mjX(p[0]); y = mjY(p[1])
  if (o.paso == 1) { l = o.r * MAPA_REF.K[e] * MJ.r.S * 2.08; mjPinta(g, 'circulo', x - l / 2, y - l / 2, l, l, 0, 0, 256, 256, 256, 256); return }
  l = 40 * mjEscala(); a = g.pose(); a.pushPose(); a.translate(x, y, 0); a.last().pose().rotateZ((Number(Client.player.getYaw()) + 90) * 0.01745329); mjPinta(g, 'punto', -l / 2, -l / 2, l, l, 0, 0, 96, 96, 96, 96); a.popPose()
}

// ---------- pestañas del costado ----------
// Papeles gastados que asoman del borde derecho. Cerrados muestran el dibujo; se estiran y dicen su nombre al abrir el mapa (5 segundos), y después de a una, la que tiene el cursor encima. El que está en uso queda estirado y subrayado en rojo
var MJ_PE = { alto: 68, cerrada: 84, abierta: 252, junta: 7, grupo: 20 }
function mjPestanas(r) {
  var e = r.e, l = [], y, tot = 0, o = MJ.pos, ap = o.pila >= 0 ? (o.nav ? 'apocalypse:drone_navigator' : 'apocalypse:army_gps') : o.paso == 1 ? 'minecraft:compass' : null, ab = MJ.ab || 0, abre = MJ.abre || {}
  MJ_ORDEN.forEach(n => { if (MJ.d.hojas.indexOf(n) >= 0) l.push({ t: 'hoja', n: n, g: 0, usa: n == MJ.hoja, x: mjTxt('ui.' + MJ_CLAVE[n]) }) })
  MJ_SELLOS.forEach((s, i) => { l.push({ t: 'sello', n: s, g: 1, usa: MJ.sello == s, x: mjTxt('ui.' + MJ_BOTON[i]), k: String(i + 1) }) }); l.push({ t: 'goma', g: 1, usa: MJ.borra, x: mjTxt('ui.erase'), k: '6' })
  if (ap) l.push({ t: 'aparato', n: ap, g: 2, usa: false, x: mjTxt(o.pila == 0 ? 'pos.battery' : o.paso == 2 ? 'pos.exact' : 'pos.area') })
  l.push({ t: 'cierra', g: 3, usa: false, x: mjTxt('ui.close'), k: MJ.letra })
  l.forEach((q, i) => { tot += MJ_PE.alto + (i ? (l[i - 1].g == q.g ? MJ_PE.junta : MJ_PE.grupo) : 0) }); y = (1080 - tot) / 2
  l.forEach((q, i) => { if (i) y += l[i - 1].g == q.g ? MJ_PE.junta : MJ_PE.grupo; var w = MJ_PE.cerrada + (MJ_PE.abierta - MJ_PE.cerrada) * (q.usa && q.g == 1 ? 1 : Math.max(ab, abre[i] || 0)); q.i = i; q.w = w * e; q.h = MJ_PE.alto * e; q.X = r.W - q.w; q.Y = r.H / 2 + (y - 540) * e; y += MJ_PE.alto })
  return l
}
function mjEnPestana(mx, my) { return MJ.r ? mjPestanas(MJ.r).filter(q => mjDentro(mx, my, q.X, q.Y, q.w, q.h))[0] || null : null }
function mjEtiqueta(g, t, x, y) {                                 // papelito al lado del cursor
  var k = Math.max(0.5, MJ.r.e * 1.9), w = mjAncho(t) * k + 12 * MJ.r.e, h = 9 * k + 9 * MJ.r.e; x = Math.min(x, MJ.r.W - w - 4); y = Math.max(2, Math.min(y, MJ.r.H - h - 2))
  g.fill(Math.round(x + 1), Math.round(y + 1), Math.round(x + w + 1), Math.round(y + h + 1), 0x70000000 | 0); g.fill(Math.round(x), Math.round(y), Math.round(x + w), Math.round(y + h), 0xFFEFE6CF | 0)
  mjTexto(g, t, x + 6 * MJ.r.e, y + h / 2 + 1 * k, k, 0xFF2E2C32)
}
function mjCostado(g, r, mx, my) {
  var e = r.e, t = mjAhora(), dt = Math.min(0.1, (t - (MJ.abT || t)) / 1000), quiere = t - MJ.t0 - MJ.dura * 1000 < 5000, p = g.pose(), enc = null; MJ.abre = MJ.abre || {}
  if (MJ.arr) quiere = false; MJ.abT = t; MJ.ab = Math.max(0, Math.min(1, (MJ.ab || 0) + (quiere ? 1 : -1) * dt * 6))
  mjPestanas(r).forEach(q => {
    var s = mjDentro(mx, my, q.X, q.Y, q.w, q.h), ic = 50 * e, ix = q.X + 22 * e, iy = q.Y + (q.h - ic) / 2, v = Math.max(0, Math.min(1, (q.w / e - 120) / 90)), k, an, al, c, h
    if (s) enc = q; MJ.abre[q.i] = Math.max(0, Math.min(1, (MJ.abre[q.i] || 0) + (s && !MJ.arr ? 1 : -1) * dt * 6))
    g.fill(Math.round(q.X + 10 * e), Math.round(q.Y + 6 * e), Math.ceil(r.W), Math.round(q.Y + q.h + 5 * e), 0x60000000 | 0)
    c = s ? 1 : 0.9; g.flush(); $MjRS.enableBlend(); $MjRS.setShaderColor(c, c, c, 1); mjPinta(g, 'pestana', q.X, q.Y, q.w, q.h, 0, (q.i % 4) * 88, 300 * q.w / (MJ_PE.abierta * e), 88, 300, 352); $MjRS.setShaderColor(1, 1, 1, 1)
    if (q.t == 'hoja') { h = MJ_HOJAS[q.n]; c = h.tapa; al = 54 * e; an = al * c[2] / c[3]; mjHojaEn(g, h.e, ix + (ic - an) / 2, q.Y + (q.h - al) / 2, an, al, c[0] / MJ.W, c[1] / MJ.H, (c[0] + c[2]) / MJ.W, (c[1] + c[3]) / MJ.H, 1) }
    else if (q.t == 'sello') mjPinta(g, 'sello_' + q.n, ix, iy, ic, ic, 0, 0, 96, 96, 96, 96)
    else if (q.t == 'goma') mjPinta(g, 'goma', ix, iy, ic, ic, 0, 0, 96, 96, 96, 96)
    else if (q.t == 'aparato') {
      p.pushPose(); p.translate(ix + 3 * e, q.Y + 6 * e, 0); p.scale(2.75 * e, 2.75 * e, 1); g.renderItem(Item.of(q.n), 0, 0); p.popPose()
      if (MJ.pos.pila >= 0) { g.fill(Math.round(ix), Math.round(q.Y + q.h - 13 * e), Math.round(ix + ic), Math.round(q.Y + q.h - 8 * e), 0xFF4A443A | 0); g.fill(Math.round(ix), Math.round(q.Y + q.h - 13 * e), Math.round(ix + ic * MJ.pos.pila / 1800), Math.round(q.Y + q.h - 8 * e), (MJ.pos.pila > 200 ? 0xFF5E7A3A : 0xFFB03A20) | 0) }
    } else { k = 3.1 * e; c = Text.of(MJ.letra).font('apocalypse:nota'); mjTexto(g, c, ix + (ic - mjAncho(c) * k) / 2, q.Y + q.h / 2, k, 0xFF2E2A28) }
    if (v > 0.05) {                                                // el nombre a mano; si no entra en ese idioma, se achica
      c = q.x.font('apocalypse:nota'); k = Math.min(2.5 * e, 142 * e / mjAncho(c)); al = Math.round(v * 255) << 24
      mjTexto(g, c, q.X + 84 * e, q.Y + q.h / 2, k, al | 0x2E2A28)
      if (q.k && q.g == 1) mjTexto(g, Text.of(q.k).font('apocalypse:nota'), q.X + 230 * e, q.Y + 17 * e, 1.5 * e, al | 0x7A6A50)
      if (q.usa) { an = Math.min(150 * e, mjAncho(c) * k + 14 * e); g.flush(); $MjRS.enableBlend(); mjPinta(g, 'subraya', q.X + 78 * e, q.Y + q.h - 25 * e, an, 20 * e, 0, 0, 256, 40, 256, 40) }
    }
  })
  return enc != null
}

function mjCintas(g, e, a) {                                      // debajo de los rótulos: nunca tapan un nombre
  var p = g.pose(); g.flush(); $MjRS.enableBlend(); $MjRS.setShaderColor(1, 1, 1, a)
  MJ_CINTAS.forEach(c => { if (c[0] != e || MJ.acto < c[1]) return; p.pushPose(); p.translate(mjX(c[2]), mjY(c[3]), 0); p.last().pose().rotateZ(c[4] * 0.01745329); mjPinta(g, 'cinta', -88 * MJ.r.S, -23 * MJ.r.S, 176 * MJ.r.S, 46 * MJ.r.S, 0, 0, 352, 92, 352, 92); p.popPose() })
  $MjRS.setShaderColor(1, 1, 1, 1)
}

// En un mundo nuevo el servidor tarda unos minutos en leer el valle. Mientras tanto se ve el papel plegado, con su tapa, por qué no abre y cuánto falta. Al terminar se despliega solo desde ahí.
function mjEspera(g, r) {
  var h = MJ_HOJAS[MJ.hoja], c = h.tapa, k = 1.2 * r.e, w = c[2] * k, al = c[3] * k, x = (r.W - 66 * r.e - w) / 2, y = r.H * 0.44 - al / 2, v, a = mjAhora(), q = 1.9 * r.e, t, b = 300 * r.e, z = y + al + 34 * r.e
  if (!MJ.valle && a - (MJ.pideVa || 0) > 1000) { MJ.pideVa = a; Client.player.sendData('apoc_mapa', { op: 'espera' }) }
  v = MJ.valle ? 92 + 8 * Math.min(1, MJ.van / (MJ.van + (MJ.cola ? MJ.cola.quedan() : 0) * 40 + 1)) : 0.92 * (MJ.va || 0); MJ.vaVe = Math.max(MJ.vaVe || 0, v)
  g.fill(Math.round(x + 7 * r.e), Math.round(y + 9 * r.e), Math.round(x + w + 7 * r.e), Math.round(y + al + 9 * r.e), 0x80000000 | 0); g.flush(); $MjRS.enableBlend(); $MjRS.defaultBlendFunc()
  mjPinta(g, MJ.hoja, x, y, w, al, c[0], c[1], c[2], c[3], MJ.W, MJ.H); mjPinta(g, 'letras_' + h.e + '_' + mjIdioma(), x, y, w, al, c[0], c[1], c[2], c[3], MJ.W, MJ.H)
  t = mjTxt('ui.wait'); mjTexto(g, t, x + w / 2 - mjAncho(t) * q / 2, z, q, 0xFFEFE6CF)
  g.fill(Math.round(x + w / 2 - b / 2), Math.round(z + 20 * r.e), Math.round(x + w / 2 + b / 2), Math.round(z + 26 * r.e), 0xFF3A362F | 0); g.fill(Math.round(x + w / 2 - b / 2), Math.round(z + 20 * r.e), Math.round(x + w / 2 - b / 2 + b * MJ.vaVe / 100), Math.round(z + 26 * r.e), 0xFFD9A441 | 0)
  t = Text.translate('apocalypse.map.ui.wait2', MJ.letra || 'M'); q = 1.5 * r.e; mjTexto(g, t, x + w / 2 - mjAncho(t) * q / 2, z + 46 * r.e, q, 0xFFB8AE98); MJ.t0 = a - 420
}
function mjDibuja(g, mx, my) {
  var r = MJ.r = mjMedidas(), t = (mjAhora() - MJ.t0) / 1000, e = MJ_HOJAS[MJ.hoja].e, n, L, m, a, p, x, y
  MJ.listo = t >= MJ.dura
  g.fill(0, 0, Math.ceil(r.W), Math.ceil(r.H), ((Math.round(205 * mjSuave(t / 0.4)) << 24) | 0x0C0B0A) | 0)
  if (!MJ.tex || !mjShader()) { mjEspera(g, r); return }
  if (!MJ.listo) { mjPapel(g, r, t); return }
  mjTope(); mjHojaEn(g, e, mjX(0), mjY(0), MJ.W * r.S, MJ.H * r.S, 0, 0, 1, 1, 1)
  n = mjNivel(); L = mjLotes(e, n); a = Math.min(1, (t - MJ.dura) / 0.35)
  p = g.pose(); p.pushPose(); p.translate(mjX(0), mjY(0), 0); p.scale(r.S, r.S, 1); m = new $MjMat($MjRS.getModelViewMatrix()); m.mul(p.last().pose()); p.popPose()
  mjFerro(g, e, a); mjLarkin(g, e, r, a); mjCintas(g, e, a)
  $MjRS.setShaderColor(1, 1, 1, a); if (L.di) mjTira(L.di, mjTex('dibujos'), m); if (L.so) mjTira(L.so, mjTex('sobre'), m); mjTira(L.ic, mjTex('placas'), m); mjTira(L.ro, mjTex('rotulos_' + mjIdioma()), m); if (L.ci) mjTira(L.ci, mjTex('cifras'), m); $MjRS.setShaderColor(1, 1, 1, 1)
  L.d.notas.forEach(q => {                                        // con un borde de papel: si no, se pierde sobre las casas y los pinos
    var tx = mjTxt('hand.' + q.k).font('apocalypse:nota'), nx = mjX(q.x), ny = mjY(q.y + q.h / 2), nk = MJ_NOTA * r.S * q.s, al = Math.round(a * 235) << 24, o = nk * 0.75
    ;[[-1, 0], [1, 0], [0, -1], [0, 1], [-0.7, -0.7], [0.7, 0.7]].forEach(v => { mjTexto(g, tx, nx + v[0] * o, ny + v[1] * o, nk, al | (e == 0 ? 0xF0E2BE : 0xE8DEC4)) }); mjTexto(g, tx, nx, ny, nk, al | (e == 2 ? 0x1E1A1A : 0x182C7C))
  })
  if (e == 0) { x = mjToby(); mjPinta(g, 'filas', mjX(x[0]), mjY(x[1]), x[2] * r.S, x[3] * r.S, 0, 0, 400, 248, 400, 248) }
  L.d.ic.forEach(i => { if (i.v) { x = i.s * 1.3 * r.S; mjPinta(g, 'visto', mjX(i.x + i.s * 0.35), mjY(i.y - i.s * 1.35), x, x, 0, 0, 48, 48, 48, 48) } })
  mjCambios(L, e, n).forEach(q => { mjCambio(g, q) }); mjPosicion(g); MJ.d.marcas.forEach(q => { mjMarca(g, q, 1) })
  if (mjAhora() - MJ.pide > 2000) { MJ.pide = mjAhora(); mjMugre(); Client.player.sendData('apoc_mapa', { op: 'donde' }) }
  var ocup = mjCostado(g, r, mx, my), q = MJ.nueva, px = mx, py = my, k = mjEscala()
  if (!ocup && !q && !MJ.sello && !MJ.arr) {                                             // al pasar por un ícono dice qué es y en qué pueblo
    x = mjPx(mx); y = mjPy(my); var c = L.d.ic.filter(i => Math.abs(i.x - x) < i.s && Math.abs(i.y - y) < i.s)[0]
    if (c) mjEtiqueta(g, Text.of(MAPA_REF.nombres_funcion[c.q][mjIdioma()] + '  ·  ' + mjPueblo(c.id)), mx + 14 * r.e, my + 12 * r.e)
  }
  if (q) {
    var h = Math.min(1, (mjAhora() - q.t0) / 520), pp = mrHoja(MAPA_REF, e, q.x, q.z); mjMarca(g, q, h)
    px = mjX(pp[0]) + (h < 1 ? (h - 0.5) * 34 * k + Math.sin(h * 40) * 2 * k : 22 * k + mjAncho(mjMano(q.t)) * k * MJ_LAPIZ + 3 * k); py = mjY(pp[1]) + (h < 1 ? Math.cos(h * 34) * 10 * k : 6 * k)
    if (h >= 1 && q.t == '' && mjAhora() % 900 < 500) mjTexto(g, mjMano('_'), mjX(pp[0]) + 22 * k, mjY(pp[1]), k * MJ_LAPIZ, 0xB42C2A2C)
  }
  if (q || (MJ.sello && !ocup)) { var l = 84 * r.e; mjPinta(g, 'lapiz', px - l * 0.03, py - l * 0.97, l, l, 0, 0, 128, 128, 128, 128) }
}
function mjPueblo(id) {                                          // el pueblo más cerca del lugar
  var v = MJ.valle, l = v.lugares.filter(q => q.id == id)[0], b = 1e9, r = '', k, d
  for (k in v.pueblos) { d = Math.pow(v.pueblos[k][0] - l.x, 2) + Math.pow(v.pueblos[k][1] - l.z, 2); if (d < b) { b = d; r = MAPA_REF.pueblos[k] } }
  v.menores.forEach((m, i) => { d = Math.pow(m[0] - l.x, 2) + Math.pow(m[1] - l.z, 2); if (d < b) { b = d; r = MAPA_REF.menores[i] } }); return r
}

// ---------- entrada ----------
function mjCierraNueva(guarda) {
  var n = MJ.nueva
  if (!n) return
  MJ.nueva = null
  if (guarda) { MJ.d.marcas.push({ i: -1, s: n.s, x: n.x, z: n.z, t: n.t }); Client.player.sendData('apoc_mapa', { op: 'marca', sello: n.s, x: n.x, z: n.z, texto: n.t }) }
}
function mjElige(f) { MJ.borra = f == 5 && !MJ.borra; MJ.sello = f < 5 && MJ.sello != MJ_SELLOS[f] ? MJ_SELLOS[f] : null; mjSuena('minecraft:item.book.page_turn', 0.35, 1.7) }
global.mapaRaton = function (mx, my, b) {
  var r = MJ.r, c
  if (!r || !MJ.listo) { MJ.t0 = 0; return true }                // un clic salta el despliegue
  if (MJ.nueva) { mjCierraNueva(true); return true }
  c = mjEnPestana(mx, my)
  if (c) {
    if (c.t == 'cierra') { Client.setScreen(null); return true }
    if (c.t == 'hoja') { if (c.n != MJ.hoja) mjMuestra(c.n, true); return true }
    if (c.t == 'aparato') return true
    mjElige(c.t == 'goma' ? 5 : MJ_SELLOS.indexOf(c.n)); return true
  }
  MJ.arr = { mx: mx, my: my, cx: MJ.cx, cy: MJ.cy, mov: 0, b: b }
  return true
}
global.mapaArrastra = function (mx, my) { var a = MJ.arr; if (!a) return; a.mov = Math.max(a.mov, Math.abs(mx - a.mx) + Math.abs(my - a.my)); if (a.mov > 5 * MJ.r.e) { MJ.cx = a.cx - (mx - a.mx) / MJ.r.S; MJ.cy = a.cy - (my - a.my) / MJ.r.S; mjTope() } }
global.mapaSuelta = function (mx, my, b) {                         // si no se arrastró, es un toque: marcar o borrar
  var a = MJ.arr, e = MJ_HOJAS[MJ.hoja].e, px, py, w, m
  MJ.arr = null
  if (!a || a.mov > 5 * MJ.r.e || b != 0) return true
  px = mjPx(mx); py = mjPy(my)
  if (MJ.borra) { m = mjCerca(mx, my); if (m) { MJ.d.marcas = MJ.d.marcas.filter(o => o != m); Client.player.sendData('apoc_mapa', { op: 'borra', id: m.i }); mjSuena('minecraft:item.brush.brushing.generic', 0.6, 1.4) } return true }
  if (MJ.sello && mrDentro(MAPA_REF, e, px, py)) { w = mrMundo(MAPA_REF, e, px, py); MJ.nueva = { s: MJ.sello, x: Math.round(w[0]), z: Math.round(w[1]), t: '', t0: mjAhora() }; mjSuena('minecraft:ui.cartography_table.take_result', 0.5, 1.5) }
  return true
}
global.mapaRueda = function (mx, my, d) { if (MJ.r && MJ.listo) mjAcerca(mx, my, d > 0 ? 1.18 : 1 / 1.18) }
global.mapaTecla = function (k) {
  if (MJ.nueva) {
    if (k == 257 || k == 335) mjCierraNueva(true)
    else if (k == 256) mjCierraNueva(false)
    else if (k == 259) MJ.nueva.t = MJ.nueva.t.substring(0, MJ.nueva.t.length - 1)
    return true                                                  // mientras se escribe, la tecla del mapa es una letra
  }
  if (k == global.mapaTeclaAbrir()) { Client.setScreen(null); return true }
  if (k >= 49 && k <= 54) { mjElige(k - 49); return true }
  var r = MJ.r, p = 90 / MJ.z
  if (r) {
    if (k == 87 || k == 265) MJ.cy -= p; else if (k == 83 || k == 264) MJ.cy += p; else if (k == 65 || k == 263) MJ.cx -= p; else if (k == 68 || k == 262) MJ.cx += p
    else if (k == 61 || k == 334) mjAcerca(r.x0, r.y0, 1.25); else if (k == 45 || k == 333) mjAcerca(r.x0, r.y0, 0.8)
    mjTope()
  }
  return k != 256
}
global.mapaLetra = function (c) { var n = MJ.nueva; if (n && n.t.length < 24 && c >= ' ' && c != '\u007f') { n.t += c; if (n.t.length % 3 == 1) mjSuena('minecraft:ui.cartography_table.take_result', 0.18, 1.9) } return true }
global.mapaTeclaAbrir = function () {                            // la misma tecla que hoy abre el mapa de Xaero, aunque la persona la haya cambiado
  if (MJ.tecla && Date.now() - MJ.teclaT < 5000) return MJ.tecla
  var l = Client.options.keyMappings, i; MJ.tecla = 77; MJ.letra = 'M'; MJ.teclaT = Date.now()
  for (i = 0; i < l.length; i++) if (String(l[i].getName()) == 'key.xaero_open_map' || String(l[i].getName()) == 'gui.xaero_open_map') { MJ.tecla = Number(l[i].getKey().getValue()); MJ.letra = String(l[i].getTranslatedKeyMessage().getString()) }
  return MJ.tecla
}

// ---------- abrir ----------
function mjMuestra(n, corta) { MJ.hoja = n; MJ.z = 1; MJ.cx = 920; MJ.cy = 535; MJ.arr = null; MJ.t0 = mjAhora() - (corta ? 1100 : 0); MJ.sonido = corta ? 5 : 0; MJ.dura = 2.35 + (MJ_HOJAS[n].ny - 2) * 0.42; MJ.sello = null; MJ.borra = false; MJ.nueva = null }
function mjAbre(n, corta) {
  try {
    global.mapaTeclaAbrir(); mjMugre()
    var W = Number(Client.window.guiScaledWidth), H = Number(Client.window.guiScaledHeight), root = new $MjGrupo(0, 0, W, H), wd = new $MjWidget(0, 0, W, H)
    wd.setBackground((g, mx, my, x, y, w, h) => { try { mjDibuja(g, mx, my) } catch (e) { mjErr('dibujo', e) } })
    root.addWidget(wd); root.setClientSideWidget(); mjMuestra(n, corta)
    var ui = new $MjUI(root, $MjHolder.EMPTY, Client.player); ui.initWidgets(); global.mapaAbierto = false
    Client.setScreen(new $MjTela(ui, Client.player.containerMenu.containerId)); global.mapaAbierto = true
  } catch (e) { console.error('Mapa: no se abrió: ' + e) }
}
global.mapaPorTecla = function () { if (global.mapaTactico && global.mapaTactico(true)) return; if (MJ.d.hojas.length > 0) mjAbre(MJ.d.hojas.indexOf(MJ.hoja) >= 0 ? MJ.hoja : MJ.d.hojas[MJ.d.hojas.length - 1], true); else Client.gui.setOverlayMessage(mjTxt('ui.none'), false) }
// Xaero lee su tecla por su cuenta y abriría una pantalla negra («disabled with a potion effect»). Con el papel en uso, su mapa grande no se abre nunca, haya o no una hoja leída
global.mapaAlAbrir = function (e) { var s = e.getNewScreen(); if ((global.mapaPapel || global.mapaTactico && global.mapaTactico()) && s != null && String(s.getClass().getName()) == 'xaero.map.gui.GuiMap') e.setCanceled(true) }
global.mapaPrueba = function (x, z, zoom) { if (zoom) { var p = mrHoja(MAPA_REF, MJ_HOJAS[MJ.hoja].e, x, z); MJ.z = zoom; MJ.r = mjMedidas(); MJ.cx = p[0]; MJ.cy = p[1]; mjTope() } return JSON.stringify({ z: MJ.z, cx: MJ.cx, cy: MJ.cy, tex: MJ.tex, tardo: MJ.tardo || 0, faltan: MJ.cola ? MJ.cola.quedan() : 0, marcas: MJ.d.marcas, pos: MJ.pos, erro: MJ.erro, mugre: MJ.mugre, shader: !!global.papelShader, vistos: MJ.d.vistos }) }
NetworkEvents.dataReceived('apoc_mapa', event => {
  try {
    global.mapaPapel = event.data.getBoolean('papel') === true      // false: ya jugaba este mundo y conserva el mapa de Xaero en su tecla
    var v = JSON.stringify([MJ.d.vistos, MJ.d.cambios]), ac = MJ.acto; MJ.d = JSON.parse(String(event.data.getString('datos'))); MJ.d.vistos = MJ.d.vistos || []; MJ.acto = MJ.d.acto || 1
    if (v != JSON.stringify([MJ.d.vistos, MJ.d.cambios]) || ac != MJ.acto) MJ.lotes = {}
    var a = String(event.data.getString('abre')); if (a != '') mjAbre(a.replace('!', ''), a.indexOf('!') < 0)
  } catch (e) { mjErr('datos', e) }
})
NetworkEvents.dataReceived('apoc_valle', event => {
  try { var i = Number(event.data.getInt('i')), n = Number(event.data.getInt('n')), j, ok = true; if (i == 0) MJ.partes = []; MJ.partes[i] = String(event.data.getString('s')); for (j = 0; j < n; j++) if (MJ.partes[j] === undefined) ok = false; if (ok) mjPrepara(MJ.partes) } catch (e) { mjErr('valle', e) }
})
NetworkEvents.dataReceived('apoc_nav', event => { var k = String(event.data.getString('k')); mjSuena(k == 'on' ? 'minecraft:block.note_block.bit' : 'minecraft:block.lever.click', 0.35, k == 'on' ? 1.6 : 0.9); Client.gui.setOverlayMessage(mjTxt('nav.' + k), false) })
NetworkEvents.dataReceived('apoc_anota', event => { mjSuena('minecraft:item.book.page_turn', 0.35, 1.5); Client.gui.setOverlayMessage(mjTxt('hand.' + String(event.data.getString('k'))).font('apocalypse:mano'), false) })
NetworkEvents.dataReceived('apoc_va', event => { MJ.va = Number(event.data.getInt('v')) })
NetworkEvents.dataReceived('apoc_donde', event => { try { MJ.pos = JSON.parse(String(event.data.getString('d'))) } catch (e) { mjErr('posicion', e) } })
NetworkEvents.dataReceived('apoc_llega', event => {
  try { var q = String(event.data.getString('q')), id = String(event.data.getString('id')); mjSuena('minecraft:ui.cartography_table.take_result', 0.5, 1.2); if (MJ.valle) Client.gui.setOverlayMessage(Text.of(MAPA_REF.nombres_funcion[q][mjIdioma()] + '  ·  ' + mjPueblo(id)), false) } catch (e) { mjErr('llegada', e) }
})
