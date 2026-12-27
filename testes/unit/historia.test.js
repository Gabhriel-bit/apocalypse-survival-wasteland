// Pruebas unitarias de la historia, en segundos: node --test testes/unit/historia.test.js
// El recorrido completo (recorre.js) cuenta como una prueba por paso y por caso; lo demás mira reglas sueltas del motor y de los lugares.
const { test, describe } = require('node:test'), assert = require('node:assert/strict')
const fs = require('fs'), path = require('path'), vm = require('vm'), cp = require('child_process')
const H = require('../../scripts/historia/carga')
const lista = x => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x])

describe('recorrido', () => {
  const r = cp.spawnSync(process.execPath, [path.join(H.raiz, 'scripts/historia/recorre.js')], { encoding: 'utf8', maxBuffer: 1 << 26 })
  const l = r.stdout.split('\n').filter(x => /^(OK|FALLA)\s/.test(x))
  test('corre hasta el final', () => { assert.equal(r.status, 0, r.stdout.slice(-600) + r.stderr); assert.ok(l.length > 20) })
  test('se hacen todos los pasos', () => { const m = /(\d+) pasos en (\d+) misiones: (\d+) OK, 0 FALLA/.exec(r.stdout); assert.ok(m); assert.equal(m[1], m[3]); assert.equal(+m[1], H.orden.length); assert.equal(m[2], '10') })
  l.forEach(x => { test(x.replace(/^(OK|FALLA)\s+/, '').trim(), () => { assert.match(x, /^OK/) }) })
})

describe('datos', () => {
  // los textos que ya existían los trae el espacio apocalypse_story; mientras no esté, se avisa y se miran solo los propios
  const CARPETAS = ['pack/kubejs/assets/apocalypse_historia', 'pack/kubejs/assets/apocalypse_story']
  for (const i of ['en_us', 'es_es', 'pt_br']) test('sin referencias rotas y con todos los textos: ' + i, c => {
    const t = {}, hay = CARPETAS.map(d => path.join(H.raiz, d, 'lang', i + '.json')).filter(p => fs.existsSync(p)); hay.forEach(p => Object.assign(t, JSON.parse(fs.readFileSync(p, 'utf8'))))
    let mal = [...H.revisa(k => t[k] !== undefined)]
    if (!hay.some(p => p.includes('apocalypse_story'))) { c.diagnostic('falta apocalypse_story: ' + mal.length + ' textos sin mirar'); mal = mal.filter(e => !/missing text (apocalypse\.story|cine)\./.test(e)) }
    assert.deepEqual(mal, [])
  })
  test('cada decisión tiene una pregunta y dos opciones o más', () => { const e = H.orden.map(k => H.pasos[k]).filter(s => s.elige); assert.equal(e.length > 4, true); e.forEach(s => { assert.ok(s.pregunta, s.id); assert.ok(s.elige.length >= 2, s.id) }) })
  test('un dato roto se avisa, no pasa callado', () => {
    const s = H.pasos.a3_focos, c = s.cuando
    try { s.cuando = { usa: 'no_hay' }; assert.equal(H.revisa().length, 1); s.cuando = { rara: 1 }; assert.equal(H.revisa().length, 1) } finally { s.cuando = c }
    assert.equal(H.revisa().length, 0)
  })
  test('lo que la historia entrega del pack está registrado, y alcanza para armar el navegador', () => {
    const d = path.join(H.raiz, 'pack/kubejs/startup_scripts'), js = fs.readdirSync(d).map(f => fs.readFileSync(path.join(d, f), 'utf8')).join('\n')
    const da = H.orden.flatMap(k => [...lista(H.pasos[k].da)]).map(q => q[0])
    da.filter(x => x.startsWith('apocalypse:')).forEach(x => assert.ok(js.includes("create('" + x + "')"), x))
    for (const x of ['valley_leaflet', 'road_map', 'army_sheet', 'army_gps', 'radio_battery', 'drone_board']) assert.equal(da.filter(y => y == 'apocalypse:' + x).length, 1, x)
  })
  test('ninguna marca de un mismo lugar pisa a otra', () => {
    const v = {}; Object.values(H.marcas).filter(m => m.en && !m.si).forEach(m => { const k = m.lugar + ' ' + m.en.slice(0, 3); assert.ok(!v[k], v[k] + ' y ' + m.id); v[k] = m.id })
  })
})

// Los edificios propios contra las marcas: si uno cambia un mueble por otro, la historia quedaría en fila frente a la puerta sin avisar
const LC = path.join(process.env.HIST_LC || path.join(H.raiz, 'pack/kubejs/data/apocalypse'), 'lostcities'), lc = (d, n) => JSON.parse(fs.readFileSync(path.join(LC, d, String(n).replace(/^.*:/, '') + '.json'), 'utf8'))
function edificio(n) {
  if (n == 'aerodromo') {      // ocho piezas de 32x32 que el mapa pone juntas
    const B = {}; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const q = edificio('aerodromo_' + i + '_' + j).B; for (const k in q) { const [x, y, z] = k.split(',').map(Number); B[[x + 32 * i, y, z + 32 * j]] = q[k] } }
    return { B, w: 64, d: 128 }
  }
  const B = {}, pal = {}, m = lc('multibuildings', n); lc('palettes', n).palette.forEach(e => { pal[e.char] = String(e.block || JSON.stringify(e.blocks)).split('[')[0] })
  m.buildings.forEach((f, a) => f.forEach((id, b) => { let y0 = 0; lc('buildings', id).parts.forEach(p => { const s = lc('parts', p.part).slices; s.forEach((c, y) => c.forEach((l, z) => [...l].forEach((ch, x) => { const v = pal[ch]; if (v && v != 'minecraft:air') B[[a * 16 + x, y0 + y, b * 16 + z]] = v }))); y0 += s.length }) }))
  return { B, w: m.buildings.length * 16, d: m.buildings[0].length * 16 }
}
const igual = (v, n) => v == n || v == n.replace('doomsday_decoration:', 'apocalypse:low_')
const hayPieza = n => fs.existsSync(path.join(LC, 'multibuildings', (n == 'aerodromo' ? 'aerodromo_1_3' : n) + '.json'))
describe('las marcas y los edificios del pack', () => {
  const con = hayPieza('larkin_parada_0_1n') && hayPieza('estacion_tren')
  for (const [lugar, n] of [['parada', 'larkin_parada_0_1n'], ['tren', 'estacion_tren'], ['escuela', 'escuela'], ['hospital', 'hospital'], ['mina', 'mina'], ['museo', 'museo'], ['prision', 'prision'], ['aerodromo', 'aerodromo']]) test('el lote de ' + lugar + ' se reconoce y sus marcas tienen lugar', { skip: !hayPieza(n) && 'el edificio no está en el pack' }, () => {
    const { B, w, d } = edificio(n), L = H.lugares[lugar], [b, ax, ay, az] = L.ancla, lotes = []
    assert.deepEqual([w, d], [...L.lote])
    for (const k in B) if (igual(B[k], b)) { const [x, y, z] = k.split(',').map(Number); if (x == ax && z == az) lotes.push([y - ay, 0]); if (x == w - 1 - ax && z == d - 1 - az) lotes.push([y - ay, 1]) }
    assert.equal(lotes.length, 1, 'referencia ' + b + ': ' + lotes.length)
    const [y0, g] = lotes[0], en = q => [g ? w - 1 - Math.floor(q[0]) : Math.floor(q[0]), y0 + Math.floor(q[1]), g ? d - 1 - Math.floor(q[2]) : Math.floor(q[2])]
    const macizo = v => v && !/(air|grass|carpet|grime|slab|sign|vine|mat|low_|rubble|phone|radio)/.test(v)
    Object.values(H.marcas).filter(m => m.lugar == lugar && m.en).forEach(m => { const q = en(m.en); if (m.en[3]) assert.ok(B[q], m.id + ': no hay mueble en ' + q); assert.ok(!macizo(B[[q[0], q[1] + 1, q[2]]]), m.id + ': tapada en ' + q) })
    Object.values(H.personas).forEach(p => p.esta.filter(e => e.lugar == lugar && e.en).forEach(e => { const q = en(e.en); assert.ok(!macizo(B[q]) && !macizo(B[[q[0], q[1] + 1, q[2]]]), p.id + ': dentro de una pared en ' + q); assert.ok(B[[q[0], q[1] - 1, q[2]]], p.id + ': sin piso en ' + q) }))
    ;[...lista(L.puertas)].forEach(p => assert.equal(B[en(p.en)], 'minecraft:iron_door'))
  })
  // o porto olha para a água: a mesma peça existe virada para os quatro lados e a história descobre qual saiu pelo bloco de referência. Roda hwReparte do jogo.
  for (const [l, g] of [['s', 0], ['n', 1], ['o', 2], ['e', 3]]) test('o porto virado para ' + l + ': cada marca e cada pessoa no seu lugar', { skip: !hayPieza('puerto_' + l) && 'el edificio no está en el pack' }, () => {
    const { B, w, d } = edificio('puerto_' + l), L = H.lugares.puerto, t = fs.readFileSync(path.join(H.raiz, 'pack/kubejs/server_scripts/historia_mundo.js'), 'utf8'), O = [-320, 58, 1600], vi = [], g_ = {}
    assert.deepEqual([w, d], g > 1 ? [48, 112] : [112, 48])
    for (const k in B) if (B[k] == L.ancla[0]) { const q = k.split(',').map(Number); vi.push([q[0] + O[0], q[1] + O[1], q[2] + O[2]]) }
    assert.equal(vi.length, 1)
    const s = { Number, Math, String, JSON, console: { info() {}, warn() {} }, HWM: H, HW: { base: {} }, hwBase: () => null, hwLee: () => '1', hwGuarda: (_, k, v) => { g_[k] = JSON.parse(v) }, hwSuelo: () => { throw Error('marcador simple') }, hwCabe: () => false }
    s.global = { histLugar: () => ({ x: O[0] + w / 2, z: O[2] + d / 2, hay: true, zf: 0 }) }; vm.createContext(s)
    for (const f of ['hwGira', 'hwDelLugar', 'hwReparte']) { const a = t.indexOf('\nfunction ' + f + '('), una = t.slice(a + 1, t.indexOf('\n', a + 1)).trim(); vm.runInContext(una.endsWith('}') ? una : t.slice(a, t.indexOf('\n}', a) + 2), s) }
    s.hwReparte({ overworld: () => ({}) }, { id: 'puerto', suelo: 71, vi: { [L.ancla[0]]: vi } })
    const r = g_['b:puerto'], en = k => { const q = r[k]; assert.ok(q, k); return [q[0] - O[0], q[1] - O[1], q[2] - O[2]] }, b = (q, y) => B[[q[0], q[1] + (y || 0), q[2]]] || 'minecraft:air'
    assert.deepEqual([...r['@lote']], [O[0], O[1] - 1, O[2], g])      // o y do desenho começa em 1
    assert.equal(b(en('m:faroles')), 'immersiveengineering:lantern'); assert.ok(igual(b(en('m:carta_corvane')), 'doomsday_decoration:table')); assert.equal(b(en('m:carta_corvane'), 1), 'minecraft:air')
    for (const k of ['p:deegan:1', 'p:tully:0', 'm:telon']) { const q = en(k); assert.notEqual(b(q, -1), 'minecraft:air', k + ' sem chão'); for (const y of [0, 1]) assert.match(b(q, y), /air|grime|rubble_low/, k + ' dentro de um bloco') }
    const m = en('m:lancha'), agua = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => [2, 3, 4].some(n => /water/.test(B[[m[0] + i * n, 3, m[2] + j * n]]))); assert.ok(agua, 'a lancha fica na água')
  })
  for (const [lugar, n] of [['aceria', 'aceria'], ['hospital', 'hospital'], ['escuela', 'escuela'], ['puesto', 'puesto'], ['base', 'puesto'], ['gasolinera', 'pueblo_estacion_0_2n']]) test('cada marca de ' + lugar + ' encuentra su mueble', { skip: !(con && hayPieza(n)) && 'el edificio no está en el pack' }, () => {
    const { B, w, d } = edificio(n), hay = new Set()
    for (const k in B) { const [x, , z] = k.split(',').map(Number); if (Math.abs(x - w / 2) <= 26 && Math.abs(z - d / 2) <= 26) hay.add(B[k]) }
    const falta = Object.values(H.marcas).filter(m => m.lugar == lugar && m.busca && ![...m.busca].some(b => [...hay].some(v => igual(v, b)))).map(m => m.id)
    assert.deepEqual(falta, [])
  })
})

// global.histLugar, sacada del archivo del juego y con lo mínimo alrededor
function lugares(VD, guardado) {
  const f = path.join(H.raiz, 'pack/kubejs/server_scripts/historia_mundo.js')
  const m = /^function hwListo[\s\S]*?^function hwViejas/m.exec(fs.readFileSync(f, 'utf8')), g = guardado || {}
  const s = { HW: { luz: {} }, HWM: H, VD, Number, Math, String, console: { warn() {} }, hwLee: (_, k) => g[k] || '', hwGuarda: (_, k, v) => { g[k] = v }, lzLab: () => [5000, 6000] }
  s.global = s; vm.createContext(s); vm.runInContext(m[0] + '(){}', s)
  return { de: id => { const r = s.histLugar({ overworld: () => ({ getSharedSpawnPos: () => ({ getX: () => 0, getZ: () => 0 }) }) }, id); return r && JSON.parse(JSON.stringify(r)) }, g }
}
const aceria = fs => ({ r: { lugares: [{ id: 'aceria', x: 56, z: 24, f: ['apocalypse:aceria', 0, 0], fs }] } })
describe('dónde queda cada lugar', () => {
  test('la estación va donde la puso el mapa', () => {
    const l = lugares(aceria([['apocalypse:aceria', 0, 0], ['apocalypse:estacion_tren', 4, 4]])), r = l.de('tren')
    assert.deepEqual([r.x, r.z, r.hay, r.zf], [88, 88, true, 68]); assert.equal(l.g['l:tren'], '88,88,1,68')
  })
  test('si el mapa no la pudo poner, hay un marcador al sur de la acería', () => { const r = lugares(aceria()).de('tren'); assert.deepEqual([r.x, r.z, r.hay], [56, 96, false]) })
  test('el museo también va donde el mapa lo puso; si no lo puso, al este de la acería', () => {
    const r = lugares(aceria([['apocalypse:aceria', 0, 0], ['apocalypse:museo', 9, 4]])).de('museo'); assert.deepEqual([r.x, r.z, r.hay], [160, 80, true])
    const s = lugares(aceria()).de('museo'); assert.deepEqual([s.x, s.z, s.hay], [156, 24, false])
  })
  test('con el valle sin calcular espera, y no guarda un sitio equivocado', () => { const l = lugares({}, { 'l:aceria': '56,24,1,50' }); assert.equal(l.de('tren'), null); assert.equal(l.g['l:tren'], undefined) })
  test('lo guardado no se muda aunque el valle cambie', () => { const r = lugares(aceria([['apocalypse:estacion_tren', 90, 90]]), { 'l:tren': '88,88,1,68' }).de('tren'); assert.deepEqual([r.x, r.z], [88, 88]) })
  test('un lugar sin sitio en el valle queda siempre en el mismo punto', () => { const a = lugares(aceria()).de('mina'), b = lugares(aceria()).de('mina'); assert.deepEqual(a, b); assert.equal(a.hay, false); assert.ok(Math.abs(Math.hypot(a.x, a.z) - 420) < 2) })
  test('REGRESIÓN: un mundo que guardó NaN,NaN vuelve a calcular el lugar', () => { const r = lugares(aceria(), { 'l:mina': 'NaN,NaN,0,NaN' }).de('mina'); assert.deepEqual(r, lugares(aceria()).de('mina')); assert.ok(r.x === r.x) })
  test('el laboratorio sale de su propio cálculo', () => { const r = lugares({}).de('lab'); assert.deepEqual([r.x, r.z, r.hay], [5000, 6000, true]) })
})

// la gente de pie: los datos contra los edificios del pack, y las funciones del juego contra un mundo mínimo
const nunca = () => false, dePie = id => H.DE_PIE.find(G => G.id == id)
describe('la gente de pie', () => {
  for (const [id, n, son] of [['larkin', 'larkin_parada_0_1n', 47], ['gimnasio', 'escuela', 22], ['radiologia', 'hospital', 31], ['mina', 'mina', 12]]) test('los de ' + id + ' tienen piso, aire y su propio sitio', { skip: !hayPieza(n) && 'el edificio no está en el pack' }, () => {
    const { B, w, d } = edificio(n), G = dePie(id), [b, ax, ay, az] = H.lugares[G.lugar].ancla, k = Object.keys(B).find(k => { const [x, , z] = k.split(',').map(Number); return igual(B[k], b) && ((x == ax && z == az) || (x == w - 1 - ax && z == d - 1 - az)) }).split(',').map(Number)
    const g = k[0] != ax || k[2] != az, blando = v => !v || /(air|grass|carpet|grime|_mat$|:mat$|rubble_low|drain)/.test(v), visto = new Set()
    assert.equal(H.dePie(G, nunca).length, son)
    H.dePie(G, nunca).forEach(o => {
      const [x, y, z] = [g ? w - 1 - o.en[0] : o.en[0], k[1] - ay + o.en[1], g ? d - 1 - o.en[2] : o.en[2]]
      assert.ok(B[[x, y - 1, z]] && !blando(B[[x, y - 1, z]]), 'sin piso ' + o.n + ' en ' + o.en); assert.ok(blando(B[[x, y, z]]) && blando(B[[x, y + 1, z]]), 'tapado ' + o.n + ' en ' + o.en + ': ' + B[[x, y, z]])
      assert.ok(!visto.has(o.en.join())); visto.add(o.en.join())
    })
  })
  test('en Larkin son 47: el sitio del jugador queda libre, el pasillo de Toby también, y todos miran a la torre', () => {
    const l = H.dePie(dePie('larkin'), nunca); assert.equal(l.length, 47)
    assert.ok(!l.some(o => o.en[0] == 15 && o.en[2] == 14)); assert.ok(!l.some(o => o.en[2] > 10 && o.en[2] < 14)); assert.ok(l.every(o => Math.abs(o.giro + 101) < 9 && !o.pose && !o.se_va))
    const ocupa = new Set(l.map(o => o.en[0] + ',' + o.en[2]))
    Object.values(H.personas).forEach(p => p.esta.filter(e => e.lugar == 'parada' && e.en).forEach(e => assert.ok(!ocupa.has(e.en[0] + ',' + e.en[2]), p.id)))
  })
  test('la fila 5 queda en tres, el 16 mira al jugador, y después de la dosis no queda nadie', () => {
    const G = dePie('larkin'), con = (...h) => H.dePie(G, s => h.includes(s.mundo)), f5 = l => l.filter(o => o.en[2] == 22)
    assert.equal(f5(con('a8_fila5')).filter(o => o.se_va == 'solo').length, 5); assert.equal(f5(con('a8_fila5', 'a8_manana')).filter(o => o.se_va == 'ya').length, 5); assert.equal(con('a8_fila5', 'a8_manana').filter(o => !o.se_va).length, 42)
    const at = con('a8_fila5', 'a8_manana').filter(o => o.pose == 'atento'); assert.equal(at.length, 1); assert.deepEqual([...at[0].en], [12, 2, 14])
    assert.ok(con('a10_dosis').every(o => o.se_va == 'solo'))
  })
  test('en la mina once miran el teléfono y uno ya está acostado; relevados, se acuestan todos', () => {
    const G = dePie('mina'), l = H.dePie(G, nunca); assert.equal(l.filter(o => !o.pose).length, 11); assert.equal(l.filter(o => o.pose == 'echado').length, 1)
    assert.ok(l.every(o => Math.abs(o.giro) < 45)); assert.equal(H.dePie(G, s => s.mundo == 'a9_doce').filter(o => o.pose == 'echado').length, 12)
  })
  // hwDePie de verdad, con un mundo que solo entiende summon y discard
  function mundo(lote) {
    const t = fs.readFileSync(path.join(H.raiz, 'pack/kubejs/server_scripts/historia_mundo.js'), 'utf8'), W = { hechos: [], l: [], p: [], carga: true, cabe: true, orden: 0 }
    const lv = { areEntitiesLoaded: () => W.carga, getEntitiesWithin: b => { const r = W.l.filter(e => e.x >= b.a[0] && e.x < b.a[3] && e.z >= b.a[2] && e.z < b.a[5]); return { size: () => r.length, get: i => r[i] } } }
    const server = { overworld: () => lv, players: W.p, runCommandSilent: c => {
      const m = /^summon minecraft:armor_stand (\S+) (\S+) (\S+) \{(.*)\}$/.exec(c); assert.ok(m, c); W.orden++
      const tags = JSON.parse(/Tags:(\[[^\]]*\])/.exec(m[4])[1]), e = { x: +m[1], y: +m[2], z: +m[3], giro: +/Rotation:\[(-?\d+)f/.exec(m[4])[1], nombre: JSON.parse(/CustomName:'(.*)'/.exec(m[4])[1]), tags }
      e.getTags = () => ({ contains: x => tags.includes(x), iterator: () => { let i = 0; return { hasNext: () => i < tags.length, next: () => tags[i++] } } }); e.discard = () => { W.l = W.l.filter(o => o != e) }; W.l.push(e)
    } }
    const s = { HWM: { DE_PIE: H.DE_PIE, dePie: H.dePie, lugares: H.lugares, SE_FUERON: H.SE_FUERON, cumple: (c, x) => W.hechos.includes(x.mundo || x.dato + '=' + x.es) }, HW: { CERCA: 72 }, HW_AABB: function (...a) { this.a = a }, HW_CP: { asLong: () => 0 }, hwBase: () => (lote ? { '@lote': lote } : {}), hwCtxMundo: () => 0, hwCabe: () => W.cabe, Math, Number, String }
    s.global = s; s.histLugar = () => ({ x: 100, z: 100 }); vm.createContext(s)
    for (const f of ['hwPieDe', 'hwDePie', 'hwSeFueron']) vm.runInContext(new RegExp('^function ' + f + '\\([\\s\\S]*?^}$', 'm').exec(t)[0], s)
    W.jugador = (x, z) => { W.p.push({ level: Object.assign(lv, { dimension: 'minecraft:overworld' }), getX: () => x, getZ: () => z }) }
    W.pasa = id => s.hwDePie(server, id); W.s = s; W.server = server; return W
  }
  test('se ponen una vez, con la etiqueta puesta, y la segunda vuelta no toca a nadie', () => {
    const w = mundo([1000, 60, 2000, 0]); w.pasa('parada'); assert.equal(w.l.length, 47); assert.ok(w.l.every(e => e.tags.includes('apoc_standing') && /^de_pie:\d+::0$/.test(e.nombre.insertion) && e.y == 62)); w.pasa('parada'); assert.equal(w.orden, 47)
  })
  test('el lote girado los da vuelta a todos', () => {
    const w = mundo([1000, 60, 2000, 1]); w.pasa('parada'); const e = w.l.find(e => e.tags.includes('pie.larkin.0')); assert.deepEqual([e.x, e.z], [1044.5, 2041.5]); assert.ok(Math.abs(e.giro - 79) < 9)
  })
  test('sin lote, o con el terreno a medio cargar, no aparece nadie', () => {
    const a = mundo(null); a.pasa('parada'); const b = mundo([0, 60, 0, 0]); b.carga = false; b.pasa('parada'); const c = mundo([0, 60, 0, 0]); c.cabe = false; c.pasa('parada'); const d = mundo([0, 60, 0, 0]); d.pasa('aceria'); assert.deepEqual([a, b, c, d].map(w => w.l.length), [0, 0, 0, 0])
  })
  test('el que falta vuelve y el repetido se va', () => {
    const w = mundo([0, 60, 0, 0]); w.pasa('parada'); w.l[5].discard(); w.pasa('parada'); assert.equal(w.l.length, 47)
    const e = w.l[0]; w.l.push({ ...e, discard() { w.l = w.l.filter(o => o != this) } }); w.pasa('parada'); assert.equal(w.l.length, 47)
  })
  test('un mundo donde ya se había mirado la escuela sin buscar el lote la mira una vez más, y solo una', () => {
    const t = fs.readFileSync(path.join(H.raiz, 'pack/kubejs/server_scripts/historia_mundo.js'), 'utf8'), b = { 'm:x': [1, 2, 3] }, s = { HWM: H, hwBase: () => b, hwDelLugar: () => [['m:x', {}]] }
    vm.createContext(s); vm.runInContext(/^function hwLargo[^\n]*$/m.exec(t)[0], s); assert.equal(s.hwLargo(0, 'escuela'), true); b['@lote'] = null; assert.equal(s.hwLargo(0, 'escuela'), false); delete b['@lote']; assert.equal(s.hwLargo(0, 'aceria'), false)
    assert.match(t, /for \(k in r\) if \(r\[k\]\) usado/)
  })
  test('nadie desaparece delante de un jugador', () => {
    const w = mundo([0, 60, 0, 0]); w.jugador(15, 14); w.pasa('parada'); w.hechos = ['a10_dosis']; w.pasa('parada'); assert.equal(w.l.length, 47); w.p.length = 0; w.jugador(300, 300); w.pasa('parada'); assert.equal(w.l.length, 0); w.pasa('parada'); assert.equal(w.l.length, 0)
  })
  test('en la mina se acuestan de a uno', () => {
    const w = mundo([0, 20, 0, 0]), n = () => w.l.filter(e => e.tags.includes('pose.echado')).length; w.pasa('mina'); assert.deepEqual([w.l.length, n()], [12, 1]); assert.ok(w.l.every(e => e.nombre.insertion.endsWith(':1')))
    w.hechos = ['a9_doce']; for (let i = 2; i <= 12; i++) { w.pasa('mina'); assert.deepEqual([w.l.length, n()], [12, i]) } w.pasa('mina'); assert.equal(n(), 12)
  })
  test('si Kovalik se fue, el que pasa lo anota en su mapa; sin el mapa nuevo no pasa nada', () => {
    const w = mundo(null), l = []; w.jugador(110, 90); w.jugador(400, 90); w.hechos = ['horno=no']; w.s.hwSeFueron(w.server, 'aceria')
    w.s.mapaAnota = (p, q, x, z, r) => { l.push([q, x, z, r].join()) }; w.s.hwSeFueron(w.server, 'aceria'); w.s.hwSeFueron(w.server, 'escuela'); w.hechos = []; w.s.hwSeFueron(w.server, 'aceria'); assert.deepEqual(l, ['moved,100,100,hist_aceria'])
  })
  // KubeJS cambia nombres del juego (getYRot es getYaw, tickCount es age): la entidad de mentira tiene solo los que existen de verdad
  test('REGRESIÓN: el dibujo no pide nada que la entidad no tenga, y dibuja', () => {
    const pide = (n, o) => new Proxy(o, { get: (t, k) => { if (!(k in t)) throw new Error(n + ' no tiene ' + String(k)); return t[k] } }), f = {}, err = [], dibuja = [], gira = []
    const s = { Platform: { isClientEnvironment: () => true }, ForgeEvents: { onEvent: (n, h) => { f[n] = h } }, console: { error: e => { err.push(e) } }, Math, Number, String, Date }; s.global = s; vm.createContext(s)
    const eje = n => ({ rotationDegrees: g => n + Math.round(g) }), yo = pide('jugador', { getX: () => 3, getZ: () => 0 })
    s.c3J = () => ({ MC: { getInstance: () => ({ player: yo }) }, Axis: { YP: eje('y'), XP: eje('x'), ZP: eje('z') } }); s.cine3dDesenha = (n, a, t, ps, b, luz) => { dibuja.push([n, luz]) }
    vm.runInContext(fs.readFileSync(path.join(H.raiz, 'pack/kubejs/startup_scripts/historia_de_pie.js'), 'utf8'), s)
    const ve = marca => {
      let c = false; const ps = pide('pose', { pushPose() {}, popPose() {}, translate() {}, scale() {}, mulPose: g => { gira.push(g) } })
      const e = pide('entidad', { type: 'minecraft:armor_stand', age: 200, hasCustomName: () => true, getCustomName: () => ({ getStyle: () => ({ getInsertion: () => marca }) }), getX: () => 0, getZ: () => 0, getId: () => 7, getYaw: () => 90 })
      f['net.minecraftforge.client.event.RenderLivingEvent$Pre'](pide('evento', { getEntity: () => e, setCanceled: v => { c = v }, getPackedLight: () => 240, getPoseStack: () => ps, getMultiBufferSource: () => 0, getPartialTick: () => 0.5 })); return c
    }
    assert.equal(ve('de_pie:3::0'), true); assert.equal(ve('de_pie:4:echado:1'), true); assert.equal(ve('de_pie:19:atento:0'), true); assert.equal(ve('persona:odell:idle'), false)
    assert.deepEqual(err, []); assert.deepEqual(dibuja, [['still_3', 240], ['still_4', 112], ['still_' + s.dpFigura(19), 240]]); assert.ok(gira.includes('y90') && gira.includes('x90'), gira.join())
  })
  test('el dibujo: seis figuras que existen, vecinos distintos, y mira a quien corresponde', () => {
    const s = { Platform: { isClientEnvironment: () => false }, Math, Number }; s.global = s; vm.createContext(s); vm.runInContext(fs.readFileSync(path.join(H.raiz, 'pack/kubejs/startup_scripts/historia_de_pie.js'), 'utf8'), s)
    for (let n = 0; n < 48; n++) { const f = s.dpFigura(n); assert.ok(fs.existsSync(path.join(H.raiz, 'pack/kubejs/assets/kubejs/cine/still_' + f + '.json')) && fs.existsSync(path.join(H.raiz, 'pack/kubejs/assets/kubejs/textures/cine/still_' + f + '.png'))); if (n % 8 < 7) assert.notEqual(f, s.dpFigura(n + 1)); assert.notEqual(f, s.dpFigura(n + 8)) }
    assert.equal(s.dpCarbon(15 << 20 | 15 << 4), 7 << 20 | 7 << 4); assert.equal(s.dpCarbon(0), 0); assert.equal(s.dpGiro(170, -170, 0.5), 180); assert.equal(s.dpGiro(-170, 170, 1), -190)
    s.cdMide = () => ({ real: true, filas: 18 }); assert.equal(s.dpTapa(1000), true); s.cdMide = () => ({ real: false, filas: 0 }); assert.equal(s.dpTapa(1100), true); assert.equal(s.dpTapa(1300), false)
    const d = fs.readFileSync(path.join(H.raiz, 'pack/kubejs/client_scripts/cine_despertar.js'), 'utf8'); assert.match(d, /global\.cdMide = \(\) => \(\{ real: CDES\.real != null.*filas: CDES\.filas == null \? 0/)
  })
})
