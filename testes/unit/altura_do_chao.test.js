// O chunk que carrega mede de novo a altura do próprio chão.   node --test testes/unit/altura_do_chao.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const FONTE = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/startup_scripts/altura_do_chao.js'), 'utf8')

function monta(prime) {
  class LevelChunk {}
  const TIPOS = ['WORLD_SURFACE', 'OCEAN_FLOOR', 'MOTION_BLOCKING', 'MOTION_BLOCKING_NO_LEAVES'], medidos = [], erros = [], ouve = {}
  const classes = {
    'net.minecraft.world.level.chunk.LevelChunk': LevelChunk,
    'net.minecraft.world.level.levelgen.Heightmap': { primeHeightmaps: (c, t) => { if (prime) prime(); medidos.push([c, t]) } },
    'net.minecraft.world.level.chunk.ChunkStatus': { FULL: { heightmapsAfter: () => TIPOS } }
  }
  vm.runInNewContext(FONTE, { Java: { loadClass: n => { assert.ok(classes[n], n); return classes[n] } }, ForgeEvents: { onEvent: (n, f) => { ouve[n] = f } }, global: {}, console: { error: m => erros.push(m) } })
  const carrega = (cliente, chunk) => ouve['net.minecraftforge.event.level.ChunkEvent$Load']({ getLevel: () => ({ isClientSide: () => cliente }), getChunk: () => chunk, isNewChunk: () => false })
  return { LevelChunk, TIPOS, medidos, erros, carrega }
}

test('mede os quatro mapas que o jogo usa depois de gerar, em chunk novo ou já salvo', () => {
  const m = monta(), c = new m.LevelChunk()
  m.carrega(false, c)
  assert.deepStrictEqual(m.medidos, [[c, m.TIPOS]])
})
test('não mexe no cliente nem em chunk pela metade', () => {
  const m = monta()
  m.carrega(true, new m.LevelChunk()); m.carrega(false, {})
  assert.strictEqual(m.medidos.length, 0)
})
test('se falhar, avisa uma vez e deixa o jogo seguir', () => {
  const m = monta(() => { throw new Error('x') })
  m.carrega(false, new m.LevelChunk()); m.carrega(false, new m.LevelChunk())
  assert.strictEqual(m.erros.length, 1)
})
