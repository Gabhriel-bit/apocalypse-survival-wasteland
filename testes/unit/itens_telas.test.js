// Amuleto, revestimento das armas, upgrade do Iron Furnaces, spawners, reforçador, cobblegen e a lógica das telas.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, servidor, Tag, Lista, Pilha } = require('./ambiente')

describe('amuleto_alerta.js', () => {
  const s = carrega(['startup_scripts/amuleto_alerta.js'], { java: { 'java.util.UUID': { fromString: t => t } } })
  // No jogo as letras da chave nunca contaram (charCodeAt no Rhino): só o tamanho. Fazer cada gema ter o seu UUID muda o equilíbrio do amuleto,
  // e é uma decisão à parte. Os valores fixos estão em letras_no_rhino.test.js.
  test('amUuid é estável e válido, e só o tamanho da chave conta', () => {
    s.amCarregar()
    const u = s.amUuid('a/1')
    assert.match(u, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/)
    assert.equal(s.amUuid('a/1'), u)
    assert.equal(s.amUuid('b/2'), u)
    assert.notEqual(s.amUuid('b/22'), u)
  })
})

describe('armas_eventos.js', () => {
  const s = carrega(['startup_scripts/armas_eventos.js'], { java: { 'net.minecraft.nbt.ListTag': Lista, 'net.minecraft.nbt.StringTag': { valueOf: String } } })
  test('coatingLore escreve os tiros que restam e limpa no fim', () => {
    const g = new Pilha('g', 1, {})
    s.coatingLore(g, 'minecraft:strong_poison', 2)
    const l = () => g.tag.getCompound('display').getList('Lore').simples()
    const c = i => { const j = JSON.parse(l()[i]); return [j.translate, j.with[0].translate, j.with[0].extra[0], j.with[1]] }      // por chave: cada jogador lê no seu idioma
    assert.deepEqual(c(0), ['apocalypse.objetos.coated_rounds', 'item.minecraft.potion.effect.poison', ' II', '2'])
    s.coatingLore(g, 'minecraft:strong_poison', 1); assert.deepEqual(c(0), ['apocalypse.objetos.coated_round', 'item.minecraft.potion.effect.poison', ' II', '1'])
    s.coatingLore(g, 'minecraft:strong_poison', 0); assert.deepEqual(l(), [])
  })
})

describe('iron_furnaces_upgrade.js', () => {
  test('cada Upgrade sobe um degrau e nenhum volta', () => {
    const t = simples(carrega(['startup_scripts/iron_furnaces_upgrade.js']).IFU_TROCA)
    const ordem = ['furnace', 'copper_furnace', 'iron_furnace', 'silver_furnace', 'gold_furnace', 'diamond_furnace', 'emerald_furnace', 'crystal_furnace', 'obsidian_furnace', 'netherite_furnace']
    assert.equal(Object.keys(t).length, 13)
    Object.keys(t).forEach(k => assert.ok(ordem.indexOf(t[k][1]) > ordem.indexOf(t[k][0].split(':')[1]), k))
  })
})

describe('spawners_zumbi.js', () => {
  const s = carrega(['startup_scripts/spawners_zumbi.js'])
  test('spzEhZumbi', () => {
    ;['', 'minecraft:zombie', 'minecraft:husk', 'mutantszombies:crawler', 'minecraft:zombie_villager'].forEach(i => assert.equal(s.spzEhZumbi(i), true, i))
    ;['minecraft:skeleton', 'minecraft:cave_spider', 'minecraft:pillager'].forEach(i => assert.equal(s.spzEhZumbi(i), false, i))
  })
})

describe('securitycraft_reforcador.js', () => {
  test('só portas, alçapões, portões e grade', () => {
    const re = carrega(['startup_scripts/securitycraft_reforcador.js']).global.SC_REFORCO_PERMITIDO
    ;['minecraft:oak_door', 'minecraft:iron_trapdoor', 'x:y_fence_gate', 'minecraft:iron_bars'].forEach(i => assert.ok(re.test(i), i))
    ;['minecraft:stone', 'minecraft:oak_fence', 'minecraft:oak_door_x', 'x:iron_bars'].forEach(i => assert.ok(!re.test(i), i))
  })
})

describe('cobblegen.js', () => {
  test('chances válidas e nenhuma pedra em dois sedimentos', () => {
    const c = simples(carrega(['server_scripts/cobblegen.js']).CG_SEDIMENTOS), f = []
    Object.values(c).forEach(x => { f.push(...x.fontes); x.lavagem.forEach(l => assert.ok(l[1] >= 1 && l[2] > 0 && l[2] <= 1, l[0])) })
    assert.equal(new Set(f).size, f.length)
  })
})

describe('mob_senses_hud.js', () => {
  test('o painel começa logo abaixo do FPS em qualquer escala', () => {
    const s = carrega(['startup_scripts/mob_senses_hud.js'])
    const d = e => s.msDesceFps({ getWindow: () => ({ getGuiScale: () => e }) })
    assert.deepEqual([1, 2, 3, 4, 0].map(d), [17, 11, 9, 8, 17])
  })
})

describe('estatisticas.js (servidor)', () => {
  const s = carrega(['startup_scripts/estatisticas.js', 'server_scripts/estatisticas.js'], { globais: { DIF_ZUMBIS: {}, difBonusAtual: () => [0, 0, 0], tierAtual: () => 2 } })
  test('estTemp nas bordas', () => {
    assert.deepEqual([7.4, 7.5, 15, 25, 32.5].map(v => s.estTemp(v).split(' ')[1]), ['Freezing', 'Cold', 'Normal', 'Hot', 'Overheat'])
  })
  test('dias vivos: guarda o começo, estima para quem já jogava e zera na morte', () => {
    const st = { time_since_death: 0, deaths: 0 }
    s.roda('estCustom = (p, n) => p.st[n]')
    const p = { getUuid: () => 'u1', st }, sv = servidor({ dia: 10 })
    st.time_since_death = 5 * 24000
    assert.equal(s.estDiaInicio(sv, p), 0)
    const q = { getUuid: () => 'u2', st: { time_since_death: 2 * 24000, deaths: 3 } }
    assert.equal(s.estDiaInicio(sv, q), 8)
    s.dispara('EntityEvents.death', { entity: { getUuid: () => 'u1', level: { isClientSide: () => false } }, server: sv }, 'minecraft:player')
    assert.equal(s.estDiaInicio(sv, p), 10)
  })
  test('toda estatística da lista tem de onde sair', () => {
    s.global.ESTATISTICAS.GRUPOS.forEach(g => g.itens.forEach(i => assert.ok(i[2] === 'a' || i[4] || s.EST_CALC[i[0]], i[0])))
    const ids = simples(s.global.ESTATISTICAS.GRUPOS).flatMap(g => g.itens.map(i => i[0]))
    assert.equal(new Set(ids).size, ids.length)
  })
  test('responde no máximo a cada 5 ticks por jogador', () => {
    let n = 0
    const sv = servidor(), p = { getUuid: () => 'u9', sendData: () => { n++ } }
    s.roda('estCalcula = () => ({})')
    ;[100, 101, 104, 105, 111, 3].forEach(t => { sv.tick = t; s.dispara('NetworkEvents.dataReceived', { player: p, server: sv }) })
    assert.equal(n, 4)
  })
})

describe('estatisticas.js (cliente)', () => {
  const s = carrega(['startup_scripts/estatisticas.js', 'client_scripts/estatisticas.js'], { cliente: true, globais: { Client: { font: { width: t => String(t).length * 6 } } } })
  test('formatos', () => {
    assert.deepEqual([0.125, 12, 999.999, 1234.5, -5000].map(v => s.estNumero(v)), ['0.13', '12', '1000', '1,235', '-5,000'])
    assert.equal(s.estFormata('p', 12.34), '12.3%')
    assert.equal(s.estFormata('n', 12.34), '12.34')
  })
  test('estValor escolhe a cor pelo bônus e avisa quando falta dado', () => {
    s.ESTC.dados = { a: 5, a_b: 3, a_v: 5, z: 40, z_b: 10, z_v: 40, m_head: 50, bala: 'No gun' }
    assert.equal(s.estValor(['a', '', 'n'])[1], s.EST_COR.bom)
    assert.equal(s.estValor(['z', '', 'pi'])[1], s.EST_COR.ruim)
    assert.equal(s.estValor(['m_head', '', 'p'])[1], s.EST_COR.ruim)
    assert.deepEqual(simples(s.estValor(['bala', '', 't'])), ['No gun', s.EST_COR.fraco])
    assert.equal(s.estValor(['nada', '', 'n'])[0], '-')
  })
  test('estQuebra não corta palavra nem passa da largura', () => {
    const t = 'How much experience you get from kills and from breaking blocks in this world'
    const l = simples(s.estQuebra(t))
    assert.equal(l.join(' '), t)
    l.forEach(x => assert.ok(x.length * 6 <= 190))
  })
})

describe('o mundo não fica preso na memória pela tela de estatísticas', () => {
  test('o botão do inventário solta a tela quando ela fecha, e só a dela', () => {
    const s = carrega(['startup_scripts/estatisticas.js'], { cliente: true })
    const tela = {}
    Object.assign(s.EST_BOTAO, { tela, botao: {}, livro: {} })
    const fecha = t => s.estBotaoFecha({ getScreen: () => t })
    fecha({}); assert.equal(s.EST_BOTAO.tela, tela)
    fecha(tela)
    assert.deepEqual([s.EST_BOTAO.tela, s.EST_BOTAO.botao, s.EST_BOTAO.livro], [null, null, null])
    assert.ok(s.ouvintes['ForgeEvents.onEvent'].some(o => o.filtro === 'net.minecraftforge.client.event.ScreenEvent$Closing'))
  })
  test('a tela de estatísticas solta a lista ao sair do mundo', () => {
    const s = carrega(['startup_scripts/estatisticas.js', 'client_scripts/estatisticas.js'], { cliente: true })
    s.ESTC.lista = {}; s.ESTC.dados = {}
    s.dispara('ClientEvents.loggedOut', {})
    assert.equal(s.ESTC.lista, null)
    assert.equal(s.ESTC.dados, null)
  })
})

describe('torre_monitoramento.js (cliente)', () => {
  test('gira no máximo o passo e pelo lado curto', () => {
    const s = carrega(['startup_scripts/torre_monitoramento.js', 'client_scripts/torre_monitoramento.js'], { cliente: true })
    assert.equal(s.tmcGira(0, 90, 9), 9)
    assert.equal(s.tmcGira(175, -175, 9), 184)
    assert.equal(s.tmcLerpAng(170, -170, 0.5), 180)
  })
  test('não guarda o mundo do cliente depois de sair ou de trocar de dimensão', () => {
    const ouvintes = []
    class Ouvinte { constructor(nivel) { this.nivel = nivel; ouvintes.push(this) } setPos() {} }
    const Client = { level: { nome: 'mundo A' } }
    const s = carrega(['startup_scripts/torre_monitoramento.js', 'client_scripts/torre_monitoramento.js'], { cliente: true, globais: { Client },
      java: { 'net.minecraft.world.entity.decoration.ArmorStand': Ouvinte } })
    const m = { getPos: () => ({ getX: () => 5, getY: () => 64, getZ: () => 5 }) }
    const atira = () => { const t = s.tmcTorre(m); t.pilha[0] = { isEmpty: () => false }; s.tmcSom(t, 0, 5, 64, 5) }
    atira(); atira()
    assert.equal(ouvintes.length, 1)
    Client.level = { nome: 'nether' }
    atira()
    assert.equal(ouvintes[1].nivel, Client.level)
    s.tmcTorre(m).yaw[0] = 123
    s.dispara('ClientEvents.loggedOut', {})
    assert.deepEqual(Object.keys(s.TMC_EST.torres), [])
    assert.equal(s.TMC_EST.nivel, null)
    assert.notEqual(s.tmcTorre(m).yaw[0], 123)
    assert.deepEqual(s.log.error, [])
  })
})

describe('hud_dias_cliente.js', () => {
  test('só redesenha o fundo quando a largura muda', () => {
    const pintou = []
    let letra = 6
    const s = carrega(['client_scripts/hud_dias_cliente.js'], { cliente: true,
      java: { 'dev.latvian.mods.kubejs.client.painter.Painter': { INSTANCE: { paint: t => pintou.push(t.simples()) } } },
      globais: { Client: { font: { width: t => t.length * letra } } } })
    const dados = new Tag({ linhas: ['abc', 'abcdef'], largura: 36, escala: 1, margem: 4 })
    s.dispara('NetworkEvents.dataReceived', { data: dados })
    assert.equal(pintou.length, 0)
    letra = 7
    for (let i = 0; i < 40; i++) s.dispara('ClientEvents.tick', {})
    assert.equal(pintou.length, 1)
    assert.equal(pintou[0].apoc_hud_fundo.w, 41 + 8)
    s.global.CINTURON = true      // com o cinto o servidor não desenha o fundo: não há o que corrigir
    letra = 8
    for (let i = 0; i < 40; i++) s.dispara('ClientEvents.tick', {})
    s.dispara('NetworkEvents.dataReceived', { data: dados })
    assert.equal(pintou.length, 1)
  })
})
