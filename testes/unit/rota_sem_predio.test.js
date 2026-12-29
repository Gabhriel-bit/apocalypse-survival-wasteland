// Nenhum prédio do Lost Cities em cima de uma rota: dentro das cidades e ao lado do caminhão de Lou.  node --test testes/unit/rota_sem_predio.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, terreno, lee } = require('./apoio_mapa.js')
const cidade = [lee('server_scripts/ciudad_datos.js'), lee('server_scripts/ciudad.js'), 'global.ciudadAvenidas = () => [3, 5]'], doisPorDois = /valle_|feria|cabana|lenador|rodante|refugio|correo|subestacion|aerodromo/
const edificios = new Proxy({}, { get: (o, id) => /camion/.test(String(id)) ? [2, 1] : doisPorDois.test(String(id)) ? [2, 2] : [3, 3] }), chao = (x, z) => { const t = terreno(x, z, 1); t.alto++; return t }
const s = servidor({ edificios, solaEnElCampo: true, ciudad: cidade, terreno: chao, ciudades: [[3200, -300, 380], [200, 2600, 360], [-3600, 200, 400], [-300, -2300, 380], [1700, 1500, 220], [-1900, 1700, 220], [2100, -2000, 220], [-2200, -1500, 200], [4200, 2100, 200], [-4100, -2300, 200], [1500, -900, 160]] })
s.v('vdPlantilla = () => true;vdNace(Utils.server.overworld())'); s.da('carga', {}); s.v('VD.rapido = true'); for (let i = 0; i < 40000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
const le = t => JSON.parse(s.v('JSON.stringify(' + t + ')')), info = 'VD_LC.lostCitiesImp.getLostInfo(Utils.server.overworld())', nome = le('VZ_PIEZAS.map(q => q[0])'), caminhao = le('VD.r.zonas.campo.m').find(q => nome[q[0]] == 'valle_camion')
const chunks = [...new Set(le('VD.r.caminos.map(c => vrMuestras(c.p, 4))').flat().map(q => Math.floor(q[0] / 16) + ',' + Math.floor(q[1] / 16)))], nossos = le('vdPiezasPuestas(Utils.server.overworld())')

test('o vale termina sem erros e com o caminhão no lugar', () => { as.deepEqual(s.errores, []); as.equal(s.v('VD.fase'), 'listo'); as.ok(caminhao); as.ok(chunks.length > 500) })
test('nenhum chunk por onde passa uma rota tem prédio do Lost Cities', () => {
  const com = chunks.filter(k => !nossos[k] && s.v(`vdInfo(${info}, ${k}).getBuildingType() != null`)); as.deepEqual(com, [])
})
test('sem o pedido de ruas haveria prédios em cima das rotas: a prova enxerga o problema', () => {
  const paso = le('VD.r.paso'); as.ok(paso.length > 0); s.v('var _p = VD.r.paso; VD.r.paso = []; vdAplicaTodo(Utils.server)')
  as.ok(paso.filter(q => s.v(`vdInfo(${info}, ${q}).getBuildingType() != null`)).length > 0); s.v('VD.r.paso = _p; vdAplicaTodo(Utils.server)')
  as.equal(paso.filter(q => s.v(`vdInfo(${info}, ${q}).getBuildingType() != null`)).length, 0)
})
test('as ruas pedidas ficam só na cidade, uma vez cada, e nunca em cima de uma peça nossa', () => {
  const paso = le('VD.r.paso').map(q => q.join()); as.equal(new Set(paso).size, paso.length); as.deepEqual(paso.filter(k => nossos[k]), []); as.deepEqual(paso.filter(k => !s.v(`vdInfo(${info}, ${k}).isCity()`)), [])
})
test('o caminhão de Lou entra chunk por chunk, e a estrada ao lado continua no campo', () => {
  const [, x, z] = caminhao, fixo = (a, b) => le(`(f => f && f.a)(VD_City.getPredefinedBuildingAtTopLeft(null, { x: ${a}, z: ${b} }))`)
  as.deepEqual([fixo(x, z)[0], fixo(x, z)[3], fixo(x + 1, z)[0], fixo(x + 1, z)[3]], ['apocalypse:valle_camion_0_0', false, 'apocalypse:valle_camion_1_0', false])
  for (const [a, b] of [[0, 1], [1, 1], [2, 0], [2, 1]]) as.equal(s.v(`vdInfo(${info}, ${x + a}, ${z + b}).isCity()`), false, a + ',' + b)
})
test('as outras peças continuam inteiras, com vários chunks', () => {
  as.deepEqual(le("vdTrozos(Utils.server.overworld(), ['apocalypse:valle_parador', 4, 5, true, true])"), [['apocalypse:valle_parador', 4, 5, true]]); as.deepEqual(le("vdTrozos(Utils.server.overworld(), ['apocalypse:valle_camion', 4, 5, true])"), [['apocalypse:valle_camion', 4, 5, true]])
})
test('com o servidor aberto de novo, as ruas pedidas voltam a ser as mesmas', () => {
  const paso = le('VD.r.paso'), q = servidor({ edificios, solaEnElCampo: true, ciudad: cidade, terreno: chao, pd: s.pd }); q.da('carga', {}); q.tick(5); as.deepEqual(q.errores, []); as.deepEqual(JSON.parse(q.v('JSON.stringify(VD.r.paso)')), paso)
  as.equal(q.v(`vdInfo(${info}, ${paso[0]}).isCity() && vdInfo(${info}, ${paso[0]}).getBuildingType() == null`), true)
})
