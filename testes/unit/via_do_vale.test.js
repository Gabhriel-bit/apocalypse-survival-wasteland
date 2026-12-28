// A via do vale: curvas e rampas do Create, sem abrir o jogo.  node --test testes/unit/via_do_vale.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), path = require('node:path'), { servidor, lee, B } = require('./apoio_mapa.js'), V = require(path.join(B, 'server_scripts/a_valle_via.js'))
const LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]], giros = LADOS.flatMap(u => LADOS.filter(v => !u[0] != !v[0]).map(v => [u, v]))
const linha = (u, v) => { const a = [5 + u[0] * 40, 7 + u[1] * 40], b = [a[0] + 24 * (u[0] + v[0]), a[1] + 24 * (u[1] + v[1])]; return V.vvCeldas([[5, 7], a, b, [b[0] + v[0] * 40, b[1] + v[1] * 40]]) }
const pontos = (l, ys, t) => t.map(i => [l[i][0], ys[i] + 1, l[i][1], l[i][2], l[i][3]])
const dados = t => { const q = JSON.parse(t.replace(/(-?[\d.]+)[db]\b/g, '$1').replace(/([A-Za-z]+):/g, '"$1":')).Connections[0]; return { p: q.Positions.map(e => [e.X, e.Y, e.Z]), s: q.Starts.map(e => e.V), a: q.Axes.map(e => e.V) } }

test('a curva é contínua, não repete bloco e segue o arco que o Create desenha, nos oito giros', () => {
  for (const [u, v] of giros) {
    const l = linha(u, v), i = l.findIndex(c => !c[4]), j = l.findLastIndex(c => !c[4]) + 1; as.equal(new Set(l.map(c => c[0] + ',' + c[1])).size, l.length)
    for (let k = 1; k < l.length; k++) as.equal(Math.abs(l[k][0] - l[k - 1][0]) + Math.abs(l[k][1] - l[k - 1][1]), 1, 'salto em ' + k)
    // centro do arco: 23,5 blocos para o lado de v a partir da borda do primeiro bloco
    const c = [l[i][0] + .5 + u[0] * .5 + v[0] * 23.5, l[i][1] + .5 + u[1] * .5 + v[1] * 23.5]
    for (let k = i + 1; k < j; k++) as.ok(Math.abs(Math.hypot(l[k][0] + .5 - c[0], l[k][1] + .5 - c[1]) - 23.5) < 1.2, 'fora do arco em ' + k)
  }
})
test('a união começa e termina na borda do bloco, de frente uma para a outra', () => {
  for (const [u, v] of giros) {
    const l = linha(u, v), ys = V.vvAlturas(l, Array(12).fill(64)), t = V.vvTramos(l, ys); as.equal(t.length, 1)
    const [a, b] = pontos(l, ys, t[0]), q = dados(V.vvUnion(a, b)); as.deepEqual(q.p, [[0, 0, 0], [b[0] - a[0], 0, b[2] - a[2]]])
    as.deepEqual(q.s[0], [.5 + u[0] / 2, 0, .5 + u[1] / 2]); as.deepEqual(q.s[1], [b[0] - a[0] + .5 - v[0] / 2, 0, b[2] - a[2] + .5 - v[1] / 2]); as.deepEqual(q.a.map(e => e.map(n => n + 0)), [[u[0], 0, u[1]], [-v[0] + 0, 0, -v[1] + 0]])
    // a outra ponta guarda o mesmo trecho visto do outro lado, no mesmo lugar do mundo
    const w = dados(V.vvUnion(a, b, 1)), abs = (e, p) => e.map((n, i) => n + p[i]); as.deepEqual(w.a.map(e => e.map(n => n + 0)), [q.a[1], q.a[0]].map(e => e.map(n => n + 0))); as.deepEqual(w.s.map(e => abs(e, b)), [q.s[1], q.s[0]].map(e => abs(e, a))); as.match(V.vvUnion(a, b, 1), /Primary:0b/); as.match(V.vvUnion(a, b), /Primary:1b/)
    const f = V.vvForma(l, t); f.forEach((e, k) => as.equal(e, k > t[0][0] && k < t[0][1] ? null : l[k][2] ? 'xo' : 'zo'))
  }
})
test('a rampa sobe um bloco em oito, só em reta, e o balastro não enterra a via nem a deixa no ar', () => {
  for (const s of [1, -1]) {
    const l = linha([0, 1], [1, 0]), h = Array(12).fill(0).map((_, i) => 70 + s * 1.7 * i), ys = V.vvAlturas(l, h), t = V.vvTramos(l, ys), r = t.filter(e => ys[e[0]] != ys[e[1]]); as.ok(r.length > 5)
    let fim = -1; for (const e of t.slice().sort((a, b) => a[0] - b[0])) { as.ok(e[0] > fim, 'dois trechos no mesmo bloco'); fim = e[1] }
    for (const [a, b] of r) {
      as.equal(b - a, 7); as.equal(Math.abs(ys[b] - ys[a]), 1); for (let k = a; k <= b; k++) if (k > a) as.ok(l[k][4], 'rampa na curva')
      for (let k = a + 1; k < b; k++) { const x = (k - a - .5) / 6, via = ys[a] + (ys[b] - ys[a]) * (3 * x * x - 2 * x * x * x), chao = ys[k] + (ys.losa[k] ? .5 : 0); as.ok(via - chao > -.17 && via - chao < .5, `em ${k - a}: via ${via.toFixed(2)}, chão ${chao}`) }
    }
    for (let k = 1; k < l.length; k++) as.ok(Math.abs(ys[k] - ys[k - 1]) <= 1)
  }
})
test('num cruzamento não há rampa, e a via já chega na altura da estrada', () => {
  for (const s of [1, -1]) for (let q = 40; q < 56; q++) {
    const l = V.vvCeldas([[0, 0], [0, 120]]), h = Array(9).fill(0).map((_, i) => 70 + s * 1.2 * i), y = Math.round(69 + s * 1.2 * q / 16), cruza = {}; for (let k = q; k < q + 9; k++) cruza[k] = y
    const ys = V.vvAlturas(l, h, cruza); for (const [a, b] of V.vvTramos(l, ys)) as.ok(b < q || a > q + 8, `rampa ${a}-${b} no cruzamento ${q}`); for (let k = q; k < q + 9; k++) as.equal(ys[k], y)
  }
})
test('no mundo: cada curva e cada rampa é unida uma vez, com as duas pontas já postas, venha o jogador de onde vier', () => {
  const cidade = [lee('server_scripts/ciudad_datos.js'), lee('server_scripts/ciudad.js'), 'global.ciudadAvenidas = () => [3, 5]']
  for (const volta of [false, true]) {
    const q = servidor({ edificios: new Proxy({}, { get: () => [3, 3] }), solaEnElCampo: true, ciudad: cidade, relieve: (x, z) => 9 * Math.sin(x / 210 + 1.3) + 7 * Math.cos(z / 170 + 1.3) })
    q.v('vdNace(Utils.server.overworld())'); q.da('carga', {}); q.v('VD.rapido = true'); for (let i = 0; i < 9000 && !q.v('VD.fase == "listo"'); i++) q.tick(1)
    q.v('var L = vvCeldas(VD.r.via.p), Y = vvAlturas(L, VD.r.via.h, vrCruces(L)), T = vvTramos(L, Y)'); const l = JSON.parse(q.v('JSON.stringify(L)')), ys = JSON.parse(q.v('JSON.stringify(Y)')), t = JSON.parse(q.v('JSON.stringify(T)')), f = V.vvForma(l, t), unidos = new Map()
    const roda = q.server.runCommandSilent; q.server.runCommandSilent = c => { const m = /^setblock (\S+) (\S+) (\S+) create:track\[shape=(..),turn=true\](.*)$/.exec(c); if (m) { const o = dados(m[5]).p[1], a = m.slice(1, 4).map(Number), k = a.join(); unidos.set(k, (unidos.get(k) || 0) + 1); for (const p of [a, a.map((n, i) => n + o[i])]) as.match(String(q.bloques.get(p.join())), /create:track/, 'falta uma ponta em ' + p) } return roda(c) }
    const passos = l.filter((c, i) => i % 40 == 0); if (volta) passos.reverse(); q.jug.length = 0; const j = q.jugador(passos[0][0], passos[0][1]); for (const c of passos) { j.x = c[0]; j.z = c[1]; q.tick(120) } q.tick(400); as.deepEqual(q.errores, [])
    let sem = 0
    l.forEach((c, i) => { const b = String(q.bloques.get([c[0], ys[i] + 1, c[1]].join())); if (f[i]) { if (!/create:track/.test(b)) sem++ } else as.ok(!/create:track/.test(b), 'via no meio de um trecho') })
    as.ok(sem < 40, 'faltam ' + sem + ' blocos de via fora da cidade'); const postas = t.filter(e => e.every(i => /create:track/.test(String(q.bloques.get([l[i][0], ys[i] + 1, l[i][1]].join())))))
    as.ok(postas.length >= t.length - 1); for (const e of postas) for (const a of e) as.equal(unidos.get([l[a][0], ys[a] + 1, l[a][1]].join()), 1, 'trecho em ' + l[a])
  }
})
