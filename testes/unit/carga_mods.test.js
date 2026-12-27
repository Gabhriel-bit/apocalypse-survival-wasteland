// Os mods carregam um de cada vez.  node --test testes/unit/carga_mods.test.js
// O Architectury 9.2.14 guarda quem ouve cada evento numa lista sem proteção. Com vários fios, dois mods que se registram juntos podem perder um registro:
// sem o do FTB Teams o jogador entra sem equipe, e o FTB Quests derruba o jogo no primeiro tick.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
const PACK = path.join(__dirname, '..', '..', 'pack'), linhas = fs.readFileSync(path.join(PACK, 'config', 'fml.toml'), 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !l.startsWith('#'))

test('o Forge carrega os mods num fio só', () => assert.ok(linhas.includes('maxThreads = 1')))
test('fml.toml leva só essa chave: o Forge completa o resto e os ajustes de janela não vêm do pack', () => assert.deepEqual(linhas, ['maxThreads = 1']))
