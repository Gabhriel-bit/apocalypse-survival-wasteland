// La historia del lado del jugador: diálogos en subtítulo, mensajes de máquina, papeles, casetes, decisiones y créditos.
// El servidor manda claves de texto (canal apoc_historia); acá se traducen al idioma de cada uno.
// Una línea a la vez, abajo, sin tapar la mira ni la barra. Con una cinemática, El Tono o una pantalla abierta, espera.
// Debajo de H - 77 escriben otros: los avisos del juego (H - 72). Mientras se lee una nota del estado (H - 99, mochila_apoc.js) todo sube 24. Lo cuida testes/unit/historia_textos.test.js
// Dentro de funciones es var (Rhino). drawString es ambiguo: se usa drawWordWrap, que tiene una sola versión.
var HC = { fila: [], ahora: null, hasta: 0, desde: 0, preg: null, abre: null, cred: null, resto: 0, ult: 0, ANCHO: 260 }
// Language y no I18n.get, que formatea sin valores y devuelve "Format error" si el texto tiene %s
var HC_Lingua = Java.loadClass('net.minecraft.locale.Language')
var HC_Libro = Java.loadClass('net.minecraft.client.gui.screens.inventory.BookViewScreen'), HC_Acceso = Java.loadClass('net.minecraft.client.gui.screens.inventory.BookViewScreen$WrittenBookAccess')

function hcT(k, a) { var t = String(HC_Lingua.getInstance().getOrDefault(k)); return t.replace(/%(1\$)?s/g, a === undefined ? '' : a).replace(/%%/g, '%') }
// los textos de Odell vienen sin su nombre delante
function hcVoz(k, n) { var t = hcT(k, n); return k.indexOf('apocalypse.story.odell.') == 0 && !/^[^:]{2,18}:/.test(t) ? 'ODELL: ' + t : t }
function hcAncho(t) { return Number(Client.font.width(String(t))) }
function hcCorta(t, w) {
  var o = []
  String(t).split('\n').forEach(r => { var l = ''; r.split(' ').forEach(p => { var q = l == '' ? p : l + ' ' + p; if (l != '' && hcAncho(q) > w) { o.push(l); l = p } else l = q }); o.push(l) })
  return o
}
function hcPone(tipo, t, antes) {
  if (t.trim() == '' || HC.fila.length >= 60) return
  var o = { tipo: tipo, t: t, dura: Math.min(9000, 1500 + t.length * 58) }
  if (antes) HC.fila.unshift(o); else HC.fila.push(o)
}

NetworkEvents.dataReceived('apoc_historia', event => {
  var d = event.data, a = String(d.getString('a')), n = String(d.getString('n')), k = String(d.getString('k'))
  if (a == 'dice' || a == 'cartel') JSON.parse(String(d.getString('l'))).forEach(x => { hcPone(a, hcVoz(x, n)) })
  else if (a == 'cinta') { HC.fila = HC.fila.filter(q => q.tipo != 'cinta'); hcT(k).split('\n').forEach(t => { hcPone('cinta', t) }) }
  else if (a == 'papel') HC.abre = k
  else if (a == 'falta') hcPone('dice', hcT('apocalypse.historia.needs', d.getInt('c') + ' x ' + hcT(String(d.getString('i')))))
  else if (a == 'pregunta') { JSON.parse(String(d.getString('l'))).forEach(x => { hcPone('dice', hcVoz(x, n)) }); HC.preg = { q: hcT(String(d.getString('q'))), a: hcT(String(d.getString('o1'))), b: hcT(String(d.getString('o2'))), hasta: Date.now() + 45000 } }
  else if (a == 'creditos') HC.cred = { t0: 0, l: hcCreditos(Number(d.getInt('o')) == 1, String(d.getString('s'))) }
  if (a == 'dice' || a == 'cartel') HC.preg = null
})
function hcCreditos(odell, sayre) {
  var p = 'cine.seventh_night.', c = p + 'credits.'
  return ['pask', odell ? 'odell' : 'odell_dead_alt', 'toby', 'haddad', 'farrow', 'kovalik', 'pickering', 'deegan', 'tully', 'kessinger', 'reyes', 'boyle', 'reese', 'vitale', 'ostrow', 'lund', sayre == 'carga' ? 'sayre_carry_alt' : sayre == 'juzga' ? 'sayre_judge_alt' : 'sayre_read', 'tillery'].map(k => hcT(c + k)).concat([hcT(p + 'end.title'), hcT(p + 'end.line')])
}
// el papel: la pantalla de libro del juego, con el texto cortado en páginas a la medida de la letra que use el jugador
function hcPapel(k) {
  var l = hcCorta(hcT(k), 112), pag = [], i
  for (i = 0; i < l.length; i += 13) pag.push(l.slice(i, i + 13).join('\n'))
  var it = Item.of('minecraft:written_book').withNBT({ title: 'x', author: 'x', resolved: true, pages: pag.map(t => JSON.stringify({ text: t })) })
  Client.setScreen(new HC_Libro(new HC_Acceso(it)))
}
function hcOcupado() { var C = global.CINE; return Boolean(C && (C.activa || C.tapa || C.tono)) || Client.player == null }
ClientEvents.tick(event => {
  var t = Date.now()
  if (hcOcupado()) { if (HC.ahora != null) HC.hasta += 50; if (HC.cred != null && HC.cred.t0 > 0) HC.cred.t0 += 50; return }
  if (HC.abre != null && Client.screen == null) { var k = HC.abre; HC.abre = null; try { hcPapel(k) } catch (e) { console.error('[Historia] papel ' + k + ': ' + e) } }
  if (HC.preg != null && t > HC.preg.hasta) HC.preg = null
  if (HC.ahora != null && t > HC.hasta) HC.ahora = null
  if (HC.ahora == null && HC.fila.length && (Client.screen == null || HC.fila[0].tipo == 'cinta')) { HC.ahora = HC.fila.shift(); HC.desde = t; HC.hasta = t + HC.ahora.dura; HC.ahora.l = null }
  if (HC.cred != null && HC.ahora == null && !HC.fila.length) { if (HC.cred.t0 == 0) HC.cred.t0 = t; else if (t - HC.cred.t0 > HC.cred.l.length * 4200) HC.cred = null }
})
function hcAlfa(a, c) { return ((Math.max(5, Math.round(a * 255)) << 24) | (c & 0xFFFFFF)) | 0 }
function hcCaja(g, l, y, a, color, quien) {
  var W = Number(g.guiWidth()), w = 0, i, x
  l.forEach(t => { w = Math.max(w, hcAncho(t)) })
  g.fill(Math.floor((W - w) / 2) - 6, y - 4, Math.ceil((W + w) / 2) + 6, y + l.length * 10 + 3, hcAlfa(a * 0.62, 0x0B0D0C))
  for (i = 0; i < l.length; i++) {
    x = Math.round((W - hcAncho(l[i])) / 2)
    g.drawWordWrap(Client.font, Text.of(l[i]), x, y + i * 10, 9999, hcAlfa(a, color))
    if (i == 0 && quien) g.drawWordWrap(Client.font, Text.of(quien), x, y, 9999, hcAlfa(a, 0xE8A33D))        // el nombre, en ámbar, encima de sí mismo
  }
}
// un cuadro que caería sobre la mira sube entero por encima de ella (ventanas bajas)
function hcSube(H, y, n) { return y - 4 < H / 2 + 7 && y + n * 10 + 3 > H / 2 - 7 ? Math.floor(H / 2) - 10 - n * 10 : y }
global.histDibuja = g => {
  if (hcOcupado() || Client.options.hideGui) return
  var W = Number(g.guiWidth()), H = Number(g.guiHeight()), t = Date.now(), o = HC.ahora, a, m, q = HC.preg, y, alto, nota, w = Math.min(HC.ANCHO, W - 40)
  alto = t - (global.cuerpoVisto || 0) < 250 ? Math.floor(H / 5) + 45 : 0        // debajo del aviso de dónde quedó el cuerpo (cuerpo_aviso.js)
  nota = t - (global.notaVista || 0) < 250 ? 24 : 0
  if (o != null) {
    if (o.l == null || o.w != w) { o.l = hcCorta(o.t, w); o.w = w; m = /^([^:]{2,18}):/.exec(o.t); o.quien = o.tipo == 'dice' && m && m[1] == m[1].toUpperCase() ? m[0] : '' }
    a = Math.max(0, Math.min(1, (t - HC.desde) / 180, (HC.hasta - t) / 220))
    if (o.tipo == 'cartel') hcCaja(g, o.l, Math.max(alto, Math.round(H * 0.24)), a, 0x9FE8A8, '')
    else hcCaja(g, o.l, hcSube(H, H - 86 - nota - o.l.length * 10, o.l.length), a, o.tipo == 'cinta' ? 0xD9C79A : 0xF2F0E8, o.quien)
  } else if (q != null && !HC.fila.length) {
    var l1 = hcCorta(q.q, w), l2 = hcCorta(hcT('apocalypse.historia.opt_1', q.a), w), l3 = hcCorta(hcT('apocalypse.historia.opt_2', q.b), w)
    y = H - 77 - nota;
    [l3, l2, l1].forEach((l, i) => { y = hcSube(H, y - l.length * 10 - 3, l.length); hcCaja(g, l, y, 1, i == 2 ? 0xE8A33D : 0xF2F0E8, ''); y -= 4 })        // de abajo hacia arriba
  } else if (HC.cred != null && HC.cred.t0 > 0) {
    var i = Math.floor((t - HC.cred.t0) / 4200), f = (t - HC.cred.t0) % 4200
    if (i < HC.cred.l.length) hcCaja(g, hcCorta(HC.cred.l[i], w), Math.max(alto, Math.round(H * 0.3)), Math.max(0, Math.min(1, f / 500, (4200 - f) / 500)), i == HC.cred.l.length - 2 ? 0xE8A33D : 0xF2F0E8, '')
  }
}
ClientEvents.loggedOut(event => { HC.fila = []; HC.ahora = null; HC.preg = null; HC.abre = null; HC.cred = null })
