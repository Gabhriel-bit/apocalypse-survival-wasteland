// Agarrão com mordida: roda agarre_regla.js e agarre.js de verdade num mundo de mentira.  node --test testes/unit/agarre.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm')
const K = path.join(__dirname, '../../pack/kubejs'), le = f => fs.readFileSync(path.join(K, f), 'utf8')

function mundo(extra) {
  const ev = {}, ouve = g => new Proxy({}, { get: (_, n) => (a, b) => { (ev[g + '.' + String(n)] ||= []).push(b || a) } })
  const txt = () => { const t = { red: () => t, green: () => t, append: () => t }; return t }, erros = []; let hora = 5 * 24000, id = 1
  const srv = { players: [], sons: [], runCommandSilent: c => srv.sons.push(c), getTickCount: () => w.t, overworld: () => ({ getDayTime: () => hora }) }
  const nivel = d => ({ d, isClientSide: () => false, getDimension: () => d }), over = nivel('minecraft:overworld'), nether = nivel('minecraft:the_nether')
  const ser = o => Object.assign({ _id: id++, level: over, x: 0, y: 64, z: 0, vivo: true, fora: false, server: srv, getId() { return this._id }, getX() { return this.x }, getY() { return this.y }, getZ() { return this.z }, isAlive() { return this.vivo }, isRemoved() { return this.fora },
    teleportTo(x, y, z) { this.x = x; this.y = y; this.z = z }, move(m, v) { if (this.parede && this.z + v.z > this.parede) return; this.x += v.x; this.z += v.z }, isPassenger: () => false, isLiving: () => true, distanceToEntitySqr(q) { return (this.x - q.x) ** 2 + (this.y - q.y) ** 2 + (this.z - q.z) ** 2 } }, o)
  const zumbi = (x, z, o) => ser(Object.assign({ x, z, type: 'minecraft:zombie', alvo: 1, lento: 0, isPlayer: () => false, isBaby: () => false, persistentData: { contains: () => false }, getNavigation: () => ({ stop() {} }), getLookControl: () => ({ setLookAt() {} }), setTarget(a) { this.alvo = a }, knockback() { this.empurrao = true }, potionEffects: null }, o))
  const jogador = (nome, x, z, o) => {
    const p = ser(Object.assign({ x, z, username: nome, yaw: 0, vida: 20, msgs: [], invulnerableTime: 0, containerMenu: 1, inventoryMenu: 1, getUuid: () => nome, isPlayer: () => true, isCreative: () => false, isSpectator: () => false, isSleeping: () => false, isBlocking: () => false, isInWater: () => false, onGround: () => true, getYaw() { return this.yaw }, getEyeY() { return this.y + 1.6 },
      sendData(c, d) { this.msgs.push(d.a) }, displayClientMessage() {}, damageSources: () => ({ mobAttack: z => fonte(z) }), attack(f, n) { if (!golpe(this, f)) { this.vida -= n; if (this.vida <= 0) this.vivo = false } } }, o)); srv.players.push(p); return p
  }
  const fonte = z => ({ getActual: () => z, getImmediate: () => z })
  const ctx = Object.assign({ console: { error: e => erros.push(String(e)), log() {} }, global: {}, Platform: { isLoaded: () => false }, NBT: { i: n => n }, Text: { translate: txt, keybind: txt, yellow: txt, darkGray: txt }, Java: { loadClass: () => class { constructor(x, y, z) { Object.assign(this, { x, y, z }) } } } }, extra)
  ;['ServerEvents', 'EntityEvents', 'NetworkEvents', 'ItemEvents', 'BlockEvents', 'PlayerEvents'].forEach(g => { ctx[g] = ouve(g) })
  vm.createContext(ctx); vm.runInContext(le('server_scripts/agarre_regla.js') + '\n' + le('server_scripts/agarre.js') + '\nthis.PUEDE = agaPuede', ctx)
  const AGA = ctx.global.AGA, AGR = ctx.global.AGR; AGA.azar = () => 0
  // true: o golpe foi cortado
  const golpe = (p, f) => { let c = false; ev['EntityEvents.hurt'].forEach(h => h({ entity: p, source: f, cancel: () => { c = true } })); return c }
  const w = { t: 0, ctx, AGA, AGR, srv, erros, zumbi, jogador, nether, hora: h => { hora = h }, bate: (p, z) => golpe(p, fonte(z)), golpe, fonte,
    passa: n => { for (let i = 0; i < n; i++) { w.t++; ev['ServerEvents.tick'].forEach(h => h({ server: srv })) } },
    tecla: (p, v, a) => ev['NetworkEvents.dataReceived'].concat().forEach(h => h({ player: p, data: { getString: () => a || 'tecla', getBoolean: () => v } })),
    sai: p => { srv.players.splice(srv.players.indexOf(p), 1); p.fora = true; ev['PlayerEvents.loggedOut'].forEach(h => h({ player: p })) } }
  zumbi.ef = z => { z.potionEffects = { add: (e, t) => { z.lento = t } }; return z }
  return w
}
// p olha para +Z (yaw 0); o zumbi fica na frente
function agarrado(extra) { const w = mundo(extra), p = w.jogador('ana', 0, 0), z = w.zumbi.ef(w.zumbi(0, 1.4)); assert.ok(w.bate(p, z), 'agarra'); assert.ok(w.ctx.global.agaDe(p)); return { w, p, z } }
const livre = (w, p) => { assert.deepEqual(Object.keys(w.AGA.de), []); assert.deepEqual(Object.keys(w.AGA.zombi), []); assert.equal(w.ctx.global.agaDe(p), false); assert.deepEqual(w.erros, []) }

test('os números aprovados', () => {
  const { AGR } = mundo(); assert.deepEqual([AGR.CHANCE, AGR.DIA, AGR.DURA, AGR.TOQUES, AGR.MANTIENE, AGR.MORDIDA, AGR.ATURDE, AGR.DESCANSO], [0.06, 2, 60, 12, 0.8, 6, 20, 400]); assert.ok(AGR.MAXIMO <= 2)
})
test('6 % dos golpes, e só desde o dia 2 do painel', () => {
  const w = mundo(), p = w.jogador('ana', 0, 0), z = w.zumbi(0, 1.4); let s = 7, n = 0; w.AGA.azar = () => (s = s * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 40000; i++) if (w.ctx.PUEDE(p, z)) n++
  assert.ok(Math.abs(n / 40000 - 0.06) < 0.005, String(n / 40000)); w.AGA.azar = () => 0
  w.hora(47999); assert.equal(w.ctx.PUEDE(p, z), false); w.hora(48000); assert.equal(w.ctx.PUEDE(p, z), true)
})
test('quem não agarra e quem não é agarrado', () => {
  const w = mundo(), z = w.zumbi(0, 1.4), p = w.jogador('ana', 0, 0), nao = (a, b, m) => assert.equal(w.ctx.PUEDE(a, b), false, m); assert.ok(w.ctx.PUEDE(p, z))
  for (const t of ['mutantszombies:spitter', 'mutantmonsters:mutant_zombie', 'minecraft:skeleton', 'mutantszombies:crawler']) nao(p, w.zumbi(0, 1.4, { type: t }), t)
  nao(p, w.zumbi(0, 1.4, { isBaby: () => true }), 'bebê'); nao(p, w.zumbi(0, 1.4, { persistentData: { contains: k => k == 'mt_id' } }), 'quem leva o casaco de alguém'); nao(p, w.zumbi(0, -1.4), 'pelas costas'); nao(p, w.zumbi(1.4, -0.4), 'de lado'); nao(p, w.zumbi(0, 1.4, { y: 65 }), 'um bloco acima')
  for (const [k, v] of Object.entries({ isCreative: () => true, isSpectator: () => true, isPassenger: () => true, isSleeping: () => true, isBlocking: () => true, isInWater: () => true, onGround: () => false, invulnerableTime: 15, containerMenu: 2 })) nao(w.jogador('b' + k, 0, 0, { [k]: v }), z, k)
})
test('nem em cena, nem com tela aberta, nem no chão, nem antes do primeiro encontro', () => {
  const casos = { cena: { global: { cineProtegido: () => true } }, chao: { global: { mtCaido: () => true } }, protegido: { global: { mtProtegido: () => true } }, classe: { clsPendente: () => true }, primeiro: { penFalta: () => true, PEN: { ate: {} } }, espera: { penFalta: () => false, PEN: { ate: { ana: 20 } } } }
  for (const [n, x] of Object.entries(casos)) { const w = mundo(x); assert.equal(w.ctx.PUEDE(w.jogador('ana', 0, 0), w.zumbi(0, 1.4)), false, n) }
  const w = mundo({ penFalta: () => false, PEN: { ate: { ana: 20 } } }), p = w.jogador('ana', 0, 0), z = w.zumbi(0, 1.4); w.t = 20; assert.ok(w.ctx.PUEDE(p, z), 'passado o segundo de espera, sim')
  w.tecla(p, true, 'pantalla'); assert.equal(w.ctx.PUEDE(p, z), false, 'com tela'); w.tecla(p, false, 'pantalla'); assert.ok(w.ctx.PUEDE(p, z))
})
test('ao soltar, o zumbi sai empurrado 38 cm em 7 ticks e para na parede', () => {
  for (const parede of [0, 0.8]) { const { w, p, z } = agarrado(); z.parede = parede; w.passa(20); assert.ok(Math.abs(z.z - 0.68) < 1e-9); w.ctx.global.agaDe(p); for (let i = 0; i < 12; i++) { w.tecla(p, true); w.tecla(p, false); w.passa(2) } w.passa(12); livre(w, p); assert.ok(parede ? z.z <= parede && z.z > 0.68 : Math.abs(z.z - 1.06) < 1e-9, String(z.z)); assert.equal(w.AGA.sale.length, 0) }
})
test('12 toques soltam sem dano, o zumbi fica tonto e há 20 s de descanso', () => {
  const { w, p, z } = agarrado(); for (let i = 0; i < 12; i++) { assert.ok(w.ctx.global.agaDe(p)); w.tecla(p, true); w.tecla(p, false); w.passa(3) }
  livre(w, p); assert.equal(p.vida, 20); assert.equal(z.lento, 20); assert.equal(z.alvo, null); assert.ok(w.bate(p, z), 'protegido um segundo'); assert.equal(w.ctx.global.agaDe(p), false)
  w.passa(20); assert.equal(w.bate(p, z), false, 'depois volta a bater, sem agarrar'); w.passa(400); assert.ok(w.bate(p, z)); assert.ok(w.ctx.global.agaDe(p))
})
test('um programa que aperta a cada tick não ganha antes de um segundo', () => {
  const { w, p } = agarrado(); let t = 0; while (w.ctx.global.agaDe(p)) { for (let i = 0; i < 5; i++) w.tecla(p, true); w.passa(1); t++ } assert.ok(t >= 20 && t < 60, String(t))
})
test('manter a tecla: 80 %, e só se a manteve quase todo o tempo', () => {
  const faz = (azar, desde) => { const { w, p } = agarrado(); w.passa(desde); w.tecla(p, true); w.AGA.azar = () => azar; w.passa(60 - desde + 20); livre(w, p); return p.vida }
  assert.equal(faz(0.79, 1), 20); assert.equal(faz(0.81, 1), 14); assert.equal(faz(0, 30), 14, 'apertou só no fim')
})
test('se perde: 6 de dano, uma vez, quando os dentes chegam ao ombro', () => {
  const { w, p, z } = agarrado(); w.passa(60); assert.equal(p.vida, 20); assert.ok(p.msgs.includes('muerde')); w.passa(4); assert.equal(p.vida, 20); w.passa(1); assert.equal(p.vida, 14)
  assert.ok(w.bate(p, z), 'enquanto morde não bate também'); w.passa(20); livre(w, p); assert.equal(p.vida, 14)
})
test('sem a queda e o resgate: a mordida que mata é uma morte comum, sem resto nem erro', () => {
  const { w, p, z } = agarrado(); assert.equal(w.ctx.global.mtCaido, undefined); assert.equal(w.ctx.global.mtProtegido, undefined); p.vida = 4; w.passa(65); assert.equal(p.vivo, false, 'morre pela mordida')
  w.passa(1); livre(w, p); w.passa(500); p.vivo = true; p.vida = 20; livre(w, p); assert.equal(z.fora, false); assert.ok(w.bate(p, z), 'renascido, pode ser agarrado de novo depois do descanso'); assert.deepEqual(w.erros, [])
})
test('ninguém fica preso', () => {
  const fim = { 'o zumbi morre': (w, p, z) => { z.vivo = false }, 'o zumbi some com a região': (w, p, z) => { z.fora = true }, 'o zumbi muda de mundo': (w, p, z) => { z.level = w.nether }, 'o jogador muda de mundo': (w, p) => { p.level = w.nether }, 'o jogador morre': (w, p) => { p.vivo = false }, 'o jogador é levado longe': (w, p) => { p.x = 50 },
    'o jogador sai': (w, p) => { w.sai(p) }, 'caiu no chão': (w, p) => { w.ctx.global.agaSuelta(p) }, 'começa uma cena': w => { w.ctx.global.cineProtegido = () => true }, 'vira espectador': (w, p) => { p.isSpectator = () => true } }
  for (const [n, f] of Object.entries(fim)) for (const quando of [0, 3, 30, 62, 68]) {
    const { w, p, z } = agarrado(); w.passa(quando); const vida = p.vida; f(w, p, z); w.passa(1); assert.deepEqual(Object.keys(w.AGA.de), [], n + ' aos ' + quando); livre(w, p); const x = p.x; p.x += 1; w.passa(30); assert.equal(p.x, x + 1, n + ': anda'); assert.equal(p.vida, vida, n + ': sem dano depois')
  }
})
test('um erro no meio solta o jogador', () => {
  const { w, p, z } = agarrado(); w.passa(5); z.getNavigation = () => { throw new Error('ambígua') }; w.passa(1); assert.deepEqual(Object.keys(w.AGA.de), []); assert.equal(w.erros.length, 1); w.passa(5); assert.equal(w.erros.length, 1)
})
test('dois jogadores: um zumbi agarra um só, um companheiro o solta, e o outro anda livre', () => {
  const { w, p, z } = agarrado(), q = w.jogador('beto', 0.5, 0); assert.equal(w.ctx.PUEDE(q, z), false); q.x = 3; w.passa(10); assert.equal(q.x, 3); assert.equal(w.golpe(q, w.fonte(p)), true, 'o agarrado não bate'); assert.equal(w.golpe(z, w.fonte(q)), false, 'o companheiro bate no zumbi')
  z.vivo = false; w.passa(1); livre(w, p); assert.equal(p.vida, 20); assert.ok(q.msgs.includes('mate'))
})
test('fica no lugar, com o zumbi colado na frente', () => {
  const { w, p, z } = agarrado(); w.passa(10); assert.ok(Math.abs(z.z - w.AGR.DIST) < 1e-6 && Math.abs(z.x) < 1e-6); p.x = 0.8; w.passa(1); assert.equal(p.x, 0)
})

// ---- cliente: controles, tela e avisos
function tela(op) {
  const ev = {}, nat = {}, mandou = [], erros = [], mod = [], clips = []; let guardado = op || null
  const p = { uuid: 'ana', x: 0, z: 0, xo: 0, zo: 0, yaw: 90, pitch: 40, vivo: true, isPlayer: () => true, isRemoved: () => false, isAlive() { return this.vivo }, getX() { return this.x }, getZ() { return this.z }, getYaw() { return this.yaw }, getPitch() { return this.pitch }, setYaw(v) { this.yaw = v }, setPitch(v) { this.pitch = v }, sendData: (c, d) => mandou.push(d), level: { isClientSide: () => true } }
  const z = { fora: false, isRemoved() { return this.fora }, getX: () => 0, getZ: () => 1 }, nomes = {}
  const cls = n => n.endsWith('cliente.Agarre') ? { empieza: () => { mod.push('ini'); return true }, pasa: (_, a) => mod.push(a), sangra: () => mod.push('sangue') } : class {}
  const ctx = { console: { error: e => erros.push(String(e)), warn: e => erros.push(String(e)) }, global: {}, Platform: { isLoaded: () => true, isClientEnvironment: () => true }, Java: { loadClass: cls }, JsonIO: { read: () => guardado, write: (_, v) => { guardado = v } },
    ForgeEvents: { onEvent: (n, f) => { (nat[n.split(/[.$]/).pop()] ||= []).push(f) } }, ClientEvents: { tick: f => { ev.tick = f } }, NetworkEvents: { dataReceived: (_, f) => { ev.dado = f } }, Client: { player: p, screen: null, level: { getEntity: i => i == 1 ? z : i == 2 ? p : null } },
    GJ: { Capa: class { replaceAnimationWithFade(f, a) { clips.push(a && a.n) } }, Acceso: { getPlayerAnimLayer: () => ({ addAnimLayer() {} }) }, Lista: { getAnimation: r => r.n }, RL: class { constructor(a, n) { this.n = n } }, Toca: class { constructor(n) { this.n = n } }, Funde: { standardFadeIn: () => 0 }, Ease: {} } }
  vm.createContext(ctx); vm.runInContext(le('startup_scripts/agarre_inicio.js'), ctx); vm.runInContext(le('client_scripts/agarre_cliente.js'), ctx)
  return { ctx, nat, C: ctx.global.AGC, p, z, mandou, erros, mod, clips, avisa: a => ev.dado({ data: { getString: () => a, getInt: k => k == 'z' ? 1 : 2 } }), tick: n => { for (let i = 0; i < (n || 1); i++) ev.tick({}) },
    anda: pulo => { const i = { forwardImpulse: 1, jumping: pulo, up: true }; nat.MovementInputUpdateEvent.forEach(f => f({ getInput: () => i })); return i } }
}
test('agarrado não anda nem pula, e a tecla vai ao servidor só quando muda', () => {
  const t = tela(); assert.equal(t.anda(true).forwardImpulse, 1, 'livre, anda'); t.avisa('ini'); let i = t.anda(true); assert.deepEqual([i.forwardImpulse, i.jumping, i.up], [0, false, false]); t.tick(5); t.anda(false); t.tick(3); t.anda(true); t.tick()
  assert.deepEqual(t.mandou.map(d => [d.a, d.v]), [['tecla', true], ['tecla', false], ['tecla', true]]); assert.ok(Math.abs(t.p.yaw) < 5, 'olha pro zumbi'); assert.deepEqual(t.erros, [])
})
test('os controles sempre voltam', () => {
  const volta = { suelta: t => t.avisa('suelta'), mordido: t => { t.avisa('muerde'); t.avisa('mordido') }, mate: t => t.avisa('mate'), corta: t => t.avisa('corta'), 'aviso perdido': t => t.tick(116), 'morreu': t => { t.p.vivo = false; t.tick() }, 'zumbi sumiu': t => { t.z.fora = true; t.tick() }, 'saiu do mundo': t => { t.ctx.Client.level = null; t.tick() } }
  for (const [n, f] of Object.entries(volta)) { const t = tela(); t.avisa('ini'); t.tick(4); assert.ok(t.C.yo); f(t); assert.equal(t.C.yo, null, n); assert.equal(t.anda(true).jumping, true, n); assert.deepEqual(t.erros, [], n) }
})
test('as três opções', () => {
  let t = tela(); t.avisa('ini'); t.tick(60); t.avisa('muerde'); t.tick(4); assert.ok(!t.mod.includes('sangue')); t.tick(); assert.ok(t.mod.includes('sangue'), 'no momento do dano'); assert.deepEqual(t.clips, ['grab_m', 'grab_bite_m']); t.tick(30); assert.equal(t.clips.pop(), null, 'a animação sai')
  t = tela({ blood: false, camera: false, scene: true }); t.avisa('ini'); t.tick(10); t.avisa('muerde'); t.tick(10); assert.ok(!t.mod.includes('sangue')); assert.equal(t.p.yaw, 90, 'a câmera não se mexe')
  t = tela({ blood: true, camera: true, scene: false }); t.avisa('ini'); t.tick(3); assert.deepEqual([t.mod, t.clips], [[], []]); assert.equal(t.anda(true).jumping, false, 'o esforço continua')
})
test('a câmera só balança na tela de quem está agarrado, vista pelos seus olhos', () => {
  const t = tela(), olha = e => { const c = { cabeceo: 0, vuelco: 0 }; t.ctx.Client.getCameraEntity = () => e; t.nat.ComputeCameraAngles.forEach(f => f({ getPartialTick: () => 0, getPitch: () => 0, getRoll: () => 0, setPitch: v => { c.cabeceo = v }, setRoll: v => { c.vuelco = v } })); return Math.abs(c.cabeceo) + Math.abs(c.vuelco) }
  t.avisa('ini'); t.tick(20); assert.ok(olha(t.p) > 0.2); assert.equal(olha({}), 0, 'outra câmera fica quieta'); assert.deepEqual(t.erros, [])
})
test('a mordida não empurra o jogador; os outros golpes sim', () => {
  const t = tela(), golpe = () => { let c = false; t.nat.LivingKnockBackEvent.forEach(f => f({ setCanceled: v => { c = v } })); return c }
  assert.equal(golpe(), false); t.ctx.global.AGA = { morde: false }; assert.equal(golpe(), false); t.ctx.global.AGA.morde = true; assert.equal(golpe(), true)
})
