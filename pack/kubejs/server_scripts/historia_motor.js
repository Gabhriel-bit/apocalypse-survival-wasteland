// priority: 60
// La historia jugable: un solo motor de etapas para la línea principal (historia_actos.js) y las secundarias (historia_sec_*.js).
// Las misiones son datos. Formato, ejemplos y reglas: docs/HISTORIA.md.
//
// Acá solo hay cuentas: no nombra ninguna clase del juego, así la misma lógica corre en Node (docs/historia/prueba) y en el servidor.
// El puente con Minecraft es historia_mundo.js, que entrega un `ctx` por jugador.
//
// Guardado (ctx.lee / ctx.guarda; un texto JSON por dueño):
//   jugador: { h: { paso: día }, n: { contador: n }, p: { paso: 1 = premio entregado }, d: { dato: valor }, g: grupo }
//   grupo:   lo mismo. Con grupo, manda el avance del grupo: el que llega guarda el suyo y no adelanta a los demás
// t: { paso: minuto del mundo } va al lado de h, para los plazos cortos (`min`). v: último día en que el grupo hizo algo de la historia
//   mundo:   { h: { paso: día en que alguien lo hizo por primera vez }, d: { dato: valor } }. De acá salen las consecuencias a la vista
// Dentro de funciones llamadas varias veces es var, no const/let (Rhino).

global.HIST = { misiones: [], pasos: {}, orden: [], marcas: {}, personas: {}, lugares: {}, errores: [], TIPOS: ['cine', 'dia', 'etapa', 'llega', 'usa', 'habla', 'mata', 'entrega', 'hecho', 'jueves', 'elige', 'dato', 'evento', 'despierta', 'vivio', 'semana'] }
var HM = global.HIST

function hmLista(x) { return x === undefined || x === null ? [] : Array.isArray(x) ? x : [x] }
function hmError(t) { HM.errores.push(t); console.error('[Historia] ' + t) }
// el tipo de una condición es su única clave conocida
function hmTipo(c) { for (var i = 0; i < HM.TIPOS.length; i++) if (c[HM.TIPOS[i]] !== undefined) return HM.TIPOS[i]; return '' }

HM.mision = m => {
  if (!m.id || HM.misiones.some(o => o.id == m.id)) { hmError('repeated mission or no id: ' + m.id); return }
  m.pasos.forEach((s, i) => {
    if (!s.id || HM.pasos[s.id]) { hmError('repeated step or no id: ' + s.id); return }
    s.mision = m.id; s.de = m; s.i = i; s.pide = hmLista(s.pide); s.dice = hmLista(s.dice); s.cartel = hmLista(s.cartel)
    if (s.elige) s.elige = s.elige.filter(o => !o.apagada)          // escrita, pero todavía no se ofrece
    HM.pasos[s.id] = s; HM.orden.push(s.id)
  })
  HM.misiones.push(m)
}
HM.marca = m => { if (HM.marcas[m.id]) hmError('repeated mark: ' + m.id); HM.marcas[m.id] = m }
HM.persona = m => { if (HM.personas[m.id]) hmError('repeated person: ' + m.id); HM.personas[m.id] = m }
HM.lugar = m => { HM.lugares[m.id] = m }

// ---------- estado ----------
function hmNuevo() { return { h: {}, t: {}, n: {}, p: {}, d: {}, g: '', v: -99 } }
function hmAbre(txt) { var o = hmNuevo(), k, q; if (!txt) return o; try { q = JSON.parse(txt); for (k in o) if (q[k] !== undefined) o[k] = q[k] } catch (e) { hmError('unreadable save, starting over: ' + e) } return o }
// ctx.mem: lo ya leído, uno solo para todos los jugadores del servidor; así dos del mismo grupo ven siempre lo mismo
function hmObj(ctx, k) { return ctx.mem[k] || (ctx.mem[k] = hmAbre(ctx.lee(k))) }
HM.jugador = ctx => hmObj(ctx, 'j:' + ctx.uuid)
HM.mundo = ctx => hmObj(ctx, 'm')
// el avance que cuenta ahora: el del grupo, o el propio si juega solo
HM.avance = ctx => { var g = ctx.grupo(); if (!g || g == ctx.uuid) return HM.jugador(ctx); return hmObj(ctx, 'g:' + g) }
function hmGuarda(ctx, cual) {
  if (cual == 'm') ctx.guarda('m', JSON.stringify(HM.mundo(ctx)))
  else if (cual == 'j') ctx.guarda('j:' + ctx.uuid, JSON.stringify(HM.jugador(ctx)))
  else { var g = ctx.grupo(); if (g && g != ctx.uuid) ctx.guarda('g:' + g, JSON.stringify(HM.avance(ctx))) }
}
function hmSuma(a, b) { var k; for (k in b.h) if (a.h[k] === undefined) { a.h[k] = b.h[k]; a.t[k] = b.t[k] } a.v = Math.max(a.v, b.v); for (k in b.n) a.n[k] = Math.max(a.n[k] || 0, b.n[k]); for (k in b.d) if (a.d[k] === undefined) a.d[k] = b.d[k] }
// Cambio de grupo. Entrar: lo propio queda guardado y el grupo sigue a su ritmo; un grupo recién hecho empieza con lo de quien lo hizo.
// Salir: lo del grupo se suma a lo propio. Nadie pierde nada.
HM.revisaGrupo = ctx => {
  var yo = HM.jugador(ctx), g = ctx.grupo(), viejo
  g = g == ctx.uuid ? '' : g
  if (yo.g == g) return false
  if (yo.g) { viejo = hmObj(ctx, 'g:' + yo.g); hmSuma(yo, viejo) }
  if (g && !ctx.mem['g:' + g] && !ctx.lee('g:' + g)) { hmSuma(hmObj(ctx, 'g:' + g), yo); ctx.guarda('g:' + g, JSON.stringify(ctx.mem['g:' + g])) }
  yo.g = g; hmGuarda(ctx, 'j')
  return true
}
HM.hecho = (ctx, id) => HM.avance(ctx).h[id] !== undefined
HM.dato = (ctx, k) => { var a = HM.avance(ctx).d[k]; return a !== undefined ? a : HM.mundo(ctx).d[k] }

// ---------- condiciones ----------
// c: { tipo: valor, ... } o una lista (todas). { no: c } y { alguna: [c, c] } para combinar. `mundo: 'paso'`: lo hizo alguien de este mundo
HM.cumple = (ctx, c) => {
  if (c === undefined || c === null) return true
  if (Array.isArray(c)) { for (var i = 0; i < c.length; i++) if (!HM.cumple(ctx, c[i])) return false; return true }
  if (c.no !== undefined) return !HM.cumple(ctx, c.no)
  if (c.alguna !== undefined) { for (var j = 0; j < c.alguna.length; j++) if (HM.cumple(ctx, c.alguna[j])) return true; return false }
  if (c.mundo !== undefined) return HM.mundo(ctx).h[c.mundo] !== undefined
  if (c.vivo !== undefined) return HM.mundo(ctx).d['muerto_' + c.vivo] === undefined
  var t = hmTipo(c), v = c[t], a = HM.avance(ctx)
  switch (t) {
    case 'cine': return ctx.cine(v)
    case 'dia': return ctx.dia() > v || (ctx.dia() == v && ctx.hora() >= (c.hora || 0))
    case 'etapa': return ctx.etapa(v)
    // un momento de la semana del valle: 0 es el jueves de la horda, 3 el domingo. Vale seis horas del juego y vuelve cada siete días
    case 'semana': return ctx.dia() % 7 == v && ctx.hora() >= (c.hora || 0) && ctx.hora() < (c.hora || 0) + 6000
    case 'hecho': return a.h[v] !== undefined && (!c.hace || ctx.dia() >= a.h[v] + c.hace) && (!c.min || ctx.minuto() >= (a.t[v] || 0) + c.min)
    case 'dato': return c.es === undefined ? HM.dato(ctx, v) !== undefined : String(HM.dato(ctx, v)) == String(c.es)
    case 'llega': return ctx.dist(v) <= (c.radio || 40)
    case 'mata': case 'evento': return (a.n[t + ':' + v + (c.en ? '@' + c.en : '')] || 0) >= (c.n || 1)
    // la noche de horda que sigue a un paso. dia: el del paso. El 7, 14, 21... a las 18000; `hora` cambia el momento, y desde el día siguiente siempre vale
    // `noche`: solo mientras dura esa noche, no después; la siguiente vuelve a valer
    case 'jueves': if (c.noche && (ctx.dia() % 7 != 0 || ctx.hora() < 18000)) return false; return hmJueves(ctx, a.h[v], c)
    // la historia está despierta: el grupo pasó por un lugar suyo o hizo un paso en los últimos v días. Quien se fue a construir no recibe nada que después no pueda deshacer
    case 'despierta': return ctx.dia() - a.v <= v
    // estaba conectado desde antes de que terminara el día de ese paso: lo que pasó esa noche lo vivió
    case 'vivio': return a.h[v] !== undefined && ctx.entro() <= a.h[v]
  }
  return false             // usa, habla, entrega y elige solo pasan cuando el jugador lo hace
}
function hmJueves(ctx, desde, c) {
  if (desde === undefined) return false
  var d = Math.floor(desde / 7) * 7 + 7, h = c.hora === undefined ? 18000 : c.hora
  if (c.amanece) { d++; h = 0 }
  return ctx.dia() > d || (ctx.dia() == d && ctx.hora() >= h)
}
// un paso está a la vista si su misión abrió, lo que pide está hecho y no se hizo todavía
HM.abierta = (ctx, m) => HM.cumple(ctx, m.abre)
HM.listo = (ctx, s) => {
  if (HM.hecho(ctx, s.id) || (s.alterna && HM.hecho(ctx, s.alterna))) return false
  for (var i = 0; i < s.pide.length; i++) if (!HM.hecho(ctx, s.pide[i])) return false
  return (s.si === undefined || HM.cumple(ctx, s.si)) && HM.abierta(ctx, hmDe(s))
}
function hmDe(s) { return s.de }
HM.pendientes = ctx => HM.orden.filter(id => HM.listo(ctx, HM.pasos[id])).map(id => HM.pasos[id])

// ---------- hacer un paso ----------
// Primero se guarda, después se muestra: si el juego se cierra en medio del diálogo el paso ya está, y la persona lo repite.
// como: 'normal' o 'tarde' (con `tarde_vacia`, vencido no da el premio ni dice lo de la opción). opcion: índice en s.elige
HM.hace = (ctx, s, como, opcion) => {
  if (HM.hecho(ctx, s.id) || (s.alterna && HM.hecho(ctx, s.alterna))) return false
  var a = HM.avance(ctx), yo = HM.jugador(ctx), m = HM.mundo(ctx), dia = ctx.dia(), primera = m.h[s.id] === undefined, op = s.elige ? s.elige[opcion || 0] : null, k
  a.h[s.id] = dia; yo.h[s.id] = dia; a.t[s.id] = yo.t[s.id] = ctx.minuto(); if (como != 'tarde') a.v = yo.v = dia
  if (primera) m.h[s.id] = dia
  // en el mundo queda lo primero que se decidió; en el grupo, lo suyo
  if (s.pone_si_nadie && m.h[s.pone_si_nadie[0]] === undefined) hmPone(m, s.pone_si_nadie[1])
  hmPone(a, s.pone); hmPone(yo, s.pone); if (primera) hmPone(m, s.pone)
  if (como == 'tarde' && s.tarde_vacia) { k = {}; k['sin_da_' + s.id] = 1; hmPone(a, k); hmPone(yo, k) }          // se cerró porque ya no se podía hacer: sin premio para el grupo
  if (op) { hmPone(a, op.pone); hmPone(yo, op.pone); if (primera) hmPone(m, op.pone) }
  hmGuarda(ctx, 'j'); hmGuarda(ctx, 'g'); hmGuarda(ctx, 'm')
  ctx.paso(s, como || 'normal', op, primera)
  return true
}
// lo que se dice, ya resuelto: `segun` agrega líneas según un dato, según quién vive o según lo que hizo alguien del mundo
HM.lineas = (ctx, s, como, op) => {
  var r = como == 'tarde' ? hmLista(s.dice_tarde) : s.dice, v
  if (como != 'tarde' || !s.dice_tarde) hmLista(s.segun).forEach(g => {
    v = g.dato !== undefined ? String(HM.dato(ctx, g.dato)) : HM.cumple(ctx, g.vivo !== undefined ? { vivo: g.vivo } : { mundo: g.mundo }) ? 'si' : 'no'
    r = r.concat(hmLista(g[v] !== undefined ? g[v] : g.sino))
  })
  return op && !(como == 'tarde' && s.tarde_vacia) ? r.concat(hmLista(op.dice)) : r
}
// estar en un lugar de la historia la despierta
HM.despierta = ctx => { var a = HM.avance(ctx), d = ctx.dia(); if (a.v == d) return; a.v = d; HM.jugador(ctx).v = d; hmGuarda(ctx, 'j'); hmGuarda(ctx, 'g') }
function hmPone(o, d) { if (d) for (var k in d) o.d[k] = d[k] }
// premio: una vez por jugador, aunque repita el paso con otro grupo
HM.premia = ctx => {
  var a = HM.avance(ctx), yo = HM.jugador(ctx), n = 0, id, s
  for (id in a.h) { s = HM.pasos[id]; if (!s || yo.p[id] || a.d['sin_da_' + id]) continue; yo.p[id] = 1; n++; if (s.da) ctx.da(s, s.da); if (s.da_segun && s.da_segun[HM.dato(ctx, s.da_segun.dato)]) ctx.da(s, s.da_segun[HM.dato(ctx, s.da_segun.dato)]) }
  if (n) hmGuarda(ctx, 'j')
  return n
}
// lo que se cumple solo (día, etapa, lugar, escena, muertes) y lo que venció. Se llama una vez por segundo por jugador. Devuelve cuántos hizo
HM.ciclo = ctx => {
  if (HM.revisaGrupo(ctx) && ctx.cambio) ctx.cambio()
  if (HM.avance(ctx).v != ctx.dia()) for (var k in HM.lugares) if (ctx.dist(k) <= (HM.lugares[k].radio || 40)) { HM.despierta(ctx); break }
  var n = 0, vuelta, l, i, s, solo, como
  for (vuelta = 0; vuelta < 40; vuelta++) {
    l = HM.pendientes(ctx); s = null
    for (i = 0; i < l.length && !s; i++) {
      solo = !l[i].elige && !hmManual(l[i].cuando)
      if (l[i].tarde !== undefined && HM.cumple(ctx, l[i].tarde)) { s = l[i]; HM.hace(ctx, s, 'tarde', s.elige ? s.sino || 0 : 0); como = 'tarde' }      // lo vencido primero: quien llega tarde no ve como nuevo algo que ya pasó
      else if (solo && HM.cumple(ctx, l[i].cuando)) { s = l[i]; HM.hace(ctx, s, 'normal'); como = 'normal' }
    }
    if (!s) break
    n++
    if (!ctx.todo && (como == 'tarde' ? s.dice_tarde : s.dice.length || s.segun || s.cartel.length || s.papel || s.cinta)) break         // un diálogo por segundo: el que vuelve después de mucho no recibe veinte juntos
  }
  HM.premia(ctx)
  return n
}
function hmManual(c) { if (Array.isArray(c)) return c.some(hmManual); var t = hmTipo(c || {}); return t == 'usa' || t == 'habla' || t == 'entrega' }
// lista de condiciones con una manual: la manual es la acción y las otras tienen que valer en ese momento
function hmManos(c) { return hmLista(c).filter(hmManual)[0] }
function hmResto(ctx, c) { return hmLista(c).every(q => hmManual(q) || HM.cumple(ctx, q)) }

// El jugador usó una marca o le habló a alguien. agachado: la segunda opción de una decisión.
// Devuelve { tipo: 'paso' | 'pregunta' | 'falta' | 'repite' | 'nada', paso }
HM.usa = (ctx, clase, id, agachado) => {
  var l = HM.pendientes(ctx), i, s, c, falta = null, a = HM.avance(ctx), ult = null
  for (i = 0; i < l.length; i++) {
    s = l[i]; c = hmManos(s.cuando)
    if (!c || !hmResto(ctx, s.cuando)) continue
    if (c.entrega !== undefined ? !(clase == 'habla' && c.a == id || clase == 'usa' && c.en == id) : c[clase] != id) continue
    if (s.elige) {
      if (ctx.pregunta != s.id) { ctx.pregunta = s.id; ctx.va = 0; ctx.pregunto = ctx.reloj(); return { tipo: 'pregunta', paso: s, va: 0 } }
      if (ctx.reloj() - ctx.pregunto < 1500) return { tipo: 'espera', paso: s }      // el mismo clic no puede elegir
      if (s.elige.length > 2 && agachado) { ctx.va = (ctx.va + 1) % s.elige.length; ctx.pregunto = ctx.reloj(); return { tipo: 'pregunta', paso: s, va: ctx.va } }      // con tres o más se ofrecen de a una
      ctx.pregunta = ''; HM.hace(ctx, s, 'normal', s.elige.length > 2 ? ctx.va : agachado ? 1 : 0); HM.premia(ctx); return { tipo: 'paso', paso: s }
    }
    if (c.entrega !== undefined && !ctx.saca(c.entrega[0], c.entrega[1] || 1)) { falta = s; continue }
    HM.hace(ctx, s, 'normal'); HM.premia(ctx); return { tipo: 'paso', paso: s }
  }
  if (falta) return { tipo: 'falta', paso: falta }
  // nada nuevo: repite lo último que esa persona o esa marca dijo, y vuelve a dar el papel si se perdió
  HM.orden.forEach(k => { var q = HM.pasos[k], d = hmManos(q.cuando); if (a.h[k] !== undefined && d && (d[clase] == id || clase == 'habla' && d.a == id)) ult = q })
  return ult ? { tipo: 'repite', paso: ult } : { tipo: 'nada', paso: null }
}
// la persona murió de verdad (la llama el sistema de personas)
HM.muere = (ctx, id) => { HM.mundo(ctx).d['muerto_' + id] = 1; hmGuarda(ctx, 'm') }
// cuenta muertes y eventos aunque el paso todavía no esté abierto: hacer las cosas en otro orden no pierde nada
HM.cuenta = (ctx, k, n) => { var a = HM.avance(ctx), yo = HM.jugador(ctx); a.n[k] = (a.n[k] || 0) + (n || 1); if (a !== yo) yo.n[k] = (yo.n[k] || 0) + (n || 1); hmGuarda(ctx, 'j'); hmGuarda(ctx, 'g') }

// ---------- control de los datos: corre al cargar y en la prueba ----------
HM.revisa = (hayTexto) => {
  var e = HM.errores.slice(), id, s, c, conds
  var mira = (s, c) => hmLista(c).forEach(q => {
    if (q.no !== undefined) return mira(s, q.no); if (q.alguna !== undefined) return mira(s, q.alguna)
    if (q.mundo !== undefined) { if (!HM.pasos[q.mundo]) e.push(s + ': no such step ' + q.mundo); return } if (q.vivo !== undefined) { if (!HM.personas[q.vivo]) e.push(s + ': no such person ' + q.vivo); return }
    var t = hmTipo(q), v = q[t]
    if (!t) e.push(s + ': unknown condition ' + JSON.stringify(q))
    if ((t == 'hecho' || t == 'jueves' || t == 'vivio') && !HM.pasos[v]) e.push(s + ': no such step ' + v)
    if (t == 'usa' && !HM.marcas[v]) e.push(s + ': no such mark ' + v)
    if (t == 'habla' && !HM.personas[v]) e.push(s + ': no such person ' + v)
    if (t == 'entrega' && !(q.a ? HM.personas[q.a] : HM.marcas[q.en])) e.push(s + ': nobody to hand it to')
    if (t == 'llega' && !HM.lugares[v]) e.push(s + ': no such place ' + v)
    if (t == 'mata' && q.en && !HM.lugares[q.en]) e.push(s + ': no such place ' + q.en)
  })
  for (id in HM.pasos) {
    s = HM.pasos[id]; if (!s.cuando) e.push(id + ': no trigger'); else mira(id, s.cuando)
    if (s.tarde !== undefined) mira(id, s.tarde); if (s.si !== undefined) mira(id, s.si)
    s.pide.forEach(p => { if (!HM.pasos[p]) e.push(id + ': asks for a step that does not exist, ' + p) })
    if (s.elige && s.elige.length < 2) e.push(id + ': a decision needs two options or more')
    hmLista(s.segun).forEach(g => { if (g.mundo !== undefined && !HM.pasos[g.mundo]) e.push(id + ': depends on a step that does not exist') })
    if (s.alterna && (!HM.pasos[s.alterna] || HM.pasos[s.alterna].alterna != id)) e.push(id + ': `alterna` goes in both steps')
    HM.orden.forEach(o => { if (s.alterna && HM.pasos[o].pide.indexOf(id) >= 0) e.push(o + ': asks for ' + id + ', which may never happen') })
    c = hmManos(s.cuando); if (c && c.habla && HM.personas[c.habla] && HM.personas[c.habla].muere && s.tarde === undefined) e.push(id + ': ' + c.habla + ' can die and the step has no way out for that')
    if (hayTexto) HM.textosDe(s).forEach(k => { if (!hayTexto(k)) e.push(id + ': missing text ' + k) })
  }
  for (id in HM.marcas) { if (!HM.lugares[HM.marcas[id].lugar]) e.push('mark ' + id + ': no such place ' + HM.marcas[id].lugar); if (HM.marcas[id].si) mira('mark ' + id, HM.marcas[id].si); hmLista(HM.marcas[id].cuenta).forEach(q => { if (q.si) mira('mark ' + id, q.si); q.dice.forEach(k => { if (hayTexto && !hayTexto(k)) e.push('mark ' + id + ': missing text ' + k) }) }) }
  for (id in HM.lugares) hmLista(HM.lugares[id].puertas).forEach(q => { mira('door ' + id, q.si); [q.cerrada, q.abre].forEach(k => { if (hayTexto && !hayTexto(k)) e.push('door ' + id + ': missing text ' + k) }) })
  for (id in HM.personas) HM.personas[id].esta.forEach(q => { if (!HM.lugares[q.lugar]) e.push('person ' + id + ': no such place ' + q.lugar); if (q.si) mira('person ' + id, q.si) })
  return e
}
HM.textosDe = s => { var r = s.dice.concat(s.cartel).concat(hmLista(s.dice_tarde)); if (s.papel) r.push(s.papel); if (s.cinta) r.push('apocalypse.story.tape.' + s.cinta); hmLista(s.segun).forEach(g => { Object.keys(g).forEach(k => { if (k != 'dato' && k != 'vivo' && k != 'mundo') r = r.concat(hmLista(g[k])) }) }); if (s.elige) { r.push(s.pregunta); s.elige.forEach(o => { r.push(o.texto); r = r.concat(hmLista(o.dice)) }) } r.push('apocalypse.quest.historia.' + s.id + '.title', 'apocalypse.quest.historia.' + s.id + '.desc'); return r }
if (typeof module !== 'undefined') module.exports = HM
