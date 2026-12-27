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
