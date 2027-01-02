// El cuerpo de las personas sobre tres lugares de verdad (mundo_falso.js): node --test testes/unit/vida_cuerpo.test.js
const test = require('node:test'), assert = require('node:assert/strict'), { explora } = require('./apoio_vida/lugar.js'), { arma, LUGAR } = require('./apoio_vida/mundo_falso.js')
const corre = (M, n, f) => { for (let i = 0; i < n; i++) { M.tic(); if (f) f(i) } }
function listo(n, sem, t) { const M = arma(n, sem || 1), c = Object.values(LUGAR[n].gente)[0], j = M.jugador(c[0] + 45, c[1], c[2] + 1); if (t !== undefined) M.S.t = t; corre(M, 500); j.setPos(c[0] + 15, c[1], c[2] + 1); corre(M, 200); return { M, c, j } }
const hizo = (y, ...ids) => y.diario.map(e => e.q).filter(q => ids.some(i => q.includes(i)))

test('recorre las tres casas: camas, sillas, cocina y la puerta que da afuera; nada inalcanzable', () => {
  for (const [n, c, min] of [['parada_9001', [-164, 73, 743], { cama: 1, silla: 1, cocina: 1, puerta: 1, omnibus: 4 }], ['casa_9001', [-272, 73, 399], { cama: 3, silla: 3, cocina: 2, puerta: 1, lampara: 2, huerta: 5 }], ['escuela', [41, 2, 5], { cama: 2, silla: 1, cocina: 1, puerta: 1 }]]) {
    const { C, LG } = explora(n, c, 14); for (const t in min) assert.ok((C.sit[t] || []).length >= min[t], n + ' ' + t + ' ' + (C.sit[t] || []).length)
    for (const t in C.sit) for (const s of C.sit[t]) assert.ok(LG.cuarto(C, s.x, s.y, s.z) >= 0, n + ' ' + s.id)
    assert.ok(C.dentro && C.sit.escondite.length >= 3, n)
    // con la puerta cerrada, lo de afuera no llega; con la puerta abierta, sí
    const y = { x: c[0] + 0.5, y: c[1], z: c[2] + 0.5 }, f = C.sit.lejos[0]; assert.equal(LG.separado(C, y, f, () => false), true, n); assert.equal(LG.separado(C, y, f, () => true), false, n)
  }
})
test('aparecen en medio de algo, y en un día nadie se traba, se repite ni falla', () => {
  for (const n of Object.keys(LUGAR).filter(k => !LUGAR[k].id)) for (const s of [1, 2, 3]) {
    const { M } = listo(n, s), fijo = {}; let trab = 0
    corre(M, 24000, () => { for (const id in M.PS.vivos) { const v = M.PS.vivos[id], y = M.CU.y[id]; if (y.va && y.plan && !y.plan.llego && v.e.x == v.ax && v.e.z == v.az) { if ((fijo[id] = (fijo[id] || 0) + 1) == 100) trab++ } else fijo[id] = 0; v.ax = v.e.x; v.az = v.e.z } })
    assert.deepEqual(M.H.errores || [], [], n); assert.equal(trab, 0, n + ' ' + s); assert.equal(Object.keys(M.PS.vivos).length, 2, n)
    for (const id in M.CU.y) { const y = M.CU.y[id], l = y.diario.filter(e => e.c == 'hace').map(e => e.q); assert.ok(new Set(l).size >= 8, id + ' hace solo ' + new Set(l).size + ' cosas'); for (let i = 1; i < l.length; i++) assert.ok(l[i] != l[i - 1] || /techo|acuesta|echa/.test(l[i]), id + ': ' + l[i]) }
  }
})
test('con un infectado cerca: Ruth va a Caleb, y si el jugador lo mata lo agradecen', () => {
  const { M, c, j } = listo('casa_9001', 1); corre(M, 2300); const z = M.zombi(c[0] + 16.5, c[1] - 1, c[2] + 6.5); z.meta = c; corre(M, 1200)
  const r = M.CU.y.ruth, k = M.CU.y.caleb; assert.ok(r.diario.some(e => e.c == 'miedo'), 'no se enteró'); assert.ok(M.PS.vivos.ruth.e.distanceToEntitySqr(M.PS.vivos.caleb.e) < 40, 'lejos de Caleb')
  z.vivo = false; M.ents.splice(M.ents.indexOf(z), 1); M.dispara('EntityEvents.death', { entity: z, server: M.S.server, source: { getActual: () => j } }); corre(M, 200)
  assert.equal(M.MN.trato(r, j.uuid), 'bien'); assert.ok(hizo(r, 'asiente').length); assert.ok((M.H.dicho || []).some(d => /ruth\.saved/.test(d[1][0])) || (M.H.dicho || []).some(d => /ruth\./.test(d[1][0])))
})
// un infectado que entra a una casa de una sola puerta puede llegar a rozarlos: lo que no puede pasar es que se queden quietos a su lado
test('con el infectado adentro un minuto y nadie que ayude: salen de al lado, y Ruth y Caleb no se separan', () => {
  let toques = 0, quieto = 0, peor = 0; const juntos = []
  for (let s = 1; s <= 12; s++) {
    let cerca = 0; const { M, c } = listo('casa_9001', s); corre(M, 2300); const z = M.zombi(c[0] + 16.5, c[1] - 1, c[2] + 6.5), a = {}, n = {}; z.meta = c
    corre(M, 1200, () => { if (M.PS.vivos.ruth.e.distanceToEntitySqr(M.PS.vivos.caleb.e) < 25) cerca++; for (const id of ['ruth', 'caleb']) { const e = M.PS.vivos[id].e, p = a[id] || [0, 0], q = Math.hypot(e.x - p[0], e.z - p[1]) < 0.01 && z.distanceToEntitySqr(e) < 3; a[id] = [e.x, e.z]; n[id] = q ? (n[id] || 0) + 1 : 0; if (q) quieto++; peor = Math.max(peor, n[id]) } })
    toques += M.H.toca || 0; juntos.push(Math.round(cerca / 12))
  }
  console.log('12 sustos: toques', toques, '; tics quietos al lado', quieto, '; el peor rato', peor, '; juntos %', juntos.join(' '))
  assert.ok(toques <= 24, 'toques ' + toques); assert.ok(peor <= 40, 'quieto al lado ' + peor + ' tics'); assert.ok(Math.min(...juntos) >= 75, 'separados')
})
test('en la silla: a la altura del asiento, sin caerse, y de pie vuelve a pisar', () => {
  const { M } = listo('casa_9001', 1); const v = new Set(); let de = 0
  corre(M, 24000, () => { for (const id in M.PS.vivos) { const e = M.PS.vivos[id].e, y = M.CU.y[id], s = y.puesto; if (s && s.tipo == 'silla') { v.add(id); assert.ok(e.flota, id); const pies = (e.y - s.by) * 16; assert.ok(pies > -1 && pies < 3.8, id + ' ' + pies) } else { de++; assert.ok(!e.flota, id + ' flota de pie') } } })
  assert.ok(v.size && de, 'nadie se sentó')
  const esc = JSON.parse(require('node:fs').readFileSync(M.RAMA + '/pack/kubejs/assets/kubejs/cine/p_anims.json', 'utf8')).esc; for (const id in esc) assert.equal(M.CU.ESC[id] || 1, esc[id], id)
})
test('al mirar de nuevo el lugar, nadie se congela ni suelta lo que hacía', () => {
  const { M } = listo('casa_9001', 1), vio = new Set(); let sin = 0
  corre(M, 30000, () => { const C = M.CU.y.ruth.casa; vio.add(C); if (!C || !C.fin) sin++ })
  assert.ok(vio.size >= 3, 'no se volvió a mirar: ' + vio.size); assert.equal(sin, 0); assert.ok(M.CU.casas.length <= 2, 'quedan casas viejas: ' + M.CU.casas.length)
})
test('las demás personas: cada una hace lo suyo, sin errores ni trabas', () => {
  const de = { kovalik: 'forja', pickering: 'escucha', deegan: 'lancha', tully: 'desarma', arlo: 'cajones', ana: 'cuenta', boyle: 'ronda', reese: 'bisagras', rosa: 'camas', sayre: 'firma', soldado_1: 'guardia', dace: 'sitio', june: 'lista', nora: 'compania', tess: 'botes', abel: 'utileria', pell: 'nombres', beal: 'pizarra', mina: 'cartel', greta: 'abanico', tran: 'golpear', voss: 'maletin', oakes: 'sellar', okafor: 'anotar', priya: 'mapa', sam: 'llave', tull: 'servir' }, ids = Object.keys(de), era = LUGAR.escuela.gente
  try {
    for (let i = 0; i < ids.length; i += 2) {
      const par = ids.slice(i, i + 2); LUGAR.escuela.gente = Object.fromEntries(par.map(q => [q, [41, 2, 5]])); const { M } = listo('escuela', 3); corre(M, 30000); assert.deepEqual(M.H.errores || [], [], par.join())
      for (const id of par) { const y = M.CU.y[id], n = M.MN.ac.find(a => a.id == de[id] && a.de.includes(id)); assert.ok(y && M.PS.vivos[id], id); assert.ok(new Set(y.diario.filter(e => e.c == 'hace').map(e => e.q)).size >= 8, id + ' hace poco'); assert.ok(y.hist.includes(de[id]) || y.hoy.includes(de[id]) || (y.ayer || []).includes(de[id]) || y.diario.some(e => typeof n.que == 'string' && e.q == n.que), id + ' nunca: ' + de[id]) }
    }
  } finally { LUGAR.escuela.gente = era }
})
test('la séptima noche: cenan antes, cierran, sin luz y sin dormir', () => {
  const { M } = listo('casa_9001', 2, 24000 * 7 + 6000); corre(M, 12800); assert.equal(M.CU.y.ruth.casa.luz, false); for (const id of ['ruth', 'caleb']) { const y = M.CU.y[id]; assert.ok(!(y.plan && y.plan.a.id == 'dormir'), id + ' duerme'); assert.ok(hizo(y, 'cena temprano', 'algo caliente', 'algo frío').length, id + ' no cenó') }
  assert.ok(!M.dato(-272, 73, 401).abierta, 'la puerta quedó abierta')
})
test('si la séptima noche los encuentra con la lámpara encendida, la apagan antes que nada', () => {
  const { M } = listo('casa_9001', 1, 24000 + 12000), C = M.CU.y.ruth.casa; M.CU.y.ruth.casa.luz = false
  for (let i = 0; i < 4000 && C.luz !== true; i++) M.tic()
  assert.equal(C.luz, true, 'la encienden al oscurecer'); M.PS.fingeHorda = true; corre(M, 900); assert.equal(C.luz, false); assert.deepEqual(M.H.errores || [], [])
})
test('al jugador: le pega, le revuelve, le regala; lo recuerda después de guardar y volver', () => {
  const { M, j } = listo('escuela', 1), y = M.CU.y.nadine, e = M.PS.vivos.nadine.e, u = j.uuid, S = M.S.server
  M.dispara('EntityEvents.hurt', { entity: e, server: S, source: { getActual: () => j }, cancel() {} }); assert.equal(M.MN.trato(y, u), 'mal'); assert.ok(M.PS.sabe.recuerda(S, j, 'nadine', 'pego'))
  j.mano = 'minecraft:bread'; M.PS.regala(S, j, 'nadine', true); assert.equal(y.conf[u], -12); assert.equal(M.PS.regala(S, j, 'nadine', true), false, 'uno por día')
  M.CU.guarda(S); M.dispara('ServerEvents.loaded', { server: S }); M.PS.vivos = {}; assert.ok(!M.CU.y.nadine); M.PS.prepara(S, M.PS.gente.nadine, { c: [41, 2, 5], l: 'x' }); assert.equal(M.CU.y.nadine.conf[u], -12)
})
test('con treinta personas y sus diarios, lo guardado pasa de 64 KB y vuelve entero; y un mundo de antes, en un solo texto, se lee igual', () => {
  const { M } = listo('escuela', 1), S = M.S.server, pd = S.persistentData, vuelve = () => { M.dispara('ServerEvents.loaded', { server: S }); M.PS.vivos = {}; M.PS.prepara(S, M.PS.gente.nadine, { c: [41, 2, 5], l: 'x' }); return M.CU.y.nadine }
  M.CU.y.nadine.conf.alguien = -12
  for (let i = 0; i < 30; i++) M.CU.guardadas['otra' + i] = { conf: { alguien: i }, diario: Array.from({ length: 40 }, (_, k) => ({ t: k, q: 'sentarse un rato a mirar por la ventana', por: 'está cansada y ya es de tarde', c: 'hace' })) }
  M.CU.guarda(S); assert.equal(vuelve().conf.alguien, -12); assert.equal(M.CU.guardadas.otra29.conf.alguien, 29)
  // menos gente: no quedan partes sueltas de la vez anterior
  const n = pd.getInt('apoc_vidas_n'); for (let i = 0; i < 30; i++) delete M.CU.guardadas['otra' + i]
  M.CU.guarda(S); assert.ok(n > 3 && pd.getInt('apoc_vidas_n') < n); assert.ok(!pd.contains('apoc_vidas_' + (n - 1))); assert.equal(vuelve().conf.alguien, -12)
  for (let i = 0; i < n; i++) pd.remove('apoc_vidas_' + i); pd.remove('apoc_vidas_n'); pd.putString('apoc_vidas', JSON.stringify({ y: { nadine: { conf: { alguien: 7 } } } })); assert.equal(vuelve().conf.alguien, 7)
})
test('si el sol está detenido o alguien cambia la hora, siguen viviendo', () => {
  const { M } = listo('casa_9001', 1), t = M.S.t; corre(M, 3000, () => { M.S.t = t }); const n = M.CU.y.ruth.diario.length; assert.ok(M.CU.y.ruth.diario.some(e => e.t > t + 1000)); M.S.t = t - 5000; corre(M, 3000); assert.ok(M.CU.y.ruth.diario.length > n); M.S.t += 9000; corre(M, 1500); assert.deepEqual(M.H.errores || [], [])
})
// un mundo con lo justo: dos edificios propios, una iglesia y dos rutas que se cruzan en el campo
test('las que viven sin misión: cada una en su lugar o en ninguno, y sin prometer nada', () => {
  const { M, j } = listo('escuela', 1), PS = M.PS, G = M.G, S = M.S.server, era = [PS.finge, G.VD, G.VZ_PIEZAS]
  const lugar = id => JSON.parse(JSON.stringify(PS.lugares(S, PS.gente[id]).map(l => [l.x, l.z])))
  try {
    PS.finge = null; G.VZ_PIEZAS = [['vandermark_comercios'], ['cinder_correo']]; G.vlHay = l => !!l.hay
    G.VD = { r: { lugares: [{ id: 'puerto', q: 'harbor', x: 500, z: 600, hay: 1 }], larkin: { m: [['i', 10, 20, 'iglesia', 1, 3, 3]] }, zonas: { mills: { m: [[0, 4, -2, 'p']] }, gap: { m: [] } }, pueblos: { haven: [0, 0], mills: [3000, 0] },
      caminos: [{ t: 0, p: [[0, 0], [500, 0], [1000, 0], [1500, 0], [2000, 0], [2500, 0], [3000, 0]] }, { t: 1, p: [[1500, 4], [1500, 500], [1500, 900], [1500, 1200], [1500, 1500]] }, { t: 2, p: [[2000, 0], [2000, 800]] }] } }
    assert.deepEqual(lugar('mina'), [[4 * 16 + 39, -2 * 16 + 40]]); assert.deepEqual(lugar('voss'), [[500, 600]]); assert.deepEqual(lugar('pell'), [[184, 344]]); assert.deepEqual(lugar('priya'), [[1509, 13]])
    for (const id of ['oakes', 'greta', 'okafor', 'beal', 'tran', 'tull']) assert.deepEqual(lugar(id), [], id + ' aparece sin su lugar')
    // el camión y la cabaña no están en todos los mundos: con lote, en su punto; sin lote, en ningún lado
    G.VZ_PIEZAS = [['valle_camion'], ['stonebrook_lenador'], ['cinder_cabana']]; G.VD.r.zonas = { campo: { m: [[2, 9, 9, 'p'], [0, 20, -5, 'p']] }, ridge: { m: [[1, -30, 7, 'p']] } }
    assert.deepEqual(lugar('lou'), [[20 * 16 + 3, -5 * 16 + 12]]); assert.deepEqual(lugar('renner'), [[-30 * 16 + 10, 7 * 16 + 10]])
    G.VD.r.zonas = { campo: { m: [[2, 9, 9, 'p']] }, ridge: { m: [] } }
    for (const id of ['lou', 'renner']) { assert.deepEqual(lugar(id), [], id + ' aparece sin su lugar'); assert.ok(!PS.donde(S, PS.gente[id]), id) }
    G.VD.r.zonas = undefined; assert.deepEqual(lugar('mina'), [], 'mundo de antes')
  } finally { [PS.finge, G.VD, G.VZ_PIEZAS] = era }
  for (const id of ['duarte', 'sloan']) assert.ok(!PS.gente[id], id + ' todavía no tiene lugar')
  for (const k in PS.CALLA) assert.ok(!M.CU.dice(k.split('.')[0]).some(o => o.t[0].endsWith(k)), k); assert.ok(M.CU.dice('greta').length > 20)
})
test('matar a un infectado no es un favor: el agradecimiento por ayudar sale solo si el jugador ayudó', () => {
  const { M, j } = listo('escuela', 1), y = M.CU.y.nadine, f = M.CU.y.farrow, u = j.uuid, S = M.S.server
  M.CU.rec(y, 'mato', u, 25); assert.equal(M.MN.trato(y, u), 'bien'); assert.ok(!M.PS.sabe.recuerda(S, j, 'nadine', 'ayudo')); M.CU.rec(y, 'regalo', u, 18); assert.ok(!M.PS.sabe.recuerda(S, j, 'nadine', 'ayudo'), 'la frase de Nadine nombra una carga')
  M.CU.rec(f, 'regalo', u, 18); assert.ok(M.PS.sabe.recuerda(S, j, 'farrow', 'ayudo'))
})
test('le hablan sentada: se levanta, se da vuelta, contesta de frente y después sigue con lo suyo', () => {
  const { M, c, j } = listo('casa_9001', 1); let y = null; for (let i = 0; i < 40000 && !y; i++) { M.tic(); y = ['ruth', 'caleb'].map(k => M.CU.y[k]).find(q => q.puesto && !q.alerta && M.PS.vivos[q.id]) }
  assert.ok(y, 'nadie se sentó'); const v = M.PS.vivos[y.id], e = v.e, s = y.puesto, a = e.getYaw() / 57.29578; j.setPos(s.x + Math.sin(a) * 2, s.y, s.z - Math.cos(a) * 2); const n = (M.H.dicho || []).length
  M.PS.llama(M.S.server, j, y.id, false); assert.equal(y.puesto, null, 'sigue en el asiento'); assert.equal(e.x, s.x); corre(M, 14); assert.ok(!v.gira && v.habla, 'no atendió')
  const g = Math.atan2(j.z - e.z, j.x - e.x) * 57.29578 - 90, d = Math.abs(((g - e.getYaw()) % 360 + 540) % 360 - 180); assert.ok(d < 15, 'a ' + d + ' grados'); assert.ok((M.H.dicho || []).length >= n)
  j.setPos(c[0] + 30, c[1], c[2] + 1); corre(M, 400); assert.ok(!v.habla); assert.deepEqual(M.H.errores || [], [])
})
test('Lou vive en su camión y Renner en su cabaña: llegan a sus sitios, y Renner no usa la silla con polvo', () => {
  const espera = { camion: ['volante', 'motor', 'dormir'], lenador: ['lena', 'hacha', 'dormir'] }
  for (const n in espera) {
    const M = arma(n, 1), id = Object.keys(LUGAR[n].gente)[0], c = LUGAR[n].gente[id], j = M.jugador(c[0] + 45, c[1], c[2] + 1), hace = new Set(), puesto = {}; corre(M, 500); j.setPos(c[0] - 9, 1, c[2] + 9)
    corre(M, 26000, () => { const v = M.PS.vivos[id], y = M.CU.y[id]; if (!v || !y) return; if (y.plan && y.plan.llego) hace.add(y.plan.a.id); if (y.puesto) puesto[y.puesto.cama ? 'cama' : 'silla'] = [v.e.x, v.e.y, v.e.z, v.e.yaw].map(a => Math.round(a * 100) / 100) })
    espera[n].forEach(k => assert.ok(hace.has(k), id + ' nunca hizo ' + k + ': ' + [...hace])); assert.deepEqual(M.H.errores || [], [])
    if (n == 'camion') { assert.deepEqual(puesto.silla, [8.25, 2.08, 14.19, 90]); assert.deepEqual(puesto.cama, [9.34, 2.07, 13.5, 0]) }
    else { assert.ok(M.CU.y.renner.casa.sit.silla.every(q => q.bx != 12)); assert.equal(M.CU.y.renner.casa.sit.puerta.length, 1, 'la puerta con escalón') }
  }
})
test('Lou manda al remolque solo desde su camión, y una frase callada tampoco sale en un susto', () => {
  const M = arma('camion', 1), c = LUGAR.camion.gente.lou, S = M.S.server, G = M.G, era = G.cuDice; M.jugador(c[0] + 6, c[1], c[2] + 1); corre(M, 500)
  const y = M.CU.y.lou, sale = () => { const l = new Set(); G.cuDice = (_, t) => l.add(t[0]); for (let i = 0; i < 60; i++) { y.dijo = {}; G.cuMurmura(y, 'susto') } return [...l].sort() }
  try {
    assert.deepEqual(sale(), ['lou.low1', 'lou.low2'])
    M.PS.CALLA['lou.low1'] = 1; assert.deepEqual(sale(), ['lou.low2']); delete M.PS.CALLA['lou.low1']
    M.PS.dato(S, 'lou').hogar = [0, 0, 0]; assert.deepEqual(sale(), ['lou.low2'], 'vive en la base y habla de su remolque')
  } finally { G.cuDice = era; delete M.PS.dato(S, 'lou').hogar }
})
test('nadie de la historia hace esperar más de dos segundos: ni con la casa sin recorrer, ni con el jugador mirando su lugar', () => {
  for (const n of ['parada_9001', 'escuela', 'casa_9001']) for (const caso of ['casa sin fin', 'lo miran', 'poniéndose al día']) {
    const M = arma(n, 1), ids = M.PS.orden.slice(), c = Object.values(LUGAR[n].gente)[0], paso = M.G.LUGAR.paso, alcanza = M.G.cuAlcanza, mira = M.G.psLoVe, q = n + ', ' + caso
    ids.forEach(i => { M.PS.gente[i].historia = M.PS.gente[i].historia || true })
    if (caso == 'casa sin fin') M.G.LUGAR.paso = () => false
    if (caso == 'lo miran') M.G.psLoVe = () => true
    if (caso == 'poniéndose al día') M.G.cuAlcanza = () => false
    corre(M, 100); const j = M.jugador(c[0] + 4, c[1], c[2] + 1); let t = 0; while (t < 400 && !ids.every(i => M.PS.vivos[i])) { M.tic(); t++ }
    assert.ok(t <= 65, q + ': ' + t + ' ticks'); for (const i of ids) { const e = M.PS.vivos[i].e; assert.ok(Math.hypot(e.x - c[0], e.z - c[2]) < 26, q + ' ' + i) }
    // y cuando por fin se conoce la casa, vive como todos
    M.G.LUGAR.paso = paso; M.G.cuAlcanza = alcanza; M.G.psLoVe = mira; j.setPos(c[0] + 15, c[1], c[2] + 1); corre(M, 1500)
    for (const i of ids) { assert.ok(M.PS.vivos[i] && M.CU.y[i].casa && M.CU.y[i].casa.fin && !M.CU.y[i].alcanza, q + ' ' + i); assert.ok(M.CU.y[i].diario.some(e => e.c == 'hace'), q + ' ' + i + ' no hace nada') }
    assert.deepEqual(M.H.errores || [], [], q)
  }
})
test('de noche y con la casa todavía sin recorrer, igual se acuestan; y al conocerla no se los despierta', () => {
  const M = arma('casa_9001', 1), c = Object.values(LUGAR.casa_9001.gente)[0], paso = M.G.LUGAR.paso, ids = ['ruth', 'caleb'], pose = id => M.PS.vivos[id] && String(M.PS.vivos[id].e.persistentData.getString('apoc_pose'))
  M.S.t = 24000 * 3 + 15000; M.G.LUGAR.paso = () => false; M.jugador(c[0] + 15, c[1], c[2] + 1); corre(M, 700)
  for (const id of ids) assert.equal(pose(id), 'sleep', id)
  M.G.LUGAR.paso = paso; let de = 0; corre(M, 1500, () => { if (ids.some(id => pose(id) != 'sleep')) de++ }); assert.ok(M.CU.casas.some(q => q.fin), 'no recorrió la casa'); assert.equal(de, 0, 'se levantó')
  M.S.t = 24000 * 4 + 200; corre(M, 1500); for (const id of ids) { assert.notEqual(pose(id), 'sleep', id + ' no se levanta'); assert.ok(M.CU.y[id].casa.fin && M.CU.y[id].diario.some(e => e.c == 'hace'), id) }
  assert.deepEqual(M.H.errores || [], [])
})
test('quien va con el jugador, está herida o espera que le hablen, huye sola; con la mente al mando, no hay dos que manden', () => {
  const { M, c, j } = listo('casa_9001', 1), v = M.PS.vivos.ruth, q = M.PS.dato(M.S.server, 'ruth'), huye = () => v.evita && v.e.metas.has(v.evita)
  assert.ok(v.evita && !huye(), 'manda la mente')
  for (const k of ['herida', 'libre']) { q[k] = 1; corre(M, 20); assert.ok(huye(), k); delete q[k]; corre(M, 20); assert.ok(!huye(), k + ' ya no') }
  M.PS.sigue(M.S.server, 'ruth', j); corre(M, 20); assert.ok(huye(), 'lo sigue')
  // lejos espera sentada, y cuando el jugador vuelve lo sigue otra vez
  j.setPos(c[0] + 90, c[1], c[2] + 1); corre(M, 100); assert.equal(String(v.e.persistentData.getString('apoc_pose')), 'sit'); j.setPos(c[0] + 15, c[1], c[2] + 1); const d = v.e.distanceToEntitySqr(j); corre(M, 300); assert.ok(v.e.distanceToEntitySqr(j) < Math.max(20, d * 0.5), 'no volvió a seguirlo')
  assert.deepEqual(M.H.errores || [], [])
})
test('quien se muda a un lugar ya recorrido conoce enseguida las camas que le acaban de poner', () => {
  // recorrida: la casa ya se conocía sin camas, como la parada de Larkin cuando llegan Ruth y Caleb. a medias: se ponen mientras se recorre
  for (const caso of ['recorrida', 'a medias', 'mirándola de nuevo']) for (const s of [1, 2]) {
    const M = arma('casa_9001', s), c = Object.values(LUGAR.casa_9001.gente)[0], ids = ['ruth', 'caleb'], S = M.S.server, camas = [], q = caso + ' ' + s
    for (let x = -14; x <= 14; x++) for (let z = -14; z <= 14; z++) for (let y = -2; y <= 5; y++) { const p = [c[0] + x, c[1] + y, c[2] + z], b = M.dato(...p); if (/_bed$|:mat$/.test(b.id || b.t || '')) { camas.push([p, { libre: undefined, piso: undefined, techo: undefined, ...b }]); M.pon(...p, { id: 'minecraft:air', libre: true, piso: false, techo: false }) } }
    assert.ok(camas.length >= 2, 'no encontró camas en el lugar: ' + JSON.stringify(M.dato(...c)))
    M.S.t = 24000 * 2 + 2000; M.jugador(c[0] + 15, c[1], c[2] + 1); corre(M, caso == 'a medias' ? 60 : 1500)
    if (caso == 'mirándola de nuevo') { M.CU.casas.forEach(C => { C.vieja = 1 }); corre(M, 60) }
    camas.forEach(([p, b]) => M.pon(...p, b)); ids.forEach(id => M.PS.vive(S, id, c[0], c[1], c[2])); corre(M, 500)
    M.S.t = 24000 * 3 + 15000; const durmio = {}; corre(M, 1500, () => { for (const id of ids) if (M.PS.vivos[id] && String(M.PS.vivos[id].e.persistentData.getString('apoc_pose')) == 'sleep') durmio[id] = 1 })
    assert.deepEqual(Object.keys(durmio).sort(), ['caleb', 'ruth'], q); assert.deepEqual(M.H.errores || [], [], q)
  }
})
test('una cama nueva y el farol en el punto donde va a vivir: los dos se acuestan cada uno en la suya, también si venían dormitando sentados', () => {
  // las dos camas en fila y el farol en el medio, como las deja SC.camas en un piso liso. Desde la casilla del farol no se llega a nada
  const aire = { id: 'minecraft:air', libre: true, piso: false, techo: false, puerta: undefined, abierta: undefined, lado: undefined }, sol = Object.assign({}, aire, { id: 'minecraft:stone', libre: false, piso: true, techo: true }), cosa = o => Object.assign({}, aire, { libre: false }, o); let peor = 0
  for (const antes of [false, true]) for (let s = 1; s <= 8; s++) {
    const M = arma('casa_9001', s), c = Object.values(LUGAR.casa_9001.gente)[0], S = M.S.server, ids = ['ruth', 'caleb'], pone = (x, z, b) => M.pon(c[0] + x, c[1], c[2] + z, b), cama = (x, z) => { pone(x, z, cosa({ id: 'minecraft:gray_bed', lado: 0, parte: 'foot' })); pone(x, z + 1, cosa({ id: 'minecraft:gray_bed', lado: 0, parte: 'head' })) }
    for (let x = -20; x <= 20; x++) for (let z = -20; z <= 20; z++) for (let y = -1; y <= 8; y++) M.pon(c[0] + x, c[1] + y, c[2] + z, y == -1 || y == 4 && Math.abs(x) <= 6 && Math.abs(z) <= 6 ? sol : aire)
    const j = M.jugador(c[0] + 3, c[1], c[2] + 3)
    if (antes) for (const [d, n] of [[2, 900], [6, 500], [28, 80], [1, 200]]) { M.S.t = 24000 * d + 2000; corre(M, n) }          // otros días y la hora hacia atrás: llegan con sueño y sin cama
    M.S.t = 24000 * 2 + 2000; corre(M, 60); ids.forEach(id => M.PS.sigue(S, id, j)); corre(M, 60)
    cama(-1, -1); cama(-1, 1); pone(0, 0, cosa({ id: 'immersiveengineering:lantern' })); M.PS.vive(S, 'ruth', c[0], c[1], c[2]); M.PS.vive(S, 'caleb', c[0] + 1, c[1], c[2]); corre(M, 530); M.S.t = 24000 * 3 + 15000
    const donde = {}, dur = {}; corre(M, 1500, i => { for (const id of ids) { const e = M.PS.vivos[id].e; if (String(e.persistentData.getString('apoc_pose')) != 'sleep') continue; dur[id] = (dur[id] || 0) + 1; if (!donde[id]) { donde[id] = [e.x, e.z].join(); peor = Math.max(peor, i) } } })
    assert.ok(donde.ruth && donde.caleb, 'semilla ' + s + ': ' + JSON.stringify(donde)); assert.ok(dur.ruth > 1000 && dur.caleb > 1000, 'durmieron poco: ' + JSON.stringify(dur) + ' semilla ' + s); for (const id of ids) assert.ok(!M.CU.y[id].diario.some(e => e.c == 'traba'), id + ' no llega'); assert.deepEqual(M.H.errores || [], [])
  }
  console.log('el último en acostarse, a los', peor, 'tics')
})
test('el primer golpe es un aviso que cancela el daño, y se recuerda igual; también a quien nadie puede herir', () => {
  for (const id of ['farrow', 'nadine']) for (const fijo of [false, true]) {
    const { M, j } = listo('escuela', 1), e = M.PS.vivos[id].e, S = M.S.server, antes = M.PS.gente[id].fijo; let cancelo = 0
    M.PS.gente[id].fijo = fijo; M.dispara('EntityEvents.hurt', { entity: e, server: S, damage: 1, source: { getActual: () => j }, cancel() { cancelo++ } }); M.PS.gente[id].fijo = antes
    assert.equal(cancelo, 1); assert.ok(M.PS.sabe.recuerda(S, j, id, 'pego'), id + ' fijo ' + fijo); assert.equal(M.MN.trato(M.CU.y[id], j.uuid), 'mal')
  }
})
test('un camino con un salto que no se puede volver a subir solo lo toma quien escapa', () => {
  const { M } = listo('escuela', 1), camino = (...h) => ({ getNodeCount: () => h.length, getNodePos: i => ({ getY: () => h[i] }) })
  assert.equal(M.G.cuSalto(camino(73, 74, 72)), true); assert.equal(M.G.cuSalto(camino(73, 74, 73, 72, 71)), false); assert.equal(M.G.cuSalto(camino(72, 73, 74)), false); assert.equal(M.G.cuSalto(camino()), false)
  const y = M.CU.y.farrow, v = M.PS.vivos.farrow, nav = v.e.getNavigation(), crea = nav.createPath; y.va = null; y.puesto = null
  const s = { id: 'x@1', x: y.x + 4, y: y.y, z: y.z }; nav.createPath = () => Object.assign(camino(73, 74, 72), { canReach: () => true, c: [], i: 0 })
  assert.equal(M.G.cuVa(y, s, 'anda'), 'no'); y.va = null; assert.equal(M.G.cuVa(y, s, 'corre'), 'anda'); nav.createPath = crea
})
test('quien quedó afuera sin camino a nada vuelve a su sitio, y nunca delante de un jugador', () => {
  const { M, j } = listo('escuela', 1), y = M.CU.y.farrow, v = M.PS.vivos.farrow, C = y.casa
  const lejos = () => { v.e.setPos(C.x + 12.5, C.y, C.z + 0.5); y.x = C.x + 12.5; y.z = C.z + 0.5; y.puesto = null; y.alerta = null }
  lejos(); y.malas = 5; j.setPos(C.x + 10, C.y, C.z); assert.equal(M.G.cuVuelve(y), false, 'con el jugador al lado')
  j.setPos(C.x + 60, C.y, C.z); y.malas = 4; assert.equal(M.G.cuVuelve(y), false, 'todavía busca'); y.malas = 5; y.alerta = {}; assert.equal(M.G.cuVuelve(y), false, 'asustada'); y.alerta = null
  assert.equal(M.G.cuVuelve(y), true); assert.deepEqual([v.e.x, v.e.y, v.e.z], [C.x + 0.5, C.y, C.z + 0.5]); assert.equal(y.malas, 0)
  y.malas = 9; assert.equal(M.G.cuVuelve(y), false, 'ya está en su sitio')
})
test('en un mundo de antes, Nadine deja el marcador de afuera y se vuelve a ubicar dentro de la escuela', () => {
  const fs = require('node:fs'), path = require('node:path'), t = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/server_scripts/historia_mundo.js'), 'utf8'), i = t.indexOf('function hwBase('), f = t.slice(i, t.indexOf('\n}\n', i) + 2)
  const lee = (guardado, de) => new Function('HW', 'hwLee', 'hwDelLugar', f + '; return hwBase(null, "escuela")')({ base: {} }, () => guardado ? JSON.stringify(guardado) : '', () => de)
  const de = [['m:tazas', { en: [1, 1, 1] }], ['p:nadine:1', { en: [41, 2, 5] }], ['p:farrow:0', { busca: [] }]], g = { '@lote': [0, 0, 0, 0], 'm:tazas': [1, 1, 1, 2], 'p:nadine:1': [9, 9, 9, 2], 'p:farrow:0': [5, 5, 5, 2] }
  assert.deepEqual(Object.keys(lee(g, de)), ['@lote', 'm:tazas', 'p:farrow:0']); assert.ok(lee({ ...g, 'p:nadine:1': [41, 2, 5] }, de)['p:nadine:1'], 'ya ubicada, no se toca')
  assert.ok(lee({ ...g, '@lote': null }, de)['p:nadine:1'], 'sin la escuela no hay dónde'); assert.equal(lee(null, de), null)
  const l = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/server_scripts/historia_lugares.js'), 'utf8'); assert.match(l, /id: 'nadine'.*lugar: 'escuela', en: \[41, 2, 5\]/)
})
test('las personas comparten un equipo que no las deja empujarse; al irse, salen de él', () => {
  const { M } = listo('escuela', 1), S = M.S.server, l = () => M.log.map(q => q[1]).filter(c => /^team /.test(c))
  assert.deepEqual(l().slice(0, 3), ['team add apoc_people', 'team modify apoc_people collisionRule pushOwnTeam', 'team empty apoc_people']); assert.equal(l().filter(c => /^team join apoc_people /.test(c)).length, Object.keys(M.PS.vivos).length)
  M.PS.quita(S, 'farrow'); assert.equal(l().filter(c => /^team leave /.test(c)).length, 1)
})
test('Toby vive en la casa de Odell aunque la historia lo ponga en la otra punta del patio: de noche los dos están bajo techo y se conocen', () => {
  for (let s = 1; s <= 6; s++) {
    const M = arma('parada_real', s), Y = M.CU.y, techo = id => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].some(d => !M.G.LUGAR.cielo(Y[id].casa, Y[id].x + d[0], Y[id].y, Y[id].z + d[1]));          // al borde del alero también vale
    M.jugador(-130, 73, 740)
    M.S.t = 48000 + 11000; corre(M, 1800); assert.ok(Y.toby.casa && Y.toby.casa === Y.odell.casa, 'una sola casa'); assert.equal(M.G.cuOtro(Y.odell, 'toby'), Y.toby)
    M.PS.fingeHorda = true; M.S.t = 48000 + 17500; corre(M, 600); const n = { odell: 0, toby: 0 }; corre(M, 1200, () => { for (const id in n) if (techo(id)) n[id]++ }); for (const id in n) assert.ok(n[id] > 900, id + ' bajo techo solo ' + n[id] + ' de 1200, semilla ' + s); assert.deepEqual(M.H.errores || [], [])
  }
})
test('la casa compartida se deshace cuando quien lo cuida no está, va con el jugador o se mudó lejos', () => {
  const M = arma('parada_real', 1), S = M.S.server, c = [-139, 73, 755], de = () => M.G.cuHogar(S, 'toby', c).id; M.jugador(-130, 73, 740); corre(M, 600); const o = M.PS.dato(S, 'odell'), c0 = o.c
  assert.equal(de(), 'odell'); o.m = 3; assert.equal(de(), 'toby'); delete o.m; o.sigue = 'j1'; assert.equal(de(), 'toby'); delete o.sigue; o.c = [c0[0] + 60, c0[1], c0[2]]; assert.equal(de(), 'toby'); o.c = c0; assert.equal(M.G.cuHogar(S, 'odell', c0).id, 'odell')
})
test('con infectados en el patio la noche de la horda, huyen hacia otro techo: menos de la mitad del tiempo a la calle', () => {
  let n = 0, fuera = 0
  for (let s = 1; s <= 6; s++) {
    const M = arma('parada_real', s), Y = M.CU.y; M.jugador(-130, 73, 740); M.S.t = 48000 + 11000; corre(M, 1800); M.PS.fingeHorda = true; M.S.t = 48000 + 17500
    const C = Y.odell.casa, lejos = o => Math.abs(o.x - C.x) + Math.abs(o.z - C.z); [8, 12, 15].forEach(d => { const b = C.sit.lejos.reduce((a, o) => Math.abs(lejos(o) - d) < Math.abs(lejos(a) - d) ? o : a); M.zombi(b.x, b.y, b.z) })
    corre(M, 600); corre(M, 700, () => { for (const id of ['odell', 'toby']) { n++; if (M.G.LUGAR.cielo(C, Y[id].x, Y[id].y, Y[id].z)) fuera++ } }); assert.deepEqual(M.H.errores || [], [])
  }
  assert.ok(fuera < n * 0.5, 'a la calle ' + fuera + ' de ' + n)
})
test('en la noche de la horda nadie se esconde quieto a cielo abierto si hay un techo cerca, aunque el infectado solo se oiga', () => {
  let n = 0, fuera = 0
  for (let s = 1; s <= 8; s++) {
    const M = arma('parada_real', s), Y = M.CU.y; M.jugador(-130, 73, 740); M.S.t = 48000 + 11000; corre(M, 1800); M.PS.fingeHorda = true; M.S.t = 48000 + 17500; const z = M.zombi(-163.5, 73, 734.5); z.nav.moveTo = () => {}
    ;['odell', 'toby'].forEach((id, i) => { const e = M.PS.vivos[id].e; M.G.cuLevanta(Y[id], e); Y[id].plan = null; Y[id].pausa = 0; e.nav.stop(); e.setPos(-153.5 + i, 73, 734.5); Y[id].alerta = { t: M.CU.T, ya: {}, esc: 0 }; e.hasLineOfSight = o => o !== z })
    corre(M, 300); corre(M, 600, () => { for (const id of ['odell', 'toby']) { n++; if (M.G.LUGAR.cielo(Y[id].casa, Y[id].x, Y[id].y, Y[id].z)) fuera++ } }); assert.deepEqual(M.H.errores || [], [])
  }
  assert.ok(fuera < n * 0.1, 'a cielo abierto ' + fuera + ' de ' + n)
})
