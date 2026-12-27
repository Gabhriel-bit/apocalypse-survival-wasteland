// Tela do Field Tablet, com o código de pack/ e uma tela que anota os desenhos: node --test testes/unit/tablet.test.js
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path')
const { tela, lang, DADOS, LARGURAS, KUBE } = require('./apoio_tablet')
const com = x => Object.assign(JSON.parse(JSON.stringify(DADOS)), x)
const IDIOMAS = ['en_us', 'es_es', 'pt_br']

test('os três idiomas têm os mesmos textos e os mesmos %s', () => {
  const base = lang('en_us'), marcas = t => (t.match(/%s/g) || []).length
  for (const l of IDIOMAS) {
    const t = lang(l)
    assert.deepEqual(Object.keys(t).sort(), Object.keys(base).sort(), l)
    Object.keys(base).forEach(k => assert.equal(marcas(t[k]), marcas(base[k]), l + ' ' + k))
  }
})

for (const l of IDIOMAS) test('tudo cabe na tela em ' + l, () => {
  const p = tela(l, true)
  const revisa = (q, quem) => {
    assert.deepEqual(q.fora, [], quem)
    q.textos.forEach(t => {
      assert.ok(!t.endsWith('...'), quem + ': cortado: ' + t)
      ;[...t].forEach(c => assert.ok(LARGURAS[c] || LARGURAS[c.normalize('NFD')[0]] || '¿¡'.includes(c), quem + ': a fonte não tem ' + c))
    })
  }
  for (const a of ['now', 'story', 'crew']) revisa(p.quadro(DADOS, a), a)
  revisa(p.quadro(com({ novo: 1 }), 'now'), 'entrou tarde')
  revisa(p.quadro(com({ grupo: [], nomeGrupo: '' }), 'crew'), 'sozinho')
  revisa(p.quadro(com({ obj: null }), 'now'), 'fim da campanha')
  for (const h of [0, 1]) revisa(p.quadro(com({ dia: 399, horda: h }), 'now'), 'horda ' + h)
  const fim = com({ atos: DADOS.atos.map(a => ({ ...a, ok: 1, tudo: 1, feitas: a.total })) })
  for (let i = 0; i < 11; i++) revisa(p.quadro(fim, 'story', i), 'ato ' + i)
  for (const m of ['me', 'radio', 'far']) revisa(p.quadro(com({ grupo: [{ nome: 'Longest_Name_16c', on: 1, sinal: 0, motivo: m }] }), 'crew'), m)
  for (const r of ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']) revisa(p.quadro(com({ grupo: [{ nome: 'Longest_Name_16c', on: 1, sinal: 1, dist: 12340, rumo: r }] }), 'crew'), r)
  assert.deepEqual(p.erros, [])
})

test('um objetivo só, com as contas do livro', () => {
  const t = tela('en_us').quadro(DADOS, 'now').textos
  assert.equal(t.filter(x => x === 'First steel').length, 1)
  for (const x of ['12/12', '5/16', '6/20', 'Chapter 3: Steel and Oil', '3 rewards waiting']) assert.ok(t.includes(x), x)
})

test('"Done" aparece só com o capítulo inteiro, e todo nome de capítulo fica à vista', () => {
  const p = tela('en_us'), t = p.quadro(DADOS, 'story').textos
  DADOS.atos.forEach(a => assert.ok(t.includes(a.nome), a.nome))
  assert.equal(t.filter(x => x === 'Done').length, 3)
  assert.equal(p.quadro(com({ atos: DADOS.atos.map(a => ({ ...a, ok: 1, tudo: 0 })) }), 'story').textos.filter(x => x === 'Done').length, 0)
})

test('o botão abre o livro do FTB; as abas trocam a página', () => {
  const p = tela('en_us')
  p.quadro(DADOS, 'now'); assert.ok(p.clica(158, 183)); assert.deepEqual(p.enviados, [['livro']])
  p.clica(40, 72); assert.equal(p.s.TBC.aba, 'story')
  p.clica(40, 100); assert.equal(p.s.TBC.aba, 'crew')
})

test('sem mapa de papel não há aba Map; com ele, a aba abre aquele mapa', () => {
  assert.ok(!tela('en_us', false).quadro(DADOS, 'now').textos.includes('Map'))
  const p = tela('en_us', true)
  assert.ok(p.quadro(DADOS, 'now').textos.includes('Map'))
  p.clica(40, 128); assert.deepEqual(p.enviados, [['mapa']]); assert.equal(p.s.TBC.aba, 'now')
})

test('quem entrou tarde marca o resumo como lido', () => {
  const p = tela('en_us')
  p.quadro(com({ novo: 1 }), 'now'); p.clica(300, 182)
  assert.deepEqual(p.enviados, [['apoc_tablet_acao', 'resumo']])
})

test('a sujeira é opcional: vai depois do fundo e antes dos textos', () => {
  const p = tela('en_us')
  p.s.global.suciedadDibuja = g => g.ops.push(['s'])
  const t = p.quadro(DADOS, 'now').ops.map(o => o[0])
  assert.ok(t.indexOf('i') < t.indexOf('s') && t.indexOf('s') < t.indexOf('t'))
  p.s.global.suciedadDibuja = () => { throw new Error('quebrou') }
  assert.ok(p.quadro(DADOS, 'now').textos.includes('First steel'))
})

test('os scripts não usam chamadas que o Rhino não resolve no jogo', () => {
  const lista = ['client_scripts/apoc_tela.js', 'client_scripts/tablet_campo.js', 'server_scripts/tablet_campo.js', 'server_scripts/equipe_progresso.js']
  for (const f of lista) {
    const s = fs.readFileSync(path.join(KUBE, f), 'utf8').replace(/\/\/.*$/gm, '')
    for (const mal of [/\bget[XY]Rot\(/, /\.drawString\(/, /java\.lang\.System/, /Math\.PI\b/]) assert.ok(!mal.test(s), f + ': ' + mal)
  }
})
