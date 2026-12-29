// priority: 40
// El cuerpo de la mente (personas_mente.js) en el juego: le da ojos, oídos, piernas y manos sobre el lugar real que recorrió personas_lugar.js.
// Solo para quien está en global.MENTE.gente; los demás siguen con la rutina simple de personas.js.
//
// Costo: el lugar se recorre una vez, de a PASO_US por tick. Cada persona piensa cada 10 ticks, repartidas. Lejos de los jugadores no hay cuerpo ni cuenta:
// al volver, la mente pone al día lo que pasó (MN.lejos) antes de que aparezca, así aparece en medio de algo y no parada.
// Dentro de funciones es var (Rhino).
global.CUERPO = { casas: [], y: {}, par: {}, res: {}, charlas: [], cola: [], zom: {}, est: {}, extra: 0, T: 0, PASO_US: 250, R: 14, ATRASO: 36, leido: false, sucio: false, apagado: false }
var CU = global.CUERPO
const CU_Puerta = Java.loadClass('net.minecraft.world.level.block.DoorBlock'), CU_Util = Java.loadClass('net.minecraft.Util')
const CU_GUARDA = ['n', 'conf', 'sabe', 'hist', 'hoy', 'ayer', 'dia', 'animo', 'callado', 'bolsa', 'cerro', 'despierto', 'rec', 'limpio', 't', 'x', 'y', 'z', 'diario']
// de los nombres de la mente a las poses que hay dibujadas. Falta alguna: la más parecida
CU.POSE = { quieta: 'idle' }
CU.VOZ = { tully: 'joan' }          // las claves de sus textos llevan el nombre con el que se presenta
CU.ESC = { toby: 0.82, caleb: 0.72, tess: 0.92 }          // estatura de los chicos; la misma de `esc` en p_anims.json
function cuNano() { return Number(CU_Util.getNanos()) }

// ---------- guardado ----------
// Va en partes: un texto de más de 64 KB no entra en el archivo del mundo y el juego guarda uno vacío, y con unas veinte personas ya se pasaba
const CU_PARTE = 20000
function cuTexto(pd) {
  var n = pd.getInt('apoc_vidas_n'), s = '', i
  if (!n) return String(pd.getString('apoc_vidas'))          // los mundos de antes
  for (i = 0; i < n; i++) s += String(pd.getString('apoc_vidas_' + i))
  return s
}
function cuEscribe(pd, s) {
  var antes = pd.getInt('apoc_vidas_n'), n = Math.ceil(s.length / CU_PARTE), i
  for (i = 0; i < n; i++) pd.putString('apoc_vidas_' + i, s.substring(i * CU_PARTE, (i + 1) * CU_PARTE))
  for (i = n; i < antes; i++) pd.remove('apoc_vidas_' + i)
  pd.putInt('apoc_vidas_n', n); pd.remove('apoc_vidas')
}
function cuLee(server) {
  if (CU.leido) return
  CU.leido = true; var d
  try { d = JSON.parse(cuTexto(server.persistentData) || '{}') } catch (e) { console.error('[Personas] vidas ilegibles: ' + e); d = {} }
  CU.guardadas = d.y || {}; CU.par = d.par || {}; CU.extra = d.extra || 0; global.MENTE.duelo = d.duelo
}
CU.guarda = server => {
  if (!CU.leido) return
  var o = CU.guardadas, id
  for (id in CU.y) { o[id] = {}; CU_GUARDA.forEach(k => { if (CU.y[id][k] !== undefined) o[id][k] = CU.y[id][k] }) }
  cuEscribe(server.persistentData, JSON.stringify({ y: o, par: CU.par, extra: CU.extra, duelo: global.MENTE.duelo })); CU.sucio = false
}
function cuY(server, id) {
  var y = CU.y[id], g; if (y) return y
  cuLee(server); y = CU.y[id] = global.MENTE.nueva(id, global.MENTE.gente[id]); g = CU.guardadas[id]; y.nueva = !g; if (g) CU_GUARDA.forEach(k => { if (g[k] !== undefined) y[k] = g[k] })
  y.puesto = null; y.casa = null; if (!g) { y.t = CU.T; y.n.sueno = 0.1; y.n.hambre = 0.35 }
  return y
}
CU.de = id => CU.y[id]

// ---------- reloj ----------
// T: el reloj de la mente. Es la hora del mundo, y si el sol está detenido igual avanza: si no, la gente se quedaría congelada
function cuReloj(server) {
  var n = Number(server.getTickCount()), d = Number(server.overworld().getDayTime())
  if (CU.n !== undefined && d == CU.dt && n > CU.n) CU.extra += n - CU.n
  CU.n = n; CU.dt = d; CU.T = d + CU.extra
}
function cuPon(server, t) {
  var lv = server.overworld(), h; W.server = server; W.lv = lv; W.t = t; h = (t - CU.extra) % 24000; W.h = h < 0 ? h + 24000 : h; W.dia = W.h < 12800 || W.h > 23200
  var d = Math.floor((t - CU.extra) / 24000); W.septima = d > 0 && d % 7 == 0; W.horda = CU.lejos ? W.septima && W.h >= 17000 && W.h < 23200 : PS.horda(server); W.lluvia = !CU.lejos && !!lv.isRaining()
}

// ---------- el lugar ----------
// un bloque: { id, libre, piso, puerta, lado }. La forma depende del estado, así que se mira una sola vez por estado
function cuBloque(lv, x, y, z) {
  var p = new PS_Pos(x, y, z), st = lv.getBlockState(p), k = st.hashCode(), b = CU.est[k], sh, vacio, alto, m; if (b) return b
  m = /facing=(\w+)/.exec(String(st)); b = { id: String(st.getBlock().getId()), lado: m && PS_LADO[m[1]] ? PS_LADO[m[1]][2] : undefined }
  if (st.getBlock() instanceof CU_Puerta) { b.puerta = true; b.libre = false; b.piso = false; return CU.est[k] = b }
  sh = st.getCollisionShape(lv, p); vacio = sh.isEmpty(); alto = vacio ? 0 : Number(sh.bounds().maxY)
  b.libre = !!st.getFluidState().isEmpty() && alto <= 0.2; b.piso = !!st.getFluidState().isEmpty() && alto > 0.2
  return CU.est[k] = b
}
function cuL(lv) { return { en: (x, y, z) => cuBloque(lv, x, y, z), cielo: (x, y, z) => !!lv.canSeeSky(new PS_Pos(x, y, z)), suelo: id => id == 'minecraft:farmland' ? 'huerta' : '' } }
// Quien vive con otra persona (Toby con Odell) comparte su casa si la historia los puso cerca, aunque sea en puntas distintas del mismo lugar: con dos casas
// separadas no se verían, no se avisarían y nadie la iría a buscar. Devuelve de quién es la casa y dónde está
function cuHogar(server, id, c) {
  var k = global.MENTE.gente[id].con, o = k && global.MENTE.gente[k] && PS.gente[k] ? PS.dato(server, k) : null
  return o && o.c && !o.m && !o.sigue && Math.abs(o.c[1] - c[1]) <= 6 && Math.sqrt((o.c[0] - c[0]) * (o.c[0] - c[0]) + (o.c[2] - c[2]) * (o.c[2] - c[2])) <= 30 ? { id: k, c: o.c } : { id: id, c: c }
}
// el lugar donde vive: el que ya se recorrió si le sirve, o uno nuevo a la cola
function cuCasa(server, id, c) {
  var g = global.MENTE.gente[id], R = g.radio || CU.R, i, q, o, x = Math.floor(c[0]), y = Math.floor(c[1]), z = Math.floor(c[2]), ya = Number(server.getTickCount())
  for (i = 0; i < CU.casas.length; i++) {
    q = CU.casas[i]; if (Math.abs(q.x - x) > q.R || Math.abs(q.z - z) > q.R || Math.abs(q.y - y) > 3 || q.de && !q.fin) continue
    if (q.fin && LU.cuarto(q, x, y, z) < 0) continue
    q.uso = ya
    // cada tanto se mira de nuevo, sin que nadie deje de vivir: valen los datos viejos hasta que los nuevos estén completos
    if (q.vieja && !CU.lejos && ya > q.vieja) {
      if (!q.otra || CU.casas.indexOf(q.otra) < 0) { q.otra = LU.nuevo(q.x, q.y, q.z, q.R, cuL(server.overworld())); q.otra.de = true; q.otra.uso = ya; CU.casas.push(q.otra); CU.cola.push(q.otra) }
      else if (q.otra.fin) { o = q.otra; o.uso = ya; o.fuego = q.fuego; delete o.de; CU.casas.splice(CU.casas.indexOf(q), 1); if (LU.cuarto(o, x, y, z) >= 0) return o; i = -1; continue }
    }
    return q
  }
  q = LU.nuevo(x, y, z, R, cuL(server.overworld())); q.uso = ya; CU.casas.push(q); CU.cola.push(q)
  if (CU.casas.length > 14) { CU.casas.sort((a, b) => b.uso - a.uso); CU.casas.length = 12 }
  return q
}
// Pusieron muebles ahí (las camas de quien se muda): se mira de nuevo ya, no en diez minutos. Mientras tanto se vive con lo que se sabía
CU.cambia = (x, z) => {
  CU.casas.slice().forEach(q => {
    if (q.de || Math.abs(q.x - x) > q.R + 8 || Math.abs(q.z - z) > q.R + 8) return
    if (!q.fin) { q.cambio = true; return }
    q.vieja = 1; if (q.otra) { CU.casas = CU.casas.filter(o => o !== q.otra); CU.cola = CU.cola.filter(o => o !== q.otra); q.otra = null }
  })
}
// lo que solo se sabe en el juego: dónde se acuesta, qué lámparas se pueden apagar, la gente de la fila
function cuCompleta(server, C) {
  var lv = server.overworld(), S = C.sit, ya = {}, l, i, o, a, n = Number(server.getTickCount())
  C.vieja = C.cambio ? 1 : n + 12000       // cada tanto se mira de nuevo: el jugador construye y rompe
  S.cama = (S.cama || []).map(s => { s.cama = cuCama(lv, s); return s }).filter(s => { if (!s.cama || ya[s.cama.k]) return false; ya[s.cama.k] = 1; return true })
  S.lampara = (S.lampara || []).filter(s => { var st = lv.getBlockState(new PS_Pos(s.bx, s.by, s.bz)); s.lit = /lit=(true|false)/.exec(String(st)); if (s.lit) return true; return Number(st.getLightEmission()) == 0 && cuVacio(lv, s.bx, s.by + 1, s.bz) }).slice(0, 3)
  C.luz = S.lampara.length ? S.lampara.some(s => s.lit ? s.lit[1] == 'true' : String(lv.getBlockState(new PS_Pos(s.bx, s.by + 1, s.bz)).getBlock().getId()) == 'minecraft:light') : null
  cuPuntos(server, C)
  // la gente de pie: al lado de cada uno hay un sitio para contarlo
  S.fila = []; l = lv.getEntitiesWithin(new PS_AABB(C.x - C.R, C.y - 6, C.z - C.R, C.x + C.R, C.y + 6, C.z + C.R))
  for (i = 0; i < l.size() && S.fila.length < 40; i++) {
    o = l.get(i); if (String(o.type) != 'minecraft:armor_stand' || !o.getTags().contains('apoc_standing')) continue
    a = null; LU.DIR.forEach(d => { var x = Math.floor(o.x) + d[0], z = Math.floor(o.z) + d[1], y = Math.floor(o.y), k; [0, 1, -1].forEach(h => { k = C.cel[x + ',' + (y + h) + ',' + z]; if (k && !a) a = k }) })
    if (a) S.fila.push({ id: 'fila@' + S.fila.length, tipo: 'fila', x: a.x + 0.5, y: a.y, z: a.z + 0.5, bx: Math.floor(o.x), by: a.y + 1, bz: Math.floor(o.z), r: a.r, cielo: true })
  }
}
// Los sitios que un lugar tiene escritos en la ficha (`puntos` en PS.persona), porque ningún mueble los marca: el asiento de un camión, un tocón. Se cuentan desde la esquina de la pieza.
// { t: tipo, de: casilla donde se para, x, z: dónde queda el cuerpo, alto: la superficie, contada desde el piso de esa casilla, lado: giro, mira: casilla que atiende }. `sin`: muebles que esa persona no usa
function cuPuntos(server, C) {
  PS.orden.forEach(id => {
    var d = PS.gente[id], q, l, n, ox, oz, S = C.sit; if (!d.puntos && !d.sin) return
    q = PS.dato(server, id); if (!q.c || String(q.l).charAt(0) != '%' || Math.abs(q.c[0] - C.x) > 2 || Math.abs(q.c[2] - C.z) > 2) return
    l = PS.lugar(server, q.l); if (!l) return
    n = String(q.l).split(':')[1].split(','); ox = l.x - Number(n[0]); oz = l.z - Number(n[1])
    ;(d.sin || []).forEach(p => { var k; for (k in S) S[k] = S[k].filter(s => s.bx !== ox + p[0] || s.bz !== oz + p[1]) })
    ;(d.puntos || []).forEach((p, i) => {
      var x = ox + p.de[0], z = oz + p.de[1], h, c = null, s; for (h = 0; h <= LU.ALTO && !c; h++) c = C.cel[x + ',' + (C.y + h) + ',' + z] || C.cel[x + ',' + (C.y - h) + ',' + z] || null
      if (!c) { console.warn('[Personas] ' + id + ': no se llega al punto ' + i + ' de ' + q.l); return }
      s = { id: p.t + '@fijo,' + id + i, tipo: p.t, x: x + 0.5, y: c.y, z: z + 0.5, r: c.r, cielo: c.cielo, lado: p.lado, bloque: '' }
      if (p.mira) { s.bx = ox + p.mira[0]; s.by = c.y; s.bz = oz + p.mira[1] }
      else if (p.t == 'cama') { s.bx = x; s.by = c.y; s.bz = z; s.cama = { k: s.id, x: ox + p.x, y: c.y + p.alto, z: oz + p.z, giro: p.lado } }
      else { s.alto = p.alto; s.bx = ox + p.x - 0.5; s.by = c.y; s.bz = oz + p.z - 0.5 }
      ;[p.t].concat(p.y || []).forEach(t => { S[t] = [s].concat(S[t] || []) })
    })
  })
}
function cuVacio(lv, x, y, z) { var id = String(lv.getBlockState(new PS_Pos(x, y, z)).getBlock().getId()); return id == 'minecraft:air' || id == 'minecraft:light' }
function cuCama(lv, s) {
  var st = lv.getBlockState(new PS_Pos(s.bx, s.by, s.bz)), f, x = s.bx, z = s.bz
  if (!(st.getBlock() instanceof PS_Cama)) return { k: s.id, x: x + 0.5, y: s.by + 0.06, z: z + 0.5, giro: (s.lado || 0) + 180 }        // una estera en el suelo
  f = PS_LADO[String(st.getValue(PS_Cama.FACING))]; if (String(st.getValue(PS_Cama.PART)) != 'head') { x += f[0]; z += f[1] }
  if (CU.ajena && CU.ajena(x, s.by, z)) return null
  return { k: x + ',' + s.by + ',' + z, x: x + 0.5 - f[0] * 0.5, y: s.by + 0.5625, z: z + 0.5 - f[1] * 0.5, giro: f[2] + 180, px: x, pz: z }
}
// las camas donde renacen los jugadores no son de nadie más
function cuAjenas(server) { var o = {}; server.players.forEach(p => { var r = global.BASE && global.BASE.de ? global.BASE.de(p) : null; if (r) { o[r.x + ',' + r.y + ',' + r.z] = 1; LU.DIR.forEach(d => { o['~' + (r.x + d[0]) + ',' + r.y + ',' + (r.z + d[1])] = 1 }) } }); CU.ajena = (x, y, z) => !!o[x + ',' + y + ',' + z] }

function cuAbierta(lv, p, ya) {
  if (p.vio === undefined || ya - p.vio >= 10) { p.vio = ya; var st = lv.getBlockState(new PS_Pos(p.x, p.y, p.z)); p.ab = !(st.getBlock() instanceof CU_Puerta) || !!st.getValue(CU_Puerta.OPEN) }      // sin puerta, es un hueco
  return p.ab
}
function cuCierra(lv, e, p) { var q = new PS_Pos(p.x, p.y, p.z), st = lv.getBlockState(q); if (st.getBlock() instanceof CU_Puerta && st.getValue(CU_Puerta.OPEN)) { st.getBlock().setOpen(e, lv, st, q, false); p.ab = false; return true } return false }
// enciende o apaga las lámparas de la casa. La que es solo adorno lleva encima un bloque de luz, que no se ve
function cuLuz(server, C, on) {
  if (C.luz === null || C.luz === on) return
  C.luz = on; var lv = server.overworld()
  C.sit.lampara.forEach(s => {
    var b, o
    if (s.lit) { b = lv.getBlock(s.bx, s.by, s.bz); o = {}; b.getProperties().forEach((k, v) => { o[k] = String(v) }); if (o.lit === undefined) return; o.lit = on ? 'true' : 'false'; b.set(String(b.getId()), o) }
    else if (cuVacio(lv, s.bx, s.by + 1, s.bz)) { b = lv.getBlock(s.bx, s.by + 1, s.bz); if (on) b.set('minecraft:light', { level: '11' }); else b.set('minecraft:air') }
  })
}
function cuSuena(server, y, s, vol, tono) { if (!CU.lejos) server.runCommandSilent('playsound ' + s + ' neutral @a[x=' + Math.floor(y.x) + ',y=' + Math.floor(y.y) + ',z=' + Math.floor(y.z) + ',distance=..16] ' + y.x.toFixed(1) + ' ' + y.y.toFixed(1) + ' ' + y.z.toFixed(1) + ' ' + vol + ' ' + tono) }

// ---------- lo que la mente ve del mundo ----------
function cuV(y) { return PS.vivos[y.id] }
function cuEsta(y, o) { return o !== y && o.casa === y.casa && y.casa != null && (CU.lejos ? !!o.alcanza || !!cuV(o) : !!cuV(o)) }
function cuOtro(y, id) { var o = id ? CU.y[id] : null; return o && cuEsta(y, o) ? o : null }
var W = {
  nombre: o => { if (!o) return 'nadie'; var d = PS.gente[o.id || o]; return d ? String(d.nombre).split(' ')[0] : String(o.id || o) },
  distA: (y, x, z) => Math.sqrt((y.x - x) * (y.x - x) + (y.z - z) * (y.z - z)),
  meta: y => { var o = cuOtro(y, y.m.con || y.m.cuida || ''); return !o ? null : o.plan && !o.plan.s.gente && !o.plan.s.aca ? o.plan.s : o },
  distGente: (y, o) => { o = cuOtro(y, o.id || o); return o ? W.distA(y, o.x, o.z) + Math.abs(o.y - y.y) : 0 },
  veA: (y, id) => { var o = cuOtro(y, id), a, b; if (!o) return true; if (CU.lejos) return true; if (W.distA(y, o.x, o.z) > 12) return false; if (y.vioA !== undefined && CU.n - y.vioA < 40) return y.vioB; a = cuV(y); b = cuV(o); y.vioA = CU.n; return y.vioB = !!a.e.hasLineOfSight(b.e) },
  mojado: y => W.lluvia && !!W.lv.isRainingAt(new PS_Pos(Math.floor(y.x), Math.floor(y.y) + 1, Math.floor(y.z))),
  luz: y => y.casa != null && y.casa.luz === true,
  frioAhi: y => { var a = y.casa != null && LU.cielo(y.casa, y.x, y.y, y.z), n = (W.dia ? 0.12 : 0.42) + (!a ? -0.1 : W.lluvia ? 0.45 : 0.12) - (!a && y.casa && y.casa.fuego > 0 ? 0.25 : 0) - (y.plan && y.plan.a.id == 'dormir' ? 0.2 : 0); return Math.max(0, n) },
  compa: y => { var m = null, k, o, d; for (k in CU.y) { o = CU.y[k]; if (!cuEsta(y, o) || o.plan && o.plan.a.id == 'dormir' || (y.m.con || y.m.cuida) && k != y.m.con && k != y.m.cuida && global.MENTE.gente[y.m.con || y.m.cuida] && cuOtro(y, y.m.con || y.m.cuida)) continue; d = W.distA(y, o.x, o.z); if (d < 24 && (!m || d < m.d)) m = { o: o, d: d } } return m ? m.o : null },
  ocupado: (s, y) => { var k; if (!s.id || s.gente) return false; for (k in CU.res) if (k != y.id && CU.res[k] == s.id && CU.y[k] && cuEsta(y, CU.y[k])) return true; if (s.cama && s.cama.px !== undefined && !CU.lejos) return !!W.lv.getBlockState(new PS_Pos(s.cama.px, s.by, s.cama.pz)).getValue(PS_Cama.OCCUPIED); return false },
  reserva: (y, s) => { if (s && s.id) CU.res[y.id] = s.id; else delete CU.res[y.id] },
  afuera: s => !s.gente && !s.aca && !!s.cielo,
  aire: y => { var S = y.casa && y.casa.sit; return !!S && (S.reparo || []).length + (S.escondite || []).length > 0 && LU.cielo(y.casa, y.x, y.y, y.z) },
  mira: (y, q) => { y.ojos = q; y.ojosA = null },
  paso: id => !!(global.HIST && typeof hwCtxMundo == 'function' && global.HIST.cumple(hwCtxMundo(W.server), { mundo: id })),
  sitios: (y, t) => {
    var C = y.casa, o, l; if (!C) return []
    if (t == 'compa' || t == 'cuida' || t == 'con') { o = t == 'compa' ? W.compa(y) : cuOtro(y, y.m[t]); return o ? [{ id: 'p:' + o.id, gente: true, x: o.x, y: o.y, z: o.z, sigue: o.id }] : [] }
    if (t == 'puerta_abierta') return (C.sit.puerta || []).filter(p => cuAbierta(W.lv, p, CU.n))
    if (t == 'huida') return (C.sit.escondite || []).concat(C.sit.cama || [], C.sit.lejos || [], W.horda ? C.sit.reparo || [] : [])
    if (t == 'reparo') return (C.sit.reparo || []).concat((C.sit.silla || []).filter(s => !s.cielo))
    if (t == 'mula') return cuMula(y)
    return C.sit[t] || []
  },
  para: y => { var v = cuV(y); if (v && !CU.lejos) { v.e.getNavigation().stop(); y.va = null } },
  peligros: y => cuPeligros(y),
  separado: (y, c) => y.casa != null && LU.separado(y.casa, y, c, p => cuAbierta(W.lv, p, CU.n)),
  puertaAntes: (y, c) => (y.casa.sit.puerta || []).some(p => cuAbierta(W.lv, p, CU.n) && W.distA(y, p.x, p.z) < W.distA({ x: c.x, z: c.z }, p.px, p.pz) * 0.8),
  sabeDe: (o, c) => o.pel.some(p => p.id == c.id),
  enCharla: y => CU.charlas.some(x => x.a === y || x.b === y),
  charla: (y, o) => CU.lejos || W.enCharla(y) || W.enCharla(o) ? null : global.MENTE.eligeCharla(y, o, cuPar(y, o), c => cuVale(c, y), W.t),
  va: (y, s, modo) => { var r = cuVuelve(y) ? 'no' : cuVa(y, s, modo); if (r == 'llego') y.malas = 0; else if (r == 'no') y.malas = (y.malas || 0) + 1; return r },
  pose: (y, p, s) => cuPose(y, p, s),
  hace: (y, q, s) => cuHace(y, q, s)
}
CU.W = W
function cuPar(a, b) { var k = [a.id, b.id].sort().join('+'); return CU.par[k] || (CU.par[k] = { dia: -1, c: {} }) }
// las condiciones de una charla se miran con el jugador que está cerca. Sin nadie, no hay para quién: igual vale lo que no habla del jugador
function cuVale(c, y) { if (!c) return true; var p = psCerca(W.server, y.x, y.z, 48, y.y); return p ? PS.cumple(W.server, p, y.id, c) : false }
function cuMula(y) {
  var C = y.casa, l, i, o, t; if (C.mulaT === undefined || CU.n - C.mulaT > 400) { C.mulaT = CU.n; C.mula = null; if (!CU.lejos) { l = W.lv.getEntitiesWithin(new PS_AABB(C.x - C.R, C.y - 4, C.z - C.R, C.x + C.R, C.y + 5, C.z + C.R)); for (i = 0; i < l.size(); i++) { o = l.get(i); t = String(o.type); if (t == 'minecraft:mule' || t == 'minecraft:donkey') { C.mula = o; break } } } }
  return C.mula && C.mula.isAlive() ? [{ id: 'mula', gente: true, x: Number(C.mula.x), y: Number(C.mula.y), z: Number(C.mula.z), e: C.mula }] : []
}

// ---------- ojos y oídos ----------
// los infectados cerca se buscan una vez por lugar cada 10 ticks, para todos los que viven ahí. De cada uno se miran los cuatro más próximos
function cuBichos(C) {
  var l, i, o, k; if (C.bT !== undefined && CU.n - C.bT < 9) return C.bichos
  C.bT = CU.n; C.bichos = []; l = W.lv.getEntitiesOfClass(PS_Bicho, new PS_AABB(C.x - C.R - 24, C.y - 8, C.z - C.R - 24, C.x + C.R + 24, C.y + 10, C.z + C.R + 24))
  for (i = 0; i < l.size(); i++) {
    o = l.get(i); if (!psEnemigo(o)) continue
    k = String(o.getId()); var a = CU.zom[k], x = Number(o.x), z = Number(o.z); CU.zom[k] = { x: x, z: z, n: CU.n }
    C.bichos.push({ id: k, e: o, x: x, y: Number(o.y), z: z, ruido: a && Math.abs(a.x - x) + Math.abs(a.z - z) > 0.15 ? 0.8 : 0.3 })
  }
  return C.bichos
}
function cuPeligros(y) {
  if (CU.lejos || !y.casa) return []
  var v = cuV(y), l = cuBichos(y.casa).map(b => ({ b: b, d: Math.sqrt((b.x - y.x) * (b.x - y.x) + (b.z - y.z) * (b.z - y.z) + (b.y - y.y) * (b.y - y.y)) })).filter(q => q.d < 27)
  l.sort((a, b) => a.d - b.d)
  return l.slice(0, 4).filter(q => q.b.e.isAlive()).map(q => {
    var b = q.b, ve = !!v.e.hasLineOfSight(b.e), sep = ve ? false : W.separado(y, b), p = new PS_Pos(Math.floor(b.x), Math.floor(b.y) + 1, Math.floor(b.z))
    return { id: b.id, x: b.x, y: b.y, z: b.z, dist: q.d, luz: ve ? Math.max(0.1, Number(W.lv.getMaxLocalRawBrightness(p)) / 15) : 0, ve: ve, ruido: b.ruido, paredes: ve ? 0 : sep ? 2 : 1, tras: sep }
  })
}

// ---------- piernas ----------
CU.ANDA = 0.5; CU.CORRE = 0.75
// un salto de dos bloques se baja pero no se sube: por una ventana rota saldría y no podría volver. Solo lo hace quien escapa
function cuSalto(p) { var i, n = Number(p.getNodeCount()), a, b; for (i = 0; i < n; i++) { b = Number(p.getNodePos(i).getY()); if (i && a - b > 1) return true; a = b } return false }
// afuera y sin camino a nada, cinco veces seguidas: vuelve a su sitio cuando no hay nadie que lo vea
function cuVuelve(y) {
  if (CU.lejos || !(y.malas >= 5) || y.alerta || !y.casa) return false
  var C = y.casa, v = cuV(y); if (Math.abs(y.x - C.x) + Math.abs(y.z - C.z) < 3 || psCerca(W.server, y.x, y.z, 24, y.y) || psCerca(W.server, C.x, C.z, 24, C.y)) return false
  y.malas = 0; y.no = {}; y.va = null; y.puesto = null; v.e.getNavigation().stop(); v.e.setNoGravity(false); v.e.setPos(C.x + 0.5, C.y, C.z + 0.5); y.x = C.x + 0.5; y.y = C.y; y.z = C.z + 0.5
  global.MENTE.anota(y, W, 'encuentra por dónde volver a su lugar', '', 'calma'); return true
}
// `freno`: por qué no pudo llegar y desde dónde, para el diario
function cuFreno(y, q) { y.freno = q + ' en ' + [y.x, y.y, y.z].map(n => n.toFixed(1)).join(','); return 'no' }
function cuVa(y, s, modo) {
  if (CU.lejos) return 'llego'
  var v = cuV(y), e = v.e, nav = e.getNavigation(), o, x = s.x, z = s.z, h = s.y, d, c, n, p, q, i
  if (s.sigue) { o = CU.y[s.sigue]; if (!cuOtro(y, s.sigue)) return cuFreno(y, 'ya no está'); x = o.x; z = o.z; h = o.y } else if (s.e) { x = Number(s.e.x); z = Number(s.e.z); h = Number(s.e.y) }
  cuLevanta(y, e)
  d = Math.sqrt((y.x - x) * (y.x - x) + (y.z - z) * (y.z - z))
  if (d < (s.gente ? 2.1 : 0.9) && Math.abs(h - y.y) < 1.3) { nav.stop(); y.va = null; return 'llego' }
  // un paso hacia el peligro no se da: se detiene, y si el camino sigue siendo ese, cambia de idea
  c = global.MENTE.cerca(y, W); q = y.va; if (q && CU.n - q.u > 20) q = y.va = null          // de un viaje anterior que dejó por la mitad
  if (q) q.u = CU.n
  if (c && q && !nav.isDone()) {
    p = nav.getPath(); n = p ? Math.min(Number(p.getNextNodeIndex()) + 2, Number(p.getNodeCount()) - 1) : -1
    if (n >= 0) { p = p.getNodePos(n); i = Math.sqrt(Math.pow(Number(p.getX()) + 0.5 - c.x, 2) + Math.pow(Number(p.getZ()) + 0.5 - c.z, 2)); if (i < Math.min(y.corta > W.t ? 0.7 : y.plan.a.arriesga ? 1.6 : 4, c.d) && !c.tras) { nav.stop(); y.plan.quieto++; y.va = null; return y.plan.quieto > 3 ? cuFreno(y, 'peligro en el camino') : 'anda' } }
  }
  if (q && q.id == s.id && (q.x - y.x) * (q.x - y.x) + (q.z - y.z) * (q.z - y.z) > 0.25) { q.x = y.x; q.z = y.z; q.n = CU.n }
  if (q && q.id == s.id && CU.n - q.n > 60) { nav.stop(); y.va = null; return cuFreno(y, 'tres segundos sin avanzar') }        // tres segundos sin avanzar: por acá no es
  if (!q || q.id != s.id || nav.isDone() || s.gente && CU.n - q.pedido > 30) {
    p = nav.createPath(x, h, z, s.gente ? 1 : 0); if (!p || !p.canReach() || modo != 'corre' && cuSalto(p)) { y.va = null; nav.stop(); return cuFreno(y, !p ? 'sin camino' : p.canReach() ? 'el camino baja un salto' : 'el camino no llega') }
    nav.moveTo(p, modo == 'corre' ? CU.CORRE : CU.ANDA); y.va = { id: s.id, x: q && q.id == s.id ? q.x : y.x, z: q && q.id == s.id ? q.z : y.z, n: q && q.id == s.id ? q.n : CU.n, pedido: CU.n, u: CU.n }
  }
  return 'anda'
}
// se levanta de la silla o de la cama: vuelve a la casilla desde donde se sentó
function cuLevanta(y, e) { var s = y.puesto; if (!s) return; y.puesto = null; e.setNoGravity(false); e.setPos(s.x, s.y, s.z); y.x = s.x; y.y = s.y; y.z = s.z }

// ---------- cuerpo ----------
// la pose `silla` apoya a un adulto a 6.7 píxeles del piso: se sube o se baja lo que falte para la silla que le tocó
function cuAlto(y, s) { return ((s.alto !== undefined ? s.alto * 16 : global.LUGAR.ASIENTO[s.bloque] || 6.5) - 6.7 * (CU.ESC[y.id] || 1)) / 16 }
function cuPose(y, p, s) {
  if (CU.lejos) return
  var v = cuV(y), e = v.e, q; p = CU.POSE[p] || p
  var silla = !!s && String(s.id).indexOf('silla@') == 0, sentada = silla && y.plan && y.plan.paso.silla          // por el id: el tipo cambia según para qué la eligió
  if (p == 'sleep' && (!s || !s.cama)) p = 'sit'        // sin cama, dormita sentada
  if (p == 'sleep') { if (y.puesto !== s) { cuLevanta(y, e); y.puesto = s; e.getNavigation().stop(); e.setPos(s.cama.x, s.cama.y, s.cama.z) } psGiro(e, s.cama.giro); psPose(e, v.d, 'sleep'); return }
  if (silla && (p == 'sit' || sentada)) {
    if (y.puesto !== s) { cuLevanta(y, e); y.puesto = s; e.getNavigation().stop(); e.setNoGravity(true) }          // dentro del bloque de la silla el juego la dejaría caer
    if (Math.abs(Number(e.x) - s.bx - 0.5) + Math.abs(Number(e.z) - s.bz - 0.5) + Math.abs(Number(e.y) - s.by - cuAlto(y, s)) > 0.05) e.setPos(s.bx + 0.5, s.by + cuAlto(y, s), s.bz + 0.5)
    if (s.lado !== undefined) { e.setYaw(s.lado); e.setYBodyRot(s.lado) } psPose(e, v.d, sentada || 'silla'); return
  }
  if (y.puesto) cuLevanta(y, e)
  if (p != 'walk' && s && s.bx !== undefined && y.girado !== s.id) { y.girado = s.id; q = Math.atan2(s.bz + 0.5 - y.z, s.bx + 0.5 - y.x) * 57.29578 - 90; psGiro(e, q) }
  psPose(e, v.d, p == 'walk' ? 'idle' : p)            // el paso lo dibuja el cliente cuando de verdad se mueve
}
// adónde van los ojos: a lo que la asusta, a quien le habla, a lo que tiene entre manos, o a lo que eligió mirar
function cuOjos(y) {
  var v = cuV(y), e = v.e, c, s, o, p, l
  if (y.plan && y.plan.a.id == 'dormir' && y.plan.llego) return
  if (y.alerta && (c = global.MENTE.cerca(y, W))) { cuFija(v, c.x, y.y + 1.4, c.z, 40); return }
  if (!e.getNavigation().isDone()) { v.ojo = null; return }
  if (y.plan) { s = y.plan.s; if (s && s.gente && (o = CU.y[s.sigue])) cuFija(v, o.x, o.y + 1.5, o.z, 20); else if (s && s.bx !== undefined && !y.puesto) cuFija(v, s.bx + 0.5, s.by + (s.tipo == 'ventana' || s.tipo == 'puerta' ? 1 : 0.7), s.bz + 0.5, 15); return }
  if (!y.ojosA) {
    if (y.ojos == 'persona') { o = W.compa(y); if (o && W.distA(y, o.x, o.z) < 10) y.ojosA = [o.x, o.y + 1.5, o.z]; else y.ojos = 'jugador' }
    if (y.ojos == 'jugador') { p = psCerca(W.server, y.x, y.z, 10, y.y); if (p) y.ojosA = [Number(p.x), Number(p.y) + 1.5, Number(p.z)] }
    if (y.ojos == 'puerta' || y.ojos == 'ventana') { l = (y.casa.sit[y.ojos] || []).filter(q => W.distA(y, q.x, q.z) < 12)[0]; if (l) y.ojosA = [l.bx + 0.5, l.by + 1, l.bz + 0.5] }
    if (!y.ojosA) { c = Number(e.getYaw()) / 57.29578; y.ojosA = [y.x - Math.sin(c) * 1.2, y.y + 0.8, y.z + Math.cos(c) * 1.2] }
  }
  cuFija(v, y.ojosA[0], y.ojosA[1], y.ojosA[2], 12)
}
// La mirada se sostiene hasta el próximo momento (psSostiene). Sentado o acostado es solo un vistazo: si se sostiene, el cuerpo gira sobre la silla
function cuFija(v, x, y, z, r) { var o = CU.y[v.d.id]; if (o && o.puesto) { v.ojo = null; v.e.getLookControl().setLookAt(Number(x), Number(y), Number(z), r, r); return } v.ojo = { x: Number(x), y: Number(y), z: Number(z), r: r, n: CU.n } }
// alguien le habla: se levanta de la silla o de la cama. Al terminar vuelve sola a lo que hacía
PS.atiende = v => { var y = CU.y[v.d.id]; if (y && y.puesto) cuLevanta(y, v.e) }

// ---------- manos ----------
function cuHace(y, q, s) {
  var sv = W.server, C = y.casa, o, c, m, p
  if (q == 'come') { y.n.hambre = Math.max(0, y.n.hambre - 0.6); cuSuena(sv, y, 'minecraft:entity.generic.eat', 0.5, 0.9) }
  else if (q == 'saca_comida') cuSuena(sv, y, 'minecraft:block.barrel.open', 0.35, 1)
  else if (q == 'prende') { if (CU.lejos) C.quiere = true; else { cuLuz(sv, C, true); cuSuena(sv, y, 'minecraft:item.flintandsteel.use', 0.4, 1) } }
  else if (q == 'apaga') { if (y.alerta || W.horda || !W.compa(y)) { if (CU.lejos) C.quiere = false; else if (C.luz) { cuLuz(sv, C, false); cuSuena(sv, y, 'minecraft:block.candle.extinguish', 0.5, 1) } } }
  else if (q == 'prende_cocina') { C.fuego = (C.fuego || 0) + 1; cuSuena(sv, y, 'minecraft:block.campfire.crackle', 0.6, 1) } else if (q == 'apaga_cocina') C.fuego = Math.max(0, (C.fuego || 0) - 1)
  else if (q == 'cierra') { if (!CU.lejos && s.px !== undefined) (C.sit.puerta || []).forEach(p => { if (Math.abs(p.px - s.px) + Math.abs(p.pz - s.pz) <= 2) cuCierra(W.lv, cuV(y).e, { x: p.px, y: p.py, z: p.pz }); p.vio = undefined }) }
  else if (CU.lejos) return
  else if (q == 'avisa') cuAvisa(y)
  else if (q == 'despejado') { y.limpio = W.t; cuMurmura(y, 'despejado') }
  else if (q == 'charla') { o = W.compa(y); c = o && !(o.habla > W.t) && !cuV(o).habla && W.charla(y, o); if (!c) return; m = cuPar(y, o); m.dia = Math.floor(W.t / 24000); m.c[c.id] = W.t; if (o.plan && o.plan.a.id != 'comida') global.MENTE.suelta(o, W); o.habla = W.t + c.t.length * 76 + 20; CU.charlas.push({ c: c, i: 0, n: CU.n, a: y, b: o }) }
}
// le avisa en voz baja a quien cuida, o a quien tiene más cerca. Ahora los dos lo saben
function cuAvisa(y) {
  var o = y.m.cuida ? cuOtro(y, y.m.cuida) : W.compa(y); if (!o) return
  if (global.MENTE.avisan(y, o, W) == 'calma') return
  cuMurmura(y, 'susto')
}
// una frase corta que se escucha solo de cerca, cada una como mucho una vez por día
function cuMurmura(y, cond) {
  y.dijo = y.dijo || {}; var l = (global.MENTE.voces[y.id] || []).filter(o => o.si && o.si[cond] && !(PS.CALLA && PS.CALLA[o.t[0]]) && !(W.t - y.dijo[o.t[0]] < 24000) && cuVale(o.vale, y)), o; if (!l.length) return
  o = l[Math.floor(Math.random() * l.length)]; y.dijo[o.t[0]] = W.t; cuDice(y, o.t, 10)
}
function cuClave(k) { return k.indexOf('apocalypse.') == 0 ? k : 'apocalypse.side.' + k }
function cuDice(y, t, r) { W.server.players.forEach(p => { if (String(p.level.dimension) == 'minecraft:overworld' && Math.pow(Number(p.x) - y.x, 2) + Math.pow(Number(p.y) - y.y, 2) + Math.pow(Number(p.z) - y.z, 2) < r * r) PS.dice(W.server, p, y.id, t.map(cuClave)) }) }

// ---------- charlas ----------
function cuCharla(x) {
  var a = x.a, b = x.b, va = cuV(a), vb = cuV(b), k, q
  if (!va || !vb || va.habla || vb.habla || a.alerta || b.alerta || W.horda) return false
  if (CU.n < x.n) return true
  if (x.i >= x.c.t.length) { global.MENTE.cuentan(a, b, W).forEach(q => { global.MENTE.anota(CU.y[q.a], W, 'se entera por ' + W.nombre(q.de) + ' de que hubo infectados cerca', '', 'noticia') }); a.n.compania = Math.max(0, a.n.compania - 0.6); b.n.compania = Math.max(0, b.n.compania - 0.6); return false }
  k = x.c.t[x.i++]; x.dice = k.indexOf('_' + (CU.VOZ[b.id] || b.id) + '_') >= 0 ? b : a; x.n = CU.n + 76; cuDice(x.dice, [k], 12)
  global.MENTE.anota(x.dice, W, 'charla: ' + k, '', 'dice'); return true
}
function cuFinCharla(x) { x.a.habla = 0; x.b.habla = 0; CU.sucio = true }

// cambia de lugar. Si es el mismo recién mirado y lo que usaba sigue ahí, no suelta lo que hacía
function cuMuda(y, C) {
  var a = y.casa, s = y.plan && y.plan.s, n = null, k; y.casa = C; y.no = {}
  if (s && (s.gente || s.aca)) n = s; else if (s && a) for (k in C.sit) if (!n) n = C.sit[k].filter(o => o.id == s.id)[0] || null
  if (y.plan && s && n) { if (y.puesto === s) y.puesto = n; y.plan.s = n; return }
  if (y.plan && !s) return
  y.va = null; if (y.plan) global.MENTE.suelta(y, W)
}

// Se durmió sentada porque no había cama, o porque estaba ocupada o no llegaba. Cada diez segundos mira si ya hay una, y se pasa. Si tampoco llega a esa, sigue como estaba: dormir elige silla o el suelo
function cuMejorCama(y) {
  var p = y.plan, m = null; if (!p || p.a.id != 'dormir' || !p.llego || p.s.cama || y.alerta || y.miraCama > W.t && y.miraCama < W.t + 400) return
  y.miraCama = W.t + 200; W.sitios(y, 'cama').forEach(s => { var d = W.distA(y, s.x, s.z); if (!(y.no[s.id] > W.t) && !(y.no['*cama'] > W.t) && !W.ocupado(s, y) && (!m || d < m.d)) m = { s: s, d: d } })
  if (m) { m.s.tipo = 'cama'; p.s = m.s; p.antes = m.s.id; p.llego = false; p.quieto = 0; W.reserva(y, m.s) }
}

// ---------- un momento de su vida ----------
// lo llama psPiensa. true: se encargó
PS.cuerpo = (server, v, q, ya) => {
  var id = v.d.id, MN = global.MENTE, y, C, e = v.e, dt, x, t0, h
  if (!MN.gente[id] || CU.apagado) return false
  y = cuY(server, id); cuPon(server, CU.T)
  y.x = Number(e.x); y.y = Number(e.y); y.z = Number(e.z); h = cuHogar(server, id, q.c)
  if (W.distA(y, h.c[0], h.c[2]) > (MN.gente[h.id].radio || CU.R) + 8 && W.distA(y, q.c[0], q.c[2]) > 8) { if (y.puesto) cuLevanta(y, e); y.casa = null; v.meta = v.meta || { x: q.c[0], y: q.c[1], z: q.c[2] }; return false }      // la historia la mudó cerca: va caminando
  C = cuCasa(server, h.id, h.c)
  // hasta que se conozca la casa, la rutina simple: su tarea, su cama y huir. Y si así se acostó, no se la despierta para cambiar
  if (!C.fin || v.cama && String(e.persistentData.getString('apoc_pose')) == 'sleep' && mvNoche(W) && !PS.horda(server)) { if (y.puesto) cuLevanta(y, e); return false }
  if (v.cama !== undefined || v.meta) { v.cama = undefined; delete v.busca; v.meta = null }
  if (y.casa !== C) cuMuda(y, C)
  dt = CU.T - y.t; if (dt < 0) { y.pausa = 0; y.atras = false; y.habla = 0; y.gHasta = 0; y.no = {}; y.alerta = null; y.pel = []; delete y.mal; delete y.cerro; if (y.plan) MN.suelta(y, W); dt = 10 }      // alguien atrasó el reloj
  // durmieron en una cama: pasó la noche. Se vive entera, de a seis pasos por vez (tres segundos si faltó un día); si no, amanecía o anochecía con el sueño de antes
  if (dt > 1500 || y.atras) {
    y.atras = !cuAlcanza(server, y, 6); cuPon(server, CU.T); e.getNavigation().stop(); if (y.atras) return true
    if (y.puesto && !(y.plan && y.plan.s === y.puesto)) cuLevanta(y, e); if (y.plan && !y.puesto) y.plan.llego = false
    y.x = Number(e.x); y.y = Number(e.y); y.z = Number(e.z); dt = 10
  }
  MN.vive(y, W, Math.max(dt, 1)); cuMejorCama(y)
  if (y.salvo && !y.salvo.dicho && CU.T - y.salvo.t >= 90) cuAgradece(server, v, y)
  x = CU.charlas.filter(o => o.a === y || o.b === y)[0]
  if (x) { psPose(e, v.d, x.dice === y ? 'talk' : 'mano_en_cadera'); C = x.a === y ? x.b : x.a; cuFija(v, C.x, C.y + 1.5, C.z, 25) } else cuOjos(y)
  CU.sucio = true; return true
}
// ¿tiene un infectado tan cerca que corta una conversación?
PS.asusta = (server, v) => { var y = CU.y[v.d.id]; if (!y || !y.casa || !y.casa.fin || CU.apagado) return false; cuPon(server, CU.T); y.x = Number(v.e.x); y.y = Number(v.e.y); y.z = Number(v.e.z); return cuPeligros(y).some(o => o.ve && o.dist < 10) }
function cuAgradece(server, v, y) {
  y.salvo.dicho = true; if (y.alerta) return
  var p = null, b, yo, q; server.players.forEach(o => { if (String(o.uuid) == y.salvo.u && Number(o.distanceToEntitySqr(v.e)) < 576) p = o }); if (!p) return
  global.MENTE.anota(y, W, 'baja los hombros y asiente hacia el jugador', 'ya pasó', 'jugador'); q = PS.dato(server, y.id); q.p = q.p || {}; yo = q.p[y.salvo.u] || (q.p[y.salvo.u] = { n: 0, v: {} })
  b = global.MENTE.frase(CU.dice(y.id).filter(o => JSON.stringify(o.si || 0).indexOf('"recuerda"') > 0), c => PS.cumple(server, p, y.id, c), yo, CU.T)
  if (b) { global.MENTE.dicho(yo, b, CU.T); PS.dice(server, p, y.id, b.t.map(cuClave)) }
  v.habla = { p: p, t0: Number(server.getTickCount()), hasta: Number(server.getTickCount()) + 70 }; PS.sucio = true
}

// ---------- lo que pasó mientras no había nadie ----------
// hasta ATRASO pasos de 600 ticks, sin caminar ni mirar: al final está en algún lugar, haciendo algo, con el hambre y el sueño que le tocan
function cuAlcanza(server, y, n) {
  var t = Math.max(y.t, CU.T - CU.ATRASO * 600), i; CU.lejos = true
  try { for (i = 0; i < n && t + 600 <= CU.T; i++) { t += 600; cuPon(server, t); global.MENTE.lejos(y, W, 600) } } finally { CU.lejos = false }
  if (t + 600 > CU.T) y.t = CU.T
  return y.t >= CU.T
}
// antes de que aparezca. null: no es de las que tienen mente; false: todavía no; o el punto donde aparece
// `tarda`: ya hizo esperar demasiado. Aparece en su lugar como esté (null); quieta hasta que se conozca la casa, y PS.cuerpo la pone al día
PS.prepara = (server, d, q, tarda) => {
  var y, C, h, ya = Number(server.getTickCount())
  if (!global.MENTE.gente[d.id] || CU.apagado || q.quieta || q.herida || q.sigue || q.sale || q.libre || String(q.l).indexOf('muro_') == 0) return null
  y = cuY(server, d.id); h = cuHogar(server, d.id, q.c); C = cuCasa(server, h.id, h.c); if (tarda && !(C.fin && y.alcanza == 'ya')) return cuApura(y); if (!C.fin) return false
  if (y.alcanza == 'ya' && CU.T - y.t > 1200 && !tarda) { y.alcanza = 'si'; CU.alcanzan.push(y); return false }        // esperó demasiado para aparecer: se pone al día otra vez
  if (y.alcanza) return y.alcanza == 'ya' ? { x: y.x, y: y.y, z: y.z } : false
  y.casa = C; y.plan = null; y.puesto = null; y.alerta = null; y.pel = []; y.va = null; if (y.nueva || W.distA(y, h.c[0], h.c[2]) > C.R + 4 && W.distA(y, q.c[0], q.c[2]) > 4) { y.x = q.c[0] + 0.5; y.y = q.c[1]; y.z = q.c[2] + 0.5 }
  if (y.nueva) y.t = CU.T - CU.ATRASO * 600
  y.nueva = false; y.alcanza = 'si'; CU.alcanzan = CU.alcanzan || []; CU.alcanzan.push(y); return false
}
function cuApura(y) {
  if (CU.alcanzan) CU.alcanzan = CU.alcanzan.filter(o => o !== y); delete y.alcanza
  y.casa = null; y.plan = null; y.puesto = null; y.alerta = null; y.pel = []; y.va = null
  if (y.nueva) { y.nueva = false; y.t = CU.T - 3600 }          // con seis pasos ya tiene un día empezado
  return null
}
PS.alNacer = id => { var y = CU.y[id]; if (y) { delete y.alcanza; y.t = CU.T; if (y.plan) y.plan.llego = false; if (y.casa && y.casa.quiere !== undefined && W.server) { cuLuz(W.server, y.casa, y.casa.quiere); delete y.casa.quiere } } }

// ---------- lo que hace el jugador ----------
function cuRec(y, k, u, d) { y.rec = y.rec || {}; y.rec[k] = y.rec[k] || {}; var a = y.rec[k][u], dia = Math.floor(CU.T / 24000); y.rec[k][u] = dia; if (a === dia) return false; var t = global.MENTE.trato(y, u), n = global.MENTE.confia(y, u, d); cuPon(W.server, CU.T); if (global.MENTE.trato(y, u) != t) global.MENTE.anota(y, W, 'cambia lo que piensa de un jugador: ' + global.MENTE.trato(y, u), 'confianza ' + n, 'jugador'); CU.sucio = true; return true }
CU.rec = cuRec
EntityEvents.death(event => {
  var e = event.entity, a, id, y, v, k; if (!(e instanceof PS_Bicho)) return
  a = event.source.getActual(); if (!a || !a.isPlayer()) return
  k = String(e.getId())
  for (id in CU.y) {
    y = CU.y[id]; v = PS.vivos[id]; if (!v || !y.casa || !y.pel.some(p => p.id == k)) continue
    cuPon(event.server, CU.T); y.x = Number(v.e.x); y.y = Number(v.e.y); y.z = Number(v.e.z)
    if (!global.MENTE.cae(y, W, k, String(a.uuid), W.distA(y, Number(e.x), Number(e.z)), !!v.e.hasLineOfSight(e))) continue
    global.MENTE.anota(y, W, 've que un jugador mata al infectado y lo mira', '', 'jugador'); cuRec(y, 'mato', String(a.uuid), 25)
  }
})
// lo llama personas.js cuando un jugador le pega, también si el golpe no hace daño
PS.pega = (server, id, a) => { var y = CU.y[id]; if (!y) return; cuPon(server, CU.T); if (cuRec(y, 'pego', String(a.uuid), -30)) global.MENTE.anota(y, W, 'un jugador le pega', '', 'jugador') }
// abrir los muebles de donde vive, a la vista. La primera vez se da cuenta y mira; la segunda ya no le gusta. En la base del jugador, los cofres son del jugador
BlockEvents.rightClicked(event => {
  var p = event.player, b = event.block, id, y, v, u; if (!p || !p.isPlayer() || LU.clase(String(b.getId())).indexOf('despensa') < 0) return
  for (id in CU.y) {
    y = CU.y[id]; v = PS.vivos[id]; if (!v || !y.casa || !y.casa.fin || PS.dato(event.server, id).hogar || !(y.casa.sit.despensa || []).some(s => s.bx == Number(b.x) && s.bz == Number(b.z))) continue
    if (y.plan && y.plan.a.id == 'dormir' && y.plan.llego || Number(v.e.distanceToEntitySqr(p)) > 144 || !v.e.hasLineOfSight(p)) continue
    u = String(p.uuid); cuPon(event.server, CU.T); y.x = Number(v.e.x); y.z = Number(v.e.z); W.mira(y, 'jugador')
    if (!(y.rec || {}).toco || y.rec.toco[u] === undefined) { cuRec(y, 'toco', u, -6); global.MENTE.anota(y, W, 've a un jugador abrir sus cosas y lo mira', '', 'jugador') } else if (y.rec.toco[u] !== Math.floor(CU.T / 24000) && cuRec(y, 'robo', u, -15)) global.MENTE.anota(y, W, 'un jugador le revuelve las cosas otra vez', '', 'jugador')
  }
})
// agachado y con comida en la mano: se la regala. Una por día cuenta; las demás no se aceptan
PS.regala = (server, p, id, agachado) => {
  var y = CU.y[id], it, u; if (!y || !agachado) return false
  it = p.getMainHandItem(); if (it.isEmpty() || !it.isEdible()) return false
  u = String(p.uuid); if (y.rec && y.rec.regalo && y.rec.regalo[u] === Math.floor(CU.T / 24000)) return false
  cuPon(server, CU.T); if (!p.isCreative()) it.setCount(it.getCount() - 1); cuRec(y, 'regalo', u, 18); y.n.hambre = Math.max(0, y.n.hambre - 0.2); global.MENTE.anota(y, W, 'un jugador le da comida', '', 'jugador'); cuSuena(server, y, 'minecraft:entity.item.pickup', 0.4, 1); return true
}

// ---------- lo que sabe de sí para elegir qué decir ----------
function cuDe(p, id, f) { var y = CU.y[id]; return !!y && !!f(y, String(p.uuid)) }
PS.sabe.trato = (server, p, id, v) => cuDe(p, id, (y, u) => { var t = global.MENTE.trato(y, u); return t == v || v == 'bien' && t == 'amigo' })
// 'ayudo' es un favor de verdad: el paso de la historia o de la misión donde el jugador se lo hizo. Un regalo alcanza para quien solo da las gracias, sin nombrar qué
CU.AYUDO = { kovalik: ['a3_oficio'], toby: ['nine_book', 'nine_read'], tully: ['joan_tell'], pickering: ['polka_whole'], ana: ['road_ana'], boyle: ['whit_boyle'], deegan: ['trip_home'], nora: ['trip_home'], abel: ['trip_home'], tess: ['trip_home'] }
CU.GRACIAS = ['odell', 'dace', 'arlo', 'sayre', 'pickering', 'boyle', 'tully', 'deegan', 'nora', 'farrow', 'tess', 'ana']
function cuAyudo(p, id, y, u) { if (CU.GRACIAS.indexOf(id) >= 0 && y.rec && y.rec.regalo && y.rec.regalo[u] !== undefined) return true; return (CU.AYUDO[id] || []).some(k => global.HIST && typeof hwCtx == 'function' && global.HIST.hecho(hwCtx(p), k)) }
PS.sabe.recuerda = (server, p, id, v) => cuDe(p, id, (y, u) => v == 'salvo' ? y.salvo && y.salvo.u == u && CU.T - y.salvo.t < 1200 : v == 'ayudo' ? cuAyudo(p, id, y, u) : y.rec && y.rec[v] && y.rec[v][u] !== undefined)
// las dos viven en el mismo lugar
PS.sabe.conviven = (server, p, id, v) => { var a = PS.dato(server, id), b = PS.gente[v] ? PS.dato(server, v) : null; return !!b && !a.m && !b.m && !!a.c && !!b.c && Math.abs(a.c[0] - b.c[0]) < 32 && Math.abs(a.c[2] - b.c[2]) < 32 }
PS.sabe.sabe = (server, p, id, v) => cuDe(p, id, y => y.sabe[v])
PS.sabe.haciendo = (server, p, id, v) => cuDe(p, id, y => y.plan && y.plan.a.id == v)
PS.sabe.necesita = (server, p, id, v) => cuDe(p, id, y => y.n[v] > 0.55)
PS.sabe.susto = (server, p, id) => cuDe(p, id, y => { cuPon(server, CU.T); return y.alerta && global.MENTE.cerca(y, W) })
PS.sabe.despejado = (server, p, id) => cuDe(p, id, y => y.limpio > CU.T - 1200)
PS.sabe.en = (server, p, id, v) => { var y = CU.y[id], l = global.histLugar ? global.histLugar(server, v) : null; return !!l && !!y && Math.abs(y.x - l.x) < 40 && Math.abs(y.z - l.z) < 40 }
// todo lo que puede decir: lo de su ficha y lo de personas_voces.js
CU.dice = id => { var d = PS.gente[id]; if (d.todo === undefined) d.todo = (d.dice || []).concat((global.MENTE.voces[id] || []).filter(o => !(PS.CALLA && PS.CALLA[o.t[0]])).map(o => { var q = {}, k; for (k in o) q[k] = o[k]; q.t = o.t.map(cuClave); return q })); return d.todo }

// ---------- reloj ----------
ServerEvents.loaded(event => { CU.casas = []; CU.y = {}; CU.res = {}; CU.charlas = []; CU.cola = []; CU.alcanzan = []; CU.zom = {}; CU.est = {}; CU.leido = false; CU.n = undefined; W.server = event.server; W.lv = event.server.overworld(); cuLee(event.server); cuReloj(event.server) })
ServerEvents.unloaded(event => { CU.guarda(event.server) })
function cuTick(s) {
  var C, t0, y, k
  cuReloj(s)
  if (CU.cola.length) {
    C = CU.cola[0]; t0 = cuNano()
    if (!C.b0) { C.b0 = true; cuAjenas(s) }
    if (!s.overworld().hasChunk(C.x >> 4, C.z >> 4)) { CU.cola.shift(); CU.casas = CU.casas.filter(q => q !== C) }
    else if (LU.paso(C, () => cuNano() - t0 > CU.PASO_US * 1000)) { CU.cola.shift(); cuCompleta(s, C); C.L = null }
    return
  }
  if (CU.alcanzan && CU.alcanzan.length) { y = CU.alcanzan[0]; if (cuAlcanza(s, y, 2)) { y.alcanza = 'ya'; CU.alcanzan.shift() } }
  if (CU.n % 10 == 7 && CU.charlas.length) { cuPon(s, CU.T); CU.charlas = CU.charlas.filter(x => { if (cuCharla(x)) return true; cuFinCharla(x); return false }) }
  if (CU.n % 1200 == 913) { if (CU.sucio) CU.guarda(s); for (k in CU.zom) if (CU.n - CU.zom[k].n > 600) delete CU.zom[k] }
}
ServerEvents.tick(event => {
  var t0 = PS.mide ? cuNano() : 0
  try { cuTick(event.server) } catch (e) { if (!CU.queja || CU.n - CU.queja > 1200) { CU.queja = CU.n; console.error('[Personas] cuerpo: ' + e + (e.stack ? ' ' + e.stack : '')) } }
  // el tic entero: lo de personas.js más esto. Del peor queda el desglose
  if (PS.mide) { PS.anotaCosto('lugar', cuNano() - t0); t0 = (PS.mide.tic.piensa || 0) + PS.mide.tic.lugar; PS.mide.n++; PS.mide.t += t0; if (t0 > PS.mide.max) { PS.mide.max = t0; PS.mide.peor = PS.mide.tic } if (t0 > 5000) PS.mide.altos = (PS.mide.altos || 0) + 1; PS.mide.tic = {} }
})
// para probar: qué hizo y por qué. Solo para operadores
ServerEvents.commandRegistry(event => {
  var Cm = event.commands, Ar = event.arguments
  event.register(Cm.literal('apoc_diario').requires(s => s.hasPermission(2)).then(Cm.argument('quien', Ar.WORD.create(event)).executes(c => {
    var id = String(Ar.WORD.getResult(c, 'quien')), y = CU.y[id], s = c.source; if (!y) { s.sendSystemMessage(Text.of('?')); return 0 }
    y.diario.slice(-16).forEach(q => { var h = Math.floor(((q.t - CU.extra) % 24000) * 0.06) + 360; s.sendSystemMessage(Text.of(String(Math.floor(h / 60) % 24) + ':' + (h % 60 < 10 ? '0' : '') + (h % 60) + ' ' + q.q + (q.por ? ' (' + q.por + ')' : ''))) }); return 1
  })))
})
