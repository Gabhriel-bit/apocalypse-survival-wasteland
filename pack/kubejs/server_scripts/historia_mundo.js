// priority: 30
// El puente entre la historia (historia_motor.js, solo cuentas) y Minecraft: guardado, dónde queda cada cosa, clics, avisos al cliente.
// Para otros scripts:
//   global.histUsa(player, 'habla' | 'usa', id, agachado) -> { tipo, paso }   lo mismo que HM.usa, y ya mostró lo que había que mostrar
//   global.histSitio(server, personaId) -> { x, y, z, lugar } o null          dónde está ahora, con sus `si` resueltos; null: no está, o nadie se acercó todavía
//   global.histMuere(server, personaId)   global.histEvento(player, nombre, n)   global.histHecho(player, paso)   global.histLugar(server, lugarId) -> { x, z, hay } o null
// Guardado: server.persistentData.apoc_historia, un texto por clave: j:<uuid>, g:<grupo>, m (motor), l:<lugar> = x,z,hay, b:<lugar> = dónde quedó cada marca, viejas = marcas por sacar.
// Dentro de funciones es var (Rhino).

var HWM = global.HIST
var HW = { PD: 'apoc_historia', CANAL: 'apoc_historia', mem: {}, ctx: {}, viva: {}, mide: null, base: {}, luz: {}, junto: {}, quiere: null, err: {}, llave: {}, libro: null, marcado: {}, viejas: null, tick: 0, ms: 0, n: 0, on: true, CERCA: 72, POR_TICK: 3000 }
var HW_BP = Java.loadClass('net.minecraft.core.BlockPos'), HW_AABB = Java.loadClass('net.minecraft.world.phys.AABB'), HW_HM = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'), HW_CP = Java.loadClass('net.minecraft.world.level.ChunkPos')

function hwErr(donde, e) { if (HW.err[donde]) return; HW.err[donde] = String(e); console.error('[Historia] ' + donde + ': ' + e) }
function hwPD(server) { var pd = server.persistentData; if (!pd.contains(HW.PD)) pd.put(HW.PD, NBT.compoundTag()); return pd.getCompound(HW.PD) }
function hwLee(server, k) { return String(hwPD(server).getString(k)) }
function hwGuarda(server, k, v) { hwPD(server).putString(k, String(v)) }
function hwDia(server) { return Math.floor(Number(server.overworld().getDayTime()) / 24000) }

// ---------- un ctx por jugador; el del mundo sirve para los `si` de marcas y personas ----------
function hwCtxNuevo(server, u) {
  var c = { uuid: u, mem: HW.mem, p: null, g: '', desde: hwDia(server) }
  c.grupo = () => c.g
  c.lee = k => hwLee(server, k)
  c.guarda = (k, v) => { hwGuarda(server, k, v) }
  c.dia = () => hwDia(server)
  c.hora = () => Number(server.overworld().getDayTime()) % 24000
  c.minuto = () => Math.floor(Number(server.overworld().getDayTime()) / 1200)
  c.entro = () => c.desde
  c.reloj = () => Number(Date.now())
  c.etapa = s => c.p != null && c.p.stages.has(s)
  c.cine = n => c.p != null && Number(c.p.persistentData.getCompound('apoc_cine').getInt(n)) == 1
  c.dist = id => {
    if (c.p == null || String(c.p.level.dimension) != 'minecraft:overworld') return 99999
    var l = global.histLugar(server, id), x, z
    if (l == null) return 99999
    x = l.x - Number(c.p.getX()); z = l.z - Number(c.p.getZ())
    return Math.sqrt(x * x + z * z)
  }
  c.saca = (id, n) => {
    if (hwCuenta(c.p, id) < n) return false
    server.runCommandSilent('clear ' + c.p.username + ' ' + id + ' ' + n)
    return true
  }
  c.da = (s, l) => { l.forEach(q => { c.p.give(Item.of(q[0], q[1])) }) }
  c.paso = (s, como, op, primera) => { try { hwMuestra(c, s, como, op) } catch (e) { hwErr('mostrar ' + s.id, e) } }
  return c
}
function hwCuenta(p, id) { var n = 0, inv = p.getInventory(), i, it; for (i = 0; i < inv.getContainerSize(); i++) { it = inv.getItem(i); if (String(it.getId()) == id) n += Number(it.getCount()) } return n }
function hwGrupo(p) { try { var t = eqpTime(p); return t == null ? '' : String(t.getId()) } catch (e) { hwErr('grupo', e); return '' } }
function hwCtx(p) {
  var u = String(p.getUuid()), c = HW.ctx[u]
  if (!c) c = HW.ctx[u] = hwCtxNuevo(p.server, u)
  c.p = p; c.g = hwGrupo(p)
  return c
}
function hwCtxMundo(server) { return HW.ctx['@'] || (HW.ctx['@'] = hwCtxNuevo(server, '@')) }

// ---------- lo que ve el jugador ----------
function hwManda(p, d) { p.sendData(HW.CANAL, d) }
// los del mismo grupo que están al lado oyen lo mismo; el mensaje de máquina les llega a todos los del grupo
function hwOyen(c, todos) {
  var r = [c.p], g = c.g
  if (g == '' || g == c.uuid) return r
  c.p.server.players.forEach(o => { if (String(o.getUuid()) == c.uuid || hwGrupo(o) != g) return; if (todos || (o.level == c.p.level && Number(o.distanceToEntity(c.p)) < 32)) r.push(o) })
  return r
}
function hwDice(c, l) { if (l.length) hwOyen(c, false).forEach(o => hwManda(o, { a: 'dice', l: JSON.stringify(l), n: String(o.username) })) }
// el tono: re, re, re y un la grave . Al amanecer vuelve al revés: el la y los tres re. [ticks, altura]
var HW_NOTAS = { 'apocalypse_historia:tone': [[0, 0.794], [14, 0.794], [28, 0.794], [42, 0.595]], 'apocalypse_historia:tone_back': [[0, 0.595], [20, 0.794], [34, 0.794], [48, 0.794]] }
function hwSuena(p, id, vol) {
  (HW_NOTAS[id] || [[0, 1]]).forEach(n => {
    var toca = () => { if (!p.isRemoved()) p.server.runCommandSilent('execute as ' + p.username + ' at @s run playsound ' + id + ' master @s ~ ~ ~ ' + (vol || 1) + ' ' + n[1]) }
    if (n[0] == 0) toca(); else p.server.scheduleInTicks(n[0], toca)
  })
}
function hwSon(id) { return id.replace('apocalypse:historia.', 'apocalypse_historia:') }
function hwMuestra(c, s, como, op) {
  var l = como != 'tarde' && op ? [].concat(op.dice || []) : HWM.lineas(c, s, como, op)
  if (como == 'tarde') { hwDice(c, l); return }
  var visto = s.cine && global.cineSolo ? global.cineSolo(c.p, s.cine) : false
  // una escena con cartel es del grupo entero: a quien la ve no se le repiten ni el sonido ni el cartel
  var ve = {}; if (s.cine && s.cartel.length && global.cineSolo) hwOyen(c, true).forEach(o => { ve[String(o.getUuid())] = o == c.p ? visto : global.cineSolo(o, s.cine) })
  var sin = o => !ve[String(o.getUuid())]
  if (s.son) hwOyen(c, false).filter(sin).forEach(o => hwSuena(o, hwSon(s.son)))
  if (s.cartel.length) hwOyen(c, true).filter(sin).forEach(o => hwManda(o, { a: 'cartel', l: JSON.stringify(s.cartel), n: String(o.username) }))
  if (s.papel) hwPapel(c.p, s.papel)
  if (s.cinta) hwCinta(c.p, s.cinta)
  if (s.efecto) hwEfecto(c, s.efecto)
  if (!visto) hwDice(c, l)
}
function hwTiene(p, item, clave, v) { var inv = p.getInventory(), i, it; for (i = 0; i < inv.getContainerSize(); i++) { it = inv.getItem(i); if (String(it.getId()) == item && it.nbt != null && String(it.nbt.getString(clave)) == String(v)) return true } return false }
function hwPapel(p, k) {
  if (!hwTiene(p, 'minecraft:paper', 'historia', k)) p.give(Item.of('minecraft:paper').withNBT({ historia: k }).withName(Text.translate(k + '.title')))
  hwManda(p, { a: 'papel', k: k })
}
function hwCinta(p, n) {
  if (!hwTiene(p, 'apocalypse:story_tape', 'n', n)) p.give(Item.of('apocalypse:story_tape').withNBT({ n: String(n) }).withName(Text.translate('apocalypse.story.tape.' + n + '.title')))
  hwSuena(p, 'apocalypse_historia:tape'); hwManda(p, { a: 'cinta', k: 'apocalypse.story.tape.' + n })
}
ItemEvents.rightClicked('minecraft:paper', event => { var t = event.item.nbt; if (t != null && t.contains('historia')) hwManda(event.player, { a: 'papel', k: String(t.getString('historia')) }) })
ItemEvents.rightClicked('apocalypse:story_tape', event => { var t = event.item.nbt; if (t != null && t.contains('n')) hwCinta(event.player, String(t.getString('n'))) })
function hwEfecto(c, e) {
  var s = c.p.server, p = c.p
  if (e == 'golpes') [0, 34, 68].forEach(t => { s.scheduleInTicks(t + 1, () => { if (!p.isRemoved()) hwSuena(p, 'apocalypse_historia:knock') }) })
  else if (e == 'grandes') hwOyen(c, true).forEach(o => hwSuena(o, 'apocalypse_historia:steps'))
  else hwOyen(c, true).forEach(o => hwManda(o, { a: e, o: HWM.cumple(c, { vivo: 'odell' }) ? 1 : 0, s: String(HWM.dato(c, 'sayre')) }))
}

// ---------- la puerta para los demás scripts ----------
global.histUsa = (p, clase, id, agachado) => {
  var c = hwCtx(p), r
  if (!HW.on) return { tipo: 'nada', paso: null }
  HWM.revisaGrupo(c); HWM.despierta(c)
  r = HWM.usa(c, clase, id, agachado === true)
  var mk = clase == 'usa' ? HWM.marcas[id] : null, w = mk && mk.cuenta && (r.tipo == 'nada' || r.tipo == 'repite') ? mk.cuenta.filter(q => HWM.cumple(hwCtxMundo(p.server), q.si))[0] : null
  if (w) { hwDice(c, w.dice); return r }
  if (r.tipo == 'pregunta') hwManda(p, { a: 'pregunta', l: JSON.stringify(r.va ? [] : r.paso.dice), q: r.paso.pregunta, o1: r.paso.elige[r.va].texto, o2: r.paso.elige.length > 2 ? 'apocalypse.historia.other' : r.paso.elige[1].texto, n: String(p.username) })
  else if (r.tipo == 'falta') { var e = hwEntrega(r.paso); hwManda(p, { a: 'falta', i: String(Item.of(e[0]).getDescriptionId()), c: e[1] || 1 }) }
  else if (r.tipo == 'repite') {
    if (r.paso.papel) hwPapel(p, r.paso.papel)
    if (r.paso.cinta) hwCinta(p, r.paso.cinta)
    if (r.paso.cartel.length) hwManda(p, { a: 'cartel', l: JSON.stringify(r.paso.cartel), n: String(p.username) })
    var l = HWM.lineas(c, r.paso, 'normal', null)
    if (l.length) hwManda(p, { a: 'dice', l: JSON.stringify(l), n: String(p.username) })
  }
  return r
}
function hwEntrega(s) { var l = Array.isArray(s.cuando) ? s.cuando : [s.cuando], i; for (i = 0; i < l.length; i++) if (l[i].entrega) return l[i].entrega; return ['minecraft:air', 1] }
global.histEvento = (p, nombre, n) => { HWM.cuenta(hwCtx(p), 'evento:' + nombre, n || 1) }
global.histHecho = (p, id) => HWM.hecho(hwCtx(p), id)
global.histOlvida = (server, p) => { var x = hwCtx(p); ['j:' + x.uuid, 'g:' + x.g, 'm'].forEach(k => { hwPD(server).remove(k); delete HW.mem[k] }) }      // solo para pruebas: borra también lo del mundo
global.histMuere = (server, id) => { HWM.muere(hwCtxMundo(server), id) }

// ---------- dónde queda cada lugar ----------
// El sitio se guarda la primera vez que se sabe: si el valle cambiara de cuentas en una versión nueva, la historia de ese mundo no se muda.
// El valle publica su lista de lugares (VD.r) antes de ponerles el edificio: hasta que termina, lo que dice es provisorio y no se puede guardar.
function hwListo() { return typeof VD != 'undefined' && !!VD.r && !!VD.r.lugares && !VD.C && VD.fase != 'error' }
// lo que dice el valle ahora: { x, z, hay, zf }, o null si todavía no se sabe
function hwMira(server, id) {
  var l = HWM.lugares[id], q = null, r = null, i, a, sp
  if (l.lab) { q = lzLab(server); return { x: Number(q[0]), z: Number(q[1]), hay: true } }
  if (l.pieza) {                                                                   // un edificio que el mapa pone junto a otro: su sitio sale de los datos del valle
    if (!hwListo()) return null
    VD.r.lugares.forEach(o => { if (o.id == l.pieza[0] && o.fs) o.fs.forEach(f => { if (String(f[0]) == l.pieza[1]) r = { x: f[1] * 16 + l.pieza[2] * 8, z: f[2] * 16 + l.pieza[3] * 8, hay: true, zf: f[2] * 16 + 4 } }) })
    if (r != null) return r
  }
  if (l.cerca_de) { q = global.histLugar(server, l.cerca_de); return q == null ? null : { x: q.x + l.dx, z: q.z + l.dz, hay: false } }
  if (hwListo()) q = VD.r.lugares.filter(o => o.id == l.valle)[0]
  else {
    // Larkin se reserva cuando nace el mundo, minutos antes que el resto: la parada ya se sabe, y es la misma pieza donde despierta el jugador (cine_larkin.js)
    if (typeof VD == 'undefined' || !VD.antes) return null
    q = { id: l.valle }; vlLarkinLugares([q], VD.antes.k)
    if (!q.f) return null
  }
  if (q) return { x: Math.round(q.x), z: Math.round(q.z), hay: !!q.f, zf: q.f ? Math.round(q.f[2] * 16 + (q.z - q.f[2] * 16) * 2 + 2) : 0 }
  // el valle no le encontró sitio: va en un anillo alrededor del inicio, siempre el mismo
  sp = server.overworld().getSharedSpawnPos(); a = 0; for (i = 0; i < id.length; i++) a = (a * 31 + id.codePointAt(i)) % 360
  r = { x: Math.round(Number(sp.getX()) + 420 * Math.cos(a / 57.2958)), z: Math.round(Number(sp.getZ()) + 420 * Math.sin(a / 57.2958)), hay: false }
  console.warn('[Historia] el valle no tiene sitio para ' + id + ': marcador simple en ' + r.x + ', ' + r.z)
  return r
}
global.histLugar = (server, id) => {
  if (HW.luz[id]) return HW.luz[id]
  var l = HWM.lugares[id], t = hwLee(server, 'l:' + id), q, r
  if (!l) return null
  if (l.muro) return String(HWM.mundo(hwCtxMundo(server)).d.muro) == 'si' ? { x: Number(server.persistentData.getInt('apoc_am_x')), z: Number(server.persistentData.getInt('apoc_am_z')), hay: true } : null
  if (t != '' && t.indexOf('NaN') < 0) {                                            // hubo mundos que guardaron 'NaN,NaN': se calcula de nuevo
    q = t.split(','); r = { x: Number(q[0]), z: Number(q[1]), hay: q[2] == '1', zf: Number(q[3]) }
    if (!r.hay && typeof VD != 'undefined' && VD.C) return null                    // sin edificio, y el valle se está calculando: puede que sí lo tenga
    if (r.hay || !hwCorrige(server, id, r)) return HW.luz[id] = r
  }
  r = hwMira(server, id)
  if (r == null) return null
  if (!r.zf) r.zf = r.z + 6
  hwGuarda(server, 'l:' + id, r.x + ',' + r.z + ',' + (r.hay ? 1 : 0) + ',' + r.zf)
  return HW.luz[id] = r
}
// ---------- mundos donde quedó guardado el sitio provisorio ----------
// Quedó «sin edificio» y el valle sí lo tiene: se toma de nuevo, si ahí nadie hizo nada todavía. Los pasos hechos se guardan aparte y no se tocan.
function hwCorrige(server, id, r) {
  var n, k
  if (!hwListo() || HWM.lugares[id].lab) return false
  n = hwMira(server, id)
  if (hwLee(server, 'l:' + id) == '') return true                                  // se corrigió recién, junto con el lugar del que depende
  if (n == null || !n.hay) return false
  if (hwAvanzo(server, id)) { console.info('[Historia] ' + id + ': su edificio está en ' + n.x + ', ' + n.z + ', pero ya se jugó en ' + r.x + ', ' + r.z + ': queda ahí'); return false }
  hwSuelta(server, id, r)
  for (k in HWM.lugares) if (HWM.lugares[k].cerca_de == id) { var t = hwLee(server, 'l:' + k).split(','); if (t[2] == '0' && !hwAvanzo(server, k)) hwSuelta(server, k, { x: Number(t[0]), z: Number(t[1]), zf: Number(t[3]) }) }      // el que se cuenta desde este
  console.info('[Historia] ' + id + ': estaba guardado sin edificio en ' + r.x + ', ' + r.z + '; pasa al suyo, en ' + n.x + ', ' + n.z)
  return true
}
// ¿alguien de este mundo hizo un paso en ese lugar? Los que se cumplen solos porque pasó su día no cuentan
function hwAvanzo(server, id) {
  var c = hwCtxNuevo(server, '@@'), w = HWM.mundo(hwCtxMundo(server)), k
  c.mem = { m: w, 'j:@@': w }                                                      // `hecho` vale acá por lo que hizo cualquiera
  var persona = n => { var e = HWM.personas[n] ? HWM.personas[n].esta.filter(q => HWM.cumple(c, q.si))[0] : null; return !!e && e.lugar == id }
  var marca = n => !!HWM.marcas[n] && HWM.marcas[n].lugar == id
  var ahi = q => { if (Array.isArray(q)) return q.some(ahi); if (!q || q.no) return false; if (q.alguna) return q.alguna.some(ahi); return q.llega == id || (q.mata !== undefined && q.en == id) || (q.usa !== undefined && marca(q.usa)) || (q.habla !== undefined && persona(q.habla)) || (q.entrega !== undefined && (q.a !== undefined ? persona(q.a) : marca(q.en))) }
  for (k in w.h) if (HWM.pasos[k] && ahi(HWM.pasos[k].cuando) && !(HWM.pasos[k].tarde !== undefined && HWM.cumple(c, HWM.pasos[k].tarde))) return true
  return false
}
// olvida el sitio; lo que se había puesto ahí se saca cuando alguien pase cerca (hwBarre)
function hwSuelta(server, id, l) {
  var b = hwBase(server, id) || {}, L = HWM.lugares[id], o = hwLee(server, 'o:' + id).split(','), v = hwViejas(server), k
  for (k in b) if (k.charAt(0) == 'm' && b[k]) v.push([k.substring(2), b[k][0], b[k][1], b[k][2]])
  if (L.cartel && hwLee(server, 's:' + id) != '') v.push(['@' + L.cartel, l.x - 2, 0, o.length == 3 ? Number(o[2]) + L.obra[0].mide[1] + 2 : l.zf + 3])
  hwGuarda(server, 'viejas', JSON.stringify(v))
  ;['l:', 'b:', 'o:', 's:'].forEach(q => { hwPD(server).remove(q + id) })
  delete HW.luz[id]; delete HW.base[id]; if (HW.mide != null && HW.mide.id == id) HW.mide = null
  for (k in HWM.marcas) if (HWM.marcas[k].lugar == id) delete HW.viva[k]
}
function hwViejas(server) { if (HW.viejas == null) { var t = hwLee(server, 'viejas'); HW.viejas = t == '' ? [] : JSON.parse(t) } return HW.viejas }
function hwBarre(server) {
  var lv = server.overworld(), v = hwViejas(server), q
  if (!v.length) return
  q = v.filter(o => {
    var y, i, n = 'apocalypse:place_' + o[0].substring(1)
    if (!lv.areEntitiesLoaded(HW_CP.asLong(Math.floor(o[1] / 16), Math.floor(o[3] / 16)))) return true
    if (o[0].charAt(0) != '@') { hwDeMarca(lv, o[0], [o[1], o[2], o[3]]).forEach(e => e.discard()); return false }
    y = hwSuelo(lv, o[1], o[3]); for (i = y - 2; i <= y + 1; i++) if (String(lv.getBlockState(new HW_BP(o[1], i, o[3])).getBlock().getId()) == n) server.runCommandSilent('execute in minecraft:overworld run setblock ' + o[1] + ' ' + i + ' ' + o[3] + ' air')
    return false
  })
  if (q.length != v.length) { HW.viejas = q; hwGuarda(server, 'viejas', JSON.stringify(q)) }
}

// ---------- dónde queda cada marca y cada persona dentro del lugar ----------
// en un mundo de antes, quien quedó en el marcador de afuera y ahora tiene su punto adentro del lote se vuelve a ubicar
function hwBase(server, id) {
  if (HW.base[id] === undefined) {
    var t = hwLee(server, 'b:' + id), b = t == '' ? null : JSON.parse(t)
    if (b && b['@lote']) hwDelLugar(id).forEach(o => { if (o[0].charAt(0) == 'p' && o[1].en && b[o[0]] && Number(b[o[0]][3]) == 2) delete b[o[0]] })
    HW.base[id] = b
  }
  return HW.base[id]
}
function hwDelLugar(id) {
  var r = [], k
  for (k in HWM.marcas) if (HWM.marcas[k].lugar == id) r.push(['m:' + k, HWM.marcas[k]])
  for (k in HWM.personas) HWM.personas[k].esta.forEach((q, i) => { if (q.lugar == id) r.push(['p:' + k + ':' + i, q]) })
  return r
}
function hwLargo(server, id) { if (HWM.lugares[id].muro) return false; var b = hwBase(server, id), l = hwDelLugar(id), i; if (!l.length) return false; if (b == null || (HWM.lugares[id].ancla && b['@lote'] === undefined)) return true; for (i = 0; i < l.length; i++) if (b[l[i][0]] === undefined) return true; return false }
function hwSuelo(lv, x, z) { return Number(lv.getHeight(HW_HM.MOTION_BLOCKING_NO_LEAVES, x, z)) }
function hwDuro(lv, x, y, z) { return lv.getBlockState(new HW_BP(x, y, z)).blocksMotion() }
function hwLado(lv, x, y, z) { return [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(o => !hwDuro(lv, x + o[0], y, z + o[1]))[0] }
function hwCabe(lv, x, y, z) { return hwDuro(lv, x, y - 1, z) && !hwDuro(lv, x, y, z) && !hwDuro(lv, x, y + 1, z) }
// Edificio provisorio: una construcción que ya trae otro mod, puesta con `place template` la primera vez que alguien se acerca (docs/HISTORIA.md, `obra`).
// Devuelve false si todavía no se puede (faltan trozos por cargar). En un terreno muy desparejo, o donde ya hubo gente 20 minutos, no se pone nada: queda el marcador simple.
function hwObra(server, id, l) {
  var L = HWM.lugares[id], lv = server.overworld(), hs = [], quieto = true, i, o, x, z, y, a, t = Number(Date.now()), t0 = hwLee(server, 'o:' + id)
  if (!L.obra || l.hay || t0 != '') { if (t0 != '' && t0 != 'no') { a = t0.split(','); l.obra = { x: Number(a[0]), y: Number(a[1]), z: Number(a[2]), g: 0 } } return true }
  for (i = 0; i < L.obra.length; i++) {
    o = L.obra[i]
    for (x = l.x + o.en[0]; x < l.x + o.en[0] + o.mide[0] + 15; x += 16) for (z = l.z + o.en[1]; z < l.z + o.en[1] + o.mide[1] + (i == 0 ? 32 : 15); z += 16) if (!lv.hasChunk(Math.floor(x / 16), Math.floor(z / 16))) return false
  }
  o = L.obra[0]
  for (x = 0; x <= o.mide[0]; x += 8) for (z = 0; z <= o.mide[1]; z += 8) hs.push(hwSuelo(lv, l.x + o.en[0] + x, l.z + o.en[1] + z))
  for (x = 0; x < o.mide[0]; x += 16) for (z = 0; z < o.mide[1]; z += 16) if (Number(lv.getChunk(Math.floor((l.x + o.en[0] + x) / 16), Math.floor((l.z + o.en[1] + z) / 16)).getInhabitedTime()) > 24000) quieto = false
  hs.sort((p, q) => p - q); y = hs[Math.floor(hs.length / 2)]
  if (!quieto || hs[hs.length - 1] - hs[0] > 14) { hwGuarda(server, 'o:' + id, 'no'); console.info('[Historia] ' + id + ': sin edificio provisorio (' + (quieto ? 'desnivel de ' + (hs[hs.length - 1] - hs[0]) : 'ya hubo gente') + ')'); return true }
  L.obra.forEach((q, n) => { var yy = n == 0 ? y : hwSuelo(lv, l.x + q.en[0] + Math.floor(q.mide[0] / 2), l.z + q.en[1] + Math.floor(q.mide[1] / 2)); server.runCommandSilent('place template ' + q.de + ' ' + (l.x + q.en[0]) + ' ' + (yy - 1) + ' ' + (l.z + q.en[1])) })
  l.obra = { x: l.x + o.en[0], y: y - 1, z: l.z + o.en[1], g: 0 }
  hwGuarda(server, 'o:' + id, l.obra.x + ',' + l.obra.y + ',' + l.obra.z)
  console.info('[Historia] ' + id + ': edificio provisorio en ' + l.obra.x + ' ' + l.obra.y + ' ' + l.obra.z + ', desnivel ' + (hs[hs.length - 1] - hs[0]) + ', ' + (Number(Date.now()) - t) + ' ms')
  return true
}
// empieza a buscar los muebles de un lugar; sigue de a poco en hwMideSigue
function hwMideEmpieza(server, id) {
  var lv = server.overworld(), l = global.histLugar(server, id), L = HWM.lugares[id], r = 26, x, z, y = 999, q = {}, hay = {}, b
  if (l == null || (L.lab && !server.persistentData.getBoolean('apoc_lab_colocado'))) return            // el laboratorio aparece más tarde
  for (x = l.x - r; x <= l.x + r; x += 13) for (z = l.z - r; z <= l.z + r; z += 13) if (!lv.hasChunk(Math.floor(x / 16), Math.floor(z / 16))) return
  if (hwBase(server, id) == null && !hwObra(server, id, l)) return
  if (L.obra) hwObra(server, id, l)
  ;[[-r, -r], [r, -r], [-r, r], [r, r]].forEach(o => { y = Math.min(y, hwSuelo(lv, l.x + o[0], l.z + o[1])) })
  hwDelLugar(id).forEach(o => { (o[1].busca || []).forEach(n => { q[n] = 1 }) })
  if (L.ancla) q[L.ancla[0]] = 1
  // un mueble apoyado sobre otro es otro bloque, apocalypse:low_<nombre>, y el que ya revisaron también (searched_): valen lo mismo
  for (b in q) [b].concat(['low_', 'searched_', 'searched_low_'].map(k => b.replace('doomsday_decoration:', 'apocalypse:' + k))).forEach(n => { try { var o = Block.getBlock(n); if (o != null && String(o.getId()) == n) hay[o.hashCode()] = b } catch (e) { hwErr('block ' + n, e) } })
  HW.mide = { id: id, i: 0, n: 2 * r + 1, x0: l.x - r, z0: l.z - r, y0: L.lab ? Number(server.persistentData.getInt('apoc_lab_y')) - 3 : y - 12, ny: L.lab ? 20 : l.hay || L.ancla ? 40 : 0, suelo: L.lab ? Number(server.persistentData.getInt('apoc_lab_y')) : y, busca: hay, vi: {}, tapa: {} }
}
function hwMideSigue(server) {
  var m = HW.mide, lv = server.overworld(), t = m.n * m.n * m.ny, f = Math.min(t, m.i + HW.POR_TICK), a, b, st, n, x, y, z
  for (; m.i < f; m.i++) {
    a = m.i % (m.n * m.n); y = m.y0 + Math.floor(m.i / (m.n * m.n)); x = m.x0 + a % m.n; z = m.z0 + Math.floor(a / m.n)
    st = lv.getBlockState(new HW_BP(x, y, z))
    if (st.isAir()) continue
    b = m.busca[st.getBlock().hashCode()]
    if (b === undefined) continue
    n = hwLado(lv, x, y, z) ? m.vi : m.tapa                                       // primero los que tienen un lado libre: a los de adentro de una pared no se llega
    n = n[b] || (n[b] = []); if (n.length < 24) n.push([x, y, z])
  }
  if (m.i >= t) { for (b in m.tapa) m.vi[b] = (m.vi[b] || []).concat(m.tapa[b]); HW.mide = null; hwReparte(server, m) }
}
// reparte lo encontrado. Primero el sitio exacto del lote; después el mueble; y si no hay, una fila frente al lugar
// un punto del lote dibujado, en la pieza ya girada. g: 0 sin girar, 1 media vuelta, 2 un cuarto, 3 tres cuartos (0 y 1 son los que ya están guardados en los mundos)
function hwGira(W, g, x, z) { return g == 1 ? [W[0] - 1 - x, W[1] - 1 - z] : g == 2 ? [W[1] - 1 - z, x] : g == 3 ? [z, W[0] - 1 - x] : [x, z] }
function hwReparte(server, m) {
  var lv = server.overworld(), id = m.id, L = HWM.lugares[id], l = global.histLugar(server, id), r = hwBase(server, id) || {}, lote = null, usado = {}, fila = 0, todo = hwDelLugar(id), k
  if (L.ancla && m.vi[L.ancla[0]]) m.vi[L.ancla[0]].forEach(q => {
    var g, a
    for (g = 0; !lote && g < (L.giros || 2); g++) { a = hwGira(L.lote, g, L.ancla[1], L.ancla[3]); if (((q[0] - a[0]) % 16 + 16) % 16 == 0 && ((q[2] - a[1]) % 16 + 16) % 16 == 0) lote = { x: q[0] - a[0], y: q[1] - L.ancla[2], z: q[2] - a[1], g: g } }
  })
  if (!lote && l.obra) lote = l.obra
  if (lote) r['@lote'] = [lote.x, lote.y, lote.z, Number(lote.g)]
  else if (L.ancla) r['@lote'] = null                                               // ya se buscó y no está: no se vuelve a buscar
  for (k in r) if (r[k]) usado[r[k].join()] = 1
  todo.forEach(o => {
    var n = o[0], d = o[1], persona = n.charAt(0) == 'p', q = null, i, j, v, c, y, en = lote && lote === l.obra && d.en_obra || d.en
    if (r[n] !== undefined) return
    if (en && lote) {
      v = hwGira(L.lote, Number(lote.g), en[0], en[2]); q = [lote.x + v[0], lote.y + en[1], lote.z + v[1]]
      if (en[1] < 0) q[1] = hwSuelo(lv, q[0], q[2])                // al aire libre: sobre el terreno que haya
      if (en[3]) q.push(1)                                          // sobre una mesa
    }
    for (i = 0; q == null && d.busca && i < d.busca.length; i++) {
      v = m.vi[d.busca[i]] || []
      for (j = 0; q == null && j < v.length; j++) {
        if (persona) { for (c = 0; q == null && c < 8; c++) { y = [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]][c]; if (hwCabe(lv, v[j][0] + y[0], v[j][1], v[j][2] + y[1]) && !usado[[v[j][0] + y[0], v[j][1], v[j][2] + y[1]].join()]) q = [v[j][0] + y[0], v[j][1], v[j][2] + y[1]] } }
        else if (!usado[v[j].join()]) q = v[j].concat([1])                                               // el 1: está sobre un mueble
      }
    }
    if (q == null && d.en_centro) for (y = m.suelo - 3; q == null && y < m.suelo + 12; y++) if (hwCabe(lv, l.x + d.en_centro[0], y, l.z + d.en_centro[1])) q = [l.x + d.en_centro[0], y, l.z + d.en_centro[1]]
    if (q == null) { i = l.x + (fila % 2 ? 1 : -1) * Math.ceil(fila / 2) * 3 + (persona ? 1 : 0); j = l.zf + (persona ? 2 : 0); fila++; q = [i, hwSuelo(lv, i, j), j, 2] }      // el 2: marcador simple
    r[n] = q; usado[q.join()] = 1; usado[q.slice(0, 3).join()] = 1
  })
  HW.base[id] = r; hwGuarda(server, 'b:' + id, JSON.stringify(r))
  if (L.cartel && !l.hay && hwLee(server, 's:' + id) == '') { k = l.obra ? l.obra.z + L.obra[0].mide[1] + 2 : l.zf + 3; hwGuarda(server, 's:' + id, '1'); server.runCommandSilent('setblock ' + (l.x - 2) + ' ' + hwSuelo(lv, l.x - 2, k) + ' ' + k + ' apocalypse:place_' + L.cartel + '[facing=south]') }
  console.info('[Historia] ' + id + ': ' + todo.length + ' sitios, ' + fila + ' con marcador simple' + (L.ancla ? lote ? ', lote ' + r['@lote'] : ', sin el lote' : ''))
}
// ---------- las tres noches de la señal: quién viene ----------
// El mundo sabe si hay gente en el muro (dato `muro`): desde que cae la segunda noche hasta un día después de ganar. Si la señal se cae, se vuelven a su casa.
// Da también las etapas hist_noche_1 y hist_noche_2 cuando EMPIEZA cada noche, y hist_noche_3 a las 3 de la mañana de la tercera, con la horda todavía encima.
// Las amanhecer_N de lazaro.js llegan cuando la noche ya terminó.
function hwNoches(s) {
  var pd = s.persistentData, t = Number(s.overworld().getDayTime()), h = t % 24000, n = pd.getInt('apoc_am_noites'), va = pd.getBoolean('apoc_am_ativo'), noche = h >= 13000 && h < 23000, m, v
  if (!pd.contains('apoc_am_x')) return
  m = HWM.mundo(hwCtxMundo(s))
  v = (va && (n >= 2 || (n == 1 && noche))) || (pd.getBoolean('apoc_am_vencido') && t < (pd.getInt('apoc_am_noite') + 2) * 24000) ? 'si' : 'no'
  if (String(m.d.muro) != v) { m.d.muro = v; hmGuarda(hwCtxMundo(s), 'm'); HW.junto = {} }
  s.players.forEach(p => {
    if (!p.stages.has('hist_noche_1') && ((va && noche) || p.stages.has('amanhecer_1'))) progStage(p, 'hist_noche_1', null)
    if (!p.stages.has('hist_noche_2') && ((va && noche && n >= 1) || p.stages.has('amanhecer_2'))) progStage(p, 'hist_noche_2', null)
    if (!p.stages.has('hist_noche_3') && ((va && noche && n >= 2 && h >= 21000) || p.stages.has('amanhecer_ok'))) progStage(p, 'hist_noche_3', null)
  })
}
// un sitio al aire libre alrededor de la señal, distinto para cada uno; se busca una vez por noche
function hwJunto(server, n) {
  var l = global.histLugar(server, 'muro'), lv = server.overworld(), y0, r, g, a, x, y, z
  if (l == null || !lv.hasChunk(Math.floor(l.x / 16), Math.floor(l.z / 16))) return null
  if (HW.junto[n]) return HW.junto[n]
  y0 = hwSuelo(lv, l.x, l.z)
  for (r = 5; r <= 23; r += 3) for (g = 0; g < 5; g++) {
    a = (n * 60 + g * 12) / 57.2958; x = Math.round(l.x + r * Math.cos(a)); z = Math.round(l.z + r * Math.sin(a))
    if (!lv.hasChunk(Math.floor(x / 16), Math.floor(z / 16))) continue
    y = hwSuelo(lv, x, z)
    if (Math.abs(y - y0) <= 8 && hwCabe(lv, x, y, z) && !HW_K.some(k => HW.junto[k] && Math.abs(HW.junto[k][0] - x) < 2 && Math.abs(HW.junto[k][2] - z) < 2)) return HW.junto[n] = [x, y, z]
  }
  return null
}
var HW_K = [0, 1, 2, 3, 4, 5]
global.histSitio = (server, id) => {
  var p = HWM.personas[id], c = hwCtxMundo(server), i, b, q
  if (!p) return null
  for (i = 0; i < p.esta.length; i++) if (HWM.cumple(c, p.esta[i].si)) {
    if (p.esta[i].puesto !== undefined) { q = hwJunto(server, p.esta[i].puesto); return q == null ? null : { x: q[0] + 0.5, y: q[1], z: q[2] + 0.5, lugar: p.esta[i].lugar } }
    b = hwBase(server, p.esta[i].lugar); q = b == null ? undefined : b['p:' + id + ':' + i]
    return q === undefined ? null : { x: q[0] + 0.5, y: q[1], z: q[2] + 0.5, lugar: p.esta[i].lugar }
  }
  return null
}

// ---------- marcas en el mundo ----------
var HW_ECHADO = /paper|book|tape|hook/
// qué se ve en la marca ahora: fijo, o según lo que pasó en el mundo
function hwCosa(server, m) { if (!Array.isArray(m.cosa)) return m.cosa || ''; var o = m.cosa.filter(q => HWM.cumple(hwCtxMundo(server), q.si))[0]; return o ? o.cosa : '' }
function hwPone(server, k, m, q) {
  var x = q[0] + 0.5, z = q[2] + 0.5, y = q[1], cosa = hwCosa(server, m), tag = 'Tags:["apoc_hist","hist.' + k + '","cosa.' + cosa + '"]', alto = 0, f = v => Number(v).toFixed(3), st
  if (q[3] == 1) { try { st = server.overworld().getBlockState(new HW_BP(q[0], q[1], q[2])); alto = Number(st.getShape(server.overworld(), new HW_BP(q[0], q[1], q[2])).bounds().maxY) } catch (e) { alto = 1 } }
  if (q[3] == 2 && !cosa) cosa = 'minecraft:paper'
  if (cosa && String(server.overworld().getBlockState(new HW_BP(q[0], q[1], q[2])).getBlock().getId()) == cosa) cosa = ''      // el edificio ya trae el objeto de verdad (el farol del puerto)
  server.runCommandSilent('summon minecraft:interaction ' + f(x) + ' ' + f(y - 0.05) + ' ' + f(z) + ' {width:1.12f,height:' + f(Math.max(1.1, alto + 0.2)) + 'f,response:1b,' + tag + '}')
  if (cosa && q[3] == 1 && hwDuro(server.overworld(), q[0], q[1] + 1, q[2])) { st = hwLado(server.overworld(), q[0], q[1], q[2]); if (st) { x += st[0] * 0.8; z += st[1] * 0.8; alto = 0 } }      // con algo encima, la cosa va al costado
  if (cosa) server.runCommandSilent('summon minecraft:item_display ' + f(x) + ' ' + f(y + alto + (HW_ECHADO.test(cosa) ? 0.03 : 0.3)) + ' ' + f(z) + ' {item:{id:"' + cosa + '",Count:1b},item_display:"fixed",transformation:{translation:[0f,0f,0f],scale:[0.6f,0.6f,0.6f],left_rotation:' + (HW_ECHADO.test(cosa) ? '[0.7071068f,0f,0f,0.7071068f]' : '[0f,0f,0f,1f]') + ',right_rotation:[0f,0f,0f,1f]},' + tag + '}')
}
function hwDeMarca(lv, k, q) {
  var l = lv.getEntitiesWithin(new HW_AABB(q[0] - 1, q[1] - 2, q[2] - 1, q[0] + 2, q[1] + 3, q[2] + 2)), r = [], i
  for (i = 0; i < l.size(); i++) if (l.get(i).getTags().contains('hist.' + k)) r.push(l.get(i))
  return r
}
function hwMarcas(server, id) {
  var lv = server.overworld(), b = hwBase(server, id), c = hwCtxMundo(server)
  if (b == null) return
  Object.keys(HWM.marcas).forEach(k => {
    var m = HWM.marcas[k], q = b['m:' + k], quiere, l, v
    if (m.lugar != id || q === undefined || !lv.areEntitiesLoaded(HW_CP.asLong(Math.floor(q[0] / 16), Math.floor(q[2] / 16)))) return
    quiere = HWM.cumple(c, m.si); v = HW.viva[k]
    if (quiere && v && !v.isRemoved() && v.getTags().contains('cosa.' + hwCosa(server, m))) return
    l = hwDeMarca(lv, k, q)
    if (!quiere) { l.forEach(e => e.discard()); delete HW.viva[k]; return }
    v = l.filter(e => String(e.type) == 'minecraft:interaction')
    if (v.length != 1 || !v[0].getTags().contains('cosa.' + hwCosa(server, m))) { l.forEach(e => e.discard()); hwPone(server, k, m, q); v = hwDeMarca(lv, k, q).filter(e => String(e.type) == 'minecraft:interaction') }
    HW.viva[k] = v[0]
  })
}
ItemEvents.entityInteracted(event => {
  if (event.level.isClientSide() || String(event.target.type) != 'minecraft:interaction' || String(event.hand) != 'MAIN_HAND') return
  var it = event.target.getTags().iterator(), t, id = ''
  while (it.hasNext()) { t = String(it.next()); if (t.indexOf('hist.') == 0) id = t.substring(5) }
  if (id == '') return
  try { global.histUsa(event.player, 'usa', id, event.player.isCrouching()) } catch (e) { hwErr('use ' + id, e) }
})

// ---------- la gente de pie (HL.DE_PIE) ----------
// Solo donde está su edificio: sin lote no hay filas. Se cuentan cada dos segundos: el que falta vuelve a su sitio y el que sobra se va.
function hwPieDe(g, e, hay) {
  var it, t, k = null
  if (!e.getTags().contains('apoc_standing')) return
  it = e.getTags().iterator()
  while (it.hasNext()) { t = String(it.next()); if (t.indexOf('pie.' + g + '.') == 0) k = t.substring(5 + g.length) }
  if (k == null) return
  if (hay[k]) e.discard(); else hay[k] = e
}
function hwDePie(server, id) {
  var lv = server.overworld(), b = (hwBase(server, id) || {})['@lote'], W = HWM.lugares[id].lote, c = hwCtxMundo(server), x, z, todos, i
  if (!b) return
  if (!HWM.DE_PIE.some(G => G.lugar == id)) return
  for (x = 0; x < W[0] + 15; x += 16) for (z = 0; z < W[1] + 15; z += 16) if (!lv.areEntitiesLoaded(HW_CP.asLong(Math.floor((b[0] + Math.min(x, W[0] - 1)) / 16), Math.floor((b[2] + Math.min(z, W[1] - 1)) / 16)))) return
  todos = lv.getEntitiesWithin(new HW_AABB(b[0] - 2, b[1] - 4, b[2] - 2, b[0] + W[0] + 2, b[1] + 10, b[2] + W[1] + 2))
  HWM.DE_PIE.forEach(G => {
    var hay = {}, una = false
    if (G.lugar != id) return
    for (i = 0; i < todos.size(); i++) hwPieDe(G.id, todos.get(i), hay)
    HWM.dePie(G, s => HWM.cumple(c, s)).forEach(o => {
      var e = hay[o.n], px = b[0] + (b[3] ? W[0] - 1 - o.en[0] : o.en[0]), py = b[1] + o.en[1], pz = b[2] + (b[3] ? W[1] - 1 - o.en[2] : o.en[2])
      if (o.se_va) {
        if (e && (o.se_va == 'ya' || !server.players.some(p => p.level == lv && Math.abs(Number(p.getX()) - px) < 40 && Math.abs(Number(p.getZ()) - pz) < 40))) e.discard()
        return
      }
      if (e && e.getTags().contains('pose.' + o.pose)) return
      if (e) { if (una) return; una = true; e.discard() }                          // cambian de a uno por vez: así se acuestan los de la mina
      else if (!hwCabe(lv, px, py, pz)) return                                     // ahí hoy hay una pared, o no hay piso
      // la etiqueta va en el mismo summon: el que mira al aparecer ya la ve
      server.runCommandSilent('summon minecraft:armor_stand ' + (px + 0.5) + ' ' + py + ' ' + (pz + 0.5) + ' {Invulnerable:1b,NoBasePlate:1b,DisabledSlots:4144959,Rotation:[' + (o.giro + (b[3] ? 180 : 0)) + 'f,0f],Tags:["apoc_standing","pie.' + G.id + '.' + o.n + '","pose.' + o.pose + '"],CustomName:\'{"text":"","insertion":"de_pie:' + o.n + ':' + o.pose + ':' + (G.carbon ? 1 : 0) + '"}\'}')
    })
  })
}
function hwSeFueron(server, id) {
  if (typeof global.mapaAnota != 'function') return
  HWM.SE_FUERON.forEach(q => {
    var l = global.histLugar(server, id)
    if (q.lugar != id || l == null || !HWM.cumple(hwCtxMundo(server), q.si)) return
    server.players.forEach(p => { if (String(p.level.dimension) == 'minecraft:overworld' && Math.abs(Number(p.getX()) - l.x) < HW.CERCA && Math.abs(Number(p.getZ()) - l.z) < HW.CERCA) global.mapaAnota(p, 'moved', l.x, l.z, 'hist_' + id) })
  })
}

// ---------- puertas de hierro con llave ----------
// La llave no es un objeto: la tiene el mundo desde que alguien hizo el paso. Así nadie la pierde y el que entra tarde también pasa.
// la puerta con llave que hay en ese bloque ({ q: puerta, y: mitad de abajo }), o null. También la usa interagir.js
function hwPuerta(level, x, y, z) {
  var s = level.getServer(), va = null, id, L, b
  if (String(level.dimension) != 'minecraft:overworld') return null
  x = Number(x); y = Number(y); z = Number(z)
  for (id in HWM.lugares) {
    L = HWM.lugares[id]; b = L.puertas ? (hwBase(s, id) || {})['@lote'] : null
    if (b) L.puertas.forEach(q => { if (b[0] + (b[3] ? L.lote[0] - 1 - q.en[0] : q.en[0]) == x && b[2] + (b[3] ? L.lote[1] - 1 - q.en[2] : q.en[2]) == z && (y == b[1] + q.en[1] || y == b[1] + q.en[1] + 1)) va = { q: q, y: b[1] + q.en[1] } })
  }
  return va
}
BlockEvents.rightClicked('minecraft:iron_door', event => {
  if (event.level.isClientSide() || String(event.hand) != 'MAIN_HAND' || String(event.level.dimension) != 'minecraft:overworld') return
  try {
    var s = event.server, lv = event.level, x = Number(event.block.x), z = Number(event.block.z), y, b, va = hwPuerta(lv, x, event.block.y, z), st, u = String(event.player.getUuid())
    if (va == null) return
    y = va.y; va = va.q
    if (!HWM.cumple(hwCtxMundo(s), va.si)) { hwDice(hwCtx(event.player), [va.cerrada]); return }
    st = lv.getBlockState(new HW_BP(x, y, z)); b = String(st).indexOf('open=true') >= 0
    st.getBlock().setOpen(event.player, lv, st, new HW_BP(x, y, z), !b)
    if (!b && !HW.llave[u]) { HW.llave[u] = 1; hwDice(hwCtx(event.player), [va.abre]) }
  } catch (e) { hwErr('door', e) }
})

// ---------- muertes: solo las que algún paso pide ----------
function hwQuiere() {
  var r = {}, mira = c => { if (Array.isArray(c)) { c.forEach(mira); return } if (!c) return; if (c.mata) (r[c.mata] = r[c.mata] || []).push(c.en || ''); if (c.no) mira(c.no); if (c.alguna) c.alguna.forEach(mira) }, id
  for (id in HWM.pasos) { mira(HWM.pasos[id].cuando); mira(HWM.pasos[id].tarde) }
  return r
}
EntityEvents.death(event => {
  if (HW.quiere == null || !HW.on) return
  var e = event.entity, p = event.source.player, c
  if (p == null || !p.isPlayer() || e.isPlayer() || !e.isMonster()) return
  ;[String(e.type), 'muertos'].forEach(k => {
    if (!HW.quiere[k]) return
    c = c || hwCtx(p)
    HW.quiere[k].forEach(l => { if (l == '' || c.dist(l) <= 64) HWM.cuenta(c, 'mata:' + k + (l == '' ? '' : '@' + l), 1) })
  })
})

// ---------- el libro: cada paso hecho marca su quest en el libro del grupo ----------
function hwLibro(c) {
  if (typeof $EqpQuests == 'undefined' || $EqpQuests.INSTANCE == null || !HWM.libro) return
  var h = HWM.avance(c).h, n = Object.keys(h).length, k, s, t, d, u = c.g || c.uuid
  if (HW.libro == null) { HW.libro = {}; t = {}; for (k in HWM.libro) t[HWM.libro[k]] = k; $EqpQuests.INSTANCE.forAllQuests(q => { k = t[String(q.getCodeString())]; if (k !== undefined) HW.libro[k] = q.getTasks().get(0) }) }
  if (HW.marcado[u] === n) return
  d = eqpLivro(u)
  for (k in HWM.libro) { s = HWM.pasos[k]; t = HW.libro[k]; if (t && (h[k] !== undefined || (s.alterna && h[s.alterna] !== undefined)) && Number(d.getProgress(t)) < 1) d.setProgress(t, 1) }
  HW.marcado[u] = n
}

// ---------- ciclo ----------
function hwCerca(server) {
  var r = [], id, l
  for (id in HWM.lugares) { l = global.histLugar(server, id); if (l == null) continue; if (server.players.some(p => String(p.level.dimension) == 'minecraft:overworld' && Math.abs(Number(p.getX()) - l.x) < HW.CERCA && Math.abs(Number(p.getZ()) - l.z) < HW.CERCA)) r.push(id) }
  return r
}
ServerEvents.tick(event => {
  var s = event.server, n = 0, t0, cual
  if (!HW.on) return
  HW.tick++
  if (HW.mide != null) { cual = HW.mide.id; try { hwMideSigue(s) } catch (e) { hwErr('search at ' + cual, e); HW.mide = null } }      // al repartir, HW.mide ya es null
  // la lista de jugadores es de Java: su forEach da solo el jugador, sin el índice
  s.players.forEach(p => {
    if ((HW.tick + n++ * 3) % 20 != 0 || !p.isAlive() || p.isSpectator() || (global.cineOcupado && global.cineOcupado(p))) return
    t0 = Number(Date.now())
    try { HWM.ciclo(hwCtx(p)) } catch (e) { hwErr('ciclo', e) }
    try { hwLibro(hwCtx(p)) } catch (e) { hwErr('book', e) }
    HW.ms = Math.max(HW.ms, Number(Date.now()) - t0); HW.n++
  })
  if (HW.tick % 40 == 7) {
    try { hwNoches(s) } catch (e) { hwErr('nights', e) }
    try { hwBarre(s) } catch (e) { hwErr('old marks', e) }
    try {
      global.HISTC.sinJueves = String(HWM.mundo(hwCtxMundo(s)).d.jueves) == 'off' && !s.persistentData.getBoolean('apoc_ng_plus')
      hwCerca(s).forEach(id => {
        if (HW.mide == null && hwLargo(s, id)) hwMideEmpieza(s, id)
        hwMarcas(s, id)
        try { hwDePie(s, id) } catch (e) { hwErr('standing at ' + id, e) }
        if (HW.tick % 200 == 47) try { hwSeFueron(s, id) } catch (e) { hwErr('map note at ' + id, e) }
      })
    } catch (e) { hwErr('marcas', e) }
  }
})
function hwLimpia() { HW.mem = {}; HW.ctx = {}; HW.viva = {}; HW.base = {}; HW.luz = {}; HW.junto = {}; HW.libro = null; HW.marcado = {}; HW.mide = null; HW.viejas = null; global.HISTC.sinJueves = false; HW.tick = 0 }
ServerEvents.loaded(event => { hwLimpia(); HW.quiere = hwQuiere(); HWM.revisa().forEach(t => { console.error('[Historia] data: ' + t) }); console.info('[Historia] ' + HWM.misiones.length + ' missions, ' + HWM.orden.length + ' steps') })
ServerEvents.unloaded(event => { hwLimpia() })
PlayerEvents.loggedOut(event => { delete HW.ctx[String(event.player.getUuid())] })

// un sitio libre desde donde se ve una marca o a una persona: para las pruebas y las fotos
function hwFrente(lv, q) {
  var d, i, y, o = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, -1], [1, -1], [-1, 1]]
  for (d = 2; d > 0; d--) for (i = 0; i < 8; i++) for (y = 1; y > -3; y--) if (hwCabe(lv, q[0] + o[i][0] * d, q[1] + y, q[2] + o[i][1] * d) && (d == 1 || !hwDuro(lv, q[0] + o[i][0], q[1] + 1, q[2] + o[i][1]))) return [q[0] + o[i][0] * d, q[1] + y, q[2] + o[i][1] * d]
  return [q[0], q[1] + 2, q[2]]
}
// /historia: qué le falta a quien lo escribe. todo es de operador, para probar
ServerEvents.commandRegistry(event => {
  var C = event.commands, A = event.arguments, op = s => s.hasPermission(2)
  var di = (c, t) => { c.source.getPlayerOrException().tell(Text.of(t)); return 1 }
  event.register(C.literal('historia').requires(op)
    .executes(c => di(c, HWM.pendientes(hwCtx(c.source.getPlayerOrException())).map(s => s.id).join(', ')))
    .then(C.literal('ir').then(C.argument('lugar', A.STRING.create(event)).executes(c => {
      var p = c.source.getPlayerOrException(), l = global.histLugar(p.server, String(A.STRING.getResult(c, 'lugar')))
      if (l == null) return di(c, 'No such place, or the valley is still being worked out')
      p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + l.x + ' 200 ' + l.zf)
      p.server.scheduleInTicks(20, () => { p.server.runCommandSilent('execute in minecraft:overworld run tp ' + p.username + ' ' + l.x + ' ' + hwSuelo(p.server.overworld(), l.x, l.zf) + ' ' + l.zf) })
      return 1
    })))
    .then(C.literal('frente').then(C.argument('cosa', A.STRING.create(event)).executes(c => {
      var p = c.source.getPlayerOrException(), s = p.server, id = String(A.STRING.getResult(c, 'cosa')), m = HWM.marcas[id], l, q, f
      if (m) { l = hwBase(s, m.lugar); q = l && l['m:' + id] } else { l = global.histSitio(s, id); q = l && [Math.floor(l.x), l.y, Math.floor(l.z)] }
      if (!q) return di(c, 'No spot yet: go to the place first')
      f = hwFrente(s.overworld(), q)
      s.runCommandSilent('execute in minecraft:overworld anchored eyes run tp ' + p.username + ' ' + (f[0] + 0.5) + ' ' + f[1] + ' ' + (f[2] + 0.5) + ' facing ' + (q[0] + 0.5) + ' ' + (q[1] + (m ? 0.6 : 1.5)) + ' ' + (q[2] + 0.5))
      return 1
    })))
    .then(C.literal('etapa').then(C.argument('nombre', A.STRING.create(event)).executes(c => { progStage(c.source.getPlayerOrException(), String(A.STRING.getResult(c, 'nombre')), null); return 1 })))
    .then(C.literal('escena').then(C.argument('nombre', A.STRING.create(event)).executes(c => { var pd = c.source.getPlayerOrException().persistentData; if (!pd.contains('apoc_cine')) pd.put('apoc_cine', NBT.compoundTag()); pd.getCompound('apoc_cine').putInt(String(A.STRING.getResult(c, 'nombre')), 1); return 1 })))
    .then(C.literal('haz').then(C.argument('paso', A.STRING.create(event)).executes(c => { var x = hwCtx(c.source.getPlayerOrException()), s = HWM.pasos[String(A.STRING.getResult(c, 'paso'))]; if (!s) return di(c, 'No such step'); HWM.hace(x, s, 'normal', 0); HWM.premia(x); return 1 })))
    .then(C.literal('olvida').executes(c => { var p = c.source.getPlayerOrException(); global.histOlvida(p.server, p); return di(c, 'Story reset') })))
})
