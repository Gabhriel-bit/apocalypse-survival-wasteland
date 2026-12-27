// Uma peça pequena (posto, escola, base) que não cabe perto do ponto pedido procura mais longe em vez de ficar sem prédio
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa')
const abre = () => { const s = servidor({ solaEnElCampo: true, edificios: new Proxy({}, { get: () => [3, 3] }) }); s.da('carga', {}); for (let i = 0; i < 60000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1); return s }
// livre(x, z): chunk onde se pode construir; funda: o que responde a tentativa de fundar uma cidade pequena
const procura = (s, livre, funda) => { Object.assign(s.ctx, { livre, funda }); return JSON.parse(s.v(`(function () { var l = { q: 'gas', id: 'posto', x: 8, z: 8 }, antes = [vdLibre, vdCiudadChica], n = 0
  VD.usados = {}; vdLibre = (lv, inf, x, z) => livre(x, z); vdCiudadChica = (lv, ca, q, id) => { n++; if (funda) q.f = [id, 12, 1]; return funda }; vdReserva(Utils.server.overworld(), {}, l); vdLibre = antes[0]; vdCiudadChica = antes[1]; return JSON.stringify({ f: l.f || null, n: n }) })()`)) }
const longe = r => Math.max(Math.abs(r.f[1]), Math.abs(r.f[2]))
test('com lugar perto fica perto e não funda nada', () => { const r = procura(abre(), () => true, false); as.ok(longe(r) <= 5); as.equal(r.n, 0) })
test('sem lugar até 5 chunks, tenta fundar uma cidade pequena, como as peças grandes', () => { const r = procura(abre(), () => false, true); as.equal(r.n, 1); as.equal(r.f[1], 12) })
test('se também não dá para fundar, busca até 24 chunks', () => { const r = procura(abre(), (x, z) => Math.max(Math.abs(x), Math.abs(z)) >= 19, false); as.ok(r.f, 'sem prédio'); as.ok(longe(r) > 16 && longe(r) <= 24) })
test('sem lugar nenhum desiste sem erro', () => { const s = abre(), r = procura(s, () => false, false); as.equal(r.f, null); as.deepEqual(s.errores, []) })
