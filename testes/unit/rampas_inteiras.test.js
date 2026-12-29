// As rampas de rua do Lost Cities voltam a ficar inteiras depois do passo de ruínas, que as corta numa altura sorteada
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa.js'), { vnCuna, vnPiso } = require('../../pack/kubejs/server_scripts/a_valle_nivel.js')
const LADOS = { XMIN: [-1, 0], XMAX: [1, 0], ZMIN: [0, -1], ZMAX: [0, 1] }
test('a cunha é a peça street_stair do mod: sobe seis blocos, para o lado certo', () => {
  // fatias 1 e 6 da peça, com o lado alto em x = 0, coluna do meio e as duas da borda
  const fila = (k, w) => { let s = ''; for (let x = 0; x < 16; x++) { const q = vnCuna('XMIN').find(c => c[0] == x && c[1] == w && c[2] == k); s += q ? { calle: 'S', losa: '_', borde: 'A', borde_losa: '=', muro: 'v', reja: ':' }[q[3]] : '~' } return s }
  as.equal(fila(1, 8), 'SSSSSSSSSSSSS_~~'); as.equal(fila(1, 4), 'AAAAAAAAAAAAA=~~'); as.equal(fila(1, 3), 'vvvvvvvvvvvvvv::'); as.equal(fila(3, 11), 'AAAAAAAAA=~~~~~~')
  as.equal(fila(6, 5), 'SSS_~~~~~~~~~~~~'); as.equal(fila(6, 12), 'vvvv::~~~~~~~~~~'); as.equal(fila(1, 2), '~'.repeat(16)); as.equal(fila(1, 13), '~'.repeat(16))
  for (const l in LADOS) { const c = vnCuna(l).filter(q => q[2] == 6 && q[3] == 'calle'), m = i => c.reduce((a, q) => a + q[i], 0) / c.length - 7.5; as.equal(Math.sign(Math.round(m(0))), LADOS[l][0], l); as.equal(Math.sign(Math.round(m(1))), LADOS[l][1], l); as.equal(new Set(vnCuna(l).map(q => q.slice(0, 3).join())).size, vnCuna(l).length) }
})
// um chunk de rua com a rampa cortada em qualquer altura; devolve o que ficou e se dá para subir a pé
function conserta(lado, corte, extra = {}) {
  const s = servidor(), y0 = vnPiso(2), m = new Map(), k = (x, y, z) => x + ',' + y + ',' + z, pone = []
  for (let x = 0; x < 16; x++) for (let z = 0; z < 16; z++) m.set(k(x, y0, z), 'minecraft:gray_concrete'); vnCuna(lado).forEach(c => { if (c[2] <= corte) m.set(k(c[0], y0 + c[2], c[1]), 'x:' + c[3]) }); Object.keys(extra).forEach(q => m.set(q, extra[q]))
  s.ctx.F = { lv: { getBlockState: p => { const b = m.get(k(p.x, p.y, p.z)); return { canBeReplaced: () => !b, isAir: () => !b, getBlock: () => ({ getId: () => (b || 'minecraft:air').replace(/\[.*/, '') }), toString: () => b || 'minecraft:air' } }, setBlock: (p, b, f) => { pone.push([p.x, p.y, p.z, String(b), f]); /:air$/.test(String(b)) ? m.delete(k(p.x, p.y, p.z)) : m.set(k(p.x, p.y, p.z), String(b)) } }, ci: { getStreetSlopeDirection: () => lado, getCityLevel: () => 2 }, n: 0 }
  s.v('var tarea = vrRampa(F.lv, 0, 0, F.ci, () => { F.n++; return true })'); let v = 0; while (!s.v('tarea()')) as.ok(++v < 60)
  as.equal(s.ctx.F.n, 1, 'o chunk segue com o que vinha depois'); as.deepEqual(s.errores, [])
  const [a, b] = LADOS[lado], topo = (x, z) => { let y = y0 + 8; while (y > y0 && !m.has(k(x, y, z))) y--; return y }; let alto = null, sube = true
  for (let i = 0; i < 16; i++) { const t = 15 - i, x = a > 0 ? 15 - t : a < 0 ? t : 8, z = b > 0 ? 15 - t : b < 0 ? t : 8, y = topo(x, z); if (alto !== null && y - alto > 1) sube = false; alto = y }
  return { pone, m, sube, alto: alto - y0 }
}
test('cortada em qualquer altura e para qualquer lado, a rampa volta a subir os seis blocos', () => {
  for (const l in LADOS) for (let c = 0; c < 6; c++) { const r = conserta(l, c); as.ok(r.sube, l + ' cortada em ' + c); as.equal(r.alto, 6); as.ok(r.pone.every(q => q[1] > vnPiso(2) + c), 'mexeu no que estava inteiro') }
})
test('uma rampa inteira não muda, os ferros que a ruína deixa saem do caminho, e o resto do que há em cima fica', () => {
  as.equal(conserta('XMAX', 6).pone.length, 0); const y = vnPiso(2)
  const r = conserta('XMAX', 2, { ['14,' + (y + 3) + ',8']: 'minecraft:iron_bars', ['13,' + (y + 3) + ',8']: 'minecraft:chest' }); as.equal(r.m.get('14,' + (y + 3) + ',8'), 'minecraft:gray_concrete'); as.equal(r.m.get('13,' + (y + 3) + ',8'), 'minecraft:chest')
  const s = servidor(); s.ctx.F = { ci: { getStreetSlopeDirection: () => null } }; s.v('F.f = () => true'); as.ok(s.v('vrRampa(null, 0, 0, F.ci, F.f) === F.f'), 'rua sem rampa')
})
// o terreno planta árvores na terra do meio da rua depois da rampa: a copa ocupa os degraus de cima e a losa não entrava
test('uma árvore em cima da rampa sai, com o tronco inteiro, e dá para subir; a cerca viva e os prédios ficam', () => {
  const y = vnPiso(2)
  for (const l in LADOS) {
    const e = {}, folha = 'minecraft:birch_leaves[distance=2,persistent=false]', p = (x, h, z) => x + ',' + (y + h) + ',' + z
    for (const [x, z] of [[8, 8], [6, 9]]) { for (let h = 1; h < 12; h++) e[p(x, h, z)] = 'minecraft:birch_log[axis=y]'; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) for (let h = 4; h < 14; h++) { const c = p(x + i, h, z + j); if (!e[c] && x + i >= 0 && x + i < 16 && z + j >= 0 && z + j < 16) e[c] = folha } }
    e[p(l[0] == 'X' ? 8 : 5, 9, l[0] == 'X' ? 5 : 8)] = 'minecraft:azalea_leaves[persistent=true]'; const fica = p(l[0] == 'X' ? 8 : 5, 9, l[0] == 'X' ? 5 : 8), casa = p(1, 5, 1); e[casa] = 'minecraft:bricks'
    const r = conserta(l, 2, e), cuna = {}; vnCuna(l).forEach(c => { cuna[c[0] + ',' + c[1]] = Math.max(cuna[c[0] + ',' + c[1]] || 0, c[2]) })
    for (let a = 0; a < 16; a++) for (let b = 4; b < 12; b++) { const [x, z] = l[0] == 'X' ? [a, b] : [b, a], h = cuna[x + ',' + z] || 0; for (let d = 1; d <= 4; d++) as.ok(!/birch/.test(r.m.get(p(x, h + d, z)) || ''), l + ' tapada em ' + [x, h + d, z]) }
    vnCuna(l).forEach(c => as.ok(!/birch/.test(r.m.get(p(c[0], c[2], c[1])) || ''), 'degrau que falta')); as.ok(![...r.m.values()].some(b => /_log/.test(b)), 'tronco no ar')
    as.match(r.m.get(fica), /azalea/); as.equal(r.m.get(casa), 'minecraft:bricks'); as.ok(r.pone.filter(q => /:air$/.test(q[3])).every(q => q[4] == 3), 'os vizinhos têm de saber, para a copa secar')
  }
})
// o mundo guardava como feito o chunk que ainda esperava a vez: quem saía logo depois de chegar deixava a rampa cortada para sempre
test('o que ainda está na fila não é guardado como feito, e volta a ser feito quando o mundo abre de novo', () => {
  const s = servidor(); s.v("VR.hechas = { '1,1': 1, '2,2': 1, '3,3': 1, '4,4': 1 }; VR.cola = [['3,3', 5], ['4,4', 9]]; VR.k = '2,2'; VR.tarea = () => false")
  as.equal(s.v("vrTerminados().join(';')"), '1,1'); s.v('VR.tarea = null'); as.equal(s.v("vrTerminados().join(';')"), '1,1;2,2'); s.v('VR.cola = []'); as.equal(s.v("vrTerminados().join(';')"), '1,1;2,2;3,3;4,4')
})
