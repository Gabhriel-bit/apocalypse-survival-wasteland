// A chapa volta a ser lingote e o entulho vira pedregulho: nenhuma volta com prensa, martelo ou desmonte pode dar mais do que gastou.
//   node --test testes/unit/ciclo_ferro_e_pedra.test.js
//   APOC_JARS=<pasta dos mods> confere também as receitas dos mods. Receita que o mod só cria com o jogo aberto não aparece aqui
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const { K, S, le, desmonte, doScript, custo, vale, saidas, temJars, dosJars, receita, ENTRA } = require('./apoio_desmonte')
const CHAPA = /^(create:iron_sheet|immersiveengineering:plate_iron|(#?forge:)?plates\/iron)$/, ENTULHO = /apocalypse:rubble/
const jarros = temJars ? dosJars().l : [], semJars = { skip: !temJars && 'sem APOC_JARS' }

test('as receitas novas não criam ferro nem experiência, e o entulho perde metade', () => {
  const l = doScript('chapa_entulho.js'), chapa = l.find(r => r.sai[0] === 'minecraft:iron_ingot'), pedra = l.find(r => r.sai[0] === 'minecraft:cobblestone'), tags = [], xp = []
  assert.equal(l.length, 2); assert.equal(chapa.sai[1], 1); assert.deepEqual(custo(chapa), { ferro: 1 })
  assert.equal(pedra.sai[1], 2); assert.deepEqual(custo(pedra), { '#apocalypse:rubble': 2 }, 'dois entulhos por pedregulho')
  const seg = new Proxy({}, { get: (t, k) => v => { if (k === 'xp') xp.push(v); return seg } }), faz = f => f(new Proxy({}, { get: (t, k) => k === 'add' ? (t, i) => tags.push([t, i]) : () => seg }))
  vm.runInNewContext(le(path.join(S, 'chapa_entulho.js')), { ServerEvents: { recipes: faz, tags: (t, f) => { assert.equal(t, 'item'); faz(f) } } })
  assert.deepEqual(xp, [0], 'prensar e fundir a mesma chapa não dá níveis')
  assert.deepEqual(tags.sort(), ['full', 'high', 'low', 'mid'].map(t => ['apocalypse:rubble', 'apocalypse:rubble_' + t]))
  const blocos = le(path.join(K, 'startup_scripts/ruina_blocos.js')); tags.forEach(t => assert.ok(blocos.includes("'" + t[1] + "'"), t[1]))
})

test('nada no pack fabrica entulho nem chapa de ferro: a chapa só sai de um lingote, do saque ou de um móvel', () => {
  assert.deepEqual(saidas().filter(x => ENTULHO.test(x[0]) || CHAPA.test(x[0])), [])
  const { D } = desmonte(); assert.ok(!ENTULHO.test(JSON.stringify([D.DA, D.PROPIO])))
  for (const f of fs.globSync('data/**/{recipes,loot_tables}/**/*.json', { cwd: K })) { const t = le(path.join(K, f)); assert.ok(!ENTULHO.test(t), f); if (f.includes('recipes')) assert.ok(!/iron_sheet|plate_iron|plates\/iron/.test(JSON.stringify({ ...JSON.parse(t), materials: 0 })), f) }          // gastar uma chapa pode (M67, RGN); dar, não
})

test('nos mods, toda chapa de ferro custa pelo menos um lingote, e nenhum fabrica entulho', semJars, () => {
  const fazem = []
  for (const [nome, d] of jarros) {
    assert.ok(!ENTULHO.test(JSON.stringify(d)), nome)
    if (!nome.includes('/recipes/') || !d || typeof d !== 'object') continue
    const resto = JSON.stringify(Object.fromEntries(Object.entries(d).filter(([k]) => !ENTRA.includes(k))))
    if (!/create:iron_sheet|plate_iron"|plates\/iron"/.test(resto)) continue
    fazem.push(nome)
    assert.ok(!/"(count|amount)":([2-9]|\d\d)/.test(resto), nome)
    const pede = receita({ ...d, result: { item: 'create:iron_sheet' }, results: undefined, output: undefined })[0]
    assert.ok((custo(pede).ferro || 0) >= 1, nome + ' custa ' + JSON.stringify(custo(pede)))
  }
  assert.equal(fazem.length, 3, fazem.join(' '))      // prensa do Create, martelo e prensa de metal
})

test('as etiquetas de ferro só têm ferro: um lingote mais barato viraria ferro na prensa e no forno', semJars, () => {
  for (const [nome, d] of jarros) if (/^data\/forge\/tags\/items\/(ingots|plates)\/iron\.json$/.test(nome)) for (const v of d.values) assert.deepEqual(vale(String(v.id || v)), { ferro: 1 }, nome + ' ' + JSON.stringify(v))
})
