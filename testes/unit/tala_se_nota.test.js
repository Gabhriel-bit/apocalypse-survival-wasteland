// Cortar uma árvore com machado: lascas e estalo a cada décimo, e o aviso uma vez só.  node --test testes/unit/tala_se_nota.test.js
const { test } = require('node:test'), assert = require('node:assert/strict')
const { carrega, Tag } = require('./ambiente')

const avanca = (vel, ticks, pos = 'a', t = { pos: '', p: 0, n: 0, LENTO: 40 }) => {
  const s = carrega(['client_scripts/tala_se_nota.js']), r = []
  for (let i = 0; i < ticks; i++) { const n = s.tsnAvanza(t, pos, vel); if (n) r.push([i + 1, n]) }
  return { r, t, s }
}
test('numa árvore grande avisa nove vezes, uma por décimo, até o tronco cair', () => {
  const { r } = avanca(1 / 240, 240)
  assert.deepEqual(r.map(x => x[1]), [1, 2, 3, 4, 5, 6, 7, 8, 9]); assert.ok(Math.abs(r[0][0] - 24) <= 1 && Math.abs(r[8][0] - 216) <= 1, JSON.stringify(r))
})
test('tronco solto, que cai rápido, e bloco que não se quebra não fazem nada', () => { assert.deepEqual(avanca(1 / 30, 30).r, []); assert.deepEqual(avanca(0, 300).r, []) })
test('trocar de tronco começa de novo', () => { const a = avanca(1 / 100, 55); assert.equal(a.t.n, 5); assert.equal(a.s.tsnAvanza(a.t, 'b', 1 / 100), 0); assert.equal(a.t.n, 0) })

// o script do cliente inteiro, com o jogo de mentira
function cliente(o = {}) {
  const visto = { lascas: 0, sons: [] }, tag = l => ({ hasTag: t => l.includes(t) })
  const q = { getX: () => 1, getY: () => 64, getZ: () => 2 }
  const C = { player: { mainHandItem: tag(o.mao || ['minecraft:axes']), playSound: (i, v, t) => visto.sons.push([i, v, t]) }, gameMode: { isDestroying: () => o.batendo !== false },
    hitResult: { getType: () => o.mira || 'BLOCK', getBlockPos: () => q, getLocation: () => ({ x: () => 1, y: () => 64, z: () => 2 }), getDirection: () => ({ getStepX: () => 1, getStepY: () => 0, getStepZ: () => 0 }) },
    level: { getBlock: () => Object.assign(tag(o.bloco || ['minecraft:logs']), { blockState: { getDestroyProgress: () => 1 / 100 } }), addParticle: () => { visto.lascas++ } } }
  const s = carrega(['client_scripts/tala_se_nota.js'], { globais: { module: undefined, Client: C } })
  for (let i = 0; i < 100; i++) s.dispara('ClientEvents.tick', {})
  assert.deepEqual(s.log.error, []); return visto
}
test('no cliente: lascas que aumentam e som de madeira cada vez mais grave', () => {
  const v = cliente(); assert.equal(v.sons.length, 9); assert.equal(v.lascas, 9 * 4 + 45); assert.ok(v.sons.every((x, i) => x[0] == 'minecraft:block.wood.break' && x[1] <= 0.75 && x[2] >= 0.5 && (!i || x[2] < v.sons[i - 1][2])))
})
test('no cliente: sem machado, sem tronco, sem bater ou sem mirar um bloco, nada', () => {
  for (const o of [{ mao: [] }, { bloco: [] }, { batendo: false }, { mira: 'MISS' }]) assert.deepEqual(cliente(o), { lascas: 0, sons: [] }, JSON.stringify(o))
})

function clica(pd, o = {}) {
  let disse = null; const s = carrega(['server_scripts/tala_se_nota.js']), tag = l => ({ hasTag: t => l.includes(t) }), tronco = ['minecraft:logs']
  s.dispara('BlockEvents.leftClicked', { player: { isCrouching: () => !!o.agachado, persistentData: pd, mainHandItem: tag(o.mao || ['minecraft:axes']), setStatusMessage: t => { disse = String(t) } }, block: Object.assign(tag(o.bloco || tronco), { up: tag(o.cima || tronco) }) })
  return disse
}
test('o aviso sai na primeira árvore e nunca mais', () => { const pd = new Tag(); assert.equal(clica(pd), 'The axe fells the whole tree: keep chopping.'); assert.equal(clica(pd), null) })
test('sem machado, agachado, em outro bloco ou num tronco solto não avisa e não gasta o aviso', () => {
  const pd = new Tag(); for (const o of [{ mao: [] }, { agachado: true }, { bloco: [] }, { cima: [] }]) assert.equal(clica(pd, o), null, JSON.stringify(o)); assert.notEqual(clica(pd), null)
})
