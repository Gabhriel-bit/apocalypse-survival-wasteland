// A copa que ficou no ar em cima de uma rua sai inteira; árvore com pé, folha posta à mão e o que alguém já habitou ficam. Roda o script do jogo num mundo de mentira
const { test } = require('node:test'), as = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path')
const FONTE = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/server_scripts/valle_copas.js'), 'utf8')
const ch = (x, y, z) => x + ',' + y + ',' + z, sem = id => id.replace(/\[.*/, ''), hash = id => [...sem(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7), MOLE = /air|vine|snow|grass$|cocoa/
const R = 70                                                                                    // o asfalto; a primeira camada livre é 71
function mundo(blocos, o = {}) {
  const m = new Map(Object.entries(blocos)), ev = {}, erros = []; let puts = 0, lidos = 0
  const lv = {
    hasChunk: (x, z) => !(o.falta && o.falta(x, z)), getChunk: (x, z) => ({ getInhabitedTime: () => o.vivido ? o.vivido(x, z) : 0 }),
    getHeight: (t, x, z) => { for (let y = R + 60; y > R; y--) { const id = m.get(ch(x, y, z)); if (id && !/vine|snow|grass$/.test(id)) return y + 1 } return R + 1 },
    getBlockState: p => { lidos++; const id = m.get(ch(p.x, p.y, p.z)) || (p.y <= R ? 'minecraft:gray_concrete' : 'minecraft:air'); return { isAir: () => id == 'minecraft:air', blocksMotion: () => !MOLE.test(sem(id)), getFluidState: () => ({ isEmpty: () => id != 'minecraft:water' }), getBlock: () => ({ hashCode: () => hash(id) }), toString: () => id } },
    setBlock: (p, b, f) => { puts++; as.equal(f, 18); as.equal(b, 'minecraft:air'); m.delete(ch(p.x, p.y, p.z)) }
  }
  let nano = 0
  const ctx = vm.createContext({ console: { error: e => erros.push(e) }, global: {}, VR: o.VR || { cerca: null, hechas: {}, cola: [], tarea: null }, VR_Pos: class { constructor(x, y, z) { Object.assign(this, { x, y, z }) } }, vrBloque: id => id, vdNanos: () => nano += 1e5,
    Java: { loadClass: () => ({ MOTION_BLOCKING: 4 }) }, Block: { getBlock: id => ({ hashCode: () => hash(id) }) }, ServerEvents: { loaded: f => ev.loaded = f, tick: f => ev.tick = f },
    VD_LC: { lostCitiesImp: { getLostInfo: () => ({ getChunkInfo: (x, z) => ({ isCity: () => o.cidade ? o.cidade(x, z) : true, getMaxHighwayLevel: () => o.autopista ? o.autopista(x, z) : -1 }) }) } } })
  vm.runInContext(FONTE, ctx); const jog = { level: { dimension: 'minecraft:overworld' }, x: 8, z: 8 }, server = { overworld: () => lv, players: [jog] }
  return { m, erros, ctx, puts: () => puts, lidos: () => lidos, limpa: (cx = 0, cz = 0) => ctx.global.valleCopas(lv, cx, cz), tique: (n = 1) => { for (let i = 0; i < n; i++) ev.tick({ server }) } }
}
// tronco de `alto` e copa de 5 x 5 x 3; `corta`: quantos blocos de ar a rua abriu por cima do asfalto
function arvore(x, z, { m = 'oak', alto = 12, corta = 0, o = {} } = {}) {
  const base = R + 1
  for (let y = 0; y < alto; y++) if (y >= corta) o[ch(x, base + y, z)] = `minecraft:${m}_log[axis=y]`
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (let y = alto - 2; y <= alto; y++) if ((i || j || y == alto) && y >= corta) o[ch(x + i, base + y, z + j)] = `minecraft:${m}_leaves[distance=2,persistent=false]`
  return o
}
const limpo = (o, w = {}) => { const r = mundo(o, w); r.limpa(); as.deepEqual(r.erros, []); return r }

test('a copa sem pé sai inteira, com o pedaço de tronco e os galhos em diagonal', () => {
  const o = arvore(8, 8, { corta: 9 }); o[ch(9, R + 12, 9)] = 'minecraft:oak_log[axis=x]'; o[ch(10, R + 13, 10)] = 'minecraft:oak_log[axis=x]'
  const w = mundo(o), n = w.m.size; as.equal(w.limpa(), n); as.equal(w.m.size, 0)
})
test('a copa que ficou sem nenhum tronco também sai', () => { const o = arvore(8, 8); for (const k in o) if (/log/.test(o[k])) delete o[k]; as.equal(limpo(o).m.size, 0) })
test('a árvore com pé fica, na rua, na beirada ou apoiada de lado numa parede', () => {
  const o = arvore(8, 8); as.equal(limpo(o).puts(), 0)
  const p = arvore(8, 8, { corta: 9 }); p[ch(9, R + 11, 8)] = 'minecraft:stone_bricks'; as.equal(limpo(p).puts(), 0)
})
test('copa solta encostada numa árvore com pé: sai só a solta', () => {
  const pe = arvore(3, 8, { m: 'birch' }), solta = arvore(8, 8, { corta: 9 }), w = limpo({ ...pe, ...solta })
  as.deepEqual(Object.fromEntries(w.m), pe)
})
test('folha posta à mão fica, e segura o tronco que encosta nela', () => {
  const o = {}; for (let i = 0; i < 5; i++) o[ch(4 + i, R + 5, 6)] = 'minecraft:oak_leaves[distance=7,persistent=true]'; as.equal(limpo(o).puts(), 0)
})
test('sai a neve e a liana que pendia da copa; a liana da parede e a neve do chão ficam', () => {
  const o = arvore(8, 8, { corta: 9 }), fica = { [ch(2, R + 1, 2)]: 'minecraft:snow[layers=1]', [ch(12, R + 11, 8)]: 'minecraft:stone_bricks', [ch(11, R + 11, 8)]: 'minecraft:vine[east=true]' }
  o[ch(8, R + 14, 8)] = 'minecraft:snow[layers=1]'; for (let y = 6; y < 11; y++) o[ch(6, R + y, 6)] = 'minecraft:vine[up=true]'
  as.deepEqual(Object.fromEntries(limpo({ ...o, ...fica }).m), fica)
})
test('onde alguém já viveu, sem rua ou com o vizinho por gerar, não se toca em nada', () => {
  const o = arvore(8, 8, { corta: 9 })
  as.equal(limpo(o, { vivido: () => 5000 }).puts(), 0); as.equal(limpo(o, { cidade: () => false }).puts(), 0)
  const f = mundo(o, { falta: x => x == 1 }); as.equal(f.limpa(), -1); as.equal(f.puts(), 0)
  as.equal(limpo(arvore(15, 8, { corta: 9 }), { vivido: x => x == 1 ? 5000 : 0 }).puts(), 0, 'a copa que passa para um chunk habitado fica')
  as.equal(limpo(o, { cidade: () => false, autopista: () => 0 }).m.size, 0, 'a autoestrada também é rua')
})
test('sozinho, aos poucos: espera o caminho do vale ficar pronto, limpa uma vez e não olha de novo', () => {
  const VR = { cerca: { '0,0': [1] }, hechas: {}, cola: [], tarea: null }, w = mundo(arvore(8, 8, { corta: 9 }), { cidade: () => false, VR })
  w.tique(400); as.equal(w.puts(), 0); VR.hechas['0,0'] = 1; VR.cola.push(1); w.tique(100); as.equal(w.puts(), 0); VR.cola.pop()
  w.tique(400); as.equal(w.m.size, 0); as.deepEqual(w.erros, []); const n = w.lidos(); w.tique(400); as.equal(w.lidos(), n)
})
