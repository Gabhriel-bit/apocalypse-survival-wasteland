// O desenho do Toby no folheto: onde cai e como é pintado. A imagem em si é conferida em testes/py/test_mapa_fila.py
const { test } = require('node:test'), as = require('node:assert/strict'), vm = require('node:vm'), { servidor, cliente, lee } = require('./apoio_mapa.js')
const s = servidor(); s.da('carga', {}); for (let i = 0; i < 40000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
const V = s.v('VD.r'), c = cliente(), C = c.mdCola(), g = {}, nunca = () => false
c.mdAbre(C, c.mdJunta(s.v('VD.textos')), g, 301, 201); while (C.paso()) {}
const em = v => (x, z) => v[Math.max(0, Math.min(200, Math.round((z + 3200) / 32))) * 301 + Math.max(0, Math.min(300, Math.round((x + 4800) / 32)))] == 1
const pisa = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1], tudo = r => { for (let i = 0; i <= 20; i++) for (let j = 0; j <= 12; j++) if (em(g.agua)(...c.mrMundo(c.MAPA_REF, 0, r[0] + r[2] * i / 20, r[1] + r[3] * j / 12))) return true; return false }

test('perto de Larkin, em terra firme e sem cobrir um nome nem um ícone, nos três idiomas', () => {
  const h = c.mrHoja(c.MAPA_REF, 0, ...V.pueblos.haven)
  for (const idi of ['en', 'pt', 'es']) {
    const r = c.mrFilas(c.MAPA_REF, idi, V, [], em(g.agua), em(g.bosque), []); as.ok(!tudo(r), idi + ': na água'); as.ok(Math.hypot(r[0] + r[2] / 2 - h[0], r[1] + r[3] / 2 - h[1]) < 470, idi + ': longe')
    for (const z of [1, 1.45, 2.1, 3.05, 4.3]) { const d = c.mrColoca(c.MAPA_REF, 0, idi, V, [], z, [], r), e = Math.pow(z, -.62)   // o rótulo tem 4 de margem transparente
      for (const q of d.ro) as.ok(!pisa(r, [q.x + 4 * e, q.y + 4.5 * e, q.w - 8 * e, q.h - 9 * e]), `${idi} x${z}: cobre ${q.k}`); for (const q of d.ic) as.ok(!pisa(r, [q.x - q.s, q.y - q.s, q.s * 2, q.s * 2]), `${idi} x${z}: cobre ${q.q}`) }
  }
})
test('REGRESSÃO: cobria pinheiros e casas; agora procura o lugar livre mais próximo', () => {
  const livre = c.mrFilas(c.MAPA_REF, 'en', V, [], nunca, nunca, []), casa = [livre[0] + 40, livre[1] + 20, 24, 28], r = c.mrFilas(c.MAPA_REF, 'en', V, [], nunca, nunca, [casa]); as.ok(!pisa(r, casa), 'em cima de uma casa')
  const m = c.mrMundo(c.MAPA_REF, 0, livre[0] + 50, livre[1] + 31), mata = (x, z) => Math.hypot(x - m[0], z - m[1]) < 350, q = c.mrFilas(c.MAPA_REF, 'en', V, [], nunca, mata, [])
  let n = 0; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 5; j++) if (mata(...c.mrMundo(c.MAPA_REF, 0, q[0] + q[2] * i / 8, q[1] + q[3] * j / 5))) n++; as.ok(n <= 3, 'em cima da mata: ' + n)
})
test('com mata por todo lado ele continua no folheto, perto de Larkin', () => {
  const a = c.mrFilas(c.MAPA_REF, 'en', V, [], nunca, nunca, []), b = c.mrFilas(c.MAPA_REF, 'en', V, [], nunca, () => true, []); as.deepEqual([...b], [...a]); as.equal(b[2], 100)
})
test('REGRESSÃO: a borda do giz saía preta e o borrão do dedo, maciço: a imagem é pintada com transparência', () => {
  const src = lee('client_scripts/mapa_jugador.js'), i = src.indexOf('function mjPinta'), l = [], x = { $MjRS: { enableBlend: () => l.push('mistura'), defaultBlendFunc: () => l.push('normal') }, mjTex: n => n, Math }
  vm.runInNewContext(src.slice(i, src.indexOf('\n}', i) + 2), x); x.mjPinta({ pose: () => ({ pushPose() {}, translate() {}, scale() {}, popPose() {} }), blit: (...a) => l.push(a.slice(-2).join('x')) }, 'filas', 0, 0, 100, 62, 0, 0, 400, 248, 400, 248)
  as.deepEqual(l, ['mistura', 'normal', '400x248']); as.match(src, /mjPinta\(g, 'filas', [^\n]*0, 0, 400, 248, 400, 248\)/)
})
