// priority: 46
// Las personas del valle: dónde están, qué hacen a cada hora, qué dicen y qué pasa si mueren. Los datos van en personas_datos.js.
// Cuerpo: un comerciante errante sin sus costumbres. Lo dibuja personas_modelo.js. Una persona existe una sola vez por mundo.
//
// Solo hay un cuerpo cuando un jugador está cerca; el resto son datos (persistentData del servidor, clave apoc_personas).
// Nadie aparece en un punto vacío: el lugar tiene que estar construido en ESTE mundo (vlHay) y tener un piso donde pararse. Si el primero
// de su lista no está, se prueba el siguiente; si no hay ninguno, la persona no aparece y su misión no se ofrece (PERS.hay).
// Dentro de funciones es var (Rhino).
global.PERS = { gente: {}, orden: [], vivos: {}, d: null, sucio: false, creando: false, sabe: {}, VE: 72, SUELTA: 104, avisos: {}, buscan: {} }
var PS = global.PERS
const PS_Pos = Java.loadClass('net.minecraft.core.BlockPos'), PS_Dir = Java.loadClass('net.minecraft.core.Direction'), PS_AABB = Java.loadClass('net.minecraft.world.phys.AABB')
const PS_Alto = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types'), PS_Cama = Java.loadClass('net.minecraft.world.level.block.BedBlock')
const PS_Flota = Java.loadClass('net.minecraft.world.entity.ai.goal.FloatGoal'), PS_Evita = Java.loadClass('net.minecraft.world.entity.ai.goal.AvoidEntityGoal'), PS_Puerta = Java.loadClass('net.minecraft.world.entity.ai.goal.OpenDoorGoal')
const PS_Bicho = Java.loadClass('net.minecraft.world.entity.monster.Monster'), PS_Elige = Java.loadClass('net.minecraft.world.entity.EntitySelector')
// hacia dónde mira un bloque: x, z y giro. Por nombre: en un servidor los métodos de Direction no se ven desde KubeJS
const PS_Util = Java.loadClass('net.minecraft.Util')
const PS_LADO = { south: [0, 1, 0], west: [-1, 0, 90], north: [0, -1, 180], east: [1, 0, 270] }
const PS_Mano = Java.loadClass('net.minecraft.world.InteractionHand').MAIN_HAND

PS.persona = d => { if (PS.gente[d.id]) { console.error('[Personas] repetida: ' + d.id); return } PS.gente[d.id] = d; PS.orden.push(d.id) }

// ---------- guardado ----------
function psDatos(server) {
  if (PS.d) return PS.d
  try { PS.d = JSON.parse(String(server.persistentData.getString('apoc_personas')) || '{}') } catch (e) { console.error('[Personas] guardado ilegible: ' + e); PS.d = {} }
  return PS.d
}
function psDe(server, id) { var t = psDatos(server), d, k; if (!t[id]) { t[id] = {}; d = PS.gente[id]; if (d && d.empieza) for (k in d.empieza) t[id][k] = d.empieza[k] } return t[id] }
function psGuarda(server) { if (PS.d) server.persistentData.putString('apoc_personas', JSON.stringify(PS.d)); PS.sucio = false }
PS.dato = (server, id) => psDe(server, id)
PS.guarda = psGuarda

// ---------- hora ----------
function psDia(server) { return Math.floor(Number(server.overworld().getDayTime()) / 24000) }
function psHora(server) { return Number(server.overworld().getDayTime()) % 24000 }
function psHorda(server) { if (PS.fingeHorda !== undefined) return PS.fingeHorda; var d = psDia(server); return d > 0 && d % 7 == 0 && psHora(server) >= 17000 }
PS.dia = psDia; PS.hora = psHora; PS.horda = psHorda

// ---------- lugares: solo lo que este mundo tiene ----------
// 'parada': por id del valle. '?gas': el más cercano de ese tipo (primero el de su pueblo). '@gap': el centro de un pueblo. Devuelve { id, x, z } o null
PS.lugar = (server, cual, pueblo) => {
  if (PS.finge) return PS.finge(cual)              // solo las pruebas
  if (typeof VD == 'undefined' || !VD.r || VD.C) return null              // mientras se calcula, los lugares todavía no tienen su edificio
  var l = null, c = String(cual), p = pueblo ? VD.r.pueblos[pueblo] : null, m = 1e18
  if (c.charAt(0) == '@') { l = VD.r.pueblos[c.substring(1)]; return l ? { id: c, x: Math.round(l[0]), z: Math.round(l[1]) } : null }   // los pueblos son [x, z]
  if (c.charAt(0) == '#') {                      // '#uso:n': la pieza n de ese uso en el plano de Larkin
    if (!VD.r.larkin) return null
    p = c.substring(1).split(':'); l = VD.r.larkin.m.filter(q => q[3] == p[0])[Number(p[1] || 0)]
    return l ? { id: c, x: Number(l[1]) * 16 + Number(l[5] || 2) * 8, z: Number(l[2]) * 16 + Number(l[6] || 2) * 8 } : null
  }
  if (c.charAt(0) == '%') {                      // '%mills/vandermark_comercios:39,40': un edificio propio de esa ciudad, en ese punto contado desde su esquina
    l = c.substring(1).split(/[\/:,]/); p = VD.r.zonas && VD.r.zonas[l[0]]; if (!p || !p.m) return null
    p = p.m.filter(q => VZ_PIEZAS[q[0]] && VZ_PIEZAS[q[0]][0] == l[1])[0]
    return p ? { id: c, x: Number(p[1]) * 16 + Number(l[2]), z: Number(p[2]) * 16 + Number(l[3]) } : null
  }
  if (c.charAt(0) == '+') { l = psCruces()[Number(c.substring(1))]; return l ? { id: c, x: l[0], z: l[1] } : null }          // '+0': el cruce de rutas en el campo más cercano a Larkin
  VD.r.lugares.forEach(q => {
    var e
    if (!vlHay(q)) return
    if (c.charAt(0) != '?') { if (q.id == c) l = q; return }
    if (q.q != c.substring(1)) return
    e = p ? Math.pow(q.x - p[0], 2) + Math.pow(q.z - p[1], 2) : 0; if (e < m) { m = e; l = q }
  })
  return l ? { id: String(l.id), x: Math.round(l.x), z: Math.round(l.z) } : null
}
// los cruces donde una ruta sale de otra lejos de los pueblos, del más cercano a Larkin al más lejano. Al costado, para no quedar en medio de la calzada
function psCruces() {
  if (PS.cruces && PS.cruces.r === VD.r) return PS.cruces.l
  var o = [], h = VD.r.pueblos.haven, cam = (VD.r.caminos || []).filter(c => c.t < 2), d = (a, b) => Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1])), k
  cam.forEach((q, i) => { [0, q.p.length - 1].forEach(n => {
    var e = q.p[n], lejos = true; for (k in VD.r.pueblos) if (VD.r.pueblos[k] && d(VD.r.pueblos[k], e) < 350) lejos = false
    if (!lejos || o.some(a => d(a, e) < 64)) return
    if (cam.some((r, j) => i != j && r.p.some((a, m) => m > 1 && m < r.p.length - 2 && d(a, e) < 20))) o.push([Math.round(e[0]) + 9, Math.round(e[1]) + 9])
  }) })
  o.sort((a, b) => d(a, h) - d(b, h)); PS.cruces = { r: VD.r, l: o }; return o
}
// los candidatos de una persona que existen en este mundo, en orden
PS.lugares = (server, d) => { var o = [], ya = {}; (d.lugar || []).forEach(c => { var l = PS.lugar(server, c, d.pueblo); if (l && !ya[l.id]) { ya[l.id] = 1; o.push(l) } }); return o }
// ¿se puede contar con esta persona en este mundo? Viva y con un lugar. Lo usan las misiones antes de ofrecerse
PS.hay = (server, id) => { var d = PS.gente[id], q = psDe(server, id); return !!d && !q.m && (!!q.c || !!d.historia || (d.con ? PS.hay(server, d.con) : PS.lugares(server, d).filter(o => !q.no || !q.no[o.id]).length > 0)) }

function psNano() { return Number(PS_Util.getNanos()) }
function psLibre(level, x, y, z) { var p = new PS_Pos(x, y, z), b = level.getBlockState(p); return b.getFluidState().isEmpty() && b.getCollisionShape(level, p).isEmpty() }
function psPiso(level, x, y, z) { var p = new PS_Pos(x, y - 1, z), b = level.getBlockState(p); return b.getFluidState().isEmpty() && !b.getCollisionShape(level, p).isEmpty() && psLibre(level, x, y, z) && psLibre(level, x, y + 1, z) }
function psCargado(level, x, z) { return level.hasChunk(x >> 4, z >> 4) }
// Un piso cerca de (x, z). techo: bajo techo. Busca en anillos, del centro hacia afuera. y0: altura preferida
PS.piso = (level, x, z, radio, techo, y0) => { var o = psBusca(x, z, radio, techo, y0); psBuscaPaso(level, o); return o.mejor }
function psBusca(x, z, radio, techo, y0) { return { x: x, z: z, radio: radio, techo: techo, y0: y0, r: 0, i: 0, mejor: null, fin: false } }
// sigue la búsqueda por donde iba. basta(): por ahora alcanza. true: terminó. Entera puede pasar de 20 ms: quien no tenga apuro la reparte
function psBuscaPaso(level, o, basta) {
  var n, a, px, pz, y, alto, bajo, nota
  for (; o.r <= o.radio; o.r += 2) {
    n = o.r == 0 ? 1 : Math.max(8, Math.round(o.r * 2))
    while (o.i < n) {
      if (basta && basta()) return false
      a = o.i++ / n * 6.283185; px = Math.floor(o.x + Math.cos(a) * o.r); pz = Math.floor(o.z + Math.sin(a) * o.r)
      if (!psCargado(level, px, pz)) continue
      alto = Number(level.getHeight(PS_Alto.MOTION_BLOCKING_NO_LEAVES, px, pz)); bajo = o.techo ? alto - 26 : alto
      for (y = alto; y >= bajo; y--) {
        if (o.y0 !== undefined && Math.abs(y - o.y0) > 5) continue
        if (!psPiso(level, px, y, pz)) continue
        if (o.techo && level.canSeeSky(new PS_Pos(px, y + 1, pz))) continue
        nota = o.r + (o.y0 !== undefined ? Math.abs(y - o.y0) * 2 : Math.abs(y - psSueloMedio(level, o.x, o.z)) * 1.5)
        if (!o.mejor || nota < o.mejor.nota) o.mejor = { x: px, y: y, z: pz, nota: nota }
      }
    }
    if (o.mejor && o.mejor.nota <= o.r + 2) break
    o.i = 0
  }
  return o.fin = true
}
// lo mismo para quien va a aparecer: un poco por tic. undefined: todavía busca; null: no hay
function psPisoLento(level, id, l, aire) {
  var k = id + '|' + l.id, b = PS.buscan[k]; if (!b) { PS.buscan[k] = { o: psBusca(l.x, l.z, aire ? 20 : 26, !aire), l: l }; return undefined }
  if (!b.o.fin) return undefined
  if (!b.o.mejor && !b.dos) { b.dos = true; b.o = psBusca(l.x, l.z, 26, false); return undefined }
  delete PS.buscan[k]; return b.o.mejor
}
function psBuscan(level) { var k, b, t = psNano(); for (k in PS.buscan) { b = PS.buscan[k]; if (!b.o.fin) { psBuscaPaso(level, b.o, () => psNano() - t > 400000); return } } }
// la altura de la calle alrededor: para que nadie viva en la terraza ni en el sótano por error
function psSueloMedio(level, x, z) {
  var k = Math.floor(x) + ',' + Math.floor(z), l = [], c = PS.suelo || (PS.suelo = {})
  if (c[k] !== undefined) return c[k]
  ;[[20, 0], [-20, 0], [0, 20], [0, -20], [14, 14], [-14, -14], [14, -14], [-14, 14]].forEach(q => { var a = Math.floor(x) + q[0], b = Math.floor(z) + q[1]; if (psCargado(level, a, b)) l.push(Number(level.getHeight(PS_Alto.MOTION_BLOCKING_NO_LEAVES, a, b))) })
  l.sort((a, b) => a - b); return c[k] = l.length ? l[Math.floor(l.length / 3)] : 64
}
// una cama libre cerca: dónde acostarse y hacia dónde. Mira tres filas por vez. undefined: todavía busca; null: no hay
function psCama(level, c, radio, id, v) {
  var x, y, z, b, f, p, m, d, ya = {}, k, o = v.busca || (v.busca = { x: -radio, m: null }), hasta = Math.min(radio, o.x + 2)
  for (k in PS.d) if (k != id && PS.d[k].cama) ya[PS.d[k].cama] = 1
  for (x = o.x; x <= hasta; x++) for (z = -radio; z <= radio; z++) for (y = -2; y <= 2; y++) {
    p = new PS_Pos(c[0] + x, c[1] + y, c[2] + z); b = level.getBlockState(p)
    if (!(b.getBlock() instanceof PS_Cama) || String(b.getValue(PS_Cama.PART)) != 'head' || b.getValue(PS_Cama.OCCUPIED)) continue
    k = (c[0] + x) + ',' + (c[1] + y) + ',' + (c[2] + z); if (ya[k]) continue
    d = x * x + y * y + z * z; if (o.m && o.m.d <= d) continue
    f = PS_LADO[String(b.getValue(PS_Cama.FACING))]; o.m = { d: d, k: k, x: c[0] + x + 0.5 - f[0] * 0.5, y: c[1] + y + 0.5625, z: c[2] + z + 0.5 - f[1] * 0.5, giro: f[2] + 180 }
  }
  o.x = hasta + 1; if (o.x <= radio) return undefined
  m = o.m; delete v.busca; return m
}

// ---------- dónde le toca estar ----------
// devuelve { x, z, id } del lugar, o null si hoy no está en ninguna parte
PS.donde = (server, d) => {
  var q = psDe(server, d.id), l, n
  if (q.m || q.espera_casa) return null
  if (q.visita) return { id: 'visita', x: q.visita[0], z: q.visita[2], c: q.visita }          // de visita en una base
  if (q.hogar) return { id: 'hogar', x: q.hogar[0], z: q.hogar[2], c: q.hogar }          // vive en la base de alguien
  if (d.historia && global.histSitio && !PS.finge) { l = global.histSitio(server, d.id); return l ? { id: (l.lugar == 'muro' ? 'muro_' : 'historia_') + l.x + '_' + l.z, x: l.x, z: l.z, c: [l.x, l.y, l.z] } : null }
  if (d.con && !psDe(server, d.con).m) { n = psDe(server, d.con); return n.c ? { id: 'con_' + n.l, x: n.c[0], z: n.c[2], c: n.c } : null }
  l = PS.lugares(server, d).filter(o => !q.no || !q.no[o.id]); if (!l.length) return q.c ? { id: q.l, x: q.c[0], z: q.c[2], c: q.c } : null
  if (!d.recorre) return l[0]
  if (psHorda(server)) return null                 // el que anda de paso no se deja ver esa noche
  n = Math.floor(psDia(server) / d.recorre) % l.length; return l[n]
}

// ---------- cuerpo ----------
function psPose(e, d, pose) {
  var k = String(e.persistentData.getString('apoc_pose')); if (k == pose) return
  e.persistentData.putString('apoc_pose', pose)
  e.setCustomName(Text.of(d.nombre).insertion('persona:' + d.id + ':' + pose)); e.setCustomNameVisible(false)
}
// entre ellas no se empujan: una sentada en un paso angosto dejaba a la otra del otro lado, caminando contra ella. A los demás sí los empujan, como siempre
PS.EQUIPO = 'apoc_people'
function psEquipo(server) { server.runCommandSilent('team add ' + PS.EQUIPO); server.runCommandSilent('team modify ' + PS.EQUIPO + ' collisionRule pushOwnTeam'); server.runCommandSilent('team empty ' + PS.EQUIPO) }          // pushOwnTeam, al revés de su nombre, es la que NO empuja a los del mismo equipo
function psNace(server, d, x, y, z) {
  var level = server.overworld(), q = psDe(server, d.id), e = level.createEntity('minecraft:wandering_trader')
  e.setPos(x, y, z)
  // con mente, encuentra camino hasta el otro lado de su casa
  if (global.CUERPO && global.MENTE.gente[d.id]) e.mergeNbt({ Attributes: [{ Name: 'minecraft:generic.follow_range', Base: 48.0 }] })
  e.mergeNbt({ Silent: true, PersistenceRequired: true, Invulnerable: !!d.fijo || !!q.quieta, NoAI: !!q.quieta && !!q.alto, DespawnDelay: 0 })          // en un techo, sin moverse por su cuenta: si huye, se cae
  e.persistentData.putString('apoc_persona', d.id)
  psPose(e, d, q.herida ? 'hurt' : 'idle')
  PS.creando = true; try { e.spawn() } finally { PS.creando = false }
  server.runCommandSilent('team join ' + PS.EQUIPO + ' ' + e.uuid)
  // se quedan flotar y huir de los zombis; vender, pasear solo y tomar pociones, no
  // huir, de cualquier monstruo menos de la gente de pie. Si la meta propia no se puede crear, queda la del comerciante
  var evita = null, mente = !!global.CUERPO && !global.CUERPO.apagado && !!global.MENTE.gente[d.id]        // con mente, de qué hacer ante un infectado se ocupa ella; mientras no manda (va con el jugador, está herida), huye sola: psHuye
  if (!d.fijo) try { evita = new PS_Evita(e, PS_Bicho, o => psEnemigo(o), 8, 0.5, 0.5, PS_Elige.NO_CREATIVE_OR_SPECTATOR) } catch (x) { console.warn('[Personas] huir: ' + x) }
  e.goalSelector.removeAllGoals(g => !(g instanceof PS_Flota) && (!!d.fijo || !!evita || mente || !(g instanceof PS_Evita)))
  if (evita && !mente) e.goalSelector.addGoal(1, evita)
  try { e.getNavigation().setCanOpenDoors(true); e.goalSelector.addGoal(1, new PS_Puerta(e, true)) } catch (x) { console.warn('[Personas] puertas: ' + x) }
  if (q.vida) e.setHealth(q.vida)
  PS.vivos[d.id] = { e: e, d: d, modo: '', hasta: 0, meta: null, t: 0, habla: null, desde: Number(server.getTickCount()), evita: evita, huye: !mente }
  return PS.vivos[d.id]
}
function psHuye(v, si) { if (!v.evita || v.huye == si) return; v.huye = si; if (si) v.e.goalSelector.addGoal(1, v.evita); else v.e.goalSelector.removeGoal(v.evita) }
function psQuita(server, id) { var v = PS.vivos[id]; if (!v) return; try { if (v.e.isAlive()) { psDe(server, id).vida = Number(v.e.getHealth()); v.e.discard() } server.runCommandSilent('team leave ' + v.e.uuid) } catch (e) { } delete PS.vivos[id]; PS.sucio = true }
PS.quita = psQuita; PS.espera = {}; PS.TARDA = 40
function psCerca(server, x, z, r, y) { var m = null, d = r * r; server.players.forEach(p => { if (String(p.level.dimension) != 'minecraft:overworld' || p.isSpectator()) return; var q = Math.pow(Number(p.x) - x, 2) + Math.pow(Number(p.z) - z, 2) + (y === undefined ? 0 : Math.pow(Number(p.y) - y, 2)); if (q < d) { d = q; m = p } }); return m }

// ¿lo vería aparecer? No, si recién entró al mundo (la persona ya estaba ahí) o si queda a su espalda y no al lado
function psLoVe(server, p, x, z) {
  var u = String(p.uuid), ya = Number(server.getTickCount()), a = Number(p.getYaw()) / 57.29578, dx = x - Number(p.x), dz = z - Number(p.z), d = Math.sqrt(dx * dx + dz * dz)
  if (PS.llego[u] === undefined) PS.llego[u] = ya
  return ya - PS.llego[u] > 300 && (d < 5 || (-Math.sin(a) * dx + Math.cos(a) * dz) / d > -0.2)
}
// aparece o se va según haya jugadores cerca. Una vez por segundo
function psRonda(server) {
  var level = server.overworld()
  PS.orden.forEach(id => {
    var d = PS.gente[id], q = psDe(server, id), v = PS.vivos[id], l, c, p, n, w
    if (q.m) return
    if (v) {
      if (v.e.isRemoved() || !v.e.isAlive()) { delete PS.vivos[id]; return }
      if (q.sigue) { q.c = [Math.floor(v.e.x), Math.floor(v.e.y), Math.floor(v.e.z)]; if (!psCerca(server, v.e.x, v.e.z, PS.SUELTA + 24)) psQuita(server, id); return }
      if (!psCerca(server, v.e.x, v.e.z, PS.SUELTA)) { psQuita(server, id); return }
      l = PS.donde(server, d)
      if (l && l.c && q.l != l.id && Math.pow(l.x - Number(v.e.x), 2) + Math.pow(l.z - Number(v.e.z), 2) < 3600) { q.l = l.id; q.c = l.c.map(Math.floor); delete q.cama; v.cama = undefined; v.meta = null; PS.sucio = true; return }      // la historia lo mueve cerca: va caminando
      if ((!l || q.l != l.id) && !psCerca(server, v.e.x, v.e.z, 40)) { psQuita(server, id); if (l) { q.l = l.id; delete q.c; delete q.cama } }
      return
    }
    if (q.sigue) { if (q.c && psCargado(level, q.c[0], q.c[2]) && psCerca(server, q.c[0], q.c[2], PS.VE)) psNace(server, d, q.c[0] + 0.5, q.c[1], q.c[2] + 0.5); return }
    l = PS.donde(server, d); if (!l || !psCerca(server, l.x, l.z, PS.VE) || !psCargado(level, l.x, l.z)) return
    if (q.l != l.id || !q.c) {
      c = l.c ? { x: l.c[0], y: l.c[1], z: l.c[2] } : psPisoLento(level, id, l, d.aire)
      if (c === undefined) return          // sigue buscando
      if (!c) { q.no = q.no || {}; q.no[l.id] = 1; console.warn('[Personas] ' + id + ': sin piso en ' + l.id + ', busca otro lugar'); PS.sucio = true; return }      // punto vacío: al siguiente
      q.l = l.id; q.c = [Math.floor(c.x), Math.floor(c.y), Math.floor(c.z)]; delete q.cama; PS.sucio = true
    }
    // desde cuándo hay un jugador cerca y todavía no está. Nadie de la historia puede tardar más de dos segundos
    n = Number(server.getTickCount()); w = PS.espera[id]; if (!w || n < w.ya || n - w.ya > 60) w = PS.espera[id] = { t: n }; w.ya = n
    l = PS.prepara ? PS.prepara(server, d, q, n - w.t >= PS.TARDA) : null; if (l === false) return          // su mente se está poniendo al día
    p = psCerca(server, l ? l.x : q.c[0], l ? l.z : q.c[2], 12, l ? l.y : q.c[1])
    if (p && !d.fijo && !PS.finge && n - w.t < (d.historia ? PS.TARDA : PS.TARDA * 5) && psLoVe(server, p, l ? l.x : q.c[0], l ? l.z : q.c[2])) return            // no aparece delante de nadie: espera a que se aleje o mire otra cosa
    if (l) { psNace(server, d, l.x, l.y, l.z); PS.alNacer(id); delete PS.espera[id] } else { delete PS.espera[id]; psNace(server, d, q.c[0] + 0.5, q.quieta && q.alto ? q.alto : q.c[1], q.c[2] + 0.5) }
  })
}

// ---------- qué hace ahora ----------
// la gente de pie de Larkin y de la mina (etiqueta apoc_standing) tiene cuerpo de zombi, pero nadie le teme ni la cuenta como enemiga
function psEnemigo(o) { return o.isMonster() && o.isAlive() && !o.getTags().contains('apoc_standing') }
function psMonstruo(e, r) {
  var l = e.level.getEntitiesWithin(new PS_AABB(e.x - r, e.y - 4, e.z - r, e.x + r, e.y + 4, e.z + r)), i, o
  for (i = 0; i < l.size(); i++) { o = l.get(i); if (psEnemigo(o)) return o }
  return null
}
// nombres de KubeJS: setYaw, getActual, distanceToEntitySqr (con los de Minecraft falla en el juego)
function psGiro(e, g) { e.setYaw(g); e.setYBodyRot(g); e.setYHeadRot(g) }
// camina hasta un punto. true: ya llegó
function psVa(server, v, x, y, z, ritmo) {
  var e = v.e, d = Math.pow(e.x - x, 2) + Math.pow(e.z - z, 2) + Math.pow(e.y - y, 2), ya = Number(server.getTickCount()), k = Math.floor(x) + ',' + Math.floor(y) + ',' + Math.floor(z)
  if (d < 1.7) { e.getNavigation().stop(); v.camino = null; return true }
  if (v.camino != k) { v.camino = k; v.salio = ya }
  if (ya - v.salio > 500) { if (!psCerca(server, e.x, e.z, 18, e.y)) e.setPos(x, y, z); v.camino = null; return !psCerca(server, e.x, e.z, 18, e.y) }       // no hay camino: se acomoda cuando nadie mira
  psPose(e, v.d, 'idle')
  if (e.getNavigation().isDone()) e.getNavigation().moveTo(x, y, z, ritmo || 0.5)
  return false
}
// Dos camas pegadas: quien ya duerme en la primera le tapa el paso a la otra persona, que queda parada al lado de la suya. Si lleva 5 segundos sin avanzar a menos de 3 bloques, se acuesta igual
function psAlBorde(v, c, ya) {
  var x = Number(v.e.x), z = Number(v.e.z), o = v.borde
  if (Math.pow(x - c.x, 2) + Math.pow(z - c.z, 2) > 9 || Math.abs(Number(v.e.y) - c.y) > 1.5) { v.borde = null; return false }
  if (!o || Math.pow(x - o.x, 2) + Math.pow(z - o.z, 2) > 0.5) o = v.borde = { x: x, z: z, n: ya }
  return ya - o.n > 100
}
// con cinco números hay una sola forma de llamarlo; con la entidad, KubeJS no sabe cuál elegir
function psMira(v, p, r, ya) { v.ojo = { p: p, r: r, n: ya } }
// Mirar a un punto dura 2 ticks: después la cabeza vuelve sola hacia donde apunta el cuerpo. Como cada persona piensa cada 10, nunca terminaba de darse vuelta. Acá se sostiene entre una vez y la otra
function psSostiene(v, n) { var o = v.ojo; if (!o) return; if (n - o.n > 11 || o.p && !o.p.isAlive()) { v.ojo = null; return } if (!o.p) { v.e.getLookControl().setLookAt(Number(o.x), Number(o.y), Number(o.z), o.r, o.r); return } v.e.getLookControl().setLookAt(Number(o.p.x), Number(o.p.y) + 1.6, Number(o.p.z), o.r, o.r) }
// cuántos grados le faltan para quedar de frente a p, de -180 a 180
function psFalta(e, p) { var g = (Math.atan2(Number(p.z) - Number(e.z), Number(p.x) - Number(e.x)) * 57.29578 - 90 - Number(e.getYaw())) % 360; return g > 180 ? g - 360 : g < -180 ? g + 360 : g }
// Se da vuelta con todo el cuerpo, GIRA grados por tick: media vuelta en menos de medio segundo. true: ya está de frente
PS.GIRA = 24
function psVuelta(e, p) { var f = psFalta(e, p); if (Math.abs(f) > 2) psGiro(e, Number(e.getYaw()) + Math.max(-PS.GIRA, Math.min(PS.GIRA, f))); return Math.abs(f) <= PS.GIRA }
// Alguien le habla: primero deja lo que hacía y se da vuelta, después contesta
PS.llama = (server, p, id, agachado) => {
  var v = PS.vivos[id]; if (!v) { PS.habla(server, p, id, agachado); return }
  if (v.gira) return
  if (PS.atiende) PS.atiende(v)
  if (Math.abs(psFalta(v.e, p)) <= 20) { PS.habla(server, p, id, agachado); return }
  v.gira = { p: p, a: agachado, hasta: Number(server.getTickCount()) + 14 }
}
// en cada tick, lo que no puede esperar a que piense
function psCuello(server, id, v, n) {
  var g = v.gira, f
  if (g) {
    if (!g.p.isAlive() || !v.e.isAlive()) { v.gira = null; return }
    v.e.getNavigation().stop(); if (!psVuelta(v.e, g.p) && n < g.hasta) return
    v.gira = null; PS.habla(server, g.p, id, g.a); return
  }
  if (v.habla && v.habla.p.isAlive()) {         // si quien le habla camina alrededor, lo sigue
    f = Math.abs(psFalta(v.e, v.habla.p)); if (f > 45) v.sigueVuelta = true
    if (v.sigueVuelta && psVuelta(v.e, v.habla.p)) v.sigueVuelta = false
  }
  psSostiene(v, n)
}
function psPiensa(server, v) {
  var e = v.e, d = v.d, q = psDe(server, d.id), ya = Number(server.getTickCount()), h = psHora(server), c = q.c, p, m, cama, noche = h >= 13000 && h < 23200, i, a, r
  if (!e.isAlive() || !c) return
  if (v.gira) { e.getNavigation().stop(); return }
  if (v.habla && PS.asusta && global.MENTE.gente[d.id] && (ya + e.getId()) % 20 < 10 && PS.asusta(server, v)) v.habla = null          // con un infectado al lado nadie sigue conversando
  if (v.habla) {
    if (ya < v.habla.hasta && v.habla.p.isAlive()) { e.getNavigation().stop(); psPose(e, d, q.herida ? 'hurt' : v.habla.pose || 'talk'); psMira(v, v.habla.p, 30, ya); return }
    v.habla = null
  }
  if (!q.quieta && e.isNoAi()) e.setNoAi(false)          // ya puede bajar
  i = PS.cuerpo && global.MENTE.gente[d.id] && !global.CUERPO.apagado && !q.quieta && !q.sigue && !q.herida && !q.sale && !q.libre && String(q.l).indexOf('muro_') != 0          // libre: recién bajó del techo y espera que le hablen, ahí mismo
  if (i && PS.cuerpo(server, v, q, ya)) { psHuye(v, false); return }
  psHuye(v, true)
  m = d.fijo ? null : psMonstruo(e, 10)
  if (m) psAviso(server, v, m)
  if (q.quieta) { psPose(e, d, q.quieta); e.getNavigation().stop(); return }        // arriba de un auto, por ejemplo
  if (q.sigue) { psSigue(server, v, q); return }
  if (String(q.l).indexOf('muro_') == 0) { if (psVa(server, v, c[0] + 0.5, c[1], c[2] + 0.5, 0.65)) psPose(e, d, d.muro || 'otea'); return }       // vino a ayudar: ni duerme ni se esconde
  if (q.herida) { psPose(e, d, 'hurt'); e.getNavigation().stop(); return }
  if (q.sale) { psVa(server, v, q.sale[0] + 0.5, q.sale[1], q.sale[2] + 0.5, 0.6); return }        // se despidió y se va caminando
  if (m && Number(e.distanceToEntitySqr(m)) < 64) { psPose(e, d, 'idle'); return }      // ya corre solo (AvoidEntityGoal)
  if (psHorda(server)) { if (psVa(server, v, c[0] + 0.5, c[1], c[2] + 0.5, 0.65)) psPose(e, d, d.valiente ? 'work' : 'hide'); return }
  if (noche) {
    if (v.cama === undefined) { cama = psCama(server.overworld(), c, 7, d.id, v); if (cama === undefined) return; v.cama = cama; if (cama) { q.cama = cama.k; PS.sucio = true } }
    if (!v.cama) { if (psVa(server, v, c[0] + 0.5, c[1], c[2] + 0.5)) psPose(e, d, d.vela ? 'work' : 'sit'); return }
    if (String(e.persistentData.getString('apoc_pose')) != 'sleep') { if (!psVa(server, v, v.cama.x, v.cama.y, v.cama.z) && !psAlBorde(v, v.cama, ya)) return; v.borde = null; e.setPos(v.cama.x, v.cama.y, v.cama.z) }
    e.getNavigation().stop(); psGiro(e, v.cama.giro); psPose(e, d, 'sleep'); return
  }
  if (v.cama !== undefined) { v.cama = undefined; v.hasta = 0 }
  if (h >= 11800 && h < 13000) { r = PS.rincon ? PS.rincon(server, d.id) : null; if (!r) r = c; if (psVa(server, v, r[0] + 0.5, r[1], r[2] + 0.5)) psPose(e, d, 'sit') }        // al caer el sol, a su rincón: su sitio o donde se lee en voz alta
  else {
    // el día: un rato en cada sitio alrededor de su lugar, con su tarea
    if (ya >= v.hasta || !v.meta) {
      v.hasta = ya + 300 + Math.floor(Math.random() * 500); r = d.radio || 8; v.meta = null
      for (i = 0; i < 6 && !v.meta; i++) { a = Math.random() * 6.283185; v.meta = psPisoEn(server.overworld(), Math.floor(c[0] + Math.cos(a) * r * Math.random()), c[1], Math.floor(c[2] + Math.sin(a) * r * Math.random())) }
      if (!v.meta) v.meta = { x: c[0], y: c[1], z: c[2] }
      v.tarea = (d.tarea || ['work', 'idle'])[Math.floor(Math.random() * (d.tarea || ['work', 'idle']).length)]
    }
    if (psVa(server, v, v.meta.x + 0.5, v.meta.y, v.meta.z + 0.5)) psPose(e, d, v.tarea)
  }
  p = psCerca(server, e.x, e.z, 7, e.y)
  if (p && e.getNavigation().isDone()) psMira(v, p, 20, ya)
}
function psPisoEn(level, x, y, z) { var i, l = [0, 1, -1, 2, -2]; if (!psCargado(level, x, z)) return null; for (i = 0; i < l.length; i++) if (psPiso(level, x, y + l[i], z)) return { x: x, y: y + l[i], z: z }; return null }
// va con alguien. Si lo dejan atrás se sienta y espera: nadie se pierde por ir despacio
function psSigue(server, v, q) {
  var e = v.e, p = null, d
  server.players.forEach(o => { if (String(o.uuid) == q.sigue) p = o })
  if (!p || String(p.level.dimension) != 'minecraft:overworld') { e.getNavigation().stop(); psPose(e, v.d, 'sit'); return }
  d = Math.sqrt(Number(e.distanceToEntitySqr(p)))
  if (d > 40) { e.getNavigation().stop(); psPose(e, v.d, 'sit'); if (!v.lejos) { v.lejos = true; psDice(server, p, v.d, ['apocalypse.side.wait_for_me']) } return }
  v.lejos = false; psPose(e, v.d, 'idle')
  if (d > 3.5) e.getNavigation().moveTo(p, q.herida || q.coja ? 0.42 : d > 12 ? 0.75 : 0.6); else e.getNavigation().stop()
}
PS.sigue = (server, id, player) => { var q = psDe(server, id); if (player) q.sigue = String(player.uuid); else delete q.sigue; PS.sucio = true }
// se queda a vivir ahí
PS.vive = (server, id, x, y, z) => { var q = psDe(server, id); q.hogar = [Math.floor(x), Math.floor(y), Math.floor(z)]; q.c = q.hogar.slice(); q.l = 'hogar'; delete q.sigue; delete q.cama; if (PS.vivos[id]) { PS.vivos[id].cama = undefined; PS.vivos[id].meta = null } if (global.CUERPO && global.CUERPO.cambia) global.CUERPO.cambia(Number(x), Number(z)); psGuarda(server) }

// ---------- peligro y muerte ----------
// ¿ese jugador ya sabe quién es? Le habló, le pegó o van juntos
PS.conoce = (server, p, id) => { var q = psDe(server, id), u = String(p.uuid); return !!(q.p && q.p[u] && q.p[u].n > 0 || q.golpe && q.golpe[u] || q.sigue == u) }
// Nadie muere sin que un jugador haya podido hacer algo: hace falta uno a menos de TESTIGO bloques que lo conozca o lo esté viendo.
// Sin eso no le hace daño nada, ni los infectados ni una caída. Lo que hace un jugador y lo que mata la historia quedan igual
PS.TESTIGO = 32
function psTestigo(server, e, id) {
  var hay = false
  server.players.forEach(p => { if (hay || p.isSpectator() || String(p.level.dimension) != String(e.level.dimension) || Number(p.distanceToEntitySqr(e)) > PS.TESTIGO * PS.TESTIGO) return; hay = PS.conoce(server, p, id) || !!p.hasLineOfSight(e) })
  return hay
}
function psAviso(server, v, m) {
  var ya = Number(server.getTickCount()), e = v.e
  if (PS.avisos[v.d.id] && ya - PS.avisos[v.d.id] < 1200) return
  PS.avisos[v.d.id] = ya
  server.players.forEach(p => { if (Number(p.distanceToEntitySqr(e)) < 72 * 72) p.displayClientMessage((PS.conoce(server, p, v.d.id) ? Text.translate('apocalypse.side.shouts', Text.of(v.d.nombre)) : Text.translate('apocalypse.side.shouts_someone')).gold(), false) })
}
EntityEvents.hurt(event => {
  var e = event.entity, id = String(e.persistentData.getString('apoc_persona')), d = PS.gente[id], a, q
  if (!d) return
  a = event.source.getActual()
  if (a && a.isPlayer() && PS.pega) PS.pega(event.server, id, a)          // antes de cancelar: cancel() corta también lo que escuchan los demás guiones
  if (d.fijo) { event.cancel(); return }
  if (!a || !a.isPlayer()) { if (Number(e.y) > -70 && Number(event.damage) < 1000000 && !psTestigo(event.server, e, id)) event.cancel(); return }      // el comando de matar y el fondo del mundo sí valen
  q = psDe(event.server, id); q.golpe = q.golpe || {}
  if (!q.golpe[String(a.uuid)]) { q.golpe[String(a.uuid)] = 1; PS.sucio = true; psDice(event.server, a, d, ['apocalypse.side.dont']); event.cancel() }      // el primer golpe es un aviso
})
EntityEvents.death(event => {
  var e = event.entity, id = String(e.persistentData.getString('apoc_persona')), d = PS.gente[id], q, s = event.server, a, it
  if (!d) return
  if (d.fijo) { event.cancel(); return }
  q = psDe(s, id); a = event.source.getActual(); q.m = psDia(s) + 1; q.por = a && a.isPlayer() ? 'jugador' : 'muertos'; q.donde = [Math.floor(e.x), Math.floor(e.y), Math.floor(e.z)]; delete q.sigue
  delete PS.vivos[id]; psGuarda(s)
  if (d.deja) { it = Item.of(d.deja[0]).withName(Text.translate(d.deja[1]).white().italic(false)); it.setCount(1); e.block.popItem(it) }
  s.players.forEach(p => { if (Number(p.distanceToEntitySqr(e)) < 96 * 96 && PS.conoce(s, p, id)) p.displayClientMessage(Text.translate('apocalypse.side.died', Text.of(d.nombre)).gray(), false) })
  if (global.histMuere) global.histMuere(s, id)
  if (PS.alMorir) PS.alMorir(s, id)
})
// los cuerpos guardados en el mundo no vuelven solos: manda la lista, así nunca hay dos iguales
EntityEvents.spawned(event => {
  if (PS.creando) return
  var e = event.entity
  if (String(e.type) == 'minecraft:wandering_trader' && e.persistentData.contains('apoc_persona')) event.cancel()
})

// ---------- hablar ----------
function psDice(server, p, d, claves) {
  // con la historia puesta, en su subtítulo; sin ella, en el chat. El nombre ya viene en el texto (textos/exporta.py)
  if (typeof hwManda == 'function') { hwManda(p, { a: 'dice', l: JSON.stringify(claves), n: String(p.username) }); return }
  claves.forEach(k => p.displayClientMessage(Text.translate(k), false))
}
PS.dice = (server, p, id, claves) => psDice(server, p, PS.gente[id], claves)
// condiciones de lo que dice. Las que no conoce van al motor de la historia
PS.cumple = (server, p, id, c) => {
  if (!c) return true
  if (Array.isArray(c)) return c.every(o => PS.cumple(server, p, id, o))
  if (c.no) return !PS.cumple(server, p, id, c.no)
  var q = psDe(server, id), yo = (q.p || {})[String(p.uuid)] || { n: 0 }, d = psDia(server), h = psHora(server)
  if (c.desde !== undefined) return d >= c.desde
  if (c.hora !== undefined) return h >= c.hora[0] && h < c.hora[1]
  if (c.noche) return h >= 13000 && h < 23200
  if (c.horda) return psHorda(server)
  if (c.vispera) return d % 7 == 6 || (d > 0 && d % 7 == 0 && h < 17000)
  if (c.tras_horda) return d > 7 && d % 7 == 1
  if (c.lluvia) return !!server.overworld().isRaining()
  if (c.veces !== undefined) return yo.n >= c.veces
  if (c.herido) return Number(p.getHealth()) < Number(p.getMaxHealth()) * 0.5
  if (c.vive_aqui) return !!q.hogar
  if (c.sigue) return q.sigue == String(p.uuid)
  if (c.murio) return !!psDe(server, c.murio).m
  if (c.dato) return psDe(server, id)[c.dato] !== undefined
  for (var k in c) if (PS.sabe[k]) return !!PS.sabe[k](server, p, id, c[k])          // las de personas_vida.js
  if (global.HIST && typeof hwCtx == 'function') return !!global.HIST.cumple(hwCtx(p), c)
  return false
}
// ¿la historia tiene un paso abierto que se cumple hablándole ahora? Si no, habla de lo suyo en vez de repetir el último diálogo. Un paso que
// además espera otra cosa (el día 6, una etapa) todavía no cuenta: con él, Odell repetía su bienvenida seis días seguidos
function psEspera(p, id) {
  if (!global.histUsa || !global.HIST || typeof hwCtx != 'function') return false
  var c = hwCtx(p); return global.HIST.pendientes(c).some(s => { var l = Array.isArray(s.cuando) ? s.cuando : [s.cuando]; return l.some(o => o && (o.habla == id || (o.entrega && o.a == id))) && hmResto(c, s.cuando) })
}
// qué dice de lo suyo: la regla está en personas_mente.js, para que el simulador diga lo mismo que el juego
PS.elige = (server, p, id, yo) => global.MENTE.frase(global.CUERPO ? global.CUERPO.dice(id) : PS.gente[id].dice, c => PS.cumple(server, p, id, c), yo, Number(server.overworld().getDayTime()))
// ya dijo todo lo de hoy: mira, y un gesto distinto del último
PS.GESTO = ['mano_en_cadera', 'brazos_cruzados', 'idle', 'otea']
PS.anotaCosto = (k, ns) => { var o = PS.mide.de || (PS.mide.de = {}), c = o[k] || (o[k] = { n: 0, t: 0, max: 0 }); ns /= 1000; if (!PS.mide.tic) PS.mide.tic = {}; PS.mide.tic[k] = (PS.mide.tic[k] || 0) + ns; c.n++; c.t += ns; if (ns > c.max) c.max = ns }
function psCalla(v) { if (!v) return; v.nGesto = ((v.nGesto || 0) + 1) % PS.GESTO.length; v.habla.pose = PS.GESTO[v.nGesto]; v.habla.hasta = v.habla.t0 + 50 }
PS.habla = (server, p, id, agachado) => {
  var d = PS.gente[id], v = PS.vivos[id], q = psDe(server, id), u = String(p.uuid), yo, l, i, b, ya = Number(server.getTickCount()), r
  q.p = q.p || {}; yo = q.p[u] || (q.p[u] = { n: 0, v: {} })
  if (v) { if (v.habla && v.habla.p == p && ya - v.habla.t0 < 15) return; v.habla = { p: p, t0: ya, hasta: ya + 120 } }
  // primero las misiones: si una espera a esta persona, habla la misión
  if (PS.alHablar && PS.alHablar(server, p, id, agachado)) { yo.n++; yo.u = Number(server.overworld().getDayTime()); PS.sucio = true; return }
  if (psEspera(p, id)) { r = global.histUsa(p, 'habla', id, agachado); if (r && r.tipo != 'nada' && r.tipo != 'repite') { yo.n++; yo.u = Number(server.overworld().getDayTime()); PS.sucio = true; return } }
  if (PS.regala) PS.regala(server, p, id, agachado)
  if (!(d.dice || []).length && !(global.MENTE.voces[id] || []).length) { if (global.histUsa) global.histUsa(p, 'habla', id, agachado); yo.n++; yo.u = Number(server.overworld().getDayTime()); PS.sucio = true; return }        // solo habla la historia
  b = PS.elige(server, p, id, yo)
  if (b) { global.MENTE.dicho(yo, b, Number(server.overworld().getDayTime())); psDice(server, p, d, b.t) } else psCalla(v)
  yo.n++; yo.u = Number(server.overworld().getDayTime()); PS.sucio = true
}
ItemEvents.entityInteracted(event => {
  var e = event.target
  if (!e || String(e.type) != 'minecraft:wandering_trader') return
  var id = String(e.persistentData.getString('apoc_persona')); if (!PS.gente[id]) return
  if (String(event.hand) == String(PS_Mano)) try { PS.llama(event.server, event.player, id, event.player.isCrouching()) } catch (x) { console.error('[Personas] hablar con ' + id + ': ' + x) }
  event.cancel()
})

// ---------- reloj ----------
ServerEvents.loaded(event => { PS.d = null; PS.vivos = {}; PS.llego = {}; PS.avisos = {}; PS.suelo = {}; PS.buscan = {}; psDatos(event.server); psEquipo(event.server) })
ServerEvents.unloaded(event => { psGuarda(event.server) })
PlayerEvents.loggedOut(event => { delete PS.llego[String(event.player.uuid)] })
ServerEvents.tick(event => {
  var s = event.server, n = Number(s.getTickCount()), t0 = PS.mide ? psNano() : 0
  try {
    if (n % 20 == 5) { s.players.forEach(p => { if (PS.llego[String(p.uuid)] === undefined) PS.llego[String(p.uuid)] = n }); psRonda(s); if (PS.mide) PS.anotaCosto('ronda', psNano() - t0) }
    psBuscan(s.overworld())
    Object.keys(PS.vivos).forEach((id, i) => { if (i % 10 == n % 10) psPiensa(s, PS.vivos[id]) })          // cada uno cada 10 ticks, repartidos
    Object.keys(PS.vivos).forEach(id => { if (PS.vivos[id]) psCuello(s, id, PS.vivos[id], n) })
    if (n % 100 == 61 && PS.sucio) psGuarda(s)
    if (PS.mide) PS.anotaCosto('piensa', psNano() - t0)
  } catch (e) { if (!PS.queja || n - PS.queja > 1200) { PS.queja = n; console.error('[Personas] ' + e + (e.stack ? ' ' + e.stack : '')) } }
})
