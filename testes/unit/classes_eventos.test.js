// Classes do jogador, a parte que reage ao mundo: minério extra, dobro de drops, item extra no baú, XP em fração,
// queda, alvo e barulho. A escolha, os atributos e o depósito ficam em classes.test.js.
const { test, describe } = require('node:test')
const assert = require('node:assert/strict')
const { carrega, simples, servidor, Tag, Lista, Pilha, Caixa } = require('./ambiente')

const ruido = { gun: {}, padrao: { alto: 100, baixo: 20 }, fila: [] }
const Ruido = {
  settings: () => ({
    setGunRange: (k, v) => { ruido.gun[k + '|alto'] = v }, setGunSilencedRange: (k, v) => { ruido.gun[k + '|baixo'] = v },
    gunRangeFor: (k, mudo) => { const v = ruido.gun[k + (mudo ? '|baixo' : '|alto')]; return v == null ? ruido.padrao[mudo ? 'baixo' : 'alto'] : v }
  }),
  coalescer: () => ({
    drainWorld: w => { const l = ruido.fila.filter(n => n.w === w); ruido.fila = ruido.fila.filter(n => n.w !== w); return { size: () => l.length, get: i => l[i] } },
    record: (w, kind, id, x, y, z, alcance, dono) => ruido.fila.push(som(w, id, alcance, dono))
  })
}
const som = (w, id, alcance, dono) => ({ w, id, alcance, dono, world: () => w, kind: () => 'k', eventId: () => id, x: () => 0, y: () => 0, z: () => 0, range: () => alcance, sourcePlayerId: () => dono })
class BauLootr { constructor(id, tabela) { this.id = id; this.tabela = tabela } getTileId() { return this.id } getTable() { return this.tabela } }
const abertos = new Set()
let sorteado = []
class Params { withParameter() { return this } withLuck() { return this } create() { return this } }
const sede = { v: 0, getThirstExhaustion: () => sede.v, setExhaustion: v => { sede.v = v } }

const s = carrega(['startup_scripts/classes.js', 'server_scripts/dificuldade.js', 'server_scripts/loot_armas.js', 'server_scripts/classes.js'], { java: {
  'com.kasper.mobsenses.MobSenses': Ruido,
  'com.kasper.mobsenses.b.forge_1_20_1.server.ServerHearing': { itemId: a => a.id, itemTagSummary: a => a.modelo || '' },
  'noobanidus.mods.lootr.api.blockentity.ILootBlockEntity': BauLootr,
  'noobanidus.mods.lootr.data.DataStorage': { isScored: (u, id) => abertos.has(u + id) },
  'net.minecraft.world.level.storage.loot.LootParams$Builder': Params,
  'sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil': { getThirstCapability: () => sede },
  // o dano de bala do gunsmithlib: o que as gemas somam entra na base e o conjunto se multiplica
  'mod.chloeprime.gunsmithlib.common.util.GsHelper': { getAttributeValueWithBase: (p, a, base) => (base + p.gema) * p.gemaVezes, getBuffCoefficient: () => 2 },
  'net.minecraftforge.registries.ForgeRegistries': { ATTRIBUTES: { getValue: r => r } }
} })
const C = s.global.CLASSES
const nivel = { isClientSide: () => false, getDimension: () => 'minecraft:overworld' }
let conta = 0
function jogador(classe, extras) {
  const uuid = 'e' + (++conta), falas = [], dado = []
  const srv = servidor()
  srv.agenda = []; srv.scheduleInTicks = (n, f) => srv.agenda.push(f)
  srv.getLootData = () => ({ getLootTable: () => ({ getRandomItems: () => { const l = sorteado.shift() || []; return { size: () => l.length, get: i => l[i] } } }) })
  const p = { uuid, getUuid: () => uuid, isPlayer: () => true, isCreative: () => false, level: nivel, server: srv, falas, dado, mao: Pilha.EMPTY,
    getX: () => 0, getY: () => 0, getZ: () => 0, getLuck: () => 0, getMainHandItem: () => p.mao, give: i => dado.push(i.id), setStatusMessage: t => falas.push(String(t)) }
  s.global.CLS_MEM[uuid] = { classe, extras: Object.fromEntries((extras || []).map(e => [e, true])) }
  return p
}

describe('Ex-Con e Brawler: o bônus é do corpo a corpo, não das balas', () => {
  // o dano como o gunsmithlib o deixa: ataque (poção de força, classe) e depois dano de bala, com o coeficiente da arma
  const tiro = (p, classe, forca, bala) => {
    const e = { v: ((20 / 2 + forca) * classe + p.gema) * p.gemaVezes * 2, getBullet: () => bala, getGunId: () => 'x', getBaseAmount: () => e.v, setBaseAmount: v => { e.v = v } }
    s.global.clsBala(e, p)
    return e.v
  }
  const bala = { isLiving: () => false }
  const atira = (classe, extras, bonus, o) => { o = Object.assign({ gema: 0, gemaVezes: 1, forca: 0 }, o); return tiro(Object.assign(jogador(classe, extras), o), bonus, o.forca, o.bala === undefined ? bala : o.bala) }
  const perto = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, m + ': ' + a + ', devia ser ' + b)
  test('a bala fica como a de quem não tem a classe, com poção de força e com gemas que somam ou multiplicam', () => {
    ;[{}, { forca: 3 }, { gema: 4 }, { gemaVezes: 1.5 }, { forca: 3, gema: 4, gemaVezes: 1.5 }].forEach(o => {
      const sem = atira('athlete', [], 1, o)
      perto(atira('ex_con', [], 1.2, o), sem, 'Ex-Con ' + JSON.stringify(o))
      perto(atira('athlete', ['brawler'], 1.15, o), sem, 'Brawler ' + JSON.stringify(o))
      perto(atira('ex_con', ['brawler'], 1.2 * 1.15, o), sem, 'os dois ' + JSON.stringify(o))
    })
  })
  test('a coronhada continua com o bônus', () => { perto(atira('ex_con', [], 1.2, { bala: { isLiving: () => true } }), 24, 'sem bala') })
  test('quem não é jogador, ou ainda não tem dados, não muda nada', () => {
    const e = { getBullet: () => bala, setBaseAmount: () => assert.fail('mexeu') }
    s.global.clsBala(e, { isPlayer: () => false, level: nivel }); s.global.clsBala(e, { isPlayer: () => true, level: nivel, getUuid: () => 'ninguém' })
  })
})

describe('minerador', () => {
  const bloco = (id, drops, o) => Object.assign({ id, hasTag: t => t === 'forge:ores' && /ore/.test(id), getBlockState: () => 0, getDrops: () => drops && new Lista2(drops), getX: () => 1, getY: () => 2, getZ: () => 3 }, o)
  class Lista2 { constructor(l) { this.l = l } size() { return this.l.length } get(i) { return this.l[i] } }
  const mineiro = () => Object.assign(jogador('miner'), { hasCorrectToolForDrops: () => true })
  const cru = new Pilha('minecraft:raw_iron', 5)

  test('clsMinerio dá 1 do material e nunca o próprio minério', () => {
    const p = mineiro(), f = b => s.clsMinerio(p, b)
    const r = f(bloco('minecraft:iron_ore', [Pilha.EMPTY, cru]))
    assert.deepEqual([r.id, r.n, cru.n], ['minecraft:raw_iron', 1, 5])
    assert.equal(f(bloco('minecraft:iron_ore', [new Pilha('minecraft:iron_ore', 1)])), null)          // toque de seda
    assert.equal(f(bloco('minecraft:deepslate_iron_ore', [new Pilha('minecraft:iron_ore', 1)])), null)
    assert.equal(f(bloco('minecraft:stone', [cru])), null)
    assert.equal(f(bloco('minecraft:iron_ore', null)), null)
    p.hasCorrectToolForDrops = () => false; assert.equal(f(bloco('minecraft:iron_ore', [cru])), null)
    p.hasCorrectToolForDrops = () => true; p.isCreative = () => true; assert.equal(f(bloco('minecraft:iron_ore', [cru])), null)
  })
  test('só cai se o sorteio saiu e o bloco sumiu mesmo no tick seguinte', () => {
    const quebra = (p, sorte, depois) => {
      const chao = []
      s.sorteio([sorte])
      s.dispara('BlockEvents.broken', { player: p, block: bloco('minecraft:iron_ore', [cru]), server: p.server,
        level: { isClientSide: () => false, getBlock: () => ({ id: depois, popItem: i => chao.push([i.id, i.n]) }) } })
      p.server.agenda.splice(0).forEach(f => f())
      return chao
    }
    assert.deepEqual(quebra(mineiro(), 0.099, 'minecraft:air'), [['minecraft:raw_iron', 1]])
    assert.deepEqual(quebra(mineiro(), 0.10, 'minecraft:air'), [])
    assert.deepEqual(quebra(mineiro(), 0, 'minecraft:iron_ore'), [])       // outro mod cancelou a quebra
    assert.deepEqual(quebra(Object.assign(mineiro(), { uuid: 0, getUuid: () => 'ninguém' }), 0, 'minecraft:air'), [])
  })
})

describe('sucateiro', () => {
  const zumbi = (o) => { const nada = () => Pilha.EMPTY; return Object.assign({ type: 'minecraft:zombie', level: nivel, nbt: new Tag(), getId: () => 7, getMainHandItem: nada, getOffhandItem: nada, getHeadArmorItem: nada, getChestArmorItem: nada, getLegsArmorItem: nada, getFeetArmorItem: nada }, o) }

  test('clsPodeDobrar: zumbi comum sim; chefe, corpo de jogador, boss do Apotheosis e outros mobs não', () => {
    const f = o => s.clsPodeDobrar(zumbi(o))
    assert.equal(f(), true)
    ;['rottencreatures:immortal', 'mutantmonsters:mutant_zombie', 'hordes:zombie_player', 'minecraft:cow'].forEach(type => assert.equal(f({ type }), false, type))
    assert.equal(f({ nbt: new Tag({ ForgeData: { 'apoth.boss': 1 } }) }), false)
    assert.equal(f({ nbt: new Tag({ ForgeData: { 'apoth.miniboss': 1 } }) }), false)
    assert.equal(f({ nbt: new Tag({ ForgeData: { outro: 1 } }) }), true)
  })
  test('a morte sorteia, os drops dobram uma vez, e o que ele segurava ou não empilha fica de fora', () => {
    const chao = [], p = jogador('scavenger')
    const z = zumbi({ getMainHandItem: () => new Pilha('minecraft:iron_ingot', 1), block: { popItem: i => chao.push([i.id, i.n]) } })
    const morre = sorte => { s.sorteio([sorte]); s.ouvintes['EntityEvents.death'].slice(-1)[0].fn({ entity: z, source: { player: p } }) }   // só o de classes.js
    const cai = mob => s.dispara('ForgeEvents.onEvent', { getEntity: () => mob, getDrops: () => ['minecraft:rotten_flesh', 'minecraft:iron_ingot', 'minecraft:bow'].map((id, i) => ({ getItem: () => new Pilha(id, i + 1, null, { max: id === 'minecraft:bow' ? 1 : 64 }) })) }, 'net.minecraftforge.event.entity.living.LivingDropsEvent')
    morre(0.10); assert.equal(s.clsDobra(z), false); cai(z); assert.deepEqual(chao, [])
    morre(0.09); assert.equal(s.clsDobra(z), true); assert.equal(s.clsDobra(zumbi({ getId: () => 8 })), false)
    cai(zumbi({ getId: () => 8 })); assert.deepEqual(chao, [])
    cai(z); cai(z)
    assert.deepEqual(chao, [['minecraft:rotten_flesh', 1]])
  })

  const bau = (p, be, nbt) => s.dispara('BlockEvents.rightClicked', { player: p, level: nivel, block: { getEntity: () => be, getEntityData: () => nbt } })
  const abre = (p, caixa, sorte) => { s.sorteio([sorte, 0]); s.dispara('PlayerEvents.inventoryOpened', { player: p, getInventoryContainer: () => ({ getSlot: () => ({ container: caixa }) }) }) }
  const ouro = () => [[Pilha.EMPTY], [new Pilha('minecraft:gold_ingot', 9)]]      // a primeira rolagem sai vazia

  test('baú novo: 20% de um item da mesma tabela, uma vez, no tick de abrir', () => {
    const p = jogador('scavenger'), caixa = new Caixa(27)
    bau(p, new BauLootr('A', 'x:tabela')); sorteado = ouro(); abre(p, caixa, 0.19)
    assert.deepEqual([caixa.s[0].id, caixa.total()], ['minecraft:gold_ingot', 1])
    sorteado = ouro(); abre(p, caixa, 0); assert.equal(caixa.total(), 1)                       // sem clicar de novo não há outro
    bau(p, new BauLootr('B', 'x:tabela')); sorteado = ouro(); abre(p, caixa, 0.20); assert.equal(caixa.total(), 1)
    bau(p, new BauLootr('C', 'x:tabela')); p.server.tick += 2; abre(p, caixa, 0); assert.equal(caixa.total(), 1)
    abertos.add(p.uuid + 'D'); bau(p, new BauLootr('D', 'x:tabela')); abre(p, caixa, 0); assert.equal(caixa.total(), 1)
    assert.equal(p.falas.length, 1)
  })
  test('baú comum só conta com tabela; cheio, o item vai para o jogador; outra classe não ganha nada', () => {
    const p = jogador('scavenger'), cheia = new Caixa(2, [new Pilha('a:a', 1), new Pilha('a:b', 1)])
    bau(p, {}, new Tag()); bau(p, null); assert.equal(s.CLS.bau[p.uuid], undefined)
    bau(p, {}, new Tag({ LootTable: '' })); assert.equal(s.CLS.bau[p.uuid], undefined)
    bau(p, {}, new Tag({ LootTable: 'x:t' })); sorteado = ouro(); abre(p, cheia, 0)
    assert.deepEqual([p.dado, cheia.total()], [['minecraft:gold_ingot'], 2])
    const m = jogador('miner'); bau(m, new BauLootr('Z', 'x:t')); assert.equal(s.CLS.bau[m.uuid], undefined)
  })
  test('uma tabela que só sai vazia não trava nem entrega nada', () => {
    const p = jogador('scavenger'); sorteado = []
    assert.equal(s.clsRolaTabela(p, 'x:t'), null)
  })
  test('XP: a fração cortada vira ponto e no total dá exatamente +10%', () => {
    const p = Object.assign(jogador('scavenger'), { getAttributeValue: () => 1.1 })
    let total = 0
    for (let i = 0; i < 100; i++) {
      let caiu = 7
      s.dispara('ForgeEvents.onEvent', { getAttackingPlayer: () => p, getDroppedExperience: () => caiu, getOriginalExperience: () => 7, setDroppedExperience: v => { caiu = v } }, 'net.minecraftforge.event.entity.living.LivingExperienceDropEvent')
      total += caiu
    }
    assert.equal(total, 770)
  })
})

describe('outros bônus', () => {
  test('atleta leva metade da queda, os outros não', () => {
    const queda = p => { let m = 1; s.dispara('ForgeEvents.onEvent', { getEntity: () => p, getDamageMultiplier: () => m, setDamageMultiplier: v => { m = v } }, 'net.minecraftforge.event.entity.living.LivingFallEvent'); return m }
    assert.deepEqual([queda(jogador('athlete')), queda(jogador('miner')), queda({ isPlayer: () => false })], [0.5, 1, 1])
  })
  test('quem escolhe a classe não vira alvo', () => {
    const alvo = p => { let c = false; s.dispara('ForgeEvents.onEvent', { getNewTarget: () => p, setCanceled: v => { c = v } }, 'net.minecraftforge.event.entity.living.LivingChangeTargetEvent'); return c }
    const p = jogador('miner'); assert.equal(alvo(p), false)
    s.global.clsMem(p).pendente = true; assert.equal(alvo(p), true)
    assert.equal(alvo(null), false)
  })
  test('Light Eater e Camel descontam do jogador o que clsEconomia mandou', () => {
    const p = jogador('miner'), m = {}, comida = { v: 0, getExhaustionLevel: () => comida.v, setExhaustion: v => { comida.v = v } }
    p.getFoodData = () => comida; sede.v = 0
    s.clsFome(p, m); s.clsSede(p, m, C.SEDE); comida.v = 1; sede.v = 2; s.clsFome(p, m); s.clsSede(p, m, C.SEDE)
    assert.ok(Math.abs(comida.v - 0.8) < 1e-9 && Math.abs(sede.v - 1.6) < 1e-9, comida.v + ' ' + sede.v)
  })
  test('Quiet Steps baixa só os barulhos do dono e não mexe em outro mundo', () => {
    const p = jogador('miner', ['quiet_steps'])
    ruido.fila = [som('minecraft:overworld', 1, 10, p.uuid), som('minecraft:overworld', 2, 10, 'outro'), som('minecraft:overworld', 3, 10, null), som('minecraft:the_nether', 4, 10, p.uuid)]
    s.clsRuido(p, {})
    assert.deepEqual(Object.fromEntries(ruido.fila.map(n => [n.id, n.alcance])), { 1: 8, 2: 10, 3: 10, 4: 10 })
  })
  test('tiro: a arma fica 20% mais baixa por 3 ticks, sem acumular com dois jogadores, e volta ao normal', () => {
    const a = jogador('miner', ['quiet_steps']), b = jogador('miner', ['quiet_steps']), arma = new Pilha('tacz:modern_kinetic_gun', 1, null, {})
    ruido.gun = {}
    ;[a, b].forEach(p => { p.mao = arma; s.dispara('ForgeEvents.onEvent', { getShooter: () => p }, 'com.tacz.guns.api.event.common.GunFireEvent') })
    const visto = []
    for (let t = 1; t <= 5; t++) { [a, b].forEach(p => { p.server.tick = t; s.dispara('PlayerEvents.tick', { player: p }) }); visto.push([Ruido.settings().gunRangeFor('tacz:modern_kinetic_gun ', false), Ruido.settings().gunRangeFor('tacz:modern_kinetic_gun ', true)]) }
    assert.deepEqual(visto, [[80, 16], [80, 16], [80, 16], [100, 20], [100, 20]])
  })
  test('nada disso deixou erro no registro', () => assert.deepEqual(s.log.error, []))
})
