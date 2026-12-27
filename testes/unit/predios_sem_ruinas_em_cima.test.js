// Nenhuma estrutura de outro mod em cima dos prédios fixos do vale, e nenhum portal em ruínas dentro de uma cidade
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, lee } = require('./apoio_mapa')
const plano = ['ciudad_datos', 'ciudad'].map(n => lee(`server_scripts/${n}.js`)).concat('global.ciudadAvenidas = () => [0, 0]'), edificios = new Proxy({}, { get: () => [3, 3] })
const CID = [[0, 0, 520], [1900, -300, 650], [250, 2500, 700], [-1900, 200, 600], [-200, -1900, 600]], cidade = (x, z) => CID.some(c => Math.hypot(x - c[0], z - c[1]) < c[2])
const abre = o => { const s = servidor(Object.assign({ ciudad: plano, ciudades: CID, edificios, autopista: () => false, terreno: (x, z) => ({ agua: false, bosque: false, ciudad: cidade(x, z), alto: 72 }) }, o)); s.da('carga', {}); for (let i = 0; i < 120000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1); return s }
test('sai o que toca um prédio de outra cidade; o que está longe e o subterrâneo ficam', () => {
  const a = abre(), z = JSON.parse(a.v('JSON.stringify(VD.r.zonas)')), l = JSON.parse(a.v('JSON.stringify(VD.r.lugares.filter(function (l) { return l.f && Math.abs(l.x) + Math.abs(l.z) > 1200 }))')), m = z.mills.m[0], r = z.ridge.m[0], h = l[0].f, anuladas = []
  const caixa = (q, m) => [q[1] * 16 + 24 - m, q[2] * 16 + 24 - m, q[1] * 16 + 24 + m, q[2] * 16 + 24 + m]
  const s = abre({ anuladas, evitadas: {
    'big_lost_city:redskyscraper': [m[1] - 6, m[2], 'big_lost_city:redskyscraper', caixa(m, 20)], 'nolandoapocalypse:generic_structures': [h[1] + 2, h[2] + 2, 'nolandoapocalypse:casa', caixa(h, 10)],
    'minecraft:mineshafts': [r[1], r[2], 'minecraft:mineshaft', caixa(r, 40), 'UNDERGROUND_STRUCTURES'], 'cinchsabandonedhouses:abandoned_house': [r[1] + 4, r[2], 'cinchsabandonedhouses:abandoned_house', [-4700, -3100, -4690, -3090]] } })
  as.deepEqual(s.errores, []); as.deepEqual(anuladas.sort(), ['big_lost_city:redskyscraper', 'nolandoapocalypse:casa']); as.equal(s.v('VD.fase'), 'listo'); as.equal(s.v('JSON.stringify(VD.r.zonas)'), JSON.stringify(z))
})
test('portal em ruínas numa rua de cidade sai, no campo fica', () => {
  const portal = (x, z) => { const anuladas = []; const s = abre({ anuladas, evitadas: { 'minecraft:ruined_portals': [x, z, 'minecraft:ruined_portal', [x * 16, z * 16, x * 16 + 10, z * 16 + 10]] } }); as.deepEqual(s.errores, []); return anuladas }
  as.deepEqual(portal(119 + 30, -19 + 8), ['minecraft:ruined_portal']); as.deepEqual(portal(-250, -150), [])
})
