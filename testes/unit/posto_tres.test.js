// O posto de controle 3 existe em todo mundo novo, a guarita tem móvel e só ela dá o papel "Vehicle Count".  node --test testes/unit/posto_tres.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa.js'), { carrega } = require('./ambiente')
const V = carrega(['server_scripts/a_valle_calc.js'])
const P = { haven: [0, 0], mills: [2400, 0], landing: [0, 2000], gap: [-2400, 0], ridge: [0, -2000] }
const grade = agua => { const g = { x0: -4800, z0: -3200, paso: 32, nx: 301, nz: 201, agua: [], ciudad: [] }; for (let j = 0; j < 201; j++) for (let i = 0; i < 301; i++) { g.agua.push(agua(g.x0 + i * 32, g.z0 + j * 32) ? 1 : 0); g.ciudad.push(0) } return g }
const reta = (a, b, x, z) => { const p = []; for (let i = 0; i <= 150; i++) p.push([x * i / 150, z * i / 150]); return { t: 0, a, b, p } }
const nove = [reta('haven', 'mills', 2400, 0), reta('haven', 'gap', -2400, 0), reta('haven', 'landing', 0, 2000)]
const longe = (l, d) => l.every((a, i) => l.every((b, j) => i == j || Math.hypot(a[0] - b[0], a[1] - b[1]) >= d))

test('com o campo livre, um posto em cada saída, como antes', () => {
  const o = V.vlSobre(P, nove, grade(() => false)); as.equal(o.controles.length, 3); as.ok(longe(o.controles, 400))
})
test('se a água tapa os cruzamentos do cordão, os postos que faltam vão para outro trecho seco da rota 9', () => {
  const molha = (x, z) => { const d = Math.hypot(x, z); return d > 1000 && x < 600 }, g = grade(molha), o = V.vlSobre(P, nove, g)
  as.ok(o.controles.length >= 3, 'postos: ' + o.controles.length); as.ok(longe(o.controles, 150))
  for (const c of o.controles) { as.ok(!molha(c[0], c[1]), String(c)); as.ok(Math.abs(Math.hypot(c[2], c[3]) - 1) < .01); as.ok(o.senales.every(s => Math.hypot(s[0] - c[0], s[1] - c[1]) >= 60)) }
})
test('uma rota toda na água não trava nem inventa posto', () => as.equal(V.vlSobre(P, nove, grade(() => true)).controles.length, 0))

// a guarita inteira, bloco por bloco, num chão plano. ex: a rota vai de oeste a leste
function guarita(ex) {
  const s = servidor({ terreno: () => ({ alto: 70 }) }), lv = s.server.overworld()
  s.ctx.LV = lv; s.v(`vrPuesto(LV, [1000, 1000, ${ex ? 1 : 0}, ${ex ? 0 : 1}], 3)`); as.deepEqual(s.errores, [])
  return (a, b, y) => String(s.bloques.get((1000 + (ex ? a : b)) + ',' + (70 + y) + ',' + (1000 + (ex ? b : a))) || 'minecraft:air')
}
test('a mesa fica dentro da guarita, encostada no fundo, nas duas direções da rota, e sobra lugar para entrar', () => {
  for (const ex of [true, false]) {
    const em = guarita(ex), mesas = []; for (let a = -1; a <= 1; a++) for (let b = 7; b <= 8; b++) if (/low_desk/.test(em(a, b, 1))) mesas.push([a, b, em(a, b, 1)])
    as.equal(mesas.length, 1); const [a, b, id] = mesas[0]
    // o modelo ocupa também o bloco à esquerda de quem o usa: virada ao norte, o de oeste; virada a oeste, o de sul
    as.match(id, ex ? /facing=north/ : /facing=west/); const outro = ex ? a - 1 : a + 1; as.equal(b, 8); as.ok(outro >= -1 && outro <= 1, 'a mesa entra na parede'); as.match(em(outro, b, 1), /air/)
    for (const h of [1, 2]) { as.match(em(0, 6, h), /air/, 'a porta'); as.match(em(0, 7, h), /air/, 'depois da porta') }
    as.match(em(a, 9, 1), /terracotta/, 'encostada no fundo')
  }
})

test('o papel sai só na guarita do posto 3, uma vez, e nunca em outra dimensão', () => {
  const nada = { 'mcjty.lostcities.LostCities': { lostCitiesImp: { getLostInfo: () => ({ getChunkInfo: () => ({ getMultiBuildingInfo: () => null }) }) } } }
  const c = carrega(['server_scripts/notas_datos.js', 'server_scripts/notas_lugares.js'], { java: nada, globais: { VD: { r: { sobre: { controles: [[100, 100, 1, 0], [900, 100, 1, 0], [-700, 400, 0, 1], [50, 2000, 1, 0]] } } }, Platform: { isLoaded: () => true } } })
  const dados = c.roda('var DADOS = {}; notaGuarda = () => ({ contains: k => k in DADOS, putString: (k, v) => { DADOS[k] = v } }); notaLivro = k => k; var regGuarda = () => ({ contains: () => false }), regChave = (l, x, y, z) => [x, y, z].join(); DADOS')
  c.global.REGISTRO = { TIPO: {} }
  const pede = (x, z, dim) => c.global.notaDoLugar({ getServer: () => ({}), getDimension: () => dim || 'minecraft:overworld', getBlock: () => ({ id: 'minecraft:air' }) }, x, 71, z, null)
  for (const [x, z] of [[101, 108], [901, 108], [51, 2008], [-700, 420]]) as.equal(pede(x, z), null, x + ' ' + z)
  as.equal(pede(-692, 400, 'minecraft:the_nether'), null); as.equal(pede(-692, 400), 'checkpoint'); as.ok(dados.checkpoint); as.equal(pede(-692, 400), null); as.equal(c.global.NOTAS.avisou, false)
})
test('num mundo com represa, o posto 3 e a represa dão cada um o seu papel', () => {
  const nada = { 'mcjty.lostcities.LostCities': { lostCitiesImp: { getLostInfo: () => ({ getChunkInfo: () => ({ getMultiBuildingInfo: () => null }) }) } } }
  const c = carrega(['server_scripts/notas_datos.js', 'server_scripts/notas_lugares.js'], { java: nada, globais: { VD: { r: { sobre: { controles: [[100, 100, 1, 0], [900, 100, 1, 0], [-700, 400, 0, 1], [50, 2000, 1, 0]] }, represa: [3008, 320, 1] } }, Platform: { isLoaded: () => true } } })
  const dados = c.roda('var DADOS = {}; notaGuarda = () => ({ contains: k => k in DADOS, putString: (k, v) => { DADOS[k] = v } }); notaLivro = k => k; var regGuarda = () => ({ contains: () => false }), regChave = (l, x, y, z) => [x, y, z].join(); DADOS')
  c.global.REGISTRO = { TIPO: {} }
  const pede = (x, z, dim) => c.global.notaDoLugar({ getServer: () => ({}), getDimension: () => dim || 'minecraft:overworld', getBlock: () => ({ id: 'minecraft:air' }) }, x, 71, z, null)
  const [k, x0, z0, x1, z1] = c.global.NOTAS_SITIO.cutler_represa[0], w = c.roda(`notaGira(1, ${(x0 + x1) >> 1}, ${(z0 + z1) >> 1})`)
  as.equal(pede(-692, 400), 'checkpoint'); as.equal(pede(3008 + w[0], 320 + w[1]), k); as.equal(pede(500, 500), null); as.equal(c.global.NOTAS.avisou, false)
})
