// O aeródromo (ato 5) e a prisão não ficam sem lugar: sem terreno bom perto, a busca vai longe, em passos curtos
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa')
const T = { 'apocalypse:prision': [7, 3] }; for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) T[`apocalypse:aerodromo_${i}_${j}`] = [2, 2]
// t(x, z): o que muda do campo plano, { agua, ciudad, alto }, em blocos
const procura = (que, t, x = 8, z = 8, caminos = []) => {
  const f = (a, b) => Object.assign({ agua: false, bosque: false, ciudad: false, alto: 72 }, t(a, b)), q = servidor({ edificios: T, autopista: () => false, terreno: f }); q.v('vdEmpieza(Utils.server)'); Object.assign(q.ctx, { TT: f, Q: que, PX: x, PZ: z, CA: JSON.stringify(caminos) })
  const r = JSON.parse(q.v(`(function () { var lv = Utils.server.overworld(), inf = VD_LC.lostCitiesImp.getLostInfo(lv), n, t, o, i, max = 0
    VD.r = { lugares: [], caminos: JSON.parse(CA), pueblos: {} }; VD.usados = {}; for (n = 0; n < VD.g.agua.length; n++) { t = TT((n % 301) * 32 - 4800, Math.floor(n / 301) * 32 - 3200); VD.g.agua[n] = t.agua ? 1 : 0; VD.g.ciudad[n] = t.ciudad ? 1 : 0; VD.g.alto[n] = t.alto }
    var l = { q: Q, id: Q == 'prison' ? 'prision' : 'aerodromo', x: PX, z: PZ }; vdReserva(lv, inf, l); var perto = !!l.f; o = Q == 'prison' ? vdPrisionLejos(lv, inf, l) : vdAerodromoLejos(lv, inf, l); if (!l.f) for (i = 0; i < o.length; i++) while (o[i]() === false) max++
    return JSON.stringify({ perto: perto, f: l.f || null, fs: l.fs || null, x: l.x, z: l.z, passos: max, fijas: (VD.r.fijas || []).length }) })()`)); as.deepEqual(q.errores, []); return r
}
const longe = r => Math.max(Math.abs(r.f[1]), Math.abs(r.f[2])), K = 16
// degraus de 40 blocos a cada 48: nenhum retângulo de 64 x 128 é plano
const serra = a => ({ alto: Math.floor(a / 48) % 2 ? 72 : 112 })
test('terreno bom perto: não muda nada', () => { const r = procura('airfield', () => ({})); as.ok(r.perto); as.equal(longe(r), 0) })
test('só há terreno plano a 40 chunks: o aeródromo vai para lá, com as oito peças juntas', () => {
  const r = procura('airfield', a => a > 40 * K ? {} : serra(a)); as.ok(!r.perto && r.f, 'sem aeródromo'); as.ok(r.f[1] >= 38 && r.f[1] <= 44, 'a ' + r.f[1]); as.equal(r.fs.length, 8)
  as.deepEqual(r.fs.map(q => [q[0], q[1] - r.f[1], q[2] - r.f[2]]), [0, 1].flatMap(i => [0, 1, 2, 3].map(j => [`apocalypse:aerodromo_${i}_${j}`, i * 2, j * 2]))); as.deepEqual([r.x, r.z], [r.f[1] * K + 32, r.f[2] * K + 64])
})
test('nenhuma estrada cruza a pista', () => {
  const r = procura('airfield', () => ({}), 8, 8, [{ p: [[-3000, 60], [3000, 60]] }]); as.ok(r.f); as.ok(r.f[2] * K > 60 || (r.f[2] + 8) * K < 60, 'a estrada passa pela pista: ' + r.f)
})
test('nunca na água nem dentro de uma cidade', () => { const r = procura('airfield', a => a < -30 * K ? {} : a > 0 ? { ciudad: true } : { agua: true, alto: 50 }); as.ok(r.f, 'sem aeródromo'); as.ok(r.f[1] + 4 <= -30, 'em ' + r.f[1]) })
test('nunca fora do vale desenhado no papel', () => { as.equal(procura('airfield', a => a > 4720 ? {} : serra(a), 4000).f, null) })
test('a prisão sem quarteirão livre perto vai até o de uma cidade mais longe', () => {
  const r = procura('prison', a => a > 35 * K ? { ciudad: true } : { agua: true, alto: 50 }); as.ok(!r.perto && r.f, 'sem prisão'); as.ok(r.f[1] >= 35 && longe(r) <= 60, 'a ' + longe(r)); as.equal(r.fijas, 0)
})
test('sem nenhuma cidade ao alcance, ela funda uma pequena em terra seca', () => {
  const r = procura('prison', a => a > 30 * K ? {} : { agua: true, alto: 50 }); as.ok(!r.perto && r.f, 'sem prisão'); as.ok(r.f[1] >= 30, 'a ' + r.f[1]); as.equal(r.fijas, 1)
})
