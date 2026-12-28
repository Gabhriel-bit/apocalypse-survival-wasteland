// Apocalypse Survival - Cinemáticas: o despertar junto ao rádio, depois de morrer. 6 segundos; qualquer tecla a corta a partir do segundo 2. Documentação: docs/CINEMATICAS.md.
// Quem a pede é a morte: global.cineSolo(player, 'radio'). Sozinha não dispara nada.
// O que se vê e ninguém comenta: está no chão, não numa cama; os calcanhares com barro e dois sulcos que entram pela porta aberta.

const CRAD = { DUR: 6, LUZ: { dia: 1.0, expo: 2.8, ambar: 0.8, luna: 1.4, sombra: 0.6, lampara: 0.34 }, OJOS: [[0, 0], [1.3, 0], [1.75, 0.4], [2.0, 0.3], [2.2, 0], [2.45, 0], [2.9, 1], [5.55, 1], [5.95, 0], [9, 0]],
  lugar: '',                         // a cidade onde acorda (cine_radio.js do servidor), ou vazio: aí só vai a hora
  // segundo, olhos e para onde olham, no quarto. A porta está em -Z e o rádio à direita
  CAM: [[0, -0.02, 0.84, 1.29, 0.12, 0.72, -0.6], [2.4, -0.02, 0.84, 1.29, 0.12, 0.72, -0.6], [4.6, -0.02, 0.93, 0.76, 0.30, 0.20, -0.45], [6, -0.02, 0.93, 0.76, 0.30, 0.20, -0.45]] }
const CINE_RADIO = {
  nome: 'radio', DUR: CRAD.DUR, SALE: CRAD.DUR, FIM: 1.2, FOV: 60, VEL_SALTO: 1, fica: true, negro: true, SETS: ['cabana'], MODELOS: [], SEGS: [0],
  carga: () => { cbPideGente('bus_abrigo') }, estado: t => crEstado(t), pinta: (g, e, t, w, h) => crPinta(g, e, t, w, h), letras: (g, t, c) => crLetras(g, t, c),
  curvas: (tl, s) => { var q = 1 - cSua(0.05, 1.1, s); return { k: s < 1.15 ? 1 : 0, cam: 0, peso: s < 0 ? 1 : 0, hud: 0, franjas: 0, oscuro: q, mundo: cSua(0.3, 1.1, s), cena: 1, pausa: s < 0.1 } },
  tecla: (k, baja) => { if (baja && cTempo() > 2 && CINEA.sai == 0) CINEA.sai = Date.now() }
}
function crEstado(t) {
  var k = cdClave(CRAD.CAM, t), L = CRAD.LUZ, r = Math.sin(t * 1.7)
  return { set: 'cabana', cielo: true, fov: 62, objetos: [], textos: [], fundido: 1, destello: 0.45, vineta: 0.6, grano: 0.035, lampara: [0.84, 0.53, 0.26], halo: 0, niebla: 0.014, altn: 6, expo: L.expo, propio: 1.8, luna: L.luna, dia: L.dia, ambar: L.ambar * (1 + 0.04 * Math.sin(t * 21) * Math.sin(t * 6.3)),
    cam: [k[0], k[1] + 0.008 * r, k[2]], mira: [k[3], k[4] + 0.012 * r, k[5]] }
}
function crPinta(g, e, t, w, h) {
  cineEscena(g, e, t, w, h)
  var RS = CineJ.RS, sh = global.CINE.cabina, vp = cineVP(e, w / h), m = CINED.malla.bus_abrigo, c = CINED.modelo.bus_abrigo_clips, L = CRAD.LUZ
  if (m == null || !c) return
  RS.enableDepthTest(); RS.depthFunc(515)
  cineU(sh, 'Camara', e.cam[0], e.cam[1], e.cam[2], e.expo); cineU(sh, 'Paso', 0.84, 0.53, 0.26, L.lampara * e.ambar); cineU(sh, 'Foco', 0, 0, 0, 0); cineU(sh, 'Modo', 5, t, L.sombra, 0)
  cineU(sh, 'Anim', cbFila(c.clips.radio, t), 0, 1, 0)
  cbDibuja('bus_abrigo', new CineJ.M4().translation(0.02, 0, 0.86).rotateY(180 * CINE_RAD), vp, sh)
  CineJ.VB.unbind(); RS.disableDepthTest()
}
function crHora() {
  var m = Math.floor(((Number(Client.level.getDayTime()) / 1000 + 6) % 24) * 60), h = Math.floor(m / 60), q = m % 60, s = (q < 10 ? '0' : '') + q
  return /^en/.test(String(Client.options.languageCode)) ? (h % 12 == 0 ? 12 : h % 12) + ':' + s + (h < 12 ? ' AM' : ' PM') : h + ':' + s
}
function crLetras(g, t, c) {
  var W = Number(g.guiWidth()), H = Number(g.guiHeight()), u = Math.min(H / 360, W / 640)
  if (CINEA.sai > 0 || c.k <= 0 || t > CRAD.DUR) return
  if (CINEA.min) g.fill(0, 0, W, H, 0xFF000000 | 0)
  else cdParpado(g, W, H, cdClave(CRAD.OJOS, t)[0])
  var a = cSua(0.3, 0.5, t) * (1 - cSua(1.7, 2, t)), b = cSua(1.8, 2.1, t) * (1 - cSua(5.3, 5.6, t))
  if (a > 0.03) cCentro(g, cLang('apocalypse.death.wake.name').replace('%s', String(Client.player.getGameProfile().getName())), 'texto', W, H / 2 - 6 * u, 1.6 * u, cAlfa(a, CINE_COR.voz))
  if (b > 0.03) cLinha(g, cTxt(CRAD.lugar == '' ? crHora() : cLang('apocalypse.death.wake.place').replace('%1$s', CRAD.lugar.toUpperCase()).replace('%2$s', crHora()), 'mono'), 24 * u, 22 * u, 1.25 * u, cAlfa(b, 0xFFB54A), false)
  cLetras(g, t, { peso: 1 })
}
NetworkEvents.dataReceived(global.CINE.CANAL, event => { if (String(event.data.getString('a')) == 'radio') CRAD.lugar = String(event.data.getString('l')) })
CINE_CENAS.radio = () => CINE_RADIO
