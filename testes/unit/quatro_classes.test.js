// Ex-Con, Carpenter, Electrician e Diner Cook: cada bônus com a classe e sem ela, e os números iguais aos da ficha do ônibus.
// No jogo de verdade: testes/integracao/.../zz_int_6a_quatro_classes.js.      node --test testes/unit/quatro_classes.test.js
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path')
const { carrega, simples, servidor, Tag, Pilha, RAIZ } = require('./ambiente')

const QUATRO = ['ex_con', 'carpenter', 'electrician', 'diner_cook']
const sede = { v: 0, getThirstExhaustion: () => sede.v, setExhaustion: v => { sede.v = v } }
class Mod { constructor(uuid, nome, quanto, op) { Object.assign(this, { uuid, nome, quanto, op }) } getAmount() { return this.quanto } }
class Ferramenta {}
const etiqueta = k => ({ k, toString: () => k, equals: o => !!o && o.k === k })
const s = carrega(['startup_scripts/classes.js', 'startup_scripts/classes_tela.js', 'server_scripts/classes.js'], { globais: { Item: { of: (id, n) => Object.assign(new Pilha(id, n), { withNBT(t) { this.dados = t; return this } }) } }, java: {
  'sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil': { getThirstCapability: () => sede }, 'net.minecraft.world.item.TieredItem': Ferramenta,
  'net.minecraft.world.entity.ai.attributes.AttributeModifier': Mod, 'net.minecraft.world.entity.ai.attributes.AttributeModifier$Operation': { ADDITION: '+', MULTIPLY_TOTAL: '*' },
  'net.minecraft.resources.ResourceLocation': class { constructor(id) { this.id = id } }, 'java.util.UUID': { fromString: t => t },
  'net.minecraftforge.registries.ForgeRegistries': { ATTRIBUTES: { getValue: r => r.id } }, 'net.minecraft.core.registries.Registries': { BLOCK: 'bloco', DAMAGE_TYPE: 'dano' },
  'net.minecraft.tags.TagKey': { create: (reg, rl) => etiqueta(reg + '#' + rl.id) } } })
s.roda('clsJ().Gasta = [Java.loadClass("net.minecraft.world.item.TieredItem")]')
const C = s.global.CLASSES, DANO = 'net.minecraftforge.event.entity.living.LivingHurtEvent'
let conta = 0
const BASE = { 'minecraft:generic.max_health': 20, 'minecraft:generic.attack_damage': 7, 'minecraft:generic.attack_speed': 1, 'minecraft:generic.knockback_resistance': 0, 'forge:block_reach': 4.5 }
const item = (id, o) => Object.assign(new Pilha(id, 1), { hasTag: t => t == 'minecraft:axes' && /_axe$/.test(id) }, o), arma = (id, dano) => item(id, { item: new Ferramenta(), maxDano: 1000, dano: dano || 0 })
function jogador(classe, extras) {
  const uuid = 'q' + (++conta), attrs = {}, comida = { fome: 20, sat: 5, cansaco: 0 }, vazio = () => Pilha.EMPTY
  const p = { uuid, getUuid: () => uuid, getUsername: () => uuid, persistentData: new Tag(), server: servidor(), kit: [], vida: 20, mao: item('minecraft:air'), comida, isPlayer: () => true, isAlive: () => true, isCreative: () => false,
    level: { isClientSide: () => false, getDimension: () => 'minecraft:overworld' }, getX: () => 0, getY: () => 0, getZ: () => 0, tell() {}, give: i => p.kit.push([i.id, i.n]), sendData() {}, setStatusMessage() {},
    getMainHandItem: () => p.mao, getOffhandItem: vazio, getHeadArmorItem: vazio, getChestArmorItem: vazio, getLegsArmorItem: vazio, getFeetArmorItem: vazio,
    getFoodData: () => ({ getFoodLevel: () => comida.fome, setFoodLevel: v => { comida.fome = v }, getSaturationLevel: () => comida.sat, setSaturation: v => { comida.sat = Math.fround(v) }, getExhaustionLevel: () => comida.cansaco, setExhaustion: v => { comida.cansaco = v } }),
    getHealth: () => p.vida, setHealth: v => { p.vida = v }, getMaxHealth: () => p.valor('minecraft:generic.max_health'),
    getAttribute: id => { const m = attrs[id] = attrs[id] || {}; return { getModifier: u => m[u] || null, removeModifier: u => { delete m[u] }, addTransientModifier: x => { assert.ok(!m[x.uuid], 'repetido'); m[x.uuid] = x }, addPermanentModifier: x => { assert.ok(!m[x.uuid], 'repetido'); m[x.uuid] = x } } },
    // a conta do jogo: soma tudo e depois multiplica por cada um
    valor: id => { const l = Object.values(attrs[id] || {}); return l.filter(x => x.op == '*').reduce((a, x) => a * (1 + x.quanto), l.filter(x => x.op == '+').reduce((a, x) => a + x.quanto, BASE[id])) },
    tique: () => s.dispara('PlayerEvents.tick', { player: p }) }
  if (classe) assert.equal(s.clsEscolhe(p, classe, extras || ['critical_eye', 'lucky']), null)
  return p
}
const perto = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' em vez de ' + b)
const come = (p, n, sat) => { p.comida.fome = Math.min(20, p.comida.fome + n); p.comida.sat = Math.min(p.comida.fome, p.comida.sat + sat); p.tique() }

describe('ficha', () => {
  test('os nove assentos são classes, e o que a ficha diz é o que a tela de atributos diz, sem ofício em nenhum idioma', () => {
    const L = l => JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/apocalypse_cine/lang/' + l + '.json'), 'utf8')), en = L('en_us')
    const nomes = simples(C.CLASSES).map(c => c.id); assert.equal(nomes.length, 9)
    simples(C.CLASSES).filter(c => QUATRO.includes(c.id)).forEach(c => { assert.equal(en['apocalypse.character.class.' + c.id], c.nome); c.bonus.forEach((b, i) => assert.equal(en['apocalypse.character.' + c.id + '.bonus' + (i + 1)], b)) })
    for (const l of ['en_us', 'es_es', 'pt_br']) { const t = L(l); nomes.forEach(n => assert.ok(t['apocalypse.character.class.' + n], l + ' ' + n)); assert.deepEqual(Object.keys(t).filter(k => /^apocalypse\.character\.(trade\.|ui\.(no_)?(trade|class_why)|ui\.no_)/.test(k)), []) }
  })
  test('cada uma se escolhe com os 3 pontos, recebe os itens da ficha uma vez e tem luz', () => {
    const luz = { electrician: 'minecraft:lantern' }
    for (const id of QUATRO) {
      const p = jogador(id); assert.equal(s.clsClasse(p), id); assert.deepEqual(p.kit, simples(C.classe(id).kit).map(k => [k[0], k[1]])); const n = p.kit.length
      assert.match(s.clsEscolhe(p, 'miner', ['critical_eye', 'lucky']), /already/); assert.equal(p.kit.length, n); assert.ok(p.kit.some(k => k[0] == (luz[id] || 'minecraft:torch')), id)
    }
    assert.match(simples(C.classe('diner_cook').kit).find(k => /canteen/.test(k[0]))[2], /HydrationCapacity":10/)
  })
})

describe('Ex-Con', () => {
  test('+20% de dano e +15% contra empurrão; o Miner fica igual', () => {
    const a = jogador('ex_con'), b = jogador('miner'); perto(a.valor('minecraft:generic.attack_damage'), 7 * 1.2); perto(a.valor('minecraft:generic.knockback_resistance'), .15)
    perto(b.valor('minecraft:generic.attack_damage'), 7); perto(b.valor('minecraft:generic.knockback_resistance'), 0)
  })
  const gasta = (p, golpe, tiro) => { p.mao = arma('kubejs:crowbar'); p.tique(); for (let i = 0; i < 800; i++) { if (golpe) s.dispara('EntityEvents.hurt', { entity: { isPlayer: () => false, level: p.level }, source: { player: p, immediate: tiro ? { getUuid: () => 'bala' } : p, getType: () => 'player' } }); p.mao.dano++; p.tique() } return p.mao.dano / 800 }
  const sorte = () => { let n = 7; s.roda('Math').random = () => { n = (n * 16807) % 2147483647; return n / 2147483647 } }
  test('a arma gasta 25% menos ao bater, e só ao bater', () => {
    sorte(); const bate = gasta(jogador('ex_con'), true); assert.ok(Math.abs(bate - .75) < .04, String(bate))
    assert.equal(gasta(jogador('ex_con'), false), 1, 'cavar ou cortar gasta o de sempre'); assert.equal(gasta(jogador('ex_con'), true, true), 1, 'um tiro não conta'); assert.equal(gasta(jogador('miner'), true), 1)
  })
  test('com Caretaker os dois valem, um sobre o outro, e nunca conserta', () => {
    sorte(); const dois = gasta(jogador('ex_con', ['caretaker', 'critical_eye']), true), um = gasta(jogador('miner', ['caretaker', 'critical_eye']), true)
    assert.ok(Math.abs(dois - .5625) < .04 && Math.abs(um - .75) < .04, dois + ' ' + um); s.sorteio([0]); assert.equal(gasta(jogador('ex_con', ['caretaker', 'critical_eye']), true), 0)
  })
})

describe('Carpenter', () => {
  // no KubeJS, is(etiqueta) de um BlockState não passa: há is(TagKey) e is(Block), e o Rhino não escolhe (servidor, 28/12)
  const estado = madeira => ({ is() { throw Error('The choice of Java method is ambiguous') }, getTags: () => ({ anyMatch: f => ['bloco#minecraft:logs'].concat(madeira ? ['bloco#minecraft:mineable/axe'] : []).some(k => f(etiqueta(k))) }) })
  const corta = (p, madeira) => { let v = 4; s.global.clsCorte({ getEntity: () => p, getState: () => estado(madeira), getNewSpeed: () => v, setNewSpeed: x => { v = x } }); return v / 4 }
  test('+30% de corte em madeira e nada em pedra, no servidor e no cliente', () => {
    perto(corta(jogador('carpenter'), true), 1.3); perto(corta(jogador('carpenter'), false), 1); perto(corta(jogador('miner'), true), 1)
    const cli = { level: { isClientSide: () => true } }, R = s.global.CLS_CLI; perto(corta(cli, true), 1); R.classe = 'carpenter'; perto(corta(cli, true), 1.3); R.classe = ''
  })
  test('+10% de velocidade só com machado na mão, já no tick em que troca', () => {
    const p = jogador('carpenter'), v = () => p.valor('minecraft:generic.attack_speed'); perto(v(), 1); p.mao = item('minecraft:iron_axe'); p.tique(); perto(v(), 1.1); p.tique(); perto(v(), 1.1)
    p.mao = item('minecraft:stone_sword'); p.tique(); perto(v(), 1); p.mao = item('mekanismtools:steel_axe'); s.clsAplica(p); perto(v(), 1.1)
    const q = jogador('miner'); q.mao = item('minecraft:iron_axe'); q.tique(); perto(q.valor('minecraft:generic.attack_speed'), 1)
  })
})

describe('o que um móvel rende', () => {
  const l = () => [['minecraft:oak_planks', 3], ['minecraft:stick', 2], ['createaddition:copper_wire', 4], ['minecraft:glass_pane', 1]], rende = (c, posto, azar) => simples(s.global.clsMovel(jogador(c), posto, l(), () => azar)).map(q => q[1])
  test('Carpenter: o dobro da madeira e só da madeira', () => assert.deepEqual([rende('carpenter', false, 0), rende('miner', false, 0)], [[6, 4, 4, 1], [3, 2, 4, 1]]))
  test('Electrician: em média 20% mais peças, e só peças', () => {
    assert.deepEqual([rende('electrician', false, .19), rende('electrician', false, .2)], [[3, 2, 8, 1], [3, 2, 4, 1]])
    const p = jogador('electrician'); let n = 5, t = 0; const azar = () => { n = (n * 16807) % 2147483647; return n / 2147483647 }; for (let i = 0; i < 5000; i++) t += s.global.clsMovel(p, false, [['create:iron_sheet', 2]], azar)[0][1]; assert.ok(Math.abs(t / 10000 - 1.2) < .015, String(t / 10000))
  })
  test('o que um jogador pôs rende o de sempre, para as duas', () => assert.deepEqual([rende('carpenter', true, 0), rende('electrician', true, 0)], [[3, 2, 4, 1], [3, 2, 4, 1]]))
  test('fabricar um palé e desmontar não dá lucro a nenhuma das quatro, nem com sorte', () => {
    const { desmonte, doScript, custo, soma } = require('./apoio_desmonte'), { DES, D } = desmonte(), id = 'doomsday_decoration:woodenpallets', r = DES.resto(id), max = l => simples(l).map(q => [q[0], q[2]])
    const paga = custo(doScript('defensa.js').find(x => x.sai[0] === id)), lista = c => [max(DES.da(id, r)), max(D.DA[r].golpe)].map(l => soma(simples(s.global.clsMovel(jogador(c), true, l, () => 0))))
    QUATRO.forEach(c => lista(c).forEach(v => { for (const m in v) assert.ok(v[m] <= paga[m] + 1e-9, c + ' ' + m + ': custa ' + paga[m] + ', devolve ' + v[m]) }))
  })
  test('tudo o que os móveis largam está decidido: madeira, peça ou nenhuma das duas', () => {
    const d = carrega(['server_scripts/desarme_datos.js']).global.DESARME, itens = new Set(); Object.values(d.DA).forEach(x => x.da.concat(x.golpe).forEach(q => itens.add(q[0]))); Object.values(d.PROPIO).forEach(x => x.forEach(q => itens.add(q[0])))
    const nada = ['minecraft:glass_pane', 'minecraft:brick', 'minecraft:paper', 'minecraft:string', 'minecraft:leather', 'immersiveengineering:hemp_fabric'], certo = [...simples(C.MADEIRAS), ...simples(C.PECAS), ...nada]
    assert.deepEqual([...itens].filter(i => !certo.includes(i) && !/^minecraft:\w+_wool$/.test(i)), []); assert.deepEqual(simples(C.PECAS).filter(i => !itens.has(i)), [])
  })
})

describe('Electrician', () => {
  test('metade do dano de choque e de fogo, o resto inteiro; +1 bloco de alcance', () => {
    const leva = (p, tipo) => { let v = 6; s.dispara('ForgeEvents.onEvent', { getEntity: () => p, getSource: () => ({ is: t => tipo && t == 'dano#apocalypse:shock_and_fire' }), getAmount: () => v, setAmount: x => { v = x } }, DANO); return v }
    const e = jogador('electrician'), m = jogador('miner'); assert.deepEqual([leva(e, true), leva(e, false), leva(m, true), leva({ isPlayer: () => false }, true)], [3, 6, 6, 6]); perto(e.valor('forge:block_reach'), 5.5); perto(jogador('medic').valor('forge:block_reach'), 4.5)
    assert.deepEqual(s.log.error, [])
  })
})

describe('Diner Cook', () => {
  test('+1 coração, que não some nem se repete', () => { const p = jogador('diner_cook'); assert.equal(p.vida, 22); for (let i = 0; i < 90; i++) p.tique(); perto(p.getMaxHealth(), 22); perto(jogador('miner').getMaxHealth(), 20) })
  test('a comida enche 20% mais: dez pedaços de 4 dão 48, e a fração não se perde', () => {
    const soma = c => { const p = jogador(c); let t = 0; p.tique(); for (let i = 0; i < 10; i++) { p.comida.fome = 6; p.comida.sat = 0; p.tique(); come(p, 4, 2.4); t += p.comida.fome - 6; assert.ok(Math.abs(p.comida.sat - (c == 'diner_cook' ? 2.88 : 2.4)) < 1e-5, String(p.comida.sat)) } return t }
    assert.deepEqual([soma('diner_cook'), soma('miner')], [48, 40])
  })
  test('nunca passa de 20, e parado ou com fome não ganha nada', () => {
    const p = jogador('diner_cook'); p.comida.fome = 18; p.comida.sat = 0; p.tique(); come(p, 5, 6); assert.equal(p.comida.fome, 20); assert.ok(p.comida.sat <= 20)
    for (let i = 0; i < 200; i++) { if (i % 20 == 0) p.comida.fome--; const f = p.comida.fome; p.tique(); assert.equal(p.comida.fome, f) }
  })
  test('20% menos sede; com Camel, 20% do que sobra', () => {
    const bebe = p => { sede.v = 0; p.tique(); sede.v = 1; p.tique(); return sede.v }; perto(bebe(jogador('diner_cook')), .8); perto(bebe(jogador('diner_cook', ['camel', 'critical_eye'])), .64); perto(bebe(jogador('miner', ['camel', 'critical_eye'])), .8); perto(bebe(jogador('miner')), 1)
  })
})

describe('morrer, sair e dois jogadores', () => {
  test('os bônus voltam ao morrer e ao entrar de novo, e trocar de classe tira os de antes', () => {
    const velho = jogador('diner_cook'), novo = jogador(); novo.persistentData = velho.persistentData; s.dispara('PlayerEvents.loggedOut', { player: velho }); assert.equal(s.global.clsEh(velho, 'diner_cook'), false)
    s.dispara('PlayerEvents.loggedIn', { player: novo }); assert.ok(s.global.clsEh(novo, 'diner_cook')); perto(novo.getMaxHealth(), 22)
    const morto = jogador(); morto.persistentData = novo.persistentData; s.dispara('PlayerEvents.respawned', { player: morto, getKeepData: () => false, server: { scheduleInTicks: (n, f) => f() } }); perto(morto.getMaxHealth(), 22); assert.equal(morto.vida, 22)
    s.clsGrava(morto, 'electrician', ['lucky']); perto(morto.getMaxHealth(), 20); assert.equal(morto.vida, 20); perto(morto.valor('forge:block_reach'), 5.5)
  })
  test('dois jogadores de classes diferentes: cada um só com o seu', () => {
    const a = jogador('ex_con'), b = jogador('electrician'); for (let i = 0; i < 90; i++) { a.tique(); b.tique() }
    perto(a.valor('forge:block_reach'), 4.5); perto(b.valor('forge:block_reach'), 5.5); perto(b.valor('minecraft:generic.attack_damage'), 7); perto(a.valor('minecraft:generic.attack_damage'), 8.4)
  })
  test('nada disso deixou erro no registro', () => assert.deepEqual(s.log.error, []))
})
