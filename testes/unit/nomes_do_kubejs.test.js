// Nomes do Minecraft que o KubeJS troca (RemapForJS): com o nome antigo um campo vem undefined, sem erro, e um método dá
// "Cannot find function" só quando a linha roda. Os testes com dublês não percebem, por isso aqui se lê o texto dos scripts.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { RAIZ } = require('./ambiente')

// A lista (nomes_do_kubejs.json) sai dos jars do pack com scripts/nomes_do_kubejs.py: cada nome trocado ou escondido, com o número de argumentos
const { jars, nomes } = require('./nomes_do_kubejs.json')
const DIRS = ['startup_scripts', 'server_scripts', 'client_scripts']

// Alguns nomes trocados numa classe continuam bons em outra. Esses só passam com o dono que está aqui, conferido um por um.
// A chave é o nome; o valor, o que pode vir antes do ponto, sozinho ou com o arquivo na frente
const PODE = {
  getEntity: [/(^|[^.\w])(e|ev|event)$/, /getMainCamera\(\)$/, /\bblock$/],   // evento do Forge, câmera, bloco do KubeJS. Num DamageSource é getActual()
  getGameTime: [/getLevelData\(\)$/],                                    // LevelData. No level é getTime()
  level: [/amuleto_alerta\.js .*\binst$/, /loot_armas\.js .*\.tier\(\)$/],  // gema do Apotheosis e nível da arma. Na entidade é .level, sem parênteses
  getTag: [/ammo_refill\.js .*\bkey$/],                                  // chave do AE2. No item é getNbt()
  getDirection: [/cine_dibujo\.js .*\bq$/, /tala_se_nota\.js .*\bh$/],     // face de um modelo e do bloco mirado. Na entidade é getHorizontalFacing()
  distanceTo: [/cinturon_corpo\.js .*\bo$/],                             // dois pontos. Entre entidades é distanceToEntity()
  hurt: [/EntityEvents$/]                                                // o evento do KubeJS
}
// Propriedades comuns demais para acusar sempre: só contam depois de uma fonte de dano
const SO_FONTE = ['entity']
// Sobra outra forma com o mesmo número de argumentos, e ela serve: getType() dá o id em texto, distanceToSqr(entidade) vira posição, append(texto)...
// isAlliedTo é a exceção: a forma que sobra pede um time, e não uma entidade
const SOBRECARGA = o => o.sobrecarga && o.nome != 'isAlliedTo'
const IGNORA = ['items', 'tag']                                          // .items e .tag são de qualquer objeto nosso

// apaga comentários e o conteúdo dos textos sem mudar a posição de nada
function limpa(s) {
  let r = '', q = null
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c == '\\' && i + 1 < s.length) { r += '__'; i++; continue }
      if (c == q || c == '\n' && q != '`') { q = null; r += c } else r += c == '\n' ? c : '_'
    } else if (c == '/' && s[i + 1] == '/' && !/[:\\]/.test(s[i - 1] || ' ')) { while (i < s.length && s[i] != '\n') { r += ' '; i++ } i-- }
    else if (c == '/' && s[i + 1] == '*') { const f = s.indexOf('*/', i + 2), g = f < 0 ? s.length : f + 2; r += s.slice(i, g).replace(/[^\n]/g, ' '); i = g - 1 }
    else { if (c == "'" || c == '"' || c == '`') q = c; r += c }
  }
  return r
}
// quantos argumentos tem a chamada cujo "(" está em i
function quantos(s, i) {
  let d = 0, n = 0, vazio = true
  for (; i < s.length; i++) {
    const c = s[i]
    if (c == '(' || c == '[' || c == '{') { if (d++) vazio = false } else if (c == ')' || c == ']' || c == '}') { if (!--d) return vazio ? 0 : n + 1 } else if (c == ',' && d == 1) n++; else if (!/\s/.test(c)) vazio = false
  }
  return -1
}
// onde um objeto usa a forma curta { a, b }: o Rhino recusa o arquivo inteiro ("invalid object initializer") e o node aceita
function abreviados(s) {
  const pilha = [], ruins = []
  for (let i = 0; i < s.length; i++) {
    const c = s[i], topo = pilha[pilha.length - 1]
    if (c == '(' || c == '[' || c == '{') pilha.push({ objeto: c == '{' && /([(,[=:?&|]|\breturn)\s*$/.test(s.slice(Math.max(0, i - 40), i)), desde: i + 1, achados: [] })
    else if (topo && (c == ',' || c == '}') && topo.objeto) {
      const m = s.slice(topo.desde, i).match(/^(\s*)[A-Za-z_$][\w$]*\s*$/)
      if (m) topo.achados.push(topo.desde + m[1].length)
      topo.desde = i + 1
    }
    if (c == ')' || c == ']' || c == '}') {
      const f = pilha.pop()
      if (f && !/^\s*(=(?!=)|\)\s*(=>|\{))/.test(s.slice(i + 1, i + 40))) ruins.push(...f.achados)   // depois de "=" ou "=>" é desestruturação
    }
  }
  return ruins
}
function acusa(arquivo, texto) {
  const s = limpa(texto), ruins = []
  const poe = (i, oque) => ruins.push(arquivo + ':' + s.slice(0, i).split('\n').length + ' ' + oque)
  for (const o of nomes) {
    if (SOBRECARGA(o) || IGNORA.includes(o.nome)) continue
    const prop = o.args == 'prop'
    for (const m of s.matchAll(new RegExp('\\.' + o.nome.replace(/\$/g, '\\$') + (prop ? '(?![\\w$]|\\s*\\()' : '\\s*\\('), 'g'))) {
      if (!prop && quantos(s, m.index + m[0].length - 1) != o.args) continue
      const antes = arquivo.split('/').pop() + ' ' + s.slice(s.lastIndexOf('\n', m.index) + 1, m.index).replace(/\?$/, '')
      if (SO_FONTE.includes(o.nome) && !/(source|fonte|\bsrc)(\(\))?$/i.test(antes)) continue
      if ((PODE[o.nome] || []).some(r => r.test(antes))) continue
      poe(m.index, o.nome + (prop ? '' : '()') + (o.novo ? ' agora é ' + o.novo + (prop ? '' : '()') : ' está escondido: use ' + o.nome + ' sem parênteses'))
    }
  }
  // a lista de jogadores e de entidades é do Java: o forEach dela dá só o elemento, e o índice vem undefined
  for (const m of s.matchAll(/(\.players|getPlayers\(\)|getEntities\(\)|\.entities)\.forEach\(\s*(\(\s*\w+\s*,|function\s*\(\s*\w+\s*,)/g)) poe(m.index, 'o forEach de uma lista do Java não dá o índice')
  for (const i of abreviados(s)) poe(i, 'o Rhino não lê { a, b }: escreva { a: a, b: b }')
  return ruins
}

test('nenhum script do pack usa um nome que o KubeJS trocou ou escondeu', () => {
  const ruins = []
  for (const d of DIRS) for (const f of fs.readdirSync(path.join(RAIZ, d)).filter(f => f.endsWith('.js'))) ruins.push(...acusa(d + '/' + f, fs.readFileSync(path.join(RAIZ, d, f), 'utf8')))
  assert.deepEqual(ruins, [])
})
test('nem as provas que rodam dentro do servidor', () => {
  const raiz = path.join(__dirname, '../integracao/kubejs'), ruins = []
  for (const d of DIRS) if (fs.existsSync(path.join(raiz, d))) for (const f of fs.readdirSync(path.join(raiz, d)).filter(f => f.endsWith('.js'))) ruins.push(...acusa('integracao/' + f, fs.readFileSync(path.join(raiz, d, f), 'utf8')))
  assert.deepEqual(ruins, [])
})
test('a busca acusa cada falha que já aconteceu, e deixa passar o que está certo', () => {
  const ruim = ['Number(e.tickCount)', 'p.clearFire()', 'p.closeContainer()', 'Client.level.players().forEach(p => 0)', 'e.getYRot()', 'e.setXRot(v.pitch)', 'event.source.getEntity()', 'event.source.entity', 'z.hurt(a, f(1, 2))',
    'pilha.hasTag()', 'pilha.getTag()', 'e.level().isClientSide()', 'p.push(0, 1, 0)', 'e.setDeltaMovement(0, 0, 0)', 'a.isAlliedTo(b)', 's.players.forEach((p, i) => 0)', 'e.level.getGameTime()', 'e.getUUID()',
    'module.exports = { tsnAvanza }', 'f({ a: 1, b })', 'return { b, c: [1, 2] }']
  for (const l of ruim) assert.equal(acusa('x.js', l).length, 1, l)
  const bom = ['Number(e.age)', 'l.push(a)', 'l.push(f(a, b), "x, y")', "i.hasTag('forge:ingots')", 'event.getEntity()', 'e.entity.level', 'EntityEvents.hurt("minecraft:player", e => 0)', 'e.getType()', 's.players.forEach(p => 0)',
    'nossos.forEach((p, i) => 0)', "x('a.tickCount') // p.clearFire()", 'lv.getLevelData().getGameTime()', "'http://a' + e.age",
    'x = { a: a, b: [c, d], e: f(g, h) }', 'if (a) { b }', 'x => { y }', 'const { a, b } = c', '[a, b]', 'x = {}']
  for (const l of bom) assert.deepEqual(acusa('x.js', l), [], l)
})
test('a lista foi tirada das versões do KubeJS e do Rhino que estão no pack', () => {
  const pw = ['rhino', 'kubejs'].map(m => fs.readFileSync(path.join(RAIZ, '../mods', m + '.pw.toml'), 'utf8').match(/^filename = "(.*)"/m)[1])
  assert.deepEqual(jars, pw, 'atualizou um dos dois? Rode scripts/nomes_do_kubejs.py')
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
