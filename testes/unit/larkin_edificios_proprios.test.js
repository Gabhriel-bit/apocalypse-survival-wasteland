// Os prédios próprios de Larkin: cada um uma vez, no seu lugar, também quando o lote dele não cabe.  node --test testes/unit/larkin_edificios_proprios.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { servidor, lee } = require('./apoio_mapa')
const plano = ['ciudad_datos', 'ciudad'].map(n => lee(`server_scripts/${n}.js`)), M = path.join(__dirname, '../../pack/kubejs/data/apocalypse/lostcities/multibuildings')
const edificios = {}; fs.readdirSync(M).forEach(f => { const j = JSON.parse(fs.readFileSync(path.join(M, f), 'utf8')); edificios['apocalypse:' + f.slice(0, -5)] = [j.dimx, j.dimz] })
const NA_CIDADE = ['granja', 'manzana_0_2', 'manzana_1_2', 'manzana_2_1', 'manzana_3_1', 'aserradero', 'vivero', 'ferreteria'].map(n => 'apocalypse:larkin_' + n), NO_CAMPO = ['radio', 'antena', 'preparada'].map(n => 'apocalypse:larkin_' + n)
// agua(a, b): chunks contados do cruzamento
const nasce = agua => { const s = servidor({ ciudad: plano, edificios, autopista: () => false, terreno: () => ({ agua: false, ciudad: false, bosque: false, alto: 84 }) }); if (agua) { s.ctx.AGUA = agua; s.v('var SL = vdLibre, SC = vdCampo, CR = null; vdLibre = (l, i, x, z) => !AGUA(x - CR[0], z - CR[1]) && SL(l, i, x, z); vdCampo = (l, i, x, z) => !AGUA(x - CR[0], z - CR[1]) && SC(l, i, x, z); var SP = vdPiezas; vdPiezas = function (l, i, c, k, f, g) { CR = c; return SP(l, i, c, k, f, g) }') }
  s.v('global.valleNace(Utils.server.overworld())'); as.deepEqual(s.errores, []); return JSON.parse(s.v('JSON.stringify(VD.antes.k)')) }
const confere = k => {
  const ya = {}; k.m.forEach(m => { as.deepEqual([m[5], m[6]], edificios[m[0]], m[0] + ' com outro tamanho'); for (let n = 0; n < m[5] * m[6]; n++) { const x = m[1] + n % m[5], z = m[2] + Math.floor(n / m[5]), c = x + ',' + z; as.ok(!ya[c], m[0] + ' pisa ' + ya[c]); ya[c] = m[0]; if (m[3] != 'suelta' && m[5] == 3 && m[6] == 3) as.ok((x - k.c[0]) % 4 && (z - k.c[1]) % 4, m[0] + ' em cima de uma rua') } })
  NA_CIDADE.concat(NO_CAMPO).forEach(id => as.equal(k.m.filter(m => m[0] == id).length, 1, id)); as.equal(k.m.filter(m => /^apocalypse:(cutler|cinder|stonebrook|vandermark)_/.test(m[0])).length, 0)
}
test('com terreno bom, os onze estão no lote do plano ou perto dele', () => { const k = nasce(); confere(k); const v = k.m.find(m => m[0] == 'apocalypse:larkin_vivero'); as.deepEqual([v[1] - k.c[0], v[2] - k.c[1]], [1, 13]) })
test('se o lote de um deles fica na água, ele ocupa o de uma casa comum', () => { const k = nasce((a, b) => a >= -7 && a <= -5 && b >= -15 && b <= -13 || a >= -15 && a <= -13 && b >= 5 && b <= 7 || a >= 1 && a <= 3 && b >= 13 && b <= 15); confere(k) })
test('sem lugar no campo a leste, a rádio e a antena também aparecem, e as duas primeiras casas soltas não mudam', () => {
  const f = k => k.m.filter(m => m[3] == 'suelta').slice(0, 2).map(m => m[0]), k = nasce((a, b) => a > 17 || b > 17 || b < -23 || a < -24); confere(k); as.deepEqual(f(k), f(nasce()))
})
test('a plaza, a parada e os prédios que a história usa ficam onde estavam', () => {
  const k = nasce(), em = (id, a, b) => as.ok(k.m.some(m => m[0] == 'apocalypse:' + id && m[1] == k.c[0] + 4 * a + 1 && m[2] == k.c[1] + 4 * b + 1), id)
  em('larkin_plaza_0_3', 0, -1); em('larkin_parada_0_1n', 3, 0); em('larkin_comisaria_0_3n', 1, 0); em('pueblo_tienda_0_3', -1, -1); em('pueblo_estacion_0_2n', 2, -2); em('pueblo_baldio_0_2', -2, 1); em('larkin_hotel_0_3n', 0, 0)
})

test('o teto do celeiro da granja não tem fresta de ponta a ponta', () => {
  // regressão: onde a inclinação muda faltava uma chapa, e o céu aparecia numa linha inteira
  const B = path.join(__dirname, '../../pack/kubejs/data/apocalypse/lostcities'), J = c => JSON.parse(fs.readFileSync(path.join(B, c + '.json'), 'utf8'))
  const ar = new Set([' ', ...J('palettes/larkin_granja').palette.filter(q => q.block === 'minecraft:air').map(q => q.char)]), partes = {}
  const cheio = (x, y, z) => {
    const n = `parts/larkin_granja_${x >> 4}_${z >> 4}_${Math.floor(y / 6)}`
    if (!(n in partes)) partes[n] = fs.existsSync(path.join(B, n + '.json')) ? J(n).slices : null
    return !!partes[n] && !ar.has(partes[n][y % 6][z & 15][x & 15])
  }
  const coberto = (x, z) => { for (let y = 9; y < 24; y++) if (cheio(x, y, z)) return true; return false }
  for (let x = 28; x < 43; x++) {
    let aberto = 0
    for (let z = 5; z < 28; z++) if (!coberto(x, z)) aberto++
    as.ok(aberto < 12, `x = ${x}: ${aberto} de 23 sem teto`)
  }
})
