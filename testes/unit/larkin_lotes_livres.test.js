// Nenhuma via, estação ou estrutura de outro mod em cima de um lote de Larkin.  node --test testes/unit/larkin_lotes_livres.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, lee } = require('./apoio_mapa')
const plano = ['ciudad_datos', 'ciudad'].map(n => lee(`server_scripts/${n}.js`)), edificios = new Proxy({}, { get: () => [3, 3] })
const chao = () => ({ agua: false, ciudad: false, bosque: false, alto: 84 }), ch = (x, z) => x + ',' + z
// a grade de Railway.java (Lost Cities 7.5.13), com o espaçamento do perfil, no pior caso: toda estação existe e tudo entre ela e a curva é via
const P = JSON.parse(lee('../config/lostcities/profiles/apocalipse.json')).lostcity, SX = P.railwaySpacingEastWest, SZ = P.railwaySpacingNorthSouth, H = Math.floor(SX / 2), mod = (a, b) => ((a % b) + b) % b
const via = (x, z) => {
  const a = mod(x + 1, 2 * SX), b = mod(z + 1, 2 * SZ), linha = b == 0 || b == SZ
  if (!linha) return a == H || a == SX + H ? 'VERTICAL' : null
  if (a == H || a == SX + H) return 'CURVA'
  const centro = b == 0 ? SX : a < H || a > SX + H ? 0 : SX          // na linha 0 só há estação no meio
  if (b == 0 && (a < H || a > SX + H)) return null
  return a == centro ? 'ESTACAO' : 'ANDEN'
}
const nasce = (o = {}) => { const s = servidor(Object.assign({ ciudad: plano, edificios, terreno: chao, autopista: () => false, vias: via }, o)); s.v('global.valleNace(Utils.server.overworld())'); return s }
const k = s => s.v('VD.antes && VD.antes.k'), cada = (m, f) => { for (let n = 0; n < m[5] * m[6]; n++) f(m[1] + n % m[5], m[2] + Math.floor(n / m[5])) }
const sujos = s => { const inf = s.getLostInfo(), o = []; k(s).m.forEach(m => cada(m, (x, z) => { if (inf.getChunkInfo(x, z).getRailType() != 'NONE') o.push(m[3]) })); return o }

test('nos 404 cruzamentos medidos, nenhum lote de Larkin fica com via e nenhuma estação fica cortada ao meio', () => {
  const s = nasce(), C = require('./apoio_cruzamentos.json'), R = Number(s.v('global.CIUDAD_RADIO')); as.ok(C.length > 400); let antes = 0
  C.forEach(c => {
    const lotes = JSON.parse(s.v(`JSON.stringify(global.ciudadManzanas([${c}]).map(m => [m.cx, m.cz, Number(m.w || 3), Number(m.d || 3)]))`))
    const fora = new Set(JSON.parse(s.v(`JSON.stringify(vdViasFuera([${c}], ${R}, [], ${SX}, ${SZ}))`)).map(q => ch(q[0], q[1]))), fica = (x, z) => via(x, z) && !fora.has(ch(x, z))
    let tinha = 0; lotes.forEach(l => { for (let x = l[0]; x < l[0] + l[2]; x++) for (let z = l[1]; z < l[1] + l[3]; z++) { if (['ESTACAO', 'ANDEN'].includes(via(x, z))) tinha = 1; as.ok(!fica(x, z), `via no lote ${x},${z} com cruzamento ${c}`) } }); antes += tinha
    for (let x = c[0] - 18; x <= c[0] + 18; x++) for (let z = c[1] - 18; z <= c[1] + 18; z++) if (Math.hypot(x - c[0], z - c[1]) * 16 <= R) as.ok(!fica(x, z), `via dentro da cidade em ${x},${z}`)
    for (let x = c[0] - 30; x <= c[0] + 30; x++) for (let z = c[1] - 30; z <= c[1] + 30; z++) if (via(x, z) == 'ESTACAO') { const n = new Set(); for (let i = 1 - H; i < H; i++) n.add(!!fica(x + i, z)); as.equal(n.size, 1, `estação ${x},${z} pela metade`) }
  })
  as.ok(antes > 390, 'sem o conserto, quase todos os mundos têm estação num lote: ' + antes)
})
test('ao nascer o mundo as vias já saíram, antes do primeiro chunk, e fora da cidade continuam', () => {
  const s = nasce(), c = k(s).c, inf = s.getLostInfo(); as.deepEqual(sujos(s), []); as.deepEqual(s.errores, [])
  let longe = 0; for (let x = c[0] + 40; x < c[0] + 80; x++) if (inf.getChunkInfo(x, c[1] + mod(-1 - c[1], 2 * SZ)).getRailType() != 'NONE') longe++; as.ok(longe > 10)
})
test('Lost Cities esquece as vias tiradas junto com as alturas: saem de novo', () => {
  const s = nasce(); s.ensucia(); as.ok(sujos(s).length > 0, 'sem consertar, voltam'); s.v('global.valleOtra()'); as.deepEqual(sujos(s), []); as.deepEqual(s.errores, [])
})
test('e com o mundo aberto, também debaixo dos outros edifícios fixos do vale', () => {
  const s = nasce({ terreno: undefined, solaEnElCampo: true }); s.da('carga', {}); for (let i = 0; i < 60000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
  const inf = () => s.getLostInfo(), fixos = JSON.parse(s.v('JSON.stringify(VD.r.lugares.filter(l => l.f && !l.p).map(l => l.f))')), ruins = () => fixos.filter(f => { for (let n = 0; n < 9; n++) if (inf().getChunkInfo(f[1] + n % 3, f[2] + Math.floor(n / 3)).getRailType() != 'NONE') return true })
  as.ok(fixos.length > 5); as.deepEqual(sujos(s), []); as.deepEqual(ruins(), []); s.ensucia(); as.ok(ruins().length > 0); s.tick(60); as.deepEqual(ruins(), []); as.deepEqual(sujos(s), []); as.deepEqual(s.errores, [])
})
test('ao reabrir o mundo guardado as vias saem outra vez', () => {
  const s = nasce(); s.da('carga', {}); for (let i = 0; i < 60000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1)
  const o = servidor({ ciudad: plano, edificios, terreno: chao, autopista: () => false, vias: via, pd: s.pd }); o.da('carga', {}); as.ok(k(o)); as.deepEqual(sujos(o), []); as.deepEqual(o.errores, [])
})
test('uma estrutura de qualquer mod que toque Larkin não nasce; as subterrâneas e as de longe ficam', () => {
  const c = k(nasce()).c, X = c[0] * 16, Z = c[1] * 16, anuladas = [], caixa = (x, z, m) => [x - m, z - m, x + m, z + m]
  const s = nasce({ anuladas, evitadas: {
    'big_lost_city:redskyscraper': [c[0] + 2, c[1] - 2, 'big_lost_city:redskyscraper', caixa(X + 32, Z - 32, 30)],
    'structory:mid_rare_ruin': [c[0] - 5, c[1], 'structory:northern_ruin', caixa(X - 80, Z, 10), 'RAW_GENERATION'],
    'apotheosis:tower_main': [c[0] + 26, c[1], 'apotheosis:tower_main', caixa(X + 416, Z, 140)],               // começa na borda do que se olha, mas chega
    'minecraft:mineshafts': [c[0], c[1], 'minecraft:mineshaft', caixa(X, Z, 60), 'UNDERGROUND_STRUCTURES'],
    'cinchsabandonedhouses:abandoned_house': [c[0] + 25, c[1] + 25, 'cinchsabandonedhouses:abandoned_house', caixa(X + 400, Z + 400, 15)] } })
  as.deepEqual(anuladas.sort(), ['apotheosis:tower_main', 'big_lost_city:redskyscraper', 'structory:northern_ruin']); as.deepEqual(s.errores, [])
})
