// As peças que o vale põe ao chegar perto (represa, achados da estrada, vagões) saem inteiras nos quatro giros, e só contam como feitas depois de postas
const { test } = require('node:test'), as = require('node:assert'), fs = require('node:fs'), path = require('node:path'), { servidor, datos, B } = require('./apoio_mapa.js')
const chao = () => ({ agua: false, bosque: false, ciudad: false, alto: 66 }), GIRO = ['none', 'clockwise_90', '180', 'counterclockwise_90'], X = 1600, Z = -1600
// um vale só com a represa
const mundo = (g, o = {}) => { const q = servidor(Object.assign({ terreno: chao, ciudades: [] }, o)); q.da('carga', {}); q.v(`VD.C = null; VD.falta = 0; VD.r = { lugares: [], pueblos: {}, caminos: [], sobre: { cordon: [], controles: [], senales: [], puentes: [] }, represa: [${X}, ${Z}, ${g}] }; vrPrepara(); VR.cerca = {}`); return q }
const en = (g, a, b) => g == 0 ? [X + a, Z + b] : g == 1 ? [X - b, Z + a] : g == 2 ? [X - a, Z - b] : [X + b, Z - a], ordem = (g, n) => { const o = en(g, n * 48, 0); return `place template apocalypse:cutler_represa_${n} ${o[0]} 47 ${o[1]} ${GIRO[g]}` }
// carregados: só dois chunks em volta do centro de cada metade, que é o que se confere antes de começar
const perto = g => { const c = [0, 1].map(n => en(g, n * 48 + 24, 16).map(v => Math.floor(v / 16))); return (x, z) => c.some(m => Math.abs(x - m[0]) <= 2 && Math.abs(z - m[1]) <= 2) }
const feitas = q => q.pd.getString('apoc_sobre').split(';').filter(Boolean).sort(), anda = (q, g, n) => { if (!q.jug.length) q.jugador(...en(g, 48, 16)); q.tick(n); as.deepEqual(q.errores, []) }
const postas = q => q.cmds.filter(c => /represa/.test(c)).sort()
for (const g of [0, 1, 2, 3]) test(`a represa sai inteira com giro ${g * 90}, com o resto do mundo sem carregar`, () => {
  const q = mundo(g, { carregado: perto(g) }); anda(q, g, 1500); as.deepEqual(postas(q), [ordem(g, 0), ordem(g, 1)]); as.deepEqual(feitas(q), ['d0', 'd1']); as.deepEqual(q.avisos.filter(a => /could not place/.test(a)), [])
})
test('a metade que não pôde ser posta avisa uma vez, não conta como feita e é tentada de novo', () => {
  let falta = true; const q = mundo(1, { semMolde: id => falta && /represa_1/.test(id) }); anda(q, 1, 1500)
  as.deepEqual(postas(q), [ordem(1, 0)]); as.deepEqual(feitas(q), ['d0', 'd1?']); as.equal(q.avisos.filter(a => /cutler_represa_1/.test(a)).length, 1)
  falta = false; anda(q, 1, 500); as.deepEqual(postas(q), [ordem(1, 0), ordem(1, 1)]); as.deepEqual(feitas(q), ['d0', 'd1']); anda(q, 1, 1000); as.equal(postas(q).length, 2)
})
test('se o mundo fecha no meio da obra, ela termina na volta, mesmo com o chunk já habitado', () => {
  const pd = datos(); pd.putString('apoc_sobre', 'd0;d1?'); const q = mundo(3, { pd, habitado: () => 9000 }); anda(q, 3, 1500); as.deepEqual(postas(q), [ordem(3, 1)]); as.deepEqual(feitas(q), ['d0', 'd1'])
})
test('onde alguém já vivia antes da obra começar, nada é posto', () => { const q = mundo(2, { habitado: () => 9000 }); anda(q, 2, 1500); as.deepEqual(postas(q), []); as.deepEqual(feitas(q), ['d0', 'd1']) })
test('achados e vagões: cada molde só precisa dos chunks onde cai, e se falta um deles não é posto', () => {
  let ok = () => true; const q = servidor({ terreno: chao, ciudades: [], carregado: (x, z) => ok(x, z) }), S = path.join(B, 'data/apocalypse/structures'); let n = 0
  for (const d of ['freight', 'route']) for (const f of fs.readdirSync(path.join(S, d)).filter(f => !/_g[123]\.nbt$/.test(f))) for (const g of [0, 1, 2, 3]) {
    const id = `${d}/${f.slice(0, -4)}`, t = q.v(`var _t = Utils.server.getStructureManager().get(new VD_RL('apocalypse:${id}')).get().getSize(); [_t.getX(), _t.getZ()]`)
    const p = [en(g, -1, -1), en(g, t[0], t[1])], c = [0, 1].map(k => [Math.floor(Math.min(p[0][k], p[1][k]) / 16), Math.floor(Math.max(p[0][k], p[1][k]) / 16)]), dentro = (x, z) => x >= c[0][0] && x <= c[0][1] && z >= c[1][0] && z <= c[1][1], poe = () => { const a = q.cmds.length, r = q.v(`vrMolde(Utils.server.overworld(), '${id}', ${X}, 70, ${Z}, ${g})`); return [r, q.cmds.length - a] }
    ok = dentro; as.deepEqual(poe(), [true, 1], id + ' giro ' + g); ok = (x, z) => dentro(x, z) && (x != c[0][0] || z != c[1][1]); as.deepEqual(poe(), [false, 0], id + ' giro ' + g); n++
  }
  as.ok(n > 60, String(n)); as.deepEqual(q.errores, [])
})
