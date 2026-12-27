// Os nomes da planta de Larkin no mapa de papel: nenhum por cima de outro
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, cliente, lee } = require('./apoio_mapa.js')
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
