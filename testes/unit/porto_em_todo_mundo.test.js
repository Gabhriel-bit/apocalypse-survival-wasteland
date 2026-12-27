// O porto não fica sem lugar: sem margem boa perto, a busca vai até 65 chunks, e só no fim aceita uma margem mais alta
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa')
const T = {}; for (const k of 'neso') T['apocalypse:puerto_' + k] = k == 'e' || k == 'o' ? [3, 7] : [7, 3]
// alto(x, z): a altura do chão; rio de 80 blocos de oeste a leste, com o começo em z0
const procura = (z0, alto, x = 8) => {
  const q = servidor({ edificios: T, terreno: (a, b) => ({ agua: b >= z0 && b < z0 + 80, bosque: false, ciudad: false, alto: b >= z0 && b < z0 + 80 ? 50 : alto(a, b) }) }); q.v('vdEmpieza(Utils.server)')
  q.ctx.AG = (a, b) => b >= z0 && b < z0 + 80; q.ctx.AL = alto; q.ctx.PX = x
  q.v('VD.r = { lugares: [] }; VD.usados = {}; VD.g.ciudad.fill(0); for (var n = 0; n < VD.g.agua.length; n++) { VD.g.agua[n] = AG((n % 301) * 32 - 4800, Math.floor(n / 301) * 32 - 3200) ? 1 : 0 } L1 = { q: "harbor", id: "puerto", x: PX, z: 8 }; vdReserva(Utils.server.overworld(), VD_LC.lostCitiesImp.getLostInfo(Utils.server.overworld()), L1); vdPuertoLejos(Utils.server.overworld(), L1).forEach(f => f())')
  as.deepEqual(q.errores, []); return JSON.parse(JSON.stringify(q.v('L1.f || null')))
}
const longe = f => Math.max(Math.abs(f[1]), Math.abs(f[2]))
test('margem boa a 45 chunks: o porto vai para lá', () => { const f = procura(48 * 16, () => 66); as.ok(f, 'sem porto'); as.ok(longe(f) > 33 && longe(f) <= 65, 'a ' + longe(f)) })
test('perto só há margem alta: ganha a baixa, mesmo mais longe', () => { const f = procura(320, a => a > 45 * 16 ? 66 : 82); as.ok(f, 'sem porto'); as.ok(f[1] >= 45, 'ficou na margem alta: ' + f) })
test('só há margem alta: melhor essa do que nenhuma, mas nunca um barranco', () => { const f = procura(320, () => 82); as.ok(f, 'sem porto'); as.ok(longe(f) < 25); as.equal(procura(320, () => 100), null) })
test('nunca fora do vale desenhado no papel', () => { const f = procura(320, a => a > 4700 ? 66 : 100, 4200); as.equal(f, null) })
