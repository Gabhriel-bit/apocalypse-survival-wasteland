// Projeto Lázaro (vida virtual do chefe, amostras, Último Amanhecer) e a blindagem do War Drone.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, servidor, stages, Tag, Caixa, Pilha } = require('./ambiente')

const horda = { ativa: false, ondas: 0, isActive: () => horda.ativa, tryStartEvent: () => { horda.ativa = true }, stopEvent: () => { horda.ativa = false }, spawnWave: () => { horda.ondas++ } }
const s = carrega(['server_scripts/lazaro.js', 'server_scripts/drone_wither.js'], { java: {
  'net.smileycorp.hordes.hordeevent.capability.HordeSavedData': { getData: () => ({ 'getEvent(net.minecraft.server.level.ServerPlayer)': () => horda }) }
}, globais: { difAplicaAtributos: () => {}, difBonusAtual: () => [0, 0, 0] } })

function mundo(o) {
  const sv = servidor(o)
  const lvl = { dimension: 'minecraft:overworld', getLevelData: () => ({ getDayTime: () => sv.tempo, getGameTime: () => sv.tempo }), getHeight: () => 64, server: sv,
    createEntity: () => ({ setPos() {}, spawn() {} }), isClientSide: () => false }
  sv.overworld = () => lvl
  sv.tell = t => sv.falas.push(String(t))
  const p = { username: 'Ana', x: 0, y: 64, z: 0, level: lvl, server: sv, stages: stages(), recebeu: [], give: i => p.recebeu.push(i.id), tell() {},
    inventory: new Caixa(4), isCreative: () => false }
  sv.players = [p]
  return { sv, p, lvl }
}

describe('Paciente Zero (pzRecebe)', () => {
  const chefe = o => ({ persistentData: new Tag(Object.assign({ pz_vida: 12000, pz_fase: 1 }, o)), real: 1000, getHealth() { return this.real }, getMaxHealth: () => 1000, level: null })
  const golpe = (c, lvl, dano) => { c.level = lvl; let q = dano; s.pzRecebe(c, { getAmount: () => q, setAmount: v => { q = v } }); c.real -= q; return q }

  test('teto por golpe e por segundo; a vida real acompanha a virtual', () => {
    const { sv, lvl } = mundo({ hora: 100 }), c = chefe()
    golpe(c, lvl, 500); assert.equal(c.persistentData.getDouble('pz_vida'), 11940)
    golpe(c, lvl, 500); golpe(c, lvl, 500); golpe(c, lvl, 500)
    assert.equal(c.persistentData.getDouble('pz_vida'), 11850)
    assert.ok(Math.abs(c.real - 1000 * 11850 / 12000) < 1e-9)
    sv.tempo += 20; golpe(c, lvl, 10)
    assert.equal(c.persistentData.getDouble('pz_vida'), 11840)
  })
  test('com pústulas vivas na fase 2 não leva dano', () => {
    const { lvl } = mundo(), c = chefe({ pz_fase: 2, pz_pustulas_vivas: 1 })
    assert.equal(golpe(c, lvl, 50), 0)
    c.persistentData.putInt('pz_pustulas_vivas', 0)
    assert.ok(golpe(c, lvl, 50) > 0)
  })
  test('quando a vida virtual acaba o golpe mata', () => {
    const { lvl } = mundo({ hora: 50 }), c = chefe({ pz_vida: 5 })
    assert.ok(golpe(c, lvl, 6) >= 1000)
  })
})

describe('amostras de tecido', () => {
  const kit = dano => new Pilha('kubejs:kit_coleta', 1, null, { item: { id: 'kubejs:kit_coleta' }, maxDano: 3, dano })
  test('precisa do kit, gasta 1 uso e quebra no último', () => {
    const { p } = mundo()
    s.sorteio([0])
    s.lzAmostra({ type: 'mutantszombies:crawler' }, p); assert.equal(p.recebeu.length, 0)
    p.inventory.s[0] = kit(1)
    s.lzAmostra({ type: 'minecraft:zombie' }, p); assert.equal(p.recebeu.length, 0)
    s.lzAmostra({ type: 'mutantszombies:crawler' }, p)
    assert.deepEqual(p.recebeu, ['kubejs:amostra_rastejante'])
    assert.equal(p.inventory.s[0].dano, 2)
    s.lzAmostra({ type: 'mutantszombies:rotten_mutant' }, p)
    assert.equal(p.inventory.s[0].isEmpty(), true)
    assert.deepEqual(p.stages.lista(), ['amostra_gigante', 'amostra_rastejante'])
  })
})

describe('O Último Amanhecer', () => {
  const noite = (sv, dia) => { for (let h = 13000; h < 23000; h += 500) { sv.tempo = dia * 24000 + h; s.amCiclo(sv, 0) } sv.tempo = dia * 24000 + 23000; s.amCiclo(sv, 0) }
  test('clicar com o sinalizador começa o evento e gasta um só', () => {
    const { sv, p, lvl } = mundo({ hora: 1000 }), item = new Pilha('kubejs:sinalizador_amanhecer', 2)
    const clica = () => { let c = 0; s.dispara('ItemEvents.rightClicked', { player: p, item, level: lvl, cancel: () => { c++ } }, 'kubejs:sinalizador_amanhecer'); return c }
    assert.deepEqual([clica(), sv.persistentData.getBoolean('apoc_am_ativo'), item.n], [1, true, 1])
    assert.deepEqual([clica(), item.n], [1, 1])
  })
  test('três noites seguidas dão a vitória, com 10 ondas por noite', () => {
    const { sv, p } = mundo({ dia: 3 })
    horda.ondas = 0
    assert.equal(s.amComeca(p), true)
    assert.equal(s.amComeca(p), false)
    noite(sv, 3); assert.equal(horda.ondas, 10); assert.equal(sv.persistentData.getInt('apoc_am_noites'), 1)
    noite(sv, 4); noite(sv, 5)
    assert.equal(sv.persistentData.getBoolean('apoc_am_vencido'), true)
    assert.ok(p.stages.has('imune_permanente') && p.stages.has('amanhecer_ok'))
    assert.deepEqual(p.recebeu, ['kubejs:trofeu_lazaro', 'kubejs:protocolo_tier6'])
  })
  test('sair da base zera a contagem e a noite falhada não conta', () => {
    const { sv, p } = mundo({ dia: 3 })
    s.amComeca(p); noite(sv, 3)
    p.x = 500; noite(sv, 4)
    assert.equal(sv.persistentData.getInt('apoc_am_noites'), 0)
    p.x = 0; noite(sv, 5); assert.equal(sv.persistentData.getInt('apoc_am_noites'), 1)
  })
  test('o dono desconectado de noite falha', () => {
    const { sv, p } = mundo({ dia: 3 })
    s.amComeca(p); sv.tempo = 3 * 24000 + 14000; s.amCiclo(sv, 0)
    sv.players = []; s.amCiclo(sv, 0)
    assert.equal(sv.persistentData.getBoolean('apoc_am_falhou'), true)
  })
  test('não começa fora do Overworld', () => {
    const { p } = mundo()
    p.level = { dimension: 'minecraft:the_nether' }
    assert.equal(s.amComeca(p), false)
  })
})

describe('blindagem do War Drone', () => {
  test('no máximo 15 de dano por segundo; /kill passa', () => {
    const { sv, lvl } = mundo({ hora: 1000 }), d = { persistentData: new Tag(), level: lvl }
    const golpe = n => { let q = n; s.global.apocDroneDano({ getAmount: () => q, setAmount: v => { q = v } }, d); return q }
    assert.deepEqual([golpe(10), golpe(10), golpe(10)], [10, 5, 0])
    sv.tempo += 20; assert.equal(golpe(40), 15)
    sv.tempo = 0; assert.equal(golpe(3), 3)
    assert.equal(golpe(3e38), 3e38)
  })
  test('wdFalta lista o que falta na estrutura', () => {
    const b = {}
    const lvl = { getBlock: (x, y, z) => b[x + ',' + z] || { id: 'minecraft:air', hasTag: () => false } }
    assert.equal(s.wdFalta(lvl, 0, 1, 0).length, 3)
    b['0,0'] = { id: 'mekanism:steel_casing', hasTag: () => false }
    ;['1,0', '-1,0', '0,1', '0,-1'].forEach(k => { b[k] = { id: 'x', hasTag: t => t === 'forge:storage_blocks/steel' } })
    ;['1,1', '1,-1', '-1,1'].forEach(k => { b[k] = { id: 'create:encased_fan', hasTag: () => false } })
    assert.deepEqual(simples(s.wdFalta(lvl, 0, 1, 0)), ['Encased Fans 3/4'])
    b['-1,-1'] = b['1,1']; assert.equal(s.wdFalta(lvl, 0, 1, 0).length, 0)
  })
})
