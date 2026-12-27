// Objetos do saque com modelo próprio: arquivos, limites do jogo, tamanho na mão, relógio e bússola.  node --test testes/unit/saque.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const W = path.join(__dirname, '../../pack/resourcepacks/Apocalypse Survival - World/assets'), REAL = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados/saque.json'), 'utf8'))
const modelo = id => { const [n, r] = id.split(':'); return JSON.parse(fs.readFileSync(`${W}/${n}/models/item/${r}.json`, 'utf8')) }, curto = m => m.replace(':item/', ':')
const achata = m => m.parent ? { ...achata(modelo(curto(m.parent))), ...m, textures: { ...achata(modelo(curto(m.parent))).textures, ...m.textures } } : m

function confere(id) {
  const m = achata(modelo(id)); assert.ok(m.elements.length > 0)
  for (const t of Object.values(m.textures)) { const [n, r] = t.split(':'); assert.ok(fs.existsSync(`${W}/${n}/textures/${r}.png`), t) }
  for (const e of m.elements) { for (let i = 0; i < 3; i++) assert.ok(e.from[i] >= -16 && e.to[i] <= 32 && e.from[i] <= e.to[i]); for (const f of Object.values(e.faces)) { assert.ok(m.textures[f.texture.slice(1)], f.texture); assert.ok(f.uv.every(v => v >= 0 && v <= 16)) } }
  for (const v of ['thirdperson_righthand', 'firstperson_righthand', 'ground', 'gui', 'fixed']) assert.ok(m.display[v], 'falta ' + v)
  return m
}
test('69 objetos', () => assert.equal(Object.keys(REAL).length, 69))
for (const id of Object.keys(REAL)) test(id, () => {
  // o que é muito pequeno vai a 0,16 m para se distinguir; o resto, no máximo 1,45 vez o real
  const m = confere(id), lado = i => Math.max(...m.elements.map(e => e.to[i])) - Math.min(...m.elements.map(e => e.from[i])), mao = Math.max(lado(0), lado(1), lado(2)) / 16 * m.display.thirdperson_righthand.scale[0] * .9375
  assert.ok(mao >= .08 && mao <= Math.max(.2, REAL[id] * 1.45), `na mão mede ${mao.toFixed(2)} m; o real é ${REAL[id]}`)
})
test('o relógio marca as 24 horas', () => {
  const o = modelo('minecraft:clock').overrides; assert.equal(o.length, 24)
  o.forEach((p, i) => { assert.ok(Math.abs(p.predicate['minecraft:time'] - i / 24) < 1e-4); confere(curto(p.model)) })
  assert.equal(new Set(o.map(p => p.model)).size, 24)
})
test('a bússola aponta 16 rumos, sem buraco na volta', () => {
  const o = modelo('minecraft:compass').overrides; o.forEach(p => confere(curto(p.model))); assert.equal(new Set(o.map(p => p.model)).size, 16)
  const a = o.map(p => p.predicate['minecraft:angle']); assert.equal(a[0], 0); a.forEach((v, i) => assert.ok(!i || v > a[i - 1])); assert.equal(o.at(-1).model, o[0].model)
})
test('a lã branca muda só como item; o bloco fica como estava', () => assert.ok(!fs.existsSync(`${W}/minecraft/models/block/white_wool.json`)))
