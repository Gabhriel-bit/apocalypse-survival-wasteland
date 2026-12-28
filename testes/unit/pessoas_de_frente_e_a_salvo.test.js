// Ninguém morre longe do jogador, o aviso só chega a quem conhecia a pessoa, e quem é chamado se vira antes de responder.
// O olhar é o do jogo: cada ordem dura 2 ticks e depois a cabeça volta 10 graus por tick para o corpo (LookControl).
// node --test testes/unit/pessoas_de_frente_e_a_salvo.test.js      APOC_RAIZ=outra pasta: testa o pack/ dela
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const R = process.env.APOC_RAIZ || path.join(__dirname, '..', '..'), D = path.join(R, 'pack/kubejs/server_scripts'), lee = f => fs.readFileSync(f, 'utf8')
function comodin() { return new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive || k === 'toString' ? () => 'x' : k === 'prototype' ? t.prototype : k in t ? t[k] : (t[k] = comodin()), apply: () => comodin(), construct: () => comodin() }) }
const gira = (a, b, m) => { let d = ((b - a) % 360 + 540) % 360 - 180; return a + Math.max(-m, Math.min(m, d)) }, falta = (a, b) => Math.abs(((b - a) % 360 + 540) % 360 - 180)
const ctxDe = new WeakMap()
function mundo() {
  const ev = {}, dicho = [], chat = [], pega = k => new Proxy({}, { get: (_, n) => f => { (ev[k + '.' + String(n)] = ev[k + '.' + String(n)] || []).push(f) } })
  const T = (k, ...a) => { const o = { k, a, gold: () => o, gray: () => o }; return o }
  const b = { console: { log() {}, info() {}, warn() {}, error: x => assert.fail(String(x)) }, Java: { loadClass: comodin }, Text: { translate: T, of: s => ({ s, insertion() { return this } }) }, Item: comodin(), JsonIO: comodin(),
    EntityEvents: pega('E'), ItemEvents: pega('I'), ServerEvents: pega('S'), PlayerEvents: pega('P'), BlockEvents: pega('B'), LevelEvents: pega('L') }
  b.global = b; vm.createContext(b); ['personas_mente.js', 'personas.js'].filter(f => fs.existsSync(path.join(D, f))).forEach(f => vm.runInContext(lee(path.join(D, f)), b, { filename: f })); const PS = b.PERS; ctxDe.set(PS, b)
  let n = 1000; const jug = [], nivel = { dimension: 'minecraft:overworld', getEntitiesWithin: () => ({ size: () => 0 }), getDayTime: () => 3000, isRaining: () => false, hasChunk: () => false }
  const server = { getTickCount: () => n, runCommandSilent() {}, overworld: () => nivel, players: jug, persistentData: { getString: () => '', putString() {} } }
  const d2 = (a, c) => (a.x - c.x) ** 2 + (a.y - c.y) ** 2 + (a.z - c.z) ** 2
  const jugador = (u, x, z, ve = true) => { const p = { uuid: u, x, y: 64, z, server, level: nivel, username: u, isSpectator: () => false, isPlayer: () => true, isAlive: () => true, isCrouching: () => false, hasLineOfSight: () => ve, distanceToEntitySqr: e => d2(p, e), displayClientMessage: t => chat.push([u, t.k]) }; jug.push(p); return p }
  const persona = (id, extra, yaw = 0) => {
    PS.persona(Object.assign({ id, nombre: id, dice: [{ t: [id + '.oi'] }] }, extra)); const datos = { apoc_persona: id }
    const e = { x: 0, y: 64, z: 0, yaw, cuerpo: yaw, cabeza: yaw, level: nivel, type: 'minecraft:wandering_trader', block: { popItem() {} }, isAlive: () => true, isRemoved: () => false, isNoAi: () => false, getYaw() { return this.yaw }, setYaw(g) { this.yaw = g }, setYBodyRot(g) { this.cuerpo = g }, setYHeadRot(g) { this.cabeza = g },
      getNavigation: () => ({ stop() {}, isDone: () => true, moveTo() {} }), persistentData: { getString: k => datos[k] || '', putString: (k, v) => { datos[k] = v } }, setCustomName() {}, setCustomNameVisible() {}, distanceToEntitySqr: o => d2(e, o), fixo: 0,
      getLookControl: () => ({ setLookAt(x, y, z, r) { e.alvo = [x, z, r]; e.fixo = 2 } }) }
    PS.vivos[id] = { e, d: PS.gente[id], modo: '', hasta: 0, meta: null, t: 0, habla: null, desde: 0 }; PS.dato(server, id).c = [0, 64, 0]; return e
  }
  b.hwManda = (p, o) => dicho.push({ n, l: JSON.parse(o.l) })
  vm.runInContext('psRonda = function () {}', b)
  ev['S.loaded'].forEach(f => f({ server }))
  const tick = (v = 1) => { for (let i = 0; i < v; i++) { n++; ev['S.tick'].forEach(f => f({ server })); for (const id in PS.vivos) { const e = PS.vivos[id].e; if (e.fixo > 0) { e.fixo--; e.cabeza = gira(e.cabeza, Math.atan2(e.alvo[1] - e.z, e.alvo[0] - e.x) * 57.29578 - 90, e.alvo[2]) } else e.cabeza = gira(e.cabeza, e.cuerpo, 10) } } }
  const golpe = (e, quien, damage = 6) => { let c = false; ev['E.hurt'].forEach(f => { if (!c) f({ entity: e, server, damage, source: { getActual: () => quien }, cancel: () => { c = true } }) }); return !c }
  const muere = (e, quien) => ev['E.death'].forEach(f => f({ entity: e, server, source: { getActual: () => quien }, cancel() {} }))
  const clic = (p, e) => ev['I.entityInteracted'].forEach(f => f({ target: e, player: p, server, hand: 'x', cancel() {} }))
  return { PS, server, jugador, persona, tick, golpe, muere, clic, dicho, chat, agora: () => n }
}
const ZUMBI = { isPlayer: () => false }, rumo = (e, p) => Math.atan2(p.z - e.z, p.x - e.x) * 57.29578 - 90

test('sem ninguém por perto, um infectado não mata', () => {
  let w = mundo(), e = w.persona('eli'); assert.equal(w.golpe(e, ZUMBI), false, 'mundo vazio'); assert.equal(w.golpe(e, null), false, 'uma queda')
  w.jugador('a', 75, 0); assert.equal(w.golpe(e, ZUMBI), false, 'a 75 blocos, como na partida às cegas')
  w = mundo(); e = w.persona('eli'); w.jugador('a', 20, 0, false); assert.equal(w.golpe(e, ZUMBI), false, 'a 20 blocos, atrás de uma parede e sem conhecer')
})
test('com alguém que pode ajudar, o perigo continua', () => {
  let w = mundo(), e = w.persona('eli'); w.jugador('a', 20, 0); assert.equal(w.golpe(e, ZUMBI), true, 'está vendo')
  w = mundo(); e = w.persona('eli'); const p = w.jugador('a', 20, 0, false); w.PS.habla(w.server, p, 'eli', false); assert.equal(w.golpe(e, ZUMBI), true, 'conhece, atrás de uma parede'); p.x = 40; assert.equal(w.golpe(e, ZUMBI), false, 'conhece, mas está longe')
})
test('o golpe de um jogador, o comando de matar e quem a história precisa ficam iguais', () => {
  const w = mundo(), e = w.persona('eli'), f = w.persona('odell', { fijo: true }), p = w.jugador('a', 60, 0)
  assert.equal(w.golpe(e, p), false, 'o primeiro é um aviso'); assert.equal(w.golpe(e, p), true); assert.equal(w.golpe(e, null, 3.4e38), true); p.x = 3; assert.equal(w.golpe(f, ZUMBI, 50), false)
})
test('só quem conhecia fica sabendo da morte, e o grito de um desconhecido não diz o nome', () => {
  const w = mundo(), e = w.persona('eli'), a = w.jugador('a', 10, 0); w.jugador('b', 12, 0); w.PS.habla(w.server, a, 'eli', false)
  w.PS.avisos = {}; const v = w.PS.vivos.eli; vm.runInContext('psAviso', ctxDe.get(w.PS))(w.server, v, null)
  assert.deepEqual(w.chat, [['a', 'apocalypse.side.shouts'], ['b', 'apocalypse.side.shouts_someone']]); w.chat.length = 0
  w.muere(e, ZUMBI); assert.deepEqual(w.chat, [['a', 'apocalypse.side.died']]); assert.ok(w.PS.dato(w.server, 'eli').m > 0)
})
test('de costas, primeiro se vira e depois responde', () => {
  for (const [x, z] of [[0, -3], [2, -2], [-3, 0], [3, 0.5]]) {
    const w = mundo(), e = w.persona('toby', { fijo: true }), p = w.jugador('a', x, z), t = w.agora(); w.clic(p, e); assert.equal(w.dicho.length, 0, 'respondeu de costas')
    w.tick(20); assert.equal(w.dicho.length, 1, 'uma resposta'); assert.ok(w.dicho[0].n - t <= 10, 'demorou ' + (w.dicho[0].n - t))
    for (let i = 0; i < 60; i++) { w.tick(); assert.ok(falta(e.cuerpo, rumo(e, p)) < 5 && falta(e.cabeza, rumo(e, p)) < 5, 'tick ' + i + ': corpo a ' + falta(e.cuerpo, rumo(e, p)) + ', cabeça a ' + falta(e.cabeza, rumo(e, p))) }
  }
})
test('de frente responde na hora, e segue quem anda em volta', () => {
  const w = mundo(), e = w.persona('toby', { fijo: true }), p = w.jugador('a', 0, 3); w.clic(p, e); assert.equal(w.dicho.length, 1)
  let pior = 0; for (let i = 0; i < 100; i++) { p.x = 3 * Math.sin(i / 16); p.z = 3 * Math.cos(i / 16); w.tick(); pior = Math.max(pior, falta(e.cabeza, rumo(e, p))) } assert.ok(pior < 50, 'pior ' + pior)
})
test('vários cliques seguidos dão uma resposta só', () => { const w = mundo(), e = w.persona('toby', { fijo: true }), p = w.jugador('a', 0, -3); for (let i = 0; i < 6; i++) { w.clic(p, e); w.tick() } w.tick(6); assert.equal(w.dicho.length, 1) })
test('se quem chamou some no meio, a pessoa volta à vida dela', () => { const w = mundo(), e = w.persona('toby', { fijo: true }), p = w.jugador('a', 0, -3); w.clic(p, e); p.isAlive = () => false; w.tick(20); assert.equal(w.dicho.length, 0); assert.ok(!w.PS.vivos.toby.gira) })
test('a história principal não depende de ninguém que possa morrer', () => {
  const w = mundo(), ctx = ctxDe.get(w.PS); ctx.PlayerEvents = ctx.ServerEvents; ['personas_datos.js', 'personas_historia.js'].forEach(f => vm.runInContext(lee(path.join(D, f)), ctx))
  const morre = Array.from(w.PS.orden).filter(id => !w.PS.gente[id].fijo); assert.ok(morre.includes('dace'))
  const atos = lee(path.join(D, 'historia_actos.js')), usa = [...atos.matchAll(/(?:habla|a): '(\w+)'/g)].map(m => m[1]); assert.ok(usa.length > 20)
  assert.deepEqual(morre.filter(id => usa.includes(id)), []); fs.readdirSync(D).filter(f => /^historia_/.test(f)).forEach(f => assert.doesNotMatch(lee(path.join(D, f)), /'dace'/, f))
})
test('duas camas encostadas: quem ficou sem passagem deita na sua mesmo com alguém olhando', () => {
  const noite = (x, z, anda) => {      // as medidas da corrida na selva: Ruth parada a 1,6 bloco da cama, porque Caleb já dorme na do lado
    const w = mundo(), e = w.persona('ruth'), ctx = ctxDe.get(w.PS); w.jugador('a', 6, 0); w.server.overworld().getDayTime = () => 15000; ctx.camaDeTeste = { x: 0.6, y: 64.1, z: 0.5, giro: 0, k: '0,64,0' }
    vm.runInContext('psCama = () => camaDeTeste', ctx); e.x = x; e.y = 64.6; e.z = z; e.setPos = (a, b, c) => { e.x = a; e.y = b; e.z = c }; const passos = []
    for (let i = 0; i < 40; i++) { if (anda) anda(e, i); w.tick(10); passos.push(e.persistentData.getString('apoc_pose')) } return { e, passos }
  }
  let r = noite(0.6, 2.1); assert.equal(r.passos[39], 'sleep', 'ficou de pé'); assert.deepEqual([r.e.x, r.e.z], [0.6, 0.5]); assert.notEqual(r.passos[5], 'sleep', 'não deu tempo de chegar andando')
  assert.ok(!noite(0.6, 9).passos.includes('sleep'), 'longe da cama, ninguém pula para ela à vista')
  assert.ok(!noite(0.6, 2.1, (e, i) => { e.x = 0.6 + (i % 2 ? 1 : -1) }).passos.includes('sleep'), 'quem ainda está andando não pula')
})
test('o capítulo das secundárias não se anuncia como completo: todas são opcionais', () => assert.match(lee(path.join(R, 'pack/config/ftbquests/quests/chapters/secundarias.snbt')).slice(0, 300), /\n\tdisable_toast: true/))
