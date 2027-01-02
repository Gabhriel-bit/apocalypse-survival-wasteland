// Fase de infecção de cada jogador: o que o servidor manda, quando manda e o que o cliente guarda.
//   node --test testes/unit/infeccao.test.js
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega } = require('./ambiente')

describe('server_scripts/infeccao.js', () => {
  const EFEITO = { nome: 'hordes:infected' }
  const jogador = (id, nivel, mais) => {
    const p = Object.assign({ nivel, vivo: true, fantasma: false, recebeu: [] }, mais)
    return Object.assign(p, {
      isAlive: () => p.vivo, isSpectator: () => p.fantasma, getStringUuid: () => 'u' + id, getId: () => id,
      getEffect: e => (e === EFEITO && p.nivel !== null ? { getAmplifier: () => p.nivel } : null),
      sendData: (canal, d) => p.recebeu.push([canal, JSON.parse(JSON.stringify(d.l))])
    })
  }
  const monta = players => {
    const s = carrega(['server_scripts/infeccao.js'], { java: { 'net.minecraftforge.registries.ForgeRegistries': { MOB_EFFECTS: { getValue: () => EFEITO } } } })
    return { s, passa: n => { for (let i = 0; i < n; i++) s.dispara('ServerEvents.tick', { server: { players } }) } }
  }

  test('a fase é o nível do efeito mais um, até 4', () => {
    const { s, passa } = monta([])
    passa(5)
    assert.deepEqual([null, 0, 1, 2, 3, 9].map(n => s.infsFase(jogador(1, n))), [0, 1, 2, 3, 4, 4])
  })

  test('morto e espectador não aparecem infectados', () => {
    const { s, passa } = monta([])
    passa(5)
    assert.equal(s.infsFase(jogador(1, 2, { vivo: false })), 0)
    assert.equal(s.infsFase(jogador(1, 2, { fantasma: true })), 0)
  })

  test('todos recebem a lista com os infectados, e só eles', () => {
    const a = jogador(1, 1), b = jogador(2, null)
    monta([a, b]).passa(5)
    assert.deepEqual(a.recebeu, [['apoc_infeccao', [{ u: 'u1', i: 1, f: 2 }]]])
    assert.deepEqual(b.recebeu, a.recebeu)
  })

  test('sem mudança não manda nada de novo', () => {
    const a = jogador(1, 0)
    const { passa } = monta([a])
    passa(200)
    assert.equal(a.recebeu.length, 1)
    a.nivel = 1
    passa(5)
    assert.equal(a.recebeu.length, 2)
  })

  test('quem se cura sai da lista dos outros', () => {
    const a = jogador(1, 3), b = jogador(2, null)
    const { passa } = monta([a, b])
    passa(5)
    a.nivel = null
    passa(5)
    assert.deepEqual(b.recebeu[1], ['apoc_infeccao', []])
  })

  test('quem entra depois recebe a lista mesmo sem mudança', () => {
    const players = [jogador(1, 2)]
    const { s, passa } = monta(players)
    passa(5)
    const novo = jogador(2, null)
    players.push(novo)
    s.dispara('PlayerEvents.loggedIn', { player: novo })
    passa(5)
    assert.deepEqual(novo.recebeu, [['apoc_infeccao', [{ u: 'u1', i: 1, f: 3 }]]])
    passa(50)
    assert.equal(novo.recebeu.length, 1)
  })

  test('quem morre e renasce tem outro id de entidade: a lista vai de novo', () => {
    const players = [jogador(1, 1)], b = jogador(9, null)
    players.push(b)
    const { passa } = monta(players)
    passa(5)
    const outro = jogador(1, 1)
    outro.getId = () => 77
    players[0] = outro
    passa(5)
    assert.equal(b.recebeu[1][1][0].i, 77)
  })
})

describe('startup_scripts/infeccao.js: lista no cliente', () => {
  const monta = () => carrega(['startup_scripts/infeccao.js'])

  test('guarda a fase de cada um e esquece quem saiu da lista', () => {
    const g = monta().global
    g.apocInfeccaoRecebe([{ u: 'a', i: 1, f: 2 }, { u: 'b', i: 2, f: 4 }])
    assert.deepEqual(['a', 'b', 'c'].map(g.apocInfeccaoFase), [2, 4, 0])
    g.apocInfeccaoRecebe([{ u: 'b', i: 2, f: 4 }])
    assert.deepEqual(['a', 'b'].map(g.apocInfeccaoFase), [0, 4])
  })

  test('quem não mudou fica com as peças já montadas; quem mudou de fase monta de novo', () => {
    const s = monta(), g = s.global
    g.apocInfeccaoRecebe([{ u: 'a', i: 1, f: 1 }, { u: 'b', i: 2, f: 1 }])
    const V = s.INF.vivos
    V.a.partes = V.b.partes = 'montadas'
    g.apocInfeccaoRecebe([{ u: 'a', i: 1, f: 1 }, { u: 'b', i: 2, f: 2 }])
    assert.equal(s.INF.vivos.a.partes, 'montadas')
    assert.equal(s.INF.vivos.b.partes, null)
  })
})

describe('startup_scripts/infeccao.js: espirais em primeira pessoa', () => {
  const INFECTADO = 0x440002, VENENO = 0x87A363, MISTURA = 0x655132      // os três medidos no jogo
  const efeito = (id, cor, nivel, visivel) => ({ getDescriptionId: () => id, getEffect: () => ({ getColor: () => cor }), getAmplifier: () => nivel || 0, isVisible: () => visivel !== false })
  const INF = efeito('effect.hordes.infected', INFECTADO), VEN = efeito('effect.minecraft.poison', VENENO)
  const lista = l => ({ l, size: () => l.length, get: i => l[i], isEmpty: () => !l.length, add: e => l.push(e), iterator: () => { let i = 0; return { hasNext: () => i < l.length, next: () => l[i++] } } })
  // no KubeJS, Integer.valueOf(número) cai na versão de texto e o número chega como "0.0": só um texto de inteiro passa
  const inteiroDoKubejs = v => {
    const t = typeof v == 'number' && Number.isInteger(v) ? v + '.0' : String(v)
    if (!/^-?\d+$/.test(t)) throw new Error('NumberFormatException: For input string: "' + t + '"')
    return { inteiro: +t, valueOf: () => +t }
  }
  // o jogador com os dados sincronizados: 1 é o ar (outro número), 10 a cor
  const monta = (efeitos, real) => {
    const s = carrega(['startup_scripts/infeccao.js'])
    const m = { efeitos, primeira: true, dados: { 1: 300, 8: 0x440002, 10: real }, escritas: [] }
    const data = {
      getNonDefaultValues: () => lista(Object.keys(m.dados).filter(k => m.dados[k]).map(k => ({ id: () => +k, serializer: () => (k == 8 ? 'float' : 'int'), value: () => Object(+m.dados[k]) }))),
      get: d => m.dados[d.id],
      set: (d, v) => { assert.ok(v && v.inteiro !== undefined || typeof v == 'number' && v === m.servidor, 'só Integer, ou o valor que veio do servidor'); m.dados[d.id] = v.inteiro !== undefined ? v.inteiro : v; m.escritas.push(m.dados[d.id]) }
    }
    const p = { hasEffect: () => m.efeitos.indexOf(INF) >= 0, getEntityData: () => data, getActiveEffects: () => lista(m.efeitos) }
    m.servidor = real
    const J = {
      mc: { player: p, options: { getCameraType: () => ({ isFirstPerson: () => m.primeira }) }, getCameraEntity: () => m.camera || p },
      Lista: function () { return lista([]) }, Inteiro: { valueOf: inteiroDoKubejs }, Dado: function (id, serializer) { this.id = id; this.serializer = serializer }, Tipos: { INT: 'int' }
    }
    m.chega = cor => { m.dados[10] = m.servidor = cor }
    m.passa = () => s.infEspirais(J)
    m.s = s
    return m
  }

  test('só com a infecção, some a espiral', () => {
    const m = monta([INF], INFECTADO)
    m.passa()
    assert.equal(m.dados[10], 0)
    assert.deepEqual([m.dados[1], m.dados[8]], [300, 0x440002])
  })
  test('com outro efeito, fica a cor do outro', () => {
    const m = monta([INF, VEN], MISTURA)
    m.passa()
    assert.equal(m.dados[10], VENENO)
  })
  test('a conta da cor é a do jogo: o nível pesa e efeito sem partícula não entra', () => {
    const cor = l => monta([], 0).s.infCorDe(lista(l))
    assert.deepEqual([cor([]), cor([INF]), cor([INF, VEN]), cor([INF, efeito('x', 0x00FF00, 0, false)])], [0, INFECTADO, MISTURA, INFECTADO])
    assert.equal(cor([efeito('a', 0xFF0000, 2), efeito('b', 0x0000FF, 0)]), 0xBF003F)
  })
  test('não chama PotionUtils.getColor: o KubeJS não sabe escolher entre as três e a correção não fazia nada no jogo', () => {
    const t = require('fs').readFileSync(require('path').join(require('./ambiente').RAIZ, 'startup_scripts/infeccao.js'), 'utf8').replace(/\/\/.*/g, '')
    assert.ok(!/PotionUtils|alchemy/.test(t))
  })
  test('sem infecção não toca em nada', () => {
    const m = monta([VEN], VENENO)
    m.passa()
    assert.deepEqual(m.escritas, [])
  })
  test('em terceira pessoa volta a cor do servidor, e some de novo ao voltar', () => {
    const m = monta([INF], INFECTADO)
    m.passa(); m.primeira = false; m.passa()
    assert.equal(m.dados[10], INFECTADO)
    m.passa(); m.primeira = true; m.passa()
    assert.equal(m.dados[10], 0)
    assert.equal(m.escritas.length, 3)
  })
  test('com a câmera em outra entidade é como terceira pessoa', () => {
    const m = monta([INF], INFECTADO)
    m.camera = {}; m.passa()
    assert.deepEqual(m.escritas, [])
  })
  test('uma cor nova do servidor no meio também perde a infecção', () => {
    const m = monta([INF], INFECTADO)
    m.passa(); m.efeitos = [INF, VEN]; m.chega(MISTURA); m.passa()
    assert.equal(m.dados[10], VENENO)
    m.primeira = false; m.passa()
    assert.equal(m.dados[10], MISTURA)
  })
  test('espera a cor chegar do servidor', () => {
    const m = monta([INF], 0)
    m.passa()
    assert.deepEqual(m.escritas, [])
    m.chega(INFECTADO); m.passa()
    assert.equal(m.dados[10], 0)
  })
  test('aceita o arredondamento diferente do servidor', () => {
    const m = monta([INF, VEN], MISTURA + 0x010001)
    m.passa()
    assert.equal(m.dados[10], VENENO)
  })
  test('parado, escreve uma vez só', () => {
    const m = monta([INF], INFECTADO)
    for (let i = 0; i < 100; i++) m.passa()
    assert.equal(m.escritas.length, 1)
  })
})
