// Laboratório Zero: o que acontece quando o jogador chega antes de o terreno e as entidades carregarem (voando, por
// teleporte, ou entrando no servidor já dentro da arena). O mundo de mentira responde como o jogo: getHeight devolve o
// fundo do mundo, "place template" recusa e a busca de entidades vem vazia.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, servidor, stages, Tag } = require('./ambiente')

const s = carrega(['server_scripts/lazaro.js'], { java: {
  'net.minecraft.core.BlockPos': class { constructor(x, y, z) { Object.assign(this, { x, y, z }) } },
  'net.minecraft.world.level.ChunkPos': class { constructor(x, z) { this.k = x + ',' + z } toLong() { return this.k } },
  'net.minecraft.world.phys.AABB': class { constructor(...a) { this.a = a } }
}, globais: { difBonusAtual: () => [0, 0, 0] } })

const CX = 3600, CZ = -400, CHAO = 70, FUNDO = -64
const CHEFE = 'mutantmonsters:mutant_zombie'

function mundo(o) {
  o = Object.assign({ terreno: () => true, entidades: () => true, salvos: [], dados: {}, dx: 0, stages: ['lab_coordenadas'] }, o)
  const m = { terreno: o.terreno, entidades: o.entidades, ents: [], salvos: o.salvos, colocadas: [], nasceram: [] }
  const sv = servidor({ hora: 1000, dados: Object.assign({ apoc_lab_ok: true, apoc_lab_x: CX, apoc_lab_z: CZ }, o.dados) })
  const ent = (id, x, y, z, dados) => {
    const e = { id, x, y, z, persistentData: new Tag(dados), vivo: true, isAlive: () => e.vivo, isRemoved: () => !e.vivo, discard: () => { e.vivo = false }, level: lvl,
      setPos(a, b, c) { e.x = a; e.y = b; e.z = c }, mergeNbt() {}, spawn() { m.ents.push(e); m.nasceram.push(id) }, getAttribute: () => ({ setBaseValue() {} }),
      setHealth() {}, getMaxHealth: () => 1000, teleportTo() {}, potionEffects: { add() {} } }
    return e
  }
  const tem = (x, z) => m.terreno(x >> 4, z >> 4)
  const lvl = {
    server: sv, dimension: 'minecraft:overworld', isClientSide: () => false,
    getLevelData: () => ({ getDayTime: () => sv.tempo, getGameTime: () => sv.tempo }),
    hasChunk: (x, z) => m.terreno(x, z),
    areEntitiesLoaded: k => m.terreno(...k.split(',').map(Number)) && m.entidades(),
    getHeight: (t, x, z) => (tem(x, z) ? CHAO : FUNDO),
    getBlock: (x, y, z) => ({ id: y < FUNDO ? 'minecraft:void_air' : m.colocadas.some(c => y === c[1] + 1) ? 'minecraft:white_concrete' : y < CHAO ? 'minecraft:stone' : 'minecraft:air' }),
    createEntity: id => ent(id, 0, 0, 0),
    getEntitiesWithin: ({ a }) => {
      if (m.entidades() && m.salvos.length) { m.salvos.forEach(d => m.ents.push(ent(...d))); m.salvos = [] }
      const l = m.ents.filter(e => e.vivo && e.x >= a[0] && e.x <= a[3] && e.y >= a[1] && e.y <= a[4] && e.z >= a[2] && e.z <= a[5])
      return { size: () => l.length, get: i => l[i] }
    }
  }
  sv.overworld = () => lvl
  sv.runCommandSilent = c => {
    sv.comandos.push(c)
    const p = /place template \S+ (-?\d+) (-?\d+) (-?\d+)/.exec(c)
    if (!p) return
    const [x, y, z] = p.slice(1).map(Number)
    for (let a = x; a <= x + 32; a += 8) for (let b = z; b <= z + 32; b += 8) if (!tem(a, b)) return   // "That position is not loaded"
    m.colocadas.push([x, y, z])
  }
  const p = { username: 'Ana', x: CX + o.dx, y: CHAO, z: CZ, level: lvl, server: sv, stages: stages(o.stages), tell() {}, isShiftKeyDown: () => false }
  sv.players = [p]
  m.ciclo = n => { for (let i = 0; i < (n || 1); i++) s.lzCicloLab(sv, 10) }
  m.pd = sv.persistentData
  m.chefes = () => m.ents.filter(e => e.vivo && e.persistentData.getBoolean('apoc_pz')).length
  return m
}

describe('Laboratório Zero com o terreno ainda carregando', () => {
  test('espera o terreno e só então coloca a arena, na superfície', () => {
    const m = mundo({ dx: 40, terreno: () => false })
    m.ciclo(3)
    assert.deepEqual([m.pd.getBoolean('apoc_lab_colocado'), m.colocadas.length], [false, 0])
    m.terreno = () => true
    m.ciclo()
    assert.equal(m.pd.getBoolean('apoc_lab_colocado'), true)
    assert.deepEqual(m.colocadas, [[CX - 16, CHAO - 2, CZ - 16]])
    assert.equal(m.pd.getInt('apoc_lab_y'), CHAO)
  })
  test('um canto da arena sem carregar também espera', () => {
    const canto = (CX - 16) >> 4
    const m = mundo({ dx: 40, terreno: x => x > canto })
    m.ciclo()
    assert.equal(m.pd.getBoolean('apoc_lab_colocado'), false)
    m.terreno = () => true; m.ciclo()
    assert.deepEqual([m.pd.getBoolean('apoc_lab_colocado'), m.colocadas.length], [true, 1])
  })
  test('mundo em que a arena já ficou perdida no fundo: coloca de novo e tira o chefe preso lá', () => {
    const m = mundo({ dx: 40, dados: { apoc_lab_colocado: true, apoc_lab_y: FUNDO }, salvos: [[CHEFE, CX, FUNDO, CZ, { apoc_pz: true }]] })
    m.ciclo()
    assert.deepEqual([m.colocadas.length, m.pd.getInt('apoc_lab_y'), m.chefes()], [1, CHAO, 0])
    m.ciclo(5)
    assert.equal(m.colocadas.length, 1)
  })
  test('arena já colocada não é colocada outra vez', () => {
    const m = mundo({ dx: 40, dados: { apoc_lab_colocado: true, apoc_lab_y: CHAO } })
    m.ciclo(5)
    assert.equal(m.colocadas.length, 0)
  })
})

describe('Paciente Zero ao voltar para a arena', () => {
  const luta = { dados: { apoc_lab_colocado: true, apoc_lab_y: CHAO }, salvos: [[CHEFE, CX + 5, CHAO, CZ, { apoc_pz: true, pz_vida: 9000, pz_fase: 1 }]] }
  test('o primeiro a entrar chama um chefe só', () => {
    const m = mundo({ dados: luta.dados })
    m.ciclo(5)
    assert.equal(m.chefes(), 1)
  })
  test('reconectar no meio da luta não cria um segundo chefe', () => {
    const m = mundo(Object.assign({}, luta, { entidades: () => false }))
    m.ciclo(4)
    assert.equal(m.nasceram.length, 0)
    m.entidades = () => true
    m.ciclo(4)
    assert.equal(m.chefes(), 1)
    assert.equal(m.ents[0].persistentData.getDouble('pz_vida'), 9000)
  })
  test('distância de visão curta: com o chefe à vista a luta segue mesmo sem a borda carregada', () => {
    const m = mundo(Object.assign({}, luta, { terreno: x => Math.abs(x - (CX >> 4)) <= 1 }))
    m.ciclo()
    assert.equal(m.chefes(), 1)
    assert.ok(m.pd.getBoolean('apoc_lab_colocado'))
  })
})
