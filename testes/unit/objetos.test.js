// Itens com modelo próprio: arquivos, licença e tamanho na mão, sem abrir o jogo.  node --test testes/unit/objetos.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const R = path.join(__dirname, '..', '..'), lista = fs.readFileSync(path.join(R, 'scripts/a_mano/arte-objetos-objetos.txt'), 'utf8').split('\n').filter(l => l && l[0] !== '#')
const WORLD = path.join(R, 'pack/resourcepacks/Apocalypse Survival - World/assets'), pasta = n => path.join(['kubejs', 'apocalypse'].includes(n) ? path.join(R, 'pack/kubejs/assets') : WORLD, n)
const modelos = lista.filter(l => /\/models\/item\/.*\.json$/.test(l)), le = f => JSON.parse(fs.readFileSync(f, 'utf8')), parte = id => id.includes(':') ? id.split(':') : ['minecraft', id]
const achata = m => m.parent && !m.elements ? { ...le(path.join(pasta(parte(m.parent)[0]), 'models', parte(m.parent)[1] + '.json')), ...m } : m

test('todo caminho da lista existe', () => { assert.ok(lista.length > 200); lista.forEach(l => assert.ok(fs.existsSync(path.join(R, l)), l)) })
test('todo modelo usa só textura nossa, que existe', () => {
  assert.ok(modelos.length >= 107, 'modelos: ' + modelos.length)
  for (const l of modelos) {
    const m = achata(le(path.join(R, l))); assert.ok(m.elements && m.elements.length, l)
    for (const t of Object.values(m.textures)) { if (t[0] === '#') continue; const [n, r] = parte(t); assert.ok(fs.existsSync(path.join(pasta(n), 'textures', r + '.png')), l + ' -> ' + t) }
  }
})
test('nada passa de 0,8 bloco na mão, no chão ou na moldura', () => {
  for (const l of modelos) {
    const m = achata(le(path.join(R, l))); if (!m.display || !m.display.ground) continue
    const v = m.elements.flatMap(e => [e.from, e.to]), maior = Math.max(...[0, 1, 2].map(k => Math.max(...v.map(p => p[k])) - Math.min(...v.map(p => p[k])))) / 16
    for (const [vista, base] of [['thirdperson_righthand', .9375], ['ground', 1], ['fixed', .5]]) { const s = (m.display[vista].scale || [1])[0]; assert.ok(maior * s * base <= .8, `${l} ${vista}: ${(maior * s * base).toFixed(2)}`) }
  }
})
test('quem troca de desenho no meio do uso continua trocando', () => {
  const troca = (n, r) => (le(path.join(pasta(n), 'models/item', r + '.json')).overrides || []).map(o => o.model)
  assert.deepEqual(troca('legendarysurvivaloverhaul', 'canteen'), ['legendarysurvivaloverhaul:item/canteen_purified'])
  assert.deepEqual(troca('legendarysurvivaloverhaul', 'large_canteen'), ['legendarysurvivaloverhaul:item/large_canteen_purified'])
  assert.deepEqual(troca('minecraft', 'potion'), ['mutantmonsters:item/chemical_x'])
  assert.deepEqual(troca('minecraft', 'splash_potion'), ['mutantmonsters:item/splash_chemical_x'])
})
