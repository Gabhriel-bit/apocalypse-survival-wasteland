const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
// O Apothic Attributes repete em espanhol 41 textos do Apotheosis, na pasta attributeslib, que o jogo lê depois: a nossa tradução precisa estar nas duas.
const le = ns => JSON.parse(fs.readFileSync(path.join(__dirname, '../../pack/kubejs/assets', ns, 'lang/es_es.json'), 'utf8'))
test('os textos repetidos do Apotheosis em espanhol são iguais nas duas pastas', () => {
  const a = le('apotheosis'), b = le('attributeslib')
  assert.equal(Object.keys(b).length, 41); for (const k of Object.keys(b)) assert.equal(b[k], a[k], k)
  assert.ok(b['info.apotheosis.spawner.no_silk'] && b['advancements.apotheosis.spawner.root.desc'])
})
