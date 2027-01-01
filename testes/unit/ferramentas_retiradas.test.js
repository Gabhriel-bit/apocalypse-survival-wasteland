// As 87 ferramentas fora do pack: sem receita, sem saque, fora do JEI e da mão dos mobs; o id e quem já tem uma ficam em paz.  node --test testes/unit/ferramentas_retiradas.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), le = p => fs.readFileSync(path.join(R, p), 'utf8')
const LISTA = 'pack/kubejs/startup_scripts/a_ferramentas_retiradas.js', SCRIPT = 'pack/kubejs/server_scripts/ferramentas_retiradas.js', JEI = 'pack/kubejs/client_scripts/ferramentas_retiradas_jei.js'
const g = {}; vm.runInNewContext(le(LISTA), { global: g })
const F = [...g.APOC_FERRAMENTAS_RETIRADAS], ARM = [...g.APOC_ARMADURAS_RETIRADAS], troca = g.APOC_FERRAMENTA_NO_LUGAR

class Mob { constructor(id, fixo) { this.mao = { id }; this.fixo = fixo } getMainHandItem() { return this.mao } setMainHandItem(i) { this.mao = i } isPersistenceRequired() { return this.fixo } }
// Gson de mentira, só com o que o script usa
const texto = v => ({ getAsString: () => v }), obj = o => ({ has: k => k in o, get: k => texto(o[k]), getAsJsonArray: k => o[k], getAsJsonObject() { return this } })
const lista = a => ({ size: () => a.length, get: i => a[i], remove: x => a.splice(a.indexOf(x), 1), a })
const tiradas = [], tabelas = {}, avisos = []; let nasce
const ctx = { global: g, console: { warn: m => avisos.push(m) }, Java: { loadClass: () => Mob }, Item: { of: id => ({ id }) }, EntityEvents: { spawned: f => { nasce = f } },
  ServerEvents: { recipes: f => f({ remove: r => tiradas.push(r.output) }), genericLootTables: f => f({ modify: (t, m) => { tabelas[t] = m } }) } }
vm.runInNewContext(le(SCRIPT), ctx)

test('a lista tem 87, sem repetir', () => { assert.equal(F.length, 87); assert.equal(new Set(F).size, 87) })
test('as que ficam não estão na lista', () => ['minecraft:wooden_axe', 'minecraft:iron_sword', 'minecraft:diamond_axe', 'mekanismtools:stone_paxel', 'mekanismtools:iron_paxel', 'mekanismtools:diamond_paxel', 'mekanismtools:netherite_paxel', 'immersiveengineering:axe_steel', 'mekanism:atomic_disassembler'].forEach(i => assert.ok(!F.includes(i), i)))
test('nenhuma receita que dá uma delas fica, e o JEI esconde todas', () => {
  const some = []; vm.runInNewContext(le(JEI), { global: g, JEIEvents: { hideItems: f => f({ hide: i => some.push(i) }) } })
  assert.deepEqual(tiradas.slice().sort(), F.concat(ARM).sort()); assert.deepEqual(some.sort(), F.concat(ARM).sort())
})
test('do saque sai só a linha da ferramenta', () => {
  assert.equal(Object.keys(tabelas).length, 5)
  const linha = n => obj(n ? { name: n } : {}), e = lista([linha('minecraft:golden_sword'), linha('minecraft:gold_ingot'), linha(), linha('minecraft:golden_axe')])
  tabelas['minecraft:chests/bastion_other']({ pools: lista([obj({ entries: e })]) })
  assert.equal(e.a.length, 2); assert.equal(avisos.length, 0)
  tabelas['minecraft:chests/bastion_other']({ pools: lista([obj({ entries: e })]) }); assert.equal(avisos.length, 1)
})
test('o mob nasce com a peça que ficou; a de quem pegou do chão não muda', () => {
  const vai = (id, fixo) => { const m = new Mob(id, fixo); nasce({ entity: m }); return m.mao.id }
  assert.equal(vai('minecraft:golden_sword'), 'minecraft:wooden_sword'); assert.equal(vai('mekanismtools:steel_paxel'), 'minecraft:iron_axe'); assert.equal(vai('mekanism:electric_bow'), 'minecraft:bow')
  assert.equal(vai('minecraft:golden_sword', true), 'minecraft:golden_sword'); assert.equal(vai('minecraft:iron_sword'), 'minecraft:iron_sword')
  nasce({ entity: {} })
  F.forEach(i => { const t = troca(i); assert.ok(/^minecraft:((wooden|iron)_(axe|sword|pickaxe|shovel|hoe)|bow)$/.test(t) && !F.includes(t), i + ' ' + t) })
})
test('os infectados não recebem nenhuma, e a chance de tudo o mais fica igual', () => {
  const e = JSON.parse(le('pack/config/improvedmobs/equipment.json')), m = Object.entries(e.MAINHAND)
  Object.entries(e).filter(([k]) => k != '__comment').forEach(([k, v]) => assert.deepEqual(Object.keys(v).filter(i => F.includes(i) || /_paxel$/.test(i)), [], k))   // as pás dobráveis são só do jogador
  // o peso das 44 que saíram foi para a peça parecida que ficou: a soma é a de antes, e TNT, tridente e poção não ficam mais comuns
  assert.equal(m.reduce((s, [, [p]]) => s + p, 0), 381982); assert.ok(Math.abs(m.reduce((s, [, [, q]]) => s + q, 0) - 133.7) < .1)
  assert.deepEqual(e.MAINHAND['minecraft:tnt'].map(Math.round), [5593, 2]); assert.deepEqual(e.MAINHAND['minecraft:trident'].map(Math.round), [4793, 4])
})
test('nada mais do pack cita uma delas', () => {
  // o som de cada material cobre também quem ainda tem a espada de papelão
  const ruim = [], pode = [LISTA, 'pack/kubejs/startup_scripts/sons_armas.js'], anda = d => fs.readdirSync(d, { withFileTypes: true }).forEach(e => {
    const p = path.join(d, e.name), r = path.relative(R, p).replace(/\\/g, '/')
    if (e.isDirectory()) return e.name == 'assets' ? 0 : anda(p)
    if (!/\.(js|json|snbt|toml|mcfunction)$/.test(e.name) || pode.includes(r)) return
    const t = fs.readFileSync(p, 'utf8'); F.forEach(i => { if (t.includes(i) && new RegExp(i + '(?![a-z0-9_])').test(t)) ruim.push(r + ' ' + i) })
  })
  ;['pack/kubejs', 'pack/config', 'pack/defaultconfigs', 'pack/patchouli_books'].filter(d => fs.existsSync(path.join(R, d))).forEach(d => anda(path.join(R, d)))
  assert.deepEqual(ruim, [])
})
