// Onde ficou o corpo: o que o servidor lembra, a nota no mapa de papel e o aviso ao renascer.   node --test testes/unit/cuerpo.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const K = path.join(__dirname, '../../pack/kubejs'), le = f => fs.readFileSync(path.join(K, f), 'utf8'), LANG = l => JSON.parse(le(`assets/apocalypse_mochila/lang/${l}.json`))

function servidor() {
  const h = { muere: [], tick: [], respawned: [], loggedIn: [] }, notas = {}, erros = [], S = { n: 0, players: [], mundo: { 'minecraft:overworld': [], 'minecraft:the_nether': [] }, notas, erros }
  const nivel = d => ({ dimension: d, getEntitiesWithin: b => S.mundo[d].filter(e => e.x >= b.a && e.x <= b.d && e.y >= b.b && e.y <= b.e && e.z >= b.c && e.z <= b.f) })
  const c = vm.createContext({ Math, JSON, String, Number, Object, console: { error: e => erros.push(e) }, Java: { loadClass: () => function (a, b, c, d, e, f) { Object.assign(this, { a, b, c, d, e, f }) } },
    global: { mapaAnota: (p, q, x, z, u) => { if (p.folha) notas[p.nome + q + u] = [x, z] }, mapaBorra: (p, q, u) => { delete notas[p.nome + q + u] } },
    EntityEvents: { death: (t, f) => h.muere.push(f) }, ServerEvents: { tick: f => h.tick.push(f), loaded() {} }, PlayerEvents: { respawned: f => h.respawned.push(f), loggedIn: f => h.loggedIn.push(f) } })
  vm.runInContext(le('server_scripts/cuerpo.js'), c)
  const server = { getTickCount: () => S.n, get players() { return S.players } }
  S.pone = (p, l, avisa) => c.global.cuerpoPone(p, l, avisa)
  S.tick = n => { while (n--) { S.n++; h.tick.forEach(f => f({ server })) } }
  S.jugador = (nome, x, z, d = 'minecraft:overworld') => { const m = new Map(), p = { nome, x, y: 70, z, vivo: true, folha: true, rede: [], level: nivel(d), getUuid: () => nome, isAlive: () => p.vivo, persistentData: { getString: k => m.get(k) || '', putString: (k, v) => m.set(k, v) }, sendData: (q, v) => p.rede.push(v) }; S.players.push(p); return p }
  S.cadaver = (dono, x, y, z, vazio = false, d = 'minecraft:overworld') => { const e = { type: 'corpse:corpse', x, y, z, vazio, id: 'c' + S.mundo[d].length + d, getUuid: () => e.id, getCorpseUUID: () => ({ isPresent: () => true, get: () => dono }), isEmpty: () => e.vazio }; S.mundo[d].push(e); return e }
  S.morre = (p, vazio, antes) => { p.vivo = false; h.muere.forEach(f => f({ entity: p, server })); const e = vazio === null ? null : S.cadaver(p.nome, p.x, p.y, p.z, vazio, p.level.dimension); if (antes) antes(); S.tick(8); return e }
  S.renasce = (p, x, z) => { Object.assign(p, { x, z, vivo: true, level: nivel('minecraft:overworld') }); h.respawned.forEach(f => f({ player: p })); return p.rede.at(-1) }
  return S
}
test('morrer com coisas: o aviso chega ao renascer e o mapa ganha a nota; recuperar apaga os dois', () => {
  const s = servidor(), p = s.jugador('a', 215, 0), e = s.morre(p), r = s.renasce(p, 0, 0)
  assert.equal(r.avisa, true); assert.deepEqual(JSON.parse(r.d), { u: e.id, x: 215, y: 70, z: 0, d: 'minecraft:overworld' })
  s.tick(120); assert.deepEqual(Object.values(s.notas), [[215, 0]])
  p.x = 210; s.tick(60); assert.equal(Object.keys(s.notas).length, 1, 'chegar perto não basta')
  e.vazio = true; s.tick(25); assert.deepEqual(s.notas, {}); assert.equal(p.rede.at(-1).d, ''); s.tick(200); assert.deepEqual(s.notas, {}); assert.deepEqual(s.erros, [])
})
test('sem corpo (morte cancelada) ou corpo vazio: nenhum aviso', () => {
  for (const v of [null, true]) { const s = servidor(), p = s.jugador('a', 10, 10); s.morre(p, v); assert.equal(s.renasce(p, 0, 0).avisa, false); s.tick(120); assert.deepEqual(s.notas, {}) }
})
test('morrer de novo de mãos vazias não esquece o primeiro corpo; o de outro jogador não conta', () => {
  const s = servidor(), p = s.jugador('a', 100, 0), e = s.morre(p); s.renasce(p, 0, 0); p.x = 60; s.cadaver('b', 60, 70, 0); s.morre(p, true)
  const r = s.renasce(p, 0, 0); assert.equal(r.avisa, true); assert.equal(JSON.parse(r.d).u, e.id)
})
test('o corpo que sumiu só é dado por perdido de perto e depois de três olhadas', () => {
  const s = servidor(), p = s.jugador('a', 300, 0); s.morre(p); s.renasce(p, 0, 0); s.mundo['minecraft:overworld'].length = 0
  s.tick(300); assert.equal(Object.keys(s.notas).length, 1, 'de longe não se sabe'); p.x = 295; s.tick(40); assert.equal(Object.keys(s.notas).length, 1); s.tick(40); assert.deepEqual(s.notas, {})
})
test('outra dimensão: avisa, mas o mapa do vale não recebe nota. Renascer na hora também avisa', () => {
  const s = servidor(), p = s.jugador('a', 50, 50, 'minecraft:the_nether'); s.morre(p); const r = s.renasce(p, 0, 0); s.tick(120)
  assert.equal(JSON.parse(r.d).d, 'minecraft:the_nether'); assert.deepEqual(s.notas, {})
  const q = s.jugador('q', 400, 0); s.morre(q, false, () => s.renasce(q, 0, 0)); assert.equal(q.rede.at(-1).avisa, true); assert.equal(JSON.parse(q.rede.at(-1).d).x, 400)
})
test('no máximo cinco corpos, e o mais velho sai também do mapa', () => {
  const s = servidor(), p = s.jugador('a', 0, 0); for (let i = 0; i < 7; i++) { p.x = i * 100; s.morre(p); s.renasce(p, i * 100, 500); s.tick(110) }
  assert.equal(JSON.parse(p.persistentData.getString('apoc_cuerpos')).length, 5); assert.equal(Object.keys(s.notas).length, 5)
})
test('casaco e mochila da morte com resgate: avisa, marca no mapa, segue a mudança de lugar e apaga ao recuperar', () => {
  const s = servidor(), p = s.jugador('a', 0, 0), O = 'minecraft:overworld', b = ['b1', 200, 70, 0, O]
  s.pone(p, [b], true); assert.equal(p.rede.at(-1).avisa, true); assert.equal(JSON.parse(p.rede.at(-1).d).x, 200)
  p.x = 199; s.tick(400); assert.deepEqual(Object.values(s.notas), [[200, 0]], 'de perto e sem corpo do Corpse, continua')
  const n = p.rede.length; s.pone(p, [b], false); assert.equal(p.rede.length, n, 'sem mudança não manda nada')
  s.pone(p, [['b1', 210, 70, 5, O]], false); s.tick(100); assert.deepEqual(Object.values(s.notas), [[210, 5]]); assert.equal(p.rede.at(-1).avisa, false)
  s.pone(p, [], false); assert.deepEqual(s.notas, {}); assert.equal(p.rede.at(-1).d, ''); assert.deepEqual(s.erros, [])
})
test('o corpo de antes da morte com resgate não se perde quando chega ou sai um casaco', () => {
  const s = servidor(), p = s.jugador('a', 300, 0), e = s.morre(p); s.renasce(p, 0, 0)
  s.pone(p, [['b1', 50, 70, 0, 'minecraft:overworld']], true); s.pone(p, [], true)
  assert.equal(JSON.parse(p.persistentData.getString('apoc_cuerpos'))[0].u, e.id); assert.equal(p.rede.at(-1).avisa, false)
})

function cliente(l) {
  const T = LANG(l), ouve = [], erros = [], q = { txt: [], fill: 0, tela: null, tecla: false }
  const p = { x: 0, z: 0, giro: 180, level: { dimension: 'minecraft:overworld' }, getX: () => p.x, getZ: () => p.z, getYaw: () => p.giro, isAlive: () => true, isSpectator: () => false }
  const tr = (k, ...v) => { assert.ok(T[k], l + ' ' + k); return { getString: (i = 0) => T[k].replace(/%(?:(\d)\$)?s/g, (m, n) => { const a = v[n ? n - 1 : i++]; return a.getString ? a.getString() : a }) } }
  const J = { mc: { player: p, options: { hideGui: false }, get screen() { return q.tela }, font: { width: s => s.length * 6 } }, C: { translatable: tr }, RS: { enableBlend() {}, defaultBlendFunc() {} } }
  let hora = 1000
  const c = vm.createContext({ Math, JSON, String, Number, Object, Date: { now: () => hora }, console: { error: e => erros.push(e) }, global: {}, Platform: { isClientEnvironment: () => true }, ForgeEvents: { onEvent: (n, f) => ouve.push(f) }, mocJ: () => J,
    CIN: { tecla: { isDown: () => q.tecla, getTranslatedKeyMessage: () => ({ getString: () => 'N' }) } }, mocLarg: (f, t) => f.width(t.getString()), mocTxt: (g, f, t) => q.txt.push(t.getString()), mocCaixa: (g, x, y, w, h) => { q.caixa = [x, y, w, h] } })
  vm.runInContext(le('startup_scripts/cuerpo_aviso.js'), c)
  q.quadro = ms => { hora += ms; q.txt = []; q.fill = 0; ouve[0]({ getWindow: () => ({ getGuiScaledWidth: () => 640, getGuiScaledHeight: () => 354 }), getGuiGraphics: () => ({ fill: () => q.fill++ }) }); return q.txt }
  return Object.assign(q, { p, c, erros, v: s => vm.runInContext(s, c), recebe: (o, a) => c.global.cuerpoRecibe(o ? JSON.stringify(o) : '', a) })
}
const CORPO = { u: 'c', x: 152, y: 60, z: -153, d: 'minecraft:overworld' }
test('distância, rumo e seta: norte é -z, e a seta segue o olhar', () => {
  const k = cliente('en_us'), f = (x, z, g) => { const m = k.v(`cavConta(${x}, ${z}, ${g})`); return [m.d, m.rumbo, m.seta] }
  assert.deepEqual(f(0, -200, 180), [200, 'n', 0]); assert.deepEqual(f(0, -200, 0), [200, 'n', 4]); assert.deepEqual(f(200, 0, 180), [200, 'e', 2]); assert.deepEqual(f(200, 0, -90), [200, 'e', 0])
  assert.deepEqual(f(-100, 100, 180), [140, 'sw', 5]); assert.deepEqual(f(-50, 0, 180 + 720), [50, 'w', 6])
  // a ponta da seta fica do lado certo nas oito
  const lado = n => { let sx = 0, sy = 0, t = 0; for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) if (k.v(`cavPonto(${n}, ${x}, ${y})`)) { t++; if (Math.hypot(x - 4, y - 4) > 3.5) { sx += x - 4; sy += y - 4 } } assert.ok(t > 25); return [Math.sign(Math.round(sx / 3)), Math.sign(Math.round(sy / 3))] }
  assert.deepEqual([0, 2, 4, 6].map(lado), [[0, -1], [1, 0], [0, 1], [-1, 0]]); assert.deepEqual([1, 3, 5, 7].map(lado), [[1, -1], [1, 1], [-1, 1], [-1, -1]])
})
test('o aviso dura 14 segundos de jogo à vista, volta com a tecla do cinto e some ao recuperar', () => {
  const k = cliente('en_us'); assert.deepEqual(k.quadro(16), []); k.recebe(CORPO, true); k.tela = {}; for (let i = 0; i < 99; i++) assert.deepEqual(k.quadro(250), []); k.tela = null
  assert.deepEqual(k.quadro(16), ['Your things are still out there', 'About 220 blocks northeast', 'Hold N to see this again']); assert.ok(k.fill > 25)
  let n = 0; while (k.quadro(100).length) n++; assert.ok(n > 130 && n < 145, String(n)); k.tecla = true; assert.equal(k.quadro(16).length, 2); k.recebe(null, false); assert.deepEqual(k.quadro(16), []); assert.deepEqual(k.erros, [])
})
test('nos três idiomas, sem coordenadas na tela, dentro da largura', () => {
  const vistos = ['en_us', 'es_es', 'pt_br'].map(l => {
    const k = cliente(l), r = []; k.recebe(CORPO, true); r.push(...k.quadro(16)); assert.ok(k.caixa[2] < 320, l + ' ' + k.caixa); k.p.x = 150; k.p.z = -150; r.push(k.quadro(16)[1]); k.p.level.dimension = 'minecraft:the_nether'; r.push(k.quadro(16)[1])
    assert.equal(k.fill, 0, 'sem seta em outro mundo'); assert.ok(!/15[0-3]|undefined|%/.test(r.join())); assert.deepEqual(k.erros, []); return r })
  for (let i = 0; i < vistos[0].length; i++) assert.equal(new Set(vistos.map(v => v[i])).size, 3, vistos.map(v => v[i]).join(' | '))
})
test('entrar no jogo não repete o aviso, mas a tecla mostra', () => { const k = cliente('pt_br'); k.recebe(CORPO, false); assert.deepEqual(k.quadro(16), []); k.tecla = true; assert.equal(k.quadro(16)[1], 'A uns 220 blocos, a nordeste') })
