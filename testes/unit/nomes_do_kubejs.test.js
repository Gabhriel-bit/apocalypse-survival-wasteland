// Nomes do Minecraft que o KubeJS troca (RemapForJS): com o nome antigo um campo vem undefined, sem erro, e um método dá
// "Cannot find function" só quando a linha roda. Os testes com dublês não percebem, por isso aqui se lê o texto dos scripts.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { RAIZ } = require('./ambiente')

const TROCADO = {
  tickCount: 'age', 'clearFire(': 'extinguish()', 'getUUID(': 'getUuid()', 'getScoreboardName(': 'getUsername()', 'setGlowingTag(': 'setGlowing()',
  'isAlliedTo(': 'isOnSameTeam()', 'getMsgId(': 'getType()', 'getDirectEntity(': 'getImmediate()', 'closeContainer(': 'closeMenu()',
  'level.players(': 'level.players, sem parênteses'
}
test('nenhum script usa um nome que o KubeJS trocou', () => {
  const ruins = []
  for (const d of ['startup_scripts', 'server_scripts', 'client_scripts']) for (const f of fs.readdirSync(path.join(RAIZ, d)).filter(f => f.endsWith('.js'))) {
    fs.readFileSync(path.join(RAIZ, d, f), 'utf8').split('\n').forEach((l, i) => {
      const codigo = l.replace(/(^|\s)\/\/.*$/, '')
      for (const n in TROCADO) if (codigo.includes('.' + n)) ruins.push(d + '/' + f + ':' + (i + 1) + ' ' + n + ' agora é ' + TROCADO[n])
    })
  }
  assert.deepEqual(ruins, [])
})

// o filtro de classes do KubeJS recusa estas: o Java.loadClass dá erro, e num evento de tick isso se repete para sempre
test('nenhum script carrega uma classe que o KubeJS recusa', () => {
  const ruins = []
  for (const d of ['startup_scripts', 'server_scripts', 'client_scripts']) for (const f of fs.readdirSync(path.join(RAIZ, d)).filter(f => f.endsWith('.js'))) {
    const m = fs.readFileSync(path.join(RAIZ, d, f), 'utf8').match(/loadClass\('java\.(lang\.(System|Thread|Runtime|Process\w*|ClassLoader|reflect[\w.]*)|io|nio|net)\b[^']*'/g)
    if (m) ruins.push(d + '/' + f + ' ' + m.join(' '))
  }
  assert.deepEqual(ruins, [])
})
