// Larkin num mundo novo: nunca com uma autoestrada em cima da praça ou da parada, e cada quarteirão num nível só.  node --test testes/unit/larkin_nasce.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, lee } = require('./apoio_mapa')
const plano = ['ciudad_datos', 'ciudad'].map(n => lee(`server_scripts/${n}.js`)), edificios = new Proxy({}, { get: () => [3, 3] })
const morro = (x, z) => ({ agua: false, ciudad: false, bosque: false, alto: Math.round(84 + 9 * Math.sin(x / 90) + 7 * Math.cos(z / 70)) })
const nasce = (o = {}) => { const s = servidor(Object.assign({ ciudad: plano, edificios, terreno: morro, autopista: () => false }, o)); s.v('global.valleNace(Utils.server.overworld())'); return s }
const k = s => s.v('VD.antes && VD.antes.k'), usos = s => k(s).m.map(m => m[3]), cada = (m, f) => { for (let n = 0; n < m[5] * m[6]; n++) f(m[1] + n % m[5], m[2] + Math.floor(n / m[5])) }
// o nível que Lost Cities daria hoje a cada chunk, contra o que foi pedido para o quarteirão
const tortos = s => { const c = k(s).c, inf = s.getLostInfo(), o = []; k(s).m.filter(m => m[3] != 'suelta').forEach(m => { const n = new Set(); cada(m, (x, z) => n.add(inf.getChunkInfo(x, z).getCityLevel())); if (n.size > 1) o.push(m[3]) }); return o }
const igual = s => s.v('VD.nivel').every(q => q[1] === null || s.alturas.get(q[0].x + ',' + q[0].z).getHeight() == q[1])

test('uma autoestrada que cairia na praça leva Larkin para outro cruzamento, com praça e parada', () => {
  const livre = nasce(), p = k(livre).m.find(m => m[3] == 'plaza'), linha = p[2] + 1, passa = (x, z) => z == linha, s = nasce({ autopista: passa })
  as.ok(usos(s).includes('plaza') && usos(s).includes('parada')); as.notDeepEqual([...k(s).c], [...k(livre).c])
  k(s).m.forEach(m => cada(m, (x, z) => as.ok(!passa(x, z), m[3] + ' debaixo da autoestrada'))); as.deepEqual(s.errores, [])
})
test('se o mapa de autoestradas não existe neste mundo, a escolha segue como antes', () => {
  const s = nasce(); s.v('vdPerfil = (f => lv => Object.assign({}, f(lv), { getHighwayPlanningService: () => null }))(vdPerfil)'); as.equal(s.v('vdAutopista(null)(0, 0)'), false)
})
test('Lost Cities esquece as alturas ao escolher onde se nasce: voltam antes do primeiro chunk', () => {
  const s = nasce(); as.ok(igual(s)); as.deepEqual(tortos(s), []); const pedido = s.v('VD.nivel').length
  s.ensucia(); as.ok(tortos(s).length > 0, 'sem consertar, há quarteirões partidos')      // o próprio jogo já perguntou por estes chunks
  s.v('global.valleOtra()'); as.ok(igual(s)); as.deepEqual(tortos(s), []); as.equal(s.v('VD.nivel').length, pedido); as.deepEqual(s.errores, [])
})
test('e também com o mundo aberto, quando alguém sai de uma partida em rede local', () => {
  const s = nasce(); s.da('carga', {}); for (let i = 0; i < 60000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1); as.deepEqual(s.errores, []); as.deepEqual(tortos(s), [])
  s.ensucia(); as.ok(tortos(s).length > 0); s.tick(60); as.ok(igual(s)); as.deepEqual(tortos(s), []); const n = s.caches(); s.tick(200); as.equal(s.caches(), n, 'sem mudança não se apaga nada'); as.deepEqual(s.errores, [])
})
test('entre dois rios, onde não cabe um círculo seco inteiro, Larkin ainda acha lugar', () => {
  const s = nasce({ terreno: (x, z) => { const a = ((z + 184) % 512 + 512) % 512 >= 384; return { agua: a, ciudad: false, bosque: false, alto: a ? 62 : 80 } } })
  as.equal(s.v('(t => vdElige(null, t, 640) || vdElige(null, t, 1536))(vdMira(Utils.server.overworld()))'), null); as.ok(k(s)); as.ok(usos(s).includes('plaza') && usos(s).includes('parada')); as.deepEqual(s.errores, [])
})
test('uma aldeia ou delegacia avulsa em cima de Larkin não nasce: ali Lost Cities apagaria o quarteirão', () => {
  const larkin = k(nasce()), c = larkin.c, X = c[0] * 16, Z = c[1] * 16, anuladas = [], caixa = (x, z, m) => [x - m, z - m, x + m, z + m]
  const canto = [[24, 24], [-24, 24], [24, -24], [-24, -24]].find(q => !larkin.m.some(m => Math.abs(m[1] - c[0] - q[0]) < 6 && Math.abs(m[2] - c[1] - q[1]) < 6)); as.ok(canto)
  nasce({ anuladas, evitadas: {
    'nolandoapocalypse:generic_structures': [c[0] + 2, c[1] - 2, 'nolandoapocalypse:police_station', caixa(X + 32, Z - 32, 30)],
    'minecraft:villages': [c[0] + 23, c[1], 'minecraft:village_plains', caixa(X + 368, Z, 90)],            // começa fora, mas chega ao povoado
    'minecraft:pillager_outposts': [c[0] + canto[0], c[1] + canto[1], 'minecraft:pillager_outpost', caixa(X + canto[0] * 16, Z + canto[1] * 16, 20)] } })   // longe: fica
  as.deepEqual(anuladas.sort(), ['minecraft:village_plains', 'nolandoapocalypse:police_station'])
})
test('a lista do que não nasce em Larkin é a mesma da configuração de Lost Cities', () => {
  const t = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../pack/defaultconfigs/lostcities-server.toml'), 'utf8'), l = /avoidStructures = \[(.*)\]/.exec(t)[1].match(/[a-z_]+:[a-z_]+/g)
  const n = Object.values(JSON.parse(nasce().v('JSON.stringify(VD_EVITA)'))).flat(); as.deepEqual(l.filter(e => e != 'minecraft:swamp_huts' && !n.includes(e)), [])      // swamp_huts não é o nome de nenhuma estrutura
})
