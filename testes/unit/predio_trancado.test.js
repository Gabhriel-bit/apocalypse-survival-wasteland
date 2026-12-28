// Prédio infestado: o baú trancado diz quantos faltam, e os avisos do Lost Souls saem no idioma de cada jogador.  node --test testes/unit/predio_trancado.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
const { carrega, RAIZ } = require('./ambiente')
class Bau {}
const CHAVE = { messageUnsafeBuilding: 'trancado', messageBuildingHaunted: 'infestado', messageBuildingCleared: 'limpo', messageBuildingHalfway: 'metade' }

function clica(o = {}) {
  const visto = [], s = carrega(['server_scripts/predio_trancado.js'], { java: {
    'net.minecraft.world.level.block.entity.RandomizableContainerBlockEntity': Bau,
    'mcjty.lostsouls.setup.ModSetup': { lostCities: { getLostInfo: () => ({ getChunkInfo: (x, z) => { visto.push([x, z]); return { getBuildingType: () => ('tipo' in o ? o.tipo : 'apocalypse:hotel_0_0') } } }) } },
    'mcjty.lostsouls.setup.Config': { getExcludedBuildings: () => ({ contains: t => t == o.fora }) },
    'mcjty.lostsouls.data.LostSoulData': { getSoulData: () => { if (o.quebra) throw 'mudou'; return { isHaunted: () => o.infestado !== false, getTotalMobs: () => 34, getNumberKilled: () => o.mortos || 0 } } }
  } })
  let disse = null
  s.dispara('BlockEvents.rightClicked', { level: { isClientSide: () => !!o.cliente, getDifficulty: () => o.dificuldade || 'NORMAL' }, player: { setStatusMessage: t => { disse = String(t) } }, block: { getEntity: () => ('bloco' in o ? o.bloco : new Bau()), getPos: () => ({ getX: () => 318, getZ: () => -619 }) } })
  return { disse, visto, erros: s.log.error }
}

test('o baú trancado diz quantos infectados faltam, pelo chunk do baú', () => {
  const r = clica({ mortos: 4 }); assert.equal(r.disse, '30 infected left'); assert.deepEqual(r.visto, [[19, -39]]); assert.deepEqual(r.erros, [])
  assert.equal(clica({ mortos: 33 }).disse, '1 infected left')
})
test('não diz nada quando o Lost Souls deixa abrir', () => {
  for (const o of [{ mortos: 34 }, { mortos: 50 }, { infestado: false }, { tipo: null }, { fora: 'apocalypse:hotel_0_0' }, { dificuldade: 'PEACEFUL' }, { bloco: null }, { bloco: {} }, { cliente: true }]) assert.equal(clica(o).disse, null, JSON.stringify(o))
})
test('se o mod mudar, avisa no log e o clique segue', () => { const r = clica({ quebra: 1 }); assert.equal(r.disse, null); assert.equal(r.erros.length, 1) })

// ---- o aviso de prédio infestado: só dentro
// mundo de mentira: solido(x, y, z) diz onde há bloco; o chão é y < 64 e a pessoa fica em y 64
function rua(solido, o = {}) {
  const dito = [], relogio = { t: 1000 }, opcao = { v: true }, dado = {}
  const s = carrega(['server_scripts/predio_trancado.js'], { java: {
    'net.minecraft.core.BlockPos': class { constructor(x, y, z) { this.x = x; this.y = y; this.z = z } },
    'net.minecraft.world.level.levelgen.Heightmap$Types': { MOTION_BLOCKING_NO_LEAVES: 'sem folhas' },
    'mcjty.lostsouls.setup.ModSetup': { lostCities: { getLostInfo: () => ({ getChunkInfo: () => ({ getBuildingType: () => 'apocalypse:hotel_0_0' }) }) } },
    'mcjty.lostsouls.setup.Config': { getExcludedBuildings: () => ({ contains: () => false }), MESSAGE_INTERVAL: { get: () => 12000 }, ANNOUNCE_ENTER: { get: () => opcao.v, set: v => { opcao.v = v } } },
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
test('o texto do mod fica desligado, também num mundo já criado; a infestação e a tranca não mudam', () => {
  const r = rua(casa); r.s.dispara('ServerEvents.loaded', {}); assert.equal(r.opcao.v, false)
  const toml = fs.readFileSync(path.join(RAIZ, '../defaultconfigs/lostsouls-server.toml'), 'utf8')
  for (const l of ['announceEnter = false', 'announceChestLocked = true', 'lockChestsUntilCleared = true', 'hauntedChance = 0.6', 'minMobs = 10', 'maxMobs = 30', 'serverTickTimeout = 200']) assert.ok(toml.includes('\t' + l), l)
})

test('as quatro mensagens do Lost Souls são chaves com texto nos três idiomas', () => {
  const toml = fs.readFileSync(path.join(RAIZ, '../defaultconfigs/lostsouls-server.toml'), 'utf8')
  const lang = ['en_us', 'es_es', 'pt_br'].map(l => JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/apocalypse/lang', l + '.json'), 'utf8')))
  for (const [campo, nome] of Object.entries(CHAVE)) assert.equal(toml.match(new RegExp('^\\s*' + campo + ' = "(.*)"', 'm'))[1], 'apocalypse.predio.' + nome)
  const q = Object.keys(lang[0]).filter(k => k.startsWith('apocalypse.predio.')); assert.equal(q.length, 6)
  for (const k of q) { assert.ok(new Set(lang.map(l => l[k])).size > 1, k); lang.forEach(l => assert.equal((l[k].match(/%s/g) || []).length, k.endsWith('.faltam') ? 1 : 0, k)) }
})
test('mundo já criado: troca o texto antigo do pack, em português ou inglês, e respeita o que o dono escreveu', () => {
  const valor = { MESSAGE_UNSAFE_BUILDING: '§eO prédio ainda não está seguro!', MESSAGE_BUILDING_HAUNTED: '§eThis building is infested. Be careful!', MESSAGE_BUILDING_CLEARED: 'texto do dono', MESSAGE_BUILDING_HALFWAY: 'apocalypse.predio.metade' }, mudou = []
  const cfg = Object.fromEntries(Object.keys(valor).map(k => [k, { get: () => valor[k], set: v => { mudou.push(k); valor[k] = v } }]))
  const s = carrega(['server_scripts/ambientacao.js'], { java: { 'mcjty.lostsouls.setup.Config': cfg } }); s.lsTextosPorIdioma()
  assert.deepEqual(valor, { MESSAGE_UNSAFE_BUILDING: 'apocalypse.predio.trancado', MESSAGE_BUILDING_HAUNTED: 'apocalypse.predio.infestado', MESSAGE_BUILDING_CLEARED: 'texto do dono', MESSAGE_BUILDING_HALFWAY: 'apocalypse.predio.metade' }); assert.equal(mudou.length, 2)
})
test('a mesa de trabalho não leva a frase em inglês do FastWorkbench', () => { assert.match(fs.readFileSync(path.join(RAIZ, '../config/fastbench.cfg'), 'utf8'), /^\s*B:"Disable tooltip on crafting table"=true$/m) })
