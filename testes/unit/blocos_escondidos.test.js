// Blocos fora da lista do JEI: só os combinados, e nenhum que uma quest, um prêmio ou um script do pack peça.   node --test testes/unit/blocos_escondidos.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path')
const { carrega, RAIZ } = require('./ambiente')
const PROVA = JSON.parse(fs.readFileSync(path.join(__dirname, '../integracao/kubejs/provas/blocos_escondidos.json'), 'utf8')).escondidos

test('esconde os 94 combinados, uma vez cada um', () => {
  const s = carrega(['client_scripts/blocos_escondidos_jei.js']), saiu = []
  s.dispara('JEIEvents.hideItems', { hide: i => saiu.push(String(i)) })
  assert.deepEqual([...saiu].sort(), PROVA); assert.equal(saiu.length, 94)
})
test('nenhuma quest, prêmio, receita ou saque do pack nomeia um deles', () => {
  // estes dois só dizem o que dá para revistar no mundo, e a exclusão é da mineração em veio: são blocos, não pedidos
  const LIVRE = /(registro_datos|cuartos_datos)\.js$|excluded_blocks\.json$|blocos_escondidos_jei\.js$|stonebrook_comercios\.json$/
  const re = new RegExp('(?<![\\w:])(' + PROVA.join('|') + ')(?![\\w/])', 'g'), achou = []
  for (const d of ['kubejs/server_scripts', 'kubejs/startup_scripts', 'kubejs/client_scripts', 'kubejs/data', 'config/ftbquests'])
    for (const a of fs.globSync('**/*.{js,json,snbt}', { cwd: path.join(RAIZ, '..', d) })) {
      if (LIVRE.test(a)) continue
      const m = fs.readFileSync(path.join(RAIZ, '..', d, a), 'utf8').match(re)
      if (m) achou.push(d + '/' + a.replace(/\\/g, '/') + ': ' + [...new Set(m)].join(' '))
    }
  assert.deepEqual(achou, [])
})
