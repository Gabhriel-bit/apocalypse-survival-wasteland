// Gestos de uma vez só (silencio, asoma, cierra): começam do começo e ficam no último quadro. Usa o mundo de mentira de personas_modelo.test.js.
const { test } = require('node:test')
const assert = require('node:assert/strict')
const { mundo, salto, FPS } = require('./personas_modelo.test.js')
const DUR = { silencio: 2, asoma: 3.6, cierra: 1.5 }

test('o gesto de uma vez começa do começo, não onde o relógio estiver', () => {
  for (const anim of Object.keys(DUR)) for (const espera of [0, 400, 1100]) {
    const w = mundo(); w.espera(espera); for (let i = 0; i < 30; i++) w.quadro('idle', undefined, '7')
    w.quadro(anim, undefined, '7'); assert.ok(w.M.va['7'].t < 0.05, `${anim}: começou em ${w.M.va['7'].t}`)
  }
})
test('acaba uma vez e não recomeça, nem depois de sair da tela', () => {
  for (const anim of Object.keys(DUR)) {
    const w = mundo(); w.quadro('idle', undefined, '7'); let a, mexe = 0; for (let i = 0; i < (DUR[anim] + 0.2) * FPS; i++) { const b = w.quadro(anim, undefined, '7'); if (a) mexe = Math.max(mexe, salto(a, b)); a = b }
    assert.ok(mexe > 0.5, anim + ' se mexe')
    for (let i = 0; i < 200; i++) assert.equal(salto(a, w.quadro(anim, undefined, '7')), 0, anim)
    w.espera(3000); assert.equal(salto(a, w.quadro(anim, undefined, '7')), 0, anim + ' voltou à tela')
    w.quadro('idle', undefined, '7'); w.quadro(anim, undefined, '7'); assert.ok(w.M.va['7'].t < 0.05, 'pedido de novo, faz de novo')
  }
})
