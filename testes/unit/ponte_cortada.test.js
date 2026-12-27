// Uma ponte cortada por mundo, numa estrada menor: nunca na rota 9, com barreiras dos dois lados, e quem a vê a anota no papel.  node --test testes/unit/ponte_cortada.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, datos, terreno } = require('./apoio_mapa.js')
const s = servidor(); s.da('carga', {}); for (let i = 0; i < 40000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
const R = JSON.parse(s.v('JSON.stringify(VD.r)')), Q = R.sobre.cortado
const eixo = (p, t) => { let m = 1e9; for (const c of R.caminos) if (t(c.t)) for (let i = 1; i < c.p.length; i++) { const [a, b] = [c.p[i - 1], c.p[i]], dx = b[0] - a[0], dz = b[1] - a[1], u = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, Math.hypot(p[0] - a[0] - u * dx, p[1] - a[1] - u * dz)) } return m }
const mundo = r => { const pd = datos(); s.pd.m.forEach((v, k) => pd.m.set(k, v)); ['apoc_ruta_n', 'apoc_sobre', 'apoc_masa'].forEach(k => pd.m.delete(k)); const q = servidor({ pd, fiel: true }); q.da('carga', {}); if (r) q.v(r); return q }
const leitor = (q, x, z) => { const p = q.jugador(x, z); p.persistentData.putString('apoc_mapa', JSON.stringify({ v: 2, hojas: ['ruta'], marcas: [], vistos: [], n: 0 })); p.notas = () => (JSON.parse(p.persistentData.getString('apoc_mapa')).cambios || []).map(c => c[0]); return p }

test('o mundo tem uma ponte cortada, sobre a água, numa estrada menor e longe da rota 9', () => {
  as.deepEqual(s.errores, []); as.ok(Q, 'sem ponte cortada'); as.ok(terreno(Q[0], Q[1]).agua); as.ok(eixo(Q, t => t > 0) < 2); as.ok(eixo(Q, t => t == 0) > 100, 'colada na rota 9')
  for (const c of R.sobre.controles) as.ok(Math.hypot(c[0] - Q[0], c[1] - Q[1]) >= 150); as.deepEqual(R.sobre.puentes.filter(b => b[3]), [Q])
})
test('no meio não há pista nem corrimão, a estrada segue dos dois lados e há uma barreira antes de cada borda', () => {
  const q = mundo(); q.jugador(Q[0], Q[1]); q.tick(2500); as.deepEqual(q.errores, [])
  const l = [...q.bloques].map(([k, b]) => [...k.split(',').map(Number), String(b)]).map(b => [...b, Math.hypot(b[0] - Q[0], b[2] - Q[1])]).filter(b => b[4] < 30), pista = l.filter(b => /planks|concrete|gravel/.test(b[3]) && b[1] >= 62)
  as.equal(l.filter(b => b[4] < 5 && b[1] >= 62 && !/air/.test(b[3])).length, 0, 'ficou pista no meio'); const c = R.caminos.filter(c => c.t).map(c => c.p).find(p => p.some(a => Math.hypot(a[0] - Q[0], a[1] - Q[1]) < 17)), k = c.findIndex(a => Math.hypot(a[0] - Q[0], a[1] - Q[1]) < 17), u = c[Math.min(k + 1, c.length - 1)], w = c[Math.max(k - 1, 0)], d = [u[0] - w[0], u[1] - w[1]], lado = b => Math.sign((b[0] - Q[0]) * d[0] + (b[2] - Q[1]) * d[1])
  for (const g of [-1, 1]) { as.ok(pista.filter(b => b[4] > 8 && lado(b) == g).length > 20, 'a estrada não segue do lado ' + g); as.ok(l.filter(b => /isolationbarrier/.test(b[3]) && lado(b) == g).length >= 1, 'sem barreira do lado ' + g) }
  for (const b of l) if (/trafficcone/.test(b[3])) as.equal(b[3], 'doomsday_decoration:trafficcone', 'o cone não tem direção: com ela o jogo recusa o bloco')
  as.ok(l.some(b => b[4] < 8 && b[1] < 60 && /planks|concrete/.test(b[3])), 'nenhum pedaço no fundo')
})
test('quem passa por ela com o papel a anota; as pontes inteiras da rota 9 não são anotadas', () => {
  const q = mundo(), p = leitor(q, Q[0], Q[1]), b = R.sobre.puentes.find(b => !b[3]), o = leitor(q, b[0], b[1]); q.tick(3500); as.deepEqual(q.errores, []); as.deepEqual(p.notas(), ['cut']); as.deepEqual(o.notas(), [])
})
test('num mundo criado antes não há ponte cortada e nada falha', () => {
  const q = mundo('VD.r.sobre.puentes = VD.r.sobre.puentes.filter(b => !b[3]); delete VD.r.sobre.cortado'), p = leitor(q, Q[0], Q[1]); q.tick(2500); as.deepEqual(q.errores, []); as.deepEqual(p.notas(), [])
  as.ok([...q.bloques].some(([k, b]) => { const [x, y, z] = k.split(',').map(Number); return y >= 62 && Math.hypot(x - Q[0], z - Q[1]) < 3 && !/air/.test(b) }), 'a ponte devia estar inteira')
})
test('sem estrada menor sobre a água não há ponte cortada', () => {
  as.equal(s.v('vlCorte([{ t: 0, p: [[0, 0], [2000, 0]] }], { haven: [0, 0] }, {}, VD.g || { x0: -4800, z0: -3200, paso: 32, nx: 301, nz: 201, agua: [] })'), null)
})
