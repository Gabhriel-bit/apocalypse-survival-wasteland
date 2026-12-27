// Ferramentas modernas: modelo, textura, limites do jogo e tamanho na mão.  node --test testes/unit/ferramentas_modernas.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const W = path.join(__dirname, '../../pack/resourcepacks/Apocalypse Survival - World/assets'), D = path.join(__dirname, 'dados')
// uma tabela por lote: { id: comprimento na mão em metros }
const META = Object.assign({}, ...fs.readdirSync(D).filter(f => /^ferramentas_modernas_\d+\.json$/.test(f)).map(f => JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'))))
const modelo = id => { const [n, r] = id.split(':'); return JSON.parse(fs.readFileSync(`${W}/${n}/models/item/${r}.json`, 'utf8')) }
// o que passa do quadrado de 16 px pisa o vizinho no inventário: gira cada canto como o jogo (X, depois Y, depois Z)
function larguraNoInventario(m) {
  const { rotation: r, translation: t, scale: s } = m.display.gui, [a, b, c] = r.map(v => v * Math.PI / 180), P = []
  for (const e of m.elements) for (const x of [e.from[0], e.to[0]]) for (const y of [e.from[1], e.to[1]]) for (const z of [e.from[2], e.to[2]]) {
    let p = [(x - 8) * s[0], (y - 8) * s[1], (z - 8) * s[2]]
    p = [p[0] * Math.cos(c) - p[1] * Math.sin(c), p[0] * Math.sin(c) + p[1] * Math.cos(c), p[2]]
    p = [p[0] * Math.cos(b) + p[2] * Math.sin(b), p[1], -p[0] * Math.sin(b) + p[2] * Math.cos(b)]
    P.push([p[0] + t[0], p[1] * Math.cos(a) - p[2] * Math.sin(a) + t[1]])
  }
  return Math.max(...P.flat().map(Math.abs)) * 2
}
const LUGARES = ['thirdperson_righthand', 'thirdperson_lefthand', 'firstperson_righthand', 'firstperson_lefthand', 'ground', 'gui', 'fixed']

// estes dois mods trocam de modelo por código quando o item está na mão: sem o segundo arquivo o desenho velho volta
test('modelos na mão', () => {
  for (const [id, pai] of [['mutantmonsters:hulk_hammer_in_hand', 'mutantmonsters:item/hulk_hammer'], ['rottencreatures:spear_in_hand', 'rottencreatures:item/apoc/spear']]) if (META[id.replace('_in_hand', '')]) assert.equal(modelo(id).parent, pai)
})
// variantes (arco esticado, besta carregada, vara lançada): cada estado aponta para um modelo que existe e passa nas mesmas contas
test('estados', () => { for (const id of Object.keys(META)) for (const o of modelo(id).overrides || []) confere(modelo(o.model.includes(':') ? o.model.replace(':item/', ':') : 'minecraft:' + o.model.replace('item/', ''))) })
test('há peças na tabela', () => assert.ok(Object.keys(META).length >= 11))
function confere(m) {
  for (const t of Object.values(m.textures)) {
    const [n, r] = t.split(':'), png = fs.readFileSync(`${W}/${n}/textures/${r}.png`), l = png.readUInt32BE(16)
    assert.equal(l, png.readUInt32BE(20), 'textura quadrada'); assert.equal(l & (l - 1), 0, 'lado potência de 2'); assert.ok(l <= 256, 'textura de até 256')
  }
  // fora de -16..32 o jogo recusa o modelo inteiro e mostra o cubo roxo
  for (const e of m.elements) for (let i = 0; i < 3; i++) { assert.ok(e.from[i] >= -16 && e.to[i] <= 32, 'dentro de -16..32'); assert.ok(e.from[i] < e.to[i], 'caixa com volume') }
  for (const e of m.elements) for (const f of Object.values(e.faces)) { assert.ok(f.uv.every(v => v >= 0 && v <= 16), 'uv dentro da textura'); assert.ok(m.textures[f.texture.slice(1)], 'textura declarada') }
  for (const l of LUGARES) assert.ok(m.display[l], 'falta ' + l)
  assert.ok(m.elements.reduce((s, e) => s + Object.keys(e.faces).length, 0) <= 450, 'até 450 faces')
}
for (const id of Object.keys(META)) test(id, () => {
  let m = modelo(id), gui = m
  // o que é muito comprido tem outro modelo, cortado, só para o inventário
  if (m.loader == 'forge:separate_transforms') { gui = modelo(m.perspectives.gui.parent.replace(':item/', ':')); m = modelo(m.base.parent.replace(':item/', ':')); confere(gui) }
  confere(m)
  const w = larguraNoInventario(gui); assert.ok(w <= 16.05, `no inventário ocupa ${w.toFixed(2)} px de 16`); assert.ok(w >= 14, 'pequeno demais no inventário')
  const lado = i => Math.max(...m.elements.map(e => e.to[i])) - Math.min(...m.elements.map(e => e.from[i])), mao = Math.max(lado(0), lado(1), lado(2)) / 16 * m.display.thirdperson_righthand.scale[1] * .9375
  assert.ok(Math.abs(mao / META[id] - 1) <= .1, `na mão mede ${mao.toFixed(2)} m; a meta é ${META[id]} m`)
})
