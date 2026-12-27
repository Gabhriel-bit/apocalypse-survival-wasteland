// Fornos, prensa e blocos comuns: estados completos e arquivos que existem, sem abrir o jogo.  node --test testes/unit/maquinas.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const R = path.join(__dirname, '..', '..'), WORLD = path.join(R, 'pack/resourcepacks/Apocalypse Survival - World/assets'), KJS = path.join(R, 'pack/kubejs/assets')
const parte = id => id.includes(':') ? id.split(':') : ['minecraft', id], acha = (id, sub, ext) => { const [n, r] = parte(id); return [WORLD, KJS].map(b => path.join(b, n, sub, r + ext)).find(f => fs.existsSync(f)) }
const le = f => JSON.parse(fs.readFileSync(f, 'utf8')), FORNOS = ['minecraft:furnace', 'minecraft:blast_furnace', 'minecraft:smoker', ...['iron', 'gold', 'diamond', 'obsidian'].map(n => `ironfurnaces:${n}_furnace`)]
const textura = m => { const j = le(acha(m, 'models', '.json')); assert.ok(j.elements.length > 1, m); Object.values(j.textures).filter(t => t[0] !== '#').forEach(t => assert.ok(acha(t, 'textures', '.png'), m + ' -> ' + t)) }

test('cada forno tem as quatro direções, ligado e desligado, com três desgastes', () => {
  for (const f of FORNOS) {
    const v = le(acha(f, 'blockstates', '.json')).variants
    for (const d of ['north', 'south', 'east', 'west']) for (const l of ['true', 'false']) {
      const k = Object.keys(v).find(c => c.includes('facing=' + d) && c.includes('lit=' + l)); assert.ok(k, `${f} ${d} ${l}`)
      const q = [].concat(v[k]); assert.equal(new Set(q.map(x => x.model)).size, 3, f); q.forEach(x => { assert.equal(x.model.endsWith('_on'), l === 'true', x.model); textura(x.model) })
    }
  }
})
test('prensa e blocos comuns têm volume e textura', () => ['kubejs:block/ammo_matrix', 'kubejs:block/ammo_matrix_on', 'kubejs:item/sinalizador_amanhecer', ...'bookshelf crafting_table enchanting_table jukebox lantern lantern_hanging tnt torch wall_torch'.split(' ').map(n => 'minecraft:block/' + n)].forEach(textura))
test('a prensa não esconde o bloco ao lado', () => assert.match(fs.readFileSync(path.join(R, 'scripts/gen_ammo_matrix_sm.py'), 'utf8'), /'canOcclude': Byte\(0\)/))
// altura em blocos de um modelo sem peças giradas; medidas reais: lampião 0,45 com a alça e 0,33 de corpo, sinalizador 0,30
const alto = (m, de = -99) => { const v = le(acha(m, 'models', '.json')).elements.filter(e => e.from[1] >= de).flatMap(e => [e.from[1], e.to[1]]); return (Math.max(...v) - Math.min(...v)) / 16 }
test('lampião e sinalizador no tamanho real, e a ponta na altura da chama do jogo', () => {
  assert.ok(Math.abs(alto('minecraft:block/lantern') - .45) < .01)
  assert.ok(Math.abs(alto('minecraft:block/torch', 5) - .30) < .01)
  assert.equal(Math.max(...le(acha('minecraft:block/torch', 'models', '.json')).elements.map(e => e.to[1])), 10)
  for (const n of ['torch', 'lantern']) assert.ok(le(acha('minecraft:item/' + n, 'models', '.json')).elements, n + ' na mão tem caixas próprias')
})
