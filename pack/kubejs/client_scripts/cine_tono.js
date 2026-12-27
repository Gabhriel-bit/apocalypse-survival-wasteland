// Apocalypse Survival - Cinemáticas: The Tone, a primeira horda. 8 segundos SEM tirar o controle.
// Não usa a tela nem a câmera das outras cenas: desenha embaixo da interface (a vida e a barra continuam visíveis) e o jogador anda, luta e se protege igual.
// Quem freia e vira os infectados é o servidor (server_scripts/cine_tono.js), no segundo da nota grave.
// Textos: assets/kubejs/cine/the_tone_textos.json (quando entram) e assets/apocalypse_cine/lang (o que dizem).

const CTON = { DUR: 8, MUDO: [0.25, 5.2], OSCURO: 0.42, BARRA: 0.055, t0: 0, som: null, textos: null, debug: null }

function ctonT() { return CTON.debug != null ? CTON.debug : (Date.now() - CTON.t0) / 1000 }
// barras, escuridão e se o mundo está calado, no segundo t
function ctonCurvas(t) {
  return { barra: cSua(0, 0.5, t) * (1 - cSua(7.1, 7.9, t)), oscuro: CTON.OSCURO * cSua(0.15, 0.8, t) * (1 - cSua(5.0, 7.6, t)) * (1 + 0.25 * cSua(2.2, 2.35, t) * (1 - cSua(2.6, 3.3, t))), mudo: t >= CTON.MUDO[0] && t < CTON.MUDO[1] }
}
function ctonAbre() {
  if (global.CINE.activa || global.CINE.tono || Client.player == null) return
  if (CTON.textos == null) CTON.textos = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/the_tone_textos.json')))
  CTON.t0 = Date.now(); CTON.debug = null; CINEA.txt = {}
  global.CINE.tono = true
  console.info('[Cine] the_tone empieza')
}
function ctonOido(mudo) {
  var C = global.CINE, sm = Client.getSoundManager()
  if (mudo == C.muda) return
  if (!mudo) { C.muda = false; sm.resume(); return }        // o sinal continua tocando: não é cortado
  sm.pause(); C.muda = true
  CTON.som = $CineSom.forUI($CineEvento.createVariableRangeEvent(new CineJ.RL('kubejs', 'cine.the_tone_1')), 1, 1)
  sm.play(CTON.som)
}
function ctonCierra(modo) {
  if (!global.CINE.tono) return
  global.CINE.tono = false
  if (modo != 'vista' && CTON.som != null) Client.getSoundManager().stop(CTON.som)
  CTON.som = null
  if (!global.CINE.activa) ctonOido(false)
  console.info('[Cine] the_tone fin: ' + modo)
}
global.cineTonoPinta = event => {
  var t = ctonT(), g = event.getGuiGraphics(), W = Number(g.guiWidth()), H = Number(g.guiHeight()), u = cLetraU(W, H), c = ctonCurvas(t), b = Math.round(H * CTON.BARRA * c.barra)
  if (t >= CTON.DUR) return
  if (c.oscuro > 0.02) g.fill(0, 0, W, H, cAlfa(c.oscuro, 0x05070A))
  if (b > 0) { g.fill(0, 0, W, b, 0xFF000000 | 0); g.fill(0, H - b, W, H, 0xFF000000 | 0) }
  CTON.textos.forEach(l => {
    var i = Number(l[2]), f = Number(l[3]), a = cSua(i, i + 0.2, t) * (1 - cSua(f - 0.3, f, t)), s = cLang(l[0])
    if (a < 0.03) return
    if (String(l[1]) == 'sonido') { if (Client.options.showSubtitles().get()) cCentro(g, s, 'texto', W, H * CTON.BARRA + 5 * u, 1.1 * u, cAlfa(a, CINE_COR.sonido)) }
    else cCentro(g, cEscribe(s, i, t, 34), 'mono', W, H * 0.21, 1.35 * u, cAlfa(a, CINE_COR.cartel))
  })
  g.flush()
}
ClientEvents.tick(event => {
  if (!global.CINE.tono) return
  if (Client.player == null || !Client.player.isAlive() || global.CINE.activa) { ctonCierra('corta'); return }
  if (CTON.debug != null) return
  if (Client.isPaused()) { CTON.t0 += 50; return }          // mundo de um jogador com o menu aberto: o servidor também está parado
  var t = ctonT()
  if (t >= CTON.DUR) { ctonCierra('vista'); return }
  ctonOido(ctonCurvas(t).mudo)
})
ClientEvents.loggedOut(event => { ctonCierra('desconexion') })
NetworkEvents.dataReceived(global.CINE.CANAL, event => { if (String(event.data.getString('a')) == 'tono') ctonAbre() })
global.cineTonoDebug = v => { CTON.debug = v }
