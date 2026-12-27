// Onde personagens, encontros e a missão da estrada caem no vale de verdade (apoio_mapa.js). As suítes deles usam lugares fingidos: aqui não.  node --test testes/unit/pessoas_no_vale.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, lee } = require('./apoio_mapa.js')
const s = servidor(); s.da('carga', {}); for (let i = 0; i < 40000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
const P = s.v('VD.r').pueblos, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), corta = (f, a, b) => { const t = lee('server_scripts/' + f), i = t.indexOf(a), j = t.indexOf(b, i); as.ok(i >= 0 && j > i, f + ': ' + a); return t.slice(i, j) }
s.v('PS = {}; EN = {}; RO = {}'); s.v(corta('personas.js', 'PS.lugar = (', 'PS.lugares = (')); s.v(corta('encuentros.js', 'EN.punto = (', 'function enSirve')); s.v(corta('sec_road.js', 'RO.punto = (', 'function roPon'))
s.v('function enSirve(s, x, z) { return { x: x, y: 70, z: z } }')

test('@povoado é o centro daquele povoado', () => { for (const k in P) { const l = s.v(`PS.lugar(null, '@${k}', 'haven')`); as.deepEqual([l.x, l.z], [Math.round(P[k][0]), Math.round(P[k][1])], k) } })
test('?tipo é o lugar construído mais perto do povoado da pessoa', () => {
  as.equal(s.v("VD.r.lugares.filter(l => l.q == 'gas').length > 1"), true); s.v("GAS = VD.r.lugares.filter(l => l.q == 'gas'); ANTES = GAS.map(l => l.f); GAS.forEach(l => { l.f = ['apocalypse:prova', 0, 0] })")
  try { for (const k of ['haven', 'landing', 'gap']) { const l = s.v(`PS.lugar(null, '?gas', '${k}')`); as.ok(l, k); as.equal(dist([l.x, l.z], P[k]).toFixed(), Math.min(...s.v('GAS').map(q => dist([Math.round(q.x), Math.round(q.z)], P[k]))).toFixed(), k) } }
  finally { s.v('GAS.forEach((l, i) => { l.f = ANTES[i] })') }
})
test('os três sítios da missão da estrada ficam separados, entre Larkin e Stonebrook, cada um na sua altura do caminho', () => {
  const FR = { a: .5, b: .76, c: .24 }, o = {}; for (const k in FR) { o[k] = s.v(`RO.punto(${FR[k]}, 0)`); as.ok(o[k] && isFinite(o[k].x) && isFinite(o[k].z), k) }
  const f = k => { const u = dist([o[k].x, o[k].z], P.haven), v = dist([o[k].x, o[k].z], P.ridge); as.ok(u > 150 && v > 150, k + ' dentro de um povoado'); return u / (u + v) }
  for (const k in FR) as.ok(Math.abs(f(k) - FR[k]) < .12, k + ' a ' + f(k)); as.ok(f('c') < f('a') && f('a') < f('b')); for (const [a, b] of ['ab', 'ac', 'bc']) as.ok(dist([o[a].x, o[a].z], [o[b].x, o[b].z]) > 200, a + b)
})
test('um encontro não acontece dentro de um povoado', () => {
  let n = 0; for (const c of s.v('VD.r').caminos.filter(c => c.t < 2)) for (const p of c.p) { const q = s.v(`EN.punto(null, { x: ${p[0]}, z: ${p[1]} }, 48, 76)`); if (!q) continue; n++; for (const k in P) as.ok(Math.abs(q.x - P[k][0]) >= 180 || Math.abs(q.z - P[k][1]) >= 180, k) } as.ok(n > 20, 'pontos ' + n)
})
