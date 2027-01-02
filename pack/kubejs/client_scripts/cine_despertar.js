// Apocalypse Survival - Cinemáticas: *Five-Thirty*, o despertar. 33 segundos e controle.
// Terceira parte da viagem de ônibus: mesma tela e mesma proteção, sem um quadro de mundo no meio. Também vê quem pula o prólogo.
// Tudo é visto dos olhos de quem acorda, sentado na grama. O segundo da animação das pessoas é o segundo da cena.
// Textos: assets/kubejs/cine/five_thirty_textos.json e assets/apocalypse_cine/lang.

const CDES = {
  DUR: 32.8, SE_VAN: 30, on: false, t0: 0, pasos: false, textos: null, FOV: 58,
  // Larkin de verdade: o servidor manda (cine_larkin.js). x, y, z: onde senta; g: para onde olha; e: -1 se o lote está espelhado; i, j: onde senta, no desenho do lote; fx, fz: para onde olha, visto no desenho do lote; de: quantas pessoas de pé já existem no mundo
  real: null, sabe: false, llego: 0, ESPERA: 8, FILAS: { X: [3, 6, 9, 12, 15, 18, 21, 24], Z: [6, 10, 14, 18, 22, 26], MAX: 18 }, filas: null,
  O: [7, 0, 12],                     // onde está sentado, na Larkin de The Last Watch. Só para os mundos em que esse lugar não existe
  GENTE: [['june', 0, -1.55, 0, 'escena'], ['odell', -1.45, -2.0, 14, 'pie'], ['abrigo', 0, 0, 180, 'escena']],      // quem, x, z, giro e animação
  // quem entra no mundo depois do primeiro dia não vê a June: Odell dá a água, e mais ninguém. O olhar não vai procurá-lo de pé
  TARDE: { GENTE: [['odell', 0, -1.55, 0, 'cuida'], ['abrigo', 0, 0, 180, 'escena']], TEXTO: { june_1: 'late_1', june_2: 'late_2' }, MIRA: { 19.6: [0, 0.93, -1.5], 21.4: [0, 0.93, -1.5] }, CAM: null },
  // segundo, olhos e para onde olham, medidos a partir de O. Abaixo de 0.74 a câmera fica dentro do peito de quem acorda e só se vê pano escuro
  CAM: [[0, 0, 0.78, 0.06, 0.10, 3.2, -1.3], [4.6, 0, 0.78, 0.06, 0.02, 3.0, -1.5], [6.6, 0, 0.86, 0, -0.10, 0.95, -1.5], [11.2, 0, 0.86, 0, -0.12, 0.90, -1.5], [12.5, 0, 0.80, -0.36, -0.05, 0.88, -1.5], [13.3, 0, 0.80, -0.36, -0.05, 0.88, -1.5],
    [14.5, 0, 0.86, 0, 0.05, 0.52, -0.9], [16.4, 0, 0.86, 0, 0.07, 0.50, -0.9], [18.4, 0, 0.86, 0, 0.10, 0.50, -0.9], [19.6, 0, 0.86, 0, -0.62, 1.12, -1.7], [21.4, 0, 0.86, 0, -0.55, 1.10, -1.7], [22.6, 0, 0.86, 0, -0.38, 0.98, -1.5], [24.4, 0, 0.86, 0, -0.34, 0.98, -1.5], [25.4, 0, 0.86, 0, -0.10, 0.93, -1.5], [28.2, 0, 0.86, 0, -0.10, 0.93, -1.5], [30.2, 0, 0.88, 0, 0.45, 1.10, -3.0]],
  // pálpebras: segundo e quanto abrem
  OJOS: [[0, 0], [0.3, 0.12], [1.0, 0.42], [1.5, 0.36], [1.75, 0.05], [1.95, 0.05], [2.6, 0.80], [2.95, 0.72], [3.5, 1], [9.9, 1], [9.98, 0], [10.1, 1], [18.9, 1], [18.98, 0], [19.1, 1], [29.2, 1], [29.9, 0], [40, 0]]      // no fim fecha os olhos: June e Odell se afastam no escuro, ninguém some à vista
}
function cdClave(k, t) {
  var i = 0
  while (i < k.length - 2 && k[i + 1][0] < t) i++
  var f = cSua(k[i][0], k[i + 1][0], t), o = []
  for (var j = 1; j < k[0].length; j++) o.push(k[i][j] + (k[i + 1][j] - k[i][j]) * f)
  return o
}
// carrega aos poucos enquanto corre o prólogo
function cdCarga() {
  CDES.pasos = false; CDES.on = false; CDES.t0 = 0; CDES.real = null; CDES.sabe = false; CDES.filas = null; CDES.llego = 0
  if (CINEA.min) return
  cinePideLote('larkin'); ['still_0', 'still_1', 'still_2', 'still_3', 'still_4', 'still_5'].forEach(n => cinePideModelo(n)); ['june', 'abrigo'].forEach(id => cbPideGente('bus_' + id))
}
function cdEmpieza() {
  CDES.on = true; CDES.t0 = 0; CDES.llego = Date.now()
  if (CDES.textos == null) CDES.textos = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/five_thirty_textos.json')))
  cPara()
}
// se ainda falta carregar algo fica preto e o relógio não anda
function cdTempo() { return CDES.t0 == 0 ? 0 : cTempo() - CDES.t0 }
function cdPaso() {
  if (CDES.t0 == 0) { if (!CINEA.min && (!global.cineCarga(30) || !cdPisa())) return false; CDES.t0 = cTempo(); cbToca('five_thirty_1', false, true) }
  if (cdTempo() >= CDES.SE_VAN && !CDES.pasos) { CDES.pasos = true; cbToca('five_thirty_2', false, false) }
  return cdTempo() >= CDES.DUR
}
// já está parado em Larkin e com o lugar desenhado? Se em 8 segundos não chegou, usa o cenário
function cdPisa() {
  var r = CDES.real, p = Client.player
  if (r == null) return CDES.sabe || Date.now() - CDES.llego > 1500
  var dx = Number(p.getX()) - r.x, dz = Number(p.getZ()) - r.z
  if (dx * dx + dz * dz < 9 && Date.now() - r.desde > 2500 && Date.now() - CDES.llego > 700) return true
  if (Date.now() - CDES.llego > CDES.ESPERA * 1000) { console.warn('[Cine] Larkin no llegó a tiempo: va el decorado'); CDES.real = null; return true }
  return false
}
// câmera no mundo para este quadro: [x, y, z, giro, inclinação, campo de visão], ou null se não é a vez. A mesma conta de cineVP, passada para os eixos do jogo
function cdReal() {
  if (!CDES.on || CDES.real == null || CDES.t0 == 0 || CINEA.min || CINEA.sai > 0) return null
  var e = cdEstado(), O = CDES.O, r = CDES.real, a = r.g * CINE_RAD, s = Math.sin(a), c = Math.cos(a)
  var x = e.cam[0] - O[0], z = e.cam[2] - O[2], dx = e.mira[0] - e.cam[0], dy = e.mira[1] - e.cam[1], dz = e.mira[2] - e.cam[2], wx = -c * dx + s * dz, wz = -s * dx - c * dz
  return [r.x - c * x + s * z, r.y + e.cam[1] - O[1], r.z - s * x - c * z, Math.atan2(-wx, wz) / CINE_RAD, -Math.atan2(dy, Math.sqrt(dx * dx + dz * dz)) / CINE_RAD, CDES.FOV]
}
// a cena está desenhando as pessoas dela? historia_de_pie.js esconde as do mundo enquanto isto diz que sim. Ao fechar os olhos já não: abrem com as do mundo no lugar
function cdViva() { return global.CINE.activa === true && CDES.on && CINEA.sai == 0 && cdTempo() < CDES.SE_VAN }
global.cdMide = () => ({ real: CDES.real != null && cdViva(), sabe: CDES.sabe, t: cdTempo(), x: Math.round(Number(Client.player.getX())), z: Math.round(Number(Client.player.getZ())), g: CDES.real == null ? 0 : Math.round(CDES.real.g), filas: CDES.filas == null ? 0 : CDES.filas.length })
// quem espera, cada um na sua marca do chão. Ficam livres os lugares da June, do Odell e de quem acorda
function cdFilas() {
  if (CDES.filas != null && CDES.filasDe == CDES.real) return CDES.filas
  CDES.filasDe = CDES.real
  var F = CDES.FILAS, r = CDES.real
  if (r == null) r = { i: 15, j: 14, e: 1, fx: 1, fz: 0 }      // no cenário olha reto, sem virar para a torre
  var fx = r.fx, fz = r.fz, l = []
  F.X.forEach(x => F.Z.forEach(z => {
    var dx = x - r.i, dz = z - r.j, a = (-dx * fz + dz * fx) * r.e, b = -(dx * fx + dz * fz)
    if ((x == 15 && z == 14) || b > 1 || Math.pow(a, 2) + Math.pow(b + 1.55, 2) < 1.2 || Math.pow(a + 1.45, 2) + Math.pow(b + 2, 2) < 1) return
    var k = (x * 7 + z * 3) % 11
    l.push([a, b, (k - 5) * 1.4, 0.97 + 0.01 * (k % 7), k % 3, a * a + b * b])
  }))
  l.sort((p, q) => p[5] - q[5])
  CDES.filas = l.slice(0, F.MAX)
  return CDES.filas
}
function cdCam() {
  if (!CBUS.tarde) return CDES.CAM
  if (CDES.TARDE.CAM == null) CDES.TARDE.CAM = CDES.CAM.map(k => { var m = CDES.TARDE.MIRA[k[0]]; return m === undefined ? k : k.slice(0, 4).concat(m) })
  return CDES.TARDE.CAM
}
function cdEstado() {
  var t = cdTempo(), O = CDES.O, q = CBUS.quieta, k = cdCam(), i = 0
  // versão parada: a cabeça não se move, muda de lugar de uma vez
  if (q) { while (i < k.length - 1 && (k[i][0] + k[i + 1][0]) / 2 < t) i++; k = k[i].slice(1) } else k = cdClave(k, t)
  var r = q ? 0 : 1, e = { lote: 'larkin', cielo: true, fov: CDES.FOV, objetos: [], textos: [], fundido: 1, destello: 0.35, vineta: 0.55, grano: 0.035, lampara: CINEA.LAMPARA, halo: 0, niebla: 0.020, altn: 3.2, expo: 0.92, propio: 0, luna: 0, dia: 2, ambar: 0 }
  e.cam = [O[0] + k[0], O[1] + k[1] + 0.006 * r * Math.sin(t * 1.5), O[2] + k[2]]
  e.mira = [O[0] + k[3] + 0.012 * r * Math.sin(t * 0.9), O[1] + k[4] + 0.010 * r * Math.sin(t * 1.5 + 0.6), O[2] + k[5]]
  var fig = CDES.real != null && CDES.real.de > 0 ? [] : cdFilas()       // se o mundo já tem as suas pessoas de pé, as da cena sobram
  if (CDES.real != null) {
    e.real = true; e.cielo = false; e.niebla = 0
    e.sombras = (CBUS.tarde ? CDES.TARDE.GENTE : CDES.GENTE).map(p => [O[0] + p[1], 0.02, O[2] + p[2], 1.3]).concat(fig.map(p => [O[0] + p[0], 0.02, O[2] + p[1], 1.1]))
  }
  fig.forEach((p, n) => { e.objetos.push({ m: 'still_' + (p[4] + 3 * (n % 2)), p: [O[0] + p[0], 0, O[2] + p[1]], giro: p[2], esc: p[3], pose: { head: [-0.10, 0, 0.03 * Math.sin(n * 7), 0, 0, 0], torso: [-0.02, 0.05 * Math.sin(n * 3), 0.02 * Math.sin(t * 0.7 + n), 0, 0, 0] } }) })
  return e
}
function cdPinta(g, e, w, h) {
  if (CDES.t0 == 0) return
  cineEscena(g, e, cdTempo(), w, h)
  var RS = CineJ.RS, sh = global.CINE.cabina, vp = cineVP(e, w / h), O = CDES.O, t = cdTempo()
  RS.enableDepthTest(); RS.depthFunc(515)
  cineU(sh, 'Camara', e.cam[0], e.cam[1], e.cam[2], e.expo); cineU(sh, 'Paso', 0, 0, 0, 0); cineU(sh, 'Foco', 0, 0, 0, 0); cineU(sh, 'Modo', 5, t, 0, 0)
  RS.setShaderTexture(1, cineRL('textures/cine/omnibus_luz.png'))
  ;(CBUS.tarde ? CDES.TARDE.GENTE : CDES.GENTE).forEach(q => {
    var n = 'bus_' + q[0], m = CINED.malla[n], c = CINED.modelo[n + '_clips']
    if (m == null || !c) return
    cineU(sh, 'Anim', cbFila(c.clips[q[4]], t), 0, 1, 0)
    cbDibuja(n, new CineJ.M4().translation(O[0] + q[1], O[1], O[2] + q[2]).rotateY(q[3] * CINE_RAD), vp, sh)
  })
  CineJ.VB.unbind(); RS.disableDepthTest()
}
// pálpebras: duas faixas retas, de um em um pixel do Minecraft. abre: 0 fechado, 1 aberto
function cdParpado(g, W, H, abre) {
  var p = Math.max(1, Math.round(H / 60)), a = Math.ceil(H * 0.52 * (1 - abre) / p) * p
  if (abre < 0.998) { g.fill(0, 0, W, a, 0xFF000000 | 0); g.fill(0, H - a, W, H, 0xFF000000 | 0) }
}
// pulou o prólogo e ainda falta carregar: uma luz que pisca e duas palavras, para ninguém achar que travou
function cdAguarda(g, W, H) {
  var d = Date.now() - CDES.llego, u = Math.min(H / 360, W / 640), q = Math.round(4 * u), x = Math.round(W / 2), y = Math.round(H / 2 - 30 * u), a = cSua(600, 1000, d)
  if (a < 0.03) return
  g.fill(x - q, y - q, x + q, y + q, cAlfa(a * (Math.floor(d / 590) % 2 == 0 ? 1 : 0.25), 0xFFB54A)); cCentro(g, cLang('apocalypse.character.ui.wait'), 'mono', W, H / 2 - 5 * u, 1.3 * u, cAlfa(a, CINE_COR.negro))
}
function cdLetras(g) {
  var t = cdTempo(), W = Number(g.guiWidth()), H = Number(g.guiHeight())
  // a volta: olhos fechados, e se abrem já no mundo. Quem pula com os olhos abertos os fecha primeiro
  if (CINEA.sai > 0) { if (!CINEA.min && CDES.t0 != 0) cdParpado(g, W, H, Math.max(cdClave(CDES.OJOS, t)[0] * (1 - cSua(0, 0.18, CINEA.s)), cSua(0.5, 1.25, CINEA.s))); return }
  if (CINEA.min || CDES.t0 == 0) g.fill(0, 0, W, H, 0xFF000000 | 0)
  else cdParpado(g, W, H, cdClave(CDES.OJOS, t)[0])
  if (CDES.t0 == 0) { cdAguarda(g, W, H); return }
  cLetras(g, t, { peso: 1 }, CBUS.tarde ? CDES.textos.map(l => { var k = String(l[0]), i = k.lastIndexOf('.') + 1, n = CDES.TARDE.TEXTO[k.substring(i)]; return n === undefined ? l : [k.substring(0, i) + n].concat(l.slice(1)) }) : CDES.textos)
}
