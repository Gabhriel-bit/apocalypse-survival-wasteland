// Onde o vale põe os oito lugares de campo: secos, fora das cidades, das estradas e da via; a represa atravessa um rio.  node --test testes/unit/lugares_de_campo_no_mapa.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, terreno, lee, datos } = require('./apoio_mapa.js')
const cidade = [lee('server_scripts/ciudad_datos.js'), lee('server_scripts/ciudad.js'), 'global.ciudadAvenidas = () => [3, 5]'], doisPorDois = /valle_|feria|cabana|lenador|rodante|refugio|correo|subestacion|aerodromo/
// um rio de 56 blocos, de norte a sul, longe do rio largo do terreno de prova
const RIO = 2700, noRio = x => Math.abs(x - RIO) < 28, chao = (x, z) => { const t = terreno(x, z, 1); t.alto++; if (noRio(x) && !t.ciudad) { t.agua = true; t.alto = 62 } else if (Math.abs(x - RIO) < 300 && !t.agua) t.alto = 70; return t }
const edificios = new Proxy({}, { get: (o, id) => /camion/.test(String(id)) ? [2, 1] : doisPorDois.test(String(id)) ? [2, 2] : [3, 3] })
const mundo = (o = {}, antes = '') => { const q = servidor(Object.assign({ edificios, solaEnElCampo: true, ciudad: cidade, terreno: chao, fondo: (x, z) => { const t = chao(x, z); return t.agua ? 52 : t.alto }, ciudades: [[3200, -300, 380], [200, 2600, 360], [-3600, 200, 400], [-300, -2300, 380], [1700, 1500, 220], [-1900, 1700, 220], [2100, -2000, 220], [-2200, -1500, 200], [4200, 2100, 200], [-4100, -2300, 200], [1500, -900, 160]] }, o)); q.v('vdPlantilla = () => true;' + antes); q.v('vdNace(Utils.server.overworld())'); q.da('carga', {}); q.v('VD.rapido = true'); for (let i = 0; i < 40000 && q.v('VD.C != null || VD.falta > 0'); i++) q.tick(1); as.deepEqual(q.errores, []); as.equal(q.v('VD.fase'), 'listo'); return q }
const s = mundo(), le = (q, t) => JSON.parse(q.v('JSON.stringify(' + t + ')')), nome = le(s, 'VZ_PIEZAS'), campo = le(s, 'VD.r.zonas.campo.m'), caminhos = le(s, 'VD.r.caminos.map(c => c.p)')
const entra = (p, c) => { for (let i = 1; i < p.length; i++) for (let k = 0; k <= 40; k++) { const x = p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / 40, z = p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / 40; if (x > c[0] && x < c[2] && z > c[1] && z < c[3]) return true } return false }

test('as peças novas entram no fim da lista: o número de cada peça fica gravado no mundo', () => {
  const n = nome.map(q => q[0]), i = n.indexOf('cinder_campamento'); as.equal(i, 66); as.deepEqual(n.slice(i + 1), ['cutler_feria', 'cutler_camping', 'valle_parador', 'valle_helicoptero', 'valle_basural_0', 'valle_basural_1', 'valle_granero_0', 'valle_granero_1', 'stonebrook_lenador', 'valle_camion'])
})
test('cada lugar de campo existe uma vez, no seco, fora da cidade, longe das estradas e da via', () => {
  as.deepEqual(campo.map(q => nome[q[0]][0]).sort(), nome.filter(q => q[1] == 'campo').map(q => q[0]).sort()); const via = le(s, 'VD.r.via && VD.r.via.p')
  for (const q of campo) { const fundo = nome[q[0]][3] * 16; for (let a = 0; a < 32; a += 4) for (let b = 0; b < fundo; b += 4) { const t = chao(q[1] * 16 + a, q[2] * 16 + b); as.ok(!t.agua && !t.ciudad, nome[q[0]][0]) } const c = [q[1] * 16 - 4, q[2] * 16 - 4, q[1] * 16 + 36, q[2] * 16 + fundo + 4]; as.ok(!caminhos.some(p => entra(p, c)), nome[q[0]][0] + ' em cima de uma estrada'); if (via) as.ok(!entra(via, c), nome[q[0]][0] + ' em cima da via') }
  const de = n => campo.find(q => nome[q[0]][0] == n); for (const n of ['valle_basural', 'valle_granero']) as.deepEqual([de(n + '_1')[1] - de(n + '_0')[1], de(n + '_1')[2] - de(n + '_0')[2]], [2, 0], n + ' partido')
  const p = de('valle_parador'), sul = (p[2] + 2) * 16; as.ok(caminhos.some(c => entra(c, [p[1] * 16, sul, p[1] * 16 + 32, sul + 32])), 'a lanchonete não dá para a estrada')
})
test('o parquinho e o camping ficam em Cutler\'s Landing; o parquinho dentro de um quarteirão, com a frente na rua', () => {
  const z = le(s, 'VD.r.zonas.landing'), de = n => z.m.find(q => nome[q[0]][0] == n), f = de('cutler_feria'), c = de('cutler_camping'); as.ok(f && c); const m = (v, a) => ((v - a) % 4 + 4) % 4
  as.equal(m(f[1], z.c[0]), 1); as.equal(m(f[2] + 2, z.c[1]), 0); as.deepEqual([m(c[1], z.c[0]), m(c[2], z.c[1])], [1, 1])
})
test('a represa atravessa o rio de margem a margem, e o mesmo mundo dá sempre o mesmo lugar', () => {
  const r = le(s, 'VD.r.represa'); as.ok(r, 'sem represa'); as.ok(r.length == 3 && r.every(Number.isInteger) && s.v('VD_REPRESA.Y') == 47, 'o bilhete da represa lê [x, z, giro] e o fundo em 47'); as.equal(r[2], 0); as.equal(r[0] % 16, 0); as.equal(r[1] % 16, 0)
  for (const b of [2, 16, 30]) { for (const a of [2, 92]) as.ok(!chao(r[0] + a, r[1] + b).agua, 'ponta na água'); as.ok(chao(r[0] + 48, r[1] + b).agua) } as.ok(!caminhos.some(p => entra(p, [r[0], r[1], r[0] + 96, r[1] + 32])))
  const q = mundo(); as.deepEqual(le(q, 'VD.r.represa'), r); as.deepEqual(le(q, 'VD.r.zonas'), le(s, 'VD.r.zonas'))
})
test('sem as peças instaladas, ou sem um rio que sirva, o vale fica pronto do mesmo jeito', () => {
  const q = mundo({ terreno: (x, z) => { const t = terreno(x, z, 1); t.alto++; return t } }, 'var _m = vdMulti; vdMulti = (l, id) => /valle_|feria|camping/.test(id) ? null : _m(l, id)'); as.equal(q.v('VD.r.represa === undefined'), true); as.equal(le(q, 'VD.r.zonas.campo.m').length, 0)
})
test('ao chegar perto cada metade da represa é posta uma vez, na altura do rio e com o giro certo; onde alguém viveu, não', () => {
  for (const giro of [0, 1]) for (const vivido of [0, 9000]) {
    const pd = datos(); s.pd.m.forEach((v, k) => pd.m.set(k, v)); ['apoc_ruta_n', 'apoc_sobre'].forEach(k => pd.m.delete(k)); const q = servidor({ edificios, solaEnElCampo: true, ciudad: cidade, terreno: chao, pd, habitado: () => vivido }); q.da('carga', {}); q.v(`VD.r.represa = [${RIO - 44 - (RIO - 44) % 16}, -1600, ${giro}]`)
    const [X, Z] = le(q, 'VD.r.represa'); q.jugador(giro ? X : X + 48, giro ? Z + 48 : Z + 16); q.tick(3000); as.deepEqual(q.errores, [])
    as.deepEqual(q.cmds.filter(c => /represa/.test(c)).sort(), vivido ? [] : [`place template apocalypse:cutler_represa_0 ${X} 47 ${Z} ${giro ? 'clockwise_90' : 'none'}`, `place template apocalypse:cutler_represa_1 ${giro ? X : X + 48} 47 ${giro ? Z + 48 : Z} ${giro ? 'clockwise_90' : 'none'}`])
  }
})
test('o caminhão de Lou fica no acostamento norte de um trecho leste-oeste da rota 9, quase na sua altura', () => {
  const q = campo.find(q => nome[q[0]][0] == 'valle_camion'), x = q[1] * 16, sul = (q[2] + 1) * 16, nove = le(s, 'VD.r.caminos.filter(c => c.t == 0).map(c => c.p)'), z = []
  for (const p of nove) for (let i = 1; i < p.length; i++) for (let k = 0; k <= 60; k++) { const a = p[i - 1], b = p[i], X = a[0] + (b[0] - a[0]) * k / 60, Z = a[1] + (b[1] - a[1]) * k / 60; if (X >= x && X <= x + 32 && Z > sul - 20 && Z < sul + 40) z.push(Z - sul) }
  as.ok(z.length > 4, 'sem rota 9 ao sul'); as.ok(Math.min(...z) - 4.6 >= 1 && Math.max(...z) - 4.6 <= 4, 'o asfalto fica de ' + (Math.min(...z) - 4.6).toFixed(1) + ' a ' + (Math.max(...z) - 4.6).toFixed(1)); as.ok(Math.max(...z) - Math.min(...z) <= 1, 'o trecho é torto')
})
test('a cabana de Renner fica fora de Stonebrook, sem casa por perto e longe da base militar', () => {
  const l = le(s, 'VD.r.zonas.ridge'), v = l.m.filter(q => nome[q[0]][0] == 'stonebrook_lenador'); as.equal(v.length, 1); const [, x, z] = v[0], c = [x * 16 + 16, z * 16 + 16]
  as.ok(Math.hypot(x - l.c[0], z - l.c[1]) * 16 >= 299 - 23, 'dentro da cidade'); for (const b of le(s, "VD.r.lugares.filter(q => q.q == 'army' && vlHay(q)).map(q => [q.x, q.z])")) as.ok(Math.hypot(b[0] - c[0], b[1] - c[1]) >= 400)
  for (const p of caminhos) as.ok(!entra(p, [x * 16 - 8, z * 16 - 8, x * 16 + 40, z * 16 + 40]), 'colada numa estrada')
})
test('a estrada se endireita diante da peça, nos dois sentidos, e volta à sua linha', () => {
  const f = (p, ...a) => { const r = s.v(`JSON.stringify(vlArrima(${JSON.stringify(p)}, ${a.join()}))`); return r === 'null' ? null : JSON.parse(r)[0] }, linha = [[-400, 32], [-200, 0], [-96, 0], [0, 0], [96, 12], [300, 0], [400, 50]]
  const r = f(linha, 0, 0, -16, 16, -9); as.deepEqual(r, [[-400, 32], [-200, 0], [-96, 0], [-64, 0], [-24, -9], [24, -9], [64, 8], [96, 12], [300, 0], [400, 50]])
  as.deepEqual(f(linha.slice().reverse(), 0, 0, -16, 16, -9), r.slice().reverse()); as.equal(f([[-400, 0], [0, 0], [40, 0], [90, 60]], 0, 0, -16, 16, -9), null, 'torce demais'); as.equal(f([[-30, 0], [400, 0]], 0, 0, -16, 16, -9), null, 'curta'); as.equal(f([[0, -400], [0, 400]], 0, 0, -16, 16, -9), null, 'norte-sul'); as.equal(f([[-400, 0], [30, 0], [10, 10], [400, 10]], 0, 0, -16, 16, -9), null, 'dá voltas')
})
test('a estrada chega à altura do caminhão em rampa, sem degrau, e nada disso fica gravado à toa', () => {
  const q = campo.find(q => nome[q[0]][0] == 'valle_camion'), x = q[1] * 16, sul = (q[2] + 1) * 16, piso = s.v(`vnPiso(Number(vdInfo(VD_LC.lostCitiesImp.getLostInfo(Utils.server.overworld()), ${q[1]}, ${q[2]}).getCityLevel()))`); let n = 0
  for (const c of le(s, 'VD.r.caminos.map(c => ({ t: c.t, h: c.h, f: c.f, q: vrMuestras(c.p, 16) }))')) { as.equal(c.f, undefined); c.q.forEach((e, i) => { if (i && c.h[i] !== undefined) as.ok(Math.abs(c.h[i] - c.h[i - 1]) <= 3.31, 'degrau de ' + Math.abs(c.h[i] - c.h[i - 1])); if (!c.t && e[0] >= x && e[0] <= x + 32 && Math.abs(e[1] - sul - 7) < 2) { n++; as.equal(c.h[i], piso + 1) } }) }
  as.ok(n > 0)
})
