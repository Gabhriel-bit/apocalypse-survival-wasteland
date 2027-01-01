// Stages e Projetos (progressao.js), loot de armas (loot_armas.js), peças dos helicópteros (veiculos.js) e a noite de
// horda da ambientação. loot_armas.js entra primeiro porque os outros usam as funções dele, como no jogo.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, servidor, stages, Tag, Lista, Pilha } = require('./ambiente')

const campeao = { nivel: 0 }
const nova = () => carrega(['startup_scripts/classes.js', 'server_scripts/classes.js', 'server_scripts/loot_armas.js', 'server_scripts/progressao.js', 'server_scripts/veiculos.js'], { java: {
  'top.theillusivec4.champions.api.ChampionsApi': { get: () => ({ getChampion: e => ({ isPresent: () => !!e.tier, get: () => ({ tier: () => ({ level: () => e.tier }) }) }) }) }
} })
const s = nova()

function jogador(o) {
  const p = Object.assign({ username: 'Ana', stages: stages(o && o.tem), persistentData: new Tag(), recebeu: [], falas: [], x: 0, y: 64, z: 0,
    level: { dimension: 'minecraft:overworld' }, vehicle: null, inventory: { getContainerSize: () => 0 },
    give: i => p.recebeu.push(i.id), tell: t => p.falas.push(String(t)) }, o)
  return p
}
function mob(id, o) {
  o = o || {}
  const m = { type: id, tier: o.tier || 0, caiu: [], isMonster: () => o.monstro !== false, level: { isClientSide: () => false }, server: servidor({ dia: o.dia || 0 }),
    nbt: new Tag(o.forge ? { ForgeData: o.forge } : {}), getMainHandItem: () => o.mao || Pilha.EMPTY, getOffhandItem: () => Pilha.EMPTY,
    block: { popItem: i => m.caiu.push([i.id, i.n]) }, getId: () => m.num || 1 }
  return m
}
Pilha.prototype.getHoverName = function () { return this.id }

describe('loot_armas.js', () => {
  test('classe do mob: tipo, elite e Apotheosis', () => {
    const c = (id, o) => simples(s.lootClasse(mob(id, o)))
    assert.deepEqual(c('minecraft:zombie'), [1, false])
    assert.deepEqual(c('minecraft:cow', { monstro: false }), [0, false])
    assert.deepEqual(c('mutantszombies:mutant_brute'), [3, false])
    assert.deepEqual([1, 2, 3, 4, 5].map(t => c('minecraft:zombie', { tier: t })[0]), [2, 2, 3, 4, 4])
    assert.deepEqual(c('mutantszombies:mutant_brute', { tier: 1 }), [3, false])
    assert.deepEqual(c('minecraft:zombie', { mao: new Pilha('a', 1, { affix_data: {} }) }), [2, false])
    assert.deepEqual(c('minecraft:zombie', { forge: { 'apoth.miniboss': true } }), [3, false])
    assert.deepEqual(c('minecraft:zombie', { forge: { 'apoth.boss': true, 'apoth.rarity': 'apotheosis:rare' } }), [4, false])
    assert.deepEqual(c('minecraft:zombie', { forge: { 'apoth.boss': true, 'apoth.rarity': 'apotheosis:epic' } }), [4, true])
  })
  test('lootMultDia vai de 1 a 1,5 e para no dia 140', () => {
    assert.deepEqual([0, 70, 140, 900].map(d => s.lootMultDia(servidor({ dia: d }))), [1, 1.25, 1.5, 1.5])
  })
  test('lootSorteia respeita os pesos e nunca passa do fim', () => {
    const p = [['a', 1, 1, 1], ['b', 1, 1, 3]]
    const cai = r => { s.sorteio([r]); return s.lootSorteia(p)[0] }
    assert.deepEqual([0, 0.2499, 0.25, 0.9999].map(cai), ['a', 'a', 'b', 'b'])
  })
  test('lootRola: chance de cada pool, teto e quantidade', () => {
    s.sorteio([0.049, 0, 0.999])
    assert.deepEqual(simples(s.lootRola(1, false, 1)), [['minecraft:iron_ingot', 4]])
    s.sorteio([0.051]); assert.deepEqual(simples(s.lootRola(1, false, 1)), [])
    s.sorteio([0.94]); assert.equal(s.lootRola(4, true, 10).length, 2)
    s.sorteio([0.96]); assert.equal(s.lootRola(4, true, 10).length, 0)
    assert.deepEqual(simples(s.lootRola(0, false, 1)), [])
  })
  test('toda classe usa pools que existem, com pesos e quantidades válidos', () => {
    Object.values(simples(s.LOOT_CLASSES)).flat().forEach(r => assert.ok(s.LOOT_POOLS[r[0]] && r[1] > 0 && r[1] < 1))
    Object.values(simples(s.LOOT_POOLS)).flat().forEach(p => assert.ok(p[1] >= 1 && p[2] >= p[1] && p[3] > 0, p[0]))
  })
  test('só dropa quando um jogador matou', () => {
    s.sorteio([0])
    const a = mob('minecraft:zombie'), b = mob('minecraft:zombie')
    s.dispara('EntityEvents.death', { entity: a, source: { player: null }, server: a.server }, 'minecraft:zombie')
    assert.equal(a.caiu.length, 0)
    s.lootAoMorrer(b)
    assert.ok(b.caiu.length > 0)
  })
  test('Scavenger: só o zumbi sorteado dropa em dobro, e o Núcleo Mutante nunca', () => {
    const cai = (id, num) => { const m = mob(id); m.num = num; s.sorteio([0]); s.lootAoMorrer(m); return m.caiu }
    const g = s.global, umaVez = cai('minecraft:zombie', 7)
    g.CLS_DOBRO = { id: 7, fora: {} }
    assert.equal(cai('minecraft:zombie', 7).length, 2 * umaVez.length)
    assert.equal(cai('minecraft:zombie', 8).length, umaVez.length)
    const chefe = cai('mutantszombies:mutant_brute', 7).filter(i => i[0] == 'kubejs:nucleo_mutante')
    assert.ok(chefe.length <= 1)
    g.CLS_DOBRO = false
  })
})

describe('veiculos.js', () => {
  test('Kit de Rotor: elite 3+ 2%, miniboss e boss 15%', () => {
    const cai = (r, o) => { s.sorteio([r]); return s.veicDropMob(mob('minecraft:zombie', o)) }
    assert.deepEqual([cai(0, {}), cai(0, { tier: 2 }), cai(0.019, { tier: 3 }), cai(0.021, { tier: 3 }), cai(0.149, { forge: { 'apoth.boss': true } }),
      cai(0.151, { forge: { 'apoth.miniboss': true } })], [false, false, true, false, true, false])
  })
})

describe('Gyrodyne', () => {
  const fs = require('fs'), path = require('path'), R = path.join(__dirname, '../..'), v = fs.readFileSync(path.join(R, 'pack/kubejs/server_scripts/veiculos.js'), 'utf8')
  test('pede mecanismo de aço e o Projeto, que volta, e a receita do mod sai', () => {
    const r = v.slice(v.indexOf("event.remove({ id: 'immersive_aircraft:gyrodyne' })"), v.indexOf("apocalypse:veiculos/gyrodyne')"))
    assert.match(r, /M: 'tfmg:steel_mechanism', X: keepP\('oficina'\)/); assert.match(r, /\.keepIngredient\(keepP\('oficina'\)\)/)
  })
  test('o Projeto só cai com o capítulo 3 feito, e o último passo desse capítulo o entrega', () => {
    const d = path.join(R, 'pack/kubejs/data'), ruim = []; let n = 0
    for (const f of fs.readdirSync(d, { recursive: true }).map(String).filter(f => /loot_tables/.test(f) && f.endsWith('.json'))) {
      const s = fs.readFileSync(path.join(d, f), 'utf8'); assert.ok(!s.includes('gyrodyne'), f); if (!s.includes('kubejs:projeto_oficina')) continue
      const anda = (o, c) => { if (!o || typeof o !== 'object') return; const k = c + JSON.stringify(o.conditions || ''); if (o.name === 'kubejs:projeto_oficina') { n++; if (!/cap3_ok/.test(k)) ruim.push(f) } Object.values(o).forEach(x => anda(x, k)) }
      anda(JSON.parse(s), '')
    }
    assert.ok(n > 0); assert.deepEqual(ruim, [])
    assert.match(fs.readFileSync(path.join(R, 'pack/config/ftbquests/quests/chapters/aco_petroleo.snbt'), 'utf8'), /item: \{ Count: 1b, id: "kubejs:projeto_oficina" \}/)
  })
  test('a missão diz o que falta nos três idiomas', () => {
    const t = l => JSON.parse(fs.readFileSync(path.join(R, `pack/kubejs/assets/apocalypse/lang/${l}.json`), 'utf8'))['apocalypse.quest.estradas_mortas.girocoptero.desc']
    assert.match(t('en_us'), /Steel Mechanism and the Blueprint: Car Workshop/); assert.match(t('es_es'), /mecanismo de acero y el Blueprint: Taller de autos/); assert.match(t('pt_br'), /Mecanismo de Aço e o Blueprint: Oficina de Carros/)
  })
})

describe('progressao.js', () => {
  test('sorteio de Projeto: só os liberados, peso 3 para os que faltam', () => {
    const p = jogador()
    const sorteados = new Set()
    for (let r = 0; r < 1; r += 0.01) { s.sorteio([r]); sorteados.add(s.progSorteiaProjeto(p)) }
    assert.deepEqual([...sorteados].sort(), ['kubejs:projeto_armas_t2', 'kubejs:projeto_refinaria'])
    p.persistentData.putString('apoc_projetos', 'kubejs:projeto_armas_t2;')
    s.sorteio([0.24]); assert.equal(s.progSorteiaProjeto(p), 'kubejs:projeto_armas_t2')
    s.sorteio([0.26]); assert.equal(s.progSorteiaProjeto(p), 'kubejs:projeto_refinaria')
  })
  test('progDaProjeto entrega o item e não repete na lista', () => {
    const p = jogador()
    s.sorteio([0])
    s.progDaProjeto(p, 'x'); s.progDaProjeto(p, 'x')
    assert.equal(p.recebeu.length, 2)
    assert.equal(p.persistentData.getString('apoc_projetos'), 'kubejs:projeto_armas_t2;')
  })
  test('prédios limpos: um sorteio por prédio novo, stages acumulados, sem repetir', () => {
    let placar = 6, sorteios = 0
    const p = jogador()
    const sv = Object.assign(servidor(), { scoreboard: { getObjective: () => 1, hasPlayerScore: () => true, getOrCreatePlayerScore: () => ({ getScore: () => placar }) } })
    s.sorteio([0.5])
    s.progPredios(sv, p)
    assert.deepEqual(p.stages.lista(), ['predios_1', 'predios_5'])
    placar = 7; s.sorteio([0.1])
    s.progPredios(sv, p); s.progPredios(sv, p)
    assert.equal(p.recebeu.length, 1)
  })
  test('ciclo: dias, expedição e veículos', () => {
    const p = jogador({ x: 800, z: 700, vehicle: { type: 'civilian_aviation:bell47g' } })
    const sv = Object.assign(servidor({ dia: 14 }), { scoreboard: { getObjective: () => null } })
    s.progCiclo(sv, p)
    ;['dia_7', 'dia_8', 'dia_14', 'expedicao_1000', 'aviao', 'helicoptero'].forEach(k => assert.ok(p.stages.has(k), k))
    ;['dia_28', 'expedicao_2000', 'veiculo', 'lazaro_liberado'].forEach(k => assert.ok(!p.stages.has(k), k))
    const longe = jogador({ x: 9999, level: { dimension: 'minecraft:the_nether' }, vehicle: { type: 'car:car' }, stages: stages(['cap7_ok', 'cap8_ok']) })
    s.progCiclo(sv, longe)
    assert.deepEqual([longe.stages.has('expedicao_1000'), longe.stages.has('veiculo'), longe.stages.has('lazaro_liberado')], [false, true, true])
    assert.equal(sv.persistentData.getInt('apoc_cap_mundo'), 8)
  })
  test('progresso do mundo nunca desce', () => {
    const sv = servidor({ dados: { apoc_cap_mundo: 6 } })
    s.progMundoAtualiza(sv, jogador({ stages: stages(['cap2_ok']) }))
    assert.equal(sv.persistentData.getInt('apoc_cap_mundo'), 6)
  })
  test('progMorte: tier de elite dá os menores, boss dá Projeto', () => {
    const p = jogador(); s.sorteio([0])
    s.progMorte(mob('minecraft:zombie', { tier: 3 }), p)
    assert.deepEqual(p.stages.lista(), ['elite_t1', 'elite_t2', 'elite_t3'])
    const q = jogador()
    s.progMorte(mob('minecraft:zombie', { forge: { 'apoth.boss': true } }), q)
    assert.deepEqual(q.stages.lista(), ['apoth_afixado', 'apoth_boss', 'apoth_miniboss'])
    assert.equal(q.recebeu.length, 1)
  })
  test('painel de rádio: o colocado por jogador não conta e cada um conta uma vez', () => {
    const sv = servidor(), p = jogador()
    const ev = (x, mao) => ({ server: sv, player: p, hand: mao || 'MAIN_HAND', block: { dimension: 'minecraft:overworld', x, y: 1, z: 1 } })
    s.dispara('BlockEvents.placed', ev(9), 'radiotowers:radio_panel')
    ;[9, 1, 1, 2].forEach(x => s.dispara('BlockEvents.rightClicked', ev(x), 'radiotowers:radio_panel'))
    s.dispara('BlockEvents.rightClicked', ev(5, 'OFF_HAND'), 'radiotowers:radio_panel')
    assert.deepEqual(p.stages.lista(), ['torre_1'])
    const id = /PROG_TAREFA_TORRE = '([0-9A-F]{16})'/.exec(require('node:fs').readFileSync(require('node:path').join(__dirname, '../../pack/kubejs/server_scripts/progressao.js'), 'utf8'))[1]
    assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname, '../../pack/config/ftbquests/quests/chapters/catadores.snbt'), 'utf8'), new RegExp('id: "' + id + '"\\s+structure: "radiotowers:radiotower"'), 'a tarefa que o painel completa é a da torre')
    s.dispara('BlockEvents.rightClicked', ev(3), 'radiotowers:radio_panel')
    assert.deepEqual(p.stages.lista(), ['torre_1', 'torre_3'])
  })
})

describe('ambientacao.js', () => {
  test('noite de horda igual à de drops.js', () => {
    const a = carrega(['server_scripts/ambientacao.js', 'server_scripts/drops.js'])
    const h = (dia, hora) => a.ambNoiteDeHorda(servidor({ dia, hora }))
    assert.deepEqual([h(0, 18000), h(7, 17999), h(7, 18000), h(7, 23999), h(8, 18000), h(14, 20000)], [false, false, true, true, false, true])
  })
  test('a trombeta só toca quando a noite começa com o servidor ligado', () => {
    const a = carrega(['server_scripts/ambientacao.js'])
    const sv = servidor({ dia: 7, hora: 18000 })
    const toques = () => sv.comandos.filter(c => c.indexOf('raid.horn') >= 0).length
    a.ambAtualiza(sv, true); assert.equal(toques(), 0)
    sv.tempo = 8 * 24000; a.ambAtualiza(sv, false)
    sv.tempo = 14 * 24000 + 18000; a.ambAtualiza(sv, false); a.ambAtualiza(sv, false)
    assert.equal(toques(), 1)
  })
})
