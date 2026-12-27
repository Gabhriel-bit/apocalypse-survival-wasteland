// Quem você convida para morar: do teto do carro a Larkin, e de Larkin à sua base. Com os scripts de verdade e um mundo simulado.  node --test testes/unit/secundarias_mudanca.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const S = path.join(process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), 'pack/kubejs/server_scripts'), le = f => fs.readFileSync(path.join(S, f), 'utf8')
function mundo(caixas = []) {
  const w = { mudou: [], enc: {} }, dados = {}, pd = {}, s = { console: { ...console, info() {}, error: (...a) => { throw new Error(a.join(' ')) } } }; s.global = s
  const liga = new Proxy({}, { get: () => () => {} }), q = id => dados[id] = dados[id] || {}
  Object.assign(s, { ServerEvents: liga, EntityEvents: liga, BlockEvents: liga, ItemEvents: liga, Text: { translate: k => k, of: k => k }, Item: { of: id => ({ id, withNBT() { return this }, withName() { return this } }) }, PS_Pos: function (x, y, z) { Object.assign(this, { x, y, z }) }, PS_AABB: function () {},
    PS: { gente: {}, orden: [], vivos: {}, dato: (_, id) => q(id), persona: d => { s.PS.gente[d.id] = d; s.PS.orden.push(d.id) }, dia: () => 3, hora: () => 3000, horda: () => false, dice() {}, quita: (_, id) => { delete s.PS.vivos[id] }, sigue: (_, id, p) => { q(id).sigue = p.uuid }, vive: (_, id, x, y, z) => { const d = q(id); d.hogar = [x, y, z]; delete d.sigue } },
    SC: { tick: {}, LARKIN: 8, vecinos: () => 1, habla: {}, alHablar: (id, f) => { (s.SC.habla[id] = s.SC.habla[id] || []).push(f) }, dist: () => 5, muda: (_, id) => { w.mudou.push(id); const d = q(id); d.hogar = [0, 64, 0]; delete d.sigue; return true } },
    EN: { l: [], a: null, preg: {}, suma: e => s.EN.l.push(e), pergunta: null, pregunta: () => w.resposta }, enDatos: () => ({ v: w.enc }), enGuarda() {}, psCargado: () => true, psCerca: () => null, psPisoEn: () => null, psEnemigo: () => false, histLugar: () => ({ x: 0, z: 0 }) })
  vm.createContext(s); vm.runInContext(le('encuentros_techo.js'), s, { filename: 'encuentros_techo.js' }); vm.runInContext(le('base.js'), s, { filename: 'base.js' }); w.s = s; w.q = q
  s.BS.de = () => ({ k: 'eu', x: 500, y: 64, z: 500 }); s.BS.caben = () => ''; s.bsClave = () => 'eu'; w.p = { uuid: 'eu', give() {}, j: 1 }
  w.sv = { players: [w.p], overworld: () => ({ getBlockState: () => ({ getCollisionShape: () => ({ toAabbs: () => ({ size: () => caixas.length, get: i => caixas[i] }) }) }) }), persistentData: { getString: k => pd[k] || '', putString: (k, v) => { pd[k] = v } } }
  w.corpo = (id, x, z) => { s.PS.vivos[id] = { d: { id }, e: { x, y: 64, z } } }; w.convida = id => { w.resposta = 0; as.ok(s.SC.habla[id].some(f => f(w.sv, w.p, true)), id) }; return w
}
const cx = (minX, minZ, maxX, maxZ, maxY) => ({ minX, minZ, maxX, maxZ, maxY })
test('convidar para a sua base quem mora em Larkin: sai com você, não é devolvido na hora', () => {
  for (const id of ['marisol', 'pete']) { const w = mundo(); Object.assign(w.q(id), { hogar: [0, 64, 0], pueblo: 'larkin' }); w.corpo(id, 3, 3); w.convida(id); as.equal(w.q(id).va_base, 'eu'); as.equal(w.q(id).sigue, 'eu'); w.s.SC.tick.techo(w.sv, 3); as.deepEqual(w.mudou, [], id); as.equal(w.q(id).sigue, 'eu') }
})
test('quem vem do teto do carro continua se mudando para Larkin ao chegar', () => { const w = mundo(); w.q('pete').sigue = 'eu'; w.corpo('pete', 60, 0); w.s.SC.tick.techo(w.sv, 3); as.deepEqual(w.mudou, []); w.corpo('pete', 10, 0); w.s.SC.tick.techo(w.sv, 3); as.deepEqual(w.mudou, ['pete']) })
test('convidar quem estava de visita: a visita acaba ali', () => { const w = mundo(); Object.assign(w.q('marisol'), { hogar: [0, 64, 0], pueblo: 'larkin', visita: [500, 64, 510], v_dia: 3, v_de: 'eu', v_dio: 1 }); w.corpo('marisol', 500, 510); w.convida('marisol'); const d = w.q('marisol'); for (const k of ['visita', 'v_dia', 'v_de', 'v_dio', 'sale']) as.ok(!(k in d), k); as.equal(d.sigue, 'eu') })
test('decidido o que fazer, o encontro fecha, mesmo com a pessoa andando com você', () => { const w = mundo(), e = w.s.EN.l.find(x => x.id == 'roof'); w.sv.getTickCount = () => 5000; Object.assign(w.q('pete'), { decidio: 1, sigue: 'eu' }); as.equal(e.sigue(w.sv, { v: { quien: 'pete' }, fase: 1, t0: 0, x: 0, y: 64, z: 0 }), 'fin') })
test('em cima do carro: a parte mais alta que fica debaixo dos pés, e nunca uma beirada', () => {
  const t = c => [...mundo(c).s.rfTecho(mundo(c).sv.overworld(), { x: 10, y: 64, z: 10 })]
  as.deepEqual(t([cx(-0.2, -1, 1.2, 2, 1)]), [10, 65, 10]); as.deepEqual(t([cx(-0.2, -1, 1.2, 2, 1), cx(-0.2, -1, 1.2, 0.1, 1.9)]), [10, 65.9, 9], 'a cabine')
  as.deepEqual(t([cx(-0.2, 0, 1.2, 1, 1), cx(-0.9, 0, -0.8, 1, 2.5)]), [10, 65, 10], 'o retrovisor não segura ninguém'); as.deepEqual(t([]), [10, 65, 10])
})
