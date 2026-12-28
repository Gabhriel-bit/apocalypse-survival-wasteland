// Ferramentas modernas: aço no lugar do diamante, machadinho só de madeira e textos com os nomes novos.  node --test testes/unit/ferramentas_aco.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), le = p => fs.readFileSync(path.join(R, p), 'utf8'), TIPOS = ['axe', 'hoe', 'pickaxe', 'shovel', 'sword']
const feitas = {}, tiradas = []
vm.runInNewContext(le('pack/kubejs/server_scripts/ferramentas_aco.js'), { ServerEvents: { recipes: f => f({
  remove: r => tiradas.push(r.id || 'sai ' + r.output),
  shaped: (saida, forma, chaves) => ({ id(i) { feitas[i] = { saida, forma, chaves } } })
}) } })

test('as cinco de diamante saem de aço e graveto, um lingote por diamante', () => {
  assert.deepEqual(Object.keys(feitas).sort(), TIPOS.map(t => 'apocalypse:aco_' + t))
  const quantos = { axe: 3, pickaxe: 3, sword: 2, shovel: 1, hoe: 2 }
  TIPOS.forEach(t => {
    const r = feitas['apocalypse:aco_' + t]
    assert.equal(r.saida, 'minecraft:diamond_' + t); assert.deepEqual({ ...r.chaves }, { A: '#forge:ingots/steel', G: 'minecraft:stick' })
    assert.equal(r.forma.join('').split('A').length - 1, quantos[t], t)
    assert.equal(new Set(r.forma.map(l => l.length)).size, 1, t + ': linhas do mesmo tamanho')
  })
})
test('a receita de diamante sai, e as de aço que usavam a mesma grade também', () =>
  assert.deepEqual(tiradas.slice().sort(), TIPOS.flatMap(t => ['minecraft:diamond_' + t, 'sai mekanismtools:steel_' + t, 'sai tfmg:steel_' + t]).sort()))
test('nenhum script mexe na receita do machadinho', () => {
  const d = 'pack/kubejs/server_scripts'
  fs.readdirSync(path.join(R, d)).filter(f => f.endsWith('.js')).forEach(f => assert.ok(!/(remove|shaped|shapeless|replaceInput)\([^\n]*minecraft:wooden_axe/.test(le(d + '/' + f)), f))
})
test('missões e guia citam as ferramentas do começo pelo nome novo', () => {
  const G = 'pack/patchouli_books/guia_de_campo/'
  for (const i of ['en_us', 'es_es', 'pt_br']) {
    const n = JSON.parse(le(`pack/kubejs/assets/minecraft/lang/${i}.json`)), q = JSON.parse(le(`pack/kubejs/assets/apocalypse/lang/${i}.json`)), nome = t => n['item.minecraft.' + t]
    const tem = (texto, ...ids) => ids.forEach(t => assert.ok(texto.includes(nome(t)), `${i}: falta "${nome(t)}" em: ${texto.slice(0, 90)}`))
    tem(q['apocalypse.quest.dia_zero.pedra.desc'], 'stone_axe', 'stone_pickaxe', 'wooden_pickaxe')
    tem(q['apocalypse.quest.dia_zero.ferramentas.desc'], 'iron_pickaxe', 'iron_sword')
    tem(le(G + i + '/entries/empezar/primeros_10_minutos.json'), 'stone_axe', 'stone_pickaxe', 'wooden_pickaxe')
    tem(le(G + i + '/entries/empezar/primera_horda.json'), 'iron_sword')
  }
})
