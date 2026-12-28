// A cabeça do Mutant Brute para o TaCZ: mirar na cara desenhada conta de 3 a 40 metros, e o peito não.  node --test testes/unit/cabeca_do_mutant_brute.test.js
const test = require('node:test'), assert = require('node:assert')
const { CMB, cmbTexto } = require('../../pack/kubejs/server_scripts/cabeca_do_mutant_brute.js')
const MEIA = 1.7, OLHO = 1.62      // meia largura da caixa; olhos de quem atira
// onde a bala entra na caixa, mirando num ponto a `alto` do chão e `frente` à frente do centro
const entra = (dist, alto, frente) => OLHO + (alto - OLHO) * (dist - MEIA) / (dist - frente)
// olhos desenhados, medidos no modelo do mod parado e andando: [altura, quanto à frente do centro]
const CARAS = [[2.75, 0.55], [2.93, 0.33], [3.03, 0.42], [2.60, 0.79], [3.05, 0.52], [2.57, 0.80], [2.52, 0.93]]

test('mirar na cara conta como cabeça, de perto e de longe', () => {
  for (const [y, z] of CARAS) for (let d = 3; d <= 40; d += 0.5) { const e = entra(d, y, z); assert.ok(e >= CMB.BAIXO && e < CMB.ALTO, `cara a ${y} m, de ${d} m: entra a ${e.toFixed(2)}`) }
})
test('só com a faixa dos olhos, de perto não contava', () => { assert.ok(entra(4, 2.82, 0) < 2.82 - 0.25) })
test('peito e barriga continuam corpo', () => { for (const y of [1.0, 1.54, 1.9]) for (let d = 3; d <= 40; d++) assert.ok(entra(d, y, 0.3) < CMB.BAIXO) })
test('o texto tem a forma que o TaCZ lê', () => {
  const n = '([-+]?[0-9]*\\.?[0-9]+)', m = cmbTexto().match(new RegExp('^([a-z0-9_.-]+:[a-z0-9/._-]+) *?\\[' + [n, n, n, n, n, n].join(', *?') + ' *?\\]'))
  assert.ok(m); assert.deepEqual(m.slice(1), ['mutantszombies:mutant_brute', '-3', '2.15', '-3', '3', '3.07', '3'])
})
