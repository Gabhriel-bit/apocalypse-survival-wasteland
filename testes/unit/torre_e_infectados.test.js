// Torre sem corações nem Mutant Core, infectados sem armadura do fim do jogo, pedidos da rádio pela metade e gerador que não se leva
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), le = f => fs.readFileSync(path.join(R, f), 'utf8'), K = 'pack/kubejs/'

test('torre: tira só corações e núcleo, e só das mortes dela', () => {
  const src = le(K + 'startup_scripts/torre_monitoramento.js'), g = { torreEhFake: e => e === 'torre' }; vm.runInNewContext(src.slice(src.indexOf('global.TORRE_NAO_DA'), src.indexOf("ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingDropsEvent'")), { global: g })
  const mata = quem => { const l = ['minecraft:rotten_flesh', 'simple_hearts:rotten_heart', 'simple_hearts:rotten_heart_piece', 'kubejs:nucleo_mutante', 'minecraft:iron_ingot']; g.torreTiraDrops({ getSource: () => ({ getActual: () => quem }), getDrops: () => ({ iterator: () => { let i = -1; return { hasNext: () => i + 1 < l.length, next: () => { const k = l[++i]; return { getItem: () => ({ getId: () => k }) } }, remove: () => l.splice(i--, 1) } } }) }); return l }
  assert.deepEqual(mata('torre'), ['minecraft:rotten_flesh', 'minecraft:iron_ingot']); assert.equal(mata('pessoa').length, 5)
  assert.match(le(K + 'server_scripts/drops.js'), /killer == null \|\| global\.torreEhFake\(killer\)/); assert.match(le(K + 'server_scripts/loot_armas.js'), /nucleo_mutante' && global\.torreEhFake\(player\)/)
})
test('infectados: sem netherite, MekaSuit, ósmio nem obsidiana refinada, e a chance de cada outra peça é a de antes', () => {
  const e = JSON.parse(le('pack/config/improvedmobs/equipment.json')), antes = { FEET: 100258, LEGS: 83669, CHEST: 104451, HEAD: 100341 }, sobe = { FEET: 38.5832, LEGS: 34.925, CHEST: 39.4404, HEAD: 38.4701 }
  for (const s in antes) { assert.deepEqual(Object.keys(e[s]).filter(k => /netherite|mekasuit|(osmium|refined_obsidian)_(?!shield)/.test(k)), [], s); assert.equal(Object.values(e[s]).reduce((n, v) => n + v[0], 0), antes[s], s + ': o peso das que saíram foi para a de ferro') ; assert.ok(Math.abs(Object.values(e[s]).reduce((n, v) => n + v[1], 0) - sobe[s]) < 0.001, s + ': e o que sobe com a dificuldade também') }
})
test('rádio pela metade e gerador preso ao lugar', () => {
  const r = le('pack/config/radiotowers-common.toml'); assert.match(r, /^\s*baseZombiesPerWave = 10$/m); assert.match(r, /^\s*zombiesPerTierStep = 5$/m)
  assert.match(le('pack/config/apotheosis/spawner.cfg'), /I:"Spawner Silk Level"=-1/)
})
