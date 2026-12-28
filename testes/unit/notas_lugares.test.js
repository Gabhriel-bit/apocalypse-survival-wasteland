// O papel de cada lugar: de que móvel sai, uma vez só, e que todo texto existe nos três idiomas.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { carrega, RAIZ } = require('./ambiente')
const s = carrega(['server_scripts/notas_datos.js', 'server_scripts/notas_lugares.js'])
const D = s.global.NOTAS_SITIO
const LOTE = [['farm', 0, 0, 48, 48, [[5, 1, 5], [9, 1, 9]]]]
const conta = () => { const n = {}; return k => n[k] = (n[k] || 0) + 1 }
const nada = () => false, tudo = () => true

test('sai do móvel escolhido e não dos outros enquanto ele está de pé', () => {
  assert.equal(s.notaEscolhe(LOTE, 5, 1, 5, nada, tudo, conta()), 'farm')
  assert.equal(s.notaEscolhe(LOTE, 20, 1, 20, nada, tudo, conta()), null)
  assert.equal(s.notaEscolhe(LOTE, 60, 1, 5, nada, tudo, conta()), null, 'fora do lote')
})
test('se a ruína levou o melhor, passa ao seguinte; se levou todos, sai do que se está revistando', () => {
  assert.equal(s.notaEscolhe(LOTE, 9, 1, 9, nada, (x) => x == 9, conta()), 'farm')
  assert.equal(s.notaEscolhe(LOTE, 20, 1, 20, nada, nada, conta()), 'farm')
})
test('quem revista muitos móveis sem achar o escolhido leva o papel igual', () => {
  const c = conta(), r = []
  for (let i = 0; i < 6; i++) r.push(s.notaEscolhe(LOTE, 20, 1, 20 + i, nada, tudo, c))
  assert.deepEqual(r, [null, null, null, null, null, 'farm'])
})
test('o mesmo texto não sai duas vezes', () => assert.equal(s.notaEscolhe(LOTE, 5, 1, 5, k => k == 'farm', tudo, conta()), null))
test('dois lugares no mesmo prédio: cada um com o seu papel', () => {
  const l = [['church', 0, 0, 48, 48, [[1, 1, 1]]], ['cemetery', 0, 0, 48, 48, [[2, 1, 2]]]]
  assert.equal(s.notaEscolhe(l, 2, 1, 2, nada, tudo, conta()), 'cemetery')
  assert.equal(s.notaEscolhe(l, 1, 1, 1, nada, tudo, conta()), 'church')
})
test('a mesma peça com a parede de outra região usa os mesmos móveis', () => {
  const id = Object.keys(D).find(k => k.startsWith('pueblo_comercios'))
  assert.ok(id); assert.equal(s.notaDados(id.replace('pueblo_', 'ridge_')), D[id]); assert.equal(s.notaDados('nao_existe'), null)
})
test('todo lugar tem móveis dentro do seu pedaço, e a peça existe no pack', () => {
  for (const id in D) {
    // a represa são duas estruturas, não uma peça do Lost Cities
    assert.ok(fs.existsSync(path.join(RAIZ, 'data/apocalypse', id == 'cutler_represa' ? 'structures/cutler_represa_0.nbt' : 'lostcities/multibuildings/' + id + '.json')), id)
    for (const [k, x0, z0, x1, z1, c] of D[id]) {
      assert.ok(c.length >= 2, id + ' ' + k)
      for (const [x, , z] of c) assert.ok(x >= x0 && x < x1 && z >= z0 && z < z1, id + ' ' + k)
    }
  }
})
test('todo papel tem título e texto nos três idiomas, e o livro leva a chave', () => {
  const chaves = new Set(Object.values(D).flat().map(l => l[0]))
  assert.ok(chaves.size >= 44, String(chaves.size))
  for (const i of ['en_us', 'es_es', 'pt_br']) {
    const t = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/apocalypse_story/lang', i + '.json'), 'utf8'))
    for (const k of chaves) for (const q of ['title', 'note']) assert.ok(t[`apocalypse.place.${k}.${q}`], `${i} ${k}.${q}`)
  }
})

// ---- páginas do livro: 14 linhas de 114 pixels, com a largura de letra que está em startup_scripts/notas_paginas.js
const IDIOMAS = ['en_us', 'es_es', 'pt_br']
const T = {}
for (const i of IDIOMAS) T[i] = JSON.parse(fs.readFileSync(path.join(RAIZ, 'assets/apocalypse_story/lang', i + '.json'), 'utf8'))
const PAPEIS = Object.keys(T.en_us).map(k => /^apocalypse\.place\.(\w+)\.note$/.exec(k)).filter(Boolean).map(m => m[1])
const p = carrega(['startup_scripts/notas_paginas.js']).global
const de = k => ({ en_us: T.en_us[`apocalypse.place.${k}.note`], es_es: T.es_es[`apocalypse.place.${k}.note`], pt_br: T.pt_br[`apocalypse.place.${k}.note`] })
const palavras = t => t.split(/\s+/).filter(Boolean)
// a quebra de linha, contada aqui de novo: não vale perguntar ao código se ele mesmo acertou
function linhas(t) {
  let n = 0
  for (const par of t.split('\n')) {
    let x = 0; n++
    for (const w of par.split(' ')) { const a = p.notaLargura(w); if (x && x + 4 + a > 114) { n++; x = a } else x += a + (x ? 4 : 0) }
  }
  return n
}
function confere(textos, nome) {
  const r = p.notaParte(textos)
  assert.ok(r, nome + ': não se deixa partir')
  for (const i of IDIOMAS) {
    assert.equal(r[i].length, r.en_us.length, `${nome} ${i}: mesmo número de páginas em todos os idiomas`)
    r[i].forEach((g, n) => {
      assert.ok(linhas(g) <= 14, `${nome} ${i}: a página ${n + 1} tem ${linhas(g)} linhas`)
      assert.ok(g.trim() == g && g, `${nome} ${i}: página ${n + 1} vazia ou com branco na ponta`)
    })
    assert.deepEqual(palavras(r[i].join('\n')), palavras(textos[i]), `${nome} ${i}: nenhuma palavra se perde nem se parte`)
  }
  return r
}

test('todo papel cabe nas suas páginas, nos três idiomas, sem perder uma palavra', () => {
  assert.ok(PAPEIS.length >= 62, String(PAPEIS.length))
  let mais = 0
  for (const k of PAPEIS) {
    const t = de(k), r = confere(t, k)
    for (const i of IDIOMAS) for (const w of palavras(t[i])) assert.ok(p.notaLargura(w) <= 114, `${k} ${i}: ${w} não cabe numa linha`)
    if (IDIOMAS.every(i => linhas(t[i]) <= 14)) assert.equal(r.en_us.length, 1, k + ': cabe numa página, não se parte')
    else { mais++; for (const i of IDIOMAS) assert.ok(linhas(r[i][r[i].length - 1]) >= 3, `${k} ${i}: a última página só tem o fim: ${r[i][r[i].length - 1]}`) }
  }
  assert.ok(mais >= 12, 'os que passam de 14 linhas: ' + mais)
})
test('cada letra mede o que mede na fonte do pack, e o código de cor não mede nada', () => {
  assert.equal(p.notaLargura('Così il'), 6 + 6 + 6 + 3 + 4 + 2 + 3)
  assert.equal(p.notaLargura('§lAb'), 12)
})
test('corta entre parágrafos; dentro de um só parágrafo, entre linhas; e não deixa a assinatura sozinha', () => {
  const par = 'Uma frase que ocupa mais de uma linha do livro, para medir onde cai o corte da página. '.repeat(3).trim()
  const r = confere({ en_us: `${par}\n\n${par}\n\nJune`, es_es: `${par}\n\n${par}\n\nJune`, pt_br: 'Oi.\n\nTchau.' }, 'dois parágrafos')
  assert.deepEqual([...r.en_us], [par, par + '\n\nJune'])
  assert.deepEqual([...r.pt_br], ['Oi.', 'Tchau.'])
  const um = (par + ' ').repeat(4).trim(), u = confere({ en_us: um, es_es: um, pt_br: um }, 'um parágrafo só')
  assert.ok(u.en_us.length >= 3)
  assert.equal(p.notaParte({ en_us: 'x', es_es: '', pt_br: 'x' }), null, 'falta um idioma')
})
test('o livro pede uma chave por página e o cliente cria todas, em cada idioma', () => {
  const le = { globais: { JsonIO: { readString: a => fs.readFileSync(path.join(RAIZ, a.replace('kubejs/', '')), 'utf8') } } }
  const c = carrega(['startup_scripts/notas_paginas.js', 'server_scripts/notas_lugares.js', 'client_scripts/notas_paginas_textos.js'], le)
  const feitos = {}
  for (const i of ['en_us', 'es_es', 'es_ar', 'pt_br', 'pt_pt']) { feitos[i] = {}; c.nptPoe({ add: (e, k, v) => { feitos[i][k] = v } }, i) }
  for (const k of PAPEIS) {
    const chaves = c.notaChaves(k)
    assert.equal(chaves[0], `apocalypse.place.${k}.note.p1`)
    for (const i in feitos) for (const q of chaves) assert.ok(feitos[i][q], `${i} ${q}`)
  }
  assert.equal(c.notaChaves('foundry').length, 2)
  assert.deepEqual(feitos.es_ar, feitos.es_es); assert.notDeepEqual(feitos.pt_pt, feitos.en_us)
  assert.deepEqual([...c.notaChaves('nao_existe')], ['apocalypse.place.nao_existe.note'], 'sem a conta, o texto inteiro')
})
test('os oito lugares de campo têm o seu papel, e o do celeiro sai lá em cima, no feno', () => {
  const tem = id => D[id].map(l => l[0])
  for (const [id, k] of [['valle_parador', 'diner'], ['cutler_camping', 'campground'], ['cutler_feria', 'playground'], ['valle_helicoptero', 'helicopter'], ['valle_basural_0', 'dump'], ['valle_granero_0', 'barn'], ['valle_granero_1', 'silo'], ['cutler_represa', 'dam']]) assert.deepEqual([...tem(id)], [k], id)
  assert.ok(D.valle_granero_0[0][5].every(c => c[1] == 6))
})
// um mundo de mentira com a represa num canto, girada ou não, e um só móvel de pé
function represa(giro, extra = {}) {
  const c = carrega(['server_scripts/notas_datos.js', 'server_scripts/notas_lugares.js'], { java: { 'mcjty.lostcities.LostCities': { lostCitiesImp: { getLostInfo: () => ({ getChunkInfo: () => ({ getMultiBuildingInfo: () => null }) }) } } }, globais: { VD: { r: { represa: [1000, -500, giro] } }, ...extra } })
  const dados = c.roda('var DADOS = {}; notaGuarda = () => ({ contains: k => k in DADOS, putString: (k, v) => { DADOS[k] = v } }); notaLivro = k => k; var regGuarda = () => ({ contains: () => false }), regChave = (l, x, y, z) => [x, y, z].join(); DADOS')
  c.global.REGISTRO = { TIPO: { movel: 1 } }
  const p = c.global.NOTAS_SITIO.cutler_represa[0][5][0], w = c.notaGira(giro, p[0], p[2]), m = [1000 + w[0], 47 + p[1], -500 + w[1]]
  const level = dim => ({ getServer: () => ({}), getDimension: () => dim, getBlock: (x, y, z) => ({ id: x == m[0] && y == m[1] && z == m[2] ? 'movel' : 'minecraft:air' }) })
  return { c, m, level, dados }
}
test('o papel da represa sai do seu móvel, com a represa em qualquer um dos quatro giros, e uma vez só', () => {
  for (const giro of [0, 1, 2, 3]) {
    const { c, m, level, dados } = represa(giro), pede = (dx, dim) => c.global.notaDoLugar(level(dim || 'minecraft:overworld'), m[0] + dx, m[1], m[2], null)
    assert.equal(pede(500), null, 'longe da represa'); assert.equal(pede(0, 'minecraft:the_nether'), null)
    assert.equal(pede(0), 'dam', 'giro ' + giro); assert.ok(dados.dam); assert.equal(pede(0), null)
    assert.deepEqual([...c.notaDesgira(giro, ...c.notaGira(giro, 7, 3))].map(n => n + 0), [7, 3])
  }
})
test('sem o mapa do vale, a represa não existe e nada falha', () => {
  const { c, m, level } = represa(0, { VD: undefined })
  assert.equal(c.global.notaDoLugar(level('minecraft:overworld'), ...m, null), null); assert.equal(c.global.NOTAS.avisou, false)
})
