// priority: 47
// La mente de una persona: qué necesita, qué sabe, qué recuerda y qué decide hacer. Sin nada de Minecraft adentro:
// el mundo entra por `w` (personas_cuerpo.js en el juego, simula.js en la prueba), así el diario simulado es el comportamiento real.
//
// Cómo decide: cada necesidad va de 0 a 1 y pesa distinto en cada uno. Una acción vale lo que alivia, más la costumbre de la hora, menos lo lejos
// que queda y lo reciente que fue. Se elige al azar entre las mejores, así dos días nunca salen iguales. Con peligro cerca decide otra lista.
// Una acción es una serie de pasos, cada uno en un sitio que existe (silla, cama, cocina, ventana...). Sin sitio, no se ofrece o usa el que le sigue.
// Elegir cuesta; por eso solo se elige al terminar algo o cuando pasa algo. Entre medio, solo mira, escucha y camina.
global.MENTE = { ac: [], ante: [], NEC: ['hambre', 'sueno', 'frio', 'cansancio', 'trabajo', 'compania', 'curiosidad', 'cuidado'], azar: () => Math.random(), HIST: 8, DIARIO: 48 }
var MN = global.MENTE
// cuánto sube cada necesidad por hora del juego (1000 tics) estando despierto
MN.SUBE = { hambre: 0.075, sueno: 0.052, cansancio: 0.13, trabajo: 0.16, compania: 0.09, curiosidad: 0.1, cuidado: 0, frio: 0 }
MN.accion = a => { MN.ac.push(a) }
MN.reaccion = a => { MN.ante.push(a) }
MN.nueva = (id, m) => { var y = { id: id, m: m || {}, n: {}, conf: {}, pel: [], sabe: {}, hist: [], plan: null, alerta: null, no: {}, diario: [], t: 0, hoy: [], ayer: [], dia: -1 }; MN.NEC.forEach(k => { y.n[k] = 0.15 }); y.n.miedo = 0; return y }
function mnPesa(y, k) { var p = (y.m.pesa || {})[k]; return p === undefined ? 1 : p }
function mnEntre(a, b) { return a + (b - a) * MN.azar() }
function mnTope(v) { return v < 0 ? 0 : v > 1 ? 1 : v }
// cuánto es "hora de": 1 en la hora justa y baja hasta 0 a `ancho` horas. h en tics del día
MN.hora = (h, centro, ancho) => { var d = Math.abs(h - centro); if (d > 12000) d = 24000 - d; return d >= ancho ? 0 : 1 - d / ancho }
// una línea del diario: qué hizo y por qué. En el juego se lee con el comando de depuración; afuera, es la salida del simulador
MN.anota = (y, w, q, por, clase) => { y.diario.push({ t: w.t, q: q, por: por || '', c: clase || 'hace' }); if (y.diario.length > MN.DIARIO && !MN.todo) y.diario.shift() }

// ---------- lo que le pasa al cuerpo ----------
MN.pasa = (y, w, dt) => {
  var h = dt / 1000, n = y.n, k, duerme = y.plan && y.plan.a.id == 'dormir' && y.plan.llego, f = w.frioAhi(y)
  for (k in MN.SUBE) n[k] = mnTope(n[k] + MN.SUBE[k] * h * (duerme ? k == 'hambre' ? 0.45 : 0 : 1))
  if (duerme) n.sueno = mnTope(n.sueno - 0.1 * h)
  n.frio = mnTope(n.frio + (f - n.frio) * Math.min(1, h * 1.6))
  n.miedo = mnTope(n.miedo * Math.pow(0.5, dt / (y.pel.some(p => w.t - p.t < 200) ? 4000 : 700)))
  if (y.m.cuida) n.cuidado = w.veA(y, y.m.cuida) ? mnTope(n.cuidado - 0.8 * h) : mnTope(n.cuidado + 0.9 * h)
  if (y.plan && y.plan.llego && y.plan.paso.alivia) for (k in y.plan.paso.alivia) n[k] = mnTope(n[k] - y.plan.paso.alivia[k] * h)
}

// ---------- lo que ve y oye ----------
// un hecho que llega al ojo o al oído: { k: clase, x, z, dist, luz (0 a 1), ve: hay línea libre, ruido (0 a 1), paredes }. Devuelve 've', 'oye' o ''
MN.percibe = (y, w, o) => {
  var duerme = y.plan && y.plan.a.id == 'dormir' && y.plan.llego, ojo = (y.m.ojo || 1) * (6 + 20 * o.luz), oido = (y.m.oido || 1) * 18 * o.ruido * (w.lluvia ? 0.55 : 1) - o.paredes * 4
  if (!duerme && (o.ve && o.dist <= ojo || o.dist < 2.5 && !o.paredes)) return 've'          // al lado se lo siente aunque un mueble lo tape
  return o.dist <= oido * (duerme ? 0.45 : 1) ? 'oye' : ''
}
// mira alrededor. Lo peligroso queda anotado con lugar y hora: mientras no lo vuelva a ver, cree que sigue ahí
MN.mira = (y, w) => {
  var nuevo = null
  w.peligros(y).forEach(o => {
    var c = MN.percibe(y, w, o), v; if (!c) return
    v = y.pel.filter(p => p.id == o.id)[0]
    if (!v) { v = { id: o.id }; y.pel.push(v); nuevo = v }
    else if (v.como == 'oye' && c == 've' || w.t - v.t > 1200) nuevo = v
    v.x = o.x; v.z = o.z; v.t = w.t; v.como = c; v.d = o.dist; v.tras = !!o.tras
    y.n.miedo = Math.max(y.n.miedo, mnTope((c == 've' ? 1 - o.dist / 34 : 0.55 - o.dist / 60) * (2 - (y.m.valor || 1))))
  })
  y.pel = y.pel.filter(p => w.t - p.t < 2400)
  return nuevo
}
MN.cerca = (y, w) => { var m = null; y.pel.forEach(p => { p.d = w.distA(y, p.x, p.z); if (w.t - p.t < 700 && (!m || p.d < m.d)) m = p }); return m }

// ---------- lo que recuerda ----------
// confianza en un jugador, de -100 a 100. Lo malo se va olvidando de a poco; lo bueno queda
MN.confia = (y, u, d) => { y.conf[u] = Math.max(-100, Math.min(100, (y.conf[u] || 0) + d)); return y.conf[u] }
MN.trato = (y, u) => { var c = y.conf[u] || 0; return c <= -20 ? 'mal' : c >= 50 ? 'amigo' : c >= 15 ? 'bien' : 'nuevo' }
MN.olvida = y => { var u; for (u in y.conf) if (y.conf[u] < 0) y.conf[u] = Math.min(0, y.conf[u] + 3) }
// una noticia: lo que vio o le contaron. Nadie habla de lo que no sabe
MN.sabe = (y, w, id, de) => { if (y.sabe[id]) return false; y.sabe[id] = { t: w.t, de: de || '' }; return true }
// dos que charlan se cuentan lo que el otro no sabe. Devuelve lo que pasó de uno a otro
MN.cuentan = (a, b, w) => { var o = []; [[a, b], [b, a]].forEach(q => { var id, s; for (id in q[0].sabe) { s = q[0].sabe[id]; if (!q[1].sabe[id] && s.de != q[1].id && w.t - s.t < 72000) { MN.sabe(q[1], w, id, q[0].id); o.push({ id: id, de: q[0].id, a: q[1].id }) } } }); return o }

// ---------- decidir ----------
// el sitio de un paso: el primero de la lista de tipos que este lugar tenga libre, sin peligro y al que no falló en llegar hoy
// `techo`: solo sitios cubiertos. En la noche de la horda tampoco vale quedarse donde está si está a cielo abierto y tiene dónde meterse
function mnSitio(y, w, paso, plan, techo) {
  if (!paso.en) return { id: '', x: y.x, y: y.y, z: y.z, aca: true }
  var i, l, c = MN.cerca(y, w), b, o = y.alerta && w.meta ? w.meta(y) : null          // con miedo, el lugar se elige cerca de adonde va su gente
  for (i = 0; i < paso.en.length; i++) {
    if (paso.en[i] == 'aca') { if (techo && w.horda && w.aire && w.aire(y)) continue; return { id: '', x: y.x, y: y.y, z: y.z, aca: true } }
    if (y.no['*' + paso.en[i]] > w.t) continue
    l = w.sitios(y, paso.en[i]).filter(s => !(y.no[s.id] > w.t) && !w.ocupado(s, y) && !(techo && w.afuera(s)) && (!c || s.gente || mnLejos(c, s) >= Math.min(9, c.d)) && !(paso.lejos && c && c.d < 4 && w.distA(y, s.x, s.z) < 3))          // si la alcanza, quedarse en el mismo rincón no es salir
    if (!l.length) continue
    if (paso.lejos && w.horda && l.some(s => !w.afuera(s))) l = l.filter(s => !w.afuera(s))          // en la noche de la horda huye hacia otro techo; a la calle, solo si no queda ninguno
    b = null; l.forEach(s => { s.tipo = paso.en[i]; s.d = (paso.lejos && c ? mnLejos(c, s) - w.distA(y, s.x, s.z) * 0.3 - (w.afuera(s) && !w.dia ? 4 : 0) : w.distA(y, s.x, s.z)) + (plan && plan.antes == s.id ? 6 : 0) + (paso.lejos ? -2 : 1) * mnEntre(0, 2) + (o ? (paso.lejos ? -1.6 : 1.6) * Math.sqrt((o.x - s.x) * (o.x - s.x) + (o.z - s.z) * (o.z - s.z)) : 0); if (!b || (paso.lejos ? s.d > b.d : s.d < b.d)) b = s })
    return b
  }
  return null
}
function mnLejos(c, s) { return Math.sqrt((c.x - s.x) * (c.x - s.x) + (c.z - s.z) * (c.z - s.z)) }
// todas las que se pueden hacer ahora, con su nota y el motivo que más pesó
MN.opciones = (y, w) => {
  var o = [], ult = y.hist[y.hist.length - 1]
  MN.ac.forEach(a => {
    if (a.de && a.de.indexOf(y.id) < 0 || a.no && a.no.indexOf(y.id) >= 0) return
    if (a.unavez && y.hoy.indexOf(a.id) >= 0 || (w.horda || y.alerta) && !a.horda || !w.dia && a.dia || a.si && !a.si(y, w)) return
    // nada empieza afuera con la casa cerrada, de noche o recién asustada, y nadie se echa a dormir a la intemperie
    var techo = a.id == 'dormir' || w.horda || w.h > (a.tarde ? 12300 : 11000) || y.cerro > w.t - 12000 || !!y.mal && w.t - y.mal.t < 3000
    var s = mnSitio(y, w, a.pasos[0], null, techo), nota, k, v, m = 0, por = 'costumbre', i; if (!s) return
    nota = a.base || 0
    for (k in a.nec) { v = mnPesa(y, k) * ((y.animo || {})[k] || 1) * y.n[k] * y.n[k] * a.nec[k]; nota += v; if (v > m) { m = v; por = k } }
    if (a.hora) { v = 0; a.hora.forEach(q => { v = Math.max(v, q[2] * MN.hora(w.h, q[0], q[1])) }); nota += v; if (v > m) { m = v; por = 'hora' } }
    if (!a.sigue) { if (ult == a.id) return; else { i = y.hist.lastIndexOf(a.id); if (i >= 0) nota *= Math.min(0.95, 0.2 + 0.11 * (y.hist.length - i)) } }
    if (!a.sigue && (y.ayer || []).slice(y.hoy.length, y.hoy.length + 2).indexOf(a.id) >= 0) nota *= a.rito ? 0.9 : 0.6      // ayer a esta altura hizo lo mismo
    if (!a.sigue && !(a.nec && a.nec.hambre)) { i = 0; y.hoy.forEach(q => { if (q == a.id) i++ }); nota *= [1, 0.85, 0.5, 0.3, 0.18][Math.min(i, 4)] }      // lo que ya hizo varias veces hoy la aburre
    nota -= w.distA(y, s.x, s.z) * 0.002
    if (nota > 0.03) o.push({ a: a, s: s, nota: nota, por: a.por || por })
  })
  return o.sort((p, q) => q.nota - p.nota)
}
MN.decide = (y, w) => {
  var l = MN.opciones(y, w), t = 0, i, r; if (!l.length) return null
  l = l.filter(o => o.nota >= l[0].nota * 0.78); l.forEach(o => { t += o.nota }); r = MN.azar() * t
  for (i = 0; i < l.length - 1; i++) { r -= l[i].nota; if (r <= 0) break }
  return l[i]
}
// con peligro: cada una una sola vez por susto; las que no se pueden hacer (no hay puerta, está del otro lado) no se ofrecen
// en la noche de la horda no se esconde ni se planta a cielo abierto: primero un techo, y si no hay ninguno que sirva, donde pueda
MN.decideAnte = (y, w, c) => w.horda && mnAnte(y, w, c, true) || mnAnte(y, w, c, false)
function mnAnte(y, w, c, techo) {
  var m = null
  MN.ante.forEach(a => {
    if (y.alerta.ya[a.id] || a.si && !a.si(y, w, c)) return
    var p = (y.m.ante || {})[a.id], s, nota = (p === undefined ? 1 : p) * a.nota(y, w, c) * mnEntre(0.85, 1.15); if (nota <= 0) return
    s = mnSitio(y, w, a.pasos[0], null, techo && !a.pasos[0].lejos); if (s && (!m || nota > m.nota)) m = { a: a, s: s, nota: nota, por: c ? c.como == 've' ? 'lo ve' : 'lo oye' : 'por si acaso' }
  })
  return m
}
MN.empieza = (y, w, o) => {
  y.plan = { a: o.a, i: 0, paso: o.a.pasos[0], s: o.s, llego: false, hasta: 0, por: o.por, antes: o.s.id, quieto: 0 }
  y.hoy.push(o.a.id); y.hist.push(o.a.id); if (y.hist.length > MN.HIST) y.hist.shift()
  if (y.alerta) y.alerta.ya[o.a.id] = 1
  w.reserva(y, o.s); MN.anota(y, w, typeof o.a.que == 'function' ? o.a.que(y, w) : o.a.que, o.por, y.alerta ? 'miedo' : 'hace')
}
MN.suelta = (y, w) => { if (y.plan && y.plan.llego && y.plan.paso.deja) w.hace(y, y.plan.paso.deja, y.plan.s); y.plan = null; w.reserva(y, null) }
function mnSigue(y, w) {
  var p = y.plan, s; p.i++
  if (p.i >= p.a.pasos.length) { if (p.a.fin) p.a.fin(y, w); y.pausa = w.t + mnEntre(15, 50); MN.suelta(y, w); return }
  p.paso = p.a.pasos[p.i]; s = mnSitio(y, w, p.paso, p); if (!s) { if (p.paso.puede) { mnSigue(y, w); return } MN.anota(y, w, 'deja lo que hacía: no hay dónde seguir', '', 'deja'); MN.suelta(y, w); return }
  p.s = s; p.antes = s.id; p.llego = false; p.quieto = 0; w.reserva(y, s)
}

// ---------- qué charlan ----------
// m: lo que recuerda la pareja, { dia, c: { charla: cuándo } }. Una por día como mucho, algunos días ninguna, y la misma no vuelve hasta que pasaron las otras y CHARLA días
MN.CHARLA = 7
MN.eligeCharla = (a, b, m, cumple, t) => {
  var d = Math.floor(t / 24000), l, k, u = {}; if (m.dia == d || a.callado || b.callado) return null
  for (k in m.c) u[Math.floor(m.c[k] / 24000)] = 1
  if (u[d - 1] && u[d - 2] && u[d - 3] && u[d - 4]) return null          // después de cuatro días seguidos de charla, uno de solo gestos
  l = (MN.charlas || []).filter(c => (c.a == a.id && c.b == b.id || c.a == b.id && c.b == a.id) && cumple(c.vale) && cumple(c.si) && (m.c[c.id] === undefined || t < m.c[c.id] || t - m.c[c.id] >= MN.CHARLA * 24000)); if (!l.length) return null
  u = c => m.c[c.id] === undefined ? -1 : m.c[c.id]; var v = u(l.reduce((p, q) => u(q) < u(p) ? q : p)); l = l.filter(c => u(c) == v); return l[Math.floor(MN.azar() * l.length)]
}

// ---------- qué dice ----------
// De lo que vale ahora: si algo es `solo`, nada más que eso; lo nuevo (`una`) antes que nada; después, lo más urgente y lo que cumple más condiciones.
// Un motivo (las frases con las mismas condiciones) sale una vez por día y una frase no vuelve antes de VUELVE días (`cada` lo cambia). Sin nada nuevo que decir devuelve null: gesto y silencio.
// yo: lo que recuerda haberle dicho a ese jugador. r: cuándo dijo cada frase; g: cuándo habló de cada motivo; v: lo que ya dijo de una sola vez
MN.VUELVE = 5; MN.DUELO = 3
MN.PESO = { susto: 5, despejado: 4, infectado: 3, herido: 3, mano: 3, arma: 2, recuerda: 2, haciendo: 2 }
function mnPeso(c) { var n = 0, k; if (!c) return 0; if (Array.isArray(c)) { c.forEach(o => { n += mnPeso(o) }); return n } for (k in c) if (k != 'es') n += MN.PESO[k] || 1; return n }
function mnGrupo(o) { return JSON.stringify(o.si) }
MN.frase = (l, cumple, yo, t) => {
  var r = yo.r || {}, g = yo.g || {}, m = null, hace = (u, o) => u === undefined || t < u || t - u >= (o.cada || 1) * 24000, vuelve = (u, o) => u === undefined || t < u || t - u >= (o.cada || MN.VUELVE) * 24000
  // de los muertos se habla poco: entre todas las personas, una frase cada DUELO días
  var pena = MN.duelo !== undefined && t >= MN.duelo && t - MN.duelo < MN.DUELO * 24000
  l = (l || []).filter(o => !(pena && o.duelo) && cumple(o.vale) && cumple(o.si)); if (l.some(o => o.solo)) l = l.filter(o => o.solo)
  if (cumple({ trato: 'mal' })) l = l.filter(o => o.si)          // con quien desconfía no charla: contesta lo justo
  l.forEach(o => {
    var k = o.t[0], u, v; if (o.una ? !!(yo.v || {})[k] : !vuelve(r[k], o) || !!o.si && !hace(g[mnGrupo(o)], o)) return
    u = (o.una ? o.si && o.si.trato == 'nuevo' ? 1000 : 100 : 0) + mnPeso(o.si);      // presentarse va antes que todo
    v = r[k] === undefined ? -1 : r[k]; if (!m || u > m.u || u == m.u && v < m.r) m = { o: o, u: u, r: v }
  })
  return m ? m.o : null
}
MN.dicho = (yo, o, t) => { var k = o.t[0]; if (o.duelo) MN.duelo = t; yo.r = yo.r || {}; yo.r[k] = t; if (o.una) { yo.v = yo.v || {}; yo.v[k] = Math.floor(t / 24000) + 1 } if (o.si && !o.una) { yo.g = yo.g || {}; yo.g[mnGrupo(o)] = t } }

// cada día empieza con otro ánimo: hoy pesa más el trabajo, mañana la compañía. Así dos días no se calcan
MN.amanece = (y, w) => { var d = Math.floor(w.t / 24000); if (y.dia == d) return; y.dia = d; y.ayer = y.hoy; y.hoy = []; y.animo = {}; MN.NEC.forEach(k => { y.animo[k] = mnEntre(0.7, 1.4) }); y.callado = MN.azar() < 0.14; MN.olvida(y) }
// Entre una cosa y otra el cuerpo no queda mirando al frente: un gesto corto, y la cabeza va a algo (una persona, la puerta, la ventana)
MN.GESTOS = ['idle', 'mano_en_cadera', 'idle', 'brazos_cruzados', 'otea']
function mnGesto(y, w) { if (!(y.gHasta > w.t)) { var g; do { g = MN.GESTOS[Math.floor(MN.azar() * MN.GESTOS.length)] } while (g == y.g); y.g = g; y.gHasta = w.t + mnEntre(35, 80); w.mira(y, ['persona', 'puerta', 'ventana', 'manos'][Math.floor(MN.azar() * 4)]) } w.pose(y, y.g) }
// alguien mató al infectado que la amenazaba. Si lo vio o lo oyó cerca, lo mira, afloja y lo reconoce; si no se enteró, sigue escondida
MN.cae = (y, w, id, quien, dist, ve) => {
  var p = y.pel.filter(o => o.id == id)[0]; if (!p || !ve && dist > 10) return false
  y.pel = y.pel.filter(o => o.id != id); y.salvo = { u: quien, t: w.t }; y.cayo = y.cayo || []; y.cayo.push(id); if (y.cayo.length > 8) y.cayo.shift(); y.n.miedo *= 0.4
  if (!MN.cerca(y, w)) { if (y.plan) MN.suelta(y, w); if (y.alerta) y.hist.push('susto'); y.alerta = null; delete y.mal; w.mira(y, 'jugador'); y.pausa = w.t + 90 }
  return true
}

// le avisa a otra persona de lo que oyó. Si la otra ya lo vio caer, es al revés: le cuenta que ya pasó. Devuelve 'alarma' o 'calma'
MN.avisan = (y, o, w) => {
  var n = y.pel.length; y.pel = y.pel.filter(p => !(o.cayo && o.cayo.indexOf(p.id) >= 0))
  if (y.pel.length < n && !MN.cerca(y, w)) { MN.anota(y, w, 'se entera por ' + w.nombre(o) + ' de que ya pasó', '', 'noticia'); y.cayo = o.cayo.slice(); y.n.miedo *= 0.5; MN.suelta(y, w); y.alerta = null; delete y.mal; y.hist.push('susto'); y.pausa = w.t + 40; return 'calma' }
  y.pel.forEach(p => { if (!o.pel.some(q => q.id == p.id)) o.pel.push({ id: p.id, x: p.x, z: p.z, y: p.y, t: p.t, d: p.d, tras: p.tras, como: 'conto' }) })
  if (!o.alerta) { if (o.plan) MN.anota(o, w, 'deja lo que hacía', 'le avisa ' + w.nombre(y), 'miedo'); o.alerta = { t: w.t, ya: { avisar: 1 }, esc: 0 }; MN.suelta(o, w) }
  return 'alarma'
}

// Un momento de su vida. Cada 10 tics cerca de un jugador; de lejos, MN.lejos
MN.vive = (y, w, dt) => {
  var c, nuevo, o, p, r
  MN.amanece(y, w); MN.pasa(y, w, dt); y.t = w.t
  nuevo = MN.mira(y, w); c = MN.cerca(y, w)
  if (nuevo && !y.alerta) {
    // primero se queda quieto un momento y presta atención: nadie sale corriendo por un ruido sin mirar
    y.alerta = { t: w.t, ya: {}, esc: 0 }; if (y.plan && y.plan.a.id == 'dormir' && y.plan.llego) MN.anota(y, w, 'se despierta', 'un ruido', 'miedo')
    MN.suelta(y, w); w.para(y); y.pausa = w.t + (nuevo.d < 7 ? 6 : mnEntre(20, 50)); MN.sabe(y, w, 'vio_' + Math.floor(w.t / 24000)); y.mal = { x: nuevo.x, z: nuevo.z, t: w.t }
    MN.anota(y, w, nuevo.como == 've' ? 've un infectado a ' + Math.round(nuevo.d) + ' bloques y se queda sin moverse' : 'oye algo a unos ' + Math.round(nuevo.d) + ' bloques y deja de moverse', '', 'miedo')
  } else if (nuevo) { if (y.alerta) delete y.alerta.ya.cubrir; if (y.plan && !y.plan.a.calma) MN.suelta(y, w) }
  // escondida no alcanza: si lo tiene encima y a la vista, vuelve a pensar en salir o cerrar
  if (y.alerta && c && c.como == 've' && c.t == w.t && c.d < 4.5 && !w.separado(y, c) && !(y.apura > w.t + (c.d < 2.5 ? 60 : 0))) { y.apura = w.t + (c.d < 2.5 ? 25 : 60); delete y.alerta.ya.huir; delete y.alerta.ya.cerrar; delete y.alerta.ya.esconderse; if (!y.plan || y.plan.llego) { MN.suelta(y, w); y.pausa = 0 } }
  // si el susto los separó, quien cuida vuelve a buscarlo las veces que haga falta
  if (y.alerta && c && y.m.cuida && c.d >= 3 && !(y.busca > w.t) && w.distGente(y, y.m.cuida) > 5) { y.busca = w.t + 80; delete y.alerta.ya.cubrir; if (!y.plan || y.plan.llego) { MN.suelta(y, w); y.pausa = 0 } }
  if (y.alerta && !c && y.plan && y.plan.a.espera && w.t - Math.max(y.alerta.t, y.vio || 0) > 500) mnSigue(y, w)
  if (c) y.vio = w.t
  if (w.horda && !y.alerta && y.plan && !y.plan.a.horda) { MN.anota(y, w, y.plan.a.id == 'dormir' ? 'se levanta: esta noche nadie duerme' : 'deja lo que hacía: esta noche no', 'es la séptima noche', 'miedo'); MN.suelta(y, w) }
  if (y.habla > w.t && !y.alerta) { w.para(y); return }
  if (!y.plan) {
    if (y.pausa > w.t) { if (y.alerta) w.pose(y, 'quieta'); else mnGesto(y, w); return }
    if (y.alerta) {
      // escondida y con pared de por medio, la espera es larga: algo callado entre un rato y otro
      o = c && y.alerta.ya.esconderse && c.d > 4 && w.separado(y, c) ? MN.decide(y, w) : null
      if (o) y.alerta.ya = { avisar: 1, cubrir: 1 }; else o = MN.decideAnte(y, w, c)
      if (!o) { if (c) { y.alerta.ya = { avisar: 1 }; w.pose(y, 'hide'); y.pausa = w.t + 60; return } MN.anota(y, w, 'vuelve a lo suyo', 'hace rato que no se oye nada', 'calma'); y.alerta = null; y.hist.push('susto'); return }
    } else o = MN.decide(y, w)
    if (!o) { mnGesto(y, w); y.pausa = w.t + mnEntre(60, 120); return }
    MN.empieza(y, w, o)
  }
  p = y.plan
  if (!p.llego) {
    r = p.s.aca ? 'llego' : w.va(y, p.s, y.alerta && !p.a.calma ? 'corre' : 'anda')
    if (r == 'no') {
      // no hay por dónde: lo recuerda y elige otra cosa. Nunca insiste contra una pared
      y.no[p.s.id] = w.t + (y.alerta ? 60 : p.s.gente ? 300 : 6000)          // una persona se mueve: enseguida se puede volver a intentar
      if (y.alerta) { if (c && c.d < 6) y.corta = w.t + 80; else y.no['*' + p.s.tipo] = w.t + 200 }          // acorralada: la próxima vez pasa por al lado
      else if (y.fallo && y.fallo.tipo == p.s.tipo && w.t - y.fallo.t < 6000) y.no['*' + p.s.tipo] = w.t + 6000; y.fallo = { tipo: p.s.tipo, t: w.t }      // dos del mismo tipo: por ahora no va a ninguno
      MN.anota(y, w, 'no puede llegar (' + p.s.id + ') y cambia de idea', y.freno || '', 'traba'); MN.suelta(y, w); if (y.alerta) delete y.alerta.ya.huir; y.pausa = w.t + (y.corta > w.t ? 0 : 20); return
    }
    if (r != 'llego') { w.pose(y, 'walk'); return }
    p.llego = true; p.hasta = w.t + (p.paso.dura ? mnEntre(p.paso.dura[0], p.paso.dura[1]) : 0); if (p.paso.hace) w.hace(y, p.paso.hace, p.s); if (y.plan !== p) return
  }
  w.pose(y, p.paso.pose || 'idle', p.s)
  if (p.paso.hasta ? p.paso.hasta(y, w, p) : w.t >= p.hasta) mnSigue(y, w)
}
// De lejos: el mismo criterio sin caminar ni mirar. Un paso cada `dt` tics grandes (600): elige, está en el sitio y sigue la vida
MN.lejos = (y, w, dt) => {
  MN.amanece(y, w); MN.pasa(y, w, dt); y.t = w.t; y.alerta = null
  if (y.plan && y.plan.llego && (y.plan.paso.hasta ? !y.plan.paso.hasta(y, w, y.plan) : w.t < y.plan.hasta)) return
  if (y.plan) mnSigue(y, w)
  if (!y.plan) { var o = MN.decide(y, w); if (!o) return; MN.empieza(y, w, o) }
  y.x = y.plan.s.x; y.z = y.plan.s.z; if (y.plan.s.y !== undefined) y.y = y.plan.s.y
  y.plan.llego = true; y.plan.hasta = w.t + (y.plan.paso.dura ? mnEntre(y.plan.paso.dura[0], y.plan.paso.dura[1]) : 0); if (y.plan.paso.hace) w.hace(y, y.plan.paso.hace, y.plan.s)
}
