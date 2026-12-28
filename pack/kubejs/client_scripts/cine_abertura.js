// priority: 10
// Apocalypse Survival - Cinemáticas: *The Last Watch*, roteiro e tela. 36 segundos. Documentação: docs/CINEMATICAS.md.
//   0-4,5 a câmera sai dos olhos do jogador e sobe ao céu; 4,5-12 torre de noite; 12-20 June no painel;
//   20-25 as figuras baixam a cabeça e a lâmpada queima; 25-32 amanhece; 32-36 volta aos olhos.
// Cada cena é um roteiro (o primeiro, CINE_GUARDIA); a tela, a câmera, o som e as legendas deste arquivo servem para todas.
// Textos: assets/kubejs/cine/last_watch_textos.json (quando entram) e assets/apocalypse_cine/lang (o que dizem).

const CINEA = {
  SALTA: 1000,                      // ms com ESPAÇO apertado para pular
  CARGA: 30000,                     // ms que espera a cena carregar antes de passar à versão parada
  RITMO: 1,                         // duração da saída dos olhos: 1 = 4 segundos, 1.5 = 6 segundos
  t0: 0, entrou: 0, sai: 0, tecla: 0, som: null, otros: [], seg: -1, min: false, listo: false, debug: null, txt: {}, falla: {}, pend: null, quem: null, prepara: 0, parejo: 0,
  cam: null, livre: 1, k: 0, m: 0, ojo: null, textos: null, aberto: false, cierra: false, luego: null,
  PASO0: 1.03, anda: null, ta: 0,       // PASO0: segundos que já leva andando quando amanhece; assim as pisadas caem com o som
  // Larkin, montado com os blocos do pack (cinePideLote). LAMPARA: o refletor preso à torre. PIES: as 48 marcas do chão, as mesmas que o mundo usa (cine_larkin.js)
  LAMPARA: [2.0, 10.7, -10.8],
  PIES: { X: [-1, 3, 7, 11, 15, 19], Z: [24, 21, 18, 15, 12, 9, 6, 3] }, fig: null
}
// Uma cena: SALE = segundo em que começa a volta aos olhos; FIM = quanto dura essa volta; SEGS = segundos em que começa
// cada parte do som (quem entra tarde ou se atrasa se acomoda no corte seguinte); fica = a câmera não sai dos olhos;
// solo = só texto, sem shaders nem modelos;
// abre = ao terminar fica um papel aberto na tela até apertar uma tecla;
// local = o cliente a abre sozinho e o servidor não sabe dela: não protege ninguém nem recebe o fim.
const CINE_GUARDIA = {
  nome: 'last_watch', DUR: 36, SALE: 32.2, FIM: 3.85, FOV: 60, VEL_SALTO: 1.9,      // ao pular, a volta vai quase no dobro da velocidade (2 segundos)
  SETS: ['panel'], carga: () => { if (!CINEA.min) cinePideLote('larkin') }, MODELOS: ['still_0', 'still_1', 'still_2', 'still_3', 'still_4', 'still_5', 'figure', 'screen'], SEGS: [2, 12, 20, 25],
  curvas: (tl, s) => cCurvas(tl, s), estado: t => cEstado(t)
}
// as outras cenas se registram sozinhas, cada uma no seu arquivo: CINE_CENAS.nome = () => roteiro
const CINE_CENAS = {}
function cCena(n) { return CINE_CENAS[n] ? CINE_CENAS[n]() : CINE_GUARDIA }
CINEA.c = CINE_GUARDIA
// uma cena que acontece no mundo de verdade diz onde vai a câmera neste quadro: [x, y, z, giro, inclinação, campo de visão], ou null
function cReal() { return CINEA.c.real ? CINEA.c.real() : null }
const $CineUI = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.ModularUI')
const $CineHolder = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.IUIHolder')
const $CineGrupo = Java.loadClass('com.lowdragmc.lowdraglib.gui.widget.WidgetGroup')
const $CineTela = Java.loadClass('com.lowdragmc.lowdraglib.gui.modular.ModularUIGuiContainer')
const $CineFonte = Java.loadClass('net.minecraft.sounds.SoundSource')
const $CineSom = Java.loadClass('net.minecraft.client.resources.sounds.SimpleSoundInstance')
const $CineEvento = Java.loadClass('net.minecraft.sounds.SoundEvent')

const $CineGLFW = Java.loadClass('org.lwjgl.glfw.GLFW')
const $CineVec = Java.loadClass('net.minecraft.world.phys.Vec3')
const $CineRaio = Java.loadClass('net.minecraft.world.level.ClipContext')
const $CineBloco = Java.loadClass('net.minecraft.world.level.ClipContext$Block')
const $CineFluido = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')
const $CineAldeao = Java.loadClass('net.minecraft.world.entity.npc.Villager')
const $CineTipo = Java.loadClass('net.minecraft.world.entity.EntityType')

function cSua(a, b, t) { t = Math.min(1, Math.max(0, (t - a) / (b - a))); return t * t * (3 - 2 * t) }
function cMez(a, b, f) { return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f] }
function cCamino(z) { return 5.1 - 1.1 / (1 + Math.exp((z - 6) / 2.5)) }      // pelo corredor entre duas filas, na direção da torre
// quem espera: [x, z, giro, tamanho, figura]. Todos olham para a torre, cada um um pouco diferente
function cFilas() {
  if (CINEA.fig == null) { CINEA.fig = []; CINEA.PIES.Z.forEach((z, j) => CINEA.PIES.X.forEach((x, i) => { var k = (i * 7 + j * 5) % 11; CINEA.fig.push([x, z, Math.atan2(x - 2, z + 14) / CINE_RAD + (k - 5) * 1.4, 0.97 + 0.01 * (k % 7), (i + 2 * j + (k > 6 ? 1 : 0)) % 6]) })) }
  return CINEA.fig
}
// texto com uma das duas letras da cena; fica guardado para não criar um por quadro
function cTxt(s, fonte) {
  var k = fonte + s
  if (!CINEA.txt[k]) CINEA.txt[k] = Text.of(s).font('kubejs:cine_' + fonte)
  return CINEA.txt[k]
}
function cEscribe(s, ini, t, vel) { return s.substring(0, Math.max(0, Math.min(s.length, Math.floor((t - ini) * vel)))) }


// ---------- curvas de entrada e saída: imagem, câmera, interface, faixas e som saem todas daqui ----------
function cCurvas(tl, s) {
  tl = tl / CINEA.RITMO
  var k = cSua(0.25, 3.7, tl) * (1 - cSua(0.9, 3.8, s))
  return { k: k, peso: cSua(2.9, 4.5, tl) * (1 - cSua(0.35, 1.9, s)), hud: 1 - cSua(0, 0.3, k), franjas: cSua(0.04, 0.55, k), oscuro: 0.75 * cSua(0.35, 1, k), mundo: 1 - cSua(0, 0.5, k), cena: cSua(0.5, 0.8, k) }
}
function cRumbo(o, giro, incl) { var a = giro * CINE_RAD, b = incl * CINE_RAD; return [o[0] - Math.sin(a) * Math.cos(b), o[1] - Math.sin(b), o[2] - Math.cos(a) * Math.cos(b)] }

function cEstado(t) {
  var e = { lote: 'larkin', cielo: true, fov: 47, objetos: [], textos: [], fundido: 1, destello: 0.9, vineta: 0.75, grano: 0.055, lampara: CINEA.LAMPARA, halo: 0.16, niebla: 0.024, altn: 2.6, expo: 1.5, propio: 14, luna: 1.5, dia: 0, ambar: 1 }
  if (t < 12 || t >= 20) {
    var f = t < 12 ? cSua(3, 12.6, t) : 1, q = t < 12 ? 1 - cSua(3.0, 7.6, t) : cSua(31.2, 34.2, t)
    e.cam = cMez([4.9, 1.5, 25.5], [4.9, 1.6, 19.5], f)
    var m = cMez([4.0, 8.2, -14], [3.5, 9.0, -14], f), dx = m[0] - e.cam[0], dy = m[1] - e.cam[1], dz = m[2] - e.cam[2]
    var inc = -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) / CINE_RAD
    e.mira = cRumbo(e.cam, Math.atan2(-dx, -dz) / CINE_RAD, inc + (-46 - inc) * q)
    e.fov = 47 + 13 * q
    if (t < 25) {
      e.ambar = t < 12 ? 1 - 0.85 * Math.pow(0.5 + 0.5 * Math.sin(t * 2.1), 6) : t < 22.85 ? 1 : t < 22.92 ? 1.6 : t > 23.0 && t < 23.06 ? 0.7 : 0.02
      e.fundido = t < 20 ? 1 : 1 - cSua(24.5, 25, t)
      cFilas().forEach((p, i) => {
        if (p[1] > e.cam[2] + 0.5) return          // já ficou atrás da câmera
        var b = cSua(20.7 + 0.02 * (i % 3), 21.9 + 0.02 * (i % 3), t)
        e.objetos.push({ m: 'still_' + p[4], p: [p[0], 0, p[1]], giro: p[2], esc: p[3], pose: { head: [-0.10 - 0.55 * b, 0, 0.03 * Math.sin(i * 7), 0, 0, 0], torso: [-0.02 - 0.13 * b, 0.05 * Math.sin(i * 3), 0.02 * Math.sin(t * 0.7 + i), 0, 0, 0] } })
      })
    } else {
      // alguém vai embora andando com a mochila; quando a torre já não transmite, vira a cabeça para ela sem parar
      if (CINEA.anda == null || t < CINEA.ta) {
        var ps = []; for (var j = 0; j < 14; j++) ps.push([cCamino(14.6 - j), 14.6 - j])
        CINEA.anda = global.cineActor([{ anda: ps }], () => ({ y: 0 })); CINEA.anda.mira({ t: CINEA.PASO0 + 2.6, p: [CINEA.LAMPARA[0], CINEA.LAMPARA[1], CINEA.LAMPARA[2]], dur: 1.7, fuerza: 0 })
      }
      CINEA.ta = t
      var q = CINEA.anda.en(t - 25 + CINEA.PASO0)
      e.dia = 1; e.ambar = 0; e.halo = 0.05; e.niebla = 0.016; e.altn = 3.4; e.expo = 0.95; e.destello = 0.55; e.grano = 0.04
      e.fundido = cSua(25, 26.2, t)
      e.objetos.push({ m: 'figure', p: q.p, giro: q.giro, pose: q.pose })
    }
    return e
  }
  var g = cSua(11, 21, t), fala = cSua(14.6, 15.6, t)
  e.lote = null; e.set = 'panel'; e.cielo = false; e.expo = 1.25; e.fov = 42; e.halo = 0; e.niebla = 0; e.propio = 0.9; e.luna = 0.8; e.destello = 0.7
  e.cam = cMez([0.27, 0.35, 1.58], [0.17, 0.32, 1.30], g); e.mira = cMez([-0.10, 0.165, 0], [-0.12, 0.185, 0], g)
  e.ambar = t < 14.3 ? 1 : 0.55 + 0.3 * fala
  e.fundido = cSua(12, 12.4, t) * (1 - cSua(19.7, 20, t))
  e.objetos.push({ m: 'screen', p: [0, 0, 0], modo: 3 })
  e.objetos.push({ m: 'figure', p: [-0.90, -1.37, 0.68], giro: -25, anim: 'idle', t: t, oculta: ['pack'], pose: { chest: [-0.20 - 0.07 * fala, 0.04, 0, 0, 0, 0], head: [-0.10 - 0.05 * Math.sin(t * 2.3) * fala, -0.03, 0, 0, 0, 0] } })
  // o que está pintado no cenário fica em inglês; a legenda traduz
  var pl = new CineJ.M4().translation(-0.398, 0.345, 0.006)
  if (t > 12.35) e.textos.push({ m: pl, esc: 0.00245, x: 0, y: 0, c: cTxt('PRIORITY CALL', 'mono'), cor: 0xFFFFB54A })
  if (t > 12.6 && (t > 14.3 || Math.floor(t * 2.4) % 2 == 0)) e.textos.push({ m: pl, esc: 0.00245, x: 0, y: 15, c: cTxt('AWAITING RESPONSE', 'mono'), cor: 0xFFFFB54A })
  if (t > 14.3) e.textos.push({ m: pl, esc: 0.00245, x: 0, y: 34, c: cTxt('MIC LIVE', 'mono'), cor: 0xFFB87A2C })
  if (t > 19.2) e.textos.push({ m: pl, esc: 0.00245, x: 0, y: 53, c: cTxt(cEscribe('> ACKNOWLEDGED.', 19.2, t, 40), 'mono'), cor: 0xFFFFE2A8 })
  return e
}

// ---------- letras: cada jogador lê no seu idioma; se faltar, o jogo usa inglês ----------
const CINE_COR = { voz: 0xF2EBDD, cartel: 0xFFB54A, sonido: 0xA8AAA8, titulo: 0xE6DCC4, titulo2: 0xFFB54A, saltar: 0xD8D0C0, pintado: 0xE6DCC4, negro: 0xE6DCC4, luz: 0xFFB54A }
function cAlfa(a, cor) { return ((Math.max(4, Math.min(255, Math.round(a * 255))) << 24) | cor) | 0 }
function cLinha(g, c, x, y, esc, cor, centro) {
  var p = g.pose()
  p.pushPose(); p.translate(x, y, 200); p.scale(esc, esc, 1)
  cineLetra(g, c, centro ? -cineLargo(c) / 2 : 0, 0, cor)
  p.popPose()
}
// fundo escuro atrás de uma linha, para as cenas que têm letreiros próprios por baixo
function cPlaca(g, x, y, larg, u, a) { g.fill(Math.round(x - 5 * u), Math.round(y - 3 * u), Math.round(x + larg + 5 * u), Math.round(y + 12 * u), cAlfa(0.72 * a, 0x080706)) }
function cLang(k) { return String(Text.translate(k).getString()) }
// uma linha centrada; se não couber na largura, parte em duas no espaço mais perto do meio
function cCentro(g, s, fonte, W, y, esc, cor) {
  var larg = cineLargo(cTxt(s, fonte)) * esc
  if (larg < W * 0.86) { cLinha(g, cTxt(s, fonte), W / 2, y, esc, cor, true); return }
  var melhor = -1
  for (var i = 0; i < s.length; i++) if (s.charAt(i) == ' ' && (melhor < 0 || Math.abs(i - s.length / 2) < Math.abs(melhor - s.length / 2))) melhor = i
  cLinha(g, cTxt(s.substring(0, melhor), fonte), W / 2, y - 3 * esc, esc * 0.88, cor, true)
  cLinha(g, cTxt(s.substring(melhor + 1), fonte), W / 2, y + 6.5 * esc, esc * 0.88, cor, true)
}
// tamanho das legendas: uma tela de 300 de altura, igual nas três escalas de interface
function cLetraU(W, H) { return Math.min(H / 300, W / 540) }
function cLetras(g, t, c, lista) {
  var W = Number(g.guiWidth()), H = Number(g.guiHeight()), u = cLetraU(W, H), b = Math.max((H - W / 2.35) / 2, 30 * u), vis = CINEA.min ? 1 : c.peso
  if (!lista && CINEA.textos == null) CINEA.textos = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/' + CINEA.c.nome + '_textos.json')))
  ;(lista || CINEA.textos).forEach(l => {
    var tipo = String(l[1]), i = Number(l[2]), f = Number(l[3])
    if (t < i || t > f) return
    var a = cSua(i, i + 0.25, t) * (1 - cSua(f - 0.25, f, t)), s = cLang(l[0]), cor = CINE_COR[tipo]
    if (tipo == 'saltar') {
      s = s.replace('%s', cLang('cine.seventh_night.key_space'))
      if (CINEA.sai > 0) return
      var seg = CINEA.tecla > 0 ? Math.min(1, (Date.now() - CINEA.tecla) / CINEA.SALTA) : 0, al = Math.max(seg > 0 ? 1 : 0, 0.55 * cSua(i, i + 0.6, t) * (1 - cSua(f - 0.6, f, t)))
      var larg = cineLargo(cTxt(s, 'texto')) * u, x = W - 16 * u - larg, y = H - 19 * u
      if (c.placa && al > 0.03) cPlaca(g, x, y, larg, u, Math.min(1, al * 1.8))
      cLinha(g, cTxt(s, 'texto'), x, y, u, cAlfa(al, cor), false)
      if (seg > 0) {
        g.fill(Math.round(x), Math.round(y + 12 * u), Math.round(x + larg), Math.round(y + 13 * u + 1), cAlfa(0.35, cor))
        g.fill(Math.round(x), Math.round(y + 12 * u), Math.round(x + larg * seg), Math.round(y + 13 * u + 1), cAlfa(1, 0xFFB54A))
      }
      return
    }
    a *= vis
    if (a < 0.03) return
    // o que está pintado no cenário fica em inglês: a tradução só aparece se o jogo estiver em outro idioma
    if (tipo == 'pintado') { if (s != String(l[4])) cCentro(g, s, 'mono', W, b + 7 * u, 0.95 * u, cAlfa(a, cor)) }
    // sobre preto, no meio e escrito letra por letra
    else if (tipo == 'negro' || tipo == 'luz') cCentro(g, cEscribe(s.replace('%s', String(Client.player.getGameProfile().getName())), i, t, 24), 'mono', W, H / 2 - 5 * u, 1.3 * u, cAlfa(a, cor))
    else if (tipo == 'titulo') cLinha(g, cTxt(cEscribe(s, i, t, 16), 'mono'), W / 2 - 236 * u, H / 2 - 38 * u, 1.75 * u, cAlfa(a, cor), false)
    else if (tipo == 'titulo2') cLinha(g, cTxt(s, 'mono'), W / 2 - 236 * u, H / 2 - 16 * u, 1.1 * u, cAlfa(a, cor), false)
    else if (tipo == 'sonido') { if (c.placa) { var la = cineLargo(cTxt(s, 'texto')) * 1.1 * u; cPlaca(g, W / 2 - la / 2, b / 2 - 5 * u, la, 1.1 * u, a) } if (c.oye || CINEA.min || Client.options.showSubtitles().get()) cCentro(g, s, 'texto', W, b / 2 - 5 * u, 1.1 * u, cAlfa(a, cor)) }
    else {
      var y0 = CINEA.min ? H / 2 - 10 * u : H - b, p = s.indexOf(': ')
      if (tipo == 'voz' && p > 0) { cLinha(g, cTxt(s.substring(0, p), 'mono'), W / 2, y0 + 4 * u, 0.8 * u, cAlfa(a * 0.9, 0xFFB54A), true); cCentro(g, s.substring(p + 2), 'texto', W, y0 + 15 * u, 1.6 * u, cAlfa(a, cor)) }
      else cCentro(g, s, 'mono', W, y0 + 13 * u, 1.25 * u, cAlfa(a, cor))
    }
  })
}

// ---------- câmera: sai dos olhos e volta para eles ----------
function cRaio(de, ate) {
  var r = Client.level.clip(new $CineRaio(new $CineVec(de[0], de[1], de[2]), new $CineVec(ate[0], ate[1], ate[2]), $CineBloco.VISUAL, $CineFluido.NONE, Client.player)).getLocation()
  var dx = ate[0] - de[0], dy = ate[1] - de[1], dz = ate[2] - de[2], T = Math.sqrt(dx * dx + dy * dy + dz * dz), x = Number(r.x()) - de[0], y = Number(r.y()) - de[1], z = Number(r.z()) - de[2]
  return Math.max(0, Math.min(1, (Math.sqrt(x * x + y * y + z * z) - 0.4) / T))
}
// quanto espaço há para se afastar; com teto baixo ou paredes a câmera fica nos olhos e só olha para cima
function cMideLugar() {
  var p = Client.player, o = [Number(p.getX()), Number(p.getEyeY()), Number(p.getZ())], a = Number(p.getYaw()) * CINE_RAD, fx = -Math.sin(a), fz = Math.cos(a), alto = [o[0], o[1] + 2.5, o[2]]
  var l = Math.min(cRaio(o, alto), cRaio(o, [o[0] - fx * 3.7, o[1] + 2.5, o[2] - fz * 3.7]), cRaio(o, [o[0] - fx * 2.2, o[1] + 0.9, o[2] - fz * 2.2]))
  CINEA.livre = l < 0.4 ? 0 : l
}
function cSolta() { if (Client.player != null && Client.getCameraEntity() != Client.player) Client.setCameraEntity(Client.player) }

global.cineAntes = pt => {
  var p = Client.player, c = cAgora()
  if (p == null) return
  CINEA.k = c.k
  CINEA.m = c.cam === undefined ? c.k : c.cam
  if (!CINEA.min && c.k > 0) {
    var real = cReal()
    if (real) {                                             // o despertar, na Larkin de verdade: a câmera vai para os olhos de quem está sentado na grama
      if (CINEA.cam == null) CINEA.cam = new $CineAldeao($CineTipo.VILLAGER, Client.level)
      CINEA.giro = real[3]; CINEA.incl = real[4]; CINEA.lejos = 0
      CINEA.cam.setPositionAndRotation(real[0], real[1] - Number(CINEA.cam.getEyeHeight()), real[2], real[3], real[4]); Client.setCameraEntity(CINEA.cam)
      return
    }
    if (CINEA.c.fica) { CINEA.giro = Number(p.getYaw()); CINEA.incl = Number(p.getPitch()) * (1 - CINEA.m); CINEA.lejos = 0; return }
    var o = p.getEyePosition(pt), a = cSua(0, 0.35, c.k), b = cSua(0.10, 0.8, c.k), l = CINEA.livre, g = Number(p.getYaw()), r = g * CINE_RAD, inc = Number(p.getPitch())
    CINEA.giro = g
    CINEA.incl = inc + ((l > 0 ? 27 : 4) - inc) * cSua(0.05, 0.5, c.k) + (-46 - (l > 0 ? 27 : 4)) * cSua(0.55, 1, c.k)
    CINEA.ojo = [Number(o.x()) + Math.sin(r) * 3.7 * b * l, Number(o.y()) + (0.75 * a + 1.75 * b) * l, Number(o.z()) - Math.cos(r) * 3.7 * b * l]
    CINEA.lejos = Math.sqrt(Math.pow(3.7 * b * l, 2) + Math.pow((0.75 * a + 1.75 * b) * l, 2))
    if (l == 0) return
    if (CINEA.cam == null) CINEA.cam = new $CineAldeao($CineTipo.VILLAGER, Client.level)     // os olhos dela ficam na mesma altura que os do jogador; nunca entra no mundo
    CINEA.cam.setPositionAndRotation(CINEA.ojo[0], CINEA.ojo[1] - Number(CINEA.cam.getEyeHeight()), CINEA.ojo[2], CINEA.giro, CINEA.incl)
    Client.setCameraEntity(CINEA.cam)
  }
}
// o mundo já foi desenhado: a câmera volta para o jogador antes da interface, assim a barra de vida continua sendo a dele
global.cineSinInterfaz = e => {
  cSolta()
  if (!CINEA.min && CINEA.k > 0 && (cReal() || cAgora().peso < 0.999)) global.cineCopia('mundo')
}
global.cineAngulo = e => { if (CINEA.k > 0 && !CINEA.min) { e.setYaw(CINEA.giro); e.setPitch(CINEA.incl) } }
global.cineFov = e => { var real = cReal(); if (real) { e.setFOV(real[5]); return } if (CINEA.k > 0 && !CINEA.min && e.usedConfiguredFov()) { var f = Number(e.getFOV()); e.setFOV(f + (CINEA.c.FOV - f) * CINEA.m) } }
global.cineMano = e => { if (CINEA.min || CINEA.k <= 0) return; if (CINEA.k > 0.12) e.setCanceled(true); else e.getPoseStack().translate(0, -9 * CINEA.k, 0) }
global.cineCuerpo = e => { if (CINEA.k > 0 && CINEA.lejos < 0.65 && e.getEntity() == Client.player) e.setCanceled(true) }

// ---------- som: o mundo baixa, fica em pausa enquanto dura a cena e volta a subir ----------
function cGanho(v) { Client.getSoundManager().updateSourceVolume($CineFonte.MASTER, Number(Client.options.getSoundSourceVolume($CineFonte.MASTER)) * v) }
function cParaPrincipal() { if (CINEA.som != null) { Client.getSoundManager().stop(CINEA.som); CINEA.som = null } }
// a cena pode ter outros sons longos por cima do principal: cada um com a hora em que se corta, ou nunca se dá voltas
function cPara() { cParaPrincipal(); CINEA.otros.forEach(o => { Client.getSoundManager().stop(o.s) }); CINEA.otros = [] }
function cOido(t, c) {
  var C = global.CINE, sm = Client.getSoundManager()
  if (!(c.pausa === undefined ? c.k >= 0.5 : c.pausa)) {
    if (C.muda) { cPara(); C.muda = false; sm.resume() }
    cGanho(c.mundo)
    return
  }
  if (!C.muda) { sm.pause(); C.muda = true; CINEA.seg = -1 }
  cGanho(c.cena)
  var s = -1
  for (var i = 0; i < CINEA.c.SEGS.length; i++) if (t >= CINEA.c.SEGS[i]) s = i
  if (s != CINEA.seg && s >= 0) {
    CINEA.seg = s
    if (t - CINEA.c.SEGS[s] > 0.5) return              // entrou no meio de uma parte: espera a seguinte para não soar deslocado
    CINEA.som = $CineSom.forUI($CineEvento.createVariableRangeEvent(new CineJ.RL('kubejs', 'cine.' + CINEA.c.nome + '_' + (s + 1))), 1, 1)
    sm.play(CINEA.som)
  }
}
function cOidoNormal() {
  cPara()
  if (global.CINE.muda) { global.CINE.muda = false; Client.getSoundManager().resume() }
  cGanho(1)
}

// ---------- tela e relógio ----------
function cTela() {
  var root = new $CineGrupo(0, 0, 0, 0)      // sem tamanho: assim o JEI não desenha a lista dele por cima
  root.setClientSideWidget()
  var ui = new $CineUI(root, $CineHolder.EMPTY, Client.player)
  ui.initWidgets()
  return new $CineTela(ui, Client.player.containerMenu.containerId)
}
// A tela própria abre quando a interface já sumiu e fecha antes de ela voltar: o minimapa e outros painéis
// apagam de repente com qualquer tela aberta. Nesses momentos sem tela, o movimento e os cliques ficam anulados.
function cQuer(c) { return CINEA.min || c.k >= 0.3 || Client.options.hideGui }
global.cineQuieto = e => { var i = e.getInput(); i.leftImpulse = 0; i.forwardImpulse = 0; i.jumping = false; i.shiftKeyDown = false; i.up = false; i.down = false; i.left = false; i.right = false }
// t: segundo da cena pelo relógio do servidor. tl: segundos desde que este jogador entrou. s: segundos desde que começou a sair
function cTempo() { return CINEA.debug != null ? CINEA.debug : (Date.now() - CINEA.t0) / 1000 }
function cAgora() {
  var t = cTempo(), tl = CINEA.debug != null ? t : (Date.now() - CINEA.entrou) / 1000, s = t - CINEA.c.SALE
  if (CINEA.sai > 0) s = Math.max(s, (Date.now() - CINEA.sai) / 1000 * CINEA.c.VEL_SALTO)
  CINEA.s = s
  return CINEA.c.curvas(tl, s)
}
// O servidor manda de tempos em tempos em que segundo está. Um pulso pode chegar tarde, nunca antes: se diz que estamos atrasados
// acreditamos na hora; se diz que estamos adiantados, só quando repete três vezes seguidas.
function cAcerta(t) {
  var alvo = Date.now() - t * 1000, d = alvo - CINEA.t0
  CINEA.desvio = d
  if (d > 0) {
    CINEA.pulsos.push(d)
    if (CINEA.pulsos.length < 3) return
    d = Math.min(CINEA.pulsos[0], CINEA.pulsos[1], CINEA.pulsos[2])
  }
  CINEA.pulsos = []
  CINEA.t0 += Math.abs(d) > 800 ? d : d * 0.25
}
function cPideTodo() { if (CINEA.c.carga) CINEA.c.carga(); CINEA.c.SETS.forEach(n => global.cinePide(n)); CINEA.c.MODELOS.forEach(n => global.cinePideModelo(n)) }
function cAbre(t, nome) {
  var C = global.CINE
  if (C.activa || Client.player == null) return
  CINEA.c = cCena(nome); CINEA.textos = null; CINEA.aberto = false; CINEA.cierra = false; CINEA.luego = null
  CINEA.min = CINEA.c.solo === true || (CINEA.c.pinta ? C.cabina : C.sh) == null || C.post == null || CINEA.falla[CINEA.c.nome] === true; CINEA.mx = -1; CINEA.my = -1
  CINEA.t0 = Date.now() - t * 1000; CINEA.entrou = Date.now(); CINEA.sai = 0; CINEA.tecla = 0; CINEA.listo = false; CINEA.debug = null; CINEA.seg = -1; CINEA.k = 0; CINEA.quem = Client.player; CINEA.txt = {}; CINEA.desvio = 0; CINEA.pulsos = []
  if (CINEA.min && CINEA.c.carga) CINEA.c.carga()
  if (!CINEA.min) { cPideTodo(); if (!CINEA.c.fica) cMideLugar() }
  if (Client.screen != null) Client.setScreen(null)      // com outra tela aberta, o quadro seguinte cortaria a cena
  C.tela = cTela()
  Client.getToasts().clear()                              // o aviso que já estava à vista não fica em cima da cena; os novos esperam (cine_motor.js)
  C.activa = true; C.tapa = false; CINEA.prepara = 0
  if (CINEA.c.fica) Client.player.sendData(C.CANAL, { a: 'abriu' })       // até receber isto o servidor repete o pedido
  console.info('[Cine] empieza ' + CINEA.c.nome + ' en t=' + t.toFixed(2) + ' lugar=' + CINEA.livre.toFixed(2) + (CINEA.min ? ' (minima)' : ''))
}
function cLimpa() {
  global.CINE.activa = false; global.CINE.tela = null; CINEA.livreEm = Date.now()
  cSolta()
  CINEA.cam = null; CINEA.quem = null; CINEA.k = 0; CINEA.pend = null
  cOidoNormal()
  global.cineLibera()
}
function cFecha(modo) {
  var C = global.CINE
  if (!C.activa) return
  var nossa = Client.screen == C.tela, luego = CINEA.c.luego, ya = CINEA.aberto
  cLimpa()
  if (Client.player != null && !ya && !CINEA.c.local) Client.player.sendData(C.CANAL, { a: 'fim', modo: modo })
  if (luego && modo != 'sale') CINEA.luego = { k: luego, t: Date.now() + 1000, n: 2 }
  if (nossa) Client.setScreen(null)
  if (Client.player != null) Client.player.input.jumping = false
  console.info('[Cine] fin: ' + modo)
}
global.cineFecha = cFecha

global.cineTecla = (codigo, baja) => {
  if (CINEA.c.tecla) { CINEA.c.tecla(codigo, baja); return }
  if (CINEA.aberto) { if (baja) CINEA.cierra = true; return }
  if (codigo != 32) return
  if (!baja) CINEA.tecla = 0
  else if (CINEA.tecla == 0) CINEA.tecla = Date.now()
}
global.cineClic = (x, y) => { if (CINEA.c.clic) CINEA.c.clic(x, y) }
global.cineRueda = d => { if (CINEA.c.rueda) CINEA.c.rueda(d) }
global.cineAoAbrir = event => {
  var C = global.CINE, nova = event.getNewScreen()
  if (nova == null) return
  var nome = String(nova.getClass().getName())
  if (C.activa) {
    if (nova == C.tela) return
    // morte, desconexão e menu principal mandam; o resto espera terminar
    if (/DeathScreen|DisconnectedScreen|TitleScreen|GenericDirtMessageScreen|LevelScreen|ConnectScreen|ProgressScreen/.test(nome)) return
    event.setCanceled(true)
  }
}
global.cineDesenha = event => {
  var C = global.CINE
  if (event.getScreen() != C.tela) return
  event.setCanceled(true)
  CINEA.mx = Number(event.getMouseX()); CINEA.my = Number(event.getMouseY())
  cPinta(event.getGuiGraphics())
}
global.cineSobre = event => { if (Client.screen == null) cPinta(event.getGuiGraphics()) }
function cPinta(g) {
  var t = cTempo(), c = cAgora()
  if (!CINEA.min) {
    if (!CINEA.listo) {
      try { CINEA.listo = global.cineCarga(c.peso > 0 ? 40 : 6) } catch (e) { global.cineErro('carga', e); CINED.fila.shift() }
      // PC que não termina de carregar a cena: fica a versão parada, e ninguém espera no escuro
      if (!CINEA.listo && CINEA.c.minima && Date.now() - CINEA.entrou > CINEA.CARGA) { CINEA.min = true; console.warn('[Cine] ' + CINEA.c.nome + ': demora en cargar, va la versión quieta') }
    }
    if (CINEA.min) { cPinta(g); return }
    if (!CINEA.listo && CINEA.c.negro) { g.fill(0, 0, g.guiWidth(), g.guiHeight(), 0xFF000000 | 0); CINEA.c.letras(g, t, c); g.flush(); return }
    if (!CINEA.listo) { c.peso = 0; if (c.papel) c.papel[0] = 0 }
    if (global.CINE_LIMPIA) c.franjas = 0           // sem letras nem faixas: para tirar imagens de fundo (menu, carregamento)
    var com = c.peso > 0.001 || (c.papel !== undefined && c.papel[0] > 0.001)
    try { global.cineQuadro(g, com ? CINEA.c.estado(t) : null, c, t) } catch (e) { global.cineErro('cuadro', e); CINEA.min = true; Client.getMainRenderTarget().bindWrite(true) }
  }
  if (CINEA.min) { if (CINEA.c.minima) CINEA.c.minima(g, t, c); else g.fill(0, 0, g.guiWidth(), g.guiHeight(), cAlfa(Math.max(c.k, 0.02), 0)) }
  if (global.CINE_LIMPIA) {} else if (CINEA.c.letras) CINEA.c.letras(g, t, c); else cLetras(g, t, c)
  g.flush()
}

// os avisos que chegaram durante a cena (conquistas, missões, receitas) saem um segundo e meio depois dela
function cAvisos() {
  var l = global.CINE.avisos
  if (!l || l.length == 0) return
  if (Client.player == null) { global.CINE.avisos = []; return }
  if (Date.now() - (CINEA.livreEm || 0) < 1500) return
  global.CINE.avisos = []
  l.forEach(a => { Client.getToasts().addToast(a) })
}

ClientEvents.tick(event => {
  var C = global.CINE
  if (!C.activa) {
    cAvisos()
    if (CINEA.prepara > 0 && Client.player != null) cPrepara()
    if (CINEA.luego != null && Client.player != null && Date.now() > CINEA.luego.t) { Client.player.displayClientMessage(Text.translate(CINEA.luego.k), true); CINEA.luego.t += 2000; if (--CINEA.luego.n <= 0) CINEA.luego = null }
    if (CINEA.pend == null || Client.player == null) return
    // espera fechar o baú, o chat ou a tela que estiver aberta; as do LDLib se fecham
    if (Client.screen != null && !/ModularUIGuiContainer/.test(String(Client.screen.getClass().getName()))) return
    var t = (Date.now() - CINEA.pend.t0) / 1000, nome = CINEA.pend.c
    if (t > CINEA.pend.max && !cCena(nome).fica) { CINEA.pend = null; Client.player.sendData(C.CANAL, { a: 'fim', modo: 'tarde' }); return }
    CINEA.pend = null
    if (nome != '') t = 0           // a cena de um só jogador começa quando ele fecha o que tinha aberto
    try { cAbre(t, nome) } catch (e) { global.cineErro('abre', e); CINEA.falla[cCena(nome).nome] = true; cLimpa(); Client.player.sendData(C.CANAL, { a: 'fim', modo: 'error' }) }
    return
  }
  // outro corpo (morreu, mudou de dimensão) ou sem mundo: solta tudo
  if (Client.player == null || Client.player != CINEA.quem) { cFecha('sale'); return }
  var c = cAgora(), quer = cQuer(c)
  if (Client.screen == null) { if (quer) { Client.setScreen(C.tela); if (!CINEA.c.cursor) $CineGLFW.glfwSetInputMode(Client.getWindow().getWindow(), 208897, 212994) } }     // sem cursor
  else if (Client.screen != C.tela) { cFecha('corta'); return }
  else if (!quer) Client.setScreen(null)
  if (CINEA.c.paso) CINEA.c.paso()
  if (CINEA.debug != null) return
  cOido(cTempo(), c)
  // o papel ficou aberto: para o servidor a cena já terminou; fecha com qualquer tecla ou se baterem nele
  if (CINEA.c.abre && CINEA.sai == 0 && cTempo() >= CINEA.c.DUR) {
    if (!CINEA.aberto) { CINEA.aberto = true; Client.player.sendData(C.CANAL, { a: 'fim', modo: 'vista' }); console.info('[Cine] el papel queda abierto') }
    if (CINEA.cierra || Number(Client.player.hurtTime) > 0) CINEA.sai = Date.now()
    return
  }
  if (CINEA.sai == 0 && CINEA.tecla > 0 && Date.now() - CINEA.tecla >= CINEA.SALTA && !(CINEA.c.salto && CINEA.c.salto())) CINEA.sai = Date.now()
  if (CINEA.s >= CINEA.c.FIM) cFecha(CINEA.sai > 0 ? 'salta' : 'vista')
  else if (Date.now() - CINEA.entrou > (CINEA.c.DUR + 8) * 1000 && !CINEA.aberto && !CINEA.c.sinTope) cFecha('limite')      // aconteça o que acontecer, ninguém fica preso olhando
})

// Enquanto espera: carrega a cena aos poucos e avisa quando o jogo já corre parelho. Ao entrar num mundo os primeiros
// segundos vão a 5 ou 10 quadros por segundo e a saída dos olhos ficaria aos pulos. O servidor espera até 12 segundos.
function cPrepara() {
  CINEA.prepara++
  if (global.CINE.sh != null && global.CINE.post != null) {
    if (CINEA.prepara == 2) { CINEA.c = CINE_GUARDIA; cPideTodo() }
    if (!global.cineCarga(5)) return
  }
  CINEA.parejo = Client.getFps() >= 25 ? CINEA.parejo + 1 : 0
  if (CINEA.parejo < 25) return
  CINEA.prepara = 0
  Client.player.sendData(global.CINE.CANAL, { a: 'firme' })
}
ClientEvents.loggedIn(event => {
  if (global.CINE.activa) cLimpa()
  CINEA.pend = null; CINEA.prepara = 0; global.CINE.tapa = true; CINEA.tapa = 0
  Client.player.sendData(global.CINE.CANAL, { a: 'listo' })
})
ClientEvents.loggedOut(event => {
  if (global.CINE.activa) { cLimpa(); console.info('[Cine] fin: desconexion') } else global.cineLibera()
  CINEA.pend = null; CINEA.prepara = 0; global.CINE.tapa = false
})
// Tapa o mundo entre a carga e a primeira cena. Quem não tem cena recebe 'nada' ainda na tela de carga e não vê preto.
// O servidor não respondeu em 5 segundos à vista: descobre, ninguém fica no escuro
global.cineTapaPinta = g => {
  if (CINEA.tapa == 0) CINEA.tapa = Date.now()
  if (Date.now() - CINEA.tapa > 5000) { global.CINE.tapa = false; return }
  g.fill(0, 0, g.guiWidth(), g.guiHeight(), 0xFF000000 | 0); g.flush()
}
NetworkEvents.dataReceived(global.CINE.CANAL, event => {
  var d = event.data, a = String(d.getString('a'))
  if (a == 'abre' && global.CINE.activa && CINEA.c.fica && CINEA.c.nome == String(d.getString('c'))) Client.player.sendData(global.CINE.CANAL, { a: 'abriu' })      // já está na tela
  else if (a == 'abre') CINEA.pend = { c: String(d.getString('c')), t0: Date.now() - Number(d.getDouble('t')) * 1000, max: Number(d.getDouble('max')) }
  else if (a == 'pulso') { if (global.CINE.activa) cAcerta(Number(d.getDouble('t'))) }
  else if (a == 'espera') { CINEA.prepara = 1; CINEA.parejo = 0; global.CINE.tapa = false }
  else if (a == 'nada') global.CINE.tapa = false
})
// para os testes: congela a cena num segundo, mede
global.cineDebug = v => { CINEA.debug = v }
global.cineMede = () => ({ t: cTempo(), listo: CINEA.listo, min: CINEA.min, k: CINEA.k, livre: CINEA.livre, desvio: CINEA.desvio, seg: CINEA.seg, cena: CINEA.c.nome, aberto: CINEA.aberto, muda: global.CINE.muda })
