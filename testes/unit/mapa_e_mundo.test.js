// O papel do jogador contra o mundo que ele descreve, sem abrir o jogo: os mesmos scripts do pack, num Minecraft de mentira (apoio_mapa.js).  node --test testes/unit/mapa_e_mundo.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, cliente, terreno, lee, B } = require('./apoio_mapa.js'), fs = require('node:fs')
const s = servidor(), VACIO = { carga: 0 }; s.da('carga', {}); for (let i = 0; i < 40000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
const R = s.v('VD.r'), TX = s.v('VD.textos')
const HALLA = { on_foot: 'small', flat_tire: 'small', hit_pole: 'small', graves: 'small', campfire: 'small', route_sign: 'small', overturned_truck: 'medium', waiting_camp: 'medium', army_stop: 'medium', traffic_jam: 'big' }
const listaH = 'global.ACHADOS_DE_ESTRADA = ' + JSON.stringify(Object.fromEntries(Object.entries(HALLA).map(([k, v]) => [k, { size: v, variants: 6 }]))), conH = (x = {}) => { const q = servidor(Object.assign({ ciudad: [listaH] }, x)); q.da('carga', {}); for (let i = 0; i < 40000 && q.v('VD.C != null || VD.falta > 0'); i++) q.tick(1); as.deepEqual(q.errores, []); return q }
const ejeDe = (R, x, z) => { let m = [1e9]; for (const c of R.caminos) for (let i = 1; i < c.p.length; i++) { const [a, b] = [c.p[i - 1], c.p[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); if (d < m[0]) m = [d, c.t] } return m }
const conPapel = (x = {}) => { const q = servidor(Object.assign({ pd: (d => { s.pd.m.forEach((v, k) => d.m.set(k, v)); ['apoc_ruta_n', 'apoc_sobre', 'apoc_masa'].forEach(k => d.m.delete(k)); return d })(require('./apoio_mapa.js').datos()) }, x)); q.da('carga', {}); return q }
const lector = (q, x, z, hojas = ['ruta']) => { const p = q.jugador(x, z); p.persistentData.putString('apoc_mapa', JSON.stringify({ v: 2, hojas, marcas: [], vistos: [], n: 0 })); p.notas = () => (JSON.parse(p.persistentData.getString('apoc_mapa')).cambios || []).map(c => c[0]); p.avisos = () => p.red.filter(r => r[0] == 'apoc_anota').length; return p }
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
  const n = { small: 0, medium: 0, big: 0 }, medio = l.map(h => en(h, 7.5, 5)); l.forEach(h => { n[HALLA[h[0]]]++ }); as.ok(n.small / l.length > .5 && n.small / l.length < .7 && n.big > 2 && n.big / l.length < .14, JSON.stringify(n)); as.equal(new Set(l.map(h => h[0])).size, 10)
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
    const w = en(h, 8, 6), pone = x => { const q = servidor(Object.assign({ ciudad: [listaH], pd: p.pd }, x)); q.da('carga', {}); q.jugador(w[0], w[1]); q.tick(1500); as.deepEqual(q.errores, []); return q }, orden = `place template apocalypse:route/${h[0]}_${h[1]} ${h[2]} ${h[5] + 1} ${h[3]} ${['none', 'clockwise_90', '180', 'counterclockwise_90'][h[4]]}`
    p.pd.m.delete('apoc_ruta_n'); p.pd.m.delete('apoc_sobre'); const q = pone({}), van = () => q.cmds.filter(c => c == orden).length; as.equal(van(), 1, orden); q.tick(900); as.equal(van(), 1)
    for (let a = 0; a < 16; a++) for (let b = 6; b < 16; b++) { const [x, z] = en(h, a, b), s = q.bloques.get(x + ',' + h[5] + ',' + z); as.ok(/dirt|grass|podzol|moss/.test(s), 'sin tierra bajo el hallazgo: ' + s); for (let y = h[5] + 1; y <= terreno(x, z).alto; y++) as.match(String(q.bloques.get(x + ',' + y + ',' + z)), /air/) }
    p.pd.m.delete('apoc_ruta_n'); p.pd.m.delete('apoc_sobre'); as.equal(pone({ habitado: () => 9000 }).cmds.filter(c => c == orden).length, 0)
  }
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
test('o que é escrito à mão não tapa um nome impresso nem sai da folha', () => {
  const c = cliente(), en = (x, y) => x >= 0 && y >= 0 && x <= 500 && y <= 500, choca = (p, o, w, h, l) => l.some(r => p[0] + o[0] < r[0] + r[2] && p[0] + o[0] + w > r[0] && p[1] + o[1] - h / 2 < r[1] + r[3] && p[1] + o[1] + h / 2 > r[1])
  as.deepEqual([...c.mdHueco([200, 200], 80, 20, 15, [], en)], [15, 0]); const l = [[210, 185, 100, 30]], o = c.mdHueco([200, 200], 80, 20, 15, l, en); as.ok(!choca([200, 200], o, 80, 20, l)); as.ok(c.mdHueco([480, 200], 80, 20, 15, [], en)[0] < 0)
  const t = lee('client_scripts/mapa_jugador.js'), k = [...lee('server_scripts/mapa_cambios.js').match(/MC_VALE = \[(.*?)\]/)[1].matchAll(/'(\w+)'/g)].map(m => m[1]), en_us = JSON.parse(lee('assets/apocalypse_mapa/lang/en_us.json')); as.equal(k.length, 6); for (const q of k) { as.match(t, new RegExp('MJ_CAMBIO = \\{[^}]*' + q + ':')); as.ok(en_us['apocalypse.map.hand.' + q], q) }
})
test('se uma parte opcional falha, o vale termina mesmo assim e avisa', () => {
  const casos = [["vdSueltas = () => { throw new Error('sin registro') }", /loose structures/], ["vdSueltas = C => { C.luego([() => { C.luego([() => { throw new Error('tarde') }]) }]) }", /loose structures/], ["VD_Regs = null", /loose structures/], ["vhElige = () => { throw new Error('lista rota') }", /road finds/]]
  for (const [t, r] of casos) { const q = servidor({ ciudad: [listaH] }); q.v(t); q.da('carga', {}); for (let i = 0; i < 40000 && q.v('VD.C != null || VD.falta > 0'); i++) q.tick(1); as.equal(q.v('VD.fase'), 'listo', t); as.ok(q.errores.length >= 1 && q.errores.every(e => r.test(e)), t + ' ' + q.errores[0]); as.equal(q.v('VD.r.lugares.length') >= R.lugares.length, true) }
})
test('na planta de Larkin nenhum nome cobre outro, nem um rótulo, um ícone ou uma nota; e as ruas continuam com nome', () => {
  const s2 = servidor({ ciudad: [lee('server_scripts/ciudad_datos.js'), lee('server_scripts/ciudad.js'), 'global.ciudadAvenidas = () => [3, 5]'], edificios: new Proxy({}, { get: () => [3, 3] }), solaEnElCampo: true, avenidas: [3, 5] }); s2.v('vdNace(Utils.server.overworld())'); s2.da('carga', {}); for (let i = 0; i < 40000 && s2.v('VD.C != null || VD.falta > 0'); i++) s2.tick(1); const src = lee('client_scripts/mapa_jugador.js'), corta = (a, b) => { const i = src.indexOf(a); return src.slice(i, src.indexOf(b, i) + b.length) }, V = s2.v('VD.r'); as.equal(V.larkin.s.length, 14)
  for (const idi of ['en', 'pt', 'es']) {
    const c = cliente(), L = JSON.parse(lee(`assets/apocalypse_mapa/lang/${{ en: 'en_us', pt: 'pt_br', es: 'es_es' }[idi]}.json`)), toby = c.mrFilas(c.MAPA_REF, idi, V, [], () => false)
    Object.assign(c, { MJ: { valle: V, lotes: {} }, mjIdioma: () => idi, mjToby: () => toby, mjAncho: t => t.length * 3.4, mjTxt: k => ({ font: () => L['apocalypse.map.' + k] }), Text: { of: t => ({ font: () => t }) } }); require('node:vm').runInContext(corta('var MJ_CON_NOMBRE', '\n') + corta('function mjNombres', '\n}'), c)
    for (const e of [0, 1, 2]) for (const [n, z] of [[2, 2.1], [3, 3.05], [4, 4.3]]) {
      const h = c.mrHoja(c.MAPA_REF, e, V.larkin.c[0] * 16 + 8, V.larkin.c[1] * 16 + 8), d = c.mrColoca(c.MAPA_REF, e, idi, V, [], z, [{ k: 'here', x: h[0], y: h[1], w: 71, h: 28 }], e ? null : toby); c.mjLotes = () => ({ d })
      const l = c.mjNombres(e, n, V.larkin, h), q = l.map(o => [o.t, ...(o.gira ? [o.x - o.h / 2, o.y - o.w, o.x + o.h / 2, o.y] : [o.x, o.y - o.h / 2, o.x + o.w, o.y + o.h / 2])]), fijo = d.ro.map(r => [r.k, r.x, r.y, r.x + r.w, r.y + r.h]).concat(d.ic.map(r => [r.q, r.x - r.s, r.y - r.s, r.x + r.s, r.y + r.s]), d.notas.map(r => [r.k, r.x, r.y, r.x + r.w, r.y + r.h]))
      q.forEach((a, i) => { for (const b of fijo.concat(q.slice(0, i))) as.ok(a[1] >= b[3] - 1e-6 || a[3] <= b[1] + 1e-6 || a[2] >= b[4] - 1e-6 || a[4] <= b[2] + 1e-6, `folha ${e} ${idi} x${z}: ${a[0]} cobre ${b[0]}`) })
      const ca = l.filter(o => V.larkin.s.some(k => k[0] == o.t)).length; if (n == 4) { as.ok(ca >= 13, `folha ${e} ${idi}: ${ca} ruas com nome`); as.ok(l.length - ca >= 1, 'prédios ' + (l.length - ca)) } else as.ok(ca >= 3, `folha ${e} ${idi} x${z}: ${ca}`)
    }
  }
})
