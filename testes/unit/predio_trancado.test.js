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
