// Tela de estatísticas, lado do servidor: cada valor que o jogador lê, e que a falha de um não derruba os outros.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, servidor, Tag, Pilha } = require('./ambiente')

// o registro do vanilla compara o ResourceLocation por identidade: só o objeto devolvido pelo registro serve
class RL { constructor(a, b) { this.id = b === undefined ? a : a + ':' + b } }
const doRegistro = {}
const lso = { sede: 13, sedeSat: 2.5, temp: 20, alvo: 33, molhado: 100, corpo: {} }
const s = carrega(['startup_scripts/estatisticas.js', 'server_scripts/dificuldade.js', 'server_scripts/tier_mundo.js', 'server_scripts/estatisticas.js'], { java: {
  'net.minecraft.resources.ResourceLocation': RL,
  'net.minecraft.core.registries.BuiltInRegistries': { CUSTOM_STAT: { get: r => (doRegistro[r.id] = doRegistro[r.id] || { id: r.id }) } },
  'net.minecraft.stats.Stats': { CUSTOM: { get: r => { assert.ok(doRegistro[r.id] === r, 'não é o objeto do registro: ' + r.id); return r.id } } },
  'net.minecraftforge.registries.ForgeRegistries': {
    ATTRIBUTES: { getValue: r => (/inexistente/.test(r.id) ? null : r.id) },
    ENTITY_TYPES: { containsKey: r => r.id !== 'minecraft:husk', getValue: r => r.id }
  },
  'dev.shadowsoffire.attributeslib.api.ALCombatRules': { getArmorDamageReduction: (dano, armadura) => 10 / (10 + armadura) },
  'sfiomn.legendarysurvivaloverhaul.api.bodydamage.BodyPartEnum': { get: n => n },
  'sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil': {
    getThirstCapability: () => ({ getHydrationLevel: () => lso.sede, getSaturationLevel: () => lso.sedeSat }),
    getTempCapability: () => ({ getTemperatureLevel: () => lso.temp, getTargetTemperatureLevel: () => lso.alvo }),
    getWetnessCapability: () => ({ getWetness: () => lso.molhado }),
    getBodyDamageCapability: () => ({ getBodyPartHealthRatio: p => (p in lso.corpo ? lso.corpo[p] : 1) })
  }
} })

let conta = 0
function jogador(o) {
  o = Object.assign({ attrs: {}, stats: {}, mortos: {}, mao: 'minecraft:air' }, o)
  const uuid = 's' + (++conta), envios = []
  return { envios, getUuid: () => uuid, experienceLevel: 7, getHealth: () => 15.26, getMaxHealth: () => 24, getAbsorptionAmount: () => 4,
    getFoodData: () => ({ getFoodLevel: () => 18, getSaturationLevel: () => 3.5 }), getMainHandItem: () => new Pilha(o.mao, 1),
    getStats: () => ({ get: id => o.stats[id.replace('minecraft:', '')] || 0, getKilled: t => o.mortos[t] || 0 }),
    getAttribute: id => { const v = o.attrs[id]; return v === undefined ? { getValue: () => 1, getBaseValue: () => 1 } : v === null ? null : { getValue: () => v[0], getBaseValue: () => v[1] } },
    sendData: (canal, d) => envios.push([canal, simples(d)]) }
}
const calcula = (o, srv) => simples(s.estCalcula(jogador(o), srv || servidor({ dia: 12 })))

describe('valores', () => {
  test('todo item da tela tem valor, menos os que só o cliente sabe', () => {
    const r = calcula({ mao: 'tacz:modern_kinetic_gun' })
    simples(s.global.ESTATISTICAS.GRUPOS).flatMap(g => g.itens).forEach(it => assert.equal(it[0] in r, it[2] !== 'a', it[0]))
    assert.deepEqual(s.log.error, [])
  })
  test('barras e temperatura', () => {
    const r = calcula()
    assert.deepEqual([r.vida, r.fome, r.sede, r.temp, r.temp_alvo, r.molhado, r.nivel, r.absorcao], ['15.3 / 24', '18 / 20', '13 / 20', '20°C Normal', '33°C Overheat', 25, 7, 4])
  })
  test('sem arma na mão não mostra número de arma; com arma multiplica e arredonda', () => {
    const attrs = { 'gunsmithlib:bullet_damage': [12.34, 0], 'gunsmithlib:headshot_multiplier': [1.5, 1], 'gunsmithlib:rpm': [600, 0] }
    const r = calcula({ attrs }), a = calcula({ attrs, mao: 'tacz:modern_kinetic_gun' })
    assert.deepEqual([r.bala, r.cabeca, r.rpm, 'bala_b' in r], ['No gun', 'No gun', 'No gun', false])
    assert.deepEqual([a.bala, a.cabeca, a.rpm], ['12.3', '150%', '600 RPM'])
  })
  test('o valor base só vai quando é diferente do atual', () => {
    const r = calcula({ attrs: { 'minecraft:generic.attack_damage': [9, 1], 'attributeslib:crit_chance': [0.05, 0.05] } })
    assert.deepEqual([r.dano, r.dano_b, r.dano_v, r.critico, 'critico_b' in r], [9, 1, 9, 5, false])
  })
  test('redução da armadura: 0 sem armadura', () => {
    const f = a => calcula({ attrs: { 'minecraft:generic.armor': [a, 0] } }).reducao
    assert.deepEqual([f(0), f(10)], [0, 50])
  })
  test('distância soma todos os meios e troca de metro para quilômetro; tempo troca de minuto para hora', () => {
    const f = stats => { const r = calcula({ stats }); return [r.distancia, r.tempo] }
    assert.deepEqual(f({ walk_one_cm: 50000, strider_one_cm: 49900, play_time: 1200 * 59 }), ['999 m', '59 min'])
    assert.deepEqual(f({ walk_one_cm: 100000, sprint_one_cm: 25000, play_time: 1200 * 125 }), ['1.3 km', '2h 5min'])
  })
  test('zumbis: soma as espécies conhecidas e ignora outros mobs e os que não existem no registro', () => {
    const r = calcula({ mortos: { 'minecraft:zombie': 5, 'mutantmonsters:mutant_zombie': 2, 'minecraft:cow': 9, 'minecraft:husk': 100 }, stats: { mob_kills: 16, deaths: 3, damage_dealt: 1234 } })
    assert.deepEqual([r.zumbis, r.mobs, r.mortes, r.dano_causado], [7, 16, 3, 123])
  })
  test('corpo: saúde e resistência de cada membro; pernas e pés dividem o atributo', () => {
    lso.corpo = { left_foot: 0.25 }
    const a = 'legendarysurvivaloverhaul:', r = calcula({ attrs: { [a + 'body_resistance']: [0.1, 0], [a + 'feet_resistance']: [0.2, 0], [a + 'head_resistance']: [0, 0] } })
    assert.deepEqual([r.m_left_foot, r.m_head, Math.round(r.m_left_foot_r), Math.round(r.m_right_foot_r), Math.round(r.m_head_r)], [25, 100, 30, 30, 10])
    lso.corpo = {}
  })
  test('dias: a morte recomeça a conta e o mundo segue', () => {
    const srv = servidor({ dia: 12 }), p = jogador()
    const dias = () => { const r = s.estCalcula(p, srv); return [r.dias_vivo, r.dia] }
    assert.deepEqual(dias(), [0, 12])
    srv.tempo += 3 * 24000; assert.deepEqual(dias(), [3, 15])
    s.dispara('EntityEvents.death', { server: srv, entity: Object.assign(p, { level: { isClientSide: () => false } }) }, 'minecraft:player')
    assert.deepEqual(dias(), [0, 15])
    srv.tempo = 0; assert.deepEqual(dias(), [0, 0])      // /time set para trás não mostra dias negativos
  })
})

describe('falhas e ritmo', () => {
  test('um mod quebrado some só com o próprio valor, e o erro sai uma vez no registro', () => {
    const antes = lso.corpo; Object.defineProperty(lso, 'sede', { get() { throw new Error('mod mudou') }, configurable: true })
    const r = calcula(), n = s.log.error.length; calcula()
    assert.deepEqual(['sede' in r, r.fome, s.log.error.length], [false, '18 / 20', n])
    assert.ok(s.log.error.some(e => /sede.*mod mudou/.test(e)))
    Object.defineProperty(lso, 'sede', { value: 13, writable: true, configurable: true }); lso.corpo = antes
    assert.equal('perfura' in calcula({ attrs: { 'attributeslib:armor_pierce': null } }), false)
  })
  test('responde só a quem pediu, no máximo uma vez a cada 5 ticks, e volta a responder se o relógio recomeça', () => {
    const p = jogador(), q = jogador(), srv = servidor({ dia: 1 })
    const pede = (quem, t) => { srv.tick = t; s.dispara('NetworkEvents.dataReceived', { player: quem, server: srv }, 'apoc_stats') }
    ;[100, 102, 104, 105, 3].forEach(t => pede(p, t))
    assert.equal(p.envios.length, 3)
    pede(q, 4); assert.deepEqual([q.envios.length, q.envios[0][0], q.envios[0][1].dia], [1, 'apoc_stats', 1])
  })
})
