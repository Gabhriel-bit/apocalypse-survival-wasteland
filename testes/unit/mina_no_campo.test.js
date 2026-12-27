// A mina acha lugar no campo mesmo quando perto do ponto pedido só há cidade ou água.  node --test testes/unit/mina_no_campo.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa')
const abre = o => { const s = servidor(Object.assign({ solaEnElCampo: true, edificios: new Proxy({}, { get: () => [2, 2] }) }, o)); s.da('carga', {}); for (let i = 0; i < 60000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1); return s }
const procura = (s, cidade) => { s.ctx.cidade = cidade; return JSON.parse(s.v(`(function () { var l = { q: 'mine', id: 'mina', x: 8, z: 8 }, antes = [vdCampo, vdMoja, vdSinTren, VD.g], n = 0
  VD.usados = {}; VD.g = null; vdMoja = () => false; vdSinTren = () => true; vdCampo = (lv, inf, x, z) => { n++; return !cidade(x, z) }; vdReserva(Utils.server.overworld(), {}, l); vdCampo = antes[0]; vdMoja = antes[1]; vdSinTren = antes[2]; VD.g = antes[3]; return JSON.stringify({ f: l.f || null, x: l.x, z: l.z, n: n }) })()`)) }
test('com cidade em volta até 16 chunks, a mina vai para a borda; antes ficava sem edifício', () => {
  const s = abre(), r = procura(s, (x, z) => Math.max(Math.abs(x), Math.abs(z)) <= 16); as.ok(r.f, 'sem lugar'); as.ok(Math.max(Math.abs(r.f[1]), Math.abs(r.f[2])) <= 18); as.equal(r.x, r.f[1] * 16 + 16)
})
test('com campo perto continua no lugar pedido', () => { const r = procura(abre(), () => false); as.deepEqual(r.f.slice(1), [0, 0]) })
test('sem campo nenhum desiste, sem erro', () => { const s = abre(), r = procura(s, () => true); as.equal(r.f, null); as.deepEqual(s.errores, []) })
