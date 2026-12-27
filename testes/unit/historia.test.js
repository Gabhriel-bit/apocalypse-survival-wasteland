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

// global.histLugar, sacada del archivo del juego y con lo mínimo alrededor
function lugares(VD, guardado) {
  const f = path.join(H.raiz, 'pack/kubejs/server_scripts/historia_mundo.js')
  const m = /^global\.histLugar = [\s\S]*?^}$/m.exec(fs.readFileSync(f, 'utf8')), g = guardado || {}
  const s = { HW: { luz: {} }, HWM: H, VD, Number, Math, String, console: { warn() {} }, hwLee: (_, k) => g[k] || '', hwGuarda: (_, k, v) => { g[k] = v }, lzLab: () => [5000, 6000] }
  s.global = s; vm.createContext(s); vm.runInContext(m[0], s)
  return { de: id => { const r = s.histLugar({ overworld: () => ({ getSharedSpawnPos: () => ({ getX: () => 0, getZ: () => 0 }) }) }, id); return r && JSON.parse(JSON.stringify(r)) }, g }
}
const aceria = fs => ({ r: { lugares: [{ id: 'aceria', x: 56, z: 24, f: ['apocalypse:aceria', 0, 0], fs }] } })
describe('dónde queda cada lugar', () => {
  test('la estación va donde la puso el mapa', () => {
    const l = lugares(aceria([['apocalypse:aceria', 0, 0], ['apocalypse:estacion_tren', 4, 4]])), r = l.de('tren')
    assert.deepEqual([r.x, r.z, r.hay, r.zf], [88, 88, true, 68]); assert.equal(l.g['l:tren'], '88,88,1,68')
  })
  test('si el mapa no la pudo poner, hay un marcador al sur de la acería', () => { const r = lugares(aceria()).de('tren'); assert.deepEqual([r.x, r.z, r.hay], [56, 96, false]) })
  test('con el valle sin calcular espera, y no guarda un sitio equivocado', () => { const l = lugares({}, { 'l:aceria': '56,24,1,50' }); assert.equal(l.de('tren'), null); assert.equal(l.g['l:tren'], undefined) })
  test('lo guardado no se muda aunque el valle cambie', () => { const r = lugares(aceria([['apocalypse:estacion_tren', 90, 90]]), { 'l:tren': '88,88,1,68' }).de('tren'); assert.deepEqual([r.x, r.z], [88, 88]) })
  test('un lugar sin sitio en el valle queda siempre en el mismo punto', () => { const a = lugares(aceria()).de('mina'), b = lugares(aceria()).de('mina'); assert.deepEqual(a, b); assert.equal(a.hay, false); assert.ok(Math.abs(Math.hypot(a.x, a.z) - 420) < 2) })
  test('el laboratorio sale de su propio cálculo', () => { const r = lugares({}).de('lab'); assert.deepEqual([r.x, r.z, r.hay], [5000, 6000, true]) })
})
