// node --test testes/unit/morte.test.js
const { test } = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), vm = require('vm')
const c = { global: {} }; vm.createContext(c)
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../pack/kubejs/server_scripts/muerte_regla.js'), 'utf8'), c)
const R = c.global.MTR, eq = (a, b) => assert.strictEqual(JSON.stringify(a), JSON.stringify(b))
test('caido: 45 s, la segunda 25 s, la tercera muere; a los 10 minutos se olvida', () => {
  eq(R.suelo('survivor', [], 5000), 900); eq(R.suelo('survivor', [4000], 5000), 500); eq(R.suelo('survivor', [3000, 4000], 5000), 0)
  eq(R.suelo('survivor', [100], 100 + R.VENTANA), 900); eq(R.suelo('survivor', [9e6], 5), 900)      // reloj del mundo atrasado: no castiga
  assert.ok(R.suelo('final', [1], 2) > 0)
})
test('bulto: 5 minutos quieto, despues se levanta, a los 20 es mas duro; vencido no vuelve', () => {
  let b = { t: 0, vencido: false }, seg = 0, cambia = {}
  while (seg < 2000) { const e = R.etapa(b); if (!(e in cambia)) cambia[e] = seg; b.t = R.reloj(b, true, false); seg++ }
  eq(cambia, { 1: 0, 2: 300, 3: 1200 }); eq(R.etapa({ t: 99999, vencido: true }), 1)
})
test('bulto: sin el dueño no corre; con horda no se levanta, pero el levantado sigue', () => {
  eq(R.reloj({ t: 40 }, false, false), 40); let b = { t: 0 }
  for (let i = 0; i < 2000; i++) b.t = R.reloj(b, true, true)
  eq(R.etapa(b), 1); eq(R.etapa({ t: R.reloj({ t: R.ZOMBI }, true, true) }), 2)
})
test('agarre: 12 toques sueltan; un programa que pulsa en cada tick no gana antes de 1 s', () => {
  const g = { toques: 0, precisa: 12, ult: -9 }; let t = 0
  while (!R.suelta(g, 1)) R.toque(g, t++)
  assert.ok(t >= 20 && t <= 60, t); eq(R.suelta({ toques: 0, precisa: 12, mantiene: true }, 0.79), true); eq(R.suelta({ toques: 0, precisa: 12, mantiene: true }, 0.81), false)
})
test('rumbo: norte es -z', () => eq([[0, -9], [9, -9], [9, 0], [0, 9], [-9, 0], [-9, -9]].map(p => R.rumbo(...p)), ['N', 'NE', 'E', 'S', 'W', 'NW']))
test('despierta: radio lista, si no cama, si no Larkin; en Story no pide fusible', () => {
  eq(R.despierta('lista', true, true), 'radio'); eq(R.despierta('sin_fusible', true, true), 'cama'); eq(R.despierta('sin_fusible', true, false), 'larkin')
  eq(R.despierta('sin_fusible', false, false), 'radio'); eq(R.despierta('rota', true, true), 'cama'); eq(R.despierta('nada', true, false), 'larkin')
})
test('las cosas nunca quedan en lava ni en el vacio: el lugar mas cerca que sirve', () => {
  eq(R.seguro(0, 10, 0, (x, y, z) => y == 10), [0, 10, 0]); const q = R.seguro(0, 10, 0, (x, y, z) => x > 5 && y == 12); assert.ok(q[0] > 5 && q[0] <= 8 && q[1] == 12)
  eq(R.seguro(0, 10, 0, () => false), null)
})
test('muerte directa: vacio, lava, ahogado, kill e infeccion; un golpe no', () => {
  ;['outOfWorld', 'lava', 'drown', 'genericKill', 'infection'].forEach(t => assert.ok(R.DIRECTA.test(t))); ;['mob', 'player', 'fall', 'explosion'].forEach(t => assert.ok(!R.DIRECTA.test(t)))
})
test('radio y fogata apagadas cuentan como apagadas: para el Rhino del pack un java.lang.Boolean es un objeto, y un objeto siempre da verdadero', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../pack/kubejs/server_scripts/muerte.js'), 'utf8'), f = src.match(/^function mtLuce\(.*$/m)
  assert.ok(f, 'falta mtLuce'); const x = { MT_Prop: { LIT: 'lit' } }; vm.createContext(x); vm.runInContext(f[0], x)
  const estado = v => ({ getValue: () => ({ toString: () => v }) })
  eq([x.mtLuce(estado('false')), x.mtLuce(estado('true'))], [false, true])
  assert.strictEqual(src.split('getValue(MT_Prop.LIT)').length, 2, 'LIT se lee solo en mtLuce')
})

test('os textos da morte existem nas tres linguas e nenhum esta em dois arquivos', () => {
  const fs = require('fs'), path = require('path'), A = path.join(__dirname, '../../pack/kubejs/assets')
  const le = (ns, l) => { const f = path.join(A, ns, 'lang', l + '.json'); return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8').replace(/^\uFEFF/, '')) : {} }
  const usadas = new Set(), src = fs.readFileSync(path.join(A, '../server_scripts/muerte.js'), 'utf8') + fs.readFileSync(path.join(A, '../client_scripts/muerte_cliente.js'), 'utf8')
  for (const m of src.matchAll(/'((?:all|down|final|fuse|grab|left|mode|opt|pack|roll|set|wake)\.[a-z_]+)'/g)) usadas.add('apocalypse.death.' + m[1])
  assert.ok(usadas.size > 5, 'nao achou textos em muerte.js')
  for (const l of ['en_us', 'es_es', 'pt_br']) {
    const meus = le('apocalypse_death', l), todos = {}
    for (const ns of fs.readdirSync(A)) if (ns != 'apocalypse_death') Object.assign(todos, le(ns, l))
    assert.deepStrictEqual(Object.keys(meus).filter(k => k in todos), [], l + ': repetidos')
    assert.deepStrictEqual([...usadas].filter(k => !(k in meus) && !(k in todos)), [], l + ': faltam')
  }
})
