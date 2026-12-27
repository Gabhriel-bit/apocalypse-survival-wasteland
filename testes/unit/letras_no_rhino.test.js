// No Rhino do pack, texto.charCodeAt(i) devolve um Character do Java e não um número: soma e resto dão NaN, & dá 0 e toda comparação dá falso.
// O node não mostra isso (aqui charCodeAt funciona), por isso a prova é não usar. texto.codePointAt(i) devolve o número.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('fs')
const path = require('path')
const { RAIZ } = require('./ambiente')
const K = RAIZ
const lee = f => fs.readFileSync(path.join(K, f), 'utf8')
const funcao = (f, nome) => { const s = lee(f), i = s.indexOf('function ' + nome + '('); assert.ok(i >= 0, nome); return new Function('return ' + s.slice(i, s.indexOf('\n}', i) + 2))() }

test('nenhum script do pack usa charCodeAt', () => {
  const achados = []
  for (const pasta of ['startup_scripts', 'server_scripts', 'client_scripts']) {
    for (const f of fs.readdirSync(path.join(K, pasta), { recursive: true })) {
      if (!String(f).endsWith('.js')) continue
      lee(path.join(pasta, String(f))).split('\n').forEach((l, i) => { if (/\bcharCodeAt\b/.test(l.split(/(?:^|\s)\/\//)[0])) achados.push(pasta + '/' + f + ':' + (i + 1)) })
    }
  }
  assert.deepEqual(achados, [])
})

// Os valores saíram do Rhino do pack com o script anterior: se mudarem, gemas iguais passam a somar e o equilíbrio do amuleto muda sem ninguém decidir
test('o amuleto guarda os UUID de sempre: duas gemas do mesmo atributo não somam', () => {
  const h = funcao('startup_scripts/amuleto_alerta.js', 'amHash32'), base = '7f3a1c2e-0000-4000-8000-000000000000'
  const u = c => [2166136261, 3735928559, 305419896, 2654435769].map(s => h(base + c, s).toString(16))
  assert.deepEqual(u('/gema/0/1'), ['7d3f866f', '8bba082d', '45f4be68', '2f0a9acb'])
  assert.deepEqual(u('/gema/1/2'), u('/gema/0/1'))
  assert.notDeepEqual(u('/afixo/apotheosis:armor/attribute/blessed/1'), u('/gema/0/1'))
})

test('as torres da superfície guardam a identidade de sempre e só as outras dimensões levam número', () => {
  const s = lee('server_scripts/torre_monitoramento.js')
  assert.match(s, /if \(dim != 'minecraft:overworld'\) for \(var k = 0; k < dim\.length; k\+\+\) h = \(h \* 31 \+ dim\.codePointAt\(k\)\) & 0x3fff/)
})
