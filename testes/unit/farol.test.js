// Lampião com meia: troca de estado, desenho, o que solta e os nomes.  node --test testes/unit/farol.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const { carrega } = require('./ambiente')
const K = path.join(__dirname, '../../pack/kubejs'), A = K + '/assets/apocalypse', le = f => JSON.parse(fs.readFileSync(f, 'utf8'))
const ID = ['sock_lantern', 'sock_lantern_off'], altura = m => Math.max(...m.elements.slice(0, -2).map(e => e.to[1]))

function bloco(id, p) { return { id: 'apocalypse:' + id, x: 1, y: 2, z: 3, properties: new Map(Object.entries(p)), set(n, q) { this.id = n; this.properties = new Map(Object.entries(q)) } } }
function clica(s, b, muda) {
  const cmds = [], ev = Object.assign({ level: { isClientSide: () => false, dimension: 'minecraft:overworld' }, hand: 'MAIN_HAND', item: { isEmpty: () => true }, player: { isCrouching: () => false, swing() {} }, server: { runCommandSilent: c => cmds.push(c) }, block: b }, muda)
  s.dispara('BlockEvents.rightClicked', ev, String(b.id)); return cmds
}

test('com a mão vazia apaga e acende, sem perder como estava preso', () => {
  const s = carrega(['server_scripts/farol_com_meia.js']), b = bloco('sock_lantern', { hanging: 'true', waterlogged: 'false' })
  assert.equal(clica(s, b).length, 1); assert.equal(b.id, 'apocalypse:sock_lantern_off'); assert.equal(b.properties.get('hanging'), 'true')
  assert.equal(clica(s, b).length, 1); assert.equal(b.id, 'apocalypse:sock_lantern'); assert.equal(b.properties.get('hanging'), 'true')
})
test('com algo na mão, agachado, com a outra mão ou no cliente não muda nada', () => {
  const s = carrega(['server_scripts/farol_com_meia.js'])
  for (const m of [{ item: { isEmpty: () => false } }, { player: { isCrouching: () => true, swing() {} } }, { hand: 'OFF_HAND' }, { level: { isClientSide: () => true, dimension: 'x' } }]) { const b = bloco('sock_lantern', { hanging: 'false', waterlogged: 'false' }); assert.equal(clica(s, b, m).length, 0); assert.equal(b.id, 'apocalypse:sock_lantern') }
})
test('os dois estados têm desenho, e toda textura existe', () => {
  for (const id of ID) {
    const v = le(`${A}/blockstates/${id}.json`).variants; assert.deepEqual(Object.keys(v).sort(), ['hanging=false', 'hanging=true'])
    for (const q of Object.values(v)) { const m = le(`${A}/models/${q.model.split(':')[1]}.json`); for (const t of Object.values(m.textures)) assert.ok(fs.existsSync(`${A}/textures/${t.split(':')[1]}.png`), t); for (const e of m.elements) for (const p of [...e.from, ...e.to]) assert.ok(p >= 0 && p <= 16, id) }
  }
})
test('aceso, o vidro brilha por baixo da meia; apagado, nada brilha', () => {
  const brilha = id => le(`${A}/models/block/${id}.json`).elements.filter(e => e.forge_data && e.forge_data.block_light === 15)
  for (const q of ['sock_lantern', 'sock_lantern_hanging']) { assert.equal(brilha(q).length, 1); assert.equal(brilha(q + '_off').length, 0) }
})
test('mede o que mede um lampião a querosene, igual na mão e no chão', () => {
  const m = le(`${A}/models/block/sock_lantern.json`), L = [0, 2].map(i => Math.max(...m.elements.map(e => e.to[i])) - Math.min(...m.elements.map(e => e.from[i]))); assert.ok(altura(m) / 16 >= .27 && altura(m) / 16 <= .47, String(altura(m) / 16)); assert.ok(Math.max(...L) / 16 <= .45, String(L))
  const d = le(`${A}/models/item/sock_lantern.json`).display; assert.ok(Math.abs(d.thirdperson_righthand.scale[0] * .9375 - 1) < .02)
})
test('o pé da meia mede uns 0,29 m e não tapa a luz nem a alça', () => {
  for (const [q, y] of [['sock_lantern', 0], ['sock_lantern_hanging', 1], ['sock_lantern_off', 0], ['sock_lantern_hanging_off', 1]]) {
    const E = le(`${A}/models/block/${q}.json`).elements, [dobra, ponta] = E.slice(-2), pe = ((dobra.to[2] - dobra.from[2]) - (ponta.to[2] - ponta.from[2]) / 2 + (dobra.to[1] + dobra.from[1]) / 2 - ponta.from[1]) / 16
    assert.ok(pe >= .25 && pe <= .30, q + ' ' + pe); assert.ok(ponta.from[1] >= y + 3.4, 'fica acima do punho'); if (!y) assert.ok(dobra.to[1] <= 6.8, 'cabe a mão debaixo da alça')
  }
})
test('quebrado, devolve o lampião; e tem nome nos três idiomas', () => {
  for (const id of ID) assert.equal(le(`${K}/data/apocalypse/loot_tables/blocks/${id}.json`).pools[0].entries[0].name, 'apocalypse:sock_lantern')
  const n = ['en_us', 'es_es', 'pt_br'].map(l => le(`${K}/assets/apocalypse_farol/lang/${l}.json`)); for (const id of ID) assert.equal(new Set(n.map(x => x['block.apocalypse.' + id])).size, 3)
})
