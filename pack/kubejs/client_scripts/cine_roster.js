// Apocalypse Survival - Cinemáticas: The Roster, ato 8. 16 segundos de texto num terminal, sem cenário nem shader. Documentação: docs/CINEMATICAS.md.
// Passam os 36 postos da rede: todos assinaram a saída menos um. Depois, a ficha de quem joga. A história pede com global.cineSolo(player, 'roster').
// Textos: assets/kubejs/cine/roster_textos.json, com os mesmos segundos do som.

const CROS = { DUR: 16, FILAS: 36, ALTO: 11, VISTAS: 13, LISTA: [0.35, 2.0], VEL: 24, ROJO: 0xE24A34, HUESO: 0xE2DCCE, textos: null }
// uma linha: posto, entrada e saída. Só números: não há nomes para traduzir nem que contradigam a história
function crosFila(i) {
  var dos = n => (n < 10 ? '0' : '') + n
  if (i == CROS.FILAS) return [dos(i), '23:41', '--']
  return [dos(i), dos(18 + (i * 7) % 5) + ':' + dos((i * 37) % 60), dos(4 + (i * 5) % 3) + ':' + dos((i * 23 + 11) % 60)]
}
// quantas linhas passaram no segundo t: começa rápido e freia na última
function crosPaso(t) { var f = Math.min(1, Math.max(0, (t - CROS.LISTA[0]) / (CROS.LISTA[1] - CROS.LISTA[0]))); return (CROS.FILAS - 1) * (1 - (1 - f) * (1 - f)) }
const CINE_ROSTER = {
  nome: 'roster', DUR: CROS.DUR, SALE: CROS.DUR, FIM: 0.9, FOV: 60, VEL_SALTO: 1, fica: true, solo: true, SETS: [], MODELOS: [], SEGS: [0],
  minima: () => {}, letras: (g, t, c) => crosPinta(g, t, c),
  curvas: (tl, s) => ({ k: 1, cam: 0, peso: 0, hud: 0, franjas: 0, oscuro: 0, vis: cSua(0, 0.3, tl) * (1 - cSua(0.1, 0.8, s)), mundo: Math.max(1 - cSua(0, 0.3, tl), cSua(0.1, 0.8, s)), cena: 1 - cSua(0, 0.5, s), pausa: tl >= 0.3 && s < 0.6 })
}
function crosPinta(g, t, c) {
  var W = Number(g.guiWidth()), H = Number(g.guiHeight()), u = cLetraU(W, H), v = c.vis, x = Math.round(W / 2 - 210 * u), y = Math.round(H / 2 - 88 * u)
  if (CROS.textos == null) CROS.textos = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/roster_textos.json')))
  g.fill(0, 0, W, H, cAlfa(v, 0x050706))
  if (v < 0.05) return
  var de = n => CROS.textos.filter(l => String(l[0]).endsWith('.' + n))[0]
  var linea = (s, ini, py, esc, cor) => { var r = cEscribe(s, ini, t, CROS.VEL); if (t < ini) return; cLinha(g, cTxt(r, 'mono'), x, py, esc * u, cAlfa(v, cor), false); if (r.length < s.length) { var l = cineLargo(cTxt(r, 'mono')) * esc * u; g.fill(Math.round(x + l + 2 * u), Math.round(py), Math.round(x + l + 7 * u), Math.round(py + 8 * esc * u), cAlfa(v, cor)) } }
  // a lista: fica à direita, apagada, quando começa a ficha
  var p = crosPaso(t), foco = 1 - 0.78 * cSua(2.1, 2.7, t), xl = Math.round(W / 2 + 74 * u), al = CROS.ALTO * u
  for (var k = 0; k < CROS.VISTAS; k++) {
    var i = Math.floor(p) - CROS.VISTAS + 2 + k, py = y + 28 * u + (k - (p - Math.floor(p))) * al
    if (i < 1 || i > CROS.FILAS || t < CROS.LISTA[0]) continue
    var mia = i == CROS.FILAS, f = crosFila(i), a = v * (mia ? 1 : foco * (k == 0 ? 1 - (p - Math.floor(p)) : 1)), cor = mia ? 0xFFB54A : CROS.HUESO
    if (a > 0.03) [0, 34, 90].forEach((dx, q) => cLinha(g, cTxt(f[q], 'mono'), xl + dx * u, py, 0.95 * u, cAlfa(a, cor), false))
  }
  var nombre = String(Client.player.getGameProfile().getName())
  linea(cLang(de('desk')[0]), 0, y, 1.75, CROS.HUESO)
  if (t > 0.5) g.fill(x, Math.round(y + 19 * u), Math.round(x + 420 * u), Math.round(y + 19 * u + Math.max(1, u)), cAlfa(v * 0.5, CROS.HUESO))
  ;[['duty', 40], ['signed', 62], ['action', 84]].forEach(q => { var l = de(q[0]); crosParte(cLang(l[0]).replace('%s', nombre), u).forEach((s, n, todas) => linea(s, Number(l[2]) + (n > 0 ? todas[0].length / CROS.VEL : 0), y + (q[1] + n * 10) * u, todas.length > 1 ? 0.95 : 1.05, 0xFFB54A)) })
  // ainda de plantão: a luz do botão do prólogo, em vermelho
  var b = de('bearers'), ib = Number(b[2])
  if (t >= ib) {
    var q = Math.round(4 * u), yb = y + 128 * u, l = Math.floor((t - ib) * 1.7) % 2 == 0 ? 1 : 0.3
    g.fill(x, Math.round(yb), x + 2 * q, Math.round(yb) + 2 * q, cAlfa(v * l, CROS.ROJO))
    var x0 = x; x += 16 * u; linea(cLang(b[0]), ib, yb, 1.35, CROS.ROJO); x = x0
  }
  cLetras(g, t, { peso: v }, CROS.textos.filter(l => String(l[1]) != 'cartel'))
}
// a ficha ocupa a metade esquerda: se uma linha não cabe, parte-se em duas no espaço mais perto do meio
function crosParte(s, u) {
  if (cineLargo(cTxt(s, 'mono')) * 1.05 <= 268) return [s]
  var m = -1
  for (var i = 0; i < s.length; i++) if (s.charAt(i) == ' ' && (m < 0 || Math.abs(i - s.length / 2) < Math.abs(m - s.length / 2))) m = i
  return m < 0 ? [s] : [s.substring(0, m), s.substring(m + 1)]
}
CINE_CENAS.roster = () => CINE_ROSTER
