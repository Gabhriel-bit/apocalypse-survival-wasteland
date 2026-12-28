// A brita cai quando não há nada embaixo: na ponte deixava buracos na pista.  node --test testes/unit/ponte_sem_buracos.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa.js')
const CAI = /^minecraft:(gravel|sand|red_sand|[a-z_]*concrete_powder)$/, PISTA = 71
// uma estrada reta de oeste a leste, na altura 71: até x = 0 apoiada na terra, e dali em diante por cima de uma baixada de 12 blocos
const estrada = (tipo, copa) => {
  const alto = x => x < 0 ? PISTA : PISTA - (copa ? 4 : 12), q = servidor({ terreno: x => ({ agua: false, bosque: false, ciudad: false, alto: alto(x) }), ciudades: [] }); lv = q.server.overworld(), h = lv.getHeight; if (copa) lv.getHeight = (t, x, z) => t == 1 && x >= 0 ? PISTA + 4 : h(t, x, z); q.da('carga', {})
  q.v(`VD.C = null; VD.falta = 0; VD.r = { lugares: [], pueblos: {}, caminos: [{ t: ${tipo}, p: [[-160, 8], [160, 8]], h: Array.from({ length: 21 }, () => ${PISTA + 1}) }], sobre: { cordon: [], controles: [], senales: [], puentes: [] } }; vrPrepara()`)
  q.jugador(0, 8); q.tick(6000); as.deepEqual(q.errores, [])
  const o = []; q.bloques.forEach((b, k) => { const [x, y, z] = k.split(',').map(Number); if (y == PISTA && x > -90 && x < 90 && !/air$/.test(b)) o.push([x, z, String(b)]) }); return o
}
for (const [tipo, nome] of [[0, 'rota 9'], [1, 'estrada estadual'], [2, 'estrada de terra']]) test(`${nome}: na ponte nenhum bloco da pista cai, e na terra a brita continua`, () => {
  const o = estrada(tipo), ponte = o.filter(b => b[0] >= 0), terra = o.filter(b => b[0] < 0); as.ok(ponte.length > 300 && terra.length > 200, ponte.length + ' ' + terra.length)
  as.deepEqual(ponte.filter(b => CAI.test(b[2])), []); as.ok(terra.some(b => b[2] == 'minecraft:gravel'))
})
test('debaixo de uma copa a baixada não parece ponte, e a pista também não cai', () => {
  const o = estrada(0, true).filter(b => b[0] >= 0); as.ok(o.length > 200, o.length); as.deepEqual(o.filter(b => CAI.test(b[2])), [])
})
