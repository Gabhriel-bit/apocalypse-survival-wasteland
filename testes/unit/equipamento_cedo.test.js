// O que saía cedo demais: armadura de ósmio, Jetpack, obsidiana refinada e o atalho do mod de compatibilidade entre Mekanism e TFMG.
// No jogo de verdade: testes/integracao/.../zz_int_equipamento_cedo.js.      node --test testes/unit/equipamento_cedo.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = path.join(__dirname, '../..'), le = p => fs.readFileSync(path.join(R, p), 'utf8')
const g = {}; vm.runInNewContext(le('pack/kubejs/startup_scripts/a_ferramentas_retiradas.js'), { global: g })
const T = ['helmet', 'chestplate', 'leggings', 'boots']
// projetos.js com um evento de mentira: o que tira e o que põe, por id
const tira = [], poe = {}, elo = (tipo, dado) => { const o = { keepIngredient: () => o, id: i => { poe[i] = { tipo, dado } } }; return o }
vm.runInNewContext(le('pack/kubejs/server_scripts/projetos.js'), { Item: { of: (i, n) => ({ i, n }) }, Ingredient: { of: i => i }, ServerEvents: { recipes: f => f({
  remove: r => tira.push(r.id), custom: j => elo('custom', j), shaped: (s, p, k) => elo('shaped', { s, p, k }), shapeless: (s, k) => elo('shapeless', { s, k }) }) } })
const toml = le('pack/config/Mekanism/tools.toml').replace(/\r/g, ''), num = k => { const m = toml.match(new RegExp('^\\s*' + k + ' = (\\S+)$', 'm')); return m && Number(m[1]) }

test('só as quatro peças de ósmio saem; o escudo fica', () => assert.deepEqual([...g.APOC_ARMADURAS_RETIRADAS], T.map(t => 'mekanismtools:osmium_' + t)))
test('o Mekanism Tools não a dá a nenhum infectado, e os outros materiais continuam (a lista do Improved Mobs: torre_e_infectados.test.js)', () => {
  const bloco = m => toml.split('[tools.mobArmorSpawnRate.' + m + ']')[1].split('\n\t\t[')[0]
  for (const m of ['osmium', 'refined_obsidian']) for (const t of T) assert.match(bloco(m), new RegExp('\\b' + t + 'Chance = 0\\.0\\n'), m)
  for (const t of T) { assert.match(bloco('osmium'), new RegExp('\\b' + t + 'Chance = 0\\.0\\n')); assert.match(bloco('bronze'), new RegExp('\\b' + t + 'Chance = 1\\.0\\n')) }
  // o mod sorteia um de 6 materiais por igual e 2 deles não dão nada: 0,15 x 4/6 = a chance de 0,1 de sempre
  assert.equal(num('general'), 0.15); assert.equal(['bronze', 'lapis_lazuli', 'osmium', 'refined_glowstone', 'refined_obsidian', 'steel'].filter(m => T.some(t => new RegExp('\\b' + t + 'Chance = 1\\.0').test(bloco(m)))).length, 4)
  assert.match(le('pack/config/improvedmobs/common.toml'), /"Should drop equipment" = false/)
})
test('obsidiana refinada: 22 de armadura, 12 de resistência, e nenhuma peça passa da soma', () => {
  const p = ['Helmet', 'Chestplate', 'Legging', 'Boot'].map(t => num('refined_obsidian' + t + 'Armor'))
  assert.deepEqual(p, [4, 9, 6, 3]); assert.equal(p.reduce((a, b) => a + b), 22); assert.equal(num('refined_obsidianToughness') * 4, 12)
})
test('as 22 receitas que pulavam o Projeto, a Immersive e o Núcleo saem, e só elas', () => {
  const c = tira.filter(i => i.startsWith('mekanism_tfmg_compat:')).map(i => i.split('/recipes/')[1] || i.replace(/^.*?recipes\//, '')).sort()
  const F = ['combining', 'compressing', 'crushing', 'enriching', 'infusing', 'injecting', 'purifying', 'sawing', 'smelting']
  assert.deepEqual(c, ['metallurgic_infuser', 'steel_casing'].concat(...['elite', 'ultimate'].map(n => ['tier_installer/' + n].concat(F.map(f => `factory/${n}/${f}`)))).sort())
  c.forEach(i => assert.ok(tira.includes('mekanism:' + i), i))          // a original também, como antes
  assert.ok(!fs.existsSync(path.join(R, 'pack/config/mekanism_tfmg_compat.toml')))   // desligar o mod traria de volta as originais, mais baratas
})
test('o Jetpack pede a pastilha de polônio e guarda o gás do tanque', () => {
  const j = poe['apocalypse:gates/jetpack'].dado; assert.ok(tira.includes('mekanism:jetpack'))
  assert.equal(j.type, 'mekanism:mek_data'); assert.equal(j.key.P.item, 'mekanism:pellet_polonium'); assert.equal(j.pattern.join('').split('P').length - 1, 1); assert.equal(j.result.item, 'mekanism:jetpack')
  assert.deepEqual([...new Set(j.pattern.join('').replace(/ /g, ''))].sort(), Object.keys(j.key).sort())
})
test('a missão do Jetpack diz o que falta, nos três idiomas, e vem depois do reator', () => {
  const t = l => JSON.parse(le(`pack/kubejs/assets/apocalypse/lang/${l}.json`))['apocalypse.quest.laboratorio.jetpack.desc']
  assert.match(t('en_us'), /Polonium Pellet/); assert.match(t('es_es'), /Trozo de polonio/); assert.match(t('pt_br'), /Pastilha de Polônio/)
  const q = le('pack/config/ftbquests/quests/chapters/laboratorio.snbt'), quest = k => q.split(/\n\t\t\{\n/).find(b => b.includes(`laboratorio.${k}.desc}`)), id = k => quest(k).match(/^\t\t\tid: "(\w+)"/m)[1]
  assert.ok(quest('jetpack').includes(`dependencies: ["${id('turbina')}"]`)); assert.ok(quest('turbina').includes(`dependencies: ["${id('fissao')}"]`))
})
