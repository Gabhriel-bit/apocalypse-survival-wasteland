// Apocalypse Survival - Escolha de personagem no ônibus: desenho, ficha e teclas.
// Onde está a câmera e o que cada um faz: cine_omnibus_guion.js. Dados: assets/kubejs/cine/bus_personajes.json.
// Quem escolhe não sai do lugar no mundo: atrás da imagem o corpo continua parado e protegido pelo servidor.
// A / D, setas ou roda: trocar de assento. ENTER ou clique: escolher. ESC: sem caminhadas (mas é preciso escolher); outra vez, o menu do jogo.
// Escolhida a pessoa, os 3 pontos de extras se gastam numa segunda passagem com o mesmo aspecto (cbExtras). O servidor confere e grava
// tudo junto (server_scripts/cine_omnibus.js), e só quando ele responde o ônibus para. A mesma passagem serve ao Retraining Manual (CINE_BOLETO).

const CBUS = { de: -1, a: -1, t0: 0, gestos: {}, luz: undefined, elige: null, quieta: false, tarde: false, tomados: {}, datos: null, prestados: null, calidad: 1, lentos: 0, volvio: false, zonas: [], sale: 0, listo: 0, pro: false, items: {}, hecho: '', cola: -9, modo: 'novo', panel: false, extras: [], foco: 0, pide: null, aviso: '', vuelve: null }
const $CbusPausa = Java.loadClass('net.minecraft.client.gui.screens.PauseScreen')
const CBUS_COR = { papel: 0xF6D6CBAC, tinta: 0x26221E, medio: 0x463E34, gris: 0x685E4E, rojo: 0x8E281E, claro: 0xF2ECDC, raya: 0xFF968A70 }

const CINE_OMNIBUS = {
  nome: 'bus', DUR: 1e6, SALE: 1e9, FIM: 1.4, FOV: 60, VEL_SALTO: 1, fica: true, cursor: true, sinTope: true, negro: true, SETS: [], MODELOS: [], SEGS: [],
  carga: () => cbCarga(), curvas: (tl, s) => cbCurvas(tl, s), estado: t => cbEstado(t), pinta: (g, e, t, w, h) => cbPinta(g, e, w, h), letras: (g, t, c) => cbLetras(g, t, c),
  tecla: (k, baja) => { if (CBUS.pro) cpTecla(k, baja); else if (baja) cbTecla(k) }, clic: (x, y) => cbClic(x, y), rueda: d => cbVa(d > 0 ? -1 : 1), luego: null, minima: g => cbMinima(g), real: () => cdReal(), salto: () => cbSalto(), paso: t => cbPaso(t)
}
// O Retraining Manual abre a mesma passagem, sem a viagem: a pessoa, os extras e nada mais. O mundo segue atrás e ninguém o protege.
// Quem confere pontos, manual e espera é server_scripts/classes.js; ESC fecha sem gastar nada.
const CINE_BOLETO = Object.assign({}, CINE_OMNIBUS, { nome: 'boleto', solo: true, local: true, fica: false, negro: false, FIM: 0, luego: null, real: null, salto: null,
  carga: () => cbCargaManual(), curvas: (tl, s) => ({ k: 0, peso: 1, hud: 1, franjas: 0, oscuro: 0, mundo: 1, cena: 1, pausa: false }),
  tecla: (k, baja) => { if (baja) cbTecla(k) }, minima: g => cbFondoManual(g), paso: () => cbPasoManual() })
function cbEsManual() { return CINEA.c === CINE_BOLETO }
function cbDatos() { if (CBUS.datos == null) { CBUS.datos = {}; cineLee('bus_personajes').forEach(p => { CBUS.datos[p.id] = p }) } }
function cbCargaManual() {
  cbDatos()
  CBUS.a = CBUS.de = Math.max(0, BUSG.ids.indexOf(global.CLS_CLI.classe)); CBUS.t0 = 0; CBUS.listo = 0.001; CBUS.antes = undefined; CBUS.cola = -9; CBUS.gestos = {}; CBUS.zonas = []
  CBUS.quieta = true; CBUS.pro = false; CDES.on = false; CBUS.elige = null; CBUS.panel = false; CBUS.pide = null; CBUS.aviso = ''; CBUS.foco = 0; CBUS.vuelve = null
  CBUS.extras = global.CLS_CLI.extras.slice()
}
// chamado por classes.js quando o servidor aceita que o manual seja usado
function cbAbreManual() {
  if (global.CINE.activa || CINEA.pend != null || global.CLS_CLI.classe == '') return
  try { cAbre(0, 'boleto') } catch (e) { global.cineErro('boleto', e); cLimpa() }
}
// uma cena de verdade está para começar: a passagem sai da frente, sem gastar o manual
function cbPasoManual() {
  if (CINEA.pend != null) { var q = CINEA.pend; cFecha('corta'); CINEA.pend = q; return }
  if (CBUS.pide != null && Date.now() - CBUS.pide.t0 > 5000) CBUS.pide = null
}
// resposta do servidor: null = trocado, o manual já foi gasto
function cbRespondeManual(erro) {
  if (!global.CINE.activa || !cbEsManual() || CBUS.pide == null) return
  CBUS.pide = null
  if (erro != null) { CBUS.aviso = erro; return }
  cbToca('bus_sello', false, false); cFecha('vista')
}
// a foto de quem está na passagem, do lado livre
function cbFondoManual(g) { g.fill(0, 0, g.guiWidth(), g.guiHeight(), 0xC8101010 | 0) }
function cbFoto(g, l0, l1, H, izq) {
  var n = Math.floor(Math.min(l1 - l0 - 12, H - 112)), x = Math.round((l0 + l1 - n) / 2), y = 38
  if (n < 40) return
  g.fill(x - 3, y - 1, x + n + 6, y + n + 7, 0x80000000 | 0); g.fill(x - 4, y - 4, x + n + 4, y + n + 4, CBUS_COR.papel | 0)
  try { g.blit(cineRL('textures/cine/omnibus_quieto_' + CBUS.a + '.png'), x, y, n, n, izq ? 226 : 14, 8, 240, 240, 480, 270) } catch (e) { global.cineErro('foto', e) }
}
function cbCarga() {
  CBUS.de = -1; CBUS.a = -1; CBUS.t0 = 0; CBUS.gestos = {}; CBUS.luz = undefined; CBUS.elige = null; CBUS.zonas = []; CBUS.sale = 0; CBUS.listo = 0; CBUS.hecho = ''; CBUS.cola = -9; CBUS.pro = false; CBUS.suena = false; CBUS.oyo = 0; CBUS.antes = undefined; CBUS.lentos = 0; CBUS.volvio = false
  CBUS.panel = false; CBUS.pide = null; CBUS.aviso = ''; CINE_OMNIBUS.luego = null
  CBUS.quieta = global.CINE_QUIETA === true || CBUS.vuelve != null; CDES.on = false; CPRO.suelta = false
  cbDatos()
  if (CINEA.min) return
  cinePide('omnibus'); cinePide('omnibus_vidrio', true); cinePide('omnibus_cosas', true); cinePide('omnibus_polvo', true); cinePideTex('omnibus_cosas'); cinePideTex('omnibus_carteles'); cbPideCosas()
  BUSG.ids.concat(['odell']).forEach(id => cbPideGente('bus_' + id))
}
// uma pessoa: sobe uma vez; os dois ossos de cada ponto vão em UV2 e o peso na cor
function cbPideGente(n) {
  if (CINED.malla[n] !== undefined) return
  CINED.malla[n] = null
  cinePideTex(n); cinePideTex(n + '_anim')
  CINED.fila.push(function () {
    var d = cineLee(n), v = d.v, b = cineBuilder(v.length / 8), fuera = cbPrestados(n)
    for (var i = 0; i < v.length; i += 8) if (!fuera[v[i + 5]]) b.vertex(v[i] / 10000, v[i + 1] / 10000, v[i + 2] / 10000).color(v[i + 7] / 255, 1, 1, 1).uv(v[i + 3] / 8192, v[i + 4] / 8192).uv2(v[i + 5], v[i + 6]).endVertex()
    CINED.malla[n] = cineSube(b); CINED.modelo[n + '_clips'] = { huesos: [], clips: d.clips }
    return true
  })
}
// o que o pack já tem vai na mão com o modelo do pack; devolve quais ossos próprios já não são desenhados. Se algo falhar, fica a peça própria
function cbPrestados(n) {
  var fuera = {}, t = []
  if (CBUS.prestados == null) CBUS.prestados = cineLee('bus_prestados')
  ;(CBUS.prestados[n] || []).forEach(o => {
    try { var ps = cineDelPack(o); if (ps != null) { fuera[o.h] = true; ps.forEach(p => { t.push([p, o.h]) }) } } catch (e) { global.cineErro('objeto del pack ' + o.id, e) }
  })
  if (t.length == 0) return fuera
  var b = cineBuilder(t.length)
  t.forEach(q => { var p = q[0], c = p[5]; b.vertex(p[0], p[1], p[2]).color(1, ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255).uv(p[3], p[4]).uv2(q[1], q[1]).endVertex() })
  CINED.malla[n + '_pack'] = cineSube(b)
  console.info('[Cine] ' + n + ': ' + Object.keys(fuera).length + ' objetos del pack, ' + t.length / 4 + ' caras')
  return fuera
}
// malas, mochila, urso, jornal, rádio e xícara: o modelo do mod instalado, posto no lugar (bus_cosas.json). O que não existir não se desenha
function cbPideCosas() {
  if (CINED.malla.cosas_pack !== undefined) return
  CINED.malla.cosas_pack = null
  CINED.fila.push(function () {
    var t = [], n = 0
    cineLee('bus_cosas').forEach(o => { try { var ps = cineDelPack(o); if (ps != null) { n++; ps.forEach(p => { t.push([p, o.corre]) }) } } catch (e) { global.cineErro('objeto del pack ' + o.id, e) } })
    if (t.length == 0) return true
    var b = cineBuilder(t.length)
    t.forEach(q => { var p = q[0], c = p[5]; b.vertex(p[0], p[1], p[2]).color(q[1], ((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255).uv(p[3], p[4]).uv2(0, 0).endVertex() })
    CINED.malla.cosas_pack = cineSube(b)
    console.info('[Cine] omnibus: ' + n + ' cosas del pack, ' + t.length / 4 + ' caras')
    return true
  })
}
// PC fraco: se, com a janela na frente, a imagem não chega a 28 quadros por segundo durante dois segundos, passa à versão leve.
// Ao entrar, o mundo recém-aberto freia qualquer PC: aí espera oito segundos, a não ser que não chegue nem a 15. Aconteceu no jogo com uma placa forte.
// Se depois sobra potência, volta à máxima uma única vez, e só enquanto se anda de um assento a outro.
function cbMideCalidad() {
  var t = cbReloj(), f = Client.getFps()
  if (CINEA.debug != null || !Client.isWindowActive() || t < 3) { CBUS.lentos = 0; return }
  if (CBUS.calidad == 1) {
    CBUS.lentos = f >= 28 ? 0 : CBUS.lentos + (t < 15 && f >= 15 ? 1 : 4)
    if (CBUS.lentos >= 160) { CBUS.calidad = 0; CBUS.lentos = 0; console.info('[Cine] omnibus: version liviana') }
  } else if (!CBUS.volvio) {
    CBUS.lentos = f >= 55 ? CBUS.lentos + 1 : 0
    if (CBUS.lentos >= 60 && CBUS.a >= 0 && !cbLlego(t)) { CBUS.calidad = 1; CBUS.lentos = 0; CBUS.volvio = true; console.info('[Cine] omnibus: version maxima') }
  }
}
// a pessoa e o que ela tem na mão, com a mesma animação
function cbDibuja(n, m, vp, sh) {
  var p = CINED.malla[n + '_pack']
  CineJ.RS.setShaderTexture(0, cineRL('textures/cine/' + n + '.png')); CineJ.RS.setShaderTexture(2, cineRL('textures/cine/' + n + '_anim.png'))
  CINED.malla[n].bind(); CINED.malla[n].drawWithShader(m, vp, sh)
  if (p) { CineJ.RS.setShaderTexture(0, CINE_ATLAS); p.bind(); p.drawWithShader(m, vp, sh) }
}
// ---------- som: o motor roda sem fim; ao escolher entra a freada ----------
const $CineAtenua = Java.loadClass('net.minecraft.client.resources.sounds.SoundInstance$Attenuation')
// lado: -1 esquerda, 1 direita. Só os sons de um canal se movem; os estéreo ficam como são
function cbSom(n, gira, vol, tono, lado) { return new $CineSom(new CineJ.RL('kubejs', 'cine.' + n), $CineFonte.MASTER, vol, tono, Client.player.getRandom(), gira, 0, $CineAtenua.NONE, lado, 0, lado == 0 ? 0 : -Math.sqrt(1 - lado * lado), true) }
// por cima do motor. dura: segundos até cortar; 0 = termina sozinho e é curto; -1 = até sair do ônibus
function cbTocaOtro(n, vol, tono, lado, dura) {
  try {
    var s = cbSom(n, dura < 0, vol, tono, lado)
    if (dura != 0) CINEA.otros.push({ s: s, fin: dura < 0 ? -1 : cTempo() + dura })
    Client.getSoundManager().play(s)
  } catch (e) { global.cineErro('sonido', e) }
}
// uma vez por tick, com a hora da estrada: ao frear não passa ninguém mais, e o que já vinha passando termina de passar
function cbOidos(t) {
  var ya = cTempo(), van = CINEA.otros.filter(o => o.fin >= 0 && ya >= o.fin)
  if (van.length > 0) { CINEA.otros = CINEA.otros.filter(o => o.fin < 0 || ya < o.fin); van.forEach(o => { Client.getSoundManager().stop(o.s) }) }
  if (!CBUS.suena) return
  var de = CBUS.oyo; CBUS.oyo = t
  // parado ou sem shader não se vê a estrada: ficam o motor e a chuva. E depois de um tranco não soa tudo junto
  if (CBUS.elige != null || CBUS.quieta || CINEA.min || t - de > 0.6) return
  busSuena(de, t).forEach(q => { cbTocaOtro(q[1], q[2], q[3], q[4], q[5]) })
}
function cbToca(n, gira, fijo, vol) {
  try {
    var s = cbSom(n, gira, vol === undefined ? 1 : vol, 1, 0)
    if (fijo) CINEA.som = s                              // o que para ao fechar a cena
    Client.getSoundManager().play(s)
  } catch (e) { global.cineErro('sonido', e) }
}
function cbDice(g, k, i, f, t, W) {
  var a = cSua(i, i + 0.25, t) * (1 - cSua(f - 0.25, f, t))
  if (a > 0.03 && Client.options.showSubtitles().get()) cCentro(g, cLang('cine.seventh_night.thursday.' + k), 'texto', W, 10, 1.15, cAlfa(a, CINE_COR.sonido))
}

function cbFila(c, t) { var f = t * c.fps; return c.fila + (c.bucle ? f % (c.n - 1) : Math.min(Math.max(f, 0), c.n - 1)) }

// ---------- o que acontece ----------
function cbReloj() { return cTempo() - CBUS.listo }
function cbLlego(t) { return CBUS.a >= 0 && t - CBUS.t0 >= (CBUS.quieta || CBUS.de == CBUS.a ? 0 : busDura(CBUS.de, CBUS.a)) }
function cbIr(i, t) {
  if (CBUS.a >= 0 && CBUS.gestos[CBUS.a]) CBUS.gestos[CBUS.a].fin = t + (CBUS.quieta ? 0 : 0.2)
  CBUS.antes = { de: CBUS.de, a: CBUS.a, t0: CBUS.t0 }      // para soltar sem salto uma olhada pela janela
  CBUS.de = CBUS.a; CBUS.a = i; CBUS.t0 = t; CBUS.hecho = ''
}
function cbVa(d) {
  if (CBUS.elige != null || CBUS.listo == 0 || CBUS.panel) return
  var t = cbReloj(), n = (Math.max(0, CBUS.a) + (CBUS.a < 0 ? 0 : d) + 9) % 9
  if (cbEsManual()) while (!cbPuede(BUSG.ids[n])) n = (n + d + 9) % 9        // no manual só as classes que existem
  // se ainda está andando, o pedido fica anotado e é cumprido ao chegar
  if (CBUS.a >= 0 && !cbLlego(t)) CBUS.cola = d; else cbIr(n, t)
}
// a pessoa é a classe. As que ainda não têm aparecem, mas não podem ser escolhidas (bus_personajes.json)
function cbPuede(id) { return CBUS.datos[id].clase === true }
function cbElige() {
  if (CBUS.elige != null || CBUS.panel || CBUS.a < 0 || !cbLlego(cbReloj()) || !cbPuede(BUSG.ids[CBUS.a])) return
  if (CBUS.modo == 'ver' && !cbEsManual()) { cbBaja(); return }        // já tem classe e olha de novo com o comando: não há nada para gastar
  CBUS.panel = true; CBUS.aviso = ''; cbToca('bus_hoja', false, false)
}
// ---------- os 3 pontos ----------
// no manual voltam todos, também os comprados, e não é preciso gastá-los
function cbTotal() { return global.CLASSES.PONTOS + (cbEsManual() ? global.CLS_CLI.comprados : 0) }
function cbSobra() { return cbTotal() - global.CLASSES.custo(CBUS.extras) }
function cbMarca(n) {
  if (CBUS.pide != null) return
  var e = global.CLASSES.EXTRAS[n], i = CBUS.extras.indexOf(e.id)
  CBUS.foco = n; CBUS.aviso = ''
  if (i >= 0) CBUS.extras.splice(i, 1); else if (e.custo <= cbSobra()) CBUS.extras.push(e.id); else return
  cbToca('bus_hoja', false, false)
}
function cbMueve(dx, dy) {
  var n = global.CLASSES.EXTRAS.length, c = CBUS.foco % 3, f = Math.floor(CBUS.foco / 3), F = Math.ceil(n / 3)
  CBUS.foco = Math.min(n - 1, ((f + dy + F) % F) * 3 + (c + dx + 3) % 3)
}
function cbVuelve() { if (CBUS.pide == null) { CBUS.panel = false; CBUS.aviso = '' } }
// o pedido vai inteiro. Se a resposta não chega, repete a cada 3 segundos: o servidor não grava duas vezes
function cbPide() {
  if (CBUS.elige != null || !CBUS.panel || CBUS.pide != null) return
  if (cbEsManual()) {
    CBUS.aviso = ''; CBUS.pide = { i: BUSG.ids[CBUS.a], t0: Date.now() }
    Client.player.sendData(global.CLASSES.CANAL, { a: 'escolher', classe: CBUS.pide.i, extras: CBUS.extras.join(',') })
    return
  }
  if (cbSobra() != 0) return
  CBUS.aviso = ''; CBUS.pide = { i: BUSG.ids[CBUS.a], t0: 0 }
  cbInsiste()
}
function cbInsiste() {
  if (CBUS.pide == null || Date.now() - CBUS.pide.t0 < 3000) return
  CBUS.pide.t0 = Date.now()
  Client.player.sendData(global.CINE.CANAL, { a: 'elige', i: CBUS.pide.i, x: CBUS.extras.join(',') })
}
// gravado: o ônibus freia
function cbBaja() {
  if (CBUS.elige != null) return
  CBUS.panel = false; CBUS.pide = null; CBUS.vuelve = null
  CBUS.elige = { i: CBUS.a, t0: cbReloj() }
  cParaPrincipal(); cbToca('bus_sello', false, false); cbToca('bus_2', false, true)      // a chuva segue até o prólogo
}
// sem limite de tempo para escolher tem de haver como sair do mundo: ao fechar o menu o ônibus volta, já sentado no mesmo lugar
function cbMenu() {
  if (CBUS.elige != null || CBUS.pide != null) return
  CBUS.vuelve = { a: Math.max(0, CBUS.a) }
  cFecha('corta'); Client.setScreen(new $CbusPausa(true))
}
function cbTecla(k) {
  if (CBUS.panel) {
    if (k == 65 || k == 263) cbMueve(-1, 0); else if (k == 68 || k == 262) cbMueve(1, 0)
    else if (k == 87 || k == 265) cbMueve(0, -1); else if (k == 83 || k == 264) cbMueve(0, 1)
    else if (k == 32) cbMarca(CBUS.foco)
    else if (k == 257 || k == 335) cbPide()
    else if (k == 256) cbVuelve()
    return
  }
  if (k == 65 || k == 263) cbVa(-1)
  else if (k == 68 || k == 262) cbVa(1)
  else if (k == 257 || k == 335) cbElige()
  else if (k == 256) { if (cbEsManual()) cFecha('corta'); else if (!CBUS.quieta) CBUS.quieta = true; else cbMenu() }
}
function cbClic(x, y) { x /= CBUS.z || 1; y /= CBUS.z || 1; CBUS.zonas.forEach(z => { if (x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h) z.fn() }) }
// uma vez por tick
function cbPaso() {
  if (CINEA.min) { if (CBUS.listo == 0) CBUS.listo = cTempo(); CBUS.quieta = true }
  if (!CINEA.min && CINEA.listo && CBUS.listo == 0) CBUS.listo = cTempo()
  if (CBUS.listo == 0) return
  if (CBUS.pro) {
    if (CINEA.sai > 0) return
    if (CDES.on) { if (cdPaso()) CINEA.sai = Date.now() } else { if (!CINEA.min) global.cineCarga(8); if (cpPaso()) cdEmpieza() }
    return
  }
  cbMideCalidad(); cbInsiste()
  var t = cbReloj()
  if (!CBUS.suena && global.CINE.muda) {        // antes de o mundo ficar em pausa: o motor pararia junto
    CBUS.suena = true; CBUS.oyo = t; cbToca('bus_1', true, true, BUSO.MOTOR)
    BUSO.LLUVIA.forEach(q => { cbTocaOtro(q[0], q[1], q[2], q[3], -1) })
  }
  cbOidos(t)
  if (CBUS.a < 0 && t > (CBUS.quieta ? 0 : 2.6)) cbIr(CBUS.vuelve != null ? CBUS.vuelve.a : 0, t)
  if (CBUS.salta > 0 && cbLlego(t)) { var n = (CBUS.a + CBUS.salta) % 9; CBUS.salta = 0; cbIr(n, t); return }
  if (CBUS.cola > -9 && cbLlego(t)) { var d = CBUS.cola; CBUS.cola = -9; cbVa(d); return }
  if (CBUS.a >= 0 && t - CBUS.t0 > (CBUS.quieta ? 0 : busDura(CBUS.de, CBUS.a) - 0.15) && (!CBUS.gestos[CBUS.a] || CBUS.gestos[CBUS.a].fin !== undefined)) {
    CBUS.gestos[CBUS.a] = { t0: t }
    cbToca('bus_hoja', false, false)
    if (BUSG.ids[CBUS.a] == 'electrician' && CBUS.luz === undefined) CBUS.luz = t + 0.86
  }
  if (CBUS.elige != null && !CINEA.min && CBUS.modo != 'viejo') { cpCarga(); global.cineCarga(3) }      // o painel do prólogo, enquanto desce
  if (CBUS.elige != null && CINEA.sai == 0 && t - CBUS.elige.t0 > (CBUS.quieta ? 0.6 : BUSB.FIN)) {
    if (CBUS.modo == 'viejo') CINEA.sai = Date.now()          // já jogava neste mundo: volta para onde estava
    else { CBUS.pro = true; CINE_OMNIBUS.luego = 'cine.seventh_night.five_thirty.waiting'; cpEmpieza() }
  }
}
// segurar ESPAÇO no prólogo leva ao despertar; no despertar, ao controle
function cbSalto() { if (!CBUS.pro || CDES.on) return false; CPRO.suelta = true; CINEA.tecla = 0; cdEmpieza(); return true }
function cbCurvas(tl, s) {
  var q = 1 - cSua(0.1, 1.3, s)
  return { k: s < 1.35 ? 1 : 0, cam: 0, peso: q > 0.98 ? 1 : 0, hud: 0, franjas: 0, oscuro: q, mundo: cSua(0.3, 1.3, s), cena: 1, pausa: s < 0.1 }
}
function cbEstado() {
  if (CDES.on) return cdEstado()
  if (CBUS.pro && cpVe()) return cpEstado()
  var t = CBUS.listo == 0 ? 0 : cbReloj(), g = {}
  Object.keys(CBUS.gestos).forEach(i => { g[i] = CBUS.gestos[i] })
  var e = global.busEstado({ t: t, de: CBUS.de, a: CBUS.a, t0: CBUS.t0, antes: CBUS.antes, gestos: g, aire: 1, sujetaLuz: CBUS.luz, calidad: CBUS.calidad, quieta: CBUS.quieta && CBUS.a >= 0, elige: CBUS.elige == null || CBUS.quieta ? undefined : CBUS.elige })
  e.fundido *= cSua(0, 0.9, t) * (CBUS.quieta && CBUS.elige != null ? 1 - cSua(0, 0.5, t - CBUS.elige.t0) : 1)
  return e
}

// ---------- a imagem ----------
// versão parada para quem não consegue ver a cena (sem shaders, erro ao carregar ou ao desenhar): uma imagem do assento em que está
function cbMinima(g) {
  var W = Number(g.guiWidth()), H = Number(g.guiHeight())
  g.fill(0, 0, W, H, 0xFF000000 | 0)
  if (CBUS.pro || CINEA.sai > 0 || CBUS.a < 0 || CBUS.elige != null) return
  var w = Math.ceil(Math.max(W, H * 16 / 9)), h = Math.ceil(w * 9 / 16)
  try { g.blit(cineRL('textures/cine/omnibus_quieto_' + CBUS.a + '.png'), Math.round((W - w) / 2), Math.round((H - h) / 2), w, h, 0, 0, 480, 270, 480, 270) } catch (e) { global.cineErro('version quieta', e) }
}
function cbPinta(g, e, w, h) {
  // versão parada: a imagem é feita uma vez por assento e reaproveitada; o custo por quadro fica em quase nada
  if (CBUS.pro) { if (CDES.on) cdPinta(g, e, w, h); else if (e.set == 'panel') cineEscena(g, e, cpTempo(), w, h); return }
  var clave = CBUS.quieta && CBUS.a >= 0 ? CBUS.a + ':' + w + 'x' + h + ':' + (CBUS.gestos[CBUS.a] && cbReloj() - CBUS.gestos[CBUS.a].t0 > BUSG.GESTO ? 1 : 0) : ''
  if (clave != '' && clave == CBUS.hecho && CINED.rt != null) return
  CBUS.hecho = clave
  var RS = CineJ.RS, sh = global.CINE.cabina, esc = CBUS.calidad == 0 ? 1 : CINED.escala, RT = cineAlvo('rt', w * esc, h * esc, true), vp = cineVP(e, w / h), id = new CineJ.M4(), luz = e.lectura, tub = e.tubos, tex = (i, n) => RS.setShaderTexture(i, cineRL('textures/cine/' + n + '.png'))
  RT.setClearColor(0, 0, 0, 0); RT.clear(false); RT.bindWrite(true)
  cineU(sh, 'Camara', e.cam[0], e.cam[1], e.cam[2], e.expo)
  cineU(sh, 'Paso', e.paso[0], e.paso[1], e.paso[2], e.paso[3]); cineU(sh, 'Foco', e.foco[0], e.foco[1], e.foco[2], e.foco[3])
  cineU(sh, 'Vida', e.vida[0], e.vida[1], e.vida[2], e.vida[3]); cineU(sh, 'Auto', e.auto[0], e.auto[1], e.auto[2], e.auto[3]); cineU(sh, 'Fuera', e.fuera[0], e.fuera[1], e.fuera[2], e.fuera[3])
  tex(0, 'omnibus'); tex(1, 'omnibus_luz'); tex(2, 'omnibus_carteles')
  RS.disableDepthTest(); RS.depthMask(false); cineU(sh, 'Modo', 2, e.ruta, luz, tub)
  cineCubo().bind(); CINED.cubo.drawWithShader(new CineJ.M4().translation(e.cam[0], e.cam[1], e.cam[2]), vp, sh)
  RS.depthMask(true); RS.enableDepthTest(); RS.depthFunc(515)
  cineU(sh, 'Modo', 0, e.ruta, luz, tub); CINED.malla.omnibus.bind(); CINED.malla.omnibus.drawWithShader(id, vp, sh)
  cineU(sh, 'Modo', 1, e.ruta, luz, tub)
  e.gente.forEach(q => {
    var n = 'bus_' + q.id, m = CINED.malla[n], c = CINED.modelo[n + '_clips']
    if (m == null || !c) return
    c = c.clips
    cineU(sh, 'Anim', cbFila(c[q.clip], q.t), q.desde ? cbFila(c[q.desde[0]], q.desde[1]) : 0, q.mezcla === undefined ? 1 : q.mezcla, q.inclina || 0)
    cineU(sh, 'Cabe', q.cabe[0], q.cabe[1], q.cabe[2], q.cabe[3])
    cbDibuja(n, new CineJ.M4().translation(q.p[0], q.p[1], q.p[2]).rotateY(q.giro * CINE_RAD), vp, sh)
  })
  // o que está solto: papéis, correias e os objetos do pack
  cineU(sh, 'Modo', 8, e.ruta, luz, tub); cineU(sh, 'Anim', 0, e.cuelga[1], 1, e.cuelga[0])
  tex(0, 'omnibus_cosas'); CINED.malla.omnibus_cosas.bind(); CINED.malla.omnibus_cosas.drawWithShader(id, vp, sh)
  if (CINED.malla.cosas_pack) { RS.setShaderTexture(0, CINE_ATLAS); CINED.malla.cosas_pack.bind(); CINED.malla.cosas_pack.drawWithShader(id, vp, sh) }
  if (e.vida[1] > 0.5) {      // poeira na luz: soma por cima do que já está
    cineU(sh, 'Modo', 7, e.ruta, luz, tub)
    cineMezcla(() => { RS.depthMask(false); CineJ.GL30.glBlendFuncSeparate(1, 1, 0, 1); CINED.malla.omnibus_polvo.bind(); CINED.malla.omnibus_polvo.drawWithShader(id, vp, sh); RS.depthMask(true) })
  }
  cineU(sh, 'Modo', 4, e.ruta, luz, tub)
  cineMezcla(() => { CINED.malla.omnibus_vidrio.bind(); CINED.malla.omnibus_vidrio.drawWithShader(id, vp, sh) })
  CineJ.VB.unbind(); RS.disableDepthTest()
}

// ---------- a ficha: uma passagem da Route 9. Medidas em pixels de interface ----------
function cbT(k) { return cLang('apocalypse.character.' + k) }
function cbTxt(g, s, f, x, y, tam, cor, a, lado) {
  var c = cTxt(s, f), e = tam / 11, w = cineLargo(c) * e
  cLinha(g, c, lado == 'd' ? x - w : lado == 'c' ? x - w / 2 : x, y, e, cAlfa(a, cor), false)
  return w
}
function cbParte(s, f, tam, w) {
  var o = [''], e = tam / 11
  s.split(' ').forEach(a => { var b = (o[o.length - 1] + ' ' + a).trim(); if (cineLargo(cTxt(b, f)) * e <= w) o[o.length - 1] = b; else o.push(a) })
  return o
}
function cbItems(id) {
  if (CBUS.items[id]) return CBUS.items[id]
  // as cinco classes de classes.js saem dos dados delas; as outras, de bus_personajes.json
  var k = global.CLASSES && global.CLASSES.classe(id) ? global.CLASSES.classe(id).kit : CBUS.datos[id].kit
  // o que este pack não tem não deixa um buraco na ficha
  CBUS.items[id] = k.map(q => { var s = Item.of(q[0], q[1]); return q.length > 2 ? s.withNBT(q[2]) : s }).filter(s => !s.isEmpty())
  return CBUS.items[id]
}
function cbBoton(g, x, y, w, tecla, s, rojo, fn) {
  var m = CBUS.mx >= x && CBUS.mx < x + w && CBUS.my >= y && CBUS.my < y + 18
  g.fill(x - 1, y - 1, x + w + 1, y + 19, m ? 0xFFD6CBAC | 0 : 0xFF000000 | 0); g.fill(x, y, x + w, y + 18, rojo ? 0xF08E281E | 0 : 0xF0181614 | 0)
  cbTxt(g, tecla, 'mono', x + 7, y + 5, 8, rojo ? 0xE4BE96 : 0x968C78, 1); cbTxt(g, s, 'texto', x + w - 7, y + 4, 9.6, CBUS_COR.claro, 1, 'd')
  CBUS.zonas.push({ x: x, y: y, w: w, h: 18, fn: fn })
}
// medidas de uma tela de 276 de altura, seja qual for a escala de interface: em 1080p a letra pequena fica com 34 pixels
const CBUS_ALTO = 276
function cbEscala(W, H) { return Math.min(H / CBUS_ALTO, W / 440) }
function cbLetras(g, t0, c) {
  if (CBUS.pro) { CBUS.zonas = []; if (CDES.on) cdLetras(g); else cpLetras(g); return }
  var W0 = Number(g.guiWidth()), H0 = Number(g.guiHeight()), z = cbEscala(W0, H0), p = g.pose()
  CBUS.mx = CINEA.mx / z; CBUS.my = CINEA.my / z; CBUS.z = z
  p.pushPose(); p.scale(z, z, 1)
  try { cbInterfaz(g, W0 / z, H0 / z) } finally { p.popPose() }
}
function cbInterfaz(g, W, H) {
  var t = CBUS.listo == 0 ? 0 : cbReloj(), man = cbEsManual()
  CBUS.zonas = []
  if (man) {} else if (CBUS.elige != null && !CBUS.quieta) cbDice(g, 's_brakes', 2.9, 5.6, t - CBUS.elige.t0, W)
  else if (CBUS.elige == null) cbDice(g, 's_engine', 0.6, 3.4, t, W)
  if (CBUS.listo == 0 || (CBUS.a < 0 && t < 2.6)) { var al = CBUS.listo == 0 ? 1 : 1 - cSua(1.8, 2.5, t); if (al > 0.03) cbTxt(g, cbT('ui.line'), 'mono', W / 2, H - 40, 11, 0xE6DCC4, al, 'c'); return }
  if (CBUS.a < 0) return
  var i = CBUS.a, id = BUSG.ids[i], ge = CBUS.gestos[i], a = ge && ge.fin === undefined ? cSua(0.35, 0.8, t - ge.t0) : 0
  if (CBUS.elige != null) a *= 1 - cSua(0, 0.35, t - CBUS.elige.t0)
  if (CBUS.quieta && CBUS.elige == null) a = 1
  if (CINEA.sai > 0 || a < 0.03) return
  if (CBUS.panel) { cbExtras(g, W, H); return }
  var p = CBUS.datos[id], C = CBUS_COR, an = 186, mar = 12, izq = i % 2 == 0, pas = cbParte(cbT(id + '.past'), 'texto', 9.4, an - 2 * mar), it = man ? [] : cbItems(id), nota = man ? cbParte(cbTS('Retraining gives no items'), 'texto', 9.4, an - 2 * mar) : cbPuede(id) ? [] : cbParte(cbT('ui.no_class_why'), 'texto', 9.4, an - 2 * mar), puede = cbPuede(id), al = 22 + 22 + 16 + pas.length * 12 + 8 + 42 + 8 + 14 + (it.length > 0 ? 29 : 0) + nota.length * 12 + 6
  var x0 = izq ? 16 : W - 16 - an, y0 = Math.round(Math.max(8, (H - 40 - al) / 2)), x = x0 + mar, y = y0 + 22, f = (x1, y1, x2, y2, cor) => g.fill(Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2), cAlfa(a * ((cor >>> 24) || 255) / 255, cor & 0xFFFFFF))
  f(x0 + 2, y0 + 3, x0 + an + 3, y0 + al + 3, 0x80000000); f(x0, y0, x0 + an, y0 + al, C.papel); f(x0, y0, x0 + an, y0 + 15, 0xF6000000 + C.rojo)
  var k
  for (k = 1; k < al / 5 - 1; k++) f(izq ? x0 + an : x0 - 1, y0 + k * 5, izq ? x0 + an + 1 : x0, y0 + k * 5 + 3, C.papel)       // borda picotada
  for (k = 0; k < 46; k++) { var bx = busAzar(i * 60 + k) * (an - 5), by = 17 + busAzar(i * 60 + k + 0.5) * (al - 19); f(x0 + bx, y0 + by, x0 + bx + 1 + busAzar(k) * 4, y0 + by + 1, k % 2 ? 0x30A89A78 : 0x30F0E8D0) }
  cbTxt(g, cbT('ui.line'), 'mono', x, y0 + 3.5, 8, 0xECE2C8, a)
  cbTxt(g, cbT(id + '.name'), 'texto', x, y, 17, C.tinta, a)
  var tom = man ? null : CBUS.tomados[id]
  if (tom) { cbTxt(g, cbT('ui.taken').replace('%s', tom), 'texto', x0 + an - mar, y0 + 18, 8.4, C.rojo, a, 'd'); cbTxt(g, cbT('ui.repeat'), 'texto', x0 + an - mar, y0 + 28, 8.4, C.gris, a, 'd') }
  y += 21
  cbTxt(g, puede ? cbT('ui.class').replace('%s', cbT('class.' + id)) : cbT('ui.no_class'), 'texto', x, y, 10.4, puede ? C.rojo : C.gris, a); y += 18
  pas.forEach(s => { cbTxt(g, s, 'texto', x, y, 9.4, C.medio, a); y += 12 })
  y += 4; f(x, y, x0 + an - mar, y + 1, C.raya); y += 5
  for (k = 1; k < 4; k++) { f(x, y + 3, x + 4, y + 7, 0xFF000000 + C.rojo); cbTxt(g, cbT(id + '.bonus' + k), 'texto', x + 9, y, 10.4, C.tinta, a); y += 14 }
  y += 3; f(x, y, x0 + an - mar, y + 1, C.raya); y += 5
  cbTxt(g, p.oficio ? cbT('ui.trade').replace('%s', cbT('trade.' + p.oficio)) : cbT('ui.no_trade'), 'texto', x, y, 10.4, C.tinta, a); y += 15
  if (it.length > 0) {
    cbTxt(g, cbT('ui.carries').toUpperCase(), 'mono', x, y, 8, C.gris, a); y += 10
    if (a > 0.9) it.forEach((s, n) => { g.renderFakeItem(s, x + n * 20, y); g.renderItemDecorations(Client.font, s, x + n * 20, y) }); y += 19      // a nota vai debaixo dos ícones, não em cima
  }
  nota.forEach(s => { cbTxt(g, s, 'texto', x, y, 9.4, C.gris, a); y += 12 })
  // título, atalho e frase do lado livre
  var l0 = izq ? x0 + an + 10 : 16, l1 = izq ? W - 16 : x0 - 10, lado = izq ? 'd' : 'i', bx1 = izq ? l1 : l0, fr = cbParte(man ? cbTS('All your points come back, bought ones too. You can keep your class and change only the extras.') : cbT(id + '.says'), 'texto', man ? 9.4 : 11, l1 - l0 - 14), ft = man ? 9.4 : 11
  if (man) cbFoto(g, l0, l1, H, izq)
  cbTxt(g, cbT(man ? 'ui.retrain' : 'ui.title'), 'texto', bx1, 9, 11, 0xECE2C8, a, lado); cbTxt(g, 'ESC  ' + cbT(man ? 'ui.cancel' : CBUS.quieta ? 'ui.menu' : 'ui.skip'), 'mono', bx1, 23, 8, 0xBAB09A, a, lado)
  // faixa escura atrás da frase: sobre roupa clara não dava para ler
  var fw = 0; fr.forEach(s => { fw = Math.max(fw, cineLargo(cTxt(s, 'texto')) * ft / 11) })
  if (fw > 0) f((l0 + l1 - fw) / 2 - 7, H - 53 - 13 * (fr.length - 1), (l0 + l1 + fw) / 2 + 7, H - 37, 0xB0100E0C)
  fr.forEach((s, n) => cbTxt(g, s, 'texto', (l0 + l1) / 2, H - 50 - 13 * (fr.length - 1 - n), ft, C.claro, a, 'c'))
  if (CBUS.elige != null) return
  var B = [['A', cbT('ui.prev'), false, () => cbVa(-1)], ['ENTER', cbT(puede ? CBUS.modo == 'ver' && !man ? 'ui.confirm' : 'ui.choose' : 'ui.no_class'), puede, () => cbElige()], ['D', cbT('ui.next'), false, () => cbVa(1)]], ws = B.map(b => Math.round(Math.max(66, cineLargo(cTxt(b[0], 'mono')) * 8 / 11 + cineLargo(cTxt(b[1], 'texto')) * 9.6 / 11 + 24))), bx0 = Math.round((W - ws[0] - ws[1] - ws[2] - 12) / 2)
  B.forEach((b, n) => { cbBoton(g, bx0, H - 30, ws[n], b[0], b[1], b[2], b[3]); bx0 += ws[n] + 6 })
}
// a segunda passagem: 15 extras em três colunas e os pontos que faltam gastar. Nomes e descrições: os de classes.js, já traduzidos
function cbTS(s) { return global.TS ? String(global.TS(s)) : String(s) }
const CBUS_EX = { an: 404, celda: 24, alto: 226 }
function cbExtras(g, W, H) {
  var man = cbEsManual(), C = CBUS_COR, D = global.CLASSES, an = CBUS_EX.an, mar = 12, x0 = Math.round((W - an) / 2), y0 = Math.round(Math.max(6, (H - 38 - CBUS_EX.alto) / 2)), x = x0 + mar, y = y0 + 20, id = BUSG.ids[CBUS.a], k, sobra = cbSobra()
  g.fill(x0 + 2, y0 + 3, x0 + an + 3, y0 + CBUS_EX.alto + 3, 0x80000000 | 0); g.fill(x0, y0, x0 + an, y0 + CBUS_EX.alto, C.papel | 0); g.fill(x0, y0, x0 + an, y0 + 15, (0xF6000000 + C.rojo) | 0)
  for (k = 1; k < CBUS_EX.alto / 5 - 1; k++) { g.fill(x0 + an, y0 + k * 5, x0 + an + 1, y0 + k * 5 + 3, C.papel | 0); g.fill(x0 - 1, y0 + k * 5, x0, y0 + k * 5 + 3, C.papel | 0) }
  cbTxt(g, cbT('ui.line'), 'mono', x, y0 + 3.5, 8, 0xECE2C8, 1); cbTxt(g, cbT('ui.class').replace('%s', cbT('class.' + id)), 'texto', x0 + an - mar, y0 + 3, 9.4, 0xECE2C8, 1, 'd')
  cbTxt(g, cbT('ui.extras'), 'texto', x, y, 14, C.tinta, 1); cbTxt(g, cbTS('Points left: ' + sobra + ' of ' + cbTotal()), 'texto', x0 + an - mar, y + 3, 10.4, sobra > 0 ? C.rojo : C.medio, 1, 'd'); y += 21
  var cw = Math.floor((an - 2 * mar - 8) / 3)
  D.EXTRAS.forEach((e, n) => {
    var cx = x + (n % 3) * (cw + 4), cy = y + Math.floor(n / 3) * (CBUS_EX.celda + 3), eu = CBUS.extras.indexOf(e.id) >= 0, pode = eu || e.custo <= sobra
    if ((CBUS.mx != CBUS.mx0 || CBUS.my != CBUS.my0) && CBUS.mx >= cx && CBUS.mx < cx + cw && CBUS.my >= cy && CBUS.my < cy + CBUS_EX.celda) CBUS.foco = n       // o mouse só manda quando se move
    var foco = CBUS.foco == n
    g.fill(cx - 1, cy - 1, cx + cw + 1, cy + CBUS_EX.celda + 1, foco ? 0xFF26221E | 0 : 0x60968A70 | 0); g.fill(cx, cy, cx + cw, cy + CBUS_EX.celda, eu ? 0xFF8E281E | 0 : foco ? 0xFFECE2C8 | 0 : 0xFFDDD3B6 | 0)
    if (typeof ccSelo == 'function') { g.fill(cx + 4, cy + 4, cx + 20, cy + 20, 0xFF26221E | 0); ccSelo(g, n, eu ? 1 : pode ? 0 : 2, cx + 5, cy + 5) }
    cbTxt(g, cbTS(e.nome), 'texto', cx + 25, cy + 3, 9.4, eu ? C.claro : pode ? C.tinta : 0x958B76, 1)
    cbTxt(g, cbT(e.custo == 1 ? 'ui.point' : 'ui.points').replace('%s', String(e.custo)), 'texto', cx + 25, cy + 13, 8.4, eu ? 0xE4BE96 : pode ? C.gris : 0x958B76, 1)
    for (k = 0; k < e.custo; k++) { g.fill(cx + cw - 9 - 7 * k, cy + 15, cx + cw - 4 - 7 * k, cy + 20, eu ? 0xFFF2ECDC | 0 : pode ? 0xFF8E281E | 0 : 0xFFB0A68C | 0) }
    CBUS.zonas.push({ x: cx, y: cy, w: cw, h: CBUS_EX.celda, fn: () => cbMarca(n) })
  })
  CBUS.mx0 = CBUS.mx; CBUS.my0 = CBUS.my
  y += 5 * (CBUS_EX.celda + 3) + 2; g.fill(x, y, x0 + an - mar, y + 1, C.raya | 0); y += 5
  var sel = D.EXTRAS[CBUS.foco], dice = CBUS.aviso != '' ? cbTS(CBUS.aviso) : cbTS(sel.texto)
  cbParte(dice, 'texto', 10, an - 2 * mar).slice(0, 2).forEach(s => { cbTxt(g, s, 'texto', x, y, 10, CBUS.aviso != '' ? C.rojo : C.tinta, 1); y += 12 })
  if (man || sobra > 0 || CBUS.pide != null) cbTxt(g, man && CBUS.pide == null ? cbTS('Uses 1 Retraining Manual. You can retrain again after 3 in-game days.') : cbT(CBUS.pide != null ? 'ui.wait' : 'ui.spend').replace('%s', String(D.PONTOS)), 'texto', x, y0 + CBUS_EX.alto - 14, 8.4, C.gris, 1)
  var B = [['ESC', man ? cbTS('Back') : cbT('ui.back'), false, () => cbVuelve()], [cbT('ui.space'), cbT('ui.mark'), false, () => cbMarca(CBUS.foco)], ['ENTER', man ? cbTS('Confirm') : cbT('ui.confirm'), (man || sobra == 0) && CBUS.pide == null, () => cbPide()]], ws = B.map(b => Math.round(Math.max(66, cineLargo(cTxt(b[0], 'mono')) * 8 / 11 + cineLargo(cTxt(b[1], 'texto')) * 9.6 / 11 + 24))), bx0 = Math.round((W - ws[0] - ws[1] - ws[2] - 12) / 2)
  B.forEach((b, n) => { cbBoton(g, bx0, H - 28, ws[n], b[0], b[1], b[2], b[3]); bx0 += ws[n] + 6 })
}

NetworkEvents.dataReceived(global.CINE.CANAL, event => {
  var d = event.data, a = String(d.getString('a')), n = k => Number(d.getDouble(k))
  if (a == 'tomados') {
    CBUS.tomados = JSON.parse(String(d.getString('l')))
    var m = String(d.getString('m')); if (m != '') CBUS.modo = m
  } else if (a == 'elegido') {
    if (CBUS.pide == null || !global.CINE.activa) return
    var no = String(d.getString('no'))
    if (no == '') cbBaja(); else { CBUS.pide = null; CBUS.aviso = no }
  }
  else if (a == 'abre') global.cineTarde(String(d.getString('v')) == 'tarde')
  else if (a == 'larkin' && CDES.t0 == 0) {
    CDES.sabe = true
    if (n('no') == 0) CDES.real = { x: n('x'), y: n('y'), z: n('z'), g: n('g'), e: n('e'), i: n('i'), j: n('j'), fx: n('fx'), fz: n('fz'), de: n('de'), desde: Date.now() }
  }
})
// outro mundo: nada do anterior
ClientEvents.loggedOut(event => { CBUS.vuelve = null; CBUS.extras = []; CBUS.foco = 0; CBUS.modo = 'novo'; CBUS.tomados = {} })
global.cineTarde = v => { CBUS.tarde = v }
// para os vídeos: vai direto a outro assento, contando a partir do atual
global.cbSalta = d => { CBUS.salta = (CBUS.salta || 0) + d }
global.cbDato = () => CBUS        // só para os roteiros de prova
global.cbMide = () => ({ a: CBUS.a, quieta: CBUS.quieta, panel: CBUS.panel, extras: CBUS.extras, modo: CBUS.modo, listo: CBUS.listo, elige: CBUS.elige, tomados: CBUS.tomados, pro: CBUS.pro ? cpTempo() : -1, des: CDES.on ? cdTempo() : -1, des0: CDES.t0 })
CINE_CENAS.bus = () => CINE_OMNIBUS
CINE_CENAS.boleto = () => CINE_BOLETO
