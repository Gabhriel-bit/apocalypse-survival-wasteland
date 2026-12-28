// A caixa ao lado da ponte cortada: uma só, na pista, entre a barreira e a borda, do lado de Larkin, e é ela que dá o papel "Nailed to the Last Plank".  node --test testes/unit/caixa_da_ponte.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, datos } = require('./apoio_mapa.js'), { carrega } = require('./ambiente')
const s = servidor(); s.da('carga', {}); for (let i = 0; i < 40000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
const R = JSON.parse(s.v('JSON.stringify(VD.r)')), Q = R.sobre.cortado
const mundo = r => { const pd = datos(); s.pd.m.forEach((v, k) => pd.m.set(k, v)); ['apoc_ruta_n', 'apoc_sobre', 'apoc_masa'].forEach(k => pd.m.delete(k)); const q = servidor({ pd, fiel: true }); q.da('carga', {}); if (r) q.v(r); q.jugador(Q[0], Q[1]); q.tick(2500); as.deepEqual(q.errores, []); return q }
const caixas = q => [...q.bloques].filter(([k, b]) => /plasticbox/.test(String(b))).map(([k, b]) => [...k.split(',').map(Number), String(b)])

test('há uma caixa só, apoiada na pista, livre por cima e fora do buraco', () => {
  const q = mundo(), l = caixas(q); as.equal(l.length, 1); const [x, y, z, id] = l[0], d = Math.hypot(x - Q[0], z - Q[1]), em = h => String(q.bloques.get([x, h, z].join()) || 'minecraft:air')
  as.match(id, /^doomsday_decoration:plasticbox\[facing=(north|east)\]$/); as.ok(d >= 8 && d < 11, 'a ' + d); as.match(em(y - 1), /planks|concrete|gravel|dirt/); as.match(em(y + 1), /air/)
  const b = [...q.bloques].filter(([k, b]) => /isolationbarrier/.test(String(b))).map(([k]) => k.split(',').map(Number)); as.ok(b.every(a => a[0] != x || a[2] != z)); as.ok(Math.min(...b.map(a => Math.hypot(a[0] - x, a[2] - z))) < 7)
})
test('num mundo sem ponte cortada não há caixa', () => { as.equal(caixas(mundo('VD.r.sobre.puentes = VD.r.sobre.puentes.filter(b => !b[3]); delete VD.r.sobre.cortado; vrPrepara()')).length, 0) })
test('a caixa fica do lado de Larkin, no lugar certo em qualquer direção e também numa curva', () => {
  const J = (co, p, casa) => JSON.parse(s.v(`JSON.stringify(vrCaja(${JSON.stringify(co)}, ${JSON.stringify([{ t: 0, p: [[0, 5], [10, 5]] }, { t: 2, p }])}, ${JSON.stringify(casa)}))`))
  as.deepEqual(J([0, 0], [[-100, 0], [100, 0]], [500, 0]), [9, 1, 'north']); as.deepEqual(J([0, 0], [[-100, 0], [100, 0]], [-500, 0]), [-9, -1, 'north']); as.equal(J([0, 0], [[0, -100], [0, 100]], [0, 500])[2], 'east')
  const c = J([0, 0], [[-100, 0], [4, 0], [4, 100]], [0, 500]); as.ok(Math.hypot(c[0], c[1]) >= 8); as.ok(Math.abs(c[0] - 4) <= 1, 'saiu da pista: ' + c)
  as.equal(s.v('vrCaja(null, [], [0, 0])'), null); as.equal(s.v('vrCaja([0, 0], [{ t: 2, p: [[500, 500], [600, 500]] }], [0, 0])'), null)
})
test('o papel sai só ali, uma vez por mundo, e nunca em outra dimensão nem num mundo sem a ponte', () => {
  const nada = { 'mcjty.lostcities.LostCities': { lostCitiesImp: { getLostInfo: () => ({ getChunkInfo: () => ({ getMultiBuildingInfo: () => null }) }) } } }
  const monta = (sobre, represa) => { const c = carrega(['server_scripts/notas_datos.js', 'server_scripts/notas_lugares.js'], { java: nada, globais: { VD: { r: { sobre, represa } }, Platform: { isLoaded: () => true } } })
    c.roda('var DADOS = {}; notaGuarda = () => ({ contains: k => k in DADOS, putString: (k, v) => { DADOS[k] = v } }); notaLivro = k => k; var regGuarda = () => ({ contains: () => false }), regChave = (l, x, y, z) => [x, y, z].join()'); c.global.REGISTRO = { TIPO: {} }
    return [(x, z, dim) => c.global.notaDoLugar({ getServer: () => ({}), getDimension: () => dim || 'minecraft:overworld', getBlock: () => ({ id: 'minecraft:air' }) }, x, 71, z, null), c] }
  const [p, c] = monta({ controles: [[100, 100, 1, 0]], cortado: [2000, -300, 60, 1] }, [3008, 320, 0])     // com represa no mesmo mundo, que não olha a posição
  as.equal(p(2020, -300), null); as.equal(p(2009, -299, 'minecraft:the_nether'), null); as.equal(p(2009, -299), 'cut_bridge'); as.equal(p(2009, -299), null); as.equal(c.global.NOTAS.avisou, false)
  const [v, d] = monta({ controles: [[100, 100, 1, 0]] }); as.equal(v(2009, -299), null); as.equal(d.global.NOTAS.avisou, false)
})
test('a caixa é um móvel que se revista', () => { const c = carrega(['server_scripts/registro_datos.js']); as.equal(c.global.REGISTRO.TIPO['doomsday_decoration:plasticbox'], 'caja') })
