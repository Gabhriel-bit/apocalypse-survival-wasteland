// Un Minecraft de mentira, lo justo para correr personas.js y personas_cuerpo.js de verdad sobre un lugar real (lugares/*.json), sin abrir el juego.
// Los bloques, las puertas, los caminos y la vista son de acá; lo que hace cada persona lo deciden los scripts del pack.
// node mundo_falso.js <parada_9001|casa_9001|escuela> [horas] [semilla] [infectados|ayuda|horda]
const fs = require('fs'), path = require('path'), vm = require('vm'), { mundo } = require('./lugar.js')
const RAIZ = process.env.APOC_RAIZ || path.join(__dirname, '../../..'), D = path.join(RAIZ, 'pack/kubejs/server_scripts')
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const LUGAR = { parada_9001: { gente: { odell: [-164, 73, 743], toby: [-167, 73, 742] } }, casa_9001: { gente: { ruth: [-272, 73, 399] } }, escuela: { gente: { nadine: [41, 2, 5], farrow: [40, 2, 7] } },
  parada_real: { gente: { odell: [-154, 73, 734], toby: [-139, 73, 755] } },          // donde los pone la historia en un mundo nuevo: el patio, a cielo abierto
  camion: { gente: { lou: [3, 1, 12] }, id: '%campo/valle_camion:3,12' }, lenador: { gente: { renner: [10, 3, 10] }, id: '%ridge/stonebrook_lenador:10,10' } }          // las piezas de verdad (pieza.py), con la esquina en 0, 0
function arma(nombre, semilla, otros) {
  const L = mundo(nombre), R = azar(semilla || 1), cambios = new Map(), ents = [], jugadores = [], log = [], k3 = (x, y, z) => x + ',' + y + ',' + z, H = {}
  class Pos { constructor(x, y, z) { this.x = x; this.y = y; this.z = z } getX() { return this.x } getY() { return this.y } getZ() { return this.z } }
  class AABB { constructor(a, b, c, d, e, f) { Object.assign(this, { a, b, c, d, e, f }) } tiene(o) { return o.x >= this.a && o.x <= this.d && o.y >= this.b - 2 && o.y <= this.e && o.z >= this.c && o.z <= this.f } }
  class Bloque { constructor(id) { this.id = id } getId() { return this.id } }
  class Puerta extends Bloque { setOpen(e, lv, st, p, on) { pon(p.x, p.y, p.z, { abierta: on }) } } Puerta.OPEN = 'open'
  class Cama extends Bloque {} Object.assign(Cama, { FACING: 'facing', PART: 'part', OCCUPIED: 'occupied' })
  class Monster { constructor() { } }
  const bloques = {}, blo = id => bloques[id] || (bloques[id] = /_door$|:door_\d+$/.test(id) ? new Puerta(id) : /^minecraft:\w+_bed$/.test(id) ? new Cama(id) : new Bloque(id))
  const pon = (x, y, z, c) => cambios.set(k3(x, y, z), Object.assign({}, dato(x, y, z), c)), dato = (x, y, z) => cambios.get(k3(x, y, z)) || L.en(x, y, z), estados = new Map()
  const crudo = (x, y, z) => { const m = L.m, i = [x - m.x, y - m.y, z - m.z]; return i[0] < 0 || i[1] < 0 || i[2] < 0 || i[0] >= m.n || i[2] >= m.n || i[1] >= m.h ? '' : m.pal[m.b[(i[1] * m.n + i[2]) * m.n + i[0]]] }
  const estado = (x, y, z) => {
    const b = dato(x, y, z), t = b.id + '|' + (b.lado) + '|' + b.abierta + '|' + (b.parte || (/part=(\w+)/.exec(crudo(x, y, z)) || [])[1]); if (estados.has(t)) return estados.get(t)
    const lado = Object.entries({ south: 0, west: 90, north: 180, east: 270 }).find(q => q[1] === b.lado), n = estados.size + 1
    const s = { b, getBlock: () => blo(b.id), hashCode: () => n, toString: () => b.id + (lado ? '[facing=' + lado[0] + ']' : ''), getCollisionShape: () => ({ isEmpty: () => b.libre || !!(b.puerta && b.abierta), bounds: () => ({ maxY: 1 }) }), getFluidState: () => ({ isEmpty: () => true }), getLightEmission: () => 0,
      getValue: p => p == 'open' ? !!b.abierta : p == 'facing' ? lado[0] : p == 'part' ? t.split('|')[3] : false }
    estados.set(t, s); return s
  }
  const solido = (x, y, z) => { const b = dato(x, y, z); return !(b.libre || b.puerta && b.abierta) }, tapa = (x, y, z) => { const b = dato(x, y, z); return solido(x, y, z) && b.techo !== false && !/fence|glass|chair|table|desk|cabinet|sofa|_bed|lamp|oven|coffee|cauldron|:chest|bucket/.test(b.id) }
  const vista = (a, b) => { const p = [a.x, a.y + 1.5, a.z], q = [b.x, b.y + 1.5, b.z], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) * 3); for (let i = 1; i < n; i++) if (tapa(...[0, 1, 2].map(j => Math.floor(p[j] + (q[j] - p[j]) * i / n)))) return false; return true }
  const pisa = (x, y, z, pu) => { const l = (a, b, c) => { const d = dato(a, b, c); return d.libre || d.puerta && (pu || d.abierta) }; return l(x, y, z) && l(x, y + 1, z) && dato(x, y - 1, z).piso }
  // por dónde caminaría: vecinos de a uno, sube o baja un bloque
  const camino = (e, x, y, z, cerca, pu, tope) => {
    const a = [Math.floor(e.x), Math.round(e.y), Math.floor(e.z)], q = [a], de = { [k3(...a)]: null }, fin = [Math.floor(x), Math.round(y), Math.floor(z)]
    for (let i = 0; i < q.length && i < (tope || 4000); i++) { const [u, v, w] = q[i]; if (Math.abs(u - fin[0]) + Math.abs(w - fin[2]) + Math.abs(v - fin[1]) <= cerca) { const r = []; let k = k3(u, v, w); while (de[k]) { r.unshift(k.split(',').map(Number)); k = de[k] } return r }
      for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const h of [0, 1, -1]) { const n = [u + d[0], v + h, w + d[1]], k = k3(...n); if (k in de || !pisa(...n, pu)) continue; de[k] = k3(u, v, w); q.push(n) } } return null }
  class Nav { constructor(e) { this.e = e; this.c = null }
    createPath(x, y, z, r) { const c = camino(this.e, x, y, z, r, true); const p = { c: c || [], i: 0, canReach: () => !!c, getNextNodeIndex() { return Math.min(this.i, this.c.length - 1) }, getNodeCount() { return this.c.length }, getNodePos(n) { return new Pos(...this.c[n]) } }; return p }
    moveTo(p, v, z, w) { if (z === undefined && p && p.persistentData) { z = Math.floor(p.z); w = v; v = Math.floor(p.y); p = Math.floor(p.x) } if (z !== undefined) { p = this.createPath(p, v, z, 1); v = w } this.c = p; this.v = v } stop() { this.c = null } isDone() { return !this.c || this.c.i >= this.c.c.length } getPath() { return this.c } setCanOpenDoors() {}
    tic() { if (this.isDone()) return; const e = this.e, n = this.c.c[this.c.i], dx = n[0] + 0.5 - e.x, dz = n[2] + 0.5 - e.z, d = Math.hypot(dx, dz), v = this.v * 0.25; const pu = dato(...n); if (pu.puerta && !pu.abierta) { pon(...n, { abierta: true }); H.puertas = (H.puertas || []).concat([{ n, t: S.n + 25 }]) }
      if (d <= v) { e.x = n[0] + 0.5; e.z = n[2] + 0.5; e.y = n[1]; this.c.i++ } else { e.x += dx / d * v; e.z += dz / d * v } } }
  let nid = 1
  // como el juego: un texto de más de 65535 bytes no entra en el archivo y queda vacío
  const pd = () => { const m = {}; return { getString: k => m[k] === undefined ? '' : m[k], putString: (k, v) => { m[k] = Buffer.byteLength(v) > 65535 ? '' : v }, contains: k => k in m, getInt: k => m[k] || 0, putInt: (k, v) => { m[k] = v }, remove: k => { delete m[k] } } }
  class Ent { constructor(t) { this.type = t; this.id = nid++; this.vivo = true; this.persistentData = pd(); this.nav = new Nav(this); this.tags = []; this.metas = new Set(); this.goalSelector = { removeAllGoals: () => {}, addGoal: (n, g) => { this.metas.add(g) }, removeGoal: g => { this.metas.delete(g) } }; this.level = lv; this.yaw = 0 }
    getId() { return this.id } setPos(x, y, z) { this.x = x; this.y = y; this.z = z } setNoGravity(v) { this.flota = v } mergeNbt() {} spawn() { ents.push(this) } isAlive() { return this.vivo } isRemoved() { return !this.vivo } discard() { this.vivo = false; ents.splice(ents.indexOf(this), 1) } getHealth() { return 20 } getMaxHealth() { return 20 } setHealth() {}
    getNavigation() { return this.nav } setCustomName(n) { this.nombre = n } setCustomNameVisible() {} setYaw(g) { this.yaw = g } getYaw() { return this.yaw } setYBodyRot() {} setYHeadRot() {} isNoAi() { return false } setNoAi() {} getLookControl() { return { setLookAt: (x, y, z) => { if ([x, y, z].some(v => typeof v != 'number' || isNaN(v))) throw Error('mira a NaN'); this.ojo = [x, y, z] } } }
    hasLineOfSight(o) { return vista(this, o) } distanceToEntitySqr(o) { return (this.x - o.x) ** 2 + (this.y - o.y) ** 2 + (this.z - o.z) ** 2 } getTags() { return { contains: k => this.tags.includes(k) } } isMonster() { return this instanceof Monster || this.zombi } isPlayer() { return false } isSpectator() { return false } }
  class Zombi extends Monster { constructor(x, y, z) { super(); const e = new Ent('minecraft:zombie'); Object.getOwnPropertyNames(Ent.prototype).forEach(k => { if (k != 'constructor') this[k] = e[k] }); Object.assign(this, e); this.nav = new Nav(this); this.x = x; this.y = y; this.z = z } }
  Zombi.prototype.isMonster = () => true
  const lista = l => ({ size: () => l.length, get: i => l[i] })
  const lv = { dimension: 'minecraft:overworld', getBlockState: p => estado(p.x, p.y, p.z), canSeeSky: p => { for (let y = p.y; y < L.m.y + L.m.h; y++) if (dato(p.x, y, p.z).techo) return false; return true }, hasChunk: () => true, getDayTime: () => S.t, isRaining: () => S.llueve, isThundering: () => false, isRainingAt: p => S.llueve && lv.canSeeSky(p),
    getEntitiesWithin: c => lista(ents.filter(e => c.tiene(e))), getEntitiesOfClass: (k, c) => lista(ents.filter(e => e instanceof k && c.tiene(e))), createEntity: t => new Ent(t), getMaxLocalRawBrightness: () => S.t % 24000 < 12800 || S.t % 24000 > 23200 ? 15 : 4, getHeight: () => 74, spawnParticles() {},
    getBlock: (x, y, z) => ({ getId: () => dato(x, y, z).id, getProperties: () => new Map(), set: (id, p) => { log.push([S.t, 'bloque ' + id + ' en ' + k3(x, y, z)]); cambios.set(k3(x, y, z), { id, libre: true, piso: false, techo: false }) } }) }
  const S = { reloj: 0, n: 0, t: 24000, llueve: false, server: { getTickCount: () => S.n, overworld: () => lv, players: jugadores, persistentData: pd(), runCommandSilent: c => { log.push([S.t, c]) } } }
  const oye = {}, ev = n => new Proxy({}, { get: (t, k) => (...l) => { const fn = l[l.length - 1], q = n + '.' + String(k) + (l.length > 1 ? ':' + l[0] : ''); if (typeof fn == 'function') (oye[q] = oye[q] || []).push(fn) } }), txt = s => ({ s, insertion(i) { this.i = i; return this }, gold() { return this }, gray() { return this }, white() { return this }, italic() { return this } })
  const nada = class { constructor() { } }, G = { console: { log() {}, info() {}, warn: x => log.push([S.t, 'AVISO ' + x]), error: x => { log.push([S.t, 'ERROR ' + x]); H.errores = (H.errores || []).concat([String(x)]) } }, Math: Object.create(Math, { random: { value: R } }), Text: { of: txt, translate: txt }, Item: { of: txt }, HIST: null, hwManda: (p, o) => { H.dicho = (H.dicho || []).concat([[S.t, JSON.parse(o.l)]]) },
    Java: { loadClass: n => ({ 'net.minecraft.core.BlockPos': Pos, 'net.minecraft.world.phys.AABB': AABB, 'net.minecraft.world.level.block.BedBlock': Cama, 'net.minecraft.world.level.block.DoorBlock': Puerta, 'net.minecraft.world.entity.monster.Monster': Monster, 'net.minecraft.Util': { getNanos: () => S.reloj += 20000 /* reloj fijo: cada pregunta, 20 µs; así una corrida sale siempre igual */ }, 'net.minecraft.world.level.levelgen.Heightmap$Types': {}, 'net.minecraft.world.InteractionHand': { MAIN_HAND: 'MAIN_HAND' }, 'net.minecraft.world.entity.EntitySelector': {} }[n] || nada) } }
  ;['ServerEvents', 'EntityEvents', 'ItemEvents', 'BlockEvents', 'PlayerEvents'].forEach(n => { G[n] = ev(n) }); G.global = G; vm.createContext(G)
  fs.readdirSync(D).filter(f => /^personas(_(mente|voces|vidas\w*|lugar|vida|cuerpo|datos|smoke|historia|trip|techo|quince))?\.js$/.test(f)).map(f => [f, fs.readFileSync(path.join(D, f), 'utf8')]).sort((a, b) => /priority: (-?\d+)/.exec(b[1])[1] - /priority: (-?\d+)/.exec(a[1])[1]).forEach(q => vm.runInContext(q[1], G, { filename: q[0] }))
  ;(otros || []).forEach(f => vm.runInContext(fs.readFileSync(f, 'utf8'), G, { filename: f }))
  const PS = G.PERS, CU = G.CUERPO, CORTA = {}, dispara = (n, e) => {          // como en KubeJS: cancel() corta el guion que lo llama y a todos los que vienen detrás
    const c = e.cancel; if (c) e.cancel = () => { c.call(e); throw CORTA }
    try { (oye[n] || []).forEach(f => f(e)) } catch (x) { if (x !== CORTA) throw x } finally { if (c) e.cancel = c }
  }; G.MENTE.azar = R; G.MENTE.todo = true
  if (LUGAR[nombre].id) { const [z, p] = LUGAR[nombre].id.slice(1).split(/[/:]/); G.VZ_PIEZAS = [[p]]; G.VD = { r: { pueblos: {}, lugares: [], zonas: { [z]: { m: [[0, 0, 0, 'c']] } } } } }
  const casa = LUGAR[nombre].gente; PS.donde = (s, d) => { const c = casa[d.id] || (d.con && casa[d.con]); return c ? { id: LUGAR[nombre].id || 'prueba', x: c[0], z: c[2], c } : null }; PS.orden = PS.orden.filter(i => casa[i] || PS.gente[i].con && casa[PS.gente[i].con]); PS.orden.forEach(i => { delete PS.gente[i].empieza })
  if (/^parada/.test(nombre)) for (let x = -154; x <= -133; x += 3) for (let z = 741; z <= 761; z += 4) { const s = new Ent('minecraft:armor_stand'); s.setPos(x + 0.5, 72, z + 0.5); s.tags = ['apoc_standing']; ents.push(s) }
  dispara('ServerEvents.loaded', { server: S.server })
  const jugador = (x, y, z) => { const p = new Ent('player'); Object.assign(p, { uuid: 'j' + nid, username: 'j', mano: 'minecraft:air', isPlayer: () => true, isCreative: () => false, isCrouching: () => false, getMainHandItem: () => ({ getId: () => p.mano, isEmpty: () => p.mano == 'minecraft:air', isEdible: () => true, getCount: () => 1, setCount() {} }), displayClientMessage() {}, getInventory: () => ({}) }); p.setPos(x, y, z); jugadores.push(p); return p }
  const zombi = (x, y, z) => { const e = new Zombi(x, y, z); ents.push(e); return e }
  const tic = () => {
    S.n++; S.t++; ents.forEach(e => e.nav && e.nav.tic()); (H.puertas || []).forEach(p => { if (S.n > p.t) { if (!ents.some(e => Math.floor(e.x) == p.n[0] && Math.floor(e.z) == p.n[2])) { pon(...p.n, { abierta: false }); p.ya = 1 } } }); H.puertas = (H.puertas || []).filter(p => !p.ya)
    ents.filter(e => e instanceof Zombi).forEach(z => { if (S.n % 20) return; const v = ents.filter(e => e.type == 'minecraft:wandering_trader').sort((a, b) => z.distanceToEntitySqr(a) - z.distanceToEntitySqr(b))[0]; if (!v) return; const c = z.distanceToEntitySqr(v) < 400 && vista(z, v) ? camino(z, v.x, v.y, v.z, 1, false, 1500) : null; if (c) { z.nav.c = { c, i: 0, getNextNodeIndex: () => 0, getNodeCount: () => c.length }; z.nav.v = 0.55 } else if (z.nav.isDone() && z.meta) { const m = camino(z, ...z.meta, 1, false); if (m) { z.nav.c = { c: m, i: 0 }; z.nav.v = 0.35 } } if (z.distanceToEntitySqr(v) < 1.6) H.toca = (H.toca || 0) + 1 })
    dispara('ServerEvents.tick', { server: S.server })
  }
  return { RAMA: RAIZ, S, G, PS, CU, MN: G.MENTE, tic, jugador, zombi, ents, log, H, dispara, pon, dato, vista }
}
const hora = t => { const m = Math.floor((t % 24000) * 0.06) + 360; return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') }
module.exports = { arma, LUGAR, hora }
if (require.main === module) {
  const [n, horas, sem, esc] = process.argv.slice(2), M = arma(n, Number(sem || 1)), c = Object.values(LUGAR[n].gente)[0], j = M.jugador(c[0] + 40, c[1], c[2]), t0 = Date.now(); let fijo = {}
  if (esc == 'horda') M.S.t = 24000 * 7 + 9000
  M.PS.mide = { n: 0, t: 0, max: 0 }
  for (let i = 0; i < Number(horas || 24) * 1000; i++) {
    M.tic(); if (i == 400) j.setPos(c[0] + 14, c[1], c[2])
    if (esc == 'infectados' && i == 3000) { const z = M.zombi(c[0] + 16.5, c[1] - 1, c[2] + 6.5); z.meta = c }
    if (esc == 'infectados' && i == 4500) M.ents.filter(e => e.type == 'minecraft:zombie').forEach(z => { z.vivo = false; M.ents.splice(M.ents.indexOf(z), 1); M.dispara('EntityEvents.death', { entity: z, server: M.S.server, source: { getActual: () => j } }) })
    Object.entries(M.PS.vivos).forEach(([id, v]) => { const y = M.CU.y[id]; if (y && y.va && v.e.x == v.ax && v.e.z == v.az) { if ((fijo[id] = (fijo[id] || 0) + 1) == 100) M.log.push([M.S.t, 'TRABADA ' + id + ' hacia ' + y.va.id]) } else fijo[id] = 0; v.ax = v.e.x; v.az = v.e.z })
  }
  for (const id in M.CU.y) { console.log('\n== ' + id + ' en ' + n); console.log(M.CU.y[id].diario.map(e => hora(e.t) + '  ' + ({ miedo: '! ', traba: 'X ', dice: '  « ' }[e.c] || '') + e.q + (e.por ? ' (' + e.por + ')' : '')).join('\n')) }
  console.log('\n' + (Date.now() - t0) + ' ms;', 'errores:', M.H.errores || 0, '; toques:', M.H.toca || 0, '; trabadas:', M.log.filter(l => /TRABADA/.test(l[1])).map(l => hora(l[0]) + ' ' + l[1]), '; bloques:', M.log.filter(l => /^bloque/.test(l[1])).length); console.log('dicho:', (M.H.dicho || []).slice(0, 12).map(d => hora(d[0]) + ' ' + d[1]).join(' | '))
  const m = M.PS.mide; console.log('costo us por tic:', (m.t / m.n).toFixed(1), 'max', m.max.toFixed(0), JSON.stringify(m.de))
}
