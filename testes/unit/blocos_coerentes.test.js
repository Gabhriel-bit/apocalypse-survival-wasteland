// Blocos que destoavam: tudo o que os modelos novos citam existe no pack, no Minecraft ou no mod dono; sem cruz vermelha e sem textura que falta.  node --test testes/unit/blocos_coerentes.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const R = path.join(__dirname, '../..'), W = 'pack/resourcepacks/Apocalypse Survival - World/assets/', K = 'pack/kubejs/assets/apocalypse/'
const le = p => JSON.parse(fs.readFileSync(path.join(R, p), 'utf8')), ha = p => fs.existsSync(path.join(R, p))
const lista = fs.readFileSync(path.join(R, 'scripts/a_mano/arte-objetos-blocos.txt'), 'utf8').split('\n').filter(l => l && l[0] !== '#')

test('todo arquivo da lista existe', () => { assert.equal(lista.length, 23); lista.forEach(l => assert.ok(ha(l), l)) })
test('todo modelo e textura nosso que um deles cita existe', () => {
  const vistos = new Set(), modelo = id => {
    if (vistos.has(id) || !id.startsWith('apocalypse:')) return
    vistos.add(id); const d = le(K + 'models/' + id.slice(11) + '.json')
    const filhos = x => { if (x.parent) modelo(x.parent); Object.values(x.children || {}).forEach(filhos) }; filhos(d)
    Object.values(d.textures || {}).filter(t => t.startsWith('apocalypse:')).forEach(t => assert.ok(ha(K + 'textures/' + t.slice(11) + '.png'), id + ' -> ' + t))
  }
  lista.forEach(l => { const d = le(l); if (d.variants) Object.values(d.variants).flat().forEach(v => modelo(v.model)); else modelo(d.parent) })
  assert.equal(vistos.size, 5)
})
test('os blocos com frente giram para os quatro lados', () => {
  for (const b of ['first_aid_box', 'ammo_pile']) { const v = le(W + `nolandoapocalypse/blockstates/${b}.json`).variants; assert.deepEqual(['north', 'east', 'south', 'west'].map(f => v['facing=' + f].y || 0), [0, 90, 180, 270]) }
  // montes de lixo juntos: sem o giro, o mesmo desenho se repete em cima
  assert.deepEqual(le(W + 'radiotowers/blockstates/trashblock.json').variants[''].map(v => v.y || 0), [0, 90, 180, 270])
  assert.equal(Object.keys(le(W + 'car/blockstates/generator.json').variants).length, 8)
})
test('o reforçado do SecurityCraft usa o mesmo desenho do comum', () => {
  const S = W + 'securitycraft/models/block/'
  for (const p of ['noside', 'noside_alt', 'post', 'side', 'side_alt']) assert.equal(le(S + `reinforced_glass_pane_${p}.json`).parent, 'minecraft:block/glass_pane_' + p)
  for (const p of ['cap', 'cap_alt', 'post', 'post_ends', 'side', 'side_alt']) assert.equal(le(S + `reinforced_iron_bars_${p}.json`).parent, 'minecraft:block/iron_bars_' + p)
  assert.deepEqual(le(S + 'reinforced_glass.json').textures, le(W + 'minecraft/models/block/glass.json').textures)
  assert.equal(le(S + 'reinforced_bookshelf.json').parent, 'minecraft:block/bookshelf')
  // sem isto o vidro de um mod sai opaco
  lista.filter(l => /reinforced_(glass|iron)/.test(l) && l.includes('/block/')).forEach(l => assert.match(le(l).render_type, /^(minecraft:)?cutout/, l))
})
test('o gerador troca a argila que não existe mais', () => { for (const e of ['', '_powered']) assert.equal(le(K + `models/block/props/generator${e}.json`).textures['3'], 'minecraft:block/gray_terracotta') })
