const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
// O Apothic Attributes repete em espanhol 41 textos do Apotheosis, na pasta attributeslib, que o jogo lê depois: a nossa tradução precisa estar nas duas.
const le = ns => JSON.parse(fs.readFileSync(path.join(__dirname, '../../pack/kubejs/assets', ns, 'lang/es_es.json'), 'utf8'))
test('os textos repetidos do Apotheosis em espanhol são iguais nas duas pastas', () => {
  const a = le('apotheosis'), b = le('attributeslib')
  const os2 = Object.keys(b).filter(k => k in a)
  assert.equal(os2.length, 41); for (const k of os2) assert.equal(b[k], a[k], k)
  // o resto é do próprio AttributesLib: atributos, efeitos e mortes
  assert.deepEqual(Object.keys(b).filter(k => !(k in a) && !/attributeslib|^(attribute\.name|forge|effect\.minecraft)\./.test(k)), [])
  assert.ok(b['info.apotheosis.spawner.no_silk'] && b['advancements.apotheosis.spawner.root.desc'])
})
