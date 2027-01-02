// Apocalypse Survival - Cinemáticas: o prólogo Thursday, 24 segundos diante do painel da rádio.
// É a segunda metade da viagem de ônibus: mesma tela e mesma proteção do servidor, assim não há um quadro de mundo no meio.
// Quem joga é o operador de plantão: vê o painel com os próprios olhos, e a história sai escrita na tela dele. Nunca passam 3 segundos sem algo
// que se mova ou se leia, também sem som. Sem shaders fica a versão mínima: os mesmos textos sobre preto, com a luz que pisca.
// Quem pula já escolheu personagem e passa para Five-Thirty (cine_despertar.js), que carrega enquanto isto toca.

const CPRO = {
  DUR: 23.8, t0: 0, textos: null, suelta: false,      // suelta: esse toque já foi usado; até levantar o dedo não conta outro
  // com o último texto na tela espera o que falta carregar, no máximo TOPE segundos: a espera se vê no painel, não no escuro
  ESPERA: 19.4, TOPE: 12, espera: 0, sigue: false,
  FOV: 42, TELA: [-0.398, 0.345, 0.006], LUZ: [0.28, 0.199, 0.018], NOTAS: [10.2, 10.78, 11.36, 11.94], CARD: 13.4, CLIC: 17, PUERTA: 19.6,
  linhas: null, esc: 0.00245
}
// O painel é o de The Last Watch, um ano antes: ainda não tem o papel com as semanas nem o microfone que a June soldou.
// Fica fora a face que está inteira dentro de uma destas caixas [x0, y0, z0, x1, y1, z1], em milímetros
const CPRO_FORA = [[460, 280, 11, 640, 500, 30], [-580, -200, 190, -400, 130, 350], [-480, -200, 4, -180, -118, 290]]
function cpSin(v) {
  var o = [], i, j, q, c
  for (i = 0; i < v.length; i += 32) {
    q = false
    for (j = 0; j < CPRO_FORA.length && !q; j++) {
      c = CPRO_FORA[j]; q = true
      for (var k = i; k < i + 32 && q; k += 8) if (v[k] < c[0] || v[k] > c[3] || v[k + 1] < c[1] || v[k + 1] > c[4] || v[k + 2] < c[2] || v[k + 2] > c[5]) q = false
    }
    if (!q) for (j = i; j < i + 32; j++) o.push(v[j])
  }
  return o
}
// pede o painel assim que a escolha é aceita: faltam 7 segundos para descer, e ao chegar já está
function cpCarga() { if (CINEA.min || CINED.malla.panel !== undefined) return; CINED.sin.panel = cpSin; cinePide('panel'); cinePideModelo('screen') }
function cpVe() { return !CINEA.min && global.CINE.sh != null && CINED.malla.panel != null && CINED.modelo.screen != null }

function cpEmpieza() {
  CPRO.t0 = cTempo(); CINEA.tecla = 0; CPRO.espera = 0; CPRO.sigue = false; CPRO.linhas = null
  if (CPRO.textos == null) CPRO.textos = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/thursday_textos.json')))
  cPara(); cbToca('thursday_1', false, true)
  cpCarga(); cdCarga()
  Client.player.sendData(global.CINE.CANAL, { a: 'baja' })       // o servidor leva o jogador ao lugar dele em Larkin enquanto dura o prólogo
}
function cpTempo() { return cTempo() - CPRO.t0 }
function cpTecla(k, baja) { if (k != 32) return; if (!baja) { CINEA.tecla = 0; CPRO.suelta = false } else if (!CPRO.suelta && CINEA.tecla == 0) CINEA.tecla = Date.now() }
// true quando terminou
function cpPaso() {
  if (cpTempo() >= CPRO.ESPERA && !CPRO.sigue) {
    if (CPRO.espera == 0) CPRO.espera = Date.now()
    if (CINEA.min || CINED.fila.length == 0 || Date.now() - CPRO.espera > CPRO.TOPE * 1000) { CPRO.sigue = true; CPRO.t0 = cTempo() - CPRO.ESPERA; cPara(); cbToca('thursday_2', false, true) }
    else CPRO.t0 = cTempo() - CPRO.ESPERA
  }
  return cpTempo() >= CPRO.DUR
}
// o que sai escrito na tela do painel: [segundo, texto, cor, é o cartão]. O cartão que não cabe numa linha parte depois dos dois pontos;
// se nem assim couber (nome muito comprido), a letra encolhe
function cpLinhas() {
  if (CPRO.linhas != null) return CPRO.linhas
  var nome = String(Client.player.getGameProfile().getName()), largo = 0, L = [], mede = s => cineLargo(cTxt(s + '_', 'mono'))
  CPRO.textos.forEach(l => {
    var luz = String(l[1]) == 'luz', s = cLang(l[0]).replace('%s', nome), i = Number(l[2]), p = s.indexOf(': ') + 1, cor = luz ? 0xFFFFB54A : 0xFFFFE2A8
    if (!luz && String(l[1]) != 'negro') return
    if (luz && p > 0 && mede(s) * 0.00245 > 0.52) { L.push([i, s.substring(0, p), cor, true]); L.push([i + p / 24, s.substring(p + 1), cor, false]) }
    else L.push([i, s, cor, luz])
  })
  L.forEach(q => { largo = Math.max(largo, mede(q[1])) })
  CPRO.esc = Math.min(0.00245, 0.5 / Math.max(1, largo)); CPRO.linhas = L
  return L
}
// a luz nova: apagada, pisca com o cartão e fica acesa depois do botão
function cpLuz(t) { return t < CPRO.CARD ? 0 : t < CPRO.CLIC ? (Math.floor((t - CPRO.CARD) * 1.7) % 2 == 0 ? 1 : 0.2) : 1 }
function cpEstado() {
  var t = cpTempo(), C = CPRO, main = Client.getMainRenderTarget(), asp = Number(main.width) / Number(main.height), z = Math.max(0.62, 0.40 / (0.3839 * asp)), f = cSua(2.4, 13, t), l = cSua(C.PUERTA, C.PUERTA + 2.6, t), r = 0.004 * Math.sin(t * 1.3), nota = 0, i
  C.NOTAS.forEach((n, k) => { if (t >= n) nota = Math.max(nota, 1 - (t - n) / (k == 3 ? 0.95 : 0.42)) })
  var e = { lote: null, set: 'panel', cielo: false, fov: C.FOV, objetos: [{ m: 'screen', p: [0, 0, 0], modo: 3 }], textos: [], destello: 0.7, vineta: 0.6, grano: 0.05, lampara: CINEA.LAMPARA, halo: 0, niebla: 0, altn: 2.6, expo: 1.25, propio: 0.9, dia: 0 }
  // o tom faz tremer a luz do painel, e a porta que se abre a deixa mais fria
  e.ambar = 0.8 + 0.45 * nota + 0.2 * cpLuz(t) - 0.35 * l; e.luna = 0.8 + 1.4 * l
  e.fundido = cSua(2.4, 3.8, t) * (1 - cSua(C.DUR - 2, C.DUR - 0.5, t))
  // termina o texto e se levanta, com o passo de quem anda sem querer
  e.cam = [-0.045 + 0.07 * (1 - f), 0.235 - 0.035 * f + r + 0.2 * l + 0.012 * l * Math.sin((t - C.PUERTA) * 5.4), z + 0.22 * (1 - f) + 0.34 * l]
  e.mira = [-0.045 + 0.22 * l, 0.225 - 0.035 * f + r * 0.6 + 0.01 * l, 0]
  var pl = new CineJ.M4().translation(C.TELA[0], C.TELA[1], C.TELA[2]), L = cpLinhas(), y = 0, passo = (L.length > 4 ? 14.5 : 17) * 0.00245 / C.esc, ult = -1, pon = (s, cor) => { if (s != '') e.textos.push({ m: pl, esc: C.esc, x: 0, y: y, c: cTxt(s, 'mono'), cor: cor }) }
  L.forEach((q, n) => { if (t >= q[0]) ult = n })
  L.forEach((q, n) => {
    // as notas, uma marca por nota: três iguais e uma mais baixa
    if (q[3]) { i = C.NOTAS.filter(x => t >= x).length; pon('- - - _'.substring(0, Math.max(0, i * 2 - 1)), 0xFFB87A2C); y += passo }
    if (n <= ult) { var s = cEscribe(q[1], q[0], t, 24); pon(s + (n == ult && (s.length < q[1].length || Math.floor(Date.now() / 450) % 2 == 0) ? '_' : ''), q[2]) }
    y += passo
  })
  return e
}
// onde cai na tela um ponto do painel
function cpEn(e, p, W, H) {
  var f = [e.mira[0] - e.cam[0], e.mira[1] - e.cam[1], e.mira[2] - e.cam[2]], n = Math.sqrt(f[0] * f[0] + f[1] * f[1] + f[2] * f[2]), h = Math.sqrt(f[0] * f[0] + f[2] * f[2]), s = [-f[2] / h, 0, f[0] / h], u = [-f[0] * f[1] / (h * n), h / n, -f[1] * f[2] / (h * n)]
  var d = [p[0] - e.cam[0], p[1] - e.cam[1], p[2] - e.cam[2]], q = (d[0] * f[0] + d[1] * f[1] + d[2] * f[2]) / n * Math.tan(e.fov * CINE_RAD / 2) * 2 / H
  return [W / 2 + (d[0] * s[0] + d[2] * s[2]) / q, H / 2 - (d[0] * u[0] + d[1] * u[1] + d[2] * u[2]) / q]
}
function cpLetras(g) {
  var t = cpTempo(), W = Number(g.guiWidth()), H = Number(g.guiHeight()), a = CINEA.sai > 0 ? 1 - cSua(0, 0.5, CINEA.s) : 1, ve = cpVe(), l = cpLuz(t), u = Math.min(H / 360, W / 640), x, y, q, k
  var e = ve ? cpEstado() : null, c = (x0, y0, r, al, cor) => g.fill(Math.round(x0 - r), Math.round(y0 - r), Math.round(x0 + r), Math.round(y0 + r), cAlfa(al, cor))
  if (CINEA.sai == 0 && (e == null || e.fundido <= 0)) g.fill(0, 0, W, H, 0xFF000000 | 0)
  if (a < 0.03) return
  if (e != null && e.fundido > 0) {
    x = cpEn(e, CPRO.LUZ, W, H); y = x[1]; q = Math.abs(cpEn(e, [CPRO.LUZ[0] + 0.0135, CPRO.LUZ[1], CPRO.LUZ[2]], W, H)[0] - x[0]); x = x[0]
    // apagada: tapa a face da frente e o canto que se vê de lado
    k = cpEn(e, [CPRO.LUZ[0] - 0.014, CPRO.LUZ[1], 0], W, H)[0]
    g.fill(Math.floor(Math.min(k, x - q)), Math.floor(y - q), Math.ceil(x + q), Math.ceil(y + q), cAlfa((1 - l) * 0.9, 0x0A0806))
    if (l > 0) for (k = 1; k < 5; k++) c(x, y, q * (0.9 + 0.35 * k * k / 2), 0.16 * l * e.fundido / k, 0xFFB54A)
  } else if (t > CPRO.CARD && t < 20.4 && CINEA.sai == 0) { q = Math.round(4 * u); x = Math.round(W / 2); y = Math.round(H / 2 - 30 * u); c(x, y, q + 2, 0.18 * l, 0xFFB54A); c(x, y, q, l, 0xFFB54A) }
  // com o painel à vista o que ele diz sai na tela dele; embaixo e em cima ficam as falas e o que se ouve
  cLetras(g, t, { peso: a, oye: true, placa: e != null && e.fundido > 0 }, e == null ? CPRO.textos : CPRO.textos.filter(o => String(o[1]) != 'negro' && String(o[1]) != 'luz'))
}
