// Vida, água e comida: o coração que bate, no lugar das três fileiras de ícones. Só no cliente, só desenho: não muda nenhum valor.
// Batida: dois golpes e pausa; 62 por minuto com tudo cheio, 128 e irregular perto da morte. O brilho do estado crítico acende só no golpe forte (menos de 3 por segundo).
// /heartbeat off | on: tira todo o movimento; o nível se lê igual. Se algo falhar, voltam as barras de sempre.
// global.CORACAO_PROPRIO = false: outro script desenha chamando global.coracaoDesenha. Nunca null em global; nenhum `var` dentro de um bloco (o Rhino perde o valor).

global.CORACAO = true
global.CORACAO_PROPRIO = true
// lugares de cada peça na folha apocalypse:textures/gui/coracao.png (x, y, largura, altura)
const COR_TABELA = {w: 50, h: 26, tenue: false, h_vida: [0, 0], h_veneno: [504, 0], h_estados: [0, 520], h_agua: [144, 520], h_comida: [144, 584], tw: 1008, th: 650, linea: [23, 8, 26, 7.4, 1.7], vida: [0, 0, 24, 26], agua: [25, 10, 11, 16], comida: [36, 10, 14, 16]}
const COR_FORA = ['minecraft:player_health', 'minecraft:food_level', 'legendarysurvivaloverhaul:health_overhaul', 'legendarysurvivaloverhaul:cold_hunger', 'legendarysurvivaloverhaul:thirst']
var COR = { j: null, erro: '', op: true, t: 0, bat: [], prox: 0, v: -1, real: -1, dor: 0, cura: 0, mud: [0, 0, 0], ant: [-1, -1, -1], arm: -1, armT: 0, col: [], cab: -1, cabT: 0, est: {}, estT: 0, fijo: false, leido: false, ns: 0, n: 0, d: {}, dT: 0, esq: false, esqT: 0 }

function corNivel(n) { return n > 0.6 ? 0 : n > 0.35 ? 1 : n > 0.15 ? 2 : 3 }
function corRitmo(n) { return 62 + 66 * Math.pow(Math.max(0, Math.min(1, (1 - n) / 0.92)), 1.5) }
function corExp(d, c, s, a) { d = (d - c) / s; return a * Math.exp(-d * d) }
function corQuadro(n) { return n <= 0 ? 0 : Math.max(1, Math.min(20, Math.round(n * 20))) }

// última batida e quanto dura esta, em segundos
function corFase(t) {
  var b = COR.bat, i = b.length - 1
  while (i > 0 && b[i] > t) i--
  return [t - b[i], (i + 1 < b.length ? b[i + 1] : COR.prox) - b[i]]
}
function corGolpe(d, T) {
  var s = Math.min(0.27, T * 0.42), a = d < 0 ? 0 : d < 0.05 ? d / 0.05 : Math.exp(-(d - 0.05) / 0.075), e = d - s, b = e < 0 ? 0 : 0.62 * (e < 0.05 ? e / 0.05 : Math.exp(-(e - 0.05) / 0.09))
  return Math.max(a, b)
}
// curva do monitor sem o pico: P, Q, S e T
function corOnda(d, T) {
  var k = Math.min(1, T / 0.8)
  return corExp(d, 0.045, 0.016, -0.26) + corExp(d, 0.25 * k, 0.055 * k + 0.01, 0.24) + corExp(d, T - 0.17 * k, 0.035, 0.13) + corExp(d, T - 0.035, 0.012, -0.16)
}
function corTreme(t, n, k) {
  var p = (t + 0.37 * k) % 1.5
  return corNivel(n) < 3 || p > 0.36 ? 0 : [1, 0, -1, 0, 1, 0][Math.floor(p / 0.06) % 6]
}

function corJ() {
  var j, RL
  if (COR.j) return COR.j
  RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  j = { RS: Java.loadClass('com.mojang.blaze3d.systems.RenderSystem'), U: Java.loadClass('net.minecraft.Util'), mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(), lso: Java.loadClass('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil'), tex: new RL('apocalypse', 'textures/gui/coracao.png') }
  COR.j = j
  return j
}

function corLee() {      // a opção do /heartbeat, no primeiro quadro; sem arquivo fica com movimento
  var a
  COR.leido = true
  try { a = JsonIO.read('kubejs/config/coracao_cliente.json'); if (a && String(a.movimento) == 'false') COR.op = false } catch (e) { console.info('coração: sem opção guardada (' + e + ')') }
}

function corEstados(p, d, agora) {      // quatro vezes por segundo: o que o pack faz com o corpo
  var E, it, s, a
  if (agora - COR.estT < 250) return COR.est
  COR.estT = agora
  E = { veneno: false, infeccion: false, absorcion: Number(p.getAbsorptionAmount()) > 0, frio: d.temp == 'FROSTBITE', calor: d.temp == 'HEAT_STROKE' }
  it = p.getActiveEffects().iterator()
  while (it.hasNext()) { s = String(it.next().getDescriptionId()); if (s == 'effect.minecraft.poison') E.veneno = true; if (s == 'effect.hordes.infected' || s == 'effect.minecraft.wither') E.infeccion = true }
  a = Number(p.getArmorValue())
  if (COR.arm >= 0 && a != COR.arm) COR.armT = agora      // a chapa tapa meio sangue: só alguns segundos, ao trocar de armadura
  COR.arm = a
  E.armadura = agora - COR.armT < 3000 && a > 0
  if (d.estados) Object.assign(E, d.estados)
  COR.est = E
  return E
}

function corLado(p, agora) {      // espaço ao lado do cinto: a mão esquerda ocupada ou, para canhoto, o indicador de ataque
  if (agora - COR.esqT > 2000) { COR.esqT = agora; try { COR.esq = String(p.getMainArm().name()) == 'LEFT' } catch (e) { COR.esq = false } }
  return COR.esq ? 22 : p.getOffhandItem().isEmpty() ? 0 : 29
}

function corDados(p, agora) {      // dez vezes por segundo: água e temperatura do Legendary Survival Overhaul
  var L
  if (agora - COR.dT < 100 && COR.dT <= agora) return COR.d
  COR.dT = agora
  L = corJ().lso
  COR.d = { agua: Number(L.getThirstCapability(p).getHydrationLevel()), comida: Number(p.getFoodData().getFoodLevel()), temp: String(L.getTempCapability(p).getTemperatureEnum().name()) }
  return COR.d
}

function corVale() {      // jogador em sobrevivência; em criativo e espectador o jogo já não mostra as barras
  var p
  if (!global.CORACAO || !global.CORACAO_PROPRIO) return undefined
  p = corJ().mc.player
  return p == null || p.isCreative() || p.isSpectator() ? undefined : p
}

function corLatidos(t, v, mexe) {
  var T, b = COR.bat
  if (b.length == 0 || t - COR.t > 1 || t < COR.t) { COR.bat = b = [t]; COR.prox = t + 60 / corRitmo(v); COR.col = []; COR.cab = -1; COR.cabT = t }
  if (mexe && COR.dor == 1) { COR.dor = 2; COR.prox = Math.min(COR.prox, Math.max(t, b[b.length - 1] + 0.4)) }      // um golpe adianta a batida
  while (COR.prox <= t) {
    b.push(COR.prox)
    T = 60 / corRitmo(v)
    COR.prox += T * (1 + (corNivel(v) == 3 ? [-0.16, 0, 0.24][Math.floor(Math.random() * 3)] : Math.random() * 0.06 - 0.03))
    if (b.length > 8) b.shift()
  }
  COR.t = t
}

function corLinha(g, L, X, Y, t, v, mexe) {
  var n = L[2], per = L[4], dt = per / n, amp = L[3] * (v > 0.6 ? 1 : v > 0.35 ? 0.8 : v > 0.15 ? 0.6 : 0.42), C = COR.col, passo = mexe ? Math.floor(t / dt) : 0, i, x, k, tt, f, w, R, b = COR.bat, y, yb, a0, a1, ed, cab, q = [], cor, al
  if (!mexe) {      // parada: duas batidas desenhadas, sempre iguais
    for (x = 0; x < n; x++) C[x] = [L[1], v > 0 && x % 11 == 5]
    for (x = 0; x < n; x++) if (C[x][1]) C[x][0] = Math.round(L[1] - amp)
    COR.cab = 0
  } else if (COR.fijo) { COR.col = C = []; COR.cab = passo - 1 }
  COR.fijo = !mexe
  if (COR.cab < 0 || passo - COR.cab > n) COR.cab = passo - 1
  while (COR.cab < passo) {      // como um monitor: só se calcula a coluna por onde passa o ponto
    COR.cab++; tt = COR.cab * dt; x = COR.cab % n; f = corFase(tt); R = false
    for (i = 0; i < b.length; i++) if (b[i] >= tt - dt / 2 && b[i] < tt + dt / 2) R = true
    w = v <= 0 ? 0 : R ? 1 : corOnda(f[0], f[1]) + (corNivel(v) == 3 ? 0.1 * Math.sin(tt * 41) + 0.07 * Math.sin(tt * 67) : 0)
    C[x] = [Math.round(L[1] - amp * w), R && v > 0]
  }
  cab = COR.cab % n
  for (x = 0; x < n; x++) {
    if (!C[x]) continue
    ed = mexe ? ((cab - x + n) % n) / n : 0.3
    if (ed > 0.88) continue
    k = x > 0 ? C[x - 1] : C[x]; y = C[x][0]; yb = C[x][1] ? L[1] : k && x > 0 && (x - 1 != cab || !mexe) && !k[1] ? k[0] : y
    a0 = Math.min(y, yb); a1 = Math.max(y, yb); if (a1 > a0 && !C[x][1]) a1--
    q.push([x, a0, a1, ed, y])
  }
  X += L[0]
  for (i = 0; i < q.length; i++) { k = q[i]; al = Math.min(1, (0.9 - k[3]) * 5); g.fill(X + k[0] - 1, Y + k[1] - 1, X + k[0] + 2, Y + k[2] + 2, (Math.round(235 * al) << 24 | 0x0C0808) | 0) }
  for (i = 0; i < q.length; i++) {
    k = q[i]; al = Math.min(1, (0.9 - k[3]) * 5); w = 1 - k[3]
    cor = Math.round(110 + 96 * w) << 16 | Math.round(17 + 53 * w) << 8 | Math.round(19 + 33 * w)
    g.fill(X + k[0], Y + k[1], X + k[0] + 1, Y + k[2] + 1, (Math.round(255 * al) << 24 | cor) | 0)
    if (mexe && k[3] == 0) g.fill(X + k[0], Y + k[4], X + k[0] + 1, Y + k[4] + 1, 0xFFFFD6BE | 0)
  }
}

function corAlfa(T, i, v, agora) {      // só com COR_TABELA.tenue: quase transparente com tudo cheio, aparece ao mudar ou ao baixar
  var q = corQuadro(v)
  if (COR.ant[i] >= 0 && COR.ant[i] != q) COR.mud[i] = agora
  COR.ant[i] = q
  if (!T.tenue || corNivel(v) >= 2) return 1
  return Math.max(corNivel(v) == 0 ? 0.34 : 0.7, Math.min(1, 1 - (agora - COR.mud[i] - 1500) / 1000))
}

function corDesenha(g, W, H, p, d) {
  var J = corJ(), T = COR_TABELA, agora = Date.now(), t = agora / 1000 % 100000, mexe = COR.op, X = Math.floor(W / 2) - 97 - T.w - corLado(p, agora), Y = H - T.h - 1, dem = d.demo === true, real, v, E, f, gol, bri, q, o, i, a, P, N, x, y, w, h, st, ax
  var B = (x_, y_, w_, h_, u, v_) => g.blit(J.tex, x_, y_, w_, h_, u, v_, w_, h_, T.tw, T.th)
  real = dem ? d.vida : Number(p.getHealth()) / Math.max(1, Number(p.getMaxHealth()))
  real = Math.max(0, Math.min(1, real))
  if (COR.v < 0 || Math.abs(t - COR.t) > 1) { COR.v = real; COR.real = real }
  if (real < COR.real - 0.004) { COR.dor = 1; COR.dorT = agora }
  COR.real = real
  a = Math.min(1, Math.max(0, t - COR.t) * 9)
  COR.v = Math.abs(real - COR.v) < 0.01 ? real : COR.v + (real - COR.v) * a      // o sangue baixa e sobe, não salta
  v = COR.v
  corLatidos(t, v, mexe)
  E = corEstados(p, d, agora)
  f = corFase(t); gol = mexe && v > 0 ? corGolpe(f[0], f[1]) : 0; bri = mexe && v > 0 ? (f[0] < 0.06 ? f[0] / 0.06 : Math.exp(-(f[0] - 0.06) / 0.13)) : mexe ? 0 : 0.7      // sem movimento, o fio do estado crítico fica fixo
  J.RS.enableBlend(); J.RS.defaultBlendFunc()
  P = T.vida; w = P[2]; h = P[3]; i = Math.round(gol * 4); o = mexe ? Math.floor(t / 0.5067) % 4 : 0
  ax = mexe && COR.dor > 0 && agora - COR.dorT < 240 ? [1, -1, 1, 0][Math.floor((agora - COR.dorT) / 60)] : 0
  x = X + P[0] + ax; y = Y + P[1]; q = corQuadro(v); st = E.veneno ? T.h_veneno : T.h_vida
  a = corAlfa(T, 0, v, agora)
  if (a < 1) J.RS.setShaderColor(1, 1, 1, a)
  B(x, y, w, h, st[0] + q * w, st[1] + (i * 4 + o) * h)
  N = ['absorcion', 'infeccion', 'frio', 'calor', 'armadura']; st = T.h_estados
  for (o = 0; o < 5; o++) if (E[N[o]]) B(x, y, w, h, st[0] + o * w, st[1] + i * h)
  if ((corNivel(v) == 3 || T.tenue) && bri > 0.04) { J.RS.setShaderColor(1, 1, 1, bri * a); B(x, y, w, h, st[0] + 5 * w, st[1] + i * h) }
  J.RS.setShaderColor(1, 1, 1, 1)
  if (T.linea.length) g.drawManaged(() => { corLinha(g, T.linea, X, Y, t, v, mexe) })      // todos os traços num só envio à placa de vídeo
  N = [['agua', d.agua / 20, T.h_agua], ['comida', d.comida / 20, T.h_comida]]
  for (i = 0; i < 2; i++) {
    P = T[N[i][0]]; q = N[i][1]; st = N[i][2]; a = corAlfa(T, i + 1, q, agora)
    if (a < 1) J.RS.setShaderColor(1, 1, 1, a)
    B(X + P[0] + (mexe ? corTreme(t, q, i) : 0), Y + P[1], P[2], P[3], st[0] + corQuadro(q) * P[2], st[1] + (mexe ? Math.floor(t / 0.5236) % 4 : 0) * P[3])
    if (a < 1) J.RS.setShaderColor(1, 1, 1, 1)
  }
}

function corErro(e) {      // voltam as barras de sempre
  global.CORACAO = false
  if (!COR.erro) { COR.erro = String(e); console.error('[Apocalypse] coração: ' + e) }
}

if (Platform.isClientEnvironment()) {
  global.coracaoDesenha = (g, W, H, p, d) => {
    var t
    try {      // Util e não java.lang.System: o KubeJS proíbe essa classe
      if (!COR.leido) corLee()
      t = Number(corJ().U.getNanos()); corDesenha(g, W, H, p, d); COR.ns += Number(corJ().U.getNanos()) - t; COR.n++
    } catch (e) { corErro(e) }
  }
  global.CORACAO_ESTADO = zera => { var r = { erro: COR.erro, quadros: COR.n, us: COR.n ? COR.ns / COR.n / 1000 : 0, vida: COR.v, batidas: COR.bat.length, est: COR.est, op: COR.op }; if (zera) { COR.n = 0; COR.ns = 0 } return r }
  // desenha com o cinto, que vem antes das barras: se falhar, elas aparecem já neste quadro
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiOverlayEvent$Post', event => {
    var p, w
    if (!global.CORACAO || !global.CORACAO_PROPRIO || String(event.getOverlay().id()) != 'minecraft:hotbar') return
    try {
      p = corVale()
      if (p == undefined) return
      w = event.getWindow()
      global.coracaoDesenha(event.getGuiGraphics(), Number(w.getGuiScaledWidth()), Number(w.getGuiScaledHeight()), p, corDados(p, Date.now()))
    } catch (e) { corErro(e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiOverlayEvent$Pre', event => {
    if (!global.CORACAO || !global.CORACAO_PROPRIO || COR_FORA.indexOf(String(event.getOverlay().id())) < 0) return
    try { if (corVale() != undefined) event.setCanceled(true) } catch (e) { corErro(e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.RegisterClientCommandsEvent', event => {
    var Cm = Java.loadClass('net.minecraft.commands.Commands'), raiz = Cm.literal('heartbeat');
    ['on', 'off'].forEach(n => { raiz = raiz.then(Cm.literal(n).executes(c => { COR.op = n == 'on'; JsonIO.write('kubejs/config/coracao_cliente.json', { movimento: COR.op }); return 1 })) })
    event.getDispatcher().register(raiz)
  })
}
