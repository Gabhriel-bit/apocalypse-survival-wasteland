// A parada de Larkin fica sem as árvores que o terreno planta em cima dela, e só ela. Roda o script do jogo num lote de mentira
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { servidor, lee, B } = require('./apoio_mapa.js')
const K = { c: [0, 0], m: [['a:casa', 1, 1, 'casas', 1, 3, 3], ['a:parada', 5, 1, 'parada', 1, 3, 3]], v: { '1,0': 2, '0,0': 2 } }, X = 80, Z = 16, P = 84      // o lote vai de 80,16 a 127,63 e a primeira camada livre é 84
const chave = (x, y, z) => x + ',' + y + ',' + z, sem = id => String(id).replace(/\[.*/, ''), hash = id => [...sem(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7)
function mundo(blocos, o = {}) {
  const s = servidor(), m = new Map(Object.entries(blocos)), pd = new Map(); let puts = 0
  const lv = {
    hasChunk: (x, z) => !(o.falta && o.falta(x, z)), getChunk: () => ({ getInhabitedTime: () => o.vivido || 0 }),
    getHeight: (t, x, z) => { let y = P + 40; while (y > P - 1 && !m.has(chave(x, y, z))) y--; return Math.max(P, y + 1) },
    getBlockState: p => { const id = m.get(chave(p.x, p.y, p.z)) || (p.y < P ? 'minecraft:grass_block' : 'minecraft:air'); return { isAir: () => id == 'minecraft:air', getBlock: () => ({ hashCode: () => hash(id) }), toString: () => id } },
    setBlock: (p, b) => { puts++; String(b) == 'minecraft:air' ? m.delete(chave(p.x, p.y, p.z)) : m.set(chave(p.x, p.y, p.z), String(b)) }
  }
  s.ctx.F = { K: o.k === undefined ? K : o.k, server: { overworld: () => lv, persistentData: { getBoolean: k => !!pd.get(k), putBoolean: (k, v) => pd.set(k, v) } } }
  s.ctx.Block = { getBlock: id => ({ hashCode: () => hash(id) }) }
  s.v(lee('server_scripts/cine_larkin.js').split('\n').filter(l => /^const CLAR = /.test(l)).join('') + '\n' + /function clarGira[\s\S]*?\n}\n/.exec(lee('server_scripts/cine_larkin.js'))[0] + /function clarEntre.*\n/.exec(lee('server_scripts/cine_larkin.js'))[0])
  s.v(lee('server_scripts/valle_parada.js') + '\nVD.antes = { k: F.K }; vrBloque = id => id')
  return { m, pd, puts: () => puts, limpa: (todo = true) => s.v('global.valleParadaLimpia(F.server, ' + todo + ')'), errores: s.errores }
}
// uma árvore: tronco de 5, copa de 5 x 5 x 3 e terra comum embaixo
const arvore = (x, z, a = 'jungle', o = {}) => { for (let y = 0; y < 5; y++) o[chave(x, P + y, z)] = `minecraft:${a}_log[axis=y]`; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let y = 3; y < 6; y++) if (i || j || y > 4) o[chave(x + i, P + y, z + j)] = `minecraft:${a}_leaves[distance=2,persistent=false]`; o[chave(x, P - 1, z)] = 'minecraft:dirt'; return o }

test('tira as árvores do lote, com a copa que passa da beirada, e devolve a terra das marcas', () => {
  const w = mundo({ ...arvore(X + 10, Z + 10), ...arvore(X, Z + 20, 'birch') }); as.equal(w.limpa(), true); as.deepEqual(w.errores, [])
  as.deepEqual([...w.m], [[chave(X + 10, P - 1, Z + 10), 'minecraft:coarse_dirt'], [chave(X, P - 1, Z + 20), 'minecraft:coarse_dirt']])
})
test('não toca no que é do desenho, nem na árvore vizinha, nem nas folhas postas à mão', () => {
  const fica = { [chave(X + 5, P, Z + 5)]: 'minecraft:dark_oak_wood', [chave(X + 6, P, Z + 5)]: 'minecraft:stripped_oak_log[axis=y]', [chave(X + 7, P, Z + 5)]: 'apocalypse:dead_tree_1_1', [chave(X + 8, P, Z + 5)]: 'minecraft:azalea_leaves[distance=7,persistent=true]', ...arvore(X - 12, Z + 5, 'oak') }
  const w = mundo({ ...fica }); as.equal(w.limpa(), true); as.deepEqual(Object.fromEntries(w.m), fica); as.equal(w.puts(), 0)
})
// a árvore grande da selva nasce entre dois chunks; a rua ao lado apaga o pé dela, e o que sobra fora do lote ficava no ar
test('o tronco que passa da beirada sai inteiro, com os galhos em diagonal; a árvore vizinha da mesma madeira fica', () => {
  const L = 48, log = 'minecraft:jungle_log[axis=y]', viz = arvore(X + 12, Z + L + 5), o = { ...viz }
  for (let y = 0; y < 24; y++) for (const x of [20, 21]) { o[chave(X + x, P + y, Z + L - 1)] = log; if (y > 8) o[chave(X + x, P + y, Z + L)] = log }
  o[chave(X + 19, P + 18, Z + L + 1)] = log; o[chave(X + 18, P + 19, Z + L + 2)] = log; o[chave(X + 18, P + 20, Z + L + 2)] = 'minecraft:jungle_leaves[distance=1,persistent=false]'
  const w = mundo(o); as.equal(w.limpa(), true); as.deepEqual(w.errores, []); as.deepEqual(Object.fromEntries(w.m), viz)
})
test('fora do lote só se segue tronco: rocha, bambu e abóbora do vizinho ficam', () => {
  for (const id of ['mossy_cobblestone', 'bamboo', 'pumpkin']) { const w = mundo({ [chave(X, P, Z + 5)]: 'minecraft:' + id, [chave(X - 1, P, Z + 5)]: 'minecraft:' + id }); w.limpa(); as.deepEqual([...w.m.keys()], [chave(X - 1, P, Z + 5)], id) }
})
test('a neve apoiada numa folha sai com ela; a do chão fica', () => {
  const w = mundo({ [chave(X + 3, P + 4, Z + 3)]: 'minecraft:spruce_leaves[persistent=false]', [chave(X + 3, P + 5, Z + 3)]: 'minecraft:snow[layers=1]', [chave(X + 9, P, Z + 3)]: 'minecraft:snow[layers=1]' })
  w.limpa(); as.deepEqual([...w.m.keys()], [chave(X + 9, P, Z + 3)])
})
test('espera o lote inteiro existir, vai aos poucos e roda uma vez só', () => {
  let falta = true; const w = mundo(arvore(X + 10, Z + 10), { falta: x => falta && x == 8 })
  as.equal(w.limpa(false), false); as.equal(w.puts(), 0); falta = false
  let n = 0; while (!w.limpa(false)) as.ok(++n < 40); as.ok(n > 3, 'não fez tudo num tick só')
  const p = w.puts(); w.limpa(); as.equal(w.puts(), p); as.equal(w.pd.get('apoc_parada_limpia'), true)
})
test('onde alguém já viveu não se tira nada, e sem Larkin não há erro', () => {
  const w = mundo(arvore(X + 10, Z + 10), { vivido: 9000 }), n = w.m.size; as.equal(w.limpa(), true); as.equal(w.m.size, n)
  const v = mundo({}, { k: null }); as.equal(v.limpa(), false); as.deepEqual(v.errores, [])
})
test('o desenho da parada não usa nenhum dos blocos que se tiram', () => {
  const d = path.join(B, 'data/apocalypse/lostcities/palettes'), f = fs.readdirSync(d).filter(n => /^larkin_parada/.test(n)); as.ok(f.length)
  const tira = /minecraft:((oak|spruce|birch|jungle|acacia|cherry|mangrove|dark_oak)_(log|leaves)|mushroom_stem|red_mushroom_block|brown_mushroom_block|bee_nest|melon|pumpkin|bamboo|cactus|cocoa|mossy_cobblestone|azalea_leaves|flowering_azalea_leaves|vine)(?![a-z_])/
  f.forEach(n => as.ok(!tira.test(fs.readFileSync(path.join(d, n), 'utf8')), n))
})
// a rocha solta da taiga cai em cima do lote, meio enterrada
test('tira a rocha que caiu no lote e a marca que ela cobriu volta; a rocha vizinha fica', () => {
  const o = { [chave(X + 15, P - 1, Z + 15)]: 'minecraft:dirt_path' }, r = (x, y, z) => { o[chave(x, y, z)] = 'minecraft:mossy_cobblestone' }
  for (const x of [3, 6, 9, 12, 15, 18, 21, 24]) for (const z of [6, 10, 14, 18, 22, 26]) o[chave(X + x, P - 1, Z + z)] = 'minecraft:coarse_dirt'
  o[chave(X + 15, P - 1, Z + 15)] = 'minecraft:dirt_path'; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let y = -1; y < 2; y++) r(X + 2 + i, P + y, Z + 5 + j); r(X + 24, P - 1, Z + 26); r(X - 3, P, Z + 5); r(X + 40, P - 1, Z + 40)
  const w = mundo(o); as.equal(w.limpa(), true); as.deepEqual(w.errores, [])
  as.deepEqual([...w.m].filter(q => /mossy/.test(q[1])).map(q => q[0]).sort(), [chave(X - 3, P, Z + 5), chave(X + 40, P - 1, Z + 40)].sort())
  as.equal(w.m.get(chave(X + 3, P - 1, Z + 6)), 'minecraft:coarse_dirt'); as.equal(w.m.get(chave(X + 24, P - 1, Z + 26)), 'minecraft:coarse_dirt')
})
// o pinheiro gigante troca por podzol o chão em volta dele
test('as marcas da fila que viraram podzol voltam, em qualquer posição do lote; o resto do podzol fica', () => {
  const L = 48, gira = (v, x, z) => { if (v > 3) x = L - 1 - x; for (let i = 0; i < v % 4; i++) [x, z] = [L - 1 - z, x]; return [x, z] }
  for (let v = 0; v < 8; v++) for (const raio of [0, 14, 60]) {
    const o = {}, marcas = []; for (const x of [3, 6, 9, 12, 15, 18, 21, 24]) for (const z of [6, 10, 14, 18, 22, 26]) marcas.push(gira(v, x, z)); const c = gira(v, 15, 15), pe = (p, id) => { o[chave(X + p[0], P - 1, Z + p[1])] = 'minecraft:' + id }
    for (let x = 0; x < L; x++) for (let z = 0; z < L; z++) if (Math.hypot(x - c[0], z - c[1]) < raio) pe([x, z], 'podzol'); marcas.forEach(p => pe(p, Math.hypot(p[0] - c[0], p[1] - c[1]) < raio && (raio < 60 || (p[0] + p[1]) % 5) ? 'podzol' : 'coarse_dirt')); pe(c, 'dirt_path')
    const antes = Object.values(o).filter(b => /podzol/.test(b)).length, eram = marcas.filter(p => /podzol/.test(o[chave(X + p[0], P - 1, Z + p[1])])).length, w = mundo(o); as.equal(w.limpa(), true); as.deepEqual(w.errores, [])
    marcas.forEach(p => as.equal(w.m.get(chave(X + p[0], P - 1, Z + p[1])), 'minecraft:coarse_dirt', 'lado ' + v + ', raio ' + raio)); as.equal([...w.m.values()].filter(b => /podzol/.test(b)).length, antes - eram); as.equal(w.puts(), eram)
  }
})
// algo sólido em cima do caminho o transforma em terra, e depois em grama
test('o caminho junto ao jogador volta, em qualquer posição do lote, também com marcas em podzol; num campo de terra ou de podzol não se mexe', () => {
  const L = 48, gira = (v, x, z) => { if (v > 3) x = L - 1 - x; for (let i = 0; i < v % 4; i++) [x, z] = [L - 1 - z, x]; return [x, z] }, k = p => chave(X + p[0], P - 1, Z + p[1])
  for (let v = 0; v < 8; v++) for (const chao of ['grass_block', 'dirt', 'podzol']) for (const raio of [0, 12]) {
    const o = {}, c = gira(v, 15, 15), marcas = []; for (const x of [3, 6, 9, 12, 15, 18, 21, 24]) for (const z of [6, 10, 14, 18, 22, 26]) marcas.push(gira(v, x, z))
    marcas.forEach(p => { o[k(p)] = 'minecraft:' + (Math.hypot(p[0] - c[0], p[1] - c[1]) < raio ? 'podzol' : 'coarse_dirt') }); o[k(c)] = 'minecraft:' + chao
    const w = mundo(o); as.equal(w.limpa(), true); as.deepEqual(w.errores, []); as.equal(w.m.get(k(c)), 'minecraft:dirt_path', `lado ${v}, ${chao}, raio ${raio}`); marcas.forEach(p => as.equal(w.m.get(k(p)), 'minecraft:coarse_dirt'))
  }
  for (const id of ['coarse_dirt', 'podzol']) { const o = {}; for (let x = 0; x < L; x++) for (let z = 0; z < L; z++) o[k([x, z])] = 'minecraft:' + id; const w = mundo(o); w.limpa(); as.equal(w.puts(), 0, id) }
})
