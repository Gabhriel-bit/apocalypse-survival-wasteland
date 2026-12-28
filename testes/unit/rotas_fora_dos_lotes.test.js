// Nenhuma rota do papel atravessa um prédio fixo.  node --test testes/unit/rotas_fora_dos_lotes.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, lee } = require('./apoio_mapa.js')
const cidade = [lee('server_scripts/ciudad_datos.js'), lee('server_scripts/ciudad.js'), 'global.ciudadAvenidas = () => [3, 5]']
const s = servidor({}), roda = (cruzes, caixas) => JSON.parse(s.v(`JSON.stringify(vlRodea(${JSON.stringify(cruzes)}, ${JSON.stringify(caixas)}))`))
const entra = (l, c) => { for (let i = 1; i < l.length; i++) for (let k = 0; k <= 200; k++) { const x = l[i - 1][0] + (l[i][0] - l[i - 1][0]) * k / 200, z = l[i - 1][1] + (l[i][1] - l[i - 1][1]) * k / 200; if (x > c[0] + .1 && x < c[2] - .1 && z > c[1] + .1 && z < c[3] - .1) return true } return false }

test('a linha contorna a caixa pelo lado mais curto e guarda as pontas', () => {
  const l = [[-200, 10], [200, 10]], c = [-40, -20, 40, 60], r = roda(l, [c]); as.ok(entra(l, c)); as.ok(!entra(r, c), JSON.stringify(r))
  as.deepEqual([r[0], r[r.length - 1]], [l[0], l[1]]); as.ok(r.some(p => p[1] == -20) && !r.some(p => p[1] == 60), 'foi pelo lado comprido')
})
test('duas caixas vizinhas: o desvio de uma não entra na outra', () => {
  const l = [[-300, 0], [300, 0]], a = [-60, -30, 0, 50], b = [-60, -120, 0, -35], r = roda(l, [a, b]); for (const c of [a, b]) as.ok(!entra(r, c), JSON.stringify(r))
})
test('uma linha que não toca em nada, que passa pela borda ou que termina dentro fica igual', () => {
  for (const [l, c] of [[[[0, 0], [100, 0], [100, 300]], [20, 40, 60, 90]], [[[0, 40], [100, 40]], [20, 40, 60, 90]], [[[0, 60], [40, 60]], [20, 40, 60, 90]]]) as.deepEqual(roda(l, [c]), l)
  as.deepEqual(roda([[0, 0], [9, 9]], []), [[0, 0], [9, 9]])
})
test('a linha não avança e volta sobre si mesma; as curvas de verdade e o desvio de uma casa ficam', () => {
  const tira = (l, c) => JSON.parse(s.v(`JSON.stringify(vlSinPuntas(${JSON.stringify(l)}, ${JSON.stringify(c || [])}))`))
  as.deepEqual(tira([[0, 0], [32, 0], [56, 0], [40, 0], [40, 32], [40, 64]]), [[0, 0], [32, 0], [40, 0], [40, 32], [40, 64]]); as.deepEqual(tira([[8, 856], [-8, 856], [-8, 872], [-8, 888], [-16, 856], [-48, 848]]), [[8, 856], [-8, 856], [-16, 856], [-48, 848]])
  for (const l of [[[0, 0], [100, 0], [100, 100], [0, 100]], [[0, 0], [200, 0], [100, 10]]]) as.deepEqual(tira(l), l)
  const volta = [[0, 0], [20, -42], [40, 0]]; as.deepEqual(tira(volta, [[10, -20, 30, 20]]), volta); as.equal(tira(volta).length, 2)
})
test('dentro da cidade a rota não usa uma rua tapada por um lote, nem quando as ruas não se ligam', () => {
  // cidade de 20 x 20 chunks, ruas a cada 4, e um lote de 3 x 9 atravessado no meio
  const corre = corta => JSON.parse(s.v(`(function () { var G = { x0: 0, z0: 0, paso: 32, nx: 11, nz: 11, ciudad: [], agua: [], lote: {}, cajas: [] }, r = null; for (var i = 0; i < 121; i++) { G.ciudad.push(1); G.agua.push(0) }
    for (var x = 8; x < 11; x++) for (var z = 4; z < 13; z++) G.lote[x + ',' + z] = 1
    G.calle = (x, z) => ${corta} && x == 12 ? 0 : x % 4 == 0 || z % 4 == 0 ? 1 : 0
    var C = { luego: l => { l.forEach(f => { while (f() === false); }) } }; vlCallesP(C, G, [[8, 136], [72, 136], [136, 136], [200, 136], [312, 136]], {}, o => { r = o }); return JSON.stringify(r) })()`))
  for (const corta of [false, true]) { const r = corre(corta); as.ok(r && r.length > 2); as.ok(!entra(r, [128, 64, 176, 208]), corta + ' ' + JSON.stringify(r)); as.ok(r[r.length - 1][0] > 290) }
})
test('no vale inteiro: nenhuma rota passa por dentro de um prédio', () => {
  const q = servidor({ edificios: new Proxy({}, { get: () => [3, 3] }), solaEnElCampo: true, ciudad: cidade }); q.v('vdNace(Utils.server.overworld())'); q.da('carga', {}); q.v('VD.rapido = true'); for (let i = 0; i < 40000 && q.v('VD.C != null || VD.falta > 0'); i++) q.tick(1); as.deepEqual(q.errores, []); as.equal(q.v('VD.fase'), 'listo')
  const tem = new Map(), poe = (n, x, z, w, d) => { for (let a = 0; a < w; a++) for (let b = 0; b < d; b++) tem.set((x + a) + ',' + (z + b), n) }
  JSON.parse(q.v('JSON.stringify(VD.r.larkin.m)')).forEach(m => poe(m[0], m[1], m[2], m[5], m[6]))
  const lug = JSON.parse(q.v('JSON.stringify(VD.r.lugares)')).filter(l => l.f && !l.p); lug.forEach(l => (l.fs || [l.f]).forEach(f => poe(l.q, f[1], f[2], 3, 3))); as.ok(lug.length > 5 && tem.size > 100, lug.length + ' lugares, ' + tem.size + ' chunks')
  const pisa = new Set(); for (const c of JSON.parse(q.v('JSON.stringify(VD.r.caminos.map(c => vrMuestras(c.p, 4)))'))) for (const p of c) { const n = tem.get(Math.floor(p[0] / 16) + ',' + Math.floor(p[1] / 16)); if (n) pisa.add(n) }
  as.deepEqual([...pisa], [])
})
