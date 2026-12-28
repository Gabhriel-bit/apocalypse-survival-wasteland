// A via do vale quando uma cidade natural está colada na saída de Larkin.  node --test testes/unit/via_cruza_cidade.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, terreno, lee } = require('./apoio_mapa.js')
const cidade = [lee('server_scripts/ciudad_datos.js'), lee('server_scripts/ciudad.js'), 'global.ciudadAvenidas = () => [3, 5]']
const mundo = o => { const q = servidor(Object.assign({ edificios: new Proxy({}, { get: () => [3, 3] }), solaEnElCampo: true, ciudad: cidade }, o)); q.v('vdNace(Utils.server.overworld())'); q.da('carga', {}); q.v('VD.rapido = true'); for (let i = 0; i < 9000 && !q.v('VD.fase == "listo"'); i++) q.tick(1); as.deepEqual(q.errores, []); return q }
const livre = mundo({}), K = livre.v('VD.r.larkin.c')
const CIDADES = [[3200, -300, 380], [200, 2600, 360], [-3600, 200, 400], [-300, -2300, 380], [1700, 1500, 220], [-1900, 1700, 220], [2100, -2000, 220], [-2200, -1500, 200], [4200, 2100, 200], [-4100, -2300, 200], [1500, -900, 160]]      // as do apoio, menos a do centro
// uma faixa de cidade de 6 chunks de fundo e 80 de largura diante das duas saídas
const parede = (x, z) => { const a = Math.floor(x / 16) - K[0], b = Math.abs(Math.floor(z / 16) - K[1]); return Math.abs(a) < 40 && b > 18 && b < 25 }
const campo = (x, z) => { const t = terreno(x, z, 1); t.alto++; if (!t.agua && parede(x, z)) t.ciudad = true; return t }

test('o traçado: sem licença não entra na cidade; com ela cruza o mínimo e desvia do prédio fixo', () => {
  const s = servidor({}), C = '{ luego: l => { l.forEach(f => { while (f() === false); }) } }'
  s.v('var G = { x0: -4800, z0: -3200, paso: 32, nx: 301, nz: 201, ciudad: [], agua: [], alto: [] }; for (var j = 0; j < G.nz; j++) for (var i = 0; i < G.nx; i++) { var z = G.z0 + j * 32, x = G.x0 + i * 32; G.ciudad.push((z > 300 && z < 700) || (Math.abs(x) < 200 && z > 2000) ? 1 : 0); G.agua.push(0); G.alto.push(70) }')
  const corre = (tapado, cruza) => JSON.parse(s.v(`(function () { var r = 'nada'; vlViaP(${C}, G, [0, 0], [0, 200], 1, [0, 2300], [], p => { r = p }, ${tapado}, ${cruza}); return JSON.stringify(r) })()`))
  as.equal(corre('null', 'false'), null); const p = corre('null', 'true'); as.ok(p); as.ok(p.filter(q => q[1] > 300 && q[1] < 700).every(q => q[0] == p[0][0]), 'atravessa em linha reta')
  const d = corre('(x0, z0, x1, z1) => Math.min(x0, x1) < 100 && Math.max(x0, x1) > -100 && Math.max(z0, z1) > 450 && Math.min(z0, z1) < 550', 'true'); as.ok(d)
  for (let i = 1; i < d.length; i++) for (let k = 0; k <= 20; k++) { const x = d[i - 1][0] + (d[i][0] - d[i - 1][0]) * k / 20, z = d[i - 1][1] + (d[i][1] - d[i - 1][1]) * k / 20; as.ok(!(Math.abs(x) < 95 && z > 455 && z < 545), 'passa pelo prédio') }
})
test('no vale: com a cidade colada nas duas saídas a via existe, reserva os quarteirões que cruza e não pisa em prédio', () => {
  const q = mundo({ terreno: campo, ciudades: CIDADES }); for (let i = 0; i < 700 && q.v('VD.falta'); i++) q.tick(1)
  const v = JSON.parse(q.v('JSON.stringify(VD.r.via || null)')); as.ok(v, 'sem via'); as.ok(v.calles.length >= 6, 'só ' + v.calles.length)
  const l = JSON.parse(q.v('JSON.stringify(vvCeldas(VD.r.via.p))')), tem = new Map(v.calles.map(c => [c[0] + ',' + c[1], c]))
  for (const c of l.slice(96)) if (q.v(`(() => { var i = vdInfo(VD_LC.lostCitiesImp.getLostInfo(Utils.server.overworld()), ${Math.floor(c[0] / 16)}, ${Math.floor(c[1] / 16)}); return i != null && i.isCity() })()`) && !(Math.abs(Math.floor(c[1] / 16) - K[1]) <= 16)) as.ok(tem.has(Math.floor(c[0] / 16) + ',' + Math.floor(c[1] / 16)), 'quarteirão sem reservar em ' + c)
  const ruas = [...q.fundadas.values()].find(f => /larkin/.test(JSON.stringify(f.a[4]) + f.a.join())).a[6]; for (const c of v.calles) as.ok([...ruas].some(r => { const a = r.a || [r.x, r.z]; return a[0] == c[0] - K[0] && a[1] == c[1] - K[1] }), 'Lost Cities não sabe do quarteirão ' + c)
  const ys = JSON.parse(q.v('JSON.stringify(vvAlturas(vvCeldas(VD.r.via.p), VD.r.via.h, vrCruces(vvCeldas(VD.r.via.p))))')); for (let i = 1; i < ys.length; i++) as.ok(Math.abs(ys[i] - ys[i - 1]) <= 1)
})
test('no campo: a via desvia da casa solta de Larkin que ficou no caminho', () => {
  const eixo = q => JSON.parse(q.v('JSON.stringify(vvCeldas(VD.r.via.p))')).slice(96), pisa = (q, m) => eixo(q).some(c => c[0] + 5 >= m[1] * 16 && c[0] - 5 < (m[1] + m[5]) * 16 && c[1] + 5 >= m[2] * 16 && c[1] - 5 < (m[2] + m[6]) * 16)
  // um terreno do trajeto a uns 20 chunks da saída: ali vai uma casa, e o mundo nasce de novo com ela
  const c = eixo(livre)[200], casa = { x: Math.floor(c[0] / 16) - K[0], z: Math.floor(c[1] / 16) - K[1], w: 2, d: 2, id: 'apocalypse:pueblo_suelta_1_1', ruina: 1, busca: 0 }
  const q = mundo({ ciudad: cidade.concat('global.CIUDAD_SUELTAS = [' + JSON.stringify(casa) + ']') }), m = JSON.parse(q.v("JSON.stringify(VD.r.larkin.m.filter(e => e[3] == 'suelta'))"))
  as.equal(m.length, 1); as.ok(pisa(livre, m[0]), 'a casa não ficou no caminho'); as.ok(q.v('!!VD.r.via'), 'sem via'); as.ok(!pisa(q, m[0]), 'a via passa por cima da casa')
  as.ok(eixo(q).length < eixo(livre).length + 500, 'volta longa: ' + eixo(q).length + ' em vez de ' + eixo(livre).length)      // uma estrada no campo não é obstáculo
  for (const e of JSON.parse(livre.v('JSON.stringify(VD.r.larkin.m)'))) as.ok(!pisa(livre, e), 'a via pisa ' + e[0])
})
