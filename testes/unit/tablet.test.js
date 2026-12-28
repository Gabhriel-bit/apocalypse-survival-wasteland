// Tela do Field Tablet, com o código de pack/ e uma tela que anota os desenhos: node --test testes/unit/tablet.test.js
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs'), path = require('node:path')
const { tela, capitulos, lang, DADOS, LARGURAS, KUBE } = require('./apoio_tablet')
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

test('capítulos: título escrito e título por chave dão o mesmo número e a mesma ordem', () => {
  const escrito = capitulos([{ titulo: '10 · Patient Zero', sub: 'The end' }, { titulo: '0 · Day Zero', sub: 'First week' }, { titulo: 'Reference' }])
  assert.deepEqual(escrito, { l: [[0, 'Day Zero', 'First week'], [10, 'Patient Zero', 'The end']], erros: [] })
  const chave = capitulos([{ titulo: '{a.z.title}', sub: '{a.z.sub}' }, { titulo: '{a.d.title}' }, { titulo: '{a.r.title}' }, { titulo: '{a.falta.title}' }],
    { 'a.z.title': '10 · Patient Zero', 'a.d.title': '0 · Day Zero', 'a.r.title': 'Reference' })
  assert.deepEqual(chave, { l: [[0, '{a.d.title}', ''], [10, '{a.z.title}', '{a.z.sub}']], erros: [] })
})

test('livro sem capítulo numerado: avisa no log e a tela não quebra', () => {
  assert.equal(capitulos([{ titulo: 'Reference' }]).erros.length, 1)
  const p = tela('en_us')
  p.quadro(com({ atos: [], obj: null }), 'now'); assert.deepEqual(p.erros, [])
})

test('as chaves do livro viram texto no idioma do jogador; texto escrito fica igual', () => {
  const livro = { 'q.c.title': '3 · Aço e Petróleo', 'q.c.sub': 'Aço a 100%', 'q.o.title': '&6Primeiro aço', 'q.o.desc': 'Funda aço.', 'q.t.title': 'Coque' }
  const d = com({ ultimas: ['{q.o.title}', 'Coke oven'] })
  Object.assign(d.atos[3], { nome: '{q.c.title}', sub: '{q.c.sub}' })
  Object.assign(d.obj, { t: '{q.o.title}', desc: '{q.o.desc}' }); d.obj.tarefas[0].t = '{q.t.title}'
  const p = tela('pt_br', false, livro), r = p.s.tbcRecebe(JSON.stringify(d))
  assert.deepEqual([r.atos[3].nome, r.atos[3].sub, r.atos[2].nome, r.ultimas[0], r.ultimas[1], r.atos[3].total], ['Aço e Petróleo', 'Aço a 100%', 'Cogs', 'Primeiro aço', 'Coke oven', 20])
  const t = p.quadro(r, 'now').textos
  for (const x of ['Primeiro aço', 'Funda aço.', 'Coque', 'Steel Ingot']) assert.ok(t.includes(x), x)
  assert.ok(!t.concat(p.quadro(r, 'story').textos).some(x => x.includes('{')))
  assert.deepEqual(JSON.parse(JSON.stringify(p.s.tbcRecebe(JSON.stringify(DADOS)))), DADOS)
})

test('um objetivo só, com as contas do livro', () => {
  const t = tela('en_us').quadro(DADOS, 'now').textos
  assert.equal(t.filter(x => x === 'First steel').length, 1)
  for (const x of ['12/12', '5/16', '6/20', 'Chapter 3: Steel and Oil', 'Take 3 rewards']) assert.ok(t.includes(x), x)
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

test('a tarefa de marcar é um botão na aba Now: manda o id uma vez e, feita, deixa de ser botão', () => {
  for (const l of ['en_us', 'es_es', 'pt_br']) {
    const rotulo = JSON.parse(fs.readFileSync(path.join(KUBE, 'assets/apocalypse/lang', l + '.json'), 'utf8'))['apocalypse.quest.dia_zero.inicio.task1']
    const quests = [{ getCodeString: () => 'Q1', getTasks: () => [{ id: 77, getCodeString: () => 'M1', getTitle: () => ({ getString: () => rotulo }) }] }]
    const obj = (tem, marca) => com({ obj: { id: 'Q1', t: 'The end of the world', desc: 'Here is your plan.', cap: 0, tarefas: [{ id: 'M1', t: '', tem, max: 1, marca }] } })
    const p = tela(l, false, null, quests), r = p.quadro(obj(0, 1), 'now'), op = r.ops.find(o => o[0] === 't' && o[1] === rotulo)
    assert.ok(op, l); assert.deepEqual(r.fora, [])
    p.clica(op[2] + 2, op[3] + 4); p.clica(op[2] + 2, op[3] + 4)
    assert.deepEqual(p.enviados.filter(e => e[0] === 'marca'), [['marca', 77]])
    p.enviados.length = 0; p.quadro(obj(1, 1), 'now'); p.clica(op[2] + 2, op[3] + 4)
    p.quadro(obj(0, 0), 'now'); p.clica(op[2] + 2, op[3] + 4)
    assert.deepEqual(p.enviados.filter(e => e[0] === 'marca'), [])
    const q = tela(l); q.quadro(obj(0, 1), 'now'); q.clica(op[2] + 2, op[3] + 4)      // livro ainda não chegou: não há o que mandar
    assert.deepEqual(q.enviados.filter(e => e[0] === 'marca'), []); assert.deepEqual(q.erros.concat(p.erros), [])
  }
})

test('os prêmios se pegam com um clique; se a conta não baixa, o clique seguinte abre o livro', () => {
  const p = tela('en_us'), clica = n => { const r = p.quadro(com({ premios: n }), 'now'), op = r.ops.find(o => o[0] === 't' && /^Take /.test(o[1])); if (op) p.clica(op[2] + 2, op[3] + 4); return !!op }
  const passa = () => { p.s.TBC.premio = 0 }
  clica(3); assert.equal(p.s.TBC.pedido, 0); clica(3)
  assert.deepEqual(p.enviados, [['premios']], 'dois cliques seguidos mandam um pedido')
  passa(); clica(3); assert.deepEqual(p.enviados, [['premios'], ['livro']])
  passa(); clica(3); assert.deepEqual(p.enviados.at(-1), ['premios'])
  assert.equal(clica(0), false, 'sem prêmio não há botão')
  passa(); p.enviados.length = 0; clica(3); assert.deepEqual(p.enviados, [['premios']], 'prêmio novo, com a mesma conta de antes')
  assert.deepEqual(p.erros, [])
})

test('as primeiras tarefas cabem inteiras na aba Now, com as tarefas embaixo', () => {
  for (const l of IDIOMAS) {
    const t = JSON.parse(fs.readFileSync(path.join(KUBE, 'assets/apocalypse/lang', l + '.json'), 'utf8')), p = tela(l)
    for (const k of ['bancada', 'pedra', 'ferro', 'ferramentas', 'armadura', 'escudo', 'abrigo', 'bandagem', 'cantil', 'agua']) {
      const desc = t['apocalypse.quest.dia_zero.' + k + '.desc']
      const r = p.quadro(com({ obj: { id: 'A', t: t['apocalypse.quest.dia_zero.' + k + '.title'], desc, cap: 0, tarefas: [1, 2].map(i => ({ id: 'T' + i, t: 'Tarefa ' + i, tem: 0, max: 1 })) } }), 'now')
      assert.deepEqual(r.fora, [], l + ' ' + k)
      assert.ok(r.textos.join(' ').includes(desc), l + ' ' + k + ': texto cortado')
      assert.ok(r.textos.includes('Tarefa 2'), l + ' ' + k + ': tarefa fora da tela')
    }
  }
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

// conta da primeira pessoa do jogo (o desenho ocupa de 1 a 15): FOV 70 da mão e braço direito em 0.56, -0.52, -0.72; confere com uma captura de 1920 x 1061
function naMao(d, W, H) {
  const g = Math.PI / 180, [a, b, c] = d.rotation.map(v => v * g), f = H / 2 / Math.tan(35 * g), r = [1e9, 1e9, -1e9, -1e9]
  for (const X of [1, 15]) for (const Y of [1, 15]) for (const Z of [7.5, 8.5]) {
    let [x, y, z] = [X, Y, Z].map((v, i) => (v / 16 - 0.5) * d.scale[i])
    ;[x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]
    ;[x, z] = [x * Math.cos(b) + z * Math.sin(b), z * Math.cos(b) - x * Math.sin(b)]
    ;[y, z] = [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]
    x += d.translation[0] / 16 + 0.56; y += d.translation[1] / 16 - 0.52; z += d.translation[2] / 16 - 0.72
    const px = W / 2 - x / z * f, py = H / 2 + y / z * f
    r[0] = Math.min(r[0], px); r[1] = Math.min(r[1], py); r[2] = Math.max(r[2], px); r[3] = Math.max(r[3], py)
  }
  return r
}

test('na mão o tablet fica no canto, sem tapar a vista nem a barra, e a tela dele tem luz própria', () => {
  const PADRAO = { rotation: [0, -90, 25], translation: [1.13, 3.2, 1.13], scale: [0.68, 0.68, 0.68] }      // item/generated
  const W = 1920, H = 1061, cabe = d => { const [x0, y0, x1, y1] = naMao(d, W, H); return x0 > W * 0.73 && y0 > H * 0.62 && x1 < W && y1 < H * 1.03 }
  const arq = path.join(KUBE, 'assets/kubejs/models/item/field_tablet.json')
  const m = fs.existsSync(arq) ? JSON.parse(fs.readFileSync(arq, 'utf8')) : {}
  assert.ok(!cabe(PADRAO), 'a posição comum tapa a vista')
  assert.ok(cabe((m.display || {}).firstperson_righthand || PADRAO), 'na mão: ' + naMao((m.display || {}).firstperson_righthand || PADRAO, W, H).map(Math.round))
  assert.equal(m.loader, 'forge:item_layers')
  assert.deepEqual(m.forge_data.layers['1'], { block_light: 15, sky_light: 15 })
  for (const t of Object.values(m.textures)) assert.ok(fs.existsSync(path.join(KUBE, 'assets/kubejs/textures', t.replace('kubejs:', '') + '.png')), t)
})
