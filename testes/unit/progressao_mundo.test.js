// Dificuldade por dia e zona, tier do mundo, HUD de dias, noite de horda e guarda das hordas.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, servidor, Tag, Optional } = require('./ambiente')

const perto = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, (msg || '') + ' ' + a + ' != ' + b)

describe('dificuldade.js', () => {
  const s = carrega(['server_scripts/dificuldade.js'])

  test('difBonus segue a tabela de docs/PROGRESSAO.md', () => {
    const tabela = [[0, 0, 0, 0], [9, 0, 0, 0], [10, 0.1, 0.05, 0.5], [150, 1.5, 0.75, 7.5], [159, 1.5, 0.75, 7.5],
      [160, 1.54, 0.77, 7.68], [400, 2.5, 1.25, 12], [5000, 2.5, 1.25, 12]]
    tabela.forEach(([dia, vida, dano, armadura]) => {
      const b = s.difBonus(dia)
      perto(b[0], vida, 'vida dia ' + dia); perto(b[1], dano, 'dano dia ' + dia); perto(b[2], armadura, 'armadura dia ' + dia)
    })
  })

  test('difBonus nunca diminui com os dias', () => {
    for (let d = 1; d < 450; d++) for (let i = 0; i < 3; i++) assert.ok(s.difBonus(d)[i] >= s.difBonus(d - 1)[i])
  })

  test('difPassos e difPassos2 têm teto', () => {
    assert.equal(s.difPassos(99999), 15)
    assert.equal(s.difPassos2(150), 0)
    assert.equal(s.difPassos2(99999), 25)
  })

  test('difDiaPiso usa o maior capítulo alcançado e difDiaEfetivo o maior dos dois dias', () => {
    const piso = cap => s.difDiaPiso(servidor({ dados: { apoc_cap_mundo: cap } }))
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(piso), [0, 0, 20, 40, 40, 80, 80, 130, 170, 200, 250])
    assert.equal(s.difDiaEfetivo(servidor({ dia: 5, dados: { apoc_cap_mundo: 5 } })), 80)
    assert.equal(s.difDiaEfetivo(servidor({ dia: 300, dados: { apoc_cap_mundo: 5 } })), 300)
  })

  test('difBonusAtual soma o NG+', () => {
    const b = s.difBonusAtual(servidor({ dia: 150, dados: { apoc_ng_plus: true } }))
    perto(b[0], 1.9); perto(b[1], 0.95); perto(b[2], 10.5)
  })

  test('difZona é um quadrado com limites 400, 1200 e 2500', () => {
    const nome = (x, z, dim) => s.difZona(dim || 'minecraft:overworld', x, z)[5].slice(0, 2)
    assert.equal(nome(399, -399), 'Z0')
    assert.equal(nome(400, 0), 'Z1')
    assert.equal(nome(0, -1199.9), 'Z1')
    assert.equal(nome(1200, 0), 'Z2')
    assert.equal(nome(-2500, 3), 'Z3')
    assert.equal(nome(0, 1e7), 'Z3')
    assert.equal(nome(0, 1300, 'lostcities:lostcity'), 'Z2')
    assert.equal(s.difZona('minecraft:the_nether', 0, 0)[5], 'fora das zonas')
  })

  test('difComZona multiplica vida e dano e não mexe na armadura', () => {
    const b = s.difComZona([1, 0.5, 3], s.DIF_ZONAS[3])
    perto(b[0], 2 * 1.35 - 1); perto(b[1], 1.5 * 1.2 - 1); assert.equal(b[2], 3)
    perto(s.difComZona([0, 0, 0], s.DIF_ZONAS[0])[0], -0.2)
  })

  test('difElite escolhe a linha do dia', () => {
    assert.deepEqual([0, 9, 10, 30, 60, 90, 120, 200, 300, 999].map(d => s.difElite(d)[1]), [0.01, 0.01, 0.04, 0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.3])
  })

  test('difSorteiaTier respeita os pesos', () => {
    const conta = [0, 0, 0, 0, 0]
    for (let i = 0; i < 100; i++) { s.sorteio([i / 100]); conta[s.difSorteiaTier([45, 30, 17, 8, 0]) - 1]++ }
    assert.deepEqual(conta, [45, 30, 17, 8, 0])
  })

  test('cada mob é escalado uma vez só e quem não é zumbi fica como está', () => {
    const chamadas = []
    const mob = tipo => ({
      type: tipo, persistentData: new Tag(), level: { isClientSide: () => false, dimension: 'minecraft:overworld' },
      server: servidor({ dia: 20 }), getX: () => 600, getZ: () => 0,
      modifyAttribute: (a, nome, v) => chamadas.push([nome, Math.round(v * 1000) / 1000]), setHealth: () => {}, getMaxHealth: () => 24
    })
    s.sorteio([0.99])
    const z = mob('minecraft:zombie')
    s.dispara('EntityEvents.spawned', { entity: z })
    s.dispara('EntityEvents.spawned', { entity: z })
    assert.deepEqual(chamadas, [['apoc_dif_vida', 0.2], ['apoc_dif_dano', 0.1], ['apoc_dif_armadura', 1]])
    assert.deepEqual(z.persistentData.simples(), { apoc_dif: true, apoc_dif_dia: 20, apoc_dif_zona: 'Z1 Subúrbio' })
    const vaca = mob('minecraft:cow')
    s.dispara('EntityEvents.spawned', { entity: vaca })
    assert.equal(chamadas.length, 3)
    assert.ok(vaca.persistentData.isEmpty())
  })
})

describe('tier_mundo.js', () => {
  const s = carrega(['server_scripts/tier_mundo.js'])

  test('tierDoDia muda nos dias 30, 90, 180 e 300', () => {
    assert.deepEqual([0, 29, 30, 89, 90, 179, 180, 299, 300, 5000].map(d => s.tierDoDia(d)), [1, 1, 2, 2, 3, 3, 4, 4, 5, 5])
  })

  test('tierDoProgresso muda nos capítulos 3, 5, 7 e 8', () => {
    const t = c => s.tierDoProgresso(servidor({ dados: { apoc_cap_mundo: c } }))
    assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(t), [1, 1, 1, 2, 2, 3, 3, 4, 5, 5, 5])
  })

  test('tierAtual é o maior dos dois e o NG+ vale 6', () => {
    assert.equal(s.tierAtual(servidor({ dia: 95, dados: { apoc_cap_mundo: 3 } })), 3)
    assert.equal(s.tierAtual(servidor({ dia: 1, dados: { apoc_cap_mundo: 7 } })), 4)
    assert.equal(s.tierAtual(servidor({ dia: 0, dados: { apoc_ng_plus: true } })), 6)
  })

  test('tierTexto e tierSorte cobrem os 6 tiers', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6].map(t => s.tierTexto(t)), ['1 Haven', '2 Frontier', '3 Ascent', '4 Summit', '5 Pinnacle', '6 Abyss'])
    assert.deepEqual([1, 2, 3, 4, 5, 6].map(t => s.tierSorte(t)), [0, 2, 4, 6, 8, 10])
  })

  test('tierAplica troca o modificador em vez de somar', () => {
    let mod = null
    let trocas = 0
    const inst = { getModifier: () => mod, removeModifier: () => { mod = null }, addTransientModifier: m => { mod = m; trocas++ } }
    const p = { getAttribute: () => inst }
    const Mod = function (u, n, v) { this.getAmount = () => v }
    const c = carrega(['server_scripts/tier_mundo.js'], { java: { 'net.minecraft.world.entity.ai.attributes.AttributeModifier': Mod } })
    c.tierAplica(p, 3); c.tierAplica(p, 3)
    assert.equal(mod.getAmount(), 4)
    assert.equal(trocas, 1)
    c.tierAplica(p, 5)
    assert.equal(mod.getAmount(), 8)
    c.tierAplica(p, 1)
    assert.equal(mod, null)
  })

  test('tierAtualiza anuncia só quando muda e com o mundo já conhecido', () => {
    const sv = servidor({ dia: 29 })
    s.tierAtualiza(sv, true)
    assert.equal(sv.falas.length, 0)
    sv.tempo = 30 * 24000
    s.tierAtualiza(sv, true); s.tierAtualiza(sv, true)
    assert.equal(sv.falas.length, 1)
    assert.match(sv.falas[0], /Tier 2 Frontier/)
    assert.equal(sv.persistentData.getInt('apoc_tier'), 2)
  })
})

describe('hud_dias.js', () => {
  const s = carrega(['server_scripts/dificuldade.js', 'server_scripts/tier_mundo.js', 'server_scripts/hud_dias.js'])

  test('nextHordeDay: hoje se for múltiplo de 7, senão o próximo', () => {
    assert.deepEqual([0, 1, 6, 7, 8, 13, 14].map(d => s.nextHordeDay(d)), [7, 7, 7, 7, 14, 14, 14])
  })

  test('hudLargura ignora as cores e soma 1 px por letra em negrito', () => {
    assert.equal(s.hudLargura('Day'), 18)
    assert.equal(s.hudLargura('§eDay §f7'), 18 + 4 + 6)
    assert.equal(s.hudLargura('§lDay'), 21)
    assert.equal(s.hudLargura('§lD§ray'), 19)
    assert.equal(s.hudLargura('§lD§cay'), 19)
    assert.equal(s.hudLargura(''), 0)
  })

  test('hudEfeitos conta uma fila para os bons e outra para os ruins, só com ícone', () => {
    const p = lista => ({ getActiveEffects: () => ({ iterator: () => { let i = 0; return { hasNext: () => i < lista.length, next: () => lista[i++] } } }) })
    const e = (bom, icone) => ({ showIcon: () => icone !== false, getEffect: () => ({ isBeneficial: () => bom }) })
    assert.equal(s.hudEfeitos(p([])), 0)
    assert.equal(s.hudEfeitos(p([e(true), e(true)])), 26)
    assert.equal(s.hudEfeitos(p([e(true), e(false)])), 52)
    assert.equal(s.hudEfeitos(p([e(false, false)])), 0)
  })

  test('hudLinhas mostra dia, horda, bônus e tier', () => {
    const c = carrega(['server_scripts/dificuldade.js', 'server_scripts/tier_mundo.js', 'server_scripts/hud_dias.js'],
      { java: { 'io.github.flemmli97.improvedmobs.difficulty.DifficultyData': { get: () => ({ getDifficulty: () => 12.34 }) } } })
    const r = c.hudLinhas(servidor({ dia: 14 }))
    assert.equal(r.day, 14)
    assert.deepEqual(simples(r.lines), ['§eDay §f14', '§4§lHORDE TONIGHT!', '§7Zombies: §f+10% health +5% damage', '§6Difficulty: §f12.3',
      '§dTier 1 Haven §7(luck +0)'])
    assert.equal(c.hudLinhas(servidor({ dia: 15 })).lines[1], '§cNext horde: §fday 21')
  })

  test('updateHud só redesenha quando algo muda', () => {
    const c = carrega(['server_scripts/dificuldade.js', 'server_scripts/tier_mundo.js', 'server_scripts/hud_dias.js'])
    let desenhos = 0
    const p = { getUuid: () => 'u1', paint: () => { desenhos++ }, sendData: () => {}, getActiveEffects: () => ({ iterator: () => ({ hasNext: () => false }) }) }
    const sv = servidor({ dia: 1, players: [p] })
    c.updateHud(sv)
    const primeiro = desenhos
    assert.ok(primeiro >= 2)
    c.updateHud(sv); c.updateHud(sv)
    assert.equal(desenhos, primeiro)
    sv.tempo += 24000
    c.updateHud(sv)
    assert.ok(desenhos > primeiro)
  })

  test('com o cinto o servidor não desenha o painel, nem quando um golpe muda os efeitos, e o rádio segue recebendo os dados', () => {
    const c = carrega(['server_scripts/dificuldade.js', 'server_scripts/tier_mundo.js', 'server_scripts/hud_dias.js'])
    const dados = [], ruim = { showIcon: () => true, getEffect: () => ({ isBeneficial: () => false }) }
    let efeitos = [], desenhos = 0
    const p = { getUuid: () => 'u1', paint: () => { desenhos++ }, sendData: (canal, d) => dados.push([canal, d.linhas.length]),
      getActiveEffects: () => { let i = 0; return { hasNext: () => i < efeitos.length, next: () => efeitos[i++], iterator() { return this } } } }
    const sv = servidor({ dia: 1, players: [p] })
    c.global.CINTURON = true
    c.ouvintes['PlayerEvents.loggedIn'].at(-1).fn({ server: sv, player: p })      // só o do painel
    c.updateHud(sv)
    const antes = dados.length
    assert.ok(antes >= 1 && dados.every(d => d[0] == 'apoc_hud' && d[1] > 3))
    efeitos = [ruim]; c.updateHud(sv); efeitos = []; c.updateHud(sv)
    assert.equal(dados.length, antes)
    sv.tempo += 24000
    c.updateHud(sv)
    assert.equal(dados.length, antes + 1)
    assert.equal(desenhos, 0)
  })
})

describe('drops.js', () => {
  const s = carrega(['server_scripts/drops.js'])
  s.global.torreEhFake = j => j === 'torre'
  const nivel = (dia, hora) => ({ getDayTime: () => dia * 24000 + hora, isClientSide: () => false })

  test('noiteDeHorda: dia múltiplo de 7, da tarde em diante', () => {
    assert.equal(s.noiteDeHorda(nivel(7, 11999)), false)
    assert.equal(s.noiteDeHorda(nivel(7, 12000)), true)
    assert.equal(s.noiteDeHorda(nivel(7, 23999)), true)
    assert.equal(s.noiteDeHorda(nivel(8, 13000)), false)
    assert.equal(s.noiteDeHorda(nivel(0, 18000)), false)
  })

  test('Núcleo Mutante: garantido nos grandes, 3% de zumbi comum só na horda, nada sem jogador', () => {
    const caiu = []
    const mata = (tipo, hora, jogador) => s.dispara('EntityEvents.death', {
      entity: { type: tipo, level: nivel(7, hora), block: { popItem: i => caiu.push([tipo, i.n]) } }, source: { player: jogador === undefined ? {} : jogador }
    })
    s.sorteio([0.99]); mata('mutantmonsters:mutant_zombie', 0)
    s.sorteio([0.5]); mata('mutantszombies:mutant_brute', 0)
    s.sorteio([0.02]); mata('minecraft:zombie', 0)
    assert.deepEqual(caiu, [['mutantmonsters:mutant_zombie', 1], ['mutantszombies:mutant_brute', 2]])
    mata('minecraft:zombie', 18000)
    assert.equal(caiu.length, 3)
    mata('mutantmonsters:mutant_zombie', 0, null)
    assert.equal(caiu.length, 3)
    mata('mutantmonsters:mutant_zombie', 0, 'torre')
    assert.equal(caiu.length, 3, 'o que a torre mata não dá Núcleo')
  })
})

describe('hordas_guarda.js', () => {
  const monta = () => {
    const chave = {}, Persegue = class {}
    const s = carrega(['server_scripts/hordas_guarda.js'], { java: { 'net.smileycorp.hordes.common.capability.HordesCapabilities': { HORDESPAWN: chave }, 'net.smileycorp.hordes.common.ai.HordeTrackPlayerGoal': Persegue } })
    const mob = dono => {
      const cap = { d: dono, getPlayerUUID: () => cap.d, setPlayerUUID: v => { cap.d = v } }
      const m = { cap, tarefas: [new Persegue(), 'anda', new Persegue()], isLiving: () => true, isPlayer: () => false, level: { isClientSide: () => false }, getCapability: () => new Optional(dono === null ? undefined : cap) }
      m.goalSelector = { getAvailableGoals: () => m.tarefas.map(g => ({ getGoal: () => g })), removeGoal: g => { m.tarefas = m.tarefas.filter(x => x !== g) } }
      return m
    }
    const jogador = id => ({ username: id, getProfile: () => ({ getId: () => id }) })
    return { s, mob, jogador }
  }

  test('ao nascer, solta só o mob de horda com dono fora do servidor', () => {
    const { s, mob, jogador } = monta()
    const server = { players: [jogador('a')] }
    const nasce = e => { s.dispara('EntityEvents.spawned', { entity: e, server }); return e }
    assert.equal(nasce(mob('a')).cap.d, 'a')
    assert.equal(nasce(mob('b')).cap.d, '')
    assert.equal(nasce(mob('')).cap.d, '')
    nasce(mob(null))
    assert.deepEqual(s.log.error, [])
  })

  test('quando o jogador sai, solta só os mobs dele', () => {
    const { s, mob, jogador } = monta()
    const meus = [mob('a'), mob('b'), mob('a')]
    s.dispara('PlayerEvents.loggedOut', { player: jogador('a'), server: { players: [], getAllLevels: () => [{ getEntities: () => meus }] } })
    assert.deepEqual(meus.map(m => m.cap.d), ['', 'b', ''])
    assert.deepEqual(meus.map(m => m.tarefas.length), [1, 3, 1], 'só os dele param de persegui-lo, e guardam as outras tarefas')
    assert.match(s.log.info[0], /2 mobs/)
  })
})
