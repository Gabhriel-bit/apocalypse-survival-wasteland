// A praça de Larkin, onde se aparece e se renasce sem cama, fica sem as árvores do bioma, qualquer que seja.  node --test testes/unit/praca_sem_arvores.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { servidor, lee, B } = require('./apoio_mapa.js')
const K = { c: [0, 0], m: [['a:parada', 5, 1, 'parada', 1, 3, 3], ['a:plaza', 1, 1, 'plaza', 1, 3, 3]], v: { '1,0': 2, '0,0': 2 } }, X = 16, Z = 16, P = 84, SP = [X + 6, P, Z + 42]      // o lote vai de 16,16 a 63,63 e a primeira camada livre é 84
const chave = (x, y, z) => x + ',' + y + ',' + z, sem = id => String(id).replace(/\[.*/, ''), hash = id => [...sem(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)
function mundo(blocos, o = {}) {
  const s = servidor(), m = new Map(Object.entries(blocos)), pd = new Map(Object.entries(o.pd || {})); let puts = 0
  const lv = {
    hasChunk: () => true, getChunk: x => ({ getInhabitedTime: () => x < 5 && o.vivido || 0 }), getSharedSpawnPos: () => ({ getX: () => SP[0], getY: () => SP[1], getZ: () => SP[2] }),
    getHeight: (t, x, z) => { let y = P + 40; while (y > P - 1 && !m.has(chave(x, y, z))) y--; return Math.max(P, y + 1) },
    getBlockState: p => { const id = m.get(chave(p.x, p.y, p.z)) || (p.y < P ? 'minecraft:grass_block' : 'minecraft:air'); return { isAir: () => id == 'minecraft:air', getBlock: () => ({ hashCode: () => hash(id) }), toString: () => id } },
    setBlock: (p, b) => { puts++; String(b) == 'minecraft:air' ? m.delete(chave(p.x, p.y, p.z)) : m.set(chave(p.x, p.y, p.z), String(b)) }
  }
  s.ctx.F = { K, server: { t: 3, getTickCount: () => s.ctx.F.server.t, overworld: () => lv, persistentData: { getBoolean: k => !!pd.get(k), putBoolean: (k, v) => pd.set(k, v) } } }
  s.ctx.Block = { getBlock: id => ({ hashCode: () => hash(id) }) }
  s.v(lee('server_scripts/cine_larkin.js').split('\n').filter(l => /^const CLAR = /.test(l)).join('') + '\n' + /function clarGira[\s\S]*?\n}\n/.exec(lee('server_scripts/cine_larkin.js'))[0] + /function clarEntre.*\n/.exec(lee('server_scripts/cine_larkin.js'))[0])
  s.v('var TICS = []; ServerEvents = { loaded() {}, tick: f => TICS.push(f) }\n' + lee('server_scripts/valle_parada.js') + '\nVD.antes = { k: F.K }; vrBloque = id => id')
  return { m, pd, puts: () => puts, limpa: (todo = true) => s.v('global.vallePlazaLimpia(F.server, ' + todo + ')'), tic: n => { for (let i = 0; i < n; i++) { s.v('TICS.forEach(f => f({ server: F.server }))'); s.ctx.F.server.t++ } }, errores: s.errores }
}
const arvore = (x, z, a, o = {}) => { for (let y = 0; y < 5; y++) o[chave(x, P + y, z)] = `minecraft:${a}_log[axis=y]`; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let y = 1; y < 6; y++) if (i || j || y > 4) o[chave(x + i, P + y, z + j)] = `minecraft:${a}_leaves[distance=2,persistent=false]`; o[chave(x, P - 1, z)] = 'minecraft:dirt'; return o }

test('em qualquer bioma: sai a árvore inteira, também a copa que passa da beirada, e volta a grama', () => {
  for (const a of ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'cherry', 'mangrove', 'dark_oak']) {
    const w = mundo({ ...arvore(SP[0] + 1, SP[2] + 1, a), ...arvore(X, Z + 9, a), [chave(SP[0], P + 1, SP[2] - 2)]: 'minecraft:vine[north=true]', [chave(X + 20, P, Z + 20)]: 'minecraft:bamboo[age=0]' }); as.equal(w.limpa(), true, a); as.deepEqual(w.errores, [])
    as.deepEqual([...w.m].sort(), [[chave(SP[0] + 1, P - 1, SP[2] + 1), 'minecraft:grass_block'], [chave(X, P - 1, Z + 9), 'minecraft:grass_block']].sort(), a)
  }
})
test('no manguezal saem as raízes da árvore; as raízes do desenho ficam', () => {
  const o = arvore(X + 20, Z + 20, 'mangrove'), minha = {}; for (let y = 0; y < 3; y++) { delete o[chave(X + 20, P + y, Z + 20)]; o[chave(X + 20, P + y, Z + 20)] = 'minecraft:mangrove_roots[waterlogged=false]'; o[chave(X + 21, P + y, Z + 20)] = 'minecraft:mangrove_roots[waterlogged=false]' }
  for (let y = 0; y < 3; y++) minha[chave(X + 40, P + y, Z + 40)] = 'minecraft:mangrove_roots[waterlogged=false]'
  const w = mundo({ ...o, ...minha, [chave(X + 22, P + 0, Z + 22)]: 'minecraft:mangrove_propagule[hanging=true]' }); w.limpa(); as.deepEqual([...w.m.keys()].filter(k => +k.split(',')[1] >= P).sort(), Object.keys(minha).sort())
})
test('o que é do desenho, da rua vizinha ou posto à mão não se toca', () => {
  const fica = { [chave(X + 5, P, Z + 5)]: 'minecraft:dark_oak_wood[axis=y]', [chave(X + 6, P, Z + 5)]: 'minecraft:mangrove_roots[waterlogged=false]', [chave(X + 8, P, Z + 5)]: 'minecraft:oak_leaves[distance=7,persistent=true]', [chave(X + 9, P - 1, Z + 5)]: 'minecraft:podzol', ...arvore(X - 12, Z + 5, 'oak') }
  const w = mundo({ ...fica }); as.equal(w.limpa(), true); as.deepEqual(Object.fromEntries(w.m), fica); as.equal(w.puts(), 0)
})
test('num mundo já jogado só saem as folhas do bioma em volta de onde se renasce; troncos e o resto da praça ficam', () => {
  const longe = arvore(X + 30, Z + 10, 'jungle'), perto = arvore(SP[0] + 1, SP[2] + 1, 'jungle'), posta = { [chave(SP[0] - 2, P + 1, SP[2])]: 'minecraft:oak_leaves[distance=7,persistent=true]' }
  const w = mundo({ ...longe, ...perto, ...posta }, { vivido: 90000 }); as.equal(w.limpa(), true); as.deepEqual(w.errores, [])
  as.deepEqual(Object.fromEntries(w.m), { ...longe, ...posta, ...Object.fromEntries(Object.entries(perto).filter(([, b]) => !/leaves/.test(b))) }); as.equal(w.pd.get('apoc_plaza_limpia'), true)
})
test('roda uma vez só, aos poucos, e um mundo que já limpou a parada limpa também a praça', () => {
  const w = mundo({ ...arvore(X + 10, Z + 10, 'jungle'), ...arvore(X + 74, Z + 10, 'jungle') }, { pd: { apoc_parada_limpia: true } }); w.tic(1); as.ok(!w.pd.get('apoc_plaza_limpia'), 'não fez tudo num tick só'); w.tic(60); as.deepEqual(w.errores, [])
  as.equal(w.pd.get('apoc_plaza_limpia'), true); as.ok(!w.m.has(chave(X + 10, P, Z + 10))); as.ok(w.m.has(chave(X + 74, P, Z + 10)), 'a parada já tinha passado'); const p = w.puts(); w.m.set(chave(X + 10, P, Z + 10), 'minecraft:jungle_log'); w.tic(60); w.limpa(); as.equal(w.puts(), p)
})
test('as duas ao mesmo tempo, cada uma com a sua terra', () => {
  const w = mundo({ ...arvore(X + 10, Z + 10, 'oak'), ...arvore(X + 74, Z + 10, 'oak') }); w.tic(80); as.deepEqual(w.errores, [])
  as.deepEqual([...w.m], [[chave(X + 10, P - 1, Z + 10), 'minecraft:grass_block'], [chave(X + 74, P - 1, Z + 10), 'minecraft:coarse_dirt']])
})
test('o desenho da praça não usa nenhum dos blocos que se tiram', () => {
  const d = path.join(B, 'data/apocalypse/lostcities/palettes'), f = fs.readdirSync(d).filter(n => /^larkin_plaza/.test(n)); as.ok(f.length)
  const tira = /minecraft:((oak|spruce|birch|jungle|acacia|cherry|mangrove|dark_oak)_(log|leaves)|mushroom_stem|red_mushroom_block|brown_mushroom_block|bee_nest|melon|pumpkin|bamboo|cactus|cocoa|mossy_cobblestone|azalea_leaves|flowering_azalea_leaves|vine|mangrove_propagule)(?![a-z_])/
  f.forEach(n => as.ok(!tira.test(fs.readFileSync(path.join(d, n), 'utf8')), n))
})
