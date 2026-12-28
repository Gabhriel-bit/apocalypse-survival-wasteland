// Prédio infestado: os baús abrem sempre e acordam alguns infectados, e os avisos do Lost Souls saem no idioma de cada jogador.  node --test testes/unit/predio_trancado.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
const { carrega, RAIZ, Tag } = require('./ambiente')
const CHAVE = { messageUnsafeBuilding: 'trancado', messageBuildingHaunted: 'infestado', messageBuildingCleared: 'limpo', messageBuildingHalfway: 'metade' }

// ---- abrir um baú acorda alguns infectados do prédio
class Bau { constructor(t) { this.t = t } getTable() { return this.t } }
// um prédio de 48 x 48 (chunks 0 a 2) com chão em y 63 e teto em y 70; parede(x, z) fecha a vista
function predio(o = {}) {
  const nascidos = [], sons = [], ditos = [], P = class { constructor(x, y, z) { this.x = x; this.y = y; this.z = z } }
  const s = carrega(['server_scripts/predio_trancado.js'], { java: {
    'net.minecraft.core.BlockPos': P, 'net.minecraft.world.phys.Vec3': P,
    'net.minecraft.world.phys.AABB': class { constructor(...l) { this.l = l } },
    'net.minecraft.world.level.ClipContext': class { constructor(de, ate) { this.de = de; this.ate = ate } },
    'net.minecraft.world.level.block.ChestBlock': { isChestBlockedAt: () => !!o.tampado },
    'noobanidus.mods.lootr.api.blockentity.ILootBlockEntity': Bau,
    'mcjty.lostsouls.setup.ModSetup': { lostCities: { getLostInfo: () => ({ getChunkInfo: (x, z) => ({ getBuildingType: () => 'tipo' in o ? o.tipo : x >= 0 && x < 3 && z >= 0 && z < 3 ? 'apocalypse:hotel_' + x + '_' + z + (o.fim || '') : null, getMultiBuildingInfo: () => o.solto ? null : { offsetX: () => x, offsetZ: () => z } }) }) } },
    'mcjty.lostsouls.setup.Config': { getExcludedBuildings: () => ({ contains: t => t == o.fora }), getDefaultSettings: () => ({ getMobs: () => 'lista' }) },
    'mcjty.lostsouls.varia.Tools': { getRandomFromList: (r, l) => { assert.equal(l, 'lista'); return 'minecraft:husk' } },
    'mcjty.lostsouls.data.LostSoulData': { getSoulData: () => { if (o.quebra) throw 'mudou'; return { isHaunted: () => o.infestado !== false, getTotalMobs: () => 34, getNumberKilled: () => o.mortos || 0 } } }
  } })
  const duro = (x, y, z) => y <= 63 || y == 70 || !!(o.parede && o.parede(x, z))
  const chama = e => Object.assign(e, { isAlive: () => true, age: e.velho ? 50 : 0, setLastHurtByMob(p) { this.bateu = p; this.quando = this.age }, getTarget() { return this.alvo }, setTarget(p) { assert.equal(this.bateu, p, 'sem quem bateu o Mob Senses cancela o alvo'); if (this.quando > 0) this.alvo = p }, getTags: () => e.tags })
  const level = {
    isClientSide: () => !!o.cliente, getDifficulty: () => o.dificuldade || 'NORMAL', getDimension: () => 'minecraft:overworld', getRandom: () => 0,
    getBlockState: p => ({ blocksMotion: () => duro(p.x, p.y, p.z), isAir: () => !duro(p.x, p.y, p.z) }), getHeight: () => 71, getServer: () => srv,
    clip: q => { for (let i = 1; i < 60; i++) { const f = i / 60, x = Math.floor(q.de.x + (q.ate.x - q.de.x) * f), z = Math.floor(q.de.z + (q.ate.z - q.de.z) * f); if (o.parede && o.parede(x, z)) return { getType: () => 'BLOCK' } } return { getType: () => 'MISS' } },
    getEntitiesWithin: () => (o.perto || []).map(q => chama({ x: q[0], y: 64, z: q[1], tags: q[2] ? ['_ls_/minecraft:overworld/1/1'] : [] , velho: true })),
    createEntity: id => chama({ id, tags: [], setPos(x, y, z) { this.x = x; this.y = y; this.z = z }, addTag(t) { this.tags.push(t) }, spawn() { nascidos.push(this) } }),
    runCommandSilent: () => assert.fail('roda com a permissão do jogador: sem operador não faz nada')
  }
  const srv = { runCommandSilent: c => sons.push(c), players: [], persistentData: new Tag({ infest_baus: {} }) }
  const pes = { isAlive: () => true, x: 24, y: 64, z: 26, getLevel: () => level, isSpectator: () => !!o.espectador, isCreative: () => !!o.criativo, isFake: () => false, shiftKeyDown: !!o.agachado, getMainHandItem: () => ({ isEmpty: () => !o.mao }), getOffhandItem: () => ({ isEmpty: () => !o.outra }), getEyePosition: () => new P(24, 65.6, 26), setStatusMessage: t => ditos.push(String(t)) }
  srv.players.push(pes)
  const clica = (tabela = 'apocalypse:chests/casa', x = 24, mao = 'MAIN_HAND', be = new Bau(tabela)) => { nascidos.length = 0; s.dispara('BlockEvents.rightClicked', { level, server: srv, hand: mao, player: pes, block: { getEntity: () => be, getPos: () => new Proxy({}, { get: (t, k) => () => ({ getX: x, getY: 64, getZ: 24 })[k] }) } }); for (let t = 1; t < 4; t++) { nascidos.forEach(e => { e.age = t }); s.dispara('ServerEvents.tick', { server: { getTickCount: () => 1, players: [] } }) } return nascidos.slice() }
  return { s, clica, sons, ditos, pes, erros: s.log.error }
}
// dois muros que escondem as pontas do prédio de quem está no meio
const MUROS = { parede: (x, z) => x == 18 || x == 30 }

test('um baú comum acorda 2 e um com armas 4, a 8 a 16 blocos, no prédio, fora da vista, e eles vêm', () => {
  for (const [t, n] of [['casa', 2], ['loja', 2], ['mercado', 2], ['delegacia', 4], ['militar', 4], ['cofre', 4], ['laboratorio', 4], ['esconderijo', 4]]) for (let k = 0; k < 20; k++) {
    const r = predio(MUROS), l = r.clica('apocalypse:chests/' + t); assert.deepEqual(r.erros, []); assert.equal(l.length, n, t)
    for (const e of l) {
      const d = Math.hypot(e.x - 24.5, e.z - 24.5); assert.ok(d > 7 && d < 17, String(d)); assert.ok(e.x > 0 && e.x < 48 && e.z > 0 && e.z < 48); assert.ok(e.x < 18 || e.x > 31, 'à vista')
      assert.equal(e.y, 64); assert.equal(e.alvo, r.pes); assert.deepEqual(e.tags, ['_ls_/minecraft:overworld/0/0'], 'o primeiro chunk do prédio, como o mod')
    }
    assert.equal(r.sons.length, 1); assert.match(r.sons[0], /^execute in minecraft:overworld run playsound /); assert.deepEqual(r.ditos, ['§eThe noise woke the infected. Left in the building: 34'])
  }
})
test('num prédio de um chunk só a etiqueta é a dele', () => { const l = predio({ ...MUROS, solto: true }).clica(); assert.ok(l.length > 0); for (const e of l) assert.deepEqual(e.tags, ['_ls_/minecraft:overworld/1/1']) })
test('o prédio é o mesmo em todos os pedaços, termine como termine o nome (os da via têm _0_0 a mais)', () => { const c = new Set(); for (let k = 0; k < 20; k++) for (const e of predio({ ...MUROS, fim: '_0_0' }).clica('apocalypse:chests/militar')) c.add((e.x >> 4) + ',' + (e.z >> 4)); assert.ok(c.size > 2, [...c].join(' ')) })
test('os do prédio que já estão perto contam primeiro; os de fora do Lost Souls não', () => {
  assert.equal(predio({ ...MUROS, perto: [[20, 20, true]] }).clica().length, 1); assert.equal(predio({ ...MUROS, perto: [[20, 20, true], [22, 20, true]] }).clica().length, 0)
  assert.equal(predio({ ...MUROS, perto: [[20, 20, false]] }).clica().length, 2); assert.equal(predio({ ...MUROS, perto: [[60, 20, true]] }).clica().length, 2)
})
test('um recém-nascido não aceita o alvo no tick 0: o script insiste, e para quando ele vem', () => {
  const r = predio(MUROS), l = r.clica(); assert.equal(l.length, 2); l.forEach(e => assert.equal(e.alvo, r.pes)); assert.equal(r.s.v('PTA.chama.length'), 0); assert.deepEqual(r.erros, [])
})
test('conta por que um lugar não serviu', () => { const r = predio(); r.clica(); const n = r.s.v('PTA.nota'); assert.equal(n.quem.length, 0); assert.equal(n.fora + n.semChao + n.visto, 90); assert.ok(n.visto > 0) })
test('nunca acordam mais do que os que faltam', () => { assert.equal(predio({ ...MUROS, mortos: 33 }).clica('apocalypse:chests/militar').length, 1) })
test('uma vez por baú; outro baú acorda de novo', () => { const r = predio(MUROS); assert.deepEqual([r.clica().length, r.clica().length, r.clica(undefined, 25).length], [2, 0, 2]) })
test('sem lugar escondido não nasce ninguém e o baú abre igual', () => { const r = predio(); assert.equal(r.clica().length, 0); assert.deepEqual(r.erros, []); assert.deepEqual(r.ditos, []) })
test('quando não acorda ninguém', () => {
  for (const o of [{ mortos: 34 }, { mortos: 50 }, { infestado: false }, { tipo: null }, { fora: 'apocalypse:hotel_1_1' }, { dificuldade: 'PEACEFUL' }, { cliente: true }, { criativo: true }, { espectador: true }, { agachado: true, mao: true }, { agachado: true, outra: true }, { tampado: true }]) { const r = predio({ ...MUROS, ...o }); assert.equal(r.clica().length, 0, JSON.stringify(o)); assert.deepEqual(r.erros, []) }
  const r = predio(MUROS); assert.equal(r.clica('x', 24, 'OFF_HAND').length, 0); assert.equal(r.clica('x', 24, 'MAIN_HAND', {}).length, 0); assert.equal(r.clica('x', 24, 'MAIN_HAND', null).length, 0)
})
test('agachado de mãos vazias o baú abre, então também acorda', () => { assert.equal(predio({ ...MUROS, agachado: true }).clica().length, 2) })
test('se o mod mudar, avisa no log e o clique segue', () => { const r = predio({ quebra: 1 }); assert.equal(r.clica().length, 0); assert.equal(r.erros.length, 1) })

// ---- o aviso de prédio infestado: só dentro
// mundo de mentira: solido(x, y, z) diz onde há bloco; o chão é y < 64 e a pessoa fica em y 64
function rua(solido, o = {}) {
  const dito = [], relogio = { t: 1000 }, opcao = { v: true, t: true }, dado = {}
  const s = carrega(['server_scripts/predio_trancado.js'], { java: {
    'net.minecraft.core.BlockPos': class { constructor(x, y, z) { this.x = x; this.y = y; this.z = z } },
    'net.minecraft.world.level.levelgen.Heightmap$Types': { MOTION_BLOCKING_NO_LEAVES: 'sem folhas' },
    'mcjty.lostsouls.setup.ModSetup': { lostCities: { getLostInfo: () => ({ getChunkInfo: () => ({ getBuildingType: () => 'apocalypse:hotel_0_0' }) }) } },
    'mcjty.lostsouls.setup.Config': { getExcludedBuildings: () => ({ contains: () => false }), MESSAGE_INTERVAL: { get: () => 12000 }, ANNOUNCE_ENTER: { get: () => opcao.v, set: v => { opcao.v = v } }, LOCK_CHESTS_UNTIL_CLEARED: { get: () => opcao.t, set: v => { opcao.t = v } } },
    'mcjty.lostsouls.data.LostSoulData': { getSoulData: (l, x) => dado[x >> 2] = dado[x >> 2] || { isHaunted: () => o.infestado !== false, getTotalMobs: () => 34, getNumberKilled: () => 0, hashCode: () => 7 + (x >> 2) } }
  } })
  const bloco = (x, y, z) => y < 64 || solido(x, y, z)
  const level = { getDifficulty: () => 'NORMAL', getLevelData: () => ({ getGameTime: () => relogio.t }), getBlockState: p => ({ blocksMotion: () => bloco(p.x, p.y, p.z) }), getHeight: (t, x, z) => { assert.equal(t, 'sem folhas'); let y = 90; while (!bloco(x, y - 1, z)) y--; return y } }
  const avisa = (x, z, u = 'a', y = 64) => s.ptAvisa({ uuid: u, isSpectator: () => !!o.espectador, getLevel: () => level, blockPosition: () => ({ getX: () => x, getY: () => y, getZ: () => z }), tell: t => dito.push(String(t)) })
  return { s, dito, relogio, opcao, avisa, dentro: (x, z, y = 64) => s.ptDentro(level, x, y, z) }
}
// casa de 13 x 11 com teto em y 68, porta no meio da frente (z 0) e um toldo de 2 blocos sobre a calçada
const casa = (x, y, z) => (y == 68 && x >= 0 && x <= 12 && z >= 0 && z <= 10) || (y >= 64 && y < 68 && x >= 0 && x <= 12 && z >= 0 && z <= 10 && (x == 0 || x == 12 || z == 0 || z == 10) && !(x == 6 && z == 0 && y < 66)) || (y == 67 && z < 0 && z >= -2 && x >= 0 && x <= 12)

test('o aviso de prédio infestado sai dentro, não na calçada, no quintal nem embaixo do toldo', () => {
  const r = rua(casa)
  assert.ok(r.dentro(6, 5)); assert.ok(r.dentro(6, 2)); assert.ok(r.dentro(3, 3))
  for (const [x, z] of [[6, -1], [6, -2], [6, -8], [-3, 5], [6, 13]]) assert.ok(!r.dentro(x, z), x + ',' + z)
  assert.equal(r.avisa(6, -8), false); assert.equal(r.avisa(6, -1), false); assert.deepEqual(r.dito, [])
  assert.equal(r.avisa(6, 5), true); assert.equal(r.dito.length, 1); assert.match(r.dito[0], /infested/)
})
test('a cobertura de um posto não é dentro, e no terraço também não', () => {
  const posto = rua((x, y, z) => (y == 69 && x >= 0 && x <= 14 && z >= 0 && z <= 14) || ((x == 0 || x == 14) && (z == 0 || z == 14) && y < 69))
  assert.ok(!posto.dentro(7, 7)); assert.ok(!rua(casa).dentro(6, 5, 69))
})
test('o vão de um passo entre dois beirais é rua', () => {
  const r = rua((x, y, z) => casa(x, y, z) || casa(x - 17, y, z) || (y == 68 && z >= 0 && z <= 10 && (x == 13 || x == 14 || x == 16)))
  assert.ok(!r.dentro(14, 5)); assert.ok(!r.dentro(15, 5)); assert.ok(!r.dentro(16, 5)); assert.ok(r.dentro(6, 5))
})
test('uma vez por pessoa e por prédio; repete depois do intervalo do mod e avisa em outro prédio', () => {
  const dois = (x, y, z) => casa(x, y, z) || casa(x - 200, y, z), r = rua(dois)
  assert.deepEqual([r.avisa(6, 5), r.avisa(6, 5), r.avisa(6, 5, 'b'), r.avisa(206, 5), r.avisa(6, 5)], [true, false, true, true, false])
  r.relogio.t += 12000; assert.equal(r.avisa(6, 5), true)
})
test('prédio limpo ou espectador: nada', () => { assert.equal(rua(casa, { infestado: false }).avisa(6, 5), false); assert.equal(rua(casa, { espectador: true }).avisa(6, 5), false) })
test('o texto do mod e a tranca dos baús ficam desligados, também num mundo já criado; a infestação não muda', () => {
  const r = rua(casa); r.s.dispara('ServerEvents.loaded', {}); assert.deepEqual(r.opcao, { v: false, t: false })
  const toml = fs.readFileSync(path.join(RAIZ, '../defaultconfigs/lostsouls-server.toml'), 'utf8')
  for (const l of ['announceEnter = false', 'announceChestLocked = true', 'lockChestsUntilCleared = false', 'hauntedChance = 0.6', 'minMobs = 10', 'maxMobs = 30', 'serverTickTimeout = 200']) assert.ok(toml.includes('\t' + l), l)
})

test('as quatro mensagens do Lost Souls são chaves com texto nos três idiomas', () => {
  const toml = fs.readFileSync(path.join(RAIZ, '../defaultconfigs/lostsouls-server.toml'), 'utf8')
  const lang = ['en_us', 'es_es', 'pt_br'].map(l => JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/apocalypse/lang', l + '.json'), 'utf8')))
  for (const [campo, nome] of Object.entries(CHAVE)) assert.equal(toml.match(new RegExp('^\\s*' + campo + ' = "(.*)"', 'm'))[1], 'apocalypse.predio.' + nome)
  const q = Object.keys(lang[0]).filter(k => k.startsWith('apocalypse.predio.')); assert.equal(q.length, 5)
  for (const k of q) { assert.ok(new Set(lang.map(l => l[k])).size > 1, k); lang.forEach(l => assert.equal((l[k].match(/%s/g) || []).length, k.endsWith('.acordou') ? 1 : 0, k)) }
})
test('mundo já criado: troca o texto antigo do pack, em português ou inglês, e respeita o que o dono escreveu', () => {
  const valor = { MESSAGE_UNSAFE_BUILDING: '§eO prédio ainda não está seguro!', MESSAGE_BUILDING_HAUNTED: '§eThis building is infested. Be careful!', MESSAGE_BUILDING_CLEARED: 'texto do dono', MESSAGE_BUILDING_HALFWAY: 'apocalypse.predio.metade' }, mudou = []
  const cfg = Object.fromEntries(Object.keys(valor).map(k => [k, { get: () => valor[k], set: v => { mudou.push(k); valor[k] = v } }]))
  const s = carrega(['server_scripts/ambientacao.js'], { java: { 'mcjty.lostsouls.setup.Config': cfg } }); s.lsTextosPorIdioma()
  assert.deepEqual(valor, { MESSAGE_UNSAFE_BUILDING: 'apocalypse.predio.trancado', MESSAGE_BUILDING_HAUNTED: 'apocalypse.predio.infestado', MESSAGE_BUILDING_CLEARED: 'texto do dono', MESSAGE_BUILDING_HALFWAY: 'apocalypse.predio.metade' }); assert.equal(mudou.length, 2)
})
test('a mesa de trabalho não leva a frase em inglês do FastWorkbench', () => { assert.match(fs.readFileSync(path.join(RAIZ, '../config/fastbench.cfg'), 'utf8'), /^\s*B:"Disable tooltip on crafting table"=true$/m) })
