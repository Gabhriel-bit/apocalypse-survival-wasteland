// Onde personagens, encontros e a missão da estrada caem no vale de verdade (apoio_mapa.js). As suítes deles usam lugares fingidos: aqui não.  node --test testes/unit/pessoas_no_vale.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, lee } = require('./apoio_mapa.js')
const s = servidor(); s.da('carga', {}); for (let i = 0; i < 40000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
const P = s.v('VD.r').pueblos, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), corta = (f, a, b) => { const t = lee('server_scripts/' + f), i = t.indexOf(a), j = t.indexOf(b, i); as.ok(i >= 0 && j > i, f + ': ' + a); return t.slice(i, j) }
s.v('PS = {}; EN = {}; RO = { PRUEBA: 7, veces: 0 }'); s.v(corta('personas.js', 'PS.lugar = (', 'PS.lugares = (')); s.v(corta('encuentros.js', 'EN.punto = (', 'function enSirve')); s.v(corta('sec_road.js', 'function roBase(', 'function roPon'))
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
test('enquanto o vale se calcula não há encontro: os lugares ainda não têm prédio e não daria para desviar deles', () => {
  const c = s.v('VD.r').caminos.filter(c => c.t < 2).flatMap(c => c.p).find(p => s.v(`EN.punto(null, { x: ${p[0]}, z: ${p[1]} }, 48, 76)`)); as.ok(c)
  s.v('VD.C = {}'); try { as.equal(s.v(`EN.punto(null, { x: ${c[0]}, z: ${c[1]} }, 48, 76)`), null) } finally { s.v('VD.C = null') }
})

// ---------- custo: o sec_road.js inteiro, batendo tick a tick como no jogo ----------
const longe = q => { q.jugador(3000, -3000).isSpectator = () => false }, estrada = () => {
  const q = servidor({ pd: s.pd }); q.da('carga', {}); as.ok(q.v('VD.r && !VD.C && !VD.falta')); q.v('SC = { tick: {}, mundo: () => false, dist: () => 1e9, hecho: () => true, evento: () => {} }; PS = { piso: () => null }; PS_Pos = function () {}; psPisoEn = () => null; psCargado = () => true')
  q.v(corta('personas.js', 'function psCerca(', '\n')); q.v(lee('server_scripts/sec_road.js')); q.v('N = 0; roda = (n) => { for (var i = 0; i < n; i++) SC.tick.road(Utils.server, ++N) }'); return q
}
test('os pontos da estrada são calculados uma vez só por mundo, e só quando há alguém na superfície', () => {
  const q = estrada(); q.v('roda(200)'); as.equal(q.v('RO.veces'), 0, 'sem jogadores não calcula'); longe(q)
  q.v('roda(200)'); as.equal(q.v('RO.veces'), 1); q.v('L = RO.mem.f[0.5]; roda(4000)'); as.equal(q.v('RO.veces'), 1, 'recalculou em ticks seguidos'); as.ok(q.v('L === RO.mem.f[0.5] && L.length <= 13 && Object.keys(RO.mem.f).length == 3'))
  as.ok(q.v('Object.keys(RO.mem.f).every(k => RO.mem.f[k].every((p, i, l) => isFinite(p.n) && isFinite(p.x) && isFinite(p.z) && (!i || l[i - 1].n <= p.n)))'), 'lista fora de ordem ou com o que não é número')
  q.v('VD.r = JSON.parse(JSON.stringify(VD.r)); roda(40)'); as.equal(q.v('RO.veces'), 2, 'um vale novo se calcula de novo')
})
test('com um povoado mal lido não há pontos, em vez de uma lista de NaN', () => { const q = estrada(); longe(q); q.v('VD.r = JSON.parse(JSON.stringify(VD.r)); VD.r.pueblos.haven = {}; roda(400)'); as.equal(q.v('RO.punto(0.5, 0)'), null); as.equal(q.v('RO.mem.o.length'), 0); as.equal(q.v('RO.veces'), 1) })
test('custo com o vale calculado: a primeira vez cabe num instante e dez minutos de jogo depois não pesam', t => {
  const q = estrada(); longe(q); const mede = n => { const a = performance.now(); q.v(`roda(${n})`); return performance.now() - a }, uma = mede(20), resto = mede(12000)
  t.diagnostic(`primeira vez ${uma.toFixed(1)} ms; 12000 ticks ${resto.toFixed(1)} ms`); as.ok(uma < 400, 'primeira ' + uma); as.ok(resto < 600, 'dez minutos ' + resto)
})

// Os lugares aparecem na lista antes de ter prédio: quem pergunta nesse meio tempo iria para o segundo da lista e ficaria lá gravado
test('enquanto o vale se calcula ninguém recebe lugar', () => {
  const q = servidor(); q.v('PS = {}'); q.v(corta('personas.js', 'PS.lugar = (', 'PS.lugares = (')); q.da('carga', {}); let meias = 0
  for (let i = 0; i < 40000 && q.v('VD.C != null'); i++) { if (q.v('!!VD.r')) { meias++; as.equal(q.v("PS.lugar(null, '?gas') || PS.lugar(null, '@mills')"), null) } q.tick(1) }
  as.ok(meias > 0); as.ok(q.v("PS.lugar(null, '@mills')"))
})
