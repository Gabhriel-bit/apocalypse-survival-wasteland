// O papel do jogador contra o mundo que ele descreve, sem abrir o jogo: os mesmos scripts do pack, num Minecraft de mentira (apoio_mapa.js).  node --test testes/unit/mapa_e_mundo.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, cliente, terreno, lee, B } = require('./apoio_mapa.js'), fs = require('node:fs')
const s = servidor(), VACIO = { carga: 0 }; s.da('carga', {}); for (let i = 0; i < 40000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
const R = s.v('VD.r'), TX = s.v('VD.textos')
const HALLA = { on_foot: 'small', flat_tire: 'small', hit_pole: 'small', graves: 'small', campfire: 'small', route_sign: 'small', overturned_truck: 'medium', waiting_camp: 'medium', army_stop: 'medium', traffic_jam: 'big' }
const listaH = 'global.ACHADOS_DE_ESTRADA = ' + JSON.stringify(Object.fromEntries(Object.entries(HALLA).map(([k, v]) => [k, { size: v, variants: 6 }]))), conH = (x = {}) => { const q = servidor(Object.assign({ ciudad: [listaH] }, x)); q.da('carga', {}); for (let i = 0; i < 40000 && q.v('VD.C != null || VD.falta > 0'); i++) q.tick(1); as.deepEqual(q.errores, []); return q }
const ejeDe = (R, x, z) => { let m = [1e9]; for (const c of R.caminos) for (let i = 1; i < c.p.length; i++) { const [a, b] = [c.p[i - 1], c.p[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); if (d < m[0]) m = [d, c.t] } return m }
const conPapel = (x = {}) => { const q = servidor(Object.assign({ pd: (d => { s.pd.m.forEach((v, k) => d.m.set(k, v)); ['apoc_ruta_n', 'apoc_sobre', 'apoc_masa'].forEach(k => d.m.delete(k)); return d })(require('./apoio_mapa.js').datos()) }, x)); q.da('carga', {}); return q }
const lector = (q, x, z, hojas = ['ruta']) => { const p = q.jugador(x, z); p.persistentData.putString('apoc_mapa', JSON.stringify({ v: 2, hojas, marcas: [], vistos: [], n: 0 })); p.notas = () => (JSON.parse(p.persistentData.getString('apoc_mapa')).cambios || []).map(c => c[0]); p.avisos = () => p.red.filter(r => r[0] == 'apoc_anota').length; return p }
const orilla = (k, x = {}) => { const q = servidor(Object.assign({ pd: conPapel().pd }, x)); q.da('carga', {}); const c = q.v('VD.r.pueblos.' + k), ce = q.v('VR.cerca'), l = Object.keys(ce).filter(e => ce[e].length).map(e => e.split(',').map(Number)).filter(e => { const d = Math.hypot(e[0] * 16 + 8 - c[0], e[1] * 16 + 8 - c[1]); return d < 900 && !terreno(e[0] * 16 + 8, e[1] * 16 + 8).ciudad }).sort((a, b) => Math.hypot(a[0] * 16 - c[0], a[1] * 16 - c[1]) - Math.hypot(b[0] * 16 - c[0], b[1] * 16 - c[1])).slice(0, 160); q.bloques.clear(); q.ctx.lk = l.map(e => e.join()); q.v("lk.forEach(k => { var f = vrChunk(Utils.server.overworld(), k); if (f) while (!f()) {} })"); as.deepEqual(q.errores, []); return q }
test('o cálculo do vale termina sem erros e fica guardado', () => { as.deepEqual(s.errores, []); as.equal(s.v('VD.fase'), 'listo'); as.equal(s.pd.getInt('apoc_valle_n'), TX.length) })
test('as cinco cidades e os povoados caem sobre cidades de verdade', () => { for (const k of ['haven', 'mills', 'landing', 'gap', 'ridge']) as.ok(terreno(...R.pueblos[k]).ciudad, k); for (const m of R.menores) as.ok(terreno(...m).ciudad, String(m)) })
test('ao reabrir o mundo nada é calculado de novo', () => { const q = servidor({ pd: s.pd }); q.da('carga', {}); as.equal(q.v('VD.C'), null); as.equal(JSON.stringify(q.v('VD.r')), JSON.stringify(R)); as.equal(q.fijos.length, s.fijos.length) })
test('o que o jogo espalha ao acaso só é impresso se existe, no lugar exato', () => {
  const caja = (x, z, w, d) => ({ minX: () => x, maxX: () => x + w, minZ: () => z, maxZ: () => z + d }), ini = (x, z, w, d) => ({ isValid: () => true, getBoundingBox: () => caja(x, z, w, d), getPieces: () => [{ getBoundingBox: () => caja(x, z, w, d) }] })
  const hay = {}, q = servidor({ sueltas: (que, cx, cz) => { const k = que + '|' + cx + ',' + cz; if (/school/.test(que)) return { isValid: () => false }; if (/mirazad|stone|west/.test(que)) return null; hay[k] = [cx * 16, cz * 16]; return ini(cx * 16, cz * 16, 60, 40) } })
  q.da('carga', {}); for (let i = 0; i < 60000 && q.v('VD.C != null || VD.falta > 0'); i++) q.tick(1); as.deepEqual(q.errores, []); const l = q.v('VD.r.lugares'), su = l.filter(o => /^s\d/.test(o.id))
  as.ok(su.some(o => o.q == 'prison') && su.some(o => o.q == 'fair')); as.ok(!su.some(o => o.q == 'school'), 'un comienzo no válido no se imprime')
  for (const o of su) as.ok(Object.values(hay).some(h => o.x == h[0] + 30 && o.z == h[1] + 20) && o.b == o.z + 20 && Math.abs(o.x) < 4800 && Math.abs(o.z) < 3200, JSON.stringify(o))
  const c = cliente(), C = c.mdCola(), g = {}; c.mdAbre(C, c.mdJunta(q.v('VD.textos')), g, 301, 201); while (C.paso()) {} let n = 0; for (const [k, h] of Object.entries(hay)) if (/common/.test(k)) { const i = Math.round((h[0] + 12 + 4800) / 32), j = Math.round((h[1] + 12 + 3200) / 32); if (g.casa[j * 301 + i]) n++; else as.ok(g.agua[j * 301 + i], 'sin casita en ' + h) } as.ok(n > 3, 'barrios ' + n)
  for (const i of ['en', 'pt', 'es']) { const o = c.mrColoca(c.MAPA_REF, 1, i, q.v('VD.r'), [], 1, []); as.ok(o.ic.some(u => u.q == 'fair'), i); as.ok(c.MAPA_REF['rotulos_' + i]['1|f|fair'] && c.MAPA_REF.nombres_funcion.fair[i]) }
})
test('achados de estrada: sempre os mesmos, espalhados, sem repetir perto, fora da água, das cidades e dos postos, e sem tapar a pista', () => {
  const q = conH(), r = q.v('VD.r'), l = r.hallazgos, en = q.v('vhEn'); as.ok(l.length > 60, 'hallazgos ' + l.length); as.equal(JSON.stringify(conH().v('VD.r.hallazgos')), JSON.stringify(l)); as.equal(R.hallazgos, undefined, 'sin la lista instalada no se promete nada')
  const n = { small: 0, medium: 0, big: 0 }, medio = l.map(h => en(h, 7.5, 5)), via = l.map(h => ejeDe(r, ...en(h, 7.5, 3))[1]), asf = l.filter((h, i) => via[i] < 2); asf.forEach(h => { n[HALLA[h[0]]]++ }); as.ok(n.small / asf.length > .5 && n.small / asf.length < .72 && n.big > 2 && n.big / asf.length < .14, JSON.stringify(n)); as.equal(new Set(l.map(h => h[0])).size, 10)
  const tie = l.filter((h, i) => via[i] == 2); as.ok(tie.length > 1, 'em estradas de terra: ' + tie.length); tie.forEach(h => as.ok(q.v('VH.TIERRA')[h[0]] && h[6], h[0] + ' numa estrada de terra'))
  l.forEach((h, i) => {
    const campo = !!h[6]; if (campo) as.ok(q.v('VH.CAMPO')[h[0]], h[0] + ' pisa la calzada y está en una ruta inclinada')
    for (let j = 0; j < i; j++) { const d = Math.hypot(medio[i][0] - medio[j][0], medio[i][1] - medio[j][1]); as.ok(d > 85, 'a la vista de otro: ' + d); if (l[j][0] == h[0] && l[j][1] == h[1]) as.ok(d > 1950, 'repetido a ' + d) }
    for (const c of r.sobre.controles) as.ok(Math.hypot(c[0] - medio[i][0], c[1] - medio[i][1]) > 50, 'encima de un control')
    for (let a = 0; a < 16; a += 3) for (let b = 0; b < 16; b += 3) { const [x, z] = en(h, a, b), t = terreno(x, z); as.ok(!t.agua && !t.ciudad, 'agua o ciudad ' + h); if (b > 5) { const e = ejeDe(r, x, z); as.ok(e[0] > [4.6, 3.4, 2.1][e[1]] - .5, 'tapa una ruta a ' + e[0] + ' ' + h) } }
    if (!campo) for (const a of [0, 8, 15]) as.ok(ejeDe(r, ...en(h, a, 0))[0] <= 1.5, 'no sigue la ruta ' + h); else { const e = Math.min(...[0, 5, 10, 15].map(a => ejeDe(r, ...en(h, a, 6))[0])); as.ok(e < 12, 'lejos de la ruta: ' + e) }
  })
})
test('um achado é colocado uma vez só, com o chão nivelado; onde alguém já viveu, não', () => {
  const p = conH(), l = p.v('VD.r.hallazgos'), en = p.v('vhEn')
  for (const h of [l.find(x => !x[6]), l.find(x => x[6])]) {
    const w = en(h, 8, 6), pone = x => { const q = servidor(Object.assign({ ciudad: [listaH], pd: p.pd }, x)); q.da('carga', {}); q.jugador(w[0], w[1]); q.tick(1500); as.deepEqual(q.errores, []); return q }, orden = `place template apocalypse:route/${h[0]}_${h[1]}${h[4] && p.v('VR_GIRADOS').test(`route/${h[0]}_${h[1]}`) ? '_g' + h[4] : ''} ${h[2]} ${h[5] + 1} ${h[3]} ${['none', 'clockwise_90', '180', 'counterclockwise_90'][h[4]]}`
    p.pd.m.delete('apoc_ruta_n'); p.pd.m.delete('apoc_sobre'); const q = pone({}), van = () => q.cmds.filter(c => c == orden).length; as.equal(van(), 1, orden); q.tick(900); as.equal(van(), 1)
    for (let a = 0; a < 16; a++) for (let b = 6; b < 16; b++) { const [x, z] = en(h, a, b), s = q.bloques.get(x + ',' + h[5] + ',' + z); as.ok(/dirt|grass|podzol|moss/.test(s), 'sin tierra bajo el hallazgo: ' + s); for (let y = h[5] + 1; y <= terreno(x, z).alto; y++) as.match(String(q.bloques.get(x + ',' + y + ',' + z)), /air/) }
    p.pd.m.delete('apoc_ruta_n'); p.pd.m.delete('apoc_sobre'); as.equal(pone({ habitado: () => 9000 }).cmds.filter(c => c == orden).length, 0)
  }
})
test('regressão: ao reabrir, o Lost Cities chama de cidade o chunk que uma aldeia deixou natural; a estrada que esperava a vez se faz igual', () => {
  const pista = aldeia => {
    const q = conPapel({ aldeia: () => aldeia }), c = q.v('VD.r.caminos')[0].p, ce = q.v('VR.cerca'), k = c.map(p => [Math.floor(p[0] / 16), Math.floor(p[1] / 16)]).find(e => (ce[e.join()] || []).length && !q.v('VR.calle')[e.join()] && !terreno(e[0] * 16 + 8, e[1] * 16 + 8).ciudad && !terreno(e[0] * 16 + 8, e[1] * 16 + 8).agua)
    q.v(`VD_LC.lostCitiesImp.getLostInfo = () => ({ getChunkInfo: () => ({ isCity: () => true, getCityLevel: () => 0 }) })`)
    const n = q.bloques.size, t = q.v(`vrChunk(Utils.server.overworld(), '${k.join()}')`); if (t) while (!t()) {} as.deepEqual(q.errores, []); return q.bloques.size - n
  }
  as.ok(pista(true) > 40, 'sem estrada ao lado da aldeia'); as.equal(pista(false), 0, 'dentro de uma cidade de verdade a rua já existe')
})
test('uma ponte cortada só é anotada por quem tem um papel e viu, e some quando é consertada', () => {
  const b = R.sobre.puentes[0], q = conPapel({ fiel: true }), p = lector(q, b[0], b[1]), sin = lector(q, b[0], b[1], []), lejos = lector(q, b[0] + 900, b[1]); q.tick(1500); as.deepEqual(q.errores, []); as.deepEqual(p.notas(), [], 'el puente entero no se anota')
  const quita = [...q.bloques].filter(([k]) => { const [x, , z] = k.split(',').map(Number); return Math.abs(x - b[0]) < 7 && Math.abs(z - b[1]) < 7 && terreno(x, z).agua }); as.ok(quita.length > 40, 'puente de ' + quita.length); quita.forEach(([k]) => q.bloques.delete(k)); q.tick(400)
  as.deepEqual(q.errores, []); as.deepEqual(p.notas(), ['cut']); as.equal(p.avisos(), 1); as.deepEqual(sin.notas(), []); as.deepEqual(lejos.notas(), []); q.tick(900); as.equal(p.avisos(), 1, 'se avisa una vez')
  quita.forEach(([k, v]) => q.bloques.set(k, v)); q.tick(400); as.deepEqual(p.notas(), [])
})
test('prédio ou posto caído é riscado só se alguém o viu inteiro', () => {
  const l = R.lugares.find(x => x.f), c = R.sobre.controles[0]
  for (const [x, z, k, r] of [[l.x, l.z, 'gone', 16], [c[0], c[1], 'post', 4]]) {
    const q = conPapel(), p = lector(q, x + 6, z); let alto = 20; q.encima = (a, b) => 70 + (Math.abs(a - x) <= r && Math.abs(b - z) <= r ? alto : 0); q.tick(1200); as.deepEqual(p.notas(), []); as.deepEqual(q.errores, [])
    alto = 13; q.tick(300); as.deepEqual(p.notas(), [], 'dañado no es caído'); alto = 2; q.tick(300); as.deepEqual(p.notas(), [k]); alto = 20; q.tick(300); as.deepEqual(p.notas(), [])
  }
  const q = conPapel(), p = lector(q, l.x, l.z); q.encima = () => 70; q.tick(1200); as.deepEqual(p.notas(), [], 'nadie lo vio entero')
})
test('zona limpa, base e gente que se mudou: cada jogador tem o seu, e a zona limpa vence em três dias', () => {
  const l = R.lugares.find(x => x.f), q = conPapel(), p = lector(q, l.x, l.z), otro = lector(q, l.x + 5, l.z); otro.username = 'Otra'
  const mata = n => { for (let i = 0; i < n; i++) q.da('muere', { entity: { x: l.x, y: 70, z: l.z, isMonster: () => true, level: p.level }, source: { player: p } }) }
  mata(10); q.tick(1500); as.deepEqual(p.notas(), []); mata(12); q.tick(600); as.deepEqual(p.notas(), [], 'recién mató: todavía no'); q.tick(900); as.deepEqual(p.notas(), ['clear']); as.deepEqual(otro.notas(), []); q.dia = 2; q.tick(300); as.deepEqual(p.notas(), ['clear']); q.dia = 3; q.tick(300); as.deepEqual(p.notas(), [])
  p.cama = [100, 200]; q.tick(300); as.deepEqual(p.notas(), ['home']); p.cama = [500, 200]; q.tick(300); as.deepEqual(JSON.parse(p.persistentData.getString('apoc_mapa')).cambios.map(c => c.slice(0, 3)), [['home', 500, 200]]); p.cama = null; q.tick(300); as.deepEqual(p.notas(), [])
  q.ctx.pj = p; as.equal(q.v("global.mapaAnota(pj, 'moved', 300, 400)"), true); as.equal(q.v("global.mapaAnota(pj, 'cualquiera', 300, 400)"), false); as.deepEqual(p.notas(), ['moved'])
  for (let i = 0; i < 60; i++) q.v(`global.mapaAnota(pj, 'moved', ${i * 10}, 0)`); as.equal(p.notas().length, 40); as.deepEqual(q.errores, [])
})
test('prédio infestado que ficou limpo é marcado por quem estava perto, e a nota de prédio caído manda', () => {
  const q = conPapel(), alma = { total: 5, mata: 0, rara: true }, multi = { w: () => 3, h: () => 2 }, viejo = q.ctx.Java.loadClass; q.ctx.Java = { loadClass: n => n == 'mcjty.lostsouls.setup.ModSetup' ? { lostCities: { getLostInfo: () => ({ getChunkInfo: () => ({ getMultiBuildingInfo: () => alma.solo ? null : multi }) }) } } : n == 'mcjty.lostsouls.data.LostSoulData' ? { getSoulData: () => ({ isHaunted: () => alma.rara, getTotalMobs: () => alma.total, getNumberKilled: () => alma.mata }) } : viejo(n) }
  const p = lector(q, 170, 340), otro = lector(q, 190, 330), sin = lector(q, 170, 340, []), lejos = lector(q, 400, 340), tag = t => ({ toArray: () => t }), guarda = x => JSON.parse(x.persistentData.getString('apoc_mapa')).cambios
  const cae = (t = ['_ls_/minecraft:overworld/10/20'], dim = 'minecraft:overworld') => { q.da('muere', { entity: { x: 170, y: 70, z: 340, isMonster: () => true, getTags: () => tag(t), level: { dimension: dim } }, source: null }); q.tick(1) }
  for (let i = 1; i < 5; i++) { alma.mata = i; cae() } as.deepEqual(p.notas(), [], 'todavía quedan'); alma.mata = 5; cae(['otra']); as.deepEqual(p.notas(), [], 'no era del edificio'); cae(undefined, 'minecraft:the_nether'); as.deepEqual(p.notas(), [])
  cae(); as.deepEqual(guarda(p), [['safe', 184, 336, '10,20']]); as.deepEqual(otro.notas(), ['safe']); as.deepEqual(sin.notas(), []); as.deepEqual(lejos.notas(), []); cae(); as.equal(p.avisos(), 1, 'se avisa una vez')
  alma.solo = true; cae(['_ls_/minecraft:overworld/11/21']); as.deepEqual(guarda(p)[1], ['safe', 184, 344, '11,21']); alma.rara = false; cae(['_ls_/minecraft:overworld/12/21']); as.equal(p.notas().length, 2)
  q.ctx.pj = p; const pone = (k, x, z) => q.v(`global.mapaAnota(pj, '${k}', ${x}, ${z})`); pone('gone', 190, 340); as.deepEqual(p.notas(), ['gone'], 'la nota de caído borra el visto'); as.equal(pone('safe', 184, 336), false)
  for (let i = 0; i < 30; i++) pone('safe', 1000 + i * 50, 0); as.equal(p.notas().filter(k => k == 'safe').length, 24); for (let i = 0; i < 60; i++) pone('moved', i * 10, 0); as.deepEqual([...new Set(p.notas())], ['moved'], 'lo primero que se borra son los vistos... y nunca pasa del tope'); as.equal(p.notas().length, 40); as.equal(pone('safe', 3000, 0), false, 'un visto no le quita el lugar a otra nota'); as.equal(p.notas().length, 40); as.deepEqual(q.errores, [])
})
test('o visto de prédio limpo sai de cima de um nome, e só se move se precisa', () => {
  const c = cliente(), en = (x, y) => x >= 0 && y >= 0 && x <= 500 && y <= 500, pisa = (p, l, r) => p[0] - l / 2 < r[0] + r[2] && p[0] + l / 2 > r[0] && p[1] - l / 2 < r[1] + r[3] && p[1] + l / 2 > r[1], l = [[150, 190, 100, 14]]
  as.deepEqual([...c.mdCorre([200, 200], 12, [], en)], [200, 200]); const p = c.mdCorre([200, 200], 12, l, en); as.ok(!pisa(p, 12, l[0]), String(p)); as.ok(Math.hypot(p[0] - 200, p[1] - 200) <= 24 * 1.5); as.deepEqual([...c.mdCorre([200, 200], 12, [[0, 0, 500, 500]], en)], [200, 200])
})
test('o que é escrito à mão não tapa um nome impresso nem sai da folha', () => {
  const c = cliente(), en = (x, y) => x >= 0 && y >= 0 && x <= 500 && y <= 500, choca = (p, o, w, h, l) => l.some(r => p[0] + o[0] < r[0] + r[2] && p[0] + o[0] + w > r[0] && p[1] + o[1] - h / 2 < r[1] + r[3] && p[1] + o[1] + h / 2 > r[1])
  as.deepEqual([...c.mdHueco([200, 200], 80, 20, 15, [], en)], [15, 0]); const l = [[210, 185, 100, 30]], o = c.mdHueco([200, 200], 80, 20, 15, l, en); as.ok(!choca([200, 200], o, 80, 20, l)); as.ok(c.mdHueco([480, 200], 80, 20, 15, [], en)[0] < 0)
  const t = lee('client_scripts/mapa_jugador.js'), k = [...lee('server_scripts/mapa_cambios.js').match(/MC_VALE = \[(.*?)\]/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]), en_us = JSON.parse(lee('assets/apocalypse_mapa/lang/en_us.json')); as.equal(k.length, 8); for (const q of k) { as.match(t, new RegExp('MJ_CAMBIO = \\{[^}]*' + q + ':')); as.ok(en_us['apocalypse.map.hand.' + q], q) }
})
test('se uma parte opcional falha, o vale termina mesmo assim e avisa', () => {
  const casos = [["vdSueltas = () => { throw new Error('sin registro') }", /loose structures/], ["vdSueltas = C => { C.luego([() => { C.luego([() => { throw new Error('tarde') }]) }]) }", /loose structures/], ["VD_Regs = null", /loose structures|structures over buildings/], ["vdDespeja = () => { throw new Error('sem registro') }", /structures over buildings/], ["vhElige = () => { throw new Error('lista rota') }", /road finds/]]
  for (const [t, r] of casos) { const q = servidor({ ciudad: [listaH] }); q.v(t); q.da('carga', {}); for (let i = 0; i < 40000 && q.v('VD.C != null || VD.falta > 0'); i++) q.tick(1); as.equal(q.v('VD.fase'), 'listo', t); as.ok(q.errores.length >= 1 && q.errores.every(e => r.test(e)), t + ' ' + q.errores[0]); as.equal(q.v('VD.r.lugares.length') >= R.lugares.length, true) }
})
test('o que o exército imprimiu é construído uma vez só: cerca, posto com placa e barreiras', () => {
  const o = R.sobre, k = o.controles[0], q = servidor({ pd: s.pd }); q.da('carga', {}); q.jugador(k[0], k[1]); q.tick(900); as.deepEqual(q.errores, [])
  const hay = [...q.bloques], cuenta = r => hay.filter(([, b]) => r.test(b)).length, sig = () => [...q.bloques].filter(([, b]) => /:board_checkpoint_\d\[facing=/.test(b)).length
  as.ok(cuenta(/green_terracotta/) > 20, 'garita'); as.ok(cuenta(/^minecraft:light_gray_concrete$/) >= 10, 'barreras'); for (const [r, n] of [[/:sandbag\[/, 7], [/:spotlight\[/, 2], [/:barriergate\[/, 1], [/:barriergatepole\[/, 2]]) as.equal(cuenta(r), n, String(r)); as.equal(sig(), 1); as.match(q.pd.getString('apoc_sobre'), /c0/); q.tick(600); as.equal(sig(), 1)
  const i = o.cordon.findIndex((p, n) => n && [p, o.cordon[n - 1]].every(v => !terreno(...v).agua && !terreno(...v).ciudad)), a = o.cordon[i], v = servidor({ pd: s.pd }); v.da('carga', {}); v.jugador(a[0], a[1]); v.tick(900); as.deepEqual(v.errores, [])
  const reja = [...v.bloques].filter(([, b]) => /:wiremesh\[facing=(north|east)\]$/.test(b)).map(([p]) => p.split(',').map(Number)); as.ok(reja.length > 30, 'rejas ' + reja.length)
  for (const [x, , z] of reja) { as.ok(!terreno(x, z).agua); let d = 1e9; for (let n = 1; n < o.cordon.length; n++) { const [p, r] = [o.cordon[n - 1], o.cordon[n]], dx = r[0] - p[0], dz = r[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - p[0] - t * dx, z - p[1] - t * dz)) } as.ok(d <= 1.5, 'reja a ' + d + ' de la línea impresa') }
})
test('o museu fica junto da siderúrgica, com a entrada para a rua; sem a peça dele nada muda', () => {
  const llano = () => ({ agua: false, ciudad: false, bosque: false, alto: 74 }), acre = { 'apocalypse:aceria': [7, 3] }, est = { 'apocalypse:estacion_tren': [3, 3] }, mus = { 'apocalypse:museo': [2, 2] }
  const mira = (q, l, n, donde) => { as.ok(l && l.f && l.fs, donde); as.equal(l.fs.length, n, donde); as.equal(l.fs[0], l.f); const a = l.f, m = l.fs[n - 1], tapa = {}; as.equal(m[0], 'apocalypse:museo'); as.ok(Math.max(a[1] - m[1], m[1] - a[1] - 7, a[2] - m[2], m[2] - a[2] - 3) <= 13, donde + ': lejos ' + m)
    for (const [id, x, z] of l.fs) for (let i = 0; i < { aceria: 7, estacion_tren: 3, museo: 2 }[id.split(':')[1]]; i++) for (let j = 0; j < (id.endsWith('museo') ? 2 : 3); j++) { const c = (x + i) + ',' + (z + j); as.ok(!tapa[c], donde + ': pisa ' + c); tapa[c] = 1; as.equal(q.v(`VD.usados['${c}']`), 1); as.ok(!q.v(`Boolean(vdMoja(${x + i}, ${z + j}))`), 'en el agua') }
    for (const i of [0, 1]) { as.notEqual((m[1] + i) & 3, 0, 'corta una calle'); as.notEqual((m[2] + i) & 3, 0, 'corta una calle') } as.equal((m[2] + 2) & 3, 0, donde + ': la entrada no da a la calle') }
  const valle = T => { const q = servidor({ edificios: Object.assign({ 'apocalypse:comisaria': [2, 2], 'apocalypse:hospital': [3, 3], 'apocalypse:tienda': [1, 2] }, T) }); q.da('carga', {}); for (let i = 0; i < 60000 && q.v('VD.C != null || VD.falta > 0'); i++) q.tick(1); as.deepEqual(q.errores, []); return [q, q.v('VD.r').lugares.find(l => l.q == 'mill' && l.id == 'aceria')] }
  const [q, l] = valle({ ...acre, ...est, ...mus }), [, sin] = valle({ ...acre, ...est }); mira(q, l, 3, 'valle'); as.deepEqual(JSON.parse(JSON.stringify(l.fs.slice(0, 2))), JSON.parse(JSON.stringify(sin.fs)), 'el museo corrió a la acería o a la estación'); as.equal(q.fijos.filter(b => b.a[0] == 'apocalypse:museo').length, 1)
  for (const [T, n] of [[{ ...acre, ...est, ...mus }, 3], [{ ...acre, ...mus }, 2]]) { const c = servidor({ edificios: T, terreno: llano }); c.v('vdEmpieza(Utils.server)'); c.v('VD.r = { lugares: [] }; VD.g.ciudad.fill(0); VD.g.agua.fill(0); VD.g.alto.fill(74); VD.usados = {}; L1 = { q: "mill", id: "aceria", x: 900, z: -700 }; vdReserva(Utils.server.overworld(), VD_LC.lostCitiesImp.getLostInfo(Utils.server.overworld()), L1)'); mira(c, c.v('L1'), n, 'ciudad chica ' + n) }
})
test('a beira da estrada diz em que região se está', () => {
  const m = {}; for (const k of ['haven', 'mills', 'landing', 'gap', 'ridge']) { const q = orilla(k), n = {}; for (const [, b] of q.bloques) { const t = String(b).replace(/\[.*/, '').replace(/^\w+:/, '').replace(/(_\d+)+$/, ''); n[t] = (n[t] || 0) + 1 } m[k] = n }
  const tiene = { haven: ['oak_log', 'tall_grass', 'rooted_dirt'], mills: ['dead_tree', 'tuff', 'ground_rust'], landing: ['mud', 'large_fern', 'ground_mud'], gap: ['black_concrete_powder', 'spruce_log', 'ground_coal'], ridge: ['azalea_leaves', 'grass'] }
  for (const [k, l] of Object.entries(tiene)) for (const b of l) { as.ok(m[k][b] > 3, k + ' sin ' + b + ' ' + JSON.stringify(m[k])); if (b != 'tall_grass' && b != 'grass') for (const o of Object.keys(tiene)) if (o != k) as.ok((m[o][b] || 0) < m[k][b] * .25, b + ' también en ' + o + ': ' + m[o][b] + ' contra ' + m[k][b]) }
  const plantas = k => ['tall_grass', 'grass', 'large_fern', 'fern', 'cornflower', 'oxeye_daisy', 'azure_bluet'].reduce((s, b) => s + (m[k][b] || 0), 0); as.ok(plantas('mills') < plantas('haven') * .1, 'en Vandermark crece pasto')
})
test('a beira não pisa na pista, na água nem no que já foi construído', () => {
  const casa = new Set(), q0 = orilla('haven'), vias = q0.v('VR.cerca'), q = q0; let n = 0
  const piso = /rooted_dirt|coarse_dirt|gravel|tuff|mud|sand|powder|deepslate|moss_block|tall_grass|grass$|fern|dead_tree|oak_l|azalea|spruce_log|power_pole|sign_/
  for (const [k, b] of q.bloques) { const [x, y, z] = k.split(',').map(Number), t = terreno(x, z); if (!piso.test(b) || /gray|yellow/.test(b)) continue; const c = q.v(`vrColumna(VR.cerca['${Math.floor(x / 16)},${Math.floor(z / 16)}'] || [], VR.tipos, ${x}, ${z})`); if (/^minecraft:(gravel|coarse_dirt|dirt_path)$/.test(b)) continue; n++; as.ok(!t.agua, 'en el agua: ' + b + ' ' + k); if (c && y > t.alto - 2) as.ok(c[1] > [4.6, 3.4, 2.1][c[0]] - .3 || /leaves|dead_tree|pole/.test(b), 'sobre la calzada: ' + b + ' a ' + c[1]) }
  as.ok(n > 300, 'orilla ' + n)
  const P = q.v('APO_PARTES'), reg = fs.readFileSync(require('node:path').join(B, 'server_scripts/a_objetos_partes.js'), 'utf8'); as.ok(reg.length > 500); for (const k in P) as.ok(P[k].length > 1 && P[k].every(e => e.length == 5), k); for (const r of Object.values(q.v('VG_ORILLA'))) for (const c of r.cosas) as.ok(P[c[0]], c[0])
})
test('cada pedaço de objeto da beira existe no registro do pack', () => {
  const fs = require('node:fs'), path = require('node:path'), reg = {}, P = s.v('APO_PARTES'); let n = 0
  fs.readFileSync(path.join(__dirname, '../../pack/kubejs/startup_scripts/objetos_de_rua.js'), 'utf8').replace(/^\s*c\('([^']+)',\s*'[^']+',\s*[\d.]+,\s*(\d+)/gm, (_, a, b) => { reg[a] = Number(b) })
  for (const k in P) for (const q of P[k]) { n++; as.ok(reg[q[3]] && q[4] < reg[q[3]], k + ': ' + q[3] + ' ' + q[4]) }
  as.ok(n > 100)
})
