// Dos textos no se pisan: el cuadro de la historia y las notas del estado contra los avisos del juego, el aviso del cuerpo y los títulos.
// Corre los guiones de verdad con un dibujante de mentira que anota dónde cae cada letra.   node --test testes/unit/historia_textos.test.js
const { test, describe } = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path')
const P = path.join(__dirname, '../../pack/kubejs/'), le = f => fs.readFileSync(P + f, 'utf8'), LARG = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados/larguras_fonte.json'), 'utf8'))
const larg = t => [...String(t)].reduce((a, c) => a + (LARG[c] === undefined ? 6 : LARG[c]), 0)
const TELAS = [[640, 360], [480, 270], [427, 240], [960, 540], [1280, 720]], LINGUAS = ['en_us', 'es_es', 'pt_br']
const TXT = {}
for (const l of LINGUAS) { TXT[l] = {}; for (const n of fs.readdirSync(P + 'assets')) { const f = P + 'assets/' + n + '/lang/' + l + '.json'; if (fs.existsSync(f)) Object.assign(TXT[l], JSON.parse(fs.readFileSync(f, 'utf8'))) } }

function juego(lingua) {
  const ev = {}, oye = g => new Proxy({}, { get: (_, n) => (...a) => { (ev[g + '.' + n] = ev[g + '.' + n] || []).push(a[a.length - 1]) } }), reloj = { t: 5000000 }, barra = []
  const mudo = new Proxy(function () {}, { get: (_, n) => n == Symbol.toPrimitive ? () => 0 : mudo, apply: () => mudo, construct: () => mudo })
  const jugador = { input: {}, sendData() {}, displayClientMessage: (t, b) => { if (b) barra.push({ t: String(t), en: reloj.t }) } }
  const c = { global: { CINE: { CANAL: 'x', activa: false, tapa: false, tono: false, avisos: [], tela: null }, cineLibera() {} }, console: { info() {}, warn() {}, error(e) { throw Error(e) } }, CineJ: {}, JSON, Math,
    Java: { loadClass: n => /Language$/.test(n) ? { getInstance: () => ({ getOrDefault: k => TXT[lingua][k] || k }) } : mudo }, NetworkEvents: oye('N'), ClientEvents: oye('C'), Text: { of: t => t, translate: k => TXT[lingua][k] || k },
    Client: { player: jugador, screen: null, options: { hideGui: false }, font: { width: t => larg(t) }, setScreen() {}, getToasts: () => ({ addToast() {}, clear() {} }) }, __r: reloj }
  vm.createContext(c); vm.runInContext('Date.now = () => __r.t', c)
  vm.runInContext(le('client_scripts/cine_abertura.js') + '\n' + le('client_scripts/historia_cliente.js') + '\n;this.__v = n => eval(n)', c)
  const J = { c, v: c.__v, reloj, barra, tela: [640, 360] }
  J.tic = () => { reloj.t += 50; ev['C.tick'].forEach(f => f({})) }
  J.llega = d => ev['N.dataReceived'].forEach(f => f({ data: { getString: k => d[k] === undefined ? '' : d[k], getInt: k => d[k] || 0, getDouble: () => 0, contains: k => k in d } }))
  J.pinta = () => { const cajas = [], letras = []; c.global.histDibuja({ guiWidth: () => J.tela[0], guiHeight: () => J.tela[1], fill: (x0, y0, x1, y1) => cajas.push([x0, y0, x1, y1]), drawWordWrap: (f, t, x, y) => letras.push({ t, r: [x, y, x + larg(t), y + 8] }) }); return { cajas, letras } }
  return J
}
const pisa = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]
// las notas del estado ("Cold / Find heat"), con su dibujo de verdad. Todas las que existen, de a una; devuelve la caja y las letras de la más ancha
const FRASES = [['horde', 'horde.sub'], ['horde1', 'horde1.sub'], ['cold', 'cold.sub'], ['cold3', 'cold.sub'], ['hot', 'hot.sub'], ['hot3', 'hot.sub'], ['wound', 'wound.sub'], ['wound3', 'wound.sub'], ['air', 'air.sub']]
function notas(lingua, W, H) {
  const src = le('startup_scripts/mochila_apoc.js'), saca = n => { const i = src.indexOf('\nfunction ' + n + '(') + 1, una = src.slice(i, src.indexOf('\n', i)); assert.ok(i > 0, n); return una.split('{').length == una.split('}').length ? una : src.slice(i, src.indexOf('\n}', i) + 2) }, mide = { width: x => larg(x) }, todas = []
  for (const q of FRASES) {
    const T = q.map(k => TXT[lingua]['hud.apocalypse.' + k]), r = { cajas: [], letras: [], iconos: [] }; T.forEach((x, i) => assert.ok(x, q[i]))
    const c = { global: {}, Math, Date, MOC_TEXTO: 6000, MOC_CLARO: 0, MOC_COR: [0, 0, 0, 0], mocTex: () => 0, MOC: { desde: { x: Date.now() }, est: [0, 1, 2, 3].map(i => ({ n: i ? 'otra' : 'x', i, v: 3, t: { getString: () => T[0] }, s: { getString: () => T[1] } })) } }
    const g = { blit: (a, x, y) => r.iconos.push([x, y, x + 23, y + 23]), fill: (x0, y0, x1, y1) => r.cajas.push([x0, y0, x1, y1]), renderOutline() {}, drawWordWrap: (_, x, px, py) => r.letras.push({ t: x.getString(), r: [px, py, px + larg(x.getString()), py + 8] }) }
    vm.createContext(c); vm.runInContext(['mocLarg', 'mocTxt', 'mocCaixa', 'mocNotas'].map(saca).join('\n'), c); c.mocNotas(g, { mc: { font: mide } }, W, H)
    assert.equal(r.letras.length, 2); assert.ok(c.global.notaVista > 0, 'avisa que se ve'); todas.push(r)
  }
  return todas
}
// dónde escriben los demás. Las medidas de los nuestros salen de sus guiones: si se mudan, esto lo ve
const cuerpoEn = Number(/y = Math\.floor\(H \/ (\d+)\)/.exec(le('startup_scripts/cuerpo_aviso.js'))[1])
const OTROS = {
  aviso: (W, H) => [0, H - 72, W, H - 63],                                            // barra de avisos del juego (ForgeGui: alto 68, letra 4 más arriba)
  mira: (W, H) => [W / 2 - 5, H / 2 - 5, W / 2 + 5, H / 2 + 5],
  titulo: (W, H) => [0, H / 2 - 40, W, H / 2 - 4],
  cuerpo: (W, H) => [0, Math.floor(H / cuerpoEn), W, Math.floor(H / cuerpoEn) + 5 + 11 * 3]
}
const limpio = (J, quienes, que) => J.pinta().letras.forEach(l => quienes.forEach(q => assert.ok(!pisa(l.r, OTROS[q](...J.tela)), `${que} en ${J.tela}: "${l.t}" ${l.r} pisa ${q}`)))
// lo mismo mientras se lee una nota del estado: nada toca su caja, ni los avisos, ni la mira
const NOTA = {}, notaDe = (l, t) => NOTA[l + t] || (NOTA[l + t] = notas(l, ...t))
function conNota(J, lingua, que) {
  J.c.global.notaVista = J.reloj.t; limpio(J, ['aviso', 'mira'], que + ' con nota')
  const c = J.pinta().cajas, n = Math.max(...notaDe(lingua, J.tela).map(r => r.cajas[0][2])), a = notaDe(lingua, J.tela)[0].cajas[0]
  c.forEach((x, i) => { assert.ok(!pisa(x, [a[0], a[1], n, a[3]]), que + ' en ' + J.tela + ': ' + x + ' toca la nota ' + [a[0], a[1], n, a[3]]); c.slice(0, i).forEach(y => assert.ok(!pisa(x, y), que + ': dos cuadros se tocan con la nota')) }); J.c.global.notaVista = 0
}
const pone = (J, tipo, t) => { J.c.__t = t; J.c.__k = tipo; J.v('HC.fila = []; HC.ahora = null; HC.preg = null; hcPone(__k, __t)'); J.tic(); J.reloj.t += 400 }
const claves = Object.keys(TXT.en_us), corto = k => TXT.en_us[k].length < 200 && !/\n/.test(TXT.en_us[k])
const dialogos = claves.filter(k => /^apocalypse\.(story|side|chat)\./.test(k) && corto(k)).concat('cine.seventh_night.five_thirty.waiting')
const guiones = fs.readdirSync(P + 'server_scripts').filter(f => /^historia_/.test(f)).map(f => ({ f, s: le('server_scripts/' + f) }))

describe('los textos de la historia no se pisan con otros', () => {
  for (const lingua of LINGUAS) {
    test(lingua + ': los diálogos dejan libres los avisos, las notas y la mira', () => {
      const J = juego(lingua); assert.ok(dialogos.length > 1500, dialogos.length)
      for (const k of dialogos) { pone(J, 'dice', J.c.hcVoz(k, 'Tester')); for (const t of TELAS) { J.tela = t; assert.ok(J.pinta().letras.length, k); limpio(J, ['aviso', 'mira'], k); conNota(J, lingua, k) } }
    })
    test(lingua + ': las preguntas también, y sus tres cuadros no se tocan', () => {
      const J = juego(lingua); let n = 0
      for (const { f, s } of guiones) {
        const pre = {}; for (const m of s.matchAll(/(?:const|var|,)\s*([A-Z]{2,4}) = '(apocalypse\.[^']+)'/g)) pre[m[1]] = m[2]
        const val = e => { const m = /([A-Z]{2,4}) \+ '([^']+)'/.exec(e); return m && (pre[m[1]] || (m[1] == 'HAS' ? 'apocalypse.story.' : '')) + m[2] }
        for (const m of s.matchAll(/pregunta: ([^,]+),[\s\S]*?elige: \[\{ texto: ([^,]+),[\s\S]*?\{ texto: ([^,]+),/g)) {
          const [q, o1, o2] = [val(m[1]), val(m[2]), val(m[3])]; [q, o1, o2].forEach(k => assert.ok(TXT[lingua][k], f + ' ' + m[0].slice(0, 60) + ' -> ' + k)); n++
          J.v('HC.fila = []; HC.ahora = null'); J.llega({ a: 'pregunta', l: '[]', q, o1, o2 }); J.tic()
          for (const t of TELAS) {
            J.tela = t; limpio(J, ['aviso', 'mira'], q); conNota(J, lingua, q); const c = J.pinta().cajas; assert.equal(c.length, 3)
            for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) assert.ok(!pisa(c[i], c[j]), q + ' ' + t + ' ' + c[i] + ' | ' + c[j])
          }
        }
      }
      assert.ok(n >= 16, n)
    })
    test(lingua + ': las notas del estado no pisan los avisos del juego (la cama, el baúl, el vehículo), la mira ni sus propios dibujos', () => {
      for (const t of TELAS) for (const r of notas(lingua, ...t)) r.cajas.concat(r.letras.map(l => l.r)).forEach(x => { for (const q of ['aviso', 'mira']) assert.ok(!pisa(x, OTROS[q](...t)), r.letras[0].t + ' en ' + t + ': ' + x + ' pisa ' + q); r.iconos.forEach(i => assert.ok(!pisa(x, i), 'pisa el dibujo')) })
    })
    test(lingua + ': los carteles dejan libres los títulos, y bajan si se ve el aviso del cuerpo', () => {
      const J = juego(lingua), ks = new Set()
      for (const { s } of guiones) for (const m of s.matchAll(/cartel: \[([^\]]+)\]/g)) for (const x of m[1].matchAll(/'([^']+)'/g)) claves.filter(k => /^apocalypse\.(story|side)\./.test(k) && k.endsWith('.' + x[1].replace(/^.*\.(?=[^.]+\.[^.]+$)/, ''))).forEach(k => ks.add(k))
      assert.ok(ks.size >= 3, ks.size)
      for (const k of ks) for (const t of TELAS) {
        J.tela = t; J.c.global.cuerpoVisto = 0; pone(J, 'cartel', J.c.hcT(k)); limpio(J, ['titulo'], k)
        J.c.global.cuerpoVisto = J.reloj.t; limpio(J, ['cuerpo'], k)
      }
    })
    test(lingua + ': al despertar, primero Odell y después Toby, cada uno con su tiempo', () => {
      const J = juego(lingua), ODELL = TXT[lingua]['cine.seventh_night.five_thirty.waiting'], TOBY = TXT[lingua]['apocalypse.chat.count_toby_1'] || TXT[lingua][claves.find(k => /count_toby_1$/.test(k))]
      J.v("CINEA.c = { luego: 'cine.seventh_night.five_thirty.waiting' }; global.CINE.activa = true")
      J.v('cSolta = cOidoNormal = () => {}'); J.llega({ a: 'dice', l: JSON.stringify([claves.find(k => /count_toby_1$/.test(k))]) })
      assert.equal(J.pinta().letras.length, 0, 'durante la escena no se escribe'); J.c.global.cineFecha('vista')
      const visto = {}, orden = []
      for (let i = 0; i < 400; i++) {
        J.tic(); const l = [...new Set(J.pinta().letras.map(x => x.t))], todo = l.join(' '), cual = [['odell', ODELL], ['toby', TOBY]].filter(([, t]) => t.startsWith(l[0] === undefined ? '\0' : J.v('HC.ahora').l[0])).map(x => x[0])
        const enBarra = J.barra.some(b => J.reloj.t - b.en < 3000); assert.ok(!(enBarra && todo != ''), 'un aviso del juego y un diálogo a la vez: ' + todo)
        cual.forEach(x => { if (!visto[x]) orden.push(x); visto[x] = (visto[x] || 0) + 50 })
      }
      assert.deepEqual(orden, ['odell', 'toby']); assert.ok(visto.odell >= 3000 && visto.toby >= 2000, JSON.stringify(visto))
    })
  }
  test('las escenas y la historia no escriben en la barra de avisos', () => {
    for (const f of fs.readdirSync(P + 'client_scripts').filter(f => /^(cine|historia)_/.test(f))) assert.ok(!/displayClientMessage\([^\n]*true\)|setOverlayMessage/.test(le('client_scripts/' + f)), f)
  })
  test('con El Tono o la cortina negra el diálogo espera y vuelve con el tiempo que le quedaba', () => {
    for (const q of ['tono', 'tapa']) {
      const J = juego('en_us'); pone(J, 'dice', 'ODELL: Hello there.'); const queda = J.v('HC.hasta') - J.reloj.t
      J.c.global.CINE[q] = true; for (let n = 0; n < 100; n++) J.tic(); assert.equal(J.pinta().letras.length, 0, q)
      J.c.global.CINE[q] = false; assert.equal(J.v('HC.hasta') - J.reloj.t, queda); assert.ok(J.pinta().letras.length > 0, q)
    }
  })
})
