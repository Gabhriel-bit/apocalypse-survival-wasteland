// Onde fica o trem de carga parado e como cada vagão entra no mundo, sem abrir o jogo.  node --test testes/unit/lugar_do_trem.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor, terreno, lee } = require('./apoio_mapa.js')
// a lista de verdade, se as peças já estão no pack; se não, os mesmos comprimentos
const lista = (() => { try { return lee('server_scripts/a_carguero_datos.js') } catch (e) { return 'global.TREM_DE_CARGA = ' + JSON.stringify([20, 19, 17, 17, 18, 19, 19, 19, 17, 20, 19].map((n, i) => ({ n: i + 1, length: n }))) } })()
const cidade = [lee('server_scripts/ciudad_datos.js'), lee('server_scripts/ciudad.js'), 'global.ciudadAvenidas = () => [3, 5]'], base = o => Object.assign({ edificios: new Proxy({}, { get: () => [3, 3] }), solaEnElCampo: true, ciudad: [lista].concat(cidade) }, o)
const vale = o => { const q = servidor(base(o)); q.v('vdNace(Utils.server.overworld())'); q.da('carga', {}); q.v('VD.rapido = true'); for (let i = 0; i < 9000 && !q.v('VD.fase == "listo"'); i++) q.tick(1); as.deepEqual(q.errores, []); return q }
const plano = vale({})

test('o trem fica num trecho reto, a nível, sem estrada nem água, fora da vista da plataforma, e olha para Vandermark', () => {
  for (const q of [plano, vale({ relieve: (x, z) => 4 * Math.sin(x / 210) + 3 * Math.cos(z / 170) }), vale({ relieve: (x, z) => 9 * Math.sin(x / 210 + 1.3) + 7 * Math.cos(z / 170 + 1.3) })]) {
    const t = q.v('VD.r.tren'); as.ok(t, 'sem trem'); const l = q.v('vvCeldas(VD.r.via.p)'), ys = q.v('vvAlturas(vvCeldas(VD.r.via.p), VD.r.via.h, vrCruces(vvCeldas(VD.r.via.p)))'), i = l.findIndex(c => c[0] == t.x && c[1] == t.z), w = q.v('vvVagones(VD.r.tren, global.TREM_DE_CARGA)')
    as.ok(l.length - 1 - i >= 260, 'à vista da plataforma'); as.deepEqual([[0, -1], [1, 0], [0, 1], [-1, 0]][t.g], [l[i][2], l[i][3]], 'a frente olha para Vandermark'); as.equal(w.length, 11)
    q.v('var caminhos = vrIndice(VD.r.caminos)'); let k = 0
    for (const v of w) for (let b = 0; b < v[4]; b++, k++) {
      const c = l[i - k]; as.deepEqual([...q.ctx.vhEn([0, 0, v[1], v[2], v[3]], 4, b)], [c[0], c[1]], 'o vagão ' + v[0] + ' sai do trilho'); as.equal(ys[i - k] + 1, t.y, 'numa ladeira'); as.ok(c[4], 'numa curva')
      const f = terreno(c[0], c[1], 1); as.ok(!f.agua && !f.ciudad); for (const a of [-8, -4, 0, 4, 8]) { const x = c[0] + a * c[3], z = c[1] + a * c[2]; as.equal(q.v(`(() => { var c = caminhos[Math.floor(${x} / 16) + ',' + Math.floor(${z} / 16)]; return c ? vrColumna(c, VR.tipos, ${x}, ${z}) : null })()`), null, 'uma estrada passa pelo trem') }
    }
  }
})
// No terreno de verdade a altura crua sobe e desce o tempo todo: antes o lugar era escolhido com ela e quase nenhum mundo tinha trem
test('com o terreno acidentado o trem também aparece, com o piso a nível de ponta a ponta e fora das curvas', () => {
  for (const [a, p] of [[6, 25], [14, 70]]) {
    const q = vale({ relieve: (x, z) => a * Math.sin(x / p + 1.3) + a * 0.7 * Math.cos(z / p * 1.2 + 1.3) }), t = q.v('VD.r.tren'), onde = 'relevo ' + a + '/' + p; as.ok(t, 'sem trem: ' + onde)
    const l = q.v('vvCeldas(VD.r.via.p)'), ys = q.v('vvAlturas(vvCeldas(VD.r.via.p), VD.r.via.h, vrCruces(vvCeldas(VD.r.via.p)))'), i = l.findIndex(c => c[0] == t.x && c[1] == t.z); as.ok(l.length - 1 - i >= 260, 'à vista da plataforma')
    for (let k = 0; k < 204; k++) { as.equal(ys[i - k] + 1, t.y, 'numa ladeira: ' + onde); as.ok(l[i - k][4], 'numa curva: ' + onde) }
  }
})
test('os lugares vêm do melhor para o pior: primeiro o trecho folgado e plano, e o apertado só no fim', () => {
  const reta = Array.from({ length: 1400 }, (_, x) => [x, 0, 1, 0, 1]), h = Array.from({ length: 89 }, (_, k) => k < 40 ? 70 : 70 + (k % 2) * 14); plano.ctx.R = reta; plano.ctx.H = h
  const r = plano.v('vvTren(R, H, i => false, 204, H)'); as.ok(r.length > 1 && r.length <= 12); as.ok(r[0][0] <= 41 * 16 && r[0][1] == 70 && r[0][2] == 32, String(r[0])); as.equal(r[r.length - 1][2], 20)
  // o que o vagão sabe aterrar e cavar tem limite: um barranco no terreno cru tira o trecho, mesmo com o perfil liso
  as.equal(plano.v('vvTren(R, H.map(() => 70), i => false, 204, H.map((v, k) => k % 6 ? 70 : 60))').length, 0, 'aterro alto demais'); as.equal(plano.v('vvTren(R, H.map(() => 70), i => false, 204, H.map((v, k) => k % 6 ? 70 : 90))').length, 0, 'corte fundo demais')
  as.equal(plano.v('vvTren(R, H.map(() => 60), i => false, 204, H)').length, 0, 'abaixo da água')
})
test('sem as peças do trem o vale fica como estava', () => { const q = vale({ ciudad: cidade }); as.ok(q.v('VD.r.via')); as.equal(q.v('VD.r.tren'), undefined) })
test('cada vagão é colocado uma vez só, com a via já feita e os lados livres; ao reabrir o mundo não se repete', () => {
  const t = plano.v('VD.r.tren'), w = plano.v('vvVagones(VD.r.tren, global.TREM_DE_CARGA)'), ordem = v => `place template apocalypse:freight/car_${v[0]}${v[3] ? '_g' + v[3] : ''} ${v[1]} ${t.y} ${v[2]} ${['none', 'clockwise_90', '180', 'counterclockwise_90'][v[3]]}`
  const abre = () => { const q = servidor(base({ pd: plano.pd })); q.da('carga', {}); for (const v of w) { const c = q.ctx.vhEn([0, 0, v[1], v[2], v[3]], 4, v[4] / 2); q.jug.length = 0; q.jugador(c[0], c[1]); q.tick(1500) } as.deepEqual(q.errores, []); return q }
  const q = abre(); for (const v of w) as.equal(q.cmds.filter(c => c == ordem(v)).length, 1, 'vagão ' + v[0])
  for (const v of w) for (let b = 1; b < v[4]; b += 3) for (let a = 0; a <= 8; a++) { const c = q.ctx.vhEn([0, 0, v[1], v[2], v[3]], a, b), r = q.bloques.get([c[0], t.y + 1, c[1]].join()); if (Math.abs(a - 4) > 2) as.ok(q.bloques.has([c[0], t.y - 1, c[1]].join()), 'sem chão em ' + c); as.ok(!r || /air/.test(String(r)), 'tapado em ' + c + ' ' + r) }
  as.equal(abre().cmds.filter(c => /freight/.test(c)).length, 0)
})
