// Gestos do jogador: roda os dois scripts de verdade com o jogo de mentira em volta.
//   node --test testes/unit/gestos.test.js
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const vm = require('vm')
const SCRIPTS = path.join(__dirname, '..', '..', 'pack', 'kubejs')
const CLIPES = JSON.parse(fs.readFileSync(path.join(SCRIPTS, 'assets/apocalypse/player_animation/gestos.json'), 'utf8')).animations

function liga(arquivo, mod, extra) {
  const ev = {}, grupo = () => new Proxy({}, { get: (_, n) => (a, b) => { ev[b ? n + ':' + a : n] = b || a } })
  vm.runInNewContext(fs.readFileSync(path.join(SCRIPTS, arquivo), 'utf8'), Object.assign({
    Platform: { isLoaded: n => n == 'playeranimator' && mod }, ClientEvents: grupo(), NetworkEvents: grupo(), BlockEvents: grupo(), PlayerEvents: grupo()
  }, extra))
  return ev
}

function servidor(mod, global) {
  const ev = liga('server_scripts/gestos_jogador.js', mod === undefined ? true : mod, { global: global || {} }), todos = []
  const jogador = (uuid, x) => {
    const p = { uuid, x, age: 100, recebeu: [], agachado: false, espectador: false, isCrouching: () => p.agachado, isSpectator: () => p.espectador,
      level: { players: todos }, distanceToEntitySqr: o => (p.x - o.x) ** 2, sendData: (c, d) => p.recebeu.push([c, d.q, d.g].join(' ')) }
    todos.push(p); return p
  }
  const toca = (p, o) => ev.rightClicked(Object.assign({ hand: 'MAIN_HAND', player: p, block: { entity: o.itens ? {} : null, inventory: o.itens ? {} : null, hasTag: t => t == o.tag } }, o.hand ? { hand: o.hand } : {}))
  return { ev, jogador, toca }
}

function cliente(mod) {
  const mundo = { level: { players: [] } }, nada = () => null
  class Capa { constructor() { this.troca = [] } replaceAnimationWithFade(_, a, doNada) { assert.equal(doNada, true, 'sem true o gesto começa de golpe'); this.troca.push(a ? a.nome : null) } }
  const java = {
    PlayerAnimationAccess: { getPlayerAnimLayer: p => ({ addAnimLayer: (_, c) => p.capas.push(c) }) }, PlayerAnimationRegistry: { getAnimation: r => (CLIPES[r.nome] ? { nome: r.nome } : null) },
    ModifierLayer: Capa, KeyframeAnimationPlayer: class { constructor(a) { this.nome = a.nome } }, AbstractFadeModifier: { standardFadeIn: nada }, Ease: {}, ResourceLocation: class { constructor(e, nome) { this.nome = nome } }
  }
  const ev = liga('client_scripts/gestos_jogador.js', mod === undefined ? true : mod, { Client: mundo, Java: { loadClass: n => { if (mod === false) throw new Error('sem o mod: ' + n); return java[n.split('.').pop()] } } })
  const jogador = uuid => { const p = { uuid, age: 100, capas: [], usa: null, isUsingItem: () => p.usa != null, agachado: false, isCrouching: () => p.agachado, getUseItem: () => ({ getId: () => p.usa[0], getDescriptionId: () => p.usa[1] }) }; mundo.level.players.push(p); return p }
  return { ev, mundo, jogador, passa: n => { for (let i = 0; i < n; i++) { mundo.level.players.forEach(p => p.age++); ev.tick({}) } }, avisa: (q, g, t) => ev['dataReceived:apoc_gesto']({ data: { getString: k => ({ q, g })[k], getInt: () => t || 0 } }), viu: p => p.capas.flatMap(c => c.troca) }
}

describe('servidor avisa', () => {
  test('porta e portão: quem está perto recebe, quem está longe não', () => {
    const s = servidor(), a = s.jogador('a', 0), b = s.jogador('b', 40), c = s.jogador('c', 60)
    s.toca(a, { tag: 'minecraft:doors' }); s.toca(a, { tag: 'minecraft:fence_gates' })
    assert.deepEqual(b.recebeu, ['apoc_gesto a open_door', 'apoc_gesto a open_door']); assert.equal(a.recebeu.length, 2); assert.equal(c.recebeu.length, 0)
  })
  test('mão secundária, agachado, espectador e bloco comum não avisam', () => {
    const s = servidor(), a = s.jogador('a', 0)
    s.toca(a, { tag: 'minecraft:doors', hand: 'OFF_HAND' }); s.toca(a, { tag: 'minecraft:dirt' })
    a.agachado = true; s.toca(a, { tag: 'minecraft:doors' }); a.agachado = false; a.espectador = true; s.toca(a, { tag: 'minecraft:doors' })
    assert.equal(a.recebeu.length, 0)
  })
  test('móvel: começa ao abrir e termina ao fechar', () => {
    const s = servidor(), a = s.jogador('a', 0)
    s.toca(a, { itens: true }); a.age++; s.ev.inventoryOpened({ player: a }); s.ev.inventoryClosed({ player: a }); s.ev.inventoryClosed({ player: a })
    assert.deepEqual(a.recebeu, ['apoc_gesto a search', 'apoc_gesto a '])
  })
  test('tela que não veio de um móvel não vira gesto', () => {
    const s = servidor(), a = s.jogador('a', 0)
    s.ev.inventoryOpened({ player: a }); s.toca(a, { itens: true }); a.age += 20; s.ev.inventoryOpened({ player: a }); s.ev.inventoryClosed({ player: a })
    assert.equal(a.recebeu.length, 0)
  })
  test('quem se afastou no meio também recebe o fim', () => {
    const s = servidor(), a = s.jogador('a', 0), b = s.jogador('b', 10)
    s.toca(a, { itens: true }); s.ev.inventoryOpened({ player: a }); b.x = 70; s.ev.inventoryClosed({ player: a })
    assert.deepEqual(b.recebeu, ['apoc_gesto a search', 'apoc_gesto a '])
  })
  test('desmontar: a primeira pessoa segue igual e quem olha recebe o gesto, a duração e o fim', () => {
    const mao = [], g = { herramientaMano: (p, h, t) => mao.push([p.uuid, h, t].join(' ')) }, s = servidor(true, g), a = s.jogador('a', 0), b = s.jogador('b', 10), dados = []
    b.sendData = (c, d) => dados.push([d.g, d.t].join(' '))
    g.herramientaMano(a, 'palanca', 120); g.herramientaMano(a, 'palanca', 0); g.herramientaMano(a, 'mano', 20); g.herramientaMano(a, 'outra', 20)
    assert.deepEqual(mao, ['a palanca 120', 'a palanca 0', 'a mano 20', 'a outra 20']); assert.deepEqual(dados, ['work_palanca 120', ' 0', 'search 20'])
  })
  test('recarregar os scripts não duplica o aviso', () => {
    let n = 0; const g = { herramientaMano: () => n++ }; servidor(true, g); servidor(true, g); const s = servidor(true, g), a = s.jogador('a', 0)
    g.herramientaMano(a, 'llave', 100); assert.equal(n, 1); assert.equal(a.recebeu.length, 1)
  })
  test('sem o Player Animator o desmonte fica como era', () => { const f = () => null, g = { herramientaMano: f }; servidor(false, g); assert.equal(g.herramientaMano, f) })
  test('sem o Player Animator não manda nada', () => {
    const s = servidor(false), a = s.jogador('a', 0); s.toca(a, { tag: 'minecraft:doors' }); assert.equal(a.recebeu.length, 0)
  })
})

describe('cliente mostra', () => {
  test('cada item de curativo tem o seu gesto, e termina com o uso', () => {
    for (const [usa, gesto] of [[['legendarysurvivaloverhaul:bandage', ''], 'bandage_30'], [['legendarysurvivaloverhaul:medkit', ''], 'bandage_50'], ...['carfak', 'cms', 'surv12'].map(n => [['lrtactical:consumable', 'item.lrtactical.' + n], 'bandage_loop'])]) {
      const c = cliente(), p = c.jogador('a'); p.usa = usa; c.passa(20); p.usa = null; c.passa(5)
      assert.deepEqual(c.viu(p), [gesto, null]); assert.equal(p.capas.length, 1)
    }
  })
  test('comprimidos, comida e mãos paradas ficam como estão', () => {
    const c = cliente(), p = c.jogador('a'); c.passa(3); p.usa = ['lrtactical:consumable', 'item.lrtactical.ibuprofen']; c.passa(3); p.usa = ['minecraft:bread', '']; c.passa(3)
    assert.equal(p.capas.length, 0)
  })
  test('porta dura o clipe e some; outra porta logo depois recomeça', () => {
    const c = cliente(), p = c.jogador('a'), q = c.jogador('b'); c.avisa('a', 'open_door'); c.passa(5); c.avisa('a', 'open_door'); c.passa(40)
    assert.deepEqual(c.viu(p), ['open_door', 'open_door', null]); assert.equal(q.capas.length, 0)
  })
  test('revistar continua até o aviso de fim', () => {
    const c = cliente(), p = c.jogador('a'); c.avisa('a', 'search'); c.passa(300); assert.deepEqual(c.viu(p), ['search']); c.avisa('a', ''); c.passa(1); assert.deepEqual(c.viu(p), ['search', null])
  })
  test('desmontar dura o que o servidor disse, ou para no corte', () => {
    const c = cliente(), p = c.jogador('a'); c.avisa('a', 'work_palanca', 120); c.passa(119); assert.deepEqual(c.viu(p), ['work_palanca']); c.passa(5); assert.deepEqual(c.viu(p), ['work_palanca', null])
    c.avisa('a', 'work_llave', 320); c.passa(40); c.avisa('a', ''); c.passa(1); assert.deepEqual(c.viu(p).slice(2), ['work_llave', null])
  })
  test('agachado no meio do desmonte volta à pose do jogo, e em pé o gesto segue', () => {
    const c = cliente(), p = c.jogador('a'); c.avisa('a', 'work_sierra', 200); c.passa(5); p.agachado = true; c.passa(5); p.agachado = false; c.passa(5); assert.deepEqual(c.viu(p), ['work_sierra', null, 'work_sierra'])
  })
  test('quem morre e volta não fica preso no gesto', () => {
    const c = cliente(), p = c.jogador('a'); c.avisa('a', 'search'); c.passa(5); c.mundo.level.players.length = 0; const novo = c.jogador('a'); novo.age = 0; c.passa(5); assert.equal(c.viu(novo).filter(Boolean).length, 0)
  })
  test('sair do mundo limpa tudo', () => {
    const c = cliente(), nivel = c.mundo.level; const p = c.jogador('a'); c.avisa('a', 'search'); c.passa(2); c.mundo.level = null; c.ev.tick({}); c.mundo.level = nivel; p.capas.length = 0; c.passa(3); assert.equal(p.capas.length, 0)
  })
  test('sem o Player Animator não carrega nenhuma classe nem escuta nada', () => { assert.deepEqual(Object.keys(cliente(false).ev), []) })
})
