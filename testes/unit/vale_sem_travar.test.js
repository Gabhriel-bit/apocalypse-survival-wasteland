// O cálculo do vale roda em pedaços dentro do tick. Aqui ele é cortado em cada pergunta nova ao mundo, o pior caso, e o vale tem que sair igual ao de um cálculo sem cortes.
const { test } = require('node:test'), assert = require('node:assert/strict')
const { servidor } = require('./apoio_mapa.js')
const T = { 'apocalypse:prision': [7, 7], 'apocalypse:aceria': [7, 7], 'apocalypse:mina': [2, 2], 'apocalypse:estacion_tren': [3, 3], 'apocalypse:museo': [2, 2], 'apocalypse:comisaria': [2, 2], 'apocalypse:hospital': [3, 3] }
const corre = s => { s.da('carga', {}); for (let i = 0; i < 90000 && s.v('VD.C != null || VD.falta > 0'); i++) s.tick(1); return s }
const vale = s => JSON.stringify([s.v('VD.r'), Object.keys(s.v('VD.usados')).sort()])

test('cortado em cada pergunta, o vale sai igual', () => {
  const a = corre(servidor({ edificios: T })), b = servidor({ edificios: T })
  b.v('var CORTES = 0; vdRespira = () => { if (VL_U) { CORTES++; throw VL_PAUSA } }'); corre(b)
  assert.ok(b.v('CORTES') > 1000, 'cortou ' + b.v('CORTES')); assert.ok(b.v('VD.r').lugares.length > 10); assert.equal(vale(b), vale(a)); assert.deepEqual(b.errores, a.errores)
})
test('o Lost Cities responde uma vez só por chunk, e o chunk inteiro só onde é preciso saber o prédio', () => {
  const s = servidor({ edificios: T }); s.v('var FICHAS = {}, INTEIROS = 0; vdFicha = (f => (i, x, z) => { var k = x + "," + z; FICHAS[k] = (FICHAS[k] || 0) + 1; return f(i, x, z) })(vdFicha); vdPregunta = (f => (i, x, z) => { if (VL_U) INTEIROS++; return f(i, x, z) })(vdPregunta)')
  corre(s); const n = Object.values(s.v('FICHAS')); assert.ok(n.length > 100); assert.ok(n.every(q => q == 1), 'repetidas: ' + n.filter(q => q > 1).length); assert.ok(s.v('INTEIROS') <= 480, 'inteiros ' + s.v('INTEIROS'))
})
test('com o mod próprio, o que falta é pedido a outra linha e o tick não espera', () => {
  const a = corre(servidor({ edificios: T })), s = servidor({ edificios: T }), pedidos = new Map(); let agora = 0, cedo = 0
  const pede = k => { if (!pedidos.has(k)) pedidos.set(k, agora + 3); return agora >= pedidos.get(k) }
  s.ctx.AD = { limpia() {}, zona: (d, m, x, z, l) => pede('z' + x + ',' + z), comienzos: (w, x, z) => pede('c' + x + ',' + z) }
  s.v('VD_Adelanto = AD; vdPregunta = (f => (i, x, z) => f(i, x, z))(vdPregunta)')
  s.da('carga', {}); for (; agora < 90000 && s.v('VD.C != null || VD.falta > 0'); agora++) { const antes = pedidos.size; s.tick(1); if (pedidos.size - antes > 400) cedo++ }
  assert.ok(pedidos.size > 5, 'pedidos ' + pedidos.size); assert.equal(vale(s), vale(a)); assert.deepEqual(s.errores, a.errores)
})
test('uma parte com escritas não se repete quando a tarefa volta do começo', () => {
  const s = servidor(); assert.deepEqual([...s.v(`(function () { var o = [], n = 0, C = vlCola(); C.luego([() => { var a = vlUna(() => { o.push('escreve'); return 7 }); if (n++ < 3) throw VL_PAUSA; o.push('fim ' + a) }, () => { o.push('outra') }]); while (C.paso()) {} return o })()`)], ['escreve', 'fim 7', 'outra'])
})
