// Smoke Off Route 9 si muere Ruth: la misión se cierra, sin premio, sea cual sea el momento. node --test testes/unit/secundarias_ruth.test.js
// Y si nadie fue nunca: el día 28 Ruth y Caleb se van, y lo que quedó abierto también se cierra.
// Pasó en los datos: `smoke_walk` y `smoke_fix` pedían a Ruth viva y no tenían salida; quedaban abiertas en el libro para siempre.
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')
const S = path.resolve(process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), 'pack/kubejs/server_scripts')
const PASOS = ['smoke_ruth', 'smoke_splint', 'smoke_pick'], FINAL = ['smoke_walk', 'smoke_fix']

function valle() {
  const c = vm.createContext({ global: { HISTC: {} }, console: { info() {}, log() {}, warn() {}, error(t) { throw Error(t) } } }), m = { guardado: {}, mem: {}, c }
  ;['historia_motor.js', 'historia_lugares.js', 'historia_actos.js', 'historia_sec_smoke.js'].forEach(f => vm.runInContext(fs.readFileSync(path.join(S, f), 'utf8'), c, { filename: f }))
  m.H = c.global.HIST
  m.entra = (uuid, g) => { const p = { uuid, mem: m.mem, dado: [], dicho: [], grupo: () => g || '', lee: k => m.guardado[k] || '', guarda: (k, v) => { m.guardado[k] = v }, dia: () => 2, hora: () => 2000, minuto: () => 40, entro: () => 0, reloj: () => (p.r = (p.r || 0) + 5000), etapa: () => false, cine: () => false, dist: () => 99999, saca: () => true, da: (s, l) => { if (/^smoke_/.test(s.id)) p.dado.push(s.id) }, paso: (s, como, op) => { if (/^smoke_/.test(s.id)) p.dicho.push(...m.H.lineas(p, s, como, op)) } }; return p }
  m.ciclo = p => { for (let i = 0; i < 20; i++) m.H.ciclo(p) }
  m.abiertas = p => [...PASOS, ...FINAL].filter(id => { const s = m.H.pasos[id]; return !m.H.hecho(p, id) && !(s.alterna && m.H.hecho(p, s.alterna)) })
  m.hasta = (p, cual) => { m.H.cuenta(p, 'evento:smoke_visto', 1); m.ciclo(p); m.H.usa(p, 'habla', 'ruth'); m.H.usa(p, 'habla', 'ruth'); m.H.usa(p, 'habla', 'ruth'); m.H.usa(p, 'habla', 'ruth', cual == 'casa'); assert.equal(m.H.dato(p, 'smoke'), cual); p.dicho.length = 0 }
  return m
}
test('Ruth muere antes de decidir: no queda ningún paso abierto, no hay premio y ella no habla', () => {
  for (const habla of [0, 1, 2]) {
    const m = valle(), p = m.entra('ana'); m.H.cuenta(p, 'evento:smoke_visto', 1); m.ciclo(p); for (let i = 0; i < habla; i++) m.H.usa(p, 'habla', 'ruth'); p.dicho.length = 0
    m.H.muere(p, 'ruth'); m.ciclo(p); assert.deepEqual(m.abiertas(p), [], 'habló ' + habla); assert.deepEqual(p.dado, []); assert.deepEqual(p.dicho, [])
  }
})
test('Ruth muere en el camino a Larkin, o esperando las tablas: se cierra sin premio', () => {
  for (const cual of ['larkin', 'casa']) {
    const m = valle(), p = m.entra('ana'); m.hasta(p, cual); m.ciclo(p); assert.equal(m.abiertas(p).length, 2, 'con Ruth viva sigue abierta')
    m.H.muere(p, 'ruth'); m.ciclo(p); assert.deepEqual(m.abiertas(p), [], cual); assert.deepEqual(p.dado, []); assert.deepEqual(p.dicho, [])
  }
})
test('sin premio tampoco para el resto del grupo, ni al salir del grupo, ni después de reiniciar', () => {
  const m = valle(), a = m.entra('ana', 'g1'), b = m.entra('beto', 'g1'); m.ciclo(a); m.ciclo(b); m.hasta(a, 'larkin'); m.H.muere(a, 'ruth'); m.ciclo(a); m.ciclo(b); assert.deepEqual([a.dado, b.dado], [[], []])
  for (const k in m.mem) delete m.mem[k]
  for (const u of ['ana', 'beto']) { const p = m.entra(u); m.ciclo(p); assert.deepEqual(p.dado, [], u); assert.deepEqual(m.abiertas(p), [], u) }
})
test('si llegan o se quedan, el premio es el de siempre, una vez, aunque Ruth muera después', () => {
  for (const [cual, ev, id] of [['larkin', 'smoke_llego', 'smoke_walk'], ['casa', 'smoke_tablas', 'smoke_fix']]) {
    const m = valle(), p = m.entra('ana', 'g1'), q = m.entra('beto', 'g1'); m.ciclo(q); m.hasta(p, cual); m.H.cuenta(p, 'evento:' + ev, 1); m.ciclo(p); assert.deepEqual(p.dado, [id]); assert.ok(p.dicho.length)
    m.H.muere(p, 'ruth'); m.ciclo(p); m.ciclo(q); assert.deepEqual([p.dado, q.dado], [[id], [id]])
  }
})
// corre sec_smoke.js de verdad: es el que decide que se van
function semana(m, c, antes) {
  const q = Object.assign({ c: [0, 70, 0] }, antes), datos = { ruth: q, caleb: {} }, w = m.entra('@'), s = { overworld: () => ({}), players: [] }, e = m.c; m.dia = 27
  Object.assign(e, { hwCtxMundo: () => w, hwGuarda: (_, k, v) => { m.guardado[k] = v }, PS: { dato: (_, id) => datos[id], dia: () => m.dia, hora: () => 2000, quita() {}, guarda() {} }, SC: { tick: {}, alHablar() {}, mundo: (_, id) => m.H.mundo(w).h[id] !== undefined } })
  e.global.histLugar = () => c; vm.runInContext(fs.readFileSync(path.join(S, 'sec_smoke.js'), 'utf8'), e, { filename: 'sec_smoke.js' }); m.tic = () => { for (let n = 0; n < 40; n++) e.SC.tick.smoke(s, n) }; m.q = q; return m
}
test('vio el humo y no fue nunca: cuando se van, se cierra sin premio ni frases, y Ruth no queda por muerta', () => {
  const m = semana(valle(), { x: 0, z: 0 }), p = m.entra('ana'), otro = m.entra('beto'); m.H.cuenta(p, 'evento:smoke_visto', 1); m.ciclo(p); p.dicho.length = 0
  m.tic(); m.ciclo(p); assert.equal(m.abiertas(p).length, 5, 'el día 27 todavía están')
  m.dia = 28; m.tic(); m.ciclo(p); m.ciclo(otro); assert.equal(m.q.ida, 1); assert.deepEqual(m.abiertas(p), []); assert.deepEqual([p.dado, p.dicho], [[], []]); assert.ok(m.H.cumple(p, { vivo: 'ruth' }))
  assert.equal(m.H.hecho(otro, 'smoke_ruth'), false, 'a quien no vio el humo no le aparece nada')
})
test('un mundo donde ya se habían ido, y uno sin su sitio: también se cierra', () => {
  for (const sitio of [{ x: 0, z: 0 }, null]) { const m = semana(valle(), sitio, { ida: 1, m: 29 }), p = m.entra('ana'); m.dia = 40; m.H.cuenta(p, 'evento:smoke_visto', 1); m.ciclo(p); m.tic(); for (const k in m.mem) delete m.mem[k]; m.ciclo(p); assert.deepEqual(m.abiertas(p), []); assert.deepEqual(p.dado, []) }
})
