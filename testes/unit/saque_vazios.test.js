// Barris e baús que o mapa põe vazios: só os de chunk novo, sem consultar os vizinhos.   node --test testes/unit/saque_vazios.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const D = path.join(__dirname, '../../pack/kubejs'), FONTE = fs.readFileSync(path.join(D, 'startup_scripts/saque_vazios.js'), 'utf8')
class Nbt {
  constructor(d) { this.d = d || {} }
  contains(k) { return k in this.d }
  getList(k) { return this.d[k] || new Lista() }
  put(k, v) { this.d[k] = v }
  putByte(k, v) { this.d[k] = v }
}
class Lista { constructor(a) { this.a = a || [] } size() { return this.a.length } add(x) { this.a.push(x) } }
class Chunk {
  constructor(blocos, estruturas) { this.b = blocos; this.e = estruturas || []; this.salvo = false }
  getBlockEntitiesPos() { return this.b }
  getBlockState(p) { return { getBlock: () => ({ getDescriptionId: () => p.id }) } }
  getBlockEntity(p) { return p.be }
  getAllReferences() { return this.e.map(i => [i, { size: () => 1 }]) }
  setUnsaved(v) { this.salvo = v }
}
class Mapa { constructor(m) { this.m = m } forEach(f) { this.m.forEach(x => f(x[0], x[1])) } }
const bloco = (id, d) => { const p = { id, nbt: new Nbt(d) }; p.be = { saveWithoutMetadata: () => new Nbt(Object.assign({}, p.nbt.d)), load: n => { p.nbt = n }, getContainerSize: () => 27 }; return p }
function carrega() {
  const g = {}, pedidas = [], avisos = []
  let ev
  const classes = { 'net.minecraft.world.level.chunk.LevelChunk': Chunk, 'java.util.HashMap': Mapa, 'net.minecraft.core.registries.Registries': {}, 'net.minecraft.nbt.CompoundTag': Nbt, 'net.minecraft.nbt.ListTag': Lista }
  const coisa = n => ({ isEmpty: () => !n, save: t => { t.d.id = n; return t } })
  const c = { global: g, console: { warn: t => avisos.push(t) }, Java: { loadClass: n => classes[n] }, ForgeEvents: { onEvent: (n, f) => { assert.equal(n, 'net.minecraftforge.event.level.ChunkEvent$Load'); ev = f } },
    Utils: { rollChestLoot: t => { pedidas.push(t); return [coisa('a'), coisa(''), coisa('b')] } } }
  vm.createContext(c); vm.runInContext(FONTE, c)
  const level = { isClientSide: () => false, registryAccess: () => ({ registryOrThrow: () => ({ getKey: x => x }) }) }
  return { c, g, pedidas, avisos, chega: (chunk, novo = true, l = level) => ev({ getLevel: () => l, getChunk: () => chunk, isNewChunk: () => novo }) }
}
const BARRIL = 'block.minecraft.barrel'

test('o barril vazio de um chunk novo recebe coisas, cada uma num espaço, e o chunk é salvo', () => {
  const m = carrega(), p = bloco(BARRIL), k = new Chunk([p]); m.chega(k)
  const it = p.nbt.d.Items.a
  assert.deepEqual(it.map(t => t.d.id), ['a', 'b']); assert.equal(new Set(it.map(t => t.d.Slot)).size, 2); assert.ok(it.every(t => t.d.Slot >= 0 && t.d.Slot < 27))
  assert.deepEqual(m.pedidas, ['apocalypse:registro/barril_casa']); assert.equal(k.salvo, true); assert.equal(m.g.SAQUE_VAZIOS.cheios, 1); assert.deepEqual(m.avisos, [])
})
test('chunk que já existia, cliente e outros blocos não mudam', () => {
  const m = carrega(), p = bloco(BARRIL), f = bloco('block.minecraft.furnace')
  m.chega(new Chunk([p]), false); m.chega(new Chunk([p]), true, { isClientSide: () => true }); m.chega(new Chunk([f]))
  assert.equal(m.g.SAQUE_VAZIOS.cheios, 0); assert.equal(p.nbt.contains('Items'), false)
})
test('o que tem tabela, item, nome ou tranca fica como está', () => {
  const m = carrega()
  for (const d of [{ LootTable: 'x' }, { Items: new Lista([1]) }, { CustomName: 'x' }, { Lock: 'x' }]) m.chega(new Chunk([bloco(BARRIL, d), bloco('block.minecraft.chest', d)]))
  assert.equal(m.g.SAQUE_VAZIOS.cheios, 0)
  m.chega(new Chunk([bloco(BARRIL, { Items: new Lista() })])); assert.equal(m.g.SAQUE_VAZIOS.cheios, 1)
})
test('as estruturas do pack ficam vazias, e as outras dão o que é do lugar, com tabela que existe', () => {
  const casos = [[['apocalypse:laboratorio'], null], [['apocalypse_x:y', 'minecraft:village_plains'], null], [['minecraft:village_plains'], 'aldeia'], [['x:shipwreck'], 'aldeia'], [['x:abandoned_store'], 'loja'],
    [['minecraft:mineshaft'], 'deposito'], [['x:warehouse'], 'deposito'], [[], 'casa'], [['x:cabin'], 'casa']]
  for (const [ids, quer] of casos) {
    const m = carrega(); m.chega(new Chunk([bloco(BARRIL)], ids))
    assert.deepEqual(m.pedidas, quer ? ['apocalypse:registro/barril_' + quer] : [], ids.join())
    if (quer) assert.ok(fs.existsSync(path.join(D, 'data/apocalypse/loot_tables/registro/barril_' + quer + '.json')), quer)
  }
})
test('um erro desliga o enchimento com um aviso só, sem parar o mundo', () => {
  const m = carrega(); m.c.Utils.rollChestLoot = () => { throw new Error('x') }
  m.chega(new Chunk([bloco(BARRIL)])); m.chega(new Chunk([bloco(BARRIL)])); assert.equal(m.avisos.length, 1)
})
test('nada que consulte os chunks vizinhos', () => {
  const codigo = FONTE.split('\n').filter(l => !l.startsWith('//')).join('\n')
  assert.doesNotMatch(codigo, /setChanged|unpackLootTable|setLootTable|level\.getBlock|setBlock/)
})
