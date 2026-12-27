// Apocalypse Survival - Cinemáticas: o prólogo Thursday, 42 segundos sobre preto.
// É a segunda metade da viagem de ônibus: mesma tela e mesma proteção do servidor, assim não há um quadro de mundo no meio.
// Quem pula já escolheu personagem e passa para Five-Thirty (cine_despertar.js), que carrega enquanto isto toca.

const CPRO = { DUR: 42, t0: 0, textos: null, suelta: false }      // solta: esse toque já foi usado; até levantar o dedo não conta outro

function cpEmpieza() {
  CPRO.t0 = cTempo(); CINEA.tecla = 0
  if (CPRO.textos == null) CPRO.textos = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/thursday_textos.json')))
  cPara(); cbToca('thursday_1', false, true)
  cdCarga()
  Client.player.sendData(global.CINE.CANAL, { a: 'baja' })       // o servidor leva o jogador ao lugar dele em Larkin enquanto a tela está preta
}
function cpTempo() { return cTempo() - CPRO.t0 }
function cpTecla(k, baja) { if (k != 32) return; if (!baja) { CINEA.tecla = 0; CPRO.suelta = false } else if (!CPRO.suelta && CINEA.tecla == 0) CINEA.tecla = Date.now() }
// true quando terminou
function cpPaso() { return cpTempo() >= CPRO.DUR }
function cpLetras(g) {
  var t = cpTempo(), W = Number(g.guiWidth()), H = Number(g.guiHeight()), a = CINEA.sai > 0 ? 1 - cSua(0, 0.5, CINEA.s) : 1
  if (CINEA.sai == 0) g.fill(0, 0, W, H, 0xFF000000 | 0)
  if (a < 0.03) return
  // a luz nova: pisca acima do cartão dela e fica acesa até apertar o botão
  if (t > 21.6 && t < 27.2 && CINEA.sai == 0) { var u = Math.min(H / 360, W / 640), l = Math.floor((t - 21.6) * 1.7) % 2 == 0 ? 1 : 0.25, q = Math.round(4 * u), x = Math.round(W / 2), y = Math.round(H / 2 - 30 * u); g.fill(x - q - 2, y - q - 2, x + q + 2, y + q + 2, cAlfa(0.18 * l, 0xFFB54A)); g.fill(x - q, y - q, x + q, y + q, cAlfa(l, 0xFFB54A)) }
  cLetras(g, t, { peso: a }, CPRO.textos)
}
