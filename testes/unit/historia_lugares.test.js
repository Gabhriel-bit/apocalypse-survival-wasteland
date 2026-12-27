// Dónde queda cada lugar de la historia en un mundo nuevo, con el valle calculado de verdad (apoio_mapa.js) y en varias semillas. node --test testes/unit/historia_lugares.test.js
// Pasó en el juego: el valle publica su lista antes de ponerle los edificios; la historia preguntaba en ese rato y guardaba para siempre una parada sin edificio.
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
const { servidor, terreno, datos, lee, B } = require('./apoio_mapa.js')
const llano = x => JSON.parse(JSON.stringify(x === undefined ? null : x))
// el tamaño de cada edificio, del pack
const edificios = {}; for (const f of fs.readdirSync(path.join(B, 'data/apocalypse/lostcities/multibuildings'))) { const j = JSON.parse(fs.readFileSync(path.join(B, 'data/apocalypse/lostcities/multibuildings', f), 'utf8')); edificios['apocalypse:' + f.replace('.json', '')] = [j.dimx, j.dimz] }
// cada semilla: el terreno de prueba corrido [x, z] bloques, de a 16, y otra grilla de avenidas. Las ciudades naturales se corren igual
const CIUDAD = 'mcjty.lostcities.worldgen.lost.City', natural = servidor().ctx.Java.loadClass(CIUDAD)
const SEMILLAS = [[640, -384, 3, 5], [-896, 544, 6, 1], [320, 896, 2, 7], [-1600, 1200, 5, 4], [2400, 640, 4, 3]]

function texto(m) { return Object.assign(m, { getCompound: k => m.m.get(k), put: (k, v) => { m.m.set(k, v) }, remove: k => { m.m.delete(k) } }) }
function abre([dx, dz, ax, az], pd) {
  const s = servidor({ pd, avenidas: [ax, az], terreno: (x, z) => terreno(x + dx, z + dz), edificios, ciudad: [lee('server_scripts/ciudad_datos.js'), lee('server_scripts/ciudad.js'), `global.ciudadAvenidas = () => [${ax}, ${az}]`] }), c = s.ctx, nada = () => {}
  const ci = c.Java.loadClass(CIUDAD), radio = ci.getCityRadius; ci.getCityRadius = q => radio(q) || natural.getCityRadius({ x: q.x + dx / 16, z: q.z + dz / 16 }); ci.isCityCenter = q => ci.getCityRadius(q) > 0
  texto(s.pd)
  Object.assign(c.ItemEvents, { entityInteracted: nada }); Object.assign(c.EntityEvents, { spawned: nada, hurt: nada }); Object.assign(c.PlayerEvents, { loggedOut: nada }); Object.assign(c.ServerEvents, { unloaded: nada })
  Object.assign(c, { BlockEvents: { rightClicked: nada }, NBT: { compoundTag: () => texto(datos()) } }); c.Text.translate = t => t; c.global.HISTC = {}
  // el mundo de las marcas: entidades con sus etiquetas
  s.marcas = []; const lv = s.server.overworld(); lv.areEntitiesLoaded = () => true
  lv.getEntitiesWithin = b => { const l = s.marcas.filter(m => Math.abs(m.x - b.x) < 2 && Math.abs(m.z - b.z) < 2); return { size: () => l.length, get: i => l[i] } }
  const de = lv.getBlockState; lv.getBlockState = p => Object.assign(de(p), { getBlock: () => ({ getId: () => s.bloques.get([p.x, p.y, p.z].join()) || 'x' }) })
  const clase = c.Java.loadClass; c.Java.loadClass = n => /AABB$/.test(n) ? class { constructor(x, y, z) { this.x = x + 1; this.y = y + 2; this.z = z + 1 } } : /ChunkPos$/.test(n) ? { asLong: () => 0 } : clase(n)
  ;['historia_motor', 'historia_lugares', 'historia_actos', 'historia_mundo'].forEach(n => s.v(lee(`server_scripts/${n}.js`)))
  c.Java.loadClass = clase
  s.lugar = id => llano(s.v(`global.histLugar(Utils.server, '${id}')`)); s.guardado = k => { const h = s.pd.m.get('apoc_historia'); return h ? h.getString(k) : '' }
  return s
}
const calcula = (s, f) => { let n = 0; for (; n < 40000 && s.v('VD.C != null || VD.falta > 0'); n++) { s.tick(1); if (f) f(n) } assert.equal(s.v('VD.fase'), 'listo') }
const nuevo = q => { const s = abre(q); assert.equal(s.v('vdNace(Utils.server.overworld()), !!VD.antes'), true, 'Larkin se reserva al nacer'); s.da('carga', {}); return s }
const TODOS = ['parada', 'escuela', 'aceria', 'tren', 'museo', 'gasolinera', 'puerto', 'aerodromo', 'puesto', 'prision', 'hospital', 'base', 'mina']
// lo que tiene que decir la historia, con el valle terminado
function bien(s, id) {
  const l = s.lugar(id), v = llano(s.v(`VD.r.lugares.filter(l => l.id == global.HIST.lugares['${id}'].valle)[0]`)); if (!v) return
  assert.deepEqual([l.x, l.z, l.hay], [Math.round(v.x), Math.round(v.z), !!v.f], id)
}
// la esquina del lote que mira el despertar: cine_larkin.js, clarDonde
const despierta = s => { const m = llano(s.v("JSON.parse(String(global.valleLugares())).k.m.filter(q => q[3] == 'parada')[0]")); return [m[1] * 16, m[2] * 16] }
// las cuentas de a mitad de camino: lo que guardaba la versión vieja
function aMedias(q) { const s = nuevo(q), r = {}; calcula(s, () => { const l = llano(s.v('VD.r ? VD.r.lugares.map(l => [l.id, Math.round(l.x), Math.round(l.z), l.f ? 1 : 0]) : null')); if (l && !r.parada) l.forEach(o => { r[o[0]] = o }) }); return { s, r } }

describe('en un mundo nuevo, preguntando en cada tick del cálculo', () => {
  for (const q of SEMILLAS) test('semilla ' + q, () => {
    const s = nuevo(q); let primera = null
    calcula(s, () => { TODOS.forEach(s.lugar); primera = primera || s.lugar('parada'); assert.deepEqual(s.lugar('parada'), primera, 'la parada no se mueve nunca') })
    assert.deepEqual(s.errores, []); TODOS.forEach(id => bien(s, id))
    const p = s.lugar('parada'), e = despierta(s); assert.equal(p.hay, true); assert.deepEqual([p.x, p.z], [e[0] + 24, e[1] + 24], 'el mismo lote donde despierta el jugador')
    assert.ok(TODOS.filter(id => s.lugar(id).hay).length >= 4, 'otros lugares también tienen su edificio')
    const a = llano(TODOS.map(s.lugar)), o = abre(q, s.pd); o.da('carga', {}); assert.deepEqual(llano(TODOS.map(o.lugar)), a, 'y al volver a abrir el mundo sigue igual')
  })
  test('la parada se sabe desde el primer tick; los demás esperan al valle', () => { const s = nuevo(SEMILLAS[1]); s.tick(1); assert.equal(s.lugar('parada').hay, true); assert.equal(s.lugar('escuela'), null); assert.equal(s.guardado('l:escuela'), '') })
  test('si la parada no entró en Larkin, espera al valle y va el marcador donde él dice', () => { const s = nuevo([0, 0, 0, 0]); s.tick(1); assert.equal(s.lugar('parada'), null); calcula(s, () => TODOS.forEach(s.lugar)); assert.equal(s.lugar('parada').hay, false); TODOS.forEach(id => bien(s, id)) })
  test('sin Larkin reservada también espera', () => { const s = abre(SEMILLAS[2]); s.da('carga', {}); calcula(s, () => TODOS.forEach(s.lugar)); TODOS.forEach(id => bien(s, id)) })
})

describe('en un mundo donde ya quedó mal', () => {
  const { s: base, r } = aMedias(SEMILLAS[1]); const bueno = id => { const v = llano(base.v(`VD.r.lugares.filter(l => l.id == '${id}')[0]`)); return [Math.round(v.x), Math.round(v.z), !!v.f] }
  // lo guardado por la versión vieja, y encima lo que se quiera
  function malo(mas) {
    const s = abre(SEMILLAS[1], base.pd), h = texto(datos()), g = (k, x, z) => h.putString('l:' + k, [x, z, 0, z + 6].join()); s.pd.m.set('apoc_historia', h)
    g('parada', r.parada[1], r.parada[2]); g('aceria', r.aceria[1], r.aceria[2]); g('museo', r.aceria[1] + 100, r.aceria[2]); g('tren', r.aceria[1], r.aceria[2] + 72)
    h.putString('b:parada', JSON.stringify({ '@lote': null, 'm:telefono': [r.parada[1], 70, r.parada[2] + 6, 2], 'p:june:0': [r.parada[1] + 4, 70, r.parada[2] + 8, 2] })); h.putString('s:museo', '1')
    s.marcas.push({ x: r.parada[1], z: r.parada[2] + 6, getTags: () => ({ contains: k => k == 'hist.telefono' }), discard() { s.marcas.splice(s.marcas.indexOf(this), 1) } })
    for (const k in mas) h.putString(k, JSON.stringify(mas[k])); s.da('carga', {}); return s
  }
  test('a medias la parada y la acería no tenían edificio, y al final sí', () => { assert.equal(r.parada[3], 0); assert.equal(r.aceria[3], 0); assert.equal(bueno('parada')[2], true); assert.equal(bueno('aceria')[2], true); assert.notDeepEqual(bueno('parada').slice(0, 2), r.parada.slice(1, 3)) })
  test('si nadie hizo nada ahí se corrige solo, y saca lo que había puesto', () => {
    const s = malo(), l = s.lugar('parada'); assert.deepEqual([l.x, l.z, l.hay], bueno('parada')); assert.equal(s.guardado('b:parada'), ''); assert.ok(s.guardado('l:parada').startsWith(bueno('parada').slice(0, 2) + ',1,'))
    assert.equal(s.marcas.length, 1); const c = [r.aceria[1] + 98, 0, r.aceria[2] + 9]; c[1] = s.server.overworld().getHeight(0, c[0], c[2]); s.bloques.set(c.join(), 'apocalypse:place_radio')
    s.tick(90); assert.equal(s.marcas.length, 0, 'el teléfono viejo ya no está'); assert.ok(s.cmds.some(q => q.endsWith('setblock ' + c.join(' ') + ' air')), 'ni el cartel del museo'); assert.equal(s.guardado('viejas'), '[]'); assert.deepEqual(s.errores, [])
  })
  test('el museo y la estación siguen a la acería, se pregunte primero por quien sea', () => {
    for (const o of [['aceria', 'museo', 'tren'], ['museo', 'tren', 'aceria'], ['tren', 'museo', 'aceria']]) { const s = malo(); o.forEach(s.lugar); const a = s.lugar('aceria'), m = s.lugar('museo'); assert.deepEqual([a.x, a.z, a.hay], bueno('aceria')); if (m.hay) assert.notDeepEqual([m.x, m.z], [r.aceria[1] + 100, r.aceria[2]]); else assert.deepEqual([m.x, m.z], [a.x + 100, a.z], o.join()); assert.notEqual(s.lugar('tren').z, r.aceria[2] + 72); assert.deepEqual(TODOS.slice(2, 5).map(k => s.guardado('l:' + k).split(',').slice(0, 2).map(Number)), TODOS.slice(2, 5).map(k => [s.lugar(k).x, s.lugar(k).z])) }
  })
  test('lo que se cumplió solo o en otro lado no lo impide, y los pasos quedan hechos', () => {
    const w = { h: { a1_turno: 0, a1_june: 1, a1_guardia: 2, a2_llega: 1 } }, s = malo({ m: w }); s.v('Utils.server').overworld().getDayTime = () => 3 * 24000
    assert.equal(s.lugar('parada').hay, true); assert.deepEqual(JSON.parse(s.guardado('m')), w)
  })
  test('si alguien ya jugó ahí, se queda donde estaba', () => {
    for (const p of ['a1_telefono', 'a1_odell', 'a1_folleto']) { const s = malo({ m: { h: { [p]: 0 } } }), l = s.lugar('parada'); assert.deepEqual([l.x, l.z, l.hay], [r.parada[1], r.parada[2], false], p); assert.notEqual(s.guardado('b:parada'), ''); assert.equal(s.lugar('aceria').hay, true, 'los demás se corrigen igual') }
  })
  test('uno que está bien no se toca', () => { const s = malo(); s.pd.m.get('apoc_historia').putString('l:parada', '10,20,1,30'); assert.deepEqual(s.lugar('parada'), { x: 10, z: 20, hay: true, zf: 30 }) })
})
