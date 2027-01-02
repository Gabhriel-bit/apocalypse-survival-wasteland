// Personas y misiones secundarias sin el juego: datos completos (texto, figura, libro) y las cuentas que no dependen del mundo.
// node --test testes/unit/secundarias.test.js      APOC_RAIZ=otra carpeta: prueba pack/ de esa
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), P = [path.join(R, 'pack')].find(d => fs.existsSync(path.join(d, 'kubejs/server_scripts/personas.js')))
const D = path.join(P, 'kubejs/server_scripts'), A = path.join(P, 'kubejs/assets'), lee = f => fs.readFileSync(f, 'utf8'), json = f => JSON.parse(lee(f))
const MIAS = /^(personas\w*|sec_\w+|historia_sec_\w+|encuentros\w*|base|base_visitas|acertijos)\.js$/

function comodin(n) {        // acepta cualquier lectura, llamada o new
  return new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive || k === 'toString' ? () => n : k === 'prototype' ? t.prototype : k in t ? t[k] : (t[k] = comodin(n + '.' + String(k))), apply: () => comodin(n + '()'), construct: () => comodin('new ' + n) })
}
const errores = [], H = { personas: {}, lugares: {}, marcas: {}, misiones: [], lugar(l) { this.lugares[l.id] = l }, marca(m) { this.marcas[m.id] = m }, persona(p) { this.personas[p.id] = p }, mision(m) { this.misiones.push(m) } }
const base = { console: { log() {}, info() {}, warn() {}, error: x => errores.push(String(x)) }, HIST: H, Java: { loadClass: comodin, to: x => x }, histLugar: () => null, histUsa: () => false, histEvento() {}, histSitio: () => null }
'BlockEvents ItemEvents EntityEvents PlayerEvents ServerEvents LevelEvents CommonAddedEvents FTBQuestsEvents NetworkEvents ForgeEvents Item Text Utils Component JavaAdapter Block NBT AABB Ingredient Platform'.split(' ').forEach(k => { base[k] = comodin(k) })
base.global = base; vm.createContext(base)
const scripts = fs.readdirSync(D).filter(f => MIAS.test(f)).map(f => [Number((/^\/\/ priority: (-?\d+)/.exec(lee(path.join(D, f))) || [0, 0])[1]), f, lee(path.join(D, f))]).sort((a, b) => b[0] - a[0])
scripts.forEach(q => vm.runInContext(q[2], base, { filename: q[1] }))
const PS = base.PERS, SC = base.SEC, BS = base.BASE, txt = scripts.map(q => q[2]).join('\n'), IDI = ['en_us', 'es_es', 'pt_br'], T = Object.fromEntries(IDI.map(i => [i, json(path.join(A, 'apocalypse_side/lang', i + '.json'))]))
const lista = x => x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]

test('los scripts cargan y nadie está repetido', () => { assert.deepEqual(errores, []); assert.ok(PS.orden.length >= 18); assert.equal(new Set(PS.orden).size, PS.orden.length) })
test('cada persona tiene su figura y su textura', () => PS.orden.forEach(id => { const f = json(path.join(A, 'kubejs/cine/p_' + id + '.json')); assert.ok(f.huesos.length > 5, id); assert.ok(fs.existsSync(path.join(A, 'kubejs/textures/cine/p_' + id + '.png')), id) }))
test('la gente de pie no cuenta como enemiga, y nadie mira monstruos por su cuenta', () => {
  const b = (tags, m = true, v = true) => ({ isMonster: () => m, isAlive: () => v, getTags: () => ({ contains: k => tags.includes(k) }) })
  assert.equal(base.psEnemigo(b([])), true); assert.equal(base.psEnemigo(b(['apoc_standing'])), false); assert.equal(base.psEnemigo(b([], false)), false); assert.equal(base.psEnemigo(b([], true, false)), false)
  assert.equal(txt.split('isMonster()').length - 1, 1)
})
test('quien la historia necesita no puede morir por un golpe', () => ['odell', 'toby', 'june', 'ana', 'rosa', 'pickering', 'sayre'].forEach(id => assert.ok(PS.gente[id].fijo, id)))
test('los tres idiomas tienen los mismos textos, sin vacíos y con los mismos %s', () => IDI.forEach(i => {
  assert.deepEqual(Object.keys(T[i]).sort(), Object.keys(T.en_us).sort()); for (const k in T[i]) { assert.ok(T[i][k].trim(), i + ' ' + k); assert.equal((T[i][k].match(/%s/g) || []).length, (T.en_us[k].match(/%s/g) || []).length, i + ' ' + k) }
}))
test('regresión: un paso que además espera un día o una etapa no hace repetir la última charla', () => {
  let resto = false; const guarda = [H.pendientes, base.hwCtx, base.hmResto]
  H.pendientes = () => [{ id: 'a1_decide', cuando: [{ dia: 6 }, { habla: 'odell' }] }]; base.hwCtx = p => p; base.hmResto = () => resto
  assert.equal(base.psEspera({}, 'odell'), false, 'todavía no es el día 6'); resto = true; assert.equal(base.psEspera({}, 'odell'), true); assert.equal(base.psEspera({}, 'june'), false)
  ;[H.pendientes, base.hwCtx, base.hmResto] = guarda
})
test('todo lo que dice una persona está escrito', () => PS.orden.forEach(id => lista(PS.gente[id].dice).forEach(d => d.t.forEach(k => assert.ok(T.en_us[k], id + ' ' + k)))))
if (SC) {
  const pasos = H.misiones.flatMap(m => m.pasos), ids = new Set(pasos.map(p => p.id)), cap = lee(path.join(P, 'config/ftbquests/quests/chapters/secundarias.snbt')), libro = lee(path.join(D, 'historia_sec_libro.js'))
  test('cada paso tiene título, descripción y quest en el libro', () => { assert.equal(ids.size, pasos.length); pasos.forEach(p => { IDI.forEach(i => ['title', 'desc'].forEach(x => assert.ok(T[i]['apocalypse.quest.historia.' + p.id + '.' + x], i + ' ' + p.id + ' ' + x))); assert.ok(cap.includes('historia.' + p.id + '.title}'), p.id); assert.ok(libro.includes('"' + p.id + '"'), p.id) }) })
  test('los ids del libro son únicos y FTB Quests los puede leer', () => { const l = cap.match(/\bid: "([^"]+)"/g).map(x => x.slice(5, -1)); assert.equal(new Set(l).size, l.length); l.forEach(x => assert.match(x, /^[0-7][0-9A-F]{15}$/)) })
  test('cada paso habla con alguien que existe, usa una marca que existe y dice algo escrito', () => pasos.forEach(p => {
    lista(p.cuando).forEach(c => { if (c.habla) assert.ok(PS.gente[c.habla], p.id + ': ' + c.habla) })
    const t = [...lista(p.dice), p.papel, p.pregunta, ...lista(p.elige).flatMap(e => [e.texto, ...lista(e.dice)])].filter(x => typeof x == 'string' && x.startsWith('apocalypse.side.')); t.forEach(k => assert.ok(T.en_us[k], p.id + ' ' + k))
    if (p.alterna) assert.ok(ids.has(p.alterna), p.id); if (p.elige) assert.ok(p.elige.length >= 2, p.id)
  }))
  test('ningún paso exige uno que tiene alternativa: la misión quedaría trabada', () => { const alt = new Set(pasos.filter(p => p.alterna).map(p => p.id)); pasos.forEach(p => lista(p.pide).forEach(x => assert.ok(!alt.has(x), p.id + ' pide ' + x))) })
  test('sin un lugar confirmado por el mundo no hay sitio adonde mandar', () => { PS.lugar = () => null; assert.equal(SC.donde({}, { sec: ['?gas', 'estacion'] }), null); base.ROAD = undefined; assert.equal(SC.donde({}, { ruta: 'c' }), null); PS.lugar = (_, id) => id == 'estacion' ? { x: 5, z: 9 } : null; assert.equal(SC.donde({}, { sec: ['?gas', 'estacion'] }).x, 5) })
  test('pedir materiales: o se cobra justo, o no se saca nada', () => {
    const pila = (n, t) => ({ n, hasTag: x => x == t, getCount() { return this.n }, shrink(k) { this.n -= k } }), inv = l => ({ getInventory: () => ({ getContainerSize: () => l.length, getItem: i => l[i] }) })
    let l = [pila(3, 'a'), pila(9, 'b'), pila(4, 'a')]; assert.equal(SC.saca(inv(l), 'a', 8), false); assert.deepEqual(l.map(x => x.n), [3, 9, 4]); assert.equal(SC.saca(inv(l), 'a', 5), true); assert.deepEqual(l.map(x => x.n), [0, 9, 2])
  })
}
if (BS) test('la base tiene un tope de gente y pide una cama por persona', () => {
  let gente = [], camas = 9; BS.gente = () => gente; BS.camas = () => camas; PS.dato = () => ({})
  assert.equal(BS.caben({}, { k: 'x' }, 'pete'), ''); gente = Array(BS.TOPE); assert.equal(BS.caben({}, { k: 'x' }, 'pete'), 'full'); gente = Array(BS.TOPE - 1); assert.equal(BS.caben({}, { k: 'x' }, 'ruth'), 'full', 'Ruth viene con Caleb'); assert.equal(BS.caben({}, { k: 'x' }, 'pete'), ''); camas = 2; assert.equal(BS.caben({}, { k: 'x' }, 'pete'), 'nobeds'); assert.ok(BS.MAX_NOCHE <= 3)
})
if (base.ACER) test('los códigos: cuatro cifras distintas, iguales en el mismo mundo, distintas en otro, y ninguna se lee igual al revés', () => {
  const AC = base.ACER, l = new Set(); for (let s = -500; s < 1500; s++) { const n = AC.cifras(s * 7919, 'dunn', 4); assert.match(n, /^[1-9]{4}$/); assert.equal(new Set(n).size, 4); assert.notEqual(AC.reves(n), n); assert.equal(AC.cifras(s * 7919, 'dunn', 4), n); l.add(n) }
  assert.ok(l.size > 900, 'solo ' + l.size + ' códigos en 2000 mundos'); assert.equal(AC.reves('1234'), '4321'); AC.pistas.forEach(q => assert.ok(T.en_us[q.k], q.k))
})
test('nada interno en los archivos que se instalan', () => scripts.forEach(q => assert.doesNotMatch(q[2], /[A-Z]:\/|orca\/|@\w+\.\w+/, q[1])))
