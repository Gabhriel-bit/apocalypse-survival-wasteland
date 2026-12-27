// Dentro da cidade que a via cruza vale a altura da rua do Lost Cities, não a da estrada do papel, que ali não é construída.  node --test testes/unit/via_altura_na_cidade.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa.js')
const s = servidor({}), J = c => JSON.parse(s.v('JSON.stringify(' + c + ')'))
// uma via reta de 1600 blocos para o sul; quarteirões 20 a 40 são cidade no nível 0 (rua em 71, via em 72). A estrada cruza a via em dois lugares, sempre a 60
const monta = cidade => s.v(`(function () {
  var q = [], z; for (z = 20; z <= 40; z++) q.push([0, z, 0, z % 4 == 0 ? 1 : 0])
  VD.r = { larkin: { c: [500, 500], via: 0 }, via: { via: 1, s: 1, p: [[8, 0], [8, 1600]], h: [], calles: ${cidade} ? q : [] }, caminos: [456, 1096].map(z => ({ t: 0, p: [[-200, z], [200, z]], h: [] })) }
  for (z = 0; z <= 100; z++) VD.r.via.h.push(72); VD.r.caminos.forEach(c => { vrMuestras(c.p, 16).forEach(() => { c.h.push(60) }) })
  VD.g = { x0: -4800, z0: -3200, paso: 32, nx: 301, nz: 201, ciudad: [], agua: [], alto: [] }
})()`)
const ys = () => { s.v('vdViaAlto()'); return J('vvAlturas(vvCeldas(VD.r.via.p), VD.r.via.h, vrCruces(vvCeldas(VD.r.via.p)))') }

test('na cidade a via fica na altura da rua, mesmo com uma estrada do papel mais baixa por cima', () => {
  monta(true); const y = ys(); for (let z = 330; z < 650; z++) as.equal(y[z], 71, 'a ' + z + ' a via está a ' + y[z])
})
test('no campo a via continua descendo até a estrada que cruza', () => {
  monta(true); const c = J('vrCruces(vvCeldas(VD.r.via.p))'); as.equal(c[1096], 59); as.equal(ys()[1096], 59); as.notEqual(c[456], 59)
})
test('sem cidade, os dois cruzamentos ficam na altura da estrada', () => { monta(false); const y = ys(); as.equal(y[456], 59); as.equal(y[1096], 59) })
