// Fios entre os postes de rua: quem liga, quem fica de fora e o que não se repete.  node --test testes/unit/fios_das_ruas.test.js
const test = require('node:test'), assert = require('node:assert')
const { carrega } = require('./ambiente')
const CP = '(blusunrize.immersiveengineering.api.wires.ConnectionPoint)'

function mundo(postes, topo) {
  const blocos = {}, fios = [], eventos = {}
  class Pos {
    constructor(x, y, z) { this.x = x; this.y = y; this.z = z }
    getX() { return this.x } getY() { return this.y } getZ() { return this.z }
    below() { return new Pos(this.x, this.y - 1, this.z) } immutable() { return this }
    get k() { return `${this.x},${this.y},${this.z}` }
  }
  class Chunk {
    getBlockEntitiesPos() { return postes.map(p => new Pos(p[0], 10, p[1])) }
    getBlockState() { return { getBlock: () => ({ getDescriptionId: () => 'block.immersiveengineering.connector_lv' }) } }
  }
  postes.forEach(([x, z, braco]) => { blocos[`${x},10,${z}`] = 'immersiveengineering:connector_lv'; if (braco !== false) blocos[`${x},9,${z}`] = 'immersiveengineering:treated_wallmount' })
  const rede = { addConnection: f => fios.push(f), ['getLocalNet' + CP]: () => ({ ['getConnections' + CP]: a => ({ iterator() { const l = fios.filter(f => f.isEnd(a)); return { hasNext: () => l.length > 0, next: () => l.shift() } } }) }) }
  const memoria = {}, servidor = { persistentData: { getString: k => memoria[k] || '', putString: (k, v) => { memoria[k] = v } } }
  if (topo) postes.forEach(([x, z]) => { for (let y = 1; y <= topo; y++) blocos[`${x + 1},${y},${z}`] = 'immersiveengineering:treated_post' })
  const nivel = { isClientSide: () => false, hasChunkAt: () => true, getServer: () => servidor, getBlock: (x, y, z) => ({ id: blocos[`${x},${y},${z}`] || 'minecraft:air', set: id => { blocos[`${x},${y},${z}`] = id } }) }
  const sirenes = () => Object.keys(blocos).filter(k => blocos[k] == 'weather2:tornado_siren')
  const w = 'blusunrize.immersiveengineering.api.wires.'
  const java = {
    'net.minecraft.world.level.chunk.LevelChunk': Chunk, 'net.minecraft.core.BlockPos': Pos, [w + 'GlobalWireNetwork']: { getNetwork: () => rede }, [w + 'WireType']: { COPPER: 'cobre' },
    [w + 'ConnectionPoint']: class { constructor(p) { this.k = p.k } },
    [w + 'Connection']: class { constructor(t, a, b) { this.a = a.k; this.b = b.k } isEnd(q) { return q.k === this.a || q.k === this.b } }
  }
  const s = carrega(['startup_scripts/fios_das_ruas.js'], { java })
  const carregaChunk = novo => s.dispara('ForgeEvents.onEvent', { isNewChunk: () => novo, getLevel: () => nivel, getChunk: () => new Chunk() }, 'net.minecraftforge.event.level.ChunkEvent$Load')
  const passa = () => { for (let t = 0; t < 200; t++) s.dispara('ForgeEvents.onEvent', { phase: 'END' }, 'net.minecraftforge.event.TickEvent$ServerTickEvent') }
  return { fios, carregaChunk, passa, s, sirenes, blocos }
}
const FILA = Array.from({ length: 12 }, (_, i) => [1 + i * 16, 1])

test('liga postes vizinhos e deixa alguns vãos cortados', () => { const m = mundo(FILA); m.carregaChunk(true); m.passa(); assert.ok(m.fios.length >= 7 && m.fios.length < 11, 'fios: ' + m.fios.length) })
test('chunk que já existia não muda', () => { const m = mundo(FILA); m.carregaChunk(false); m.passa(); assert.equal(m.fios.length, 0) })
test('carregar duas vezes não duplica', () => { const m = mundo(FILA); m.carregaChunk(true); m.passa(); const n = m.fios.length; m.carregaChunk(true); m.passa(); assert.equal(m.fios.length, n) })
test('isolador sem braço, posto pelo jogador, fica como está', () => { const m = mundo(FILA.map(p => [...p, false])); m.carregaChunk(true); m.passa(); assert.equal(m.fios.length, 0) })
test('poste fora da linha não liga', () => { const m = mundo([[33, 1], [49, 3]]); m.carregaChunk(true); m.passa(); assert.equal(m.fios.length, 0) })
test('uma sirene a cada 160 blocos, no alto do poste', () => { const m = mundo(FILA, 9); m.carregaChunk(true); m.passa(); assert.deepEqual(m.sirenes(), ['2,10,1', '178,10,1']) })
test('carregar de novo não põe outra sirene', () => { const m = mundo(FILA, 9); m.carregaChunk(true); m.passa(); m.carregaChunk(true); m.passa(); assert.equal(m.sirenes().length, 2) })
test('sirene só em poste nosso: sem braço ou sem poste ao lado, nada', () => { const m = mundo(FILA.map(p => [...p, false]), 9), n = mundo(FILA); m.carregaChunk(true); m.passa(); n.carregaChunk(true); n.passa(); assert.equal(m.sirenes().length + n.sirenes().length, 0) })
