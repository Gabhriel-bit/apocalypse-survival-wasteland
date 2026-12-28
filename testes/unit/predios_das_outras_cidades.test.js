// Os prédios próprios de Vandermark, Cutler's Landing, Cinder Gap e Stonebrook: cada um na sua cidade, sem pisar outro nem cair na rua.  node --test testes/unit/predios_das_outras_cidades.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { servidor, lee, B } = require('./apoio_mapa')
const Z = require(path.join(B, 'server_scripts/a_valle_zona.js')), M = path.join(B, 'data/apocalypse/lostcities/multibuildings'), D = {}
fs.readdirSync(M).forEach(f => { const j = JSON.parse(fs.readFileSync(path.join(M, f), 'utf8')); D['apocalypse:' + f.slice(0, -5)] = [j.dimx, j.dimz] })
const PREFIXO = { mills: /^(vandermark_|subestacion$)/, landing: /^cutler_/, gap: /^cinder_/, ridge: /^(stonebrook_|funeraria$)/, campo: /^valle_/ }, nome = i => Z.VZ_PIEZAS[i][0]
const malha = (R, muda) => { const l = []; for (let a = -R; a < R; a++) for (let b = -R; b < R; b++) l.push(Object.assign({ a, b, pa: 1, ru: 0, bo: a == -R || b == -R || a == R - 1 || b == R - 1 ? 1 : 0, fa: null, cu: null, ag: 9, tr: 0 }, muda ? muda(a, b) : {})); return l }
const reparte = (k, li, hay = () => true, s = 7) => { const fora = [], o = Z.vzPropias(li, Z.VZ_PROPIAS[k], hay, Z.vzAzar(s), fora); return { o, fora } }

test('cada peça da lista existe, tem o tamanho do desenho e é da cidade em que está', () => {
  for (const k in Z.VZ_PROPIAS) for (const [id] of Z.VZ_PROPIAS[k]) { const p = Z.VZ_PIEZAS[Z.vzIndice(id)]; as.ok(p, id); as.deepEqual([p[2], p[3]], D['apocalypse:' + id], id); as.match(id, PREFIXO[k]) }
  // a lista fica gravada no mundo pelo número: as peças de antes não mudam de lugar
  as.equal(Z.vzIndice('pueblo_baldio_1_1') + 1, Z.vzIndice('vandermark_comercios')); as.equal(new Set(Z.VZ_PIEZAS.map(p => p[0])).size, Z.VZ_PIEZAS.length)
})
test('com espaço entram todas, uma por quarteirão, e as iguais ficam longe', () => {
  for (const k in Z.VZ_PROPIAS) for (let s = 1; s < 40; s++) {
    const { o, fora } = reparte(k, malha(5), undefined, s); as.deepEqual(fora, []); as.equal(o.length, Z.VZ_PROPIAS[k].filter(q => q[1] != 'campo').length); const so = o.filter(q => nome(q[0]) != 'cinder_armeria'); as.equal(new Set(so.map(q => q[1] + ',' + q[2])).size, so.length)
    o.forEach((p, i) => o.slice(i + 1).forEach(q => { if (p[0] == q[0]) as.ok(Math.max(Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])) >= Z.VZ_CERCA, k + ' ' + nome(p[0])) }))
  }
})
test('sem espaço, os primeiros da lista ficam e os outros são avisados', () => {
  const { o, fora } = reparte('mills', malha(1)); as.deepEqual(o.map(q => nome(q[0])), Z.VZ_PROPIAS.mills.slice(0, 4).map(q => q[0])); as.equal(fora.length, Z.VZ_PROPIAS.mills.length - 4)
  as.deepEqual(reparte('mills', []).o, []); const r = reparte('ridge', malha(5), id => id != 'funeraria'); as.ok(!r.o.some(q => nome(q[0]) == 'funeraria')); as.ok(!r.fora.includes('funeraria'))
})
test('as fábricas ficam junto da usina, o motel numa rua com estrada e os militares perto da base', () => {
  const perto = (x, z) => (a, b) => Math.max(Math.abs(a - x), Math.abs(b - z))
  for (let s = 1; s < 30; s++) {
    const f = perto(4, -4), m = reparte('mills', malha(6, (a, b) => ({ fa: f(a, b) })), undefined, s).o; m.filter(q => /_2$/.test(nome(q[0])) && !/manzana/.test(nome(q[0]))).forEach(q => as.ok(f(q[1], q[2]) <= 3, nome(q[0]) + ' a ' + f(q[1], q[2])))
    const c = m.find(q => nome(q[0]) == 'vandermark_comercios'); as.ok(Math.max(Math.abs(c[1] + 0.5), Math.abs(c[2] + 0.5)) < 1)
    as.equal(reparte('landing', malha(5, (a, b) => ({ ru: b == 2 ? 1 : 0 })), undefined, s).o.find(q => nome(q[0]) == 'cutler_motel')[2], 2)
    const g = perto(-4, 3), v = reparte('ridge', malha(5, (a, b) => ({ cu: g(a, b) })), undefined, s).o.find(q => nome(q[0]) == 'stonebrook_viviendas_militares'); as.ok(g(v[1], v[2]) <= 3)
  }
})
test('os cinco lugares de Cinder Gap: correio e armaria no mesmo quarteirão, pedreira sem trem embaixo, estação de água perto da água', () => {
  for (let s = 1; s < 30; s++) {
    const longe = a => Math.max(0, a + 5), g = reparte('gap', malha(5, (a, b) => ({ ag: Math.min(9, longe(a) * 4 + 1), tr: b < 0 ? 1 : 0, pa: a > 0 ? 1 : 0 })), undefined, s).o, em = n => g.find(q => nome(q[0]) == 'cinder_' + n)
    const c = em('correo'), r = em('armeria'), m = em('cantera'), w = em('planta_agua'), t = em('campamento'); as.deepEqual([c[1], c[2]], [r[1], r[2]]); as.ok(Math.max(Math.abs(c[1] + 0.5), Math.abs(c[2] + 0.5)) < 1)
    as.equal(c[2], -1); as.deepEqual([c[3], c[4], r[3], r[4]], [0, 1, 2, 2]); as.ok(m[2] >= 0, 'pedreira em cima do trem'); as.ok(m[1] > -4, 'pedreira junto da água'); as.equal(w[1], -5); as.ok(t[1] > 0 && Math.max(Math.abs(t[1] + 0.5), Math.abs(t[2] + 0.5)) > 4)
  }
  const { o, fora } = reparte('gap', [{ a: 0, b: 0, pa: 1, ru: 0, bo: 1, fa: null, cu: null, ag: 9, tr: 1 }]); as.equal(o.length, 2); as.ok(fora.includes('cinder_cantera'))
})
// o vale inteiro: cidades largas o bastante, um rio e a grade de ruas do pack
const CID = [[0, 0, 520], [1900, -300, 650], [250, 2500, 700], [-1900, 200, 600], [-200, -1900, 600]]
const agua = (x, z) => Math.abs(z - 2150) < 110
const plano = ['ciudad_datos', 'ciudad'].map(n => lee(`server_scripts/${n}.js`)).concat('global.ciudadAvenidas = () => [0, 0]')
const abre = (agua1 = agua) => {
  const s = servidor({ ciudad: plano, ciudades: CID, edificios: D, autopista: () => false, terreno: (x, z) => { const a = agua1(x, z); return { agua: a, bosque: false, ciudad: !a && CID.some(c => Math.hypot(x - c[0], z - c[1]) < c[2]), alto: a ? 50 : 72 } } })
  s.da('carga', {}); for (let i = 0; i < 120000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1); return s
}
let uno; const mundo = () => uno = uno || abre()
test('no vale nada pisa nada: nem outro prédio próprio, nem os da história, nem a rua', () => {
  const s = mundo(); as.deepEqual(s.errores, []); as.equal(s.v('VD.fase'), 'listo'); const r = JSON.parse(s.v('JSON.stringify({ z: VD.r.zonas, l: VD.r.lugares, p: VD.r.pueblos, m: VD.antes && VD.antes.k ? VD.antes.k.m : [] })')), ya = {}, tudo = []
  r.m.forEach(m => tudo.push([m[0], m[1], m[2], m[5], m[6]])); r.l.forEach(l => (l.fs || (l.f ? [l.f] : [])).forEach(f => tudo.push([f[0], f[1], f[2], ...D[f[0]]])))
  let n = 0; for (const k in r.z) for (const q of r.z[k].m) {
    const p = Z.VZ_PIEZAS[q[0]], c = r.z[k].c; n++; tudo.push(['apocalypse:' + p[0], q[1], q[2], p[2], p[3]]); as.match(p[0], PREFIXO[k])
    // inteira dentro do quarteirão: a rua é o resto 0
    if (q[3] == 'p') for (let i = 0; i < p[2]; i++) for (let j = 0; j < p[3]; j++) as.ok((q[1] + i - c[0]) % 4 && (q[2] + j - c[1]) % 4, p[0] + ' em cima da rua')
    if (k != 'campo') as.ok(Math.hypot(q[1] * 16 - r.p[k][0], q[2] * 16 - r.p[k][1]) < 1000, p[0] + ' longe da sua cidade')
  }
  as.ok(n >= 30, 'só ' + n + ' prédios próprios'); tudo.forEach(([id, x, z, w, d]) => { for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) { const c = (x + i) + ',' + (z + j); as.ok(!ya[c], id + ' em cima de ' + ya[c]); ya[c] = id; if (!/puerto|barcaza|cutler_(chalet|flotante)/.test(id)) as.ok(!agua((x + i) * 16 + 8, (z + j) * 16 + 8), id + ' na água') } })
})
test('os três de Cinder Gap ficam no campo, separados e fora da cidade', () => {
  const r = JSON.parse(mundo().v('JSON.stringify(VD.r.zonas.gap)')), c = r.m.filter(q => q[3] == 'c'); as.deepEqual(c.map(q => nome(q[0])).sort(), ['cinder_cabana', 'cinder_refugio', 'cinder_rodante'])
  c.forEach((p, i) => { for (let k = 0; k < 4; k++) { const x = (p[1] + k % 2) * 16 + 8, z = (p[2] + (k >> 1)) * 16 + 8; as.ok(!CID.some(q => Math.hypot(x - q[0], z - q[1]) < q[2])) } c.slice(i + 1).forEach(q => as.ok(Math.max(Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])) >= 6)) })
})
test('o mesmo mundo dá sempre o mesmo resultado, e ele volta igual do disco', () => {
  const a = mundo().v('JSON.stringify(VD.r.zonas)'); as.equal(abre().v('JSON.stringify(VD.r.zonas)'), a)
})
test('a casa flutuante fica inteira na água, longe da ilha e fora do caminho do barco', () => {
  const s = mundo(), l = JSON.parse(s.v('JSON.stringify(VD.r.lugares.filter(function (l) { return l.q == "harbor" })[0])')), f = (l.fs || []).find(q => /flotante/.test(q[0])), i = (l.fs || []).find(q => /barcaza_isla/.test(q[0])); as.ok(f, 'sem casa flutuante')
  for (let x = 0; x < 32; x += 4) for (let z = 0; z < 32; z += 4) as.ok(agua(f[1] * 16 + x, f[2] * 16 + z), 'toca a terra'); if (i) as.ok(Math.max(Math.abs(i[1] - f[1]), Math.abs(i[2] - f[2])) >= 4)
  const b = Object.keys(JSON.parse(s.v('JSON.stringify(VD.enBote || {})'))); for (let k = 0; k < 4; k++) as.ok(!b.includes((f[1] + k % 2) + ',' + (f[2] + (k >> 1))), 'no caminho do barco')
})
