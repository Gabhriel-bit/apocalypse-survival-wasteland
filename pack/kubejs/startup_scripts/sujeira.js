// Sujeira da interface. As telas usam global.suciedad() -> { nivel, barro, sangre: 0 a 4, seca, mojado, noche: 0 a 1 } e
// global.suciedadDibuja(g, x, y, w, h), sempre depois do fundo e antes de textos e itens. Os nomes ficam em espanhol porque outras telas já os chamam.
// Um registro por jogador: { b, m } = nível de sangue e de barro na última mudança, { tb, tm } = hora dessa mudança, w = última lavagem.
// O nível de agora sai da hora: ninguém conta por tick. Servidor e cliente usam as mesmas funções e dão o mesmo.
// Armadilha do Rhino: nunca guardar null em `global`.
global.SUC = {
  // tempos e limites, todos aqui (20 ticks = 1 segundo; um dia do jogo = 24000)
  SUBE: [0, 20, 60, 140, 300],       // pontos para cada nível
  CERCA: 4, MEDIO: 10,               // blocos
  P_CERCA: 10, P_MEDIO: 3, P_LEJOS: 1,
  P_CAIDA: 6, P_AGACHADO: 1,         // por coração perdido na queda; por passada agachado sobre terra
  BARRO_MAX_AGACHADO: 2,             // só se agachar não passa de "sujo"
  SECA: 8000,                        // o sangue termina de secar
  ESPERA: { b: 12000, m: 6000 },     // sem se sujar mais, quando começa a sair
  PASO: { b: 8000, m: 6000 },        // e quanto demora cada nível
  AGUA: 60,                          // um nível a cada 3 s dentro da água
  LLUVIA: { b: 1200, m: 600 },       // o sangue sai mais devagar
  MOJADO: 600,
  CANAL: 'apoc_suciedad', TRAPOS: ['immersiveengineering:hemp_fabric']
}
global.SUC_CLI = { r: false, off: 0, ult: 0, avisos: 0, val: { nivel: 0, barro: 0, sangre: 0, seca: 1, mojado: 0, noche: 0 }, op: 1, J: false }

function sucNuevo() { return { b: 0, m: 0, tb: 0, tm: 0, pb: 0, pm: 0, w: -99999, lb: 0, lm: 0 } }
function sucLim(v, a, b) { return Math.max(a, Math.min(b, v)) }
// nível de sangue ('b') ou barro ('m') na hora t
function sucNivel(r, q, t) {
  var S = global.SUC, pasado = t - r['t' + q] - S.ESPERA[q]
  return pasado <= 0 ? r[q] : Math.max(0, r[q] - 1 - Math.floor(pasado / S.PASO[q]))
}
function sucSeca(r, t) { return sucLim((t - r.tb) / global.SUC.SECA, 0, 1) }
function sucNoche(hora) { var h = ((hora % 24000) + 24000) % 24000; return h < 12000 ? 0 : h < 14000 ? (h - 12000) / 2000 : h < 22000 ? 1 : (24000 - h) / 2000 }
// soma pontos; true = avisar o jogador (mudou o nível, ou a mancha velha volta a ficar fresca)
function sucSuma(r, q, puntos, t, tope) {
  var S = global.SUC, ef = sucNivel(r, q, t), p = 'p' + q
  if (ef < r[q]) r[p] = S.SUBE[ef]
  if (tope && ef >= tope) return false
  r[p] = Math.min(r[p] + puntos, S.SUBE[4])
  var n = ef
  while (n < 4 && r[p] >= S.SUBE[n + 1]) n++
  if (n == r[q] && (n == 0 || t - r['t' + q] < S.SECA / 2)) return false
  r[q] = n; r['t' + q] = t
  return true
}
// baixa um nível sem perder o quanto já secou; true = baixou
function sucBaja(r, q, t) {
  var S = global.SUC, ef = sucNivel(r, q, t)
  if (ef == 0) return false
  r['t' + q] = t - Math.min(Math.max(0, t - r['t' + q]), S.ESPERA[q]); r[q] = ef - 1; r['p' + q] = S.SUBE[ef - 1]
  return true
}
function sucPuntos(dist) { var S = global.SUC; return dist <= S.CERCA ? S.P_CERCA : dist <= S.MEDIO ? S.P_MEDIO : S.P_LEJOS }
// passada espaçada: água, chuva e agachado. e = { agua, lluvia, agachado }. Devolve 0 nada, 1 avisar, 2 avisar e tocar som
function sucControl(r, e, t) {
  var S = global.SUC, sono = false
  if (e.agua || e.lluvia) ['b', 'm'].forEach(q => {
    if (t - r['l' + q] < (e.agua ? S.AGUA : S.LLUVIA[q])) return
    r['l' + q] = t                                  // a primeira passada na chuva só começa a conta, não lava
    if ((e.agua || r['ll' + q]) && sucBaja(r, q, t)) sono = true
    r['ll' + q] = !e.agua
  })
  else { r.llb = false; r.llm = false }
  if (sono) { r.w = t; return 2 }
  return !e.agua && e.agachado && sucSuma(r, 'm', S.P_AGACHADO, t, S.BARRO_MAX_AGACHADO) ? 1 : 0
}
function sucLimpia(r, t) { var habia = sucNivel(r, 'b', t) + sucNivel(r, 'm', t) > 0; r.b = r.m = r.pb = r.pm = 0; r.tb = r.tm = r.w = t; return habia }
function sucDuerme(r, t) { sucBaja(r, 'm', t); sucBaja(r, 'b', t); r.tb = Math.min(r.tb, t - global.SUC.SECA) }
// o que as telas veem
function sucValor(r, t, hora, op) {
  var b = sucNivel(r, 'b', t), m = sucNivel(r, 'm', t)
  return { nivel: Math.max(b, m) * op, barro: m * op, sangre: b * op, seca: sucSeca(r, t), mojado: sucLim(1 - (t - r.w) / global.SUC.MOJADO, 0, 1) * (op > 0 ? 1 : 0), noche: sucNoche(hora) }
}
Object.assign(global.SUC, { nuevo: sucNuevo, nivel: sucNivel, suma: sucSuma, baja: sucBaja, puntos: sucPuntos, control: sucControl, limpia: sucLimpia, duerme: sucDuerme, valor: sucValor, seca: sucSeca })

if (Platform.isClientEnvironment()) {
  global.suciedad = () => {
    var C = global.SUC_CLI, ya = Date.now()
    if (ya - C.ult < 1000) return C.val
    C.ult = ya
    var lv = Client.level
    if (C.r && lv) C.val = sucValor(C.r, Number(lv.getLevelData().getGameTime()), Number(lv.getDayTime()), C.op)   // getGameTime() direto não existe para o Rhino
    return C.val
  }
  global.suciedadDibuja = (g, x, y, w, h, pixel) => {      // pixel: a versão em píxeis inteiros, só para a mochila
    var C = global.SUC_CLI, v = global.suciedad()
    if (v.nivel <= 0) return
    if (!C.J) {
      var RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), t = { RS: Java.loadClass('com.mojang.blaze3d.systems.RenderSystem') };
      ['barro', 'sangre'].forEach(n => { ['', '_px'].forEach(q => { t[n + q] = [0, 1, 2, 3, 4].map(i => new RL('kubejs', 'textures/gui/suciedad' + q + '/' + n + '_' + Math.max(1, i) + '.png')) }) })
      C.J = t
    }
    var J = C.J, a = C.op, b = Math.round(v.barro / a), s = Math.round(v.sangre / a), k = v.seca, q = pixel ? '_px' : ''
    J.RS.enableBlend(); J.RS.defaultBlendFunc()
    if (b > 0) { J.RS.setShaderColor(1, 1, 1, a); g.blit(J['barro' + q][b], x, y, w, h, 0, 0, 640, 400, 640, 400) }
    if (s > 0) { J.RS.setShaderColor(1 - 0.36 * k, 1 - 0.15 * k, 1 - 0.22 * k, a * (1 - 0.12 * k)); g.blit(J['sangre' + q][s], x, y, w, h, 0, 0, 640, 400, 640, 400) }
    J.RS.setShaderColor(1, 1, 1, 1)
  }
  // /grime off | low | full : só neste cliente; fica em kubejs/config/sujeira_cliente.json
  ForgeEvents.onEvent('net.minecraftforge.client.event.RegisterClientCommandsEvent', event => {
    var Cm = Java.loadClass('net.minecraft.commands.Commands'), Cp = Java.loadClass('net.minecraft.network.chat.Component'), raiz = Cm.literal('grime'), OP = { off: 0, low: 0.5, full: 1 }
    Object.keys(OP).forEach(n => { raiz = raiz.then(Cm.literal(n).executes(c => { global.SUC_CLI.op = OP[n]; global.SUC_CLI.ult = 0; JsonIO.write('kubejs/config/sujeira_cliente.json', { op: OP[n] }); Client.player.displayClientMessage(Cp.translatable('hud.apocalypse.grime_' + n), true); return 1 })) })
    event.getDispatcher().register(raiz)
  })
  try { var sucGuardada = JsonIO.read('kubejs/config/sujeira_cliente.json'); if (sucGuardada && sucGuardada.op != null) global.SUC_CLI.op = Number(sucGuardada.op) } catch (e) { console.warn('sujeira: opção ilegível, uso a normal') }
}
// dormir debaixo de um teto seca o sangue e baixa um nível
ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerWakeUpEvent', event => { var p = event.getEntity(); if (global.sucAlDespertar && !p.level.isClientSide()) global.sucAlDespertar(p) })
