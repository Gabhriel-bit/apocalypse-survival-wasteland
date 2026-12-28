// O que os infectados levam nas mãos em cada dia, e o aviso do primeiro encontro de cada jogador.
//   node --test testes/unit/primeiro_encontro.test.js
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { carrega } = require('./ambiente')
const RAIZ = process.env.APOC_RAIZ || path.join(__dirname, '..', '..')

describe('server_scripts/armas_dos_infectados.js', () => {
  const s = carrega(['server_scripts/armas_dos_infectados.js'])
  // quanto cada arma soma ao golpe, segundo o jogo
  const SOMA = {
    'minecraft:wooden_shovel': 1.5, 'minecraft:stone_shovel': 2.5, 'minecraft:iron_shovel': 3.5, 'minecraft:diamond_shovel': 4.5, 'minecraft:netherite_shovel': 5.5,
    'minecraft:wooden_axe': 6, 'minecraft:stone_axe': 8, 'minecraft:iron_axe': 8, 'minecraft:diamond_axe': 8, 'minecraft:netherite_axe': 9,
    'minecraft:iron_pickaxe': 3, 'kubejs:crowbar': 4, faca: 6
  }
  const doDia = d => s.armDoDia(d)
  const media = d => doDia(d).reduce((n, q) => n + SOMA[q[0]] * q[1], 0) / 100
  const golpes = nome => Math.ceil(20 / (3 + SOMA[nome]))
  const parte = (d, material) => doDia(d).filter(q => q[0].includes(material)).reduce((n, q) => n + q[1], 0)
  const zumbi = (item, mais) => Object.assign({ tipo: 'minecraft:zombie', item, outra: false, chance: 0.085, premio: false }, mais)

  test('os degraus são estes, em ordem, e cada um soma 100', () => {
    assert.deepEqual([...s.ARM_DIAS].map(q => q[0]), [0, 2, 10, 21, 42, 70, 120, 200])
    s.ARM_DIAS.slice(1).forEach(q => assert.equal(q[1].reduce((n, x) => n + x[1], 0), 100, 'dia ' + q[0]))
  })
  test('cada arma tem dano conhecido e nenhuma é espada', () => {
    s.ARM_DIAS.slice(1).forEach(q => q[1].forEach(x => { assert.ok(SOMA[x[0]] !== undefined, x[0]); assert.doesNotMatch(x[0], /sword|trident|bow/) }))
  })
  test('o degrau vale do primeiro ao último dia dele', () => {
    assert.equal(doDia(0), null)
    assert.equal(doDia(1), null)
    ;[[2, 9], [10, 20], [21, 41], [42, 69], [70, 119], [120, 199], [200, 5000]].forEach(([a, b]) => { assert.equal(doDia(a), doDia(b)); assert.notEqual(doDia(a), doDia(a - 1)) })
  })
  test('ferro entra no dia 10, diamante no 42 e netherite no 120', () => {
    assert.deepEqual([2, 9, 10, 21].map(d => parte(d, 'iron')), [0, 0, 25, 45])
    assert.deepEqual([41, 42, 70, 120, 200].map(d => parte(d, 'diamond')), [0, 5, 15, 23, 30])
    assert.deepEqual([119, 120, 200].map(d => parte(d, 'netherite')), [0, 4, 10])
  })
  test('o dano médio sobe em todos os degraus, sem salto maior que 1,2', () => {
    const m = [2, 10, 21, 42, 70, 120, 200].map(media)
    m.slice(1).forEach((x, i) => assert.ok(x > m[i] && x - m[i] <= 1.2, m.map(n => n.toFixed(2)).join(' ')))
    assert.ok(m[0] < 3.5 && m[4] >= 6, 'do dia 70 em diante não é menos que os 6 de antes')
  })
  test('até o dia 9 nenhum infectado comum mata em dois golpes', () => {
    doDia(2).forEach(q => assert.ok(golpes(q[0]) >= 3, q[0]))
  })
  test('o sorteio respeita os pesos', () => {
    const l = [['a', 25], ['b', 75]]
    assert.deepEqual([0, 0.2499, 0.25, 0.9999, 1].map(r => s.armSorteia(l, r)), ['a', 'a', 'b', 'b', 'b'])
  })
  test('nos dias 0 e 1 as duas mãos ficam vazias, também a do miniboss', () => {
    [0, 1].forEach(d => {
      assert.equal(s.armDecide(d, zumbi('minecraft:iron_sword')), 'tira')
      assert.equal(s.armDecide(d, zumbi('minecraft:shield', { outra: true })), 'tira')
      assert.equal(s.armDecide(d, zumbi('minecraft:iron_axe', { premio: true })), 'tira')
      assert.equal(s.armDecide(d, zumbi('minecraft:air')), 'fica')
    })
  })
  test('o Undead Miner conserva a picareta em qualquer dia, mas não o escudo dos dias 0 e 1', () => {
    [0, 1, 2, 200].forEach(d => assert.equal(s.armDecide(d, zumbi('minecraft:iron_pickaxe', { tipo: 'rottencreatures:undead_miner' })), 'fica'))
    assert.equal(s.armDecide(0, zumbi('minecraft:shield', { tipo: 'rottencreatures:undead_miner', outra: true })), 'tira')
  })
  test('o que era de um jogador nunca se perde', () => {
    [0, 2, 200].forEach(d => {
      assert.equal(s.armDecide(d, zumbi('tacz:modern_kinetic_gun', { chance: 2 })), 'fica')
      assert.equal(s.armDecide(d, zumbi('minecraft:diamond_sword', { tipo: 'hordes:zombie_player' })), 'fica')
    })
  })
  test('o jogador transformado também não atira com o arco que o Improved Mobs lhe deu', () => {
    [2, 200].forEach(d => {
      assert.equal(s.armDecide(d, zumbi('minecraft:bow', { tipo: 'hordes:zombie_player', chance: -100 })), 'troca')
    })
  })
  test('desde o dia 2 toda arma vira a da tabela, também as de longe; o prêmio do Apotheosis fica', () => {
    ;['minecraft:netherite_sword', 'minecraft:bow', 'minecraft:crossbow', 'minecraft:trident', 'minecraft:tnt', 'minecraft:splash_potion', 'minecraft:lingering_potion', 'mekanism:electric_bow'].forEach(i => assert.equal(s.armDecide(2, zumbi(i)), 'troca', i))
    assert.equal(s.armDecide(2, zumbi('minecraft:diamond_axe', { premio: true })), 'fica')
  })
  test('na outra mão fica o escudo e saem o balde de lava e o isqueiro', () => {
    const outra = i => s.armDecide(200, zumbi(i, { outra: true }))
    assert.deepEqual(['minecraft:shield', 'mekanismtools:steel_shield', 'minecraft:lava_bucket', 'minecraft:flint_and_steel'].map(outra), ['fica', 'fica', 'tira', 'tira'])
  })
  test('carrega antes de dificuldade.js, que põe a marca de quem já nasceu', () => {
    const p = f => Number((/^\/\/ priority: (-?\d+)/.exec(fs.readFileSync(path.join(RAIZ, 'pack/kubejs/server_scripts', f), 'utf8')) || [0, 0])[1])
    assert.ok(p('armas_dos_infectados.js') > p('dificuldade.js'))
  })
})

test('Zombie Brute fora da horda só desde o dia 21; o Spitter continua como estava', () => {
  const r = JSON.parse(fs.readFileSync(path.join(RAIZ, 'pack/config/incontrol/spawn.json'), 'utf8'))
  const ate = id => r.filter(q => q.result == 'deny' && q.maxdaycount !== undefined && [].concat(q.mob).includes(id)).map(q => q.maxdaycount)
  assert.deepEqual(ate('mutantszombies:zombie_brute'), [21])      // o In Control nega enquanto o dia é MENOR que o número
  assert.deepEqual(ate('mutantszombies:mutant_brute'), [20])
  assert.deepEqual(ate('mutantszombies:spitter'), [])
})

describe('server_scripts/primeiro_encontro.js', () => {
  const monta = () => {
    const s = carrega(['server_scripts/primeiro_encontro.js'], { globais: { DIF_ZUMBIS: { 'minecraft:zombie': true } } })
    const guardado = {}, sons = []
    const server = {
      t: 0, players: [], getTickCount() { return this.t }, runCommandSilent: c => sons.push(c),
      persistentData: {
        getCompound: k => (guardado[k] ? { contains: u => u in guardado[k], putBoolean: (u, v) => { guardado[k][u] = v }, o: guardado[k] } : { o: {}, contains: () => false, putBoolean(u, v) { this.o[u] = v } }),
        put: (k, t) => { guardado[k] = t.o }
      }
    }
    const jogador = u => ({
      uuid: u, username: u, perto: [], level: { dimension: 'minecraft:overworld', isClientSide: () => false }, isAlive: () => true, isCreative: () => false, isSpectator: () => false,
      getBoundingBox: () => ({ inflate: () => ({}) })
    })
    const poe = p => { p.level.getEntitiesWithin = () => ({ size: () => p.perto.length, get: i => p.perto[i] }); server.players.push(p); return p }
    const zumbi = (alvo, ve) => ({ type: 'minecraft:zombie', x: 1, y: 64, z: 2, getTarget: () => alvo, hasLineOfSight: () => ve !== false })
    const passa = n => { for (let i = 0; i < n; i++) { server.t++; s.dispara('ServerEvents.tick', { server }) } }
    const bate = (p, e) => { let c = false; s.dispara('EntityEvents.hurt', { server, entity: p, source: { getActual: () => e }, cancel: () => { c = true } }); return !c }
    return { s, server, sons, guardado, jogador: u => poe(jogador(u)), zumbi, passa, bate }
  }
  test('quem o persegue de perto rosna uma vez só, onde está', () => {
    const m = monta(), p = m.jogador('a'); p.perto = [m.zumbi(p)]
    m.passa(200)
    assert.equal(m.sons.length, 1)
    assert.match(m.sons[0], /playsound mutantmonsters:entity\.mutant_zombie\.ambient hostile a 1\.00 65\.50 2\.00/)
  })
  test('não rosna quem não o persegue nem quem está atrás de uma parede', () => {
    const m = monta(), p = m.jogador('a'); p.perto = [m.zumbi(null), m.zumbi(p, false), m.zumbi({ uuid: 'b' })]
    m.passa(200)
    assert.equal(m.sons.length, 0)
  })
  test('o golpe pelas costas não conta: rosna, e só um segundo depois dói', () => {
    const m = monta(), p = m.jogador('a'), z = m.zumbi(p)
    m.server.t = 3
    assert.equal(m.bate(p, z), false)
    assert.equal(m.sons.length, 1)
    m.server.t = 22; assert.equal(m.bate(p, z), false)
    m.server.t = 23; assert.equal(m.bate(p, z), true)
    assert.equal(m.bate(p, z), true)
    assert.equal(m.sons.length, 1)
  })
  test('cada jogador tem o seu, e fica guardado no mundo', () => {
    const m = monta(), a = m.jogador('a'), b = m.jogador('b')
    m.bate(a, m.zumbi(a)); m.server.t = 500
    assert.equal(m.bate(a, m.zumbi(a)), true)
    assert.equal(m.bate(b, m.zumbi(b)), false)
    assert.deepEqual(m.guardado.apoc_primeiro, { a: true, b: true })
  })
  test('queda e outros danos não são avisos', () => {
    const m = monta(), p = m.jogador('a')
    assert.equal(m.bate(p, null), true)
    assert.equal(m.bate(p, { type: 'minecraft:cow' }), true)
    assert.equal(m.sons.length, 0)
  })
})
