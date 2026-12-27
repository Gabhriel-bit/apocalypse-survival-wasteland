// Da praça, onde se renasce, até a parada, onde a história começa: sempre há um caminho plano pela avenida, sem depender de rampas
const { test } = require('node:test'), as = require('node:assert/strict'), { lee, servidor } = require('./apoio_mapa.js'), { vnReparte } = require('../../pack/kubejs/server_scripts/a_valle_nivel.js')
const mundo = {}; new Function('global', lee('server_scripts/ciudad_datos.js'))(mundo); const C = mundo.CIUDAD, piezas = C.map(m => [m.a, m.b, m.w, m.d, m.uso]), N = 5
const lote = {}; C.forEach(m => { for (let i = 0; i < m.w; i++) for (let j = 0; j < m.d; j++) lote[(4 * m.a + 1 + i) + ',' + (4 * m.b + 1 + j)] = m.uso })
// a pé, chunk por chunk: ruas, praça e parada, e só entre chunks do mesmo nível
function llega(v) {
  const n = (x, z) => v[Math.floor(x / 4) + ',' + Math.floor(z / 4)], pasa = (x, z) => n(x, z) !== undefined && (lote[x + ',' + z] ? /^(plaza|parada)$/.test(lote[x + ',' + z]) : !(x & 3) || !(z & 3))
  const q = Object.keys(lote).filter(k => lote[k] == 'plaza').map(k => k.split(',').map(Number)), vis = new Set(q.map(String))
  for (let i = 0; i < q.length; i++) { const [x, z] = q[i]; if (lote[x + ',' + z] == 'parada') return true; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const p = [x + a, z + b]; if (!vis.has(String(p)) && pasa(...p) && n(...p) == n(x, z)) { vis.add(String(p)); q.push(p) } } }
  return false
}
test('404 terrenos com morros: sempre se chega da praça à parada sem subir nem descer', () => {
  let r = 11, sin = 0, saltos = 0; const az = () => (r = r * 48271 % 2147483647) / 2147483647
  for (let t = 0; t < 404; t++) {
    const f = [az() * 6, az() * 6, 1.2 + az() * 3, 1.2 + az() * 3, 8 + az() * 45], alto = (a, b) => 80 + f[4] * Math.sin(a / f[2] + f[0]) * Math.cos(b / f[3] + f[1]) + az() * 6
    const o = vnReparte(piezas, -N, N - 1, alto); if (!llega(o.m)) sin++
    for (const k in o.m) { const [a, b] = k.split(',').map(Number); for (const p of [(a + 1) + ',' + b, a + ',' + (b + 1)]) if (o.m[p] !== undefined && Math.abs(o.m[p] - o.m[k]) > 1) saltos++ }
    if (o.via !== null) for (let b = -N; b < N; b++) as.equal(o.m['-3,' + b], o.via)
  }
  as.equal(sin, 0, sin + ' mundos sem caminho'); as.equal(saltos, 0, 'mais de um nível entre quarteirões vizinhos')
})
test('o plano de Larkin deixa a avenida livre entre as duas', () => {
  const pl = C.find(m => m.uso == 'plaza'), pa = C.find(m => m.uso == 'parada'); for (let x = 4 * pl.a; x <= 4 * pa.a + 3; x++) as.equal(lote[x + ',' + 4 * pa.b], undefined, 'lote em cima da avenida em ' + x)
  as.equal(4 * pl.b + 1 + pl.d, 4 * pa.b, 'a praça não dá para essa avenida')
})
test('num mundo inteiro com morros, com as ruas já niveladas: o caminho continua plano, e um mundo antigo fica como nasceu', () => {
  let n = 0
  for (const [f, g] of [[0, 0], [1, 2], [2.5, 4], [4, 1], [5.2, 3.3]]) {
    const s = servidor({ ciudad: ['ciudad_datos', 'ciudad'].map(q => lee(`server_scripts/${q}.js`)).concat('global.ciudadAvenidas = () => [3, 5]'), edificios: new Proxy({}, { get: () => [3, 3] }), solaEnElCampo: true, avenidas: [3, 5], relieve: (x, z) => 10 + 24 * Math.sin(x / 80 + f) + 18 * Math.cos(z / 60 + g) }); s.v('vdNace(Utils.server.overworld())')
    const k = s.v('VD.antes && VD.antes.k'); if (!k) continue; n++
    const [cx, cz] = k.c, inf = s.getLostInfo(), nv = (x, z) => inf.getChunkInfo(x, z).getCityLevel(), pl = k.m.find(m => m[3] == 'plaza'), pa = k.m.find(m => m[3] == 'parada'), L = nv(pl[1], pl[2]), z = pa[2] - 1
    for (let x = pl[1]; x <= pa[1] + 2; x++) as.equal(nv(x, z), L, 'degrau na avenida em ' + (x - cx)); as.equal(nv(pa[1] + 1, pa[2] + 1), L, 'parada em outro nível')
    const v = Object.assign({}, k.v); v['1,0'] = L + 1; s.v('X = null'); s.ctx.X = v; as.equal(s.v("vnLlano(X, VD.antes.k.m.map(m => [m[1] - VD.antes.k.c[0], m[2] - VD.antes.k.c[1], m[5], m[6], String(m[3])]))"), null)
  }
  as.ok(n >= 3, 'só ' + n + ' mundos com Larkin')
})
