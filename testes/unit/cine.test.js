// Cinemáticas (docs/CINEMATICAS.md): regras do servidor, câmera, textos, medidas e sons, sem abrir o jogo.
// Rodar:  node --test testes/unit/cine.test.js
const { test, describe, beforeEach } = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path')
const P = path.join(__dirname, '../../pack/kubejs/')

class Tag { constructor() { this.m = {} } contains(k) { return k in this.m } put(k, v) { this.m[k] = v } getCompound(k) { return this.m[k] || new Tag() } getInt(k) { return this.m[k] || 0 } putInt(k, v) { this.m[k] = v } getString(k) { return this.m[k] || '' } putString(k, v) { this.m[k] = v } getAllKeys() { return Object.keys(this.m) } getDouble(k) { return this.m[k] } }
function carrega(arquivo, extra) {         // arquivo: uno o varios, en el orden en que los carga el juego
  const reloj = { t: 1000000 }, ev = {}, oye = g => new Proxy({}, { get: (_, n) => (...a) => { ev[g + '.' + n] = a[a.length - 1] } })
  const c = Object.assign({ global: { CINE: { CANAL: 'x', n: 0, activa: false } }, console: { info() {}, error() {} }, NBT: { compoundTag: () => new Tag() }, Java: { loadClass: n => n == 'java.util.UUID' ? { fromString: u => u } : function () {} },
    ServerEvents: oye('S'), PlayerEvents: oye('P'), NetworkEvents: oye('N'), ClientEvents: oye('C'), CINE_RAD: Math.PI / 180 }, extra)
  vm.createContext(c); vm.runInContext('Date.now = () => __r.t', Object.assign(c, { __r: reloj })); vm.runInContext([].concat(arquivo).map(f => fs.readFileSync(P + f, 'utf8')).join('\n') + '\n;this.__v = n => eval(n)', c)
  return { c, ev, reloj, v: n => c.__v(n) }
}

describe('cine.js: quando começa e para quem', () => {
  let s, sv
  const elegido = () => { const t = new Tag(), d = new Tag(); d.m.personaje = 'medic'; t.m.apoc_cine = d; return t }      // ya pasó por el ómnibus y es de noche
  const novo = (n, o) => { const p = Object.assign({ persistentData: elegido(), server: sv, level: sv.nivel, getBoundingBox: () => ({ inflate: () => 0 }), distanceToSqr(o) { return (this.x - o.x) ** 2 + (this.z - o.z) ** 2 }, extinguish() { this.fuego = false }, latency: 0, age: 9999, hurtTime: 0, dedo: [], x: 0, y: 64, z: 0, jogado: 0, suelo: true, golpe: null, vehiculo: false, vivo: true, tele: 0, fuego: false,
    getUuid: () => n, getUsername: () => n, isAlive() { return this.vivo }, isSpectator: () => false, isPassenger() { return this.vehiculo }, isSleeping: () => false, isOnFire() { return this.fuego }, isInLava: () => false, isInWater: () => false, onGround() { return this.suelo }, getAbilities: () => ({ flying: false }),
    getLastHurtByMob() { return this.golpe }, getLastHurtByMobTimestamp() { return this.golpe }, getX() { return this.x }, getY() { return this.y }, getZ() { return this.z }, teleportTo(x, y, z) { this.x = x; this.y = y; this.z = z; this.tele++ }, setAirSupply() {}, getMaxAirSupply: () => 300, sendData(_, d) { this.dedo.push(d) } }, o); p.stats = { getPlayTime: () => p.jogado }; sv.on[n] = p; return p }
  const manda = (p, d) => { const t = new Tag(); t.m = d; s.ev['N.dataReceived']({ player: p, data: t }); if (d.a == 'listo' && !p.lento) manda(p, { a: 'firme' }) }   // lento: su juego todavía no corre parejo
  const pasa = seg => { for (let i = 0; i < seg * 20; i++) { s.reloj.t += 50; s.ev['S.tick']({ server: sv }) } }
  const abre = p => p.dedo.filter(d => d.a == 'abre'), sale = p => { delete sv.on[p.getUuid()]; s.ev['P.loggedOut']({ player: p }) }
  beforeEach(() => { sv = { on: {}, bichos: [], nivel: { getDayTime: () => sv.hora, getEntitiesWithin: () => sv.bichos.filter(b => !b.fuera) }, hora: 20000, persistentData: new Tag(), getPlayerList: () => ({ getPlayer: u => sv.on[u] || null, getPlayers: () => Object.values(sv.on) }) }; s = carrega(['server_scripts/cine.js', 'server_scripts/cine_omnibus.js']) })

  test('dois que esperam começam no mesmo tick e no segundo 0', () => {
    const a = novo('a'), b = novo('b'); manda(a, { a: 'listo' }); pasa(1); manda(b, { a: 'listo' }); pasa(8)
    assert.equal(abre(a).length, 1); assert.equal(abre(b).length, 1); assert.ok(abre(a)[0].t < .01 && Math.abs(abre(a)[0].t - abre(b)[0].t) < .01)
  })
  test('quem chega no meio entra no segundo que está; depois do 21 espera a próxima', () => {
    const a = novo('a'); manda(a, { a: 'listo' }); pasa(4); const b = novo('b'); pasa(8); manda(b, { a: 'listo' }); pasa(4)
    const t = abre(b)[0].t; assert.ok(t > 9 && t < 14, t); pasa(8)
    const c = novo('c'); manda(c, { a: 'listo' }); pasa(6); assert.equal(abre(c).length, 0); pasa(12); assert.equal(abre(c).length, 1); assert.ok(abre(c)[0].t < .01)
  })
  test('espera o jogo do jogador correr parelho, mas não mais de 12 segundos', () => {
    const a = novo('a', { lento: true }); manda(a, { a: 'listo' }); pasa(7); assert.equal(abre(a).length, 0); manda(a, { a: 'firme' }); pasa(1); assert.equal(abre(a).length, 1); sale(a); pasa(40)
    const b = novo('b', { lento: true }); manda(b, { a: 'listo' }); pasa(11); assert.equal(abre(b).length, 0); pasa(2); assert.equal(abre(b).length, 1)
  })
  test('não tira a visão de quem luta, cai, queima, viaja ou está morto', () => {
    for (const o of [{ golpe: 9950 }, { suelo: false }, { fuego: true }, { vehiculo: true }, { vivo: false }, { hurtTime: 5 }]) { const p = novo('p', o); manda(p, { a: 'listo' }); pasa(15); assert.equal(abre(p).length, 0, JSON.stringify(o)); sale(p) }
  })
  test('quem luta não segura os outros por mais de 10 segundos e entra quando pode', () => {
    const a = novo('a'), b = novo('b', { suelo: false }); manda(a, { a: 'listo' }); manda(b, { a: 'listo' }); pasa(9); assert.equal(abre(a).length, 0); pasa(3); assert.equal(abre(a).length, 1); b.suelo = true; pasa(1); assert.ok(abre(b)[0].t > 0)
  })
  test('pular não corta a do outro; quem pulou perde a proteção 5 segundos depois', () => {
    const a = novo('a'), b = novo('b'); manda(a, { a: 'listo' }); manda(b, { a: 'listo' }); pasa(8); manda(a, { a: 'fim', modo: 'salta' })
    pasa(4); assert.ok(s.c.global.cineProtegido(a)); pasa(2); assert.ok(!s.c.global.cineProtegido(a)); assert.ok(s.c.global.cineProtegido(b)); assert.equal(a.persistentData.getCompound('apoc_cine').getInt('opening'), 1); assert.ok(b.dedo.some(d => d.a == 'pulso'))
  })
  test('uma vez só; cortada no meio se repete, e na terceira já não', () => {
    let a = novo('a'); const guardado = a.persistentData; const entra = () => { a = novo('a', { persistentData: guardado }); manda(a, { a: 'listo' }); pasa(5) }
    entra(); assert.equal(abre(a).length, 1); sale(a); pasa(40); entra(); assert.equal(abre(a).length, 1); sale(a); pasa(40); entra(); assert.equal(abre(a).length, 0)
  })
  test('vista inteira, não volta', () => { const a = novo('a'); manda(a, { a: 'listo' }); pasa(5); manda(a, { a: 'fim', modo: 'vista' }); a.dedo.length = 0; manda(a, { a: 'listo' }); pasa(60); assert.deepEqual(a.dedo.map(d => d.a), ['nada']) })
  test('mundo existente: quem já jogava não vê', () => { const a = novo('a', { jogado: 50000 }); manda(a, { a: 'listo' }); pasa(5); assert.equal(abre(a).length, 0) })
  test('se o cliente não responde, o servidor solta igual', () => { const a = novo('a'); manda(a, { a: 'listo' }); pasa(5); assert.ok(s.c.global.cineProtegido(a)); pasa(52); assert.ok(!s.c.global.cineProtegido(a)); assert.equal(s.c.global.CINE.n, 0) })
  test('REGRESSÃO: levado a outra dimensão no meio da cena, a cena termina e ele não volta às coordenadas de antes', () => {
    const a = novo('a'); manda(a, { a: 'listo' }); pasa(5); assert.ok(s.c.global.cineOcupado(a))
    a.level = Object.assign({ dimension: 'minecraft:the_nether' }, sv.nivel); a.x = 90; pasa(.1); assert.equal(a.x, 90); assert.ok(!s.c.global.cineOcupado(a)); assert.ok(s.c.global.cineProtegido(a))
  })
  test('enquanto olha ninguém o empurra, e pode cair', () => { const a = novo('a'); manda(a, { a: 'listo' }); pasa(5); a.x = 3; pasa(.1); assert.equal(a.x, 0); a.y = 60; pasa(.1); a.x = 2; pasa(.1); assert.equal(a.y, 60) })
  // na prova conjunta dois zumbis em chamas o queimaram a cena toda e bateram nele assim que terminou
  test('REGRESSÃO: durante a cena não queima, e não sobra zumbi solto em cima quando volta', () => {
    const zombi = o => { const z = Object.assign({ blanco: null, isLiving: () => true, isMonster: () => true, hasCustomName: () => false, isPersistenceRequired: () => false, removeWhenFarAway: () => true, getTarget() { return this.blanco }, setTarget(b) { this.blanco = b }, discard() { this.fuera = true } }, o); sv.bichos.push(z); return z }
    const a = novo('a'); manda(a, { a: 'listo' }); pasa(5); a.fuego = true
    const z = zombi({ blanco: a }), jefe = zombi({ blanco: a, isPersistenceRequired: () => true }), vaca = zombi({ isMonster: () => false }); pasa(1)
    assert.equal(a.fuego, false); assert.ok(z.fuera); assert.ok(!jefe.fuera && jefe.blanco == null); assert.ok(!vaca.fuera)
    manda(a, { a: 'fim', modo: 'vista' }); pasa(1); a.fuego = true; const y = zombi({ blanco: a }); pasa(1); assert.equal(a.fuego, false); assert.ok(y.fuera)
    pasa(5); const w = zombi({ blanco: a }); a.fuego = true; pasa(1); assert.ok(!w.fuera && a.fuego, 'la protección tiene que terminar')
  })
  // depois do ônibus, pedir outra cena não abria: a espera da meia-noite a tapava
  test('REGRESSÃO: enquanto The Last Watch espera a meia-noite dá para ver outra cena, e depois a meia-noite chega igual', () => {
    const a = novo('a'); sv.hora = 2000; manda(a, { a: 'listo' }); pasa(5); assert.equal(abre(a).length, 0)
    assert.equal(s.c.global.cineSolo(a, 'bus'), true); assert.equal(s.c.global.cineSolo(a, 'bus'), false); pasa(1); assert.equal(abre(a)[0].c, 'bus'); manda(a, { a: 'fim', modo: 'vista' }); pasa(10); assert.equal(abre(a).length, 1)
    sv.hora = 18000; pasa(14); assert.equal(abre(a).length, 2); assert.equal(abre(a)[1].c, '')
  })
  test('se outro jogador luta ao lado, os zumbis dele não somem', () => { const a = novo('a'), b = novo('b', { golpe: 9999 }); manda(a, { a: 'listo' }); pasa(5); const z = { isLiving: () => true, isMonster: () => true, hasCustomName: () => false, isPersistenceRequired: () => false, removeWhenFarAway: () => true, getTarget: () => b, discard() { this.fuera = true } }; sv.bichos.push(z); pasa(1); assert.ok(!z.fuera) })
  test('uma cena inteira manda poucos pacotes', () => { const a = novo('a'); manda(a, { a: 'listo' }); pasa(39); manda(a, { a: 'fim', modo: 'vista' }); pasa(20); assert.ok(a.dedo.length <= 21, a.dedo.length) })
  test('com outra tela aberta tempo demais volta para a espera sem gastar a vez', () => { const a = novo('a'); manda(a, { a: 'listo' }); pasa(5); manda(a, { a: 'fim', modo: 'tarde' }); assert.equal(a.persistentData.getCompound('apoc_cine').getInt('opening'), 0); pasa(45); assert.equal(abre(a).length, 2) })

  // ---------- o ônibus ----------
  const nuevo = (n, o) => novo(n, Object.assign({ persistentData: new Tag() }, o)), dato = p => String(p.persistentData.getCompound('apoc_cine').getString('personaje'))
  const ult = p => JSON.parse(p.dedo.filter(d => d.a == 'tomados').pop().l)
  test('quem entra pela primeira vez vê o ônibus antes de tudo', () => { const a = nuevo('a'); manda(a, { a: 'listo' }); pasa(1); assert.deepEqual(abre(a).map(d => d.c), ['bus']); manda(a, { a: 'abriu' }); pasa(120); assert.equal(abre(a).length, 1) })
  test('a escolha fica gravada assim que chega, mesmo se desconectar logo', () => {
    let a = nuevo('a'); manda(a, { a: 'listo' }); pasa(1); manda(a, { a: 'elige', i: 'miner' }); sale(a); assert.equal(dato(a), 'miner')
    a = novo('a', { persistentData: a.persistentData }); manda(a, { a: 'listo' }); pasa(10); assert.ok(abre(a).every(d => d.c != 'bus'))
  })
  test('se sai sem escolher, o ônibus volta; e também se a tela fechou sozinha', () => {
    let a = nuevo('a'); manda(a, { a: 'listo' }); pasa(1); sale(a); a = novo('a', { persistentData: a.persistentData }); manda(a, { a: 'listo' }); pasa(1); assert.equal(abre(a)[0].c, 'bus')
    manda(a, { a: 'fim', modo: 'corta' }); pasa(4); assert.equal(abre(a).filter(d => d.c == 'bus').length, 2)
  })
  test('o cliente não pode escolher duas vezes, nem inventar personagem, nem escolher fora do ônibus', () => {
    const a = nuevo('a'); manda(a, { a: 'elige', i: 'miner' }); assert.equal(dato(a), ''); manda(a, { a: 'listo' }); pasa(1); manda(a, { a: 'elige', i: 'admin' }); assert.equal(dato(a), '')
    manda(a, { a: 'elige', i: 'miner' }); manda(a, { a: 'fim', modo: 'vista' }); manda(a, { a: 'elige', i: 'medic' }); assert.equal(dato(a), 'miner')
  })
  test('os quatro sem classe aparecem mas não podem ser escolhidos, e a classe vai junto com os extras', () => {
    const a = nuevo('a'), pide = []; s.c.clsClasse = p => p.clase || ''; s.c.clsEscolhe = (p, i, x) => { pide.push(i + ':' + x.join('+')); p.clase = i; return null }; manda(a, { a: 'listo' }); pasa(1)
    for (const i of ['ex_con', 'carpenter', 'electrician', 'diner_cook']) { manda(a, { a: 'elige', i }); assert.equal(dato(a), '', i) }
    assert.equal(pide.length, 0); manda(a, { a: 'elige', i: 'athlete', x: 'lucky,camel,brawler' }); manda(a, { a: 'elige', i: 'medic', x: 'evasive,lucky' }); assert.equal(dato(a), 'athlete'); assert.deepEqual(pide, ['athlete:lucky+camel+brawler'])
    const D = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/bus_personajes.json', 'utf8')); assert.equal(D.filter(p => p.clase).map(p => p.id).join(), s.v('CELIGE').join())
  })
  test('mundo antigo: quem já tem classe não é perguntado de novo; quem não tem, vê o ônibus', () => {
    s.c.clsClasse = p => p.clase || ''; const a = nuevo('a', { clase: 'medic' }), b = nuevo('b', { jogado: 50000 }); for (const p of [a, b]) manda(p, { a: 'listo' }); pasa(5)
    assert.equal(abre(a).length, 0); assert.deepEqual(abre(b).map(d => d.c), ['bus']); assert.equal(b.dedo.find(d => d.a == 'tomados').m, 'viejo')
    s.c.global.cineSolo(a, 'bus'); pasa(1); assert.equal(abre(a).length, 1); manda(a, { a: 'elige', i: 'miner' }); assert.equal(dato(a), ''); manda(a, { a: 'fim', modo: 'salta' }); pasa(20); assert.equal(abre(a).length, 1, 'lo pidió con el comando: no se repite solo')
  })
  test('depois do ônibus joga normal até a meia-noite: ninguém o dá por ocupado', () => {
    const a = nuevo('a'); sv.hora = 1000; manda(a, { a: 'listo' }); pasa(1); assert.equal(s.c.global.cineOcupado(a), true); manda(a, { a: 'elige', i: 'miner' }); manda(a, { a: 'fim', modo: 'vista' }); pasa(6); assert.equal(s.c.global.cineOcupado(a), false)
  })
  test('vários escolhem ao mesmo tempo: os outros veem quem já o tem e pode repetir', () => {
    const a = nuevo('a'), b = nuevo('b'); manda(a, { a: 'listo' }); manda(b, { a: 'listo' }); pasa(1); assert.deepEqual(ult(b), {}); manda(a, { a: 'elige', i: 'miner' }); assert.deepEqual(ult(b), { miner: 'a' })
    manda(b, { a: 'elige', i: 'miner' }); assert.equal(dato(b), 'miner'); const c = nuevo('c'); manda(c, { a: 'listo' }); pasa(1); assert.deepEqual(ult(c), { miner: 'b' })
  })
  test('depois do ônibus, The Last Watch espera a primeira meia-noite', () => {
    const a = nuevo('a'); sv.hora = 1000; manda(a, { a: 'listo' }); pasa(1); manda(a, { a: 'elige', i: 'miner' }); manda(a, { a: 'fim', modo: 'vista' }); manda(a, { a: 'firme' }); pasa(60); assert.equal(abre(a).length, 1)
    assert.ok(!s.c.global.cineProtegido(a)); sv.hora = 18100; pasa(6); assert.deepEqual(abre(a).map(d => d.c), ['bus', ''])
  })
  test('quem entra outro dia vê o ônibus como lembrança, acorda com Odell e não espera The Last Watch', () => {
    const a = nuevo('a'); sv.hora = 20000; manda(a, { a: 'listo' }); pasa(1); assert.ok(!abre(a)[0].v); sv.hora = 24000 * 3 + 500
    const b = nuevo('b'); manda(b, { a: 'listo' }); pasa(1); assert.equal(abre(b)[0].v, 'tarde'); manda(b, { a: 'elige', i: 'medic' }); manda(b, { a: 'fim', modo: 'vista' }); b.dedo.length = 0; sv.hora = 24000 * 3 + 18500; pasa(40); assert.equal(abre(b).length, 0)
  })
  test('no ônibus ninguém o machuca nem o apressa: uma hora depois continua ali', () => { const a = nuevo('a'); manda(a, { a: 'listo' }); pasa(1); manda(a, { a: 'abriu' }); pasa(3600); assert.ok(s.c.global.cineProtegido(a)); assert.equal(abre(a).length, 1) })
  test('se o cliente não confirma que abriu, o pedido se repete; e quem escolheu e não termina é solto', () => {
    const a = nuevo('a'); manda(a, { a: 'listo' }); pasa(35); assert.equal(abre(a).length, 4); manda(a, { a: 'abriu' }); pasa(30); assert.equal(abre(a).length, 4)
    manda(a, { a: 'elige', i: 'miner' }); pasa(190); assert.ok(s.c.global.cineProtegido(a)); pasa(20); assert.ok(!s.c.global.cineProtegido(a)); assert.equal(abre(a).length, 4)
  })
})

describe('cine_abertura.js: curvas e relógio', () => {
  const s = carrega('client_scripts/cine_abertura.js', { CineJ: {} }), C = (a, b) => s.v('cCurvas')(a, b)
  test('começa e termina exatamente nos olhos, com a interface inteira e sem faixas', () => { for (const c of [C(0, -32), C(.2, -32), C(36, 3.8), C(40, 5)]) assert.deepEqual([c.k, c.peso, c.hud, c.franjas, c.oscuro, c.mundo], [0, 0, 1, 0, 0, 1]) })
  test('sem saltos: a 60 quadros por segundo a imagem não muda mais de 4 % e o volume da cena baixa em 0,3 s ou mais', () => { let a = C(0, -32.2); for (let t = 0; t < 37; t += 1 / 60) { const b = C(t, t - 32.2); for (const k in b) assert.ok(Math.abs(b[k] - a[k]) < (k == 'cena' ? 1 / 18 : .04), k + ' en ' + t.toFixed(2)); a = b } })
  test('pular em qualquer segundo volta aos olhos sem saltos', () => { for (const T of [.8, 2, 3.4, 9, 15, 30]) { let a = C(T, -1); for (let q = 0; q < 2.1; q += 1 / 60) { const b = C(T + q, q * 1.9); assert.ok(Math.abs(b.k - a.k) < .05 && Math.abs(b.peso - a.peso) < .08); a = b } assert.equal(a.k, 0) } })
  test('a câmera começa a se mover quando a cena ainda não aparece', () => { assert.ok(C(2.5, -30).k > .5 && C(2.5, -30).peso == 0) })
  test('REGRESSÃO: um pulso atrasado não faz o relógio voltar', () => {
    const A = s.v('CINEA'), acerta = s.v('cAcerta'); A.pulsos = []; A.t0 = s.reloj.t; s.reloj.t += 10000; acerta(8); assert.equal(s.reloj.t - A.t0, 10000)
    acerta(12); assert.equal(s.reloj.t - A.t0, 12000)                                            // atrasados de verdad: salta
    for (let i = 0; i < 3; i++) acerta(11.8); assert.ok(Math.abs((s.reloj.t - A.t0) - 11950) < 1)   // tres veces lo mismo: se acomoda de a poco
  })
  test('REGRESSÃO: nenhuma função fica declarada dentro de um bloco (o Rhino não a vê)', () => {
    for (const f of ['startup_scripts/cine_motor.js', 'startup_scripts/cine_paso.js', 'client_scripts/cine_dibujo.js', 'client_scripts/cine_abertura.js', 'server_scripts/cine.js']) {
      const t = fs.readFileSync(P + f, 'utf8'), i = t.indexOf('if (Platform.isClientEnvironment()) {'); if (i >= 0) assert.ok(!/^\s+function \w+/m.test(t.slice(i)), f)
    }
  })
})

describe('cine_dibujo.js: o que quebrava o desenho do jogo', () => {
  test('REGRESSÃO: se uma letra falha, as matrizes do jogo são restauradas (antes sumiam os seres e a mão)', () => {
    let mv = 0, proy = 0, gp = 0; const M = { pushPose() { mv++ }, popPose() { mv-- }, setIdentity() {} }
    const RS = { getModelViewStack: () => M, backupProjectionMatrix() { proy++ }, restoreProjectionMatrix() { proy-- }, setProjectionMatrix() {}, applyModelViewMatrix() {}, enableBlend() {}, defaultBlendFunc() {} }
    const s = carrega('client_scripts/cine_dibujo.js', { JsonIO: {} }); s.v('CineJ').RS = RS; s.v('CineJ').Orden = {}
    const g = { pose: () => ({ pushPose() { gp++ }, popPose() { gp-- }, setIdentity() {}, mulPoseMatrix() {}, scale() {} }), flush() {} }      // sin drawString: falla, como en el juego
    assert.throws(() => s.v('cineTextos3D')(g, {}, [{ m: {}, esc: 1, c: {} }])); assert.deepEqual([mv, proy, gp], [0, 0, 0])
  })
  test('REGRESSÃO: letras e samplers não usam as chamadas que o Rhino confunde', () => {
    for (const f of ['client_scripts/cine_dibujo.js', 'client_scripts/cine_abertura.js']) { const t = fs.readFileSync(P + f, 'utf8'); assert.ok(!/\.drawString\(|font\.width\(|getColorTextureId|\.moveTo\(|\['\w+\(/.test(t), f) }
    const j = JSON.parse(fs.readFileSync(P + 'assets/kubejs/shaders/core/cine_post.json', 'utf8')), gl = fs.readFileSync(P + 'assets/kubejs/shaders/core/cine_post.fsh', 'utf8'), d = fs.readFileSync(P + 'client_scripts/cine_dibujo.js', 'utf8')
    for (const x of j.samplers) assert.ok(gl.includes('sampler2D ' + x.name + ';') && d.includes("setSampler('" + x.name + "'"), x.name)
  })
})

describe('cine_paso.js: os pés não patinam', () => {
  const M = require('./apoio_cine/patinaje.js'), D = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/figure.json', 'utf8')), s = carrega('startup_scripts/cine_paso.js'), plano = () => ({ y: 0 })
  const corre = (plan, piso, mira) => { const a = s.c.global.cineActor(plan, piso); if (mira) a.mira(mira); let t = 0, e; while (t < 40 && !(e = a.en(t)).fin) t += .05; assert.ok(e.fin, 'no llega al final'); return M.mide(D, 60, t + .4, u => a.en(u), (x, z) => piso(x, z).y) }
  const casos = { 'recto, con arranque y frenado': [[{ anda: [[0, 0], [0, -8]] }], plano], 'en curva': [[{ anda: [[0, 0], [0, -4], [4, -4], [4, -8]] }], plano], 'girando en el lugar': [[{ anda: [[0, 0], [0, -2]] }, { gira: 120 }], plano],
    'escalones de medio bloque': [[{ anda: [[0, 0], [0, -7]] }], (x, z) => ({ y: z < -4 ? 1 : z < -3 ? .5 : 0 })], 'sube y baja un bloque entero': [[{ anda: [[0, 0], [0, -8]] }], (x, z) => ({ y: z < -3 && z > -5.5 ? 1 : 0 })], 'entra al agua': [[{ anda: [[0, 0], [0, -7]] }], (x, z) => ({ y: z < -3 ? -.6 : 0, agua: z < -3 })],
    'para, estira la mano y sigue': [[{ anda: [[0, 0], [0, -3]] }, { espera: 1.6, hace: 'puerta' }, { anda: [[0, -3], [0, -6]] }], plano], 'un ruido lo frena a mitad del paso': [[{ anda: [[0, 0], [0, -6]] }], plano, { t: 2.3, p: [4, 1, 0], dur: 1.5, fuerza: .9 }] }
  for (const n in casos) test('REGRESSÃO: ' + n, () => { const r = corre(...casos[n]); assert.ok(r.cm_por_metro < 6, 'patina ' + r.cm_por_metro.toFixed(1) + ' cm por metro'); assert.ok(r.hunde_cm < 2.5, 'se hunde ' + r.hunde_cm.toFixed(1) + ' cm') })
  test('REGRESSÃO: a caminhada gravada (antes patinava 315 cm por metro)', () => { const w = D.anims.walk, v = w.metros / w.dur, r = M.mide(D, 60, 9, t => ({ p: [0, 0, -v * t], giro: 0, pose: M.clip(D, 'walk', t) })); assert.ok(r.cm_por_metro < 8, r.cm_por_metro) })
  // antes só se testava um ponto de chegada à borda: em outros, o pé passava 20 cm dentro do bloco
  const suelos = { 'un bloque': (x, z) => ({ y: z < -3 && z > -5.5 ? 1 : 0 }), 'medio bloque': (x, z) => ({ y: z < -4 ? 1 : z < -3 ? .5 : 0 }), 'bajando de a medio': (x, z) => ({ y: z < -4 ? -1 : z < -3 ? -.5 : 0 }) }
  for (const n in suelos) test('REGRESSÃO: ' + n + ', llegando al borde en ocho puntos distintos del paso', () => { for (let k = 0; k < 8; k++) {
    const a = s.c.global.cineActor([{ anda: [[0, k * .06], [0, k * .06 - 7.4]] }], suelos[n]), q = { h: 0, j: 0, c: 0 }; let b = null
    q.h = M.mide(D, 60, 11, u => a.en(u), (x, z) => suelos[n](x, z).y).hunde_cm
    for (let u = 0; u < 11; u += 1 / 60) { const e = a.en(u); if (b) { for (const h in e.pose) if (!h.startsWith('foot')) for (let i = 0; i < 3; i++) q.j = Math.max(q.j, Math.abs(e.pose[h][i] - b.pose[h][i])); q.c = Math.max(q.c, Math.abs(e.p[1] + e.pose.hips[4] - b.p[1] - b.pose.hips[4])) } b = e }
    assert.ok(q.h < 2.5 && q.j < .6 && q.c < .1, n + ' ' + k + ' ' + JSON.stringify(q)) } })
  test('nenhuma articulação salta de um quadro para o outro', () => { const a = s.c.global.cineActor(casos['sube y baja un bloque entero'][0], casos['sube y baja un bloque entero'][1]); let b = a.en(0); for (let t = 1 / 60; t < 10; t += 1 / 60) { const e = a.en(t); for (const h in e.pose) for (let i = 0; i < 3; i++) assert.ok(Math.abs(e.pose[h][i] - b.pose[h][i]) < .5 || h.startsWith('foot'), h + i + ' en ' + t.toFixed(2)); assert.ok(Math.abs(e.p[1] + e.pose.hips[4] - b.p[1] - b.pose.hips[4]) < .085, 'cadera en ' + t.toFixed(2)); b = e } })
  test('vira a cabeça para o barulho e volta', () => { const a = s.c.global.cineActor([{ anda: [[0, 0], [0, -8]] }], plano); a.mira({ t: 2, p: [-6, 1, -2], dur: 1.5 }); const c = t => a.en(t).pose.head[1]; assert.ok(Math.abs(c(1.9)) < .15); assert.ok(c(3.2) > .6); assert.ok(Math.abs(c(5.5)) < .2) })
})

describe('textos', () => {
  const L = i => JSON.parse(fs.readFileSync(P + 'assets/apocalypse_cine/lang/' + i + '.json', 'utf8')), T = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/last_watch_textos.json', 'utf8'))
  test('os três idiomas têm todas as chaves e respeitam 17 caracteres por segundo', () => { for (const i of ['en_us', 'es_es', 'pt_br']) for (const [k, tipo, a, b] of T) { const x = L(i)[k]; assert.ok(x, i + ' ' + k); if (['voz', 'cartel', 'sonido'].includes(tipo)) assert.ok(x.length / (b - a) <= 17 && b - a >= 1.5, i + ' ' + k) } })
  test('o que está pintado: cada placa se traduz e em inglês não se repete', () => {
    const v = T.filter(l => l[1] == 'pintado'); assert.ok(v.length > 0)
    for (const [k, , a, b, en] of v) { assert.equal(L('en_us')[k], en, k); for (const i of ['es_es', 'pt_br']) assert.ok(L(i)[k] && L(i)[k] != en && L(i)[k].length / (b - a) <= 17, i + ' ' + k) }
    for (const K of [T]) { const o = K.filter(l => l[1] == 'pintado').sort((a, b) => a[2] - b[2]); o.slice(1).forEach((l, i) => assert.ok(l[2] >= o[i][3], l[0])) }
  })
  test('dois diálogos nunca se sobrepõem', () => { const v = T.filter(l => ['voz', 'cartel'].includes(l[1])).sort((a, b) => a[2] - b[2]); v.slice(1).forEach((l, i) => assert.ok(l[2] >= v[i][3], l[0])) })
})

describe('cine_omnibus_guion.js: a câmera do ônibus', () => {
  const g = {}; vm.runInNewContext(fs.readFileSync(P + 'client_scripts/cine_omnibus_guion.js', 'utf8'), { global: g, Math })
  // percorre uma viagem inteira (entrada, os nove e a descida de cada assento) e mede cada passo da câmera
  const viaje = (desde, a, elige) => { const d = g.busDura(desde, a), r = [], fin = elige ? d + 3 + g.BUSB.FIN : d + 1; for (let t = 0; t < fin; t += 1 / 60) r.push(g.busEstado({ t, de: desde, a, t0: 0, gestos: t >= d ? { [a]: { t0: d } } : {}, aire: 1, sujetaLuz: 99, elige: elige && t >= d + 3 ? { i: a, t0: d + 3 } : undefined })); return r }
  const casos = []; for (let i = 0; i < 9; i++) { casos.push([-1, i, true]); for (let j = 0; j < 9; j++) if (j != i) casos.push([i, j, false]) }
  test('nunca salta nem vira de repente, e não atravessa assentos, teto nem paredes', () => {
    for (const c of casos) { const r = viaje(...c); r.forEach((e, k) => {
      const [x, y, z] = e.cam, w = c.join('>') + ' cuadro ' + k; assert.ok(Math.abs(x) < 1.02 && y > 1.0 && y < 1.95 && z > -4.9 && z < 4.6, w + ' fuera: ' + e.cam); assert.ok([...e.cam, ...e.mira, e.fov, e.fundido].every(Number.isFinite), w)
      if (k == 0) return; const a = r[k - 1], v = Math.hypot(x - a.cam[0], y - a.cam[1], z - a.cam[2]) * 60, d = e2 => e2.mira.map((q, n) => q - e2.cam[n]), giro = Math.acos(Math.min(1, d(e).reduce((s, q, n) => s + q * d(a)[n], 0))) * 60 * 57.3
      assert.ok(v < 5.2, w + ' va a ' + v.toFixed(1) + ' m/s'); assert.ok(giro < 260, w + ' gira a ' + giro.toFixed(0) + ' grados/s') }) }
  })
  test('termina em preto, e o ônibus para antes de ele descer', () => { const r = viaje(-1, 8, true), n = r.length - 1; assert.ok(r[n].fundido < .01); const v = (r[n - 60].ruta - r[n - 61].ruta) * 60; assert.ok(v < .05, v) })
  test('cada um faz o seu em tempos diferentes: ninguém vira a cabeça junto', () => { const e = g.busEstado({ t: 3, de: 0, a: 0, t0: 0, gestos: {}, aire: 1 }), f = e.gente.slice(0, 9).map(q => q.t.toFixed(2)); assert.equal(new Set(f).size, 9) })
  test('REGRESSÃO: quem se inclina para o corredor não tapa a pessoa de trás (a mecânica tapava o estudante), e se afasta sem saltos', () => {
    const quien = e => e.gente.find(q => q.id == 'scavenger'), suyo = g.busEstado({ t: 9, de: 3, a: 3, t0: 0, gestos: {}, aire: 1 }), x0 = quien(suyo).p[0]; assert.equal(quien(suyo).giro, 180)
    for (const quieta of [false, true]) { const q = quien(g.busEstado({ t: 9, de: 4, a: 4, t0: 0, gestos: {}, aire: 1, quieta })); assert.ok(q.p[0] - x0 > .1 && q.giro > 220, 'sigue en el medio') }
    for (const c of [[3, 4], [4, 5], [4, 3], [-1, 4], [8, 4]]) viaje(...c, true).forEach((e, k, r) => { if (k == 0) return; const q = quien(e), a = quien(r[k - 1]); if (q && a) assert.ok(Math.abs(q.p[0] - a.p[0]) < .012 && Math.abs(q.giro - a.giro) < 4.5, c + ' cuadro ' + k + ': salta') })
  })
  test('o poste da estrada avança com o ônibus: parelho, e parado quando freia', () => {
    const r = viaje(-1, 8, true), n = r.length - 1; assert.ok(Math.abs(r[n].paso[2] - r[n - 30].paso[2]) < .01, 'se mueve con el ómnibus parado')
    for (let k = 1; k <= n; k++) { const d = r[k].paso[2] - r[k - 1].paso[2]; assert.ok(Math.abs(d - (r[k].ruta - r[k - 1].ruta) * 13) < .01 || Math.abs(d + 78) < .3, 'cuadro ' + k + ': ' + d) }
  })
  // ---- a vida da viagem: duas voltas e meia, quadro a quadro
  const ruta = (f, hasta) => { let a = null; for (let t = 0; t < (hasta || 240); t += 1 / 30) { const e = g.busEstado({ t, de: -1, a: -1, t0: 0, gestos: {}, aire: 1 }); f(e, a, t); a = e } }
  test('nunca olham mais de quatro ao mesmo tempo, e nenhuma cabeça vira de golpe', () => {
    let alguna = 0
    ruta((e, a, t) => { const m = e.gente.slice(0, 9).filter(q => q.cabe[2] > .1).length; alguna = Math.max(alguna, m); assert.ok(m <= 4, 'a los ' + t.toFixed(1) + ' s miran ' + m); if (a) e.gente.forEach((q, i) => { const v = Math.abs(q.cabe[0] * q.cabe[2] - a.gente[i].cabe[0] * a.gente[i].cabe[2]) * 30; assert.ok(v < 5.2, q.id + ' gira a ' + v.toFixed(1) + ' rad/s a los ' + t.toFixed(1)) }) })
    assert.ok(alguna >= 3, 'nadie reacciona')
  })
  test('os veículos passam sem saltos, todos saem do vale, e ninguém vem', () => {
    assert.ok(g.BUSV.pasa.every(q => q[2] > 0)); let vistos = new Set()
    ruta((e, a, t) => { const z = e.auto[1]; if (Math.abs(z) < 12) vistos.add(e.auto[0]); if (!a || (z > 400 && a.auto[1] > 400)) return; const d = z - a.auto[1]; assert.ok((d > 0 && d < 45 / 30) || (Math.min(Math.abs(z), 999) > 24 && Math.abs(a.auto[1]) > 24), 'a los ' + t.toFixed(2) + ' s salta de ' + a.auto[1] + ' a ' + z) })
    assert.deepEqual([...vistos].sort(), [1, 2, 3, 4])
  })
  test('REGRESSÃO: quando o ônibus freia para ele descer, os carros e o cervo seguem seu caminho', () => {
    for (const [t0, i] of [[30, 'auto'], [51, 'auto'], [25, 'fuera']]) { const e = u => g.busEstado({ t: t0 + u, de: 3, a: 3, t0: 0, gestos: {}, aire: 1, elige: { i: 3, t0 } }), n = i == 'auto' ? 1 : 3, x = e(5)[i][n], y = e(5.5)[i][n]; if (x < 400 && y < 400) assert.ok(Math.abs(y - x) > 3, i + ' quieto en ' + x); assert.ok(e(0)[i][n] < 400, 'no había nada que mirar') }
  })
  test('ao se repetir o caminho não aparece nem some nada à vista', () => {
    const e = t => g.busEstado({ t, de: -1, a: -1, t0: 0, gestos: {}, aire: 1 }), L = g.BUSV.LARGO; for (const t of [L, L + g.BUSV.VUELVE]) { const a = e(t - .02), b = e(t + .02); for (const q of [a, b]) assert.ok(Math.abs(q.auto[1]) > 50 && Math.abs(q.fuera[1]) > 50 && Math.abs(q.fuera[2]) > 50, t + ': ' + q.auto + ' ' + q.fuera); assert.ok(Math.abs(a.curva - b.curva) < .02 && a.gente.every((q, i) => Math.abs(q.cabe[2] - b.gente[i].cabe[2]) < .05 && Math.abs(q.inclina - b.gente[i].inclina) < .01)) }
  })
  test('a olhada pela janela vai e volta suave, solta sem salto ao mudar de assento ou ao escolher, e não aparece logo na chegada', () => {
    const mide = (f, w, desde, hasta) => { let a = null, max = 0; for (let t = desde; t < hasta; t += 1 / 60) { const e = f(t); max = Math.max(max, e.vistazo || 0); if (a) { const v = Math.hypot(...e.cam.map((q, n) => q - a.cam[n])) * 60, d = q => { const x = q.mira.map((m, n) => m - q.cam[n]), l = Math.hypot(...x); return x.map(m => m / l) }, giro = Math.acos(Math.min(1, d(e).reduce((s, q, n) => s + q * d(a)[n], 0))) * 60 * 57.3; assert.ok(v < 5.2 && giro < 260 && Math.abs(e.fov - a.fov) < 2, w + ' a los ' + t.toFixed(2) + ': ' + v.toFixed(1) + ' m/s, ' + giro.toFixed(0) + ' grados/s') } a = e } return max }
    const base = { gestos: {}, aire: 1 }
    for (let i = 0; i < 9; i++) for (const h of [25.4, 40.2, 52.4, 61]) {
      assert.ok(mide(t => g.busEstado({ t, de: i, a: i, t0: 0, ...base }), 'quieto en ' + i, h - 3, h + 4) > .5, 'no mira afuera')
      const j = (i + 1) % 9, antes = { de: i, a: i, t0: 0 }; mide(t => g.busEstado(t < h ? { t, de: i, a: i, t0: 0, ...base } : { t, de: i, a: j, t0: h, antes, ...base }), 'se va de ' + i, h - 1, h + 4)
      mide(t => g.busEstado({ t, de: i, a: i, t0: 0, ...base, elige: t < h ? undefined : { i, t0: h } }), 'baja de ' + i, h - 1, h + 3)
      assert.ok(!g.busEstado({ t: h, de: i, a: i, t0: h - 5, ...base }).vistazo || g.busEstado({ t: h, de: i, a: i, t0: h - 5, ...base }).vistazo < .3); assert.ok(!g.busEstado({ t: h, de: i, a: i, t0: 0, ...base, quieta: true }).vistazo)
    }
  })
  test('REGRESSÃO: na olhada nenhuma cabeça vizinha tapa a janela, e a câmera não atravessa ninguém', () => {
    const G = g.BUSG, caja = (o, d, a, b) => { let t0 = 0, t1 = 99; for (let k = 0; k < 3; k++) { const p = (a[k] - o[k]) / d[k], q = (b[k] - o[k]) / d[k]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)) } return t0 < t1 ? t0 : 99 }, th = Math.tan(30 * Math.PI / 180), SENT = [...G.ids.keys(), 9]       // o 9 é o motorista: a câmera entrava nele a partir dos dois assentos da frente
    const cuerpo = (e, j) => { const [x, , z] = e.gente[j].p; return [[x - .42, .4, z - .3], [x + .42, 1.2, z + .3]] }
    const cabeza = (e, j) => { const [x, , z] = e.gente[j].p; return [[x - .27, 1.14, z - .32], [x + .27, 1.74, z + .3]] }
    for (let i = 0; i < 9; i++) for (const [h, l] of [[16.3, -1], [26, 1], [40.3, -1], [52.5, -1], [61.2, 1]]) {
      const e = g.busEstado({ t: h, de: i, a: i, t0: 0, gestos: {}, aire: 1 }), y = Math.atan2(e.mira[0] - e.cam[0], e.mira[2] - e.cam[2]), F = [Math.sin(y), -.1, Math.cos(y)], R = [-Math.cos(y), 0, Math.sin(y)]; let ve = 0, n = 0
      // só a metade da tela que a ficha deixa livre
      for (let a = -.9; a < .95; a += .06) { if (i % 2 ? a > .1 : a < -.1) continue; n++; const d = F.map((q, k) => q + R[k] * a * th * 16 / 9 + .0001), t = (l * 1.2 - e.cam[0]) / d[0], alto = e.cam[1] + d[1] * t; if (t > 0 && alto > .93 && alto < 1.62 && SENT.every(j => caja(e.cam, d, ...cabeza(e, j)) > t)) ve++ }
      assert.ok(ve / n > .7, `desde ${G.ids[i]} a los ${h} s se ve ${Math.round(100 * ve / n)} % de la ventanilla`)
      for (let t = h - 2.5; t < h + 3; t += .05) { const u = g.busEstado({ t, de: i, a: i, t0: 0, gestos: {}, aire: 1 }), c = u.cam; SENT.forEach(j => { for (const [a, b] of [cabeza(u, j), cuerpo(u, j)]) assert.ok([0, 1, 2].some(k => c[k] < a[k] - .08 || c[k] > b[k] + .08), `desde ${G.ids[i]} la cámara entra en ${u.gente[j].id} a los ${t.toFixed(2)} s: ${c.map(q => q.toFixed(2))}`) }) }
    }
  })
  test('REGRESSÃO: em nenhum caminho a câmera se enfia na roupa, no braço ou na cabeça de alguém', () => {
    const { tapa, caminhos } = require('./apoio_onibus')(P, g, g.BUS_VISTAZOS), mal = []; assert.ok(caminhos.length > 400, caminhos.length)
    // ao descer a câmera vai aos olhos do escolhido: o rosto dele enche parte da tela antes de sumir. Os outros, nunca
    for (const [nome, f, de, ate] of caminhos) { let pior = [0]; const desce = /^desce/.test(nome); for (let t = de; t < ate; t += .16) { const e = f(t), r = tapa(e); if (r[0] > pior[0]) pior = [r[0], r[1], t.toFixed(2)] } if (pior[0] > (desce ? .3 : .2)) mal.push(`${nome}: ${pior[1]} tapa ${Math.round(pior[0] * 100)} % aos ${pior[2]} s`) }
    assert.deepEqual(mal.slice(0, 12), [], mal.length + ' caminhos')
  })
  test('na curva se seguram com a mão livre sem perder o compasso; na reta, não', () => {
    const e = h => g.busEstado({ t: h, de: -1, a: -1, t0: 0, gestos: {}, aire: 1 }), c = e(46.9).gente.slice(0, 9), agarra = c.filter(q => q.clip == 'curva' && q.mezcla > .8); assert.ok(agarra.length >= 7, agarra.length + ' agarrados'); assert.ok(agarra.every(q => q.desde[0] == 'espera' && q.desde[1] == q.t)); assert.ok(c[1].clip != 'curva', 'la enfermera duerme')
    assert.ok(e(5).gente.every(q => q.clip == 'espera'))
    for (const id of g.BUSG.ids) { const k = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/bus_' + id + '.json', 'utf8')).clips; assert.ok(k.curva && k.curva.n == k.espera.n && k.curva.bucle, id) }
  })
  test('a versão leve olha o mesmo, sem luzes de fora nem foco', () => { const e = c => g.busEstado({ t: 48, de: 2, a: 2, t0: 0, gestos: {}, aire: 1, calidad: c }), a = e(1), b = e(0); assert.deepEqual([...a.cam], [...b.cam]); assert.equal(b.vida[1], 0); assert.equal(b.enfoque[1], 0); assert.ok(a.enfoque[1] > 3 && a.enfoque[0] > .8 && a.enfoque[0] < 3) })
  test('REGRESSÃO: ninguém salta de pose ao trocar de pessoa, seja qual for a pressa, nem no meio de uma curva', () => {
    const G = g.BUSG, vuelta = x => ((x % 6) + 6) % 6
    for (const [pausa, ida] of [[.02, 1], [.6, -1], [1.2, 1], [2.3, 1], [2.9, -1], [4.5, 1]]) {
      let c = { de: -1, a: -1, t0: 0, gestos: {} }, antes = null, cortados = 0
      const ir = (i, t) => { const s = c.gestos[c.a]; if (s) { s.fin = t + .2; if (s.fin - s.t0 < G.GESTO) cortados++ } c = { de: c.a, a: i, t0: t, gestos: c.gestos, antes: { de: c.de, a: c.a, t0: c.t0 } } }
      for (let k = 0; k < 60 * 125; k++) {
        const t = k / 60, d = g.busDura(c.de, c.a)
        if (c.a < 0 ? t > 2.6 : t - c.t0 >= d + pausa) ir((c.a + ida + 9) % 9, t)
        if (c.a >= 0 && t - c.t0 > g.busDura(c.de, c.a) - .15 && (!c.gestos[c.a] || c.gestos[c.a].fin !== undefined)) c.gestos[c.a] = { t0: t }
        // quanto pesa cada movimento e em que segundo está; o fim do gesto é o começo de "queda"
        const e = g.busEstado({ t, ...c, aire: 1 }), agora = e.gente.slice(0, 9).map(q => { const m = q.mezcla === undefined ? 1 : q.mezcla, r = { cabe: q.cabe[2] }; r[q.clip] = [m, q.t]; if (q.desde && m < 1) r[q.desde[0]] = [1 - m, q.desde[1]]; return r })
        if (antes) agora.forEach((q, i) => {
          const a = antes[i], onde = `${G.ids[i]}, pausa ${pausa}, segundo ${t.toFixed(2)}: ${JSON.stringify([a, q])}`, peso = (r, n) => r[n] ? r[n][0] : 0, passa = a.gesto && q.queda && !q.gesto && a.gesto[1] > G.GESTO - .05 && q.queda[1] < .05
          for (const n of ['espera', 'gesto', 'queda', 'curva']) {
            if (!(passa && (n == 'gesto' || n == 'queda'))) assert.ok(Math.abs(peso(q, n) - peso(a, n)) < .13, onde)
            if (n != 'curva' && peso(q, n) > .1 && peso(a, n) > .1) { const dt = vuelta(q[n][1] - a[n][1]); assert.ok(dt < .04 || dt > 5.99, onde) }
          }
          if (passa) assert.ok(Math.abs(q.queda[0] - a.gesto[0]) < .13, onde)
          assert.ok(Math.abs(q.cabe - a.cabe) < .13, onde)
        }); antes = agora
      }
      assert.ok(pausa > 2.5 || cortados > 5, 'a prova já não corta nenhum gesto')
    }
  })
  test('a versão parada corta direto para o assento', () => { const a = g.busEstado({ t: 5, de: 0, a: 7, t0: 5, gestos: {}, aire: 1, quieta: true }), b = g.busEstado({ t: 5, de: 7, a: 7, t0: 0, gestos: {}, aire: 1 }); assert.ok(Math.hypot(...a.cam.map((q, i) => q - b.cam[i])) < .01) })
})

// as listas de classes.js e a tradução de textos.js, as de verdade
const CLASES = { global(idioma) {
  if (!this.s) this.s = require('./ambiente').carrega(['startup_scripts/classes.js', 'startup_scripts/textos_claves.js', 'startup_scripts/textos.js'], { globais: { global: {} } }).global
  const L = JSON.parse(fs.readFileSync(P + 'assets/apocalypse/lang/' + idioma + '.json', 'utf8')), TS = x => { const r = this.s.TXT.busca(x); if (r == null) return String(x); assert.ok(L[r[1]] !== undefined, r[1]); return r[2].reduce((t, a, i) => t.split('%' + (i + 1) + '$s').join(TS(a)), L[r[1]]).replace(/%%/g, '%') }
  return { CLASSES: this.s.CLASSES, TS }
} }
describe('o ônibus com o código real do cliente e um Minecraft simulado', () => {
  // qualquer classe de Java responde a qualquer coisa; anota os erros que o código captura e os textos que desenha
  function cliente(idioma) {
    const cosa = n => new Proxy(function () {}, { get: (o, k) => k === Symbol.toPrimitive ? h => h === 'string' ? n : 1 : k === 'toString' ? () => n : k === 'valueOf' ? () => 1 : cosa(n + '.' + String(k)), apply: () => cosa(n + '()'), construct: () => cosa(n), set: () => true })
    const r = { ahora: 5e6, errores: [], dichos: new Set(), mandado: [], ev: {}, dibujos: 0, rect: [], W: 640, H: 360 }, A = P + 'assets/', lang = JSON.parse(fs.readFileSync(A + 'apocalypse_cine/lang/' + (idioma || 'en_us') + '.json', 'utf8'))
    // a escala da tela é seguida de verdade: os retângulos ficam anotados em pixels de interface, e as letras com o tamanho
    const pila = [1]; r.letras = []; r.items = []; r.faltan = []
    const pose = { pushPose() { pila.push(pila[pila.length - 1]) }, popPose() { pila.pop(); assert.ok(pila.length > 0) }, scale(x) { pila[pila.length - 1] *= x }, translate() {}, setIdentity() { pila[pila.length - 1] = 1 }, mulPoseMatrix() {}, mulPose() {}, last: () => cosa('last') }, esc = r.esc = () => pila[pila.length - 1]
    const g = new Proxy({}, { get: (_, k) => k == 'guiWidth' ? () => r.W : k == 'guiHeight' ? () => r.H : k == 'pose' ? () => pose : k == 'renderFakeItem' ? (s, x) => r.items.push([s.i, x]) : k == 'fill' ? (...a) => { assert.ok(a.every(Number.isFinite), 'fill ' + a); r.rect.push(a.map((v, i) => i < 4 ? v * esc() : v)) } : cosa('g.' + String(k)) })
    const pl = { isAlive: () => true, getX: () => 0, getZ: () => 0, sendData: (c, d) => r.mandado.push(d), hurtTime: 0, containerMenu: { containerId: 0 }, input: {}, getRandom: () => 0, getGameProfile: () => ({ getName: () => 'Jogador_1234567' }), getYaw: () => 0, getPitch: () => 0, displayClientMessage: t => r.dichos.add('>' + t.getString()) }, cl = { player: pl, screen: null, options: { hideGui: false, showSubtitles: () => ({ get: () => r.legendas !== false }), getSoundSourceVolume: () => 1, languageCode: idioma || 'en_us' }, getSoundManager: () => r.sm, getToasts: () => ({ clear: () => r.toasts.push('-'), addToast: a => r.toasts.push(a) }), getTextureManager: () => cosa('tm'),
      getMainRenderTarget: () => ({ width: 1280, height: 720, frameBufferId: 1, bindWrite() {} }), setScreen: x => { cl.screen = x }, getCameraEntity: () => pl, getWindow: () => ({ getWindow: () => 1 }), getFps: () => r.fps || 60, isWindowActive: () => !r.atras, isPaused: () => false, font: cosa('font'), level: { getDayTime: () => 23867 } }
    // cada som com o nome, o volume, o tom e o lado, e a hora em que toca ou se corta
    class RL { constructor(e, n) { this.s = n === undefined ? e : n } toString() { return this.s } }
    class Som { constructor(rl, _f, vol, tono, _r, gira, _d, _a, x, y, z) { Object.assign(this, { n: String(rl), vol, tono, gira, x, y, z }) } static forUI() { return { n: 'cine.parte' } } }
    const clase = n => n.endsWith('.SimpleSoundInstance') ? Som : n.endsWith('.ResourceLocation') ? RL : cosa(n)
    r.toasts = []; r.toca = []; r.suena = []; r.sm = { play: s => { r.toca.push({ s, t: r.ahora }); r.suena.push(s.n) }, stop: s => { r.toca.filter(q => q.s === s).forEach(q => { q.fin = r.ahora }); r.suena.push('-' + s.n) }, pause: () => r.suena.push('-pausa'), resume() {}, updateSourceVolume() {} }
    const oye = n => new Proxy({}, { get: (_, k) => (...a) => { (r.ev[n + '.' + k] = r.ev[n + '.' + k] || []).push(a[a.length - 1]) } }), G = { CINE: { CANAL: 'x', activa: false, avisos: [], erro: {}, cabina: cosa('cabina'), sh: cosa('sh'), post: cosa('post') }, cineErro: (d, e) => r.errores.push(d + ': ' + (e.stack || e)) }
    const faltan = { v: [0, 0, 0, 0, 0, 0, 0, 255] }, c = { global: G, console: { info() {}, warn() {}, error(m) { r.errores.push(m) } }, Client: cl, Java: { loadClass: clase }, Item: { exists: () => false, of: (i, n) => ({ i, n, withNBT() { return this }, isEmpty: () => r.faltan.includes(i) }) }, ClientEvents: oye('C'), NetworkEvents: oye('N'),
      JsonIO: { readString: f => { const q = P + String(f).replace('kubejs/', ''); return fs.existsSync(q) ? fs.readFileSync(q, 'utf8') : JSON.stringify(faltan) } }, Text: { of: x => ({ s: String(x), font() { return this }, getVisualOrderText() { return this.s }, getString() { return this.s } }), translate: k => ({ getString: () => { assert.ok(lang[k] !== undefined, 'falta el texto ' + k); return lang[k] } }) } }
    Object.assign(G, CLASES.global(idioma || 'en_us'))
    vm.createContext(c); c.__r = r; vm.runInContext('Date.now = () => __r.ahora', c)
    vm.runInContext(['cine_dibujo', 'cine_paso', 'cine_abertura', 'cine_omnibus_guion', 'cine_omnibus', 'cine_prologo', 'cine_despertar', 'cine_radio', 'cine_tono', 'cine_roster'].map(n => P + 'client_scripts/' + n + '.js').filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n') + `
      ;cineLargo = c => { __r.dichos.add(c.s); return c.s.length * 4.6 }; cineLetra = (g, c) => { __r.dichos.add(c.s); __r.letras.push([c.s, __r.esc() * 11]) }; this.__v = n => eval(n)`, c)
    const pinta = () => c.__v('cPinta')(g), tick = () => { r.ev['C.tick'].forEach(f => f({})) }
    return Object.assign(r, { c, v: n => c.__v(n), g, cl, G, dato: d => r.ev['N.dataReceived'].forEach(f => f({ data: { getString: k => d[k] || '', getDouble: k => d[k] || 0 } })), tecla: k => { G.cineTecla(k, true); G.cineTecla(k, false) },
      pasa: seg => { for (let i = 0; i < seg * 20; i++) { r.ahora += 50; tick(); if (G.CINE.activa) { r.rect = []; pinta() } } } })
  }
  const listo = o => { const k = cliente(o); k.dato({ a: 'tomados', l: '{"miner":"Ana"}' }); k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(9); assert.deepEqual(k.errores, []); return k }
  // ENTER na ficha, 3 pontos (Critical Eye e Lucky), ENTER, e a resposta do servidor
  const marca = (k, l) => l.forEach(id => k.v('cbMarca')(k.G.CLASSES.EXTRAS.findIndex(e => e.id == id))), responde = k => k.dato({ a: 'elegido', i: k.mandado.filter(d => d.a == 'elige').pop().i })
  const escoge = k => { k.tecla(257); marca(k, k.v('CBUS').extras.length ? [] : ['critical_eye', 'lucky']); k.tecla(257); responde(k) }

  test('REGRESSÃO: entre a carga e o ônibus não se vê o mundo, e quem não tem cena não fica no preto', () => {
    const negro = k => { const n = k.rect.length; if (k.G.CINE.tapa) k.G.cineTapaPinta(k.g); return k.rect.length > n && k.rect[n].slice(0, 4).join() == '0,0,640,360' }, entra = () => { const k = cliente(); k.ev['C.loggedIn'].forEach(f => f({})); assert.equal(k.mandado.pop().a, 'listo'); assert.ok(negro(k)); return k }
    let k = entra(); k.pasa(2); assert.ok(negro(k)); k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); assert.ok(negro(k)); k.pasa(.1); assert.ok(k.G.CINE.activa && !k.G.CINE.tapa)
    for (const a of ['nada', 'espera']) { k = entra(); k.dato({ a }); assert.ok(!negro(k), a) }
    k = entra(); k.pasa(5.1); assert.ok(!negro(k), 'sem resposta não descobre'); k = entra(); k.ev['C.loggedOut'].forEach(f => f({})); assert.ok(!negro(k)); assert.deepEqual(k.errores, [])
    const motor = fs.readFileSync(P + 'startup_scripts/cine_motor.js', 'utf8'); assert.match(motor, /RenderGuiEvent\$Post', event => \{\s+if \(!global\.CINE\.tapa \|\| global\.CINE\.activa\) return/)
  })
  test('abre, anda até o primeiro, mostra a ficha e avança com as teclas', () => {
    const k = listo(); assert.equal(k.G.cbMide().a, 0); assert.ok(k.dichos.has('Deputy') && k.dichos.has('"Off duty. Mostly."')); k.tecla(68); k.pasa(6); assert.equal(k.G.cbMide().a, 1); assert.ok(k.dichos.has('Nurse')); k.tecla(65); k.tecla(65); k.pasa(12); assert.equal(k.G.cbMide().a, 8); assert.deepEqual(k.errores, [])
  })
  test('na ficha nenhum texto fica em cima dos ícones do que a pessoa leva nem sai do papel, nos três idiomas', () => {
    for (const o of ['en_us', 'es_es', 'pt_br']) {
      const k = cliente(o); k.c.__o = []; k.c.__i = []
      vm.runInContext('(() => { const a = cbTxt; cbTxt = function (g, s, f, x, y, tam) { __o.push([String(s), x, y, tam, cineLargo(cTxt(s, f)) * tam / 11, arguments[8]]); return a.apply(null, arguments) } })()', k.c)
      const g = new Proxy(k.g, { get: (q, n) => n == 'renderFakeItem' ? (s, x, y) => k.c.__i.push([x, y]) : q[n] })
      k.dato({ a: 'tomados', l: '{}' }); k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(9)
      for (let n = 0; n < 9; n++) {
        const id = k.G.BUSG.ids[k.G.cbMide().a]; k.c.__o.length = k.c.__i.length = 0; k.rect.length = 0; k.v('cbInterfaz')(g, 491, 276)
        const papel = k.rect.find(r => r[2] - r[0] == 186 && r[3] - r[1] > 100), dentro = k.c.__o.filter(q => q[1] >= papel[0] && q[1] < papel[2] && q[2] > papel[1] && q[2] < 276 - 31)        // mais abaixo estão os botões
        assert.ok(k.c.__i.length > 0, o + ' ' + id + ' sem ícones')
        for (const [s, , y, tam] of dentro) { for (const [, iy] of k.c.__i) assert.ok(y + tam <= iy || y >= iy + 16, o + ' ' + id + ': "' + s + '" em cima dos ícones'); assert.ok(y + tam <= papel[3], o + ' ' + id + ': "' + s + '" sai do papel') }
        k.tecla(68); k.pasa(9)
      }
      assert.deepEqual(k.errores, [])
    }
  })
  test('Larkin de The Last Watch: é montada com os blocos do pack, a luz se apaga onde não chega e ninguém pisa na câmera', () => {
    const k = cliente(), d = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/larkin.json', 'utf8')), L = k.v('cineLuzEn'), [X, Y, Z] = d.dim, B = []
    k.G.cineActor = carrega('startup_scripts/cine_paso.js').c.global.cineActor; assert.equal(d.luz.length, X * Y * Z * 4); assert.ok(d.pal.every(s => /^(minecraft|doomsday_decoration|immersiveengineering|apocalypse|supplementaries|create|tfmg):[a-z0-9_]+(\[[a-z0-9_=,]+\])?$/.test(s)), d.pal.find(s => !/^\w+:/.test(s)))
    for (let i = 0; i < d.b.length; i += 5) { assert.ok(d.b[i] < d.pal.length && d.b[i + 4] < 64); B.push(d.b.slice(i, i + 5)) }
    // a mistura de luz: no centro de uma célula dá a dessa célula, e fora do lote é campo aberto
    const v = (x, y, z, q) => ((d.luz.charCodeAt(((x * Y + y) * Z + z) * 4 + q) - 40) / 63) ** 2; for (const c of [[20, 3, 12], [38, 13, 9], [5, 2, 40]]) L(d, c[0] + .5, c[1] + .5, c[2] + .5).forEach((n, q) => assert.ok(Math.abs(n - v(...c, q)) < 1e-6)); assert.equal(L(d, -3, 2, 5).join(), '1,0,1,1')
    // o refletor está onde nasce a luz, e as filas e a câmera estão livres de coisas na altura do corpo
    const pon = k.v('cineLote'), A = k.v('CINEA'), foco = B.find(b => /floodlight/.test(d.pal[b[0]])), f = pon(foco[1] + .3, foco[2] + .7, foco[3] + .5); assert.ok(Math.hypot(...f.map((n, i) => n - A.LAMPARA[i])) < .3, f.join())
    const alto = B.filter(b => b[2] > 1 && b[2] < 4 && !/grass|fern|bush|sign|cup|bottle/.test(d.pal[b[0]])).map(b => pon(b[1] + .5, 2, b[3] + .5)), F = k.v('cFilas')(); assert.equal(F.length, 48)
    for (const q of F) { assert.ok(!alto.some(a => Math.hypot(a[0] - q[0], a[2] - q[1]) < .6), 'hay algo donde está parado ' + q); const g = q[2] * Math.PI / 180, dx = 2 - q[0], dz = -14 - q[1]; assert.ok((-Math.sin(g) * dx - Math.cos(g) * dz) / Math.hypot(dx, dz) > .98, 'no mira a la torre ' + q) }
    for (let t = 3; t < 32; t += .1) { if (t > 12 && t < 20) continue; const e = k.v('cEstado')(t), cerca = o => Math.hypot(o.p[0] - e.cam[0], o.p[2] - e.cam[2]); assert.equal(e.lote, 'larkin'); e.objetos.forEach(o => assert.ok(cerca(o) > 1.5, t + ' ' + o.p)); assert.ok(!alto.some(a => Math.hypot(a[0] - e.cam[0], a[2] - e.cam[2]) < 1)); if (t > 25) assert.ok(!alto.some(a => Math.hypot(a[0] - e.objetos[0].p[0], a[2] - e.objetos[0].p[2]) < .75), 'camina a través de algo') }
    assert.equal(k.v('cEstado')(14).set, 'panel'); assert.ok(!k.v('cEstado')(14).lote)
  })
  test('Larkin carrega aos poucos, só com as faces que se veem, e um bloco que falta não corta a cena', () => {
    const k = cliente(), D = { dim: [2, 2, 2], pal: ['a:uno', 'minecraft:grass', 'mod:sacado'], b: [0, 0, 0, 0, 2, 1, 1, 0, 0, 0, 2, 1, 0, 1, 63], luz: 'g'.repeat(32) }, v = [], q = (dir, tinte) => ({ getVertices: () => new Array(32).fill(0), isTinted: () => tinte, getTintIndex: () => 0, getDirection: () => ({ ordinal: () => dir }) })
    const b = { vertex(...a) { v.push(a); return b }, color(...a) { v[v.length - 1].cor = a; return b }, uv() { return b }, uv2(...a) { v[v.length - 1].luz = a; return b }, endVertex() {} }; Object.assign(k.v('CineJ'), { Lado: { values: () => [0, 1, 2, 3, 4, 5] }, Reg: { BLOCK: { asLookup: () => 0 } }, Estado: { parseForBlock: (l, s) => { if (s == 'mod:sacado') throw new Error('no existe'); return { blockState: () => s } } } })
    k.cl.getBlockRenderer = () => ({ getBlockModel: s => ({ getQuads: (e, l) => s == 'a:uno' ? (l == null ? [] : [q(l, false)]) : l == null ? [q(2, true)] : [] }) }); const pon = (n, x) => { k.c.__n = x; k.v(n + ' = __n') }; pon('cineLee', () => D); pon('cineBuilder', () => b); pon('cineSube', () => 'malla'); k.v('CINED').fila.length = 0; delete k.v('CINED').malla.prueba
    k.v('cinePideLote')('prueba'); assert.equal(k.v('CINED').malla.prueba, null); let n = 0; while (!k.v('CINED').fila[0]()) assert.ok(++n < 50); assert.equal(k.v('CINED').malla.prueba, 'malla'); assert.equal(v.length, 8, 'una cara del cubo y la mata')
    assert.deepEqual(v[0].cor.slice(0, 3), [1, 1, 1]); assert.ok(v[4].cor[0] < .7 && v[4].cor[0] > .5, 'el pasto va seco'); assert.deepEqual(k.errores, [])
  })
  // o que o pack já tem não se faz de novo
  test('o que o pack já tem sai do modelo do mod, na medida real, e se falta fica a peça própria', () => {
    const k = cliente(), D = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/bus_prestados.json', 'utf8')), real = { canteen: 21, wrench: 30.5, name_tag: 15.9, cup_2: 11.2, clock: 5, knapsack: 45, backpack: 55, wirecoil_copper: 23 }, usa = new Set()
    // um modelo de brinquedo de 4 x 7 x 4 pixels, deslocado, com os números guardados como o jogo guarda
    const B = new DataView(new ArrayBuffer(4)), bits = f => { B.setFloat32(0, f); return B.getInt32(0) }, X = [.1, .35], Y = [.2, .6375], Z = [.1, .35]
    const cara = z => ({ isTinted: () => true, getTintIndex: () => 1, getVertices: () => [[0, 0], [1, 0], [1, 1], [0, 1]].flatMap(([a, b]) => [X[a], Y[b], z].map(bits).concat([-1, bits(.25), bits(.5), 0, 0])) }), modelo = { getQuads: (e, lado) => lado == null ? Z.map(cara) : [] }
    k.cl.getItemRenderer = () => ({ getModel: () => modelo }); k.cl.getItemColors = () => ({ getColor: () => 0x804020 }); k.c.Item.exists = i => i != 'minecraft:clock'; k.v('CineJ').Lado = { values: () => [1, 2, 3, 4, 5, 6] }
    for (const [n, l] of Object.entries(D)) if (n != 'nota') for (const o of l) {
      const e = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/' + n + '.json', 'utf8')), que = o.id.split(':')[1]; usa.add(que); assert.ok(e.v.some((h, i) => i % 8 == 5 && h == o.h), `${n}: el hueso ${o.h} no tiene nada que reemplazar`)
      assert.ok(o.largo * 100 >= real[que] * .9 && o.largo * 100 <= real[que] * (real[que] < 30 ? 1.31 : 1.1), `${o.id}: ${o.largo * 100} cm, y de verdad mide ${real[que]}`)
      const ps = k.v('cineDelPack')(Object.assign({}, o, { caja: undefined })); if (o.id == 'minecraft:clock') { assert.equal(ps, null); continue }
      assert.equal(ps.length, 8); assert.equal(ps[0][5], 0x804020); assert.equal(ps[0][3], .25)
      const sinGiro = k.v('cineDelPack')(Object.assign({}, o, { caja: undefined, giro: [0, 0, 0] })), d = i => { const q = sinGiro.map(p => p[i]); return [Math.max(...q) - Math.min(...q), (Math.max(...q) + Math.min(...q)) / 2] }
      assert.ok(Math.abs(d(1)[0] - o.largo) < 1e-6 && Math.abs(d(0)[0] - o.largo * 4 / 7) < 1e-6, o.id); [0, 1, 2].forEach(i => assert.ok(Math.abs(d(i)[1] - o.c[i]) < 1e-6, o.id))
      const lejos = Math.max(...ps.map(p => Math.hypot(p[0] - o.c[0], p[1] - o.c[1], p[2] - o.c[2]))), antes = Math.max(...sinGiro.map(p => Math.hypot(p[0] - o.c[0], p[1] - o.c[1], p[2] - o.c[2]))); assert.ok(Math.abs(lejos - antes) < 1e-6, 'girar no agranda')
    }
    assert.equal(usa.size, 8); assert.deepEqual(Object.keys(k.v('cbPrestados')('bus_medic')), []); assert.deepEqual(Object.keys(k.v('cbPrestados')('bus_june')), ['21', '22']); assert.deepEqual(k.errores, [])
    k.cl.getItemRenderer = () => { throw new Error('el mod cambió') }; assert.deepEqual(Object.keys(k.v('cbPrestados')('bus_june')), []); assert.equal(k.errores.length, 2)
  })
  test('os nove nos três idiomas e em telas pequenas: sem textos faltando e sem sair da tela', () => {
    for (const l of ['en_us', 'es_es', 'pt_br']) for (const [w, h] of [[640, 360], [480, 270], [427, 240]]) { const k = listo(l); k.W = w; k.H = h; k.tecla(256); for (let i = 0; i < 9; i++) { k.pasa(.3); k.rect.forEach(q => assert.ok(q[0] >= -1 && q[1] >= -1 && q[2] <= w + 1 && q[3] <= h + 1, `${l} ${w}x${h} asiento ${i}: ${q}`)); k.tecla(68) } assert.deepEqual(k.errores, []) }
  })
  test('despertar em Larkin: a câmera do jogo vê o mesmo que a cena, e ninguém de pé tapa June nem Odell', () => {
    for (const e of [1, -1]) for (const g of [-101, 0, 79, 169]) for (const [i, j, fx, fz] of [[15, 14, 26, -5], [12, 16, 12, 32], [24, 12, 17, -3]]) {
      const k = cliente(); k.cl.player.getX = () => 100.5; k.cl.player.getZ = () => -40.5; k.v('CBUS').tarde = false; k.v('CBUS').quieta = true; const D = k.v('CDES'); D.on = true; D.sabe = true; D.real = { x: 100.5, y: 70, z: -40.5, g, e, i, j, fx: fx / Math.hypot(fx, fz), fz: fz / Math.hypot(fx, fz), de: 0, desde: 0 }; D.llego = 1; assert.equal(k.v('cdReal')(), null); D.t0 = 1; k.v('CINEA').debug = 9
      const c = k.v('cdReal')(), E = k.v('cdEstado')(), a = g * Math.PI / 180, f = [-Math.sin(a), Math.cos(a)], d = [-Math.cos(a), -Math.sin(a)], O = D.O, W = q => [100.5 + d[0] * (q[0] - O[0]) - f[0] * (q[2] - O[2]), 70 + q[1] - O[1], -40.5 + d[1] * (q[0] - O[0]) - f[1] * (q[2] - O[2])]
      assert.ok(E.real && !E.cielo && E.niebla == 0 && E.sombras.length > (i == 15 ? 10 : 4)); const w = W(E.cam); [0, 1, 2].forEach(i => assert.ok(Math.abs(w[i] - c[i]) < 1e-5))
      const m = W(E.mira), v = [m[0] - c[0], m[1] - c[1], m[2] - c[2]], n = Math.hypot(...v), y = c[3] * Math.PI / 180, p = c[4] * Math.PI / 180, z = [-Math.sin(y) * Math.cos(p), -Math.sin(p), Math.cos(y) * Math.cos(p)]; [0, 1, 2].forEach(i => assert.ok(Math.abs(v[i] / n - z[i]) < 1e-5, 'la mirada del juego y la de la escena no coinciden'))
      const F = k.v('cdFilas')(); assert.ok(F.length >= (i == 15 ? 18 : 3) && F.length <= 18, F.length); F.forEach(q => assert.ok(Math.hypot(q[0], q[1] + 1.55) > 1 && Math.hypot(q[0] + 1.45, q[1] + 2) > .95 && Math.hypot(q[0], q[1]) > 1, 'alguien de pie encima de June, de Odell o del jugador: ' + q))
      D.real.de = 5; assert.equal(k.v('cdEstado')().objetos.length, 0); D.real = null; const V = k.v('cdEstado')(); assert.ok(!V.real && V.cielo && V.lote == 'larkin' && V.objetos.length == 18); assert.notEqual(k.v('cdFilas')(), F, 'las filas del decorado no son las del mundo'); assert.deepEqual(k.errores, [])
    }
  })
  test('The Tone: não abre tela nem tira o controle, cala o mundo e o devolve, nos três idiomas e escalas', () => {
    for (const l of ['en_us', 'es_es', 'pt_br']) for (const [w, h] of [[960, 540], [640, 360], [480, 270]]) {
      const k = cliente(l); k.W = w; k.H = h; k.dato({ a: 'tono' }); assert.ok(k.G.CINE.tono && !k.G.CINE.activa)
      let callado = 0
      for (let i = 0; i < 170; i++) { k.pasa(.05); k.rect = []; k.letras = []; if (k.G.CINE.tono) k.G.cineTonoPinta({ getGuiGraphics: () => k.g }); callado += k.G.CINE.muda ? 1 : 0; assert.equal(k.cl.screen, null); k.rect.forEach(q => assert.ok(q[0] >= 0 && q[1] >= 0 && q[2] <= w && q[3] <= h, q)); k.letras.forEach(([s, a]) => assert.ok(s.length * 4.6 * a / 11 <= w, s)) }
      assert.ok(!k.G.CINE.tono && !k.G.CINE.muda && callado > 90 && callado < 110, callado); assert.ok(k.suena.some(s => String(s).includes('-pausa'))); assert.equal(k.dichos.size > 3, true); assert.deepEqual(k.errores, [])
    }
  })
  test('REGRESSÃO: quem cuida do painel não tapa a tela (a cabeça de caixas tapava o aviso)', () => {
    const k = cliente(), F = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/figure.json', 'utf8')), piv = {}; k.v('CINEA').textos = []
    F.huesos.forEach(h => { const q = h.padre ? piv[h.padre] : [0, 0, 0]; piv[h.n] = h.pivote.map((x, i) => x + q[i]) })
    for (const t of [13, 16, 19.5]) {
      const e = k.v('cEstado')(t), o = e.objetos.find(q => q.m == 'figure'), a = o.giro * Math.PI / 180, d = e.mira.map((x, i) => x - e.cam[i]), n = Math.hypot(d[0], d[2]), lado = [-d[2] / n, d[0] / n], frente = [d[0] / n, d[2] / n]
      const enX = (x, z) => ((x - e.cam[0]) * lado[0] + (z - e.cam[2]) * lado[1]) / ((x - e.cam[0]) * frente[0] + (z - e.cam[2]) * frente[1]); let max = -9
      F.huesos.filter(h => h.n == 'head' || h.n == 'chest').forEach(h => { for (let i = 0; i < h.v.length; i += 5) { const x = h.v[i] + piv[h.n][0], z = h.v[i + 2] + piv[h.n][2]; max = Math.max(max, enX(o.p[0] + x * Math.cos(a) + z * Math.sin(a), o.p[2] - x * Math.sin(a) + z * Math.cos(a))) } })
      assert.ok(max < enX(-0.398, 0.006), 'en ' + t + ' s tapa el comienzo del texto: ' + max.toFixed(2) + ' contra ' + enX(-0.398, 0.006).toFixed(2))
    }
  })
  test('num PC fraco passa sozinha à versão leve; com a janela atrás ou a 60 quadros, não', () => {
    for (const [fps, atras, da] of [[20, false, 0], [20, true, 1], [60, false, 1]]) { const k = cliente(); k.fps = fps; k.atras = atras; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(13); assert.deepEqual(k.errores, []); assert.equal(k.v('CBUS').calidad, da, fps + ' cuadros, ventana ' + (atras ? 'atrás' : 'al frente')) }
  })
  test('REGRESSÃO: o mundo recém-aberto freia um PC bom e a cena fica na máxima; se chegou a baixar, volta ao andar, uma única vez', () => {
    const abre = fps => { const k = cliente(); k.fps = fps; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); return k }, B = k => k.v('CBUS')
    let k = abre(20); k.pasa(8); k.fps = 70; k.pasa(12); assert.equal(B(k).calidad, 1, 'siete segundos lentos al entrar no alcanzan')
    k = abre(9); k.pasa(6); assert.equal(B(k).calidad, 0, 'con 9 cuadros no espera')
    k.fps = 80; k.pasa(8); assert.equal(B(k).calidad, 0, 'quieto en un asiento no cambia a la vista'); k.tecla(68); k.pasa(4); assert.equal(B(k).calidad, 1, 'al caminar, vuelve')
    k.fps = 20; k.pasa(20); assert.equal(B(k).calidad, 0); k.fps = 80; k.pasa(8); k.tecla(68); k.pasa(4); assert.equal(B(k).calidad, 0, 'la segunda vez se queda'); assert.deepEqual(k.errores, [])
  })
  test('REGRESSÃO: os postes e o poste de luz tapam o que passa atrás (o cervo era desenhado por cima)', () => {
    const s = fs.readFileSync(P + 'assets/kubejs/shaders/core/cine_cabina.fsh', 'utf8'), i = s.indexOf('float tf = 400.0'), f = s.slice(i, s.indexOf('c = sucesos(', i)); assert.ok(f.includes('mod(z, 11.0)') && f.includes('78.0 * float(k)) - Camara.xyz'))
    assert.match(f, /y < 0\.35\) \{ tf = q;/); assert.match(f, /b < tf && [^{]*\{ tf = b;/); assert.match(f, /q < tf && [^{]*\{ tf = q;/)
  })
  test('REGRESSÃO: os vidros se misturam com o que há atrás (tapavam a noite do ônibus)', () => {
    for (const [escena, vidrio, fondo] of [['bus', 'omnibus_vidrio', 'omnibus']]) {
      const k = cliente(), J = k.v('CineJ'), RS = J.RS, visto = { vidrio: [], fondo: [] }; let mezcla = true
      J.RS = new Proxy(function () {}, { get: (_, n) => n == 'enableBlend' ? () => { mezcla = true } : n == 'disableBlend' ? () => { mezcla = false } : RS[n] })
      const m = q => ({ bind() {}, drawWithShader() { visto[q].push(mezcla) } }); k.v('CINED').malla[vidrio] = m('vidrio'); k.v('CINED').modelo[vidrio] = { huesos: [{ n: 'a', padre: null, pivote: [0, 0, 0], vb: m('vidrio') }], anims: {} }; k.v('CINED').malla[fondo] = m('fondo')
      k.dato({ a: 'abre', c: escena, t: 0, max: 10 }); k.pasa(8); assert.deepEqual(k.errores, [])
      assert.ok(visto.vidrio.length > 10 && visto.vidrio.every(Boolean), escena + ': el vidrio sale opaco'); assert.ok(visto.fondo.length > 10 && !visto.fondo.some(Boolean), escena + ': el decorado sale transparente')
    }
  })
  test('REGRESSÃO: os nove mostram o que levam mesmo sem classes.js, igual aos dados deles e sem buracos', () => {
    const k = listo(), g = {}; k.faltan = ['kubejs:crowbar']
    try { vm.runInNewContext(fs.readFileSync('pack/kubejs/startup_scripts/classes.js', 'utf8'), { global: g, Math, StartupEvents: { registry() {} } }) } catch (e) {}      // corta en los eventos de Forge, con las listas ya cargadas
    const D = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/bus_personajes.json', 'utf8')); let comunes = 0
    k.v('CBUS').items = {}
    D.forEach((p, i) => {
      const c = g.CLASSES.classe(p.id); if (c) { comunes++; assert.deepEqual(p.kit, JSON.parse(JSON.stringify(c.kit)), p.id) }
      k.v('cbIr')(k.v('BUSG').ids.indexOf(p.id), k.v('cbReloj')()); k.pasa(9); k.items = []; k.pasa(.05)
      const x = k.items.map(q => q[1]); assert.ok(x.length >= 3, p.id + ' no muestra lo que lleva'); assert.ok(!k.items.some(q => q[0] == 'kubejs:crowbar')); x.forEach((v, n) => assert.equal(v - x[0], 20 * n, p.id + ' deja un hueco'))
    })
    assert.equal(comunes, 5); assert.deepEqual(k.errores, [])
  })
  test('REGRESSÃO: em 1080p a letra menor mede o mesmo nas três escalas de interface, e dá para ler', () => {
    for (const n of [2, 3, 4]) {
      const k = listo(); k.W = 1920 / n; k.H = 1080 / n; k.letras = []; k.pasa(.1)
      const m = Math.min(...k.letras.map(q => q[1] * n)); assert.ok(k.letras.length > 8 && m >= 31, 'escala ' + n + ': ' + m.toFixed(1) + ' px')
      k.G.CINE.activa = false; const s = cliente(); s.W = k.W; s.H = k.H; s.v('CBUS').pro = true; s.v('CDES').on = true; s.v('CDES').t0 = 1; s.v('CINEA').c = { nome: 'x' }
      s.v('cLetras')(s.g, 9, { peso: 1 }, [['cine.seventh_night.five_thirty.june_1', 'voz', 8, 11.5], ['cine.seventh_night.five_thirty.s_water', 'sonido', 8, 11]]); const v = Math.max(...s.letras.map(q => q[1] * n)); assert.ok(v >= 60, 'voz ' + v)
    }
  })
  test('REGRESSÃO: ao começar a acordar entra luz antes do primeiro segundo e meio', () => { const k = cliente(), O = t => k.v('cdClave')(k.v('CDES').OJOS, t)[0]; assert.ok(O(.4) > .1 && O(1) > .4 && O(3.6) > .99, [O(.4), O(1), O(3.6)].join()) })
  test('REGRESSÃO: o ônibus é visto de mais longe: os da frente entram inteiros ao começar, e também quem se olha', () => {
    const k = cliente(), E = k.G.busEstado, B = k.v('BUSG')
    // borda: de 0 (centro) a 1 (borda do quadro) contando meio corpo; alto: quanto do quadro ocupa a cabeça
    const mide = (e, i, medio) => { const q = e.gente[i], x = q.p[0] - e.cam[0], z = q.p[2] - e.cam[2], g = Math.atan2(e.mira[0] - e.cam[0], e.mira[2] - e.cam[2]), h = Math.atan(Math.tan(e.fov * Math.PI / 360) * 16 / 9), d = Math.hypot(x, z); return { borde: (Math.abs(Math.atan2(x, z) - g) + Math.atan(medio / d)) / h, alto: .5 / d / (2 * Math.tan(e.fov * Math.PI / 360)) } }
    for (let s = 0; s < 2.6; s += .2) { const e = E({ t: s, de: -1, a: -1, t0: 0, gestos: {}, aire: 1 }); [0, 1].forEach(i => { const m = mide(e, i, .25); assert.ok(m.borde < .97, 'entrada, ' + i + ': ' + m.borde.toFixed(2)) }) }
    for (let i = 0; i < 9; i++) { const m = mide(E({ t: 9, de: i, a: i, t0: 0, gestos: {}, aire: 1 }), i, .38); assert.ok(m.borde < 1 && m.alto < (i ? .34 : .37) && m.alto > .24, B.ids[i] + JSON.stringify(m)) }
    // ao andar passa por cima dos rostos e olha para o fundo
    for (let i = 0; i < 8; i++) { const d = k.G.busDura(i, i + 1), e = E({ t: 30 + d / 2, de: i, a: i + 1, t0: 30, gestos: {}, aire: 1 }); assert.ok(e.cam[1] > 1.8 && Math.abs(e.mira[0] - e.cam[0]) < .12, B.ids[i] + ' ' + e.cam[1]) }
  })
  test('REGRESSÃO: com a tela de classes já aberta, o ônibus começa igual e não é cortado', () => {
    const k = cliente(); k.cl.screen = { getClass: () => ({ getName: () => 'com.lowdragmc.lowdraglib.gui.modular.ModularUIGuiContainer' }) }; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(9)
    assert.equal(k.G.CINE.activa, true); assert.ok(!k.mandado.some(d => d.a == 'fim')); assert.equal(k.cl.screen, k.G.CINE.tela); assert.deepEqual(k.errores, [])
  })
  test('avisa quem já o escolheu', () => { const k = listo(); k.v('cbIr')(2, k.v('cbReloj')()); k.pasa(6); assert.ok([...k.dichos].some(x => /Already chosen by Ana/.test(x))) })
  test('escolher manda o pedido uma vez só, termina sozinha e devolve a tela', () => {
    const k = listo(); escoge(k); k.tecla(257); responde(k); k.pasa(12); assert.equal(k.G.CINE.activa, true); k.pasa(73); assert.deepEqual(k.mandado.filter(d => d.a == 'elige').map(d => d.i), ['marksman']); assert.equal(k.mandado.filter(d => d.a == 'fim').length, 1); assert.equal(k.G.CINE.activa, false); assert.equal(k.cl.screen, null); assert.deepEqual(k.errores, [])
  })
  test('a classe está escrita na ficha, e com os quatro sem classe o botão não faz nada', () => {
    const k = listo(); assert.ok(k.dichos.has('Class: Marksman')); k.tecla(65); k.pasa(6); k.tecla(65); k.pasa(6); assert.equal(k.G.cbMide().a, 7); assert.ok(k.dichos.has('Not available yet')); k.tecla(257); k.pasa(1)
    assert.equal(k.G.cbMide().panel, false); assert.equal(k.G.cbMide().elige, null); assert.ok(!k.mandado.some(d => d.a == 'elige')); k.tecla(68); k.pasa(8); k.tecla(68); k.pasa(14); assert.equal(k.G.cbMide().a, 0); escoge(k); k.pasa(1); assert.deepEqual(k.mandado.filter(d => d.a == 'elige').map(d => d.i), ['marksman'])
  })
  // ---------- os 3 pontos, dentro do ônibus ----------
  test('escolhida a pessoa, os 15 extras aparecem com o aspecto da passagem, e só desce com os 3 pontos gastos e a resposta do servidor', () => {
    const k = listo(); k.tecla(257); k.pasa(1); assert.equal(k.G.cbMide().panel, true); for (const x of k.G.CLASSES.EXTRAS) assert.ok(k.dichos.has(x.nome), x.nome); assert.ok(k.dichos.has('Points left: 3 of 3') && k.dichos.has('What are you good at?'))
    k.tecla(257); assert.ok(!k.mandado.some(d => d.a == 'elige'), 'com pontos sobrando não pede'); k.tecla(32); assert.deepEqual([...k.G.cbMide().extras], ['critical_eye']); k.tecla(68); k.tecla(32); assert.equal(k.G.cbMide().extras.length, 1, 'não há 2 pontos')
    k.tecla(83); k.tecla(32); assert.deepEqual([...k.G.cbMide().extras], ['critical_eye', 'lucky']); k.tecla(257); k.pasa(1); assert.deepEqual(k.mandado.filter(d => d.a == 'elige').map(d => [d.i, d.x]), [['marksman', 'critical_eye,lucky']]); assert.equal(k.G.cbMide().elige, null, 'espera a resposta')
    k.pasa(7); assert.equal(k.mandado.filter(d => d.a == 'elige').length, 3, 'sem resposta, repete'); responde(k); k.pasa(1); assert.ok(k.G.cbMide().elige); assert.equal(k.G.cbMide().panel, false); k.pasa(4); assert.equal(k.mandado.filter(d => d.a == 'elige').length, 3); assert.deepEqual(k.errores, [])
  })
  test('ESC nos extras volta aos assentos sem perder o que marcou; e se o servidor recusa, diz por quê e deixa corrigir', () => {
    const k = listo(); k.tecla(257); marca(k, ['lucky']); k.tecla(256); assert.equal(k.G.cbMide().panel, false); assert.equal(k.G.CINE.activa, true); k.tecla(68); k.pasa(6); k.tecla(257); assert.deepEqual([...k.G.cbMide().extras], ['lucky']); marca(k, ['lucky', 'evasive', 'camel']); k.tecla(257); assert.equal(k.mandado.pop().i, 'medic')
    k.dato({ a: 'elegido', no: 'Spend all 3 points first.' }); k.pasa(1); assert.ok(k.dichos.has('Spend all 3 points first.')); assert.equal(k.G.cbMide().elige, null); k.tecla(257); assert.equal(k.mandado.pop().i, 'medic'); assert.deepEqual(k.errores, [])
  })
  test('ESC salta a viagem e fica nos assentos; outra vez abre o menu do jogo, e ao voltar segue no mesmo lugar', () => {
    const k = cliente(); k.dato({ a: 'tomados', l: '{}', m: 'novo' }); k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(1); k.tecla(256); k.pasa(1); assert.equal(k.G.cbMide().a, 0); assert.ok(k.dichos.has('Class: Marksman')); assert.equal(k.G.CINE.activa, true)
    k.tecla(68); k.pasa(.2); assert.equal(k.G.cbMide().a, 1); assert.ok(k.dichos.has('ESC  Game menu')); k.tecla(256); assert.equal(k.G.CINE.activa, false); assert.ok(k.cl.screen != null); assert.equal(k.mandado.pop().modo, 'corta')
    k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(30); assert.equal(k.G.CINE.activa, false, 'o menu manda'); k.cl.screen = null; k.pasa(1); assert.equal(k.G.CINE.activa, true); assert.equal(k.G.cbMide().a, 1); assert.deepEqual(k.errores, [])
  })
  test('quem vem de um mundo antigo escolhe e volta para onde estava: sem prólogo e sem pedir Larkin; quem só olha não gasta nada', () => {
    let k = cliente(); k.dato({ a: 'tomados', l: '{}', m: 'viejo' }); k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(9); escoge(k); k.dato({ a: 'tomados', l: '{"marksman":"x"}' }); k.pasa(12); assert.equal(k.G.CINE.activa, false); assert.ok(!k.mandado.some(d => d.a == 'baja')); assert.equal(k.mandado.pop().a, 'fim'); assert.ok(![...k.dichos].some(x => x[0] == '>')); assert.deepEqual(k.errores, [])
    k = cliente(); k.dato({ a: 'tomados', l: '{}', m: 'ver' }); k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(9); k.tecla(257); k.pasa(1); assert.ok(k.G.cbMide().elige && !k.G.cbMide().panel); assert.ok(!k.mandado.some(d => d.a == 'elige'))
  })
  // ---------- o Retraining Manual: a mesma passagem, sem a viagem ----------
  // classes.js de verdade ao lado do ônibus. d: o que o servidor manda ao usar o manual
  const conManual = (idioma, d) => {
    const k = cliente(idioma), t = k.c, n = []; k.blits = []; const g0 = k.g; k.g = new Proxy(g0, { get: (o, q) => q == 'blit' ? (...a) => k.blits.push(a) : o[q] }); Object.assign(k.G, { CLS_CLI: { classe: '', extras: [], comprados: 0 }, CLASSES_GUI: { UI: 'x' } }); t.LDLibUI = { block() {} }; t.__n = n
    vm.runInContext('(function () { var NetworkEvents = { dataReceived: (c, f) => __n.push(f) }, ClientEvents = { loggedIn() {}, loggedOut() {} }\n' + fs.readFileSync(P + 'client_scripts/classes.js', 'utf8') + '\n})()', t)
    k.clase = o => n.forEach(f => f({ data: { getString: q => String(o[q] === undefined ? '' : o[q]), getInt: q => o[q] || 0, contains: q => o[q] !== undefined } }))
    k.usa = o => { k.clase(Object.assign({ a: 'escolher', classe: 'miner', extras: 'critical_eye,lucky', comprados: 2 }, o)); k.pasa(.2) }
    k.pide = () => k.mandado.filter(q => q.a == 'escolher'); k.usa(d); return k
  }
  test('REGRESSÃO: o Retraining Manual abre a passagem do ônibus, na sua classe e com os seus extras; nunca a tela antiga', () => {
    const k = conManual(); assert.equal(k.G.CINE.activa, true, 'abriu outra tela'); assert.equal(k.v('CINEA').c.nome, 'boleto'); k.pasa(.1); assert.equal(k.cl.screen, k.G.CINE.tela)
    for (const x of ['Class: Miner', 'Retraining', 'ESC  Cancel', 'Retraining gives no items', 'Choose']) assert.ok(k.dichos.has(x), x); for (const x of ['CARRIES', 'Skip the ride', 'Who were you before?']) assert.ok(!k.dichos.has(x), x)
    assert.equal(k.items.length, 0, 'não dá itens, não os mostra'); assert.ok(!k.suena.includes('-pausa'), 'o mundo não se cala'); assert.deepEqual([...k.G.cbMide().extras], ['critical_eye', 'lucky']); assert.deepEqual(k.errores, [])
    const js = fs.readFileSync(P + 'client_scripts/classes.js', 'utf8'); assert.ok(!/setScreen\(CC|ModularUIGuiContainer|ccPasso|ccAbreEscolha/.test(js), 'a tela antiga voltou'); for (const n of [1, 2]) assert.ok(!fs.existsSync(P + 'assets/kubejs/textures/gui/classes_fundo_' + n + '.png'))
  })
  test('manual: só passa pelas cinco classes, voltam os pontos comprados, não obriga a gastá-los e pede uma vez só', () => {
    const k = conManual(), vistos = []; for (let i = 0; i < 5; i++) { vistos.push(k.v('BUSG').ids[k.G.cbMide().a]); k.tecla(68); k.pasa(.1) } assert.deepEqual([...vistos].sort(), ['athlete', 'marksman', 'medic', 'miner', 'scavenger']); assert.equal(k.G.cbMide().a, k.v('BUSG').ids.indexOf('miner')); k.tecla(65); k.pasa(.1); assert.ok(k.v('cbPuede')(k.v('BUSG').ids[k.G.cbMide().a]))
    while (k.v('BUSG').ids[k.G.cbMide().a] != 'medic') { k.tecla(68); k.pasa(.1) }
    k.tecla(257); k.pasa(.1); assert.ok(k.dichos.has('Points left: 2 of 5') && k.dichos.has('Confirm') && k.dichos.has('Uses 1 Retraining Manual. You can retrain again after 3 in-game days.')); assert.equal(k.pide().length, 0)
    marca(k, ['lucky']); k.tecla(257); k.tecla(257); k.pasa(1); assert.deepEqual(k.pide().map(q => [q.classe, q.extras]), [['medic', 'critical_eye']]); assert.equal(k.G.CINE.activa, true, 'espera a resposta')
    k.clase({ a: 'erro', texto: 'You need a Retraining Manual.', classe: 'miner', extras: 'critical_eye,lucky' }); k.pasa(.1); assert.equal(k.G.CINE.activa, true); assert.ok(k.dichos.has('You need a Retraining Manual.')); k.tecla(257); assert.equal(k.pide().length, 2)
    k.clase({ a: 'feito', classe: 'medic', extras: 'critical_eye', comprados: 2 }); k.pasa(.1); assert.equal(k.G.CINE.activa, false); assert.equal(k.cl.screen, null); assert.ok(!k.mandado.some(q => q.a == 'fim' || q.a == 'elige' || q.a == 'abriu')); assert.deepEqual(k.errores, [])
  })
  test('manual: ESC cancela sem pedir nada; e se começa uma cena de verdade, a passagem sai e a cena não se perde', () => {
    let k = conManual(); k.tecla(257); marca(k, ['lucky']); k.tecla(256); assert.equal(k.G.CINE.activa, true); assert.equal(k.G.cbMide().panel, false); k.tecla(256); k.pasa(1); assert.equal(k.G.CINE.activa, false); assert.equal(k.cl.screen, null); assert.deepEqual(k.mandado, [])
    k.usa(); assert.deepEqual([...k.G.cbMide().extras], ['critical_eye', 'lucky'], 'o que marcou e cancelou não fica'); k.dato({ a: 'tomados', l: '{}', m: 'ver' }); k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(.3); assert.equal(k.v('CINEA').c.nome, 'bus'); assert.equal(k.G.CINE.activa, true); assert.ok(!k.mandado.some(q => q.a == 'fim')); assert.deepEqual(k.errores, [])
    k = conManual('en_us', { classe: '' }); assert.equal(k.G.CINE.activa, false, 'sem classe só no ônibus')
    // com o ônibus aberto o manual não o corta
    k = conManual('en_us', { a: 'estado' }); k.dato({ a: 'tomados', l: '{}', m: 'novo' }); k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(9); k.usa(); assert.equal(k.v('CINEA').c.nome, 'bus')
  })
  test('manual: nos três idiomas e em todas as escalas a passagem, a foto e o painel cabem na tela', () => {
    for (const l of ['en_us', 'es_es', 'pt_br']) for (const [w, h] of [[1920, 1080], [960, 540], [640, 360], [480, 270], [427, 240]]) {
      const k = conManual(l), cabe = q => { k.letras = []; k.blits = []; k.pasa(.05); k.v('cPinta')(k.g); k.rect.forEach(r => assert.ok(r[0] >= -1 && r[1] >= -1 && r[2] <= w + 1 && r[3] <= h + 1, [l, w, q, r].join(' '))) }; k.W = w; k.H = h
      for (let i = 0; i < 5; i++) { cabe('ficha ' + i); assert.equal(k.blits.length, 1); const b = k.blits[0], z = k.v('CBUS').z; assert.ok(b[1] > 0 && b[2] > 0 && (b[1] + b[3]) * z < w && (b[2] + b[4]) * z < h && b[3] >= 100 && b[5] + b[7] <= 480 && b[6] + b[8] <= 270, b.join()); k.tecla(68) }
      k.tecla(257); cabe('extras'); assert.deepEqual(k.errores, [])
    }
  })
  test('nos três idiomas e nas quatro escalas o painel de extras cabe na tela, com letra legível', () => {
    for (const l of ['en_us', 'es_es', 'pt_br']) for (const [w, h] of [[1920, 1080], [960, 540], [640, 360], [480, 270], [427, 240]]) {
      const k = listo(l); k.W = w; k.H = h; k.tecla(257)
      k.G.CLASSES.EXTRAS.forEach((x, i) => { k.v('CBUS').foco = i; k.letras = []; k.pasa(.05); k.rect.forEach(q => assert.ok(q[0] >= -1 && q[1] >= -1 && q[2] <= w + 1 && q[3] <= h + 1, l + ' ' + w + ' ' + q)); const z = k.v('CBUS').z; k.v('CBUS').zonas.forEach(q => assert.ok(q.x >= 0 && (q.x + q.w) * z <= w && (q.y + q.h) * z <= h))
        const L = k.letras.map(q => q[0]), d = k.G.TS(x.texto); assert.ok(k.v('cbParte')(d, 'texto', 10, 380).length <= 2, l + ' ' + d); assert.ok(L.includes(k.G.TS(x.nome))); assert.ok(k.G.TS(x.nome).length * 4.6 * 9.4 / 11 < 122 - 25, l + ' ' + x.nome) })
      assert.deepEqual(k.errores, [])
    }
  })
  test('REGRESSÃO: se a cena falha, o ônibus aparece parado, com a imagem do assento; nunca outra tela', () => {
    const quieto = k => { const v = []; const g = new Proxy(k.g, { get: (o, n) => n == 'blit' ? (...a) => v.push(String(a[0])) : o[n] }); k.v('cPinta')(g); return v }
    // sem shaders
    let k = cliente(); k.G.CINE.cabina = null; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(1); assert.equal(quieto(k).length, 1); assert.deepEqual(k.errores, [])
    // não termina de carregar
    k = cliente(); k.G.cineCarga = () => false; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(20); assert.equal(k.v('CINEA').min, false); k.pasa(12); assert.equal(k.v('CINEA').min, true); assert.equal(quieto(k).length, 1); assert.ok(k.dichos.has('Class: Marksman')); escoge(k); k.pasa(2); assert.ok(k.G.cbMide().pro >= 0)
    // um arquivo quebrado na carga não deixa a tela presa
    k = cliente(); const pide = k.v('CINE_OMNIBUS').carga; k.v('CINE_OMNIBUS').carga = () => { pide(); k.v('CINED').fila.unshift(() => { throw new Error('roto') }) }; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(9); assert.equal(k.errores.length, 1); assert.equal(k.G.cbMide().a, 0)
    // erro ao abrir: avisa ao servidor e a próxima já é a parada
    k = cliente(); const abre = k.v('CINE_OMNIBUS').carga; k.v('CINE_OMNIBUS').carga = () => { throw new Error('roto') }; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(.05); assert.equal(k.mandado.pop().modo, 'error'); assert.equal(k.G.CINE.activa, false)
    k.v('CINE_OMNIBUS').carga = abre; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(1); assert.equal(k.G.CINE.activa, true); assert.equal(k.v('CINEA').min, true); assert.equal(quieto(k).length, 1)
    for (let i = 0; i < 9; i++) { const b = fs.readFileSync(P + 'assets/kubejs/textures/cine/omnibus_quieto_' + i + '.png'); assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [480, 270]) }
  })
  test('ESC não tira ninguém sem escolher', () => { const k = listo(); k.tecla(256); k.pasa(2); assert.equal(k.G.CINE.activa, true); assert.equal(k.G.cbMide().quieta, true) })
  test('sem a placa ou sem shader dá para escolher igual', () => { const k = cliente(); k.G.CINE.cabina = null; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(2); assert.ok(k.dichos.has('Deputy')); escoge(k); k.pasa(78); assert.equal(k.G.CINE.activa, false); assert.deepEqual(k.errores, []) })
  // ---------- o prólogo diante do painel ----------
  const atePrologo = k => { let i = 0; while (!k.v('CPRO').t0 && i++ < 400) k.pasa(.05); assert.ok(i < 400) }, FT = n => JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/' + n + '_textos.json', 'utf8')), LG = l => JSON.parse(fs.readFileSync(P + 'assets/apocalypse_cine/lang/' + l + '.json', 'utf8'))
  const semPlaca = l => { const k = cliente(l); k.G.CINE.cabina = null; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(2); return k }
  test('o prólogo segue o ônibus sem mostrar o mundo: nome do jogador e todos os textos, com o painel e sem ele', () => {
    for (const l of ['en_us', 'es_es', 'pt_br']) for (const min of [false, true]) { const k = min ? semPlaca(l) : listo(l), L = LG(l); escoge(k); atePrologo(k); let painel = 0
      while (k.G.cbMide().des < 0 && k.G.CINE.activa) { k.pasa(.25); if (k.G.cbMide().des >= 0) break; const e = k.v('cpVe')() ? k.v('cpEstado')() : null; if (e && e.fundido > 0) { painel++; e.textos.forEach(q => k.dichos.add(q.c.s)) } else assert.deepEqual([...k.rect[0]].slice(0, 5), [0, 0, 640, 360, -16777216]) }
      assert.ok(min ? painel == 0 : painel > 70, l + ' ' + painel); const d = [...k.dichos].join('|')
      for (const [c, tipo, a, b] of FT('thursday')) { const x = L[c].replace('%s', 'Jogador_1234567'); if (tipo == 'negro' || tipo == 'luz') assert.ok(x.split(': ').every(q => d.includes(q)), l + ' ' + c); else assert.ok(d.includes(L[c].replace('%s', '').split(': ').pop().split(' ')[0]), l + ' ' + c); if (tipo != 'saltar') assert.ok(L[c].length / (b - a) <= 17, l + ' ' + c) }
      k.pasa(2); assert.ok(k.G.cbMide().des > 0, 'sigue el despertar'); k.pasa(37); assert.equal(k.G.CINE.activa, false); assert.deepEqual(k.errores, []) }
  })
  test('REGRESSÃO: no prólogo nunca passam 3 segundos sem algo que se mova ou se leia, com as legendas do jogo desligadas (parecia travado)', () => {
    for (const min of [false, true]) { const k = min ? semPlaca() : listo(); k.legendas = false; escoge(k); k.pasa(7); let ant = '', ult = k.ahora, t0 = k.ahora, pior = 0
      while (k.G.cbMide().des < 0 && k.G.CINE.activa) { k.letras.length = 0; k.pasa(.05); if (!k.v('CPRO').t0) { ult = t0 = k.ahora; continue }
        const e = k.v("typeof cpVe == 'function' && cpVe()") ? k.v('cpEstado')() : null, ve = e && e.fundido > .1, now = [k.letras.map(q => q[0]).filter(x => !/SPACE/.test(x)).join('|'), k.rect.slice(1).filter(q => q[3] < 340).map(q => q[4]).join(), ve ? e.textos.map(q => q.c.s).join('|') + e.cam.map(n => n.toFixed(3)) : ''].join('#')
        if (now != ant) { pior = Math.max(pior, k.ahora - ult); ult = k.ahora; ant = now } else pior = Math.max(pior, k.ahora - ult) }
      assert.ok(pior <= 3050, (min ? 'mínima' : 'com painel') + ': ' + pior / 1000 + ' s sem nada'); assert.ok(k.ahora - t0 < 26000, 'dura ' + (k.ahora - t0) / 1000); assert.deepEqual(k.errores, []) }
  })
  test('o que se ouve no prólogo também está escrito, mesmo com as legendas do jogo desligadas; nas outras cenas manda a opção', () => {
    const k = listo(), L = LG('en_us'); k.legendas = false; escoge(k); atePrologo(k); k.pasa(24); for (const q of FT('thursday')) if (q[1] == 'sonido') assert.ok(k.dichos.has(L[q[0]]), q[0]); k.pasa(35); assert.ok(!k.dichos.has(L['cine.seventh_night.five_thirty.s_bird']))
  })
  test('se ainda falta carregar, o prólogo espera com o painel à vista, e não mais de 12 segundos', () => {
    for (const falta of [4, 60]) { const k = listo(); k.c.__s = []; k.v('{ const o = cbToca; cbToca = (a, b, c) => { __s.push(a); o(a, b, c) } }'); escoge(k); atePrologo(k); const F = k.v('CINED'), fila = F.fila; F.fila = { length: 1, forEach() {}, push(x) { fila.push(x) }, shift: () => fila.shift() }; const lee = k.G.cineCarga; k.G.cineCarga = () => false
      k.pasa(19.6); let n = 0, blk = new Set(); while (!k.v('CPRO').sigue && n < 400) { n++; k.pasa(.05); const e = k.v('cpEstado')(); assert.ok(e.fundido > .99); blk.add(e.textos.map(q => q.c.s).join()); if (n == falta * 20) F.fila = [] }
      assert.ok(Math.abs(n / 20 - Math.min(falta, 11.8)) < .4, falta + ': ' + n / 20); assert.ok(blk.size >= 2, 'o cursor pisca'); assert.equal(k.c.__s.filter(x => x == 'thursday_2').length, 1); F.fila = fila; k.G.cineCarga = lee }
  })
  test('o que está escrito cabe na tela do painel em qualquer idioma, com o nome mais comprido e em telas largas ou quadradas', () => {
    for (const l of ['en_us', 'es_es', 'pt_br']) for (const [w, h] of [[1920, 1080], [1024, 768], [2560, 1080]]) { const k = listo(l), rt = k.cl.getMainRenderTarget(); k.cl.getMainRenderTarget = () => ({ ...rt, width: w, height: h }); k.cl.player.getGameProfile = () => ({ getName: () => 'WWWWWWWWWWWWWWWW' }); escoge(k); atePrologo(k)
      const C = k.v('CPRO'); C.t0 = k.v('cTempo')() - 19.3; const e = k.v('cpEstado')(), larg = Math.max(...e.textos.map(q => k.v('cineLargo')(q.c) * q.esc)), fundo = Math.max(...e.textos.map(q => (q.y + 9) * q.esc)); assert.ok(larg <= .505 && fundo <= .25, [l, w, larg, fundo].join())
      for (const p of [C.TELA, C.LUZ, [C.TELA[0] + larg, C.TELA[1] - fundo, C.TELA[2]]]) { const q = k.v('cpEn')(e, p, w, h); assert.ok(q[0] > 0 && q[0] < w && q[1] > 0 && q[1] < h, [l, w, h, p, q].join(' ')) } }
  })
  test('um ano antes o painel não tem o papel com as semanas nem o microfone da June, e não falta mais nada', () => {
    const v = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/panel.json', 'utf8')).v, k = cliente(), o = k.v('cpSin')(v), B = k.v('CPRO_FORA'), caras = q => { const r = []; for (let i = 0; i < q.length; i += 32) r.push([0, 8, 16, 24].map(j => q.slice(i + j, i + j + 3))); return r }
    const dentro = c => B.some(b => c.every(p => p.every((n, i) => n >= b[i] && n <= b[i + 3]))), a = caras(v), d = caras(o); assert.equal(d.filter(dentro).length, 0); assert.equal(d.length, a.filter(c => !dentro(c)).length); assert.ok(a.length > d.length && a.length - d.length < 40, a.length + ' -> ' + d.length)
  })
  test('REGRESSÃO: durante a cena não aparece nenhum aviso de conquista; saem depois, com o jogo de volta', () => {
    const k = listo(); assert.deepEqual(k.toasts, ['-'], 'o que já estava à vista sai'); k.G.CINE.avisos.push('conquista'); escoge(k); k.pasa(20); assert.deepEqual(k.toasts, ['-']); while (k.G.CINE.activa) k.pasa(.05); k.pasa(1); assert.deepEqual(k.toasts, ['-'], 'cedo demais'); k.pasa(1); assert.deepEqual(k.toasts, ['-', 'conquista']); assert.equal(k.G.CINE.avisos.length, 0); assert.deepEqual(k.errores, [])
    // no motor o aviso é cancelado e guardado só enquanto há cena
    const ev = {}, m = carrega('startup_scripts/cine_motor.js', { global: {}, Platform: { isClientEnvironment: () => true }, ForgeEvents: { onEvent: (n, f) => { ev[n] = f } }, Java: { loadClass: () => new Proxy(function () {}, { get: () => () => ({}) }) }, ForgeModEvents: { onEvent() {} } }).c.global, toca = () => { const e = { c: false, setCanceled(v) { this.c = v }, getToast: () => 'x' }; ev['net.minecraftforge.client.event.ToastAddEvent'](e); return e.c }
    assert.equal(toca(), false); assert.equal(m.CINE.avisos.length, 0); m.CINE.activa = true; assert.equal(toca(), true); assert.deepEqual([...m.CINE.avisos], ['x'])
  })
  test('o prólogo se pula segurando ESPAÇO, e não com um toque', () => { const k = listo(); escoge(k); k.pasa(10); k.tecla(32); k.pasa(3); assert.equal(k.G.CINE.activa, true); k.G.cineTecla(32, true); k.pasa(4); assert.ok(k.G.cbMide().des > 0, 'quien lo salta también despierta'); assert.equal(k.G.CINE.activa, true, 'la misma pulsación no salta las dos cosas')
    k.G.cineTecla(32, true); k.pasa(3); assert.equal(k.G.CINE.activa, true); k.G.cineTecla(32, false); k.G.cineTecla(32, true); k.pasa(4); assert.equal(k.G.CINE.activa, false); assert.equal(k.mandado.filter(d => d.a == 'elige').length, 1); assert.deepEqual(k.errores, []) })
  test('quem chega tarde: a água e as palavras são do Odell, June não está, e a imagem não salta', () => {
    for (const tarde of [false, true]) {
      const k = cliente(), quien = new Set(); k.dato({ a: 'abre', c: 'bus', t: 0, max: 10, v: tarde ? 'tarde' : '' }); k.pasa(9); escoge(k); k.pasa(9.5); k.G.cineTecla(32, true); k.pasa(2); k.G.cineTecla(32, false); let ant = null
      for (const n of ['june', 'odell']) k.v('CINED').malla['bus_' + n] = { bind() {}, close() {}, drawWithShader() { quien.add(n) } }
      for (let i = 0; i < 640 && k.G.CINE.activa && k.v('CDES').on; i++) { k.pasa(.05); if (!k.v('CDES').on) break; const e = k.v('cdEstado')(); if (ant) assert.ok(Math.hypot(...e.mira.map((q, n) => q - ant[n])) < .25, 'salta en ' + i); ant = e.mira }
      const d = [...k.dichos].join('|'); assert.deepEqual(k.errores, []); assert.deepEqual([...quien].sort(), tarde ? ['odell'] : ['june', 'odell'])
      assert.equal(/JUNE: Slow|Slow\. Start/.test(d), true, d); assert.equal(/JUNE/.test(d), !tarde, d)
    }
  })
  test('The Roster: só texto, com o nome de quem joga, nos três idiomas e escalas; nada se sobrepõe nem sai da tela, e dá para pular', () => {
    for (const l of ['en_us', 'es_es', 'pt_br']) for (const [W, H] of [[960, 540], [640, 360], [480, 270], [512, 384]]) {
      const k = cliente(l), T = JSON.parse(fs.readFileSync(P + 'assets/apocalypse_cine/lang/' + l + '.json', 'utf8')); k.W = W; k.H = H; k.dato({ a: 'abre', c: 'roster', t: 0, max: 10 }); k.pasa(1); assert.equal(k.v('CINEA').min, true)
      const puso = [], orig = k.v('cLinha'); k.c.__puso = puso; vm.runInContext('cLinha = (g, c, x, y, e, cor, centro) => { const w = cineLargo(c) * e; __puso.push([c.s, centro ? x - w / 2 : x, y, w, 9 * e]) }', k.c)
      for (let t = 1; t < 15.5; t += .5) { k.pasa(.45); puso.length = 0; k.pasa(.05); for (const q of puso) assert.ok(q[1] >= 0 && q[2] >= 0 && q[1] + q[3] <= W && q[2] + q[4] <= H, [l, W, t, q].join())
        const v = puso.filter(q => q[0].trim() != ''); for (let i = 0; i < v.length; i++) for (let j = 0; j < i; j++) { const [, x, y, w, h] = v[i], [, X, Y, w2, h2] = v[j]; assert.ok(x + w <= X + .5 || X + w2 <= x + .5 || y + h * .8 <= Y + .5 || Y + h2 * .8 <= y + .5, [l, W, t, 'se pisan', v[i], v[j]].join(' | ')) } }
      const todo = puso.map(q => q[0]).join(' '); assert.ok(todo.includes('Jogador_1234567') && todo.includes('23:41') && todo.includes(T['cine.seventh_night.roster.bearers']), todo); assert.equal(puso.filter(q => q[0] == '--').length, 1)
      k.pasa(2); assert.equal(k.G.CINE.activa, false); assert.deepEqual(k.errores, []); assert.equal(k.mandado.filter(d => d.a == 'fim')[0].modo, 'vista'); assert.equal(k.suena.filter(x => String(x)[0] != '-').length, 1)
    }
    const k = cliente(); k.dato({ a: 'abre', c: 'roster', t: 0, max: 10 }); k.pasa(2); k.G.cineTecla(32, true); k.pasa(1.2); k.G.cineTecla(32, false); k.pasa(1.5); assert.equal(k.G.CINE.activa, false); assert.equal(k.mandado.filter(d => d.a == 'fim')[0].modo, 'salta')
  })
  test('despertar junto ao rádio: 6 s, diz o nome, a cidade e a hora, só a hora fora das cidades, e uma tecla a corta a partir do segundo 2', () => {
    for (const [l, hora, noite] of [['en_us', '5:52 AM', 'The night'], ['es_es', '5:52', 'La noche'], ['pt_br', '5:52', 'A noite']]) for (const [lugar, diz] of [['Vandermark', 'VANDERMARK. ' + hora], ["Cutler's Landing", "CUTLER'S LANDING. " + hora], ['', hora]]) {
      const k = cliente(l); k.dato({ a: 'radio', l: lugar }); k.dato({ a: 'abre', c: 'radio', t: 0, max: 10 }); k.pasa(5.8); assert.equal(k.G.CINE.activa, true); k.pasa(3); assert.equal(k.G.CINE.activa, false); assert.deepEqual(k.errores, [])
      const d = [...k.dichos]; assert.ok(k.dichos.has('Jogador_1234567.'), d.join('|')); assert.ok(k.dichos.has(diz), d.join('|')); assert.ok(d.some(q => q.startsWith(noite)), d.join('|')); assert.ok(!d.some(q => q.includes('LARKIN')))
    }
    const k = cliente(); k.dato({ a: 'abre', c: 'radio', t: 0, max: 10 }); k.pasa(1.5); k.tecla(69); k.pasa(.3); assert.equal(k.G.CINE.activa, true); k.pasa(.6); k.tecla(69); k.pasa(1.6); assert.equal(k.G.CINE.activa, false)
  })
  describe('Five-Thirty, o despertar', () => {
    test('a cena se despede de olhos fechados e os abre no mundo; quem pula com eles abertos os fecha primeiro', () => {
      const tapa = k => k.rect.filter(q => q[4] == -16777216 && q[2] == 640).reduce((s, q) => s + q[3] - q[1], 0)
      for (const pula of [false, true]) { const k = despierta(); if (pula) { k.pasa(8); k.G.cineTecla(32, true) } while (k.v('CINEA').sai == 0) k.pasa(.05); k.G.cineTecla(32, false); const h = []; while (k.G.CINE.activa) { k.pasa(.05); if (k.G.CINE.activa) h.push(tapa(k)) }
        const p = h.findIndex(x => x >= 360); assert.ok(p >= 0 && p <= 5, 'fecha em ' + p); assert.ok(h[h.length - 1] < 60, 'termina aberto: ' + h[h.length - 1]); assert.deepEqual(k.errores, []) }
    })
    test('se pulou o prólogo e ainda carrega, o preto mostra uma luz que pisca e duas palavras', () => {
      const k = listo(); escoge(k); k.pasa(10); const lee = k.G.cineCarga; k.G.cineCarga = () => false; k.G.cineTecla(32, true); k.pasa(1.2); k.G.cineTecla(32, false); k.dichos.clear(); const luz = new Set(); for (let i = 0; i < 60; i++) { k.pasa(.05); k.rect.filter(q => q[2] - q[0] < 20).forEach(q => luz.add(q[4])) } assert.ok(k.dichos.has('One moment...')); assert.ok(luz.size > 2, 'pisca'); k.G.cineCarga = lee; k.pasa(3); assert.ok(k.G.cbMide().des > 1); assert.deepEqual(k.errores, [])
    })
    const despierta = (o, q) => { const k = listo(o); if (q) k.tecla(256); escoge(k); k.pasa(10); k.G.cineTecla(32, true); k.pasa(1.2); k.G.cineTecla(32, false); assert.ok(k.G.cbMide().des >= 0 && k.G.cbMide().des < 1); return k }
    test('REGRESSÃO: quem espera de pé em Larkin não fica invisível depois da cena, nem se ela foi pulada', () => {
      for (const pula of [false, true]) {
        const k = despierta(), D = k.v('CDES'), poe = () => { D.real = { g: 0 }; D.filas = [1, 2, 3] }; poe(); assert.equal(k.G.cdMide().real, true, 'na cena desenha as dela')
        const pie = carrega('startup_scripts/historia_de_pie.js', { global: k.G, Platform: { isClientEnvironment: () => false }, StartupEvents: { registry() {} } }).c.global; assert.equal(pie.dpTapa(k.ahora), true)
        if (pula) { k.pasa(6); k.G.cineTecla(32, true) } else { while (k.G.cbMide().des < 30.05) k.pasa(.05); poe(); assert.equal(k.G.cdMide().real, false, 'com os olhos fechados já não') }
        while (k.G.CINE.activa) k.pasa(.05); k.pasa(1); poe(); assert.equal(pie.dpTapa(k.ahora), false, 'depois da cena'); assert.deepEqual(k.errores, [])
      }
    })
    test('diz todos os textos nos três idiomas e nenhum passa rápido demais', () => { for (const l of ['en_us', 'es_es', 'pt_br']) { const k = despierta(l), F = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/five_thirty_textos.json', 'utf8')), L = JSON.parse(fs.readFileSync(P + 'assets/apocalypse_cine/lang/' + l + '.json', 'utf8')); k.pasa(32)
      const d = [...k.dichos].join('|'); for (const [c, tipo, a, b] of F) { assert.ok(d.includes(L[c].split('%s')[0].split(': ').pop().split(' ')[0]), l + ' ' + c); if (tipo != 'saltar') assert.ok(L[c].length / (b - a) <= 17, l + ' ' + c) } assert.deepEqual(k.errores, []) } })
    test('abre e fecha os olhos: preto no começo e no fim, nada tapado no meio', () => { const k = despierta(), tapa = () => k.rect.filter(q => q[4] == -16777216 && q[2] == 640).reduce((s, q) => s + q[3] - q[1], 0) >= 360; k.v('CDES').t0 = k.v('cTempo')(); k.rect = []; k.v('cPinta')(k.g); assert.ok(tapa()); let v = 0; for (let i = 0; i < 24; i++) { k.pasa(1); if (k.G.cbMide().des > 5 && !tapa()) v++ } assert.ok(v > 15); while (k.G.cbMide().des < 30) k.pasa(.05); while (k.G.cbMide().des < 32.6) { k.pasa(.05); assert.ok(tapa()) } })
    test('ao terminar devolve o controle e Odell explica os que esperam', () => { const k = despierta(); k.pasa(39); assert.equal(k.G.CINE.activa, false); assert.equal(k.cl.screen, null); assert.equal(k.mandado.filter(d => d.a == 'fim').length, 1); assert.ok(k.dichos.has(">ODELL: Don't mind them. They're waiting.")) })
    test('a câmera não entra na June nem passa do chão, e a versão parada não a move entre planos', () => { const k = despierta(), E = k.v('cdEstado'), O = k.v('CDES').O, D = k.v('CDES'); for (let t = 0; t < 32.8; t += .05) { D.t0 = k.v('cTempo')() - t; const e = E(); assert.ok(Math.hypot(e.cam[0] - O[0], e.cam[2] - O[2] + 1.55) > .75 && e.cam[1] > .5, 't=' + t) }
      const q = despierta('en_us', true), Q = q.v('CDES'), P2 = new Set(); for (let t = 0; t < 32.8; t += .05) { Q.t0 = q.v('cTempo')() - t; P2.add(q.v('cdEstado')().mira.map(n => n.toFixed(3)).join()) } assert.ok(P2.size <= Q.CAM.length) })
    test('REGRESSÃO: ao abrir os olhos se vê o céu e June, não o próprio abrigo (a câmera nascia dentro do peito: 5 segundos de preto)', () => {
      const ap = require('./apoio_onibus.js')(P, { BUSG: { ids: ['june', 'abrigo'] }, busDura: () => 1, busEstado() {} }, [[1, 1], [1, 1], [1, 1], [1, 1]]), k = despierta(), D = k.v('CDES'), O = D.O
      for (const tarde of [false, true]) { k.v('CBUS').tarde = tarde; for (let t = 0; t < 12; t += .25) { D.t0 = k.v('cTempo')() - t; const e = k.v('cdEstado')(); e.gente = (tarde ? D.TARDE.GENTE : D.GENTE).map(q => ({ id: q[0], p: [O[0] + q[1], O[1], O[2] + q[2]], giro: q[3], clip: q[4], t })); const r = ap.tapa(e); assert.ok(r[0] < .15, `${r[1]} tapa ${Math.round(r[0] * 100)} % aos ${t} s`) } }
    })
    test('os que esperam não se sobrepõem com June, Odell nem entre si', () => { const k = cliente(), D = k.v('CDES'), p = k.v('cdFilas')().map(f => [f[0], f[1]]).concat(D.GENTE.map(q => [q[1], q[2]])); p.forEach((a, i) => p.slice(i + 1).forEach(b => assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > .9, a + ' / ' + b))) })
  })
  test('som: o motor arranca uma vez, para ao escolher e nada fica tocando', () => {
    const k = listo(), cuenta = n => k.suena.filter(x => x == n).length; k.pasa(20); const a = k.suena.length; escoge(k)
    assert.equal(k.suena.slice(a).join(), 'cine.bus_hoja,cine.bus_hoja,cine.bus_hoja,-cine.bus_1,cine.bus_sello,cine.bus_2', 'papel ao abrir e em cada ponto, o motor para, carimbo e freada')
    k.pasa(90); for (const n of ['bus_1', 'bus_2', 'bus_sello', 'thursday_1', 'thursday_2', 'five_thirty_1', 'five_thirty_2']) assert.equal(cuenta('cine.' + n), 1, n)
    k.toca.filter(q => q.s.gira || /bus_(1|2|lluvia|auto|camion|ambul|estatica)|thursday|five_thirty_1/.test(q.s.n)).forEach(q => assert.ok(q.fin !== undefined, 'fica tocando: ' + q.s.n))
  })
  describe('os sons da viagem', () => {
    const cosas = k => k.toca.filter(q => /^cine\.bus_(?!1$|2$|hoja|sello)/.test(q.s.n))
    const G = (() => { const c = { global: {}, Math }; vm.createContext(c); vm.runInContext(fs.readFileSync(P + 'client_scripts/cine_omnibus_guion.js', 'utf8'), c); return c.global })(), V = G.BUSV
    const DURA = { 'bus_auto': 7, 'bus_camion': 8, 'bus_ambulancia': 13 }, SOM = { 1: 'bus_auto', 2: 'bus_ambulancia', 3: 'bus_auto', 4: 'bus_camion' }
    test('cada carro soa quando se vê passar, também depois que o caminho se repete', () => {
      const s = G.busSuena(0, 400).filter(q => DURA[q[1]]), pasa = (de, ate) => { const r = []; let antes = null; for (let t = de; t < ate; t += .02) { const a = G.busVida(t, t, 1).auto; if (antes && a[0] == antes[0] && antes[1] < 0 && a[1] >= 0 && a[1] - antes[1] < 3) r.push([t, a[0]]); antes = a } return r }
      const visto = pasa(0, 396), oido = s.map(q => [q[0] + DURA[q[1]] / q[3] / 2, q[1]]).filter(q => q[0] < 396)
      assert.ok(visto.length > 40, visto.length); assert.equal(oido.length, visto.length); visto.forEach((v, i) => { assert.equal(oido[i][1], SOM[v[1]]); assert.ok(Math.abs(oido[i][0] - v[0]) < .1, v + ' / ' + oido[i]) })
    })
    test('os buracos e as curvas soam com o golpe e com o empurrão, e o tubo quando falha', () => {
      const s = G.busSuena(0, 300)
      s.filter(q => q[1] == 'bus_golpe').forEach(q => { const m = Math.max(...[0, .02, .04, .06, .08, .1].map(d => Math.abs(G.busVida(q[0] + d, 0, 1).vida[3]))); assert.ok(m > .008, q[0] + ': ' + m) })
      assert.ok(s.filter(q => q[1] == 'bus_golpe').length > V.baches.length * 2); assert.equal(s.filter(q => q[1] == 'bus_golpe').length, s.filter(q => q[1] == 'bus_valijas').length)
      s.filter(q => q[1] == 'bus_correa').forEach(q => assert.ok(Math.abs(G.busVida(q[0], 0, 1).curva) > .2, 'correa sem curva aos ' + q[0]))
      G.BUSO.CHISPAS.forEach(h => { let m = 1; for (let d = 0; d < .06; d += .02) m = Math.min(m, G.busVida(h + d, h + d, 1).tubos); assert.ok(m < .9, 'o tubo não falha aos ' + h) })
      s.filter(q => q[1] == 'bus_galope').forEach(q => assert.ok(G.busVida(q[0], q[0], 1).fuera[3] != 999, 'galope sem cervo aos ' + q[0]))
    })
    test('em pedaços de um tick sai o mesmo que de uma vez: nada se perde nem se repete', () => { const r = []; for (let i = 0; i < 6000; i++) r.push(...G.busSuena(i * .05, (i + 1) * .05)); const todo = G.busSuena(0, 300); assert.equal(r.length, todo.length); r.forEach((q, i) => assert.equal(q.join(), todo[i].join())) })
    test('volume até 1, tom que o jogo aceita, lado entre as janelas', () => G.busSuena(0, 300).forEach(q => { assert.ok(q[2] > 0 && q[2] <= 1 && q[3] >= .5 && q[3] <= 2 && Math.abs(q[4]) <= 1, q.join()) }))
    test('no jogo: chuva e motor a viagem inteira, e cada som uma vez na sua hora', () => {
      const k = listo(), t0 = k.v('CBUS').listo - k.v('cTempo')() + k.ahora / 1000; k.pasa(140); assert.deepEqual(k.errores, [])
      const c = cosas(k), hora = q => q.t / 1000 - t0, esp = G.busSuena(0, 148.5), v = c.filter(q => !/lluvia/.test(q.s.n)); assert.equal(k.toca.find(q => q.s.n == 'cine.bus_1').s.vol, .6)
      assert.equal(c.filter(q => /lluvia/.test(q.s.n) && q.s.gira && q.fin === undefined).length, 2)
      esp.forEach((q, i) => { assert.equal(v[i].s.n, 'cine.' + q[1]); assert.ok(Math.abs(hora(v[i]) - q[0]) < .11, q + ' / ' + hora(v[i])); assert.ok(Math.abs(v[i].s.x - q[4]) < 1e-9 && Math.abs(Math.hypot(v[i].s.x, v[i].s.z) - (q[4] == 0 ? 0 : 1)) < 1e-9) })
      v.filter(q => /estatica/.test(q.s.n)).forEach(q => assert.ok(q.fin - q.t <= 1400 && q.fin - q.t >= 1100, 'o chiado se corta')); assert.ok(k.v('CINEA').otros.length < 8, 'os que terminaram saem da lista')
    })
    test('ao escolher, a chuva segue até o prólogo e não passa mais ninguém; ao sair pelo menu não fica nada', () => {
      const k = listo(); k.pasa(20); escoge(k); const n = cosas(k).length, ll = cosas(k).filter(q => /lluvia/.test(q.s.n)); assert.ok(ll.every(q => q.fin === undefined))
      while (!k.v('CBUS').pro) k.pasa(.05); assert.ok(ll.every(q => q.fin !== undefined), 'a chuva entra no prólogo'); assert.equal(cosas(k).length, n); assert.equal(k.v('CINEA').otros.length, 0)
      const m = listo(); m.pasa(39); m.v('cbMenu')(); assert.equal(m.G.CINE.activa, false); cosas(m).filter(q => /lluvia|auto|camion|ambul/.test(q.s.n)).forEach(q => assert.ok(q.fin !== undefined, q.s.n))
    })
    test('parado ou sem shader: só o motor e a chuva; e depois de um tranco não soa tudo junto', () => {
      const k = cliente(); k.G.CINE.cabina = null; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(40); assert.equal(cosas(k).map(q => q.s.n).join(), 'cine.bus_lluvia_1,cine.bus_lluvia_2')
      const l = listo(), a = cosas(l).length; l.ahora += 30000; l.pasa(.05); assert.equal(cosas(l).length, a)
    })
    test('o Retraining Manual não traz a estrada', () => { const k = cliente(); assert.equal(k.v('CINE_BOLETO').paso.toString().includes('cbPasoManual'), true); assert.ok(!/cbOidos|LLUVIA/.test(k.v('cbPasoManual').toString())) })
    test('os sons que o jogo pede estão em sounds.json, e os de outros mods vão só por nome', () => {
      const J = JSON.parse(fs.readFileSync(P + 'assets/kubejs/sounds.json', 'utf8')), pide = new Set(G.busSuena(0, 124).map(q => q[1]).concat(G.BUSO.LLUVIA.map(q => q[0])))
      assert.equal(pide.size, 12); pide.forEach(n => { const s = J['cine.' + n]; assert.ok(s, n); s.sounds.forEach(q => { const [e, r] = q.name.split(':'); if (e == 'kubejs') assert.ok(fs.existsSync(P + 'assets/kubejs/sounds/' + r + '.ogg'), r); else assert.ok(['minecraft', 'ambientsounds', 'immersiveengineering', 'radiotowers'].includes(e), e) }) })
      for (const n of ['auto', 'camion', 'ambulancia']) { const b = fs.readFileSync(P + 'assets/kubejs/sounds/cine/bus_' + n + '.ogg'), i = b.indexOf('\x01vorbis', 0, 'latin1'); assert.equal(b[i + 11], 1, 'um canal: com dois o jogo não o põe de um lado') }
    })
  })
  test('sem shader o motor também toca: arranca depois de pausar o mundo', () => { const k = cliente(); k.G.CINE.cabina = null; k.dato({ a: 'abre', c: 'bus', t: 0, max: 10 }); k.pasa(2); assert.equal(k.suena[0], '-pausa'); assert.ok(k.suena.length >= 2) })
  test('os botões respondem ao clique', () => { const k = listo(), z = k.v('CBUS').zonas[2]; const e = k.v('CBUS').z; assert.ok(e > 1.2); k.G.cineClic((z.x + 5) * e, (z.y + 5) * e); k.pasa(6); assert.equal(k.G.cbMide().a, 1) })
})

// Visto quadro a quadro: com o braço muito dobrado, a conta o virava 169 graus de um quadro para o outro.
// a animação é uma imagem: uma linha por quadro e quatro pontos por osso, 16 bits por número
const animacion = f => {
  const b = fs.readFileSync(f), W = b.readUInt32BE(16), H = b.readUInt32BE(20), d = []; let i = 8; assert.deepEqual([b[24], b[25]], [8, 6])
  while (i < b.length) { const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8); if (t == 'IDAT') d.push(b.subarray(i + 8, i + 8 + n)); i += 12 + n }
  const r = require('node:zlib').inflateSync(Buffer.concat(d)), L = W * 4, o = Buffer.alloc(L * H)
  for (let y = 0; y < H; y++) { const q = r[y * (L + 1)]; for (let x = 0; x < L; x++) { const A = x > 3 ? o[y * L + x - 4] : 0, B = y ? o[(y - 1) * L + x] : 0, C = x > 3 && y ? o[(y - 1) * L + x - 4] : 0, P0 = A + B - C, pa = Math.abs(P0 - A), pb = Math.abs(P0 - B), pc = Math.abs(P0 - C); o[y * L + x] = r[y * (L + 1) + 1 + x] + [0, A, B, (A + B) >> 1, pa <= pb && pa <= pc ? A : pb <= pc ? B : C][q] } }
  return { v: (y, k) => ((o[y * L + k * 2] << 8 | o[y * L + k * 2 + 1]) - 32768) / 32767, H }
}
test('REGRESSÃO: nenhum osso do ônibus nem do despertar dá um tranco entre dois quadros', () => {
  const malos = []; let clips = 0
  for (const n of ['marksman', 'medic', 'miner', 'scavenger', 'athlete', 'ex_con', 'carpenter', 'electrician', 'diner_cook', 'odell', 'june', 'abrigo']) {
    const D = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/bus_' + n + '.json', 'utf8')), A = animacion(P + 'assets/kubejs/textures/cine/bus_' + n + '_anim.png')
    for (const c in D.clips) { const C = D.clips[c]; clips++
      for (let k = 0; k < C.n - 1; k++) for (let h = 0; h < 17; h++) {
        const a = [0, 1, 2, 3].map(j => A.v(C.fila + k, h * 8 + j)), b = [0, 1, 2, 3].map(j => A.v(C.fila + k + 1, h * 8 + j)), g = 2 * Math.acos(Math.min(1, Math.abs(a.reduce((s, x, j) => s + x * b[j], 0)) / Math.hypot(...a) / Math.hypot(...b))) * 180 / Math.PI
        if (g > 45) malos.push(`${n} ${c} cuadro ${k} hueso ${h}: ${g.toFixed(0)} grados`)
      } }
  }
  assert.ok(clips > 30, clips); assert.deepEqual(malos, [])
})

// Medido por fora: ao tirar os fones, as mãos do atleta entravam 17 cm na cabeça.
test('REGRESSÃO: nenhuma mão dos passageiros entra na cabeça', () => {
  const mal = [], gira = (q, p) => { const [a, b, d, w] = q, x = [b * p[2] - d * p[1], d * p[0] - a * p[2], a * p[1] - b * p[0]].map((n, i) => n + w * p[i]); return [p[0] + 2 * (b * x[2] - d * x[1]), p[1] + 2 * (d * x[0] - a * x[2]), p[2] + 2 * (a * x[1] - b * x[0])] }
  for (const n of ['marksman', 'medic', 'miner', 'scavenger', 'athlete', 'ex_con', 'carpenter', 'electrician', 'diner_cook']) {
    const D = JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/bus_' + n + '.json', 'utf8')), A = animacion(P + 'assets/kubejs/textures/cine/bus_' + n + '_anim.png'), pt = h => { const o = []; for (let i = 0; i < D.v.length; i += 8) if (D.v[i + 5] == h) o.push([0, 1, 2].map(k => D.v[i + k] / 1e4)); return o }
    const lo = [-.23, 1.45, -.23], hi = [.23, 1.88, .23] // el cráneo, sin pelo ni gorro
    for (const c in D.clips) for (let k = 0; k < D.clips[c].n; k++) {
      const y = D.clips[c].fila + k, q = h => [0, 1, 2, 3].map(j => A.v(y, h * 8 + j)), t = h => [4, 5, 6].map(j => A.v(y, h * 8 + j) * 3.2767), qc = q(4), tc = t(4)
      for (const h of [6, 9]) {
        const m = pt(h); assert.ok(m.length > 7); const cen = [0, 1, 2].map(j => m.reduce((s, p) => s + p[j], 0) / m.length), g = gira(q(h), cen).map((x, j) => x + t(h)[j] - tc[j]), l = gira([-qc[0], -qc[1], -qc[2], qc[3]], g), hondo = Math.min(...l.flatMap((x, j) => [x - lo[j], hi[j] - x]))
        if (hondo > .03) mal.push(`${n} ${c} cuadro ${k}: ${(hondo * 100).toFixed(0)} cm`)
      }
    }
  }
  assert.deepEqual(mal.slice(0, 5), [])
})

describe('cine_tono.js: a primeira horda', () => {
  const mundo = o => {
    const w = Object.assign({ hora: 7 * 24000 + 17900, bichos: [], on: {} }, o), nivel = { dimension: 'minecraft:overworld', getEntitiesWithin: () => w.bichos }
    const sv = { overworld: () => ({ getDayTime: () => w.hora }), getPlayerList: () => ({ getPlayer: u => w.on[u] || null, getPlayers: () => Object.values(w.on) }) }
    const s = carrega('server_scripts/cine_tono.js', { cineDados: p => p.d, CINES: { s: {}, LIBRE: {}, ORDEN: {} }, $CineUUID: { fromString: u => u } }); s.c.global.cineOcupado = p => p.ocupado
    const gente = (n, q) => w.on[n] = Object.assign({ d: new Tag(), dedo: [], x: 0, z: 0, vivo: true, crea: false, level: nivel, getUuid: () => n, getUsername: () => n, isAlive() { return this.vivo }, isCreative() { return this.crea }, isSpectator: () => false, getX() { return this.x }, getZ() { return this.z }, getBoundingBox: () => ({ inflate: () => 0 }), sendData(c, d) { this.dedo.push(d) } }, q)
    const bicho = (x, z, q) => { const b = Object.assign({ x, z, yaw: 0, frena: 0, alvo: null, level: nivel, tags: [], isLiving: () => true, isMonster: () => true, isAlive: () => true, isPassenger: () => false, getTags() { return { contains: t => this.tags.includes(t) } }, getX() { return this.x }, getZ() { return this.z }, getYaw() { return this.yaw }, setYaw(v) { this.yaw = v }, setYBodyRot() {}, setYHeadRot(v) { this.cab = v }, golpe: null, setLastHurtByMob(p) { this.golpe = p }, setTarget(p) { if (p == null || this.golpe === p) this.alvo = p }, getNavigation() { return { stop: () => this.frena++ } } }, q); w.bichos.push(b); return b }
    return Object.assign(w, { s, gente, bicho, pasa: n => { for (let i = 0; i < n; i++) { w.hora++; s.ev['S.tick']({ server: sv }) } } })
  }
  test('toca uma vez só, às 18000 de um dia de horda, para todos os do Overworld', () => {
    const w = mundo(), a = w.gente('a'), b = w.gente('b'), nether = w.gente('n', { level: { dimension: 'minecraft:the_nether' } })
    w.pasa(80); assert.equal(a.dedo.length, 0); w.pasa(40); assert.deepEqual([a, b, nether].map(p => p.dedo.length), [1, 1, 0]); assert.equal(a.dedo[0].a, 'tono')
    w.pasa(5900); w.hora = 14 * 24000 + 17900; w.pasa(200); assert.deepEqual([a, b, nether].map(p => p.dedo.length), [1, 1, 0])
    for (const h of [17900, 8 * 24000 + 17900]) { const o = mundo({ hora: h }), c = o.gente('c'); o.pasa(300); assert.equal(c.dedo.length, 0, h) }
  })
  test('quem está em outra cena não a gasta, e reiniciar o servidor no meio da noite não a dispara', () => {
    const w = mundo(), a = w.gente('a', { ocupado: true }); w.s.v('CINES').s.a = {}; w.pasa(200); assert.equal(a.dedo.length, 0); assert.equal(a.d.getInt('tone'), 0)
    const o = mundo({ hora: 7 * 24000 + 20000 }), c = o.gente('c'); o.pasa(200); assert.equal(c.dedo.length, 0)
  })
  test('na nota grave os infectados freiam, viram juntos para o jogador e o buscam; os Standing não se mexem', () => {
    const w = mundo(), a = w.gente('a'), n = w.bicho(0, 10), e = w.bicho(10, 0), st = w.bicho(3, 3, { tags: ['apoc_standing'] }); w.pasa(105)
    w.pasa(35); assert.equal(n.frena, 0); w.pasa(20); assert.ok(n.frena > 5); assert.ok(Math.abs(Math.abs(n.yaw) - 180) < 1, n.yaw); assert.ok(Math.abs(e.yaw - 90) < 1, e.yaw)
    w.pasa(30); assert.ok(n.alvo === a && e.alvo === a); assert.deepEqual([st.frena, st.yaw, st.alvo], [0, 0, null]); const f = n.frena; w.pasa(50); assert.equal(n.frena, f)
  })
  test('a história pode pedir: não a repete nem a perde, peça antes ou depois da hora', () => {
    const w = mundo(), a = w.gente('a'); assert.equal(w.s.v('CINES').LIBRE.tone(a), true); assert.equal(w.s.v('CINES').LIBRE.tone(a), true); w.pasa(200); assert.equal(a.dedo.length, 1)
    const o = mundo(), b = o.gente('b', { vivo: false }); assert.equal(o.s.v('CINES').LIBRE.tone(b), false)
  })
  test('no criativo viram mas não atacam', () => { const w = mundo(), a = w.gente('a', { crea: true }), n = w.bicho(0, 10); w.pasa(200); assert.ok(a.dedo.length == 1 && n.frena > 5 && n.alvo === null) })
})

// Nada maior do que na vida real. A tabela, com as fontes, está em apoio_cine/escala.json
test('cine_radio.js: o servidor diz em que cidade acorda, a mais próxima, ou nenhuma', () => {
  const s = carrega('server_scripts/cine_radio.js', { CINES: { SOLO: {}, ABRE: {} } }), P = { haven: [0, 0], mills: [900, 0], landing: [], gap: [150, 0] }, manda = (x, z, dim) => { let d; s.c.CINES.ABRE.radio({ level: { dimension: dim || 'minecraft:overworld' }, getX: () => x, getZ: () => z, sendData: (c, q) => { d = q } }); assert.equal(d.a, 'radio'); return d.l }
  assert.equal(manda(0, 0), '', 'sem o mapa do vale não falha'); s.c.VD = { r: { pueblos: P } }
  assert.deepEqual([manda(10, -20), manda(120, 5), manda(890, 150), manda(450, 450), manda(900, 0, 'minecraft:the_nether')], ['Larkin', 'Cinder Gap', 'Vandermark', '', '']); assert.equal(s.c.CINES.SOLO.radio, 7)
})
describe('cine_larkin.js: o despertar na parada de verdade', () => {
  const s = carrega('server_scripts/cine_larkin.js', { CINES: { ORDEN: {} }, Java: { loadClass: n => /Types$/.test(n) ? { MOTION_BLOCKING_NO_LEAVES: 1, MOTION_BLOCKING: 2 } : /TicketType$/.test(n) ? { PORTAL: 'P' } : class { constructor(x, y, z) { this.x = x; this.z = z === undefined ? y : z } } } }), C = s.v('CLAR')
  // o lote como é construído no mundo: 48 marcas, o caminho ao lado da quinta da fila 3 e terra grossa solta por todo lado
  const lote = (v, x0, z0) => {
    const m = new Map(), pon = (x, z, b) => { const p = s.v('clarGira')(v, x, z); m.set([x0 + p[0], z0 + p[1]].join(), b) }
    for (let x = 0; x < 48; x++) for (let z = 0; z < 48; z++) pon(x, z, (x * 31 + z * 17) % 10 < 2 ? 'minecraft:coarse_dirt' : 'minecraft:grass_block')
    C.X.forEach(x => C.Z.forEach(z => pon(x, z, 'minecraft:coarse_dirt'))); pon(15, 15, 'minecraft:dirt_path'); pon(33, 31, 'minecraft:gravel'); return m
  }
  test('reconhece nos quatro giros e espelhada, e senta cada um na sua marca, de frente para a torre', () => {
    for (let v = 0; v < 8; v++) {
      const m = lote(v, -96, 160), r = s.v('clarMira')([-96, 160], (x, y, z) => y == 71 ? m.get([x, z].join()) || 'minecraft:stone' : 'minecraft:air', () => 72); assert.ok(r && r.v == v && r.n == 48 && r.y == 72, `vista ${v}: ${JSON.stringify(r)}`)
      const vistos = [], limpo = i => s.v('clarPuesto')(r, i, () => false, () => 72); for (let i = 0; i < 8; i++) {
        const q = limpo(i), t = s.v('clarGira')(v, 41, 9), a = q.g * Math.PI / 180, d = [r.x + t[0] + .5 - q.x, r.z + t[1] + .5 - q.z], n = Math.hypot(...d)
        assert.ok(-Math.sin(a) * d[0] / n + Math.cos(a) * d[1] / n > (i ? .86 : .9999), 'com o lote limpo todos olham para a torre'); assert.equal(q.livre, 10)
        if (i == 0) assert.deepEqual([q.i, q.j, m.get([Math.floor(q.x), Math.floor(q.z)].join())], [15, 14, 'minecraft:coarse_dirt'])
        else assert.ok(!C.X.includes(q.i) || !C.Z.includes(q.j), 'nas outras marcas já tem gente de pie')
        vistos.forEach(p => assert.ok(Math.hypot(p.x - q.x, p.z - q.z) >= 2)); vistos.push(q)
      }
    }
    assert.equal(s.v('clarMira')([0, 0], () => 'minecraft:coarse_dirt', () => 72), null)       // un campo de tierra no es la parada
    // sin el bloque de camino bastan casi todas las marcas; con pocas, no
    for (let v = 0; v < 8; v++) for (const faltan of [0, 6, 14]) {
      const m = lote(v, 0, 0), g = (x, z) => s.v('clarGira')(v, x, z).join(); m.set(g(15, 15), 'minecraft:grass_block'); C.X.flatMap(x => C.Z.map(z => [x, z])).slice(0, faltan).forEach(p => m.set(g(...p), 'minecraft:podzol'))
      const r = s.v('clarMira')([0, 0], (x, y, z) => m.get([x, z].join()), () => 72); if (faltan > 8) assert.equal(r, null); else assert.ok(r && r.v == v && r.n == 48 - faltan, `vista ${v}: ${JSON.stringify(r)}`)
    }
  })
  // árvores: [x, z] do tronco no desenho do lote, com copa de 5 x 5 entre 2 e 5 blocos do chão, como as que o terreno planta em cima
  const bosque = (v, ts) => { const no = (x, z) => { const p = s.v('clarGira')(v, x, z); return p[0] + ',' + p[1] }, tr = new Set(), co = new Set(); ts.forEach(([x, z]) => { tr.add(no(x, z)); for (let i = -2; i < 3; i++) for (let j = -2; j < 3; j++) co.add(no(x + i, z + j)) }); return { r: { x: 0, y: 72, z: 0, v, n: 48 }, tapa: (x, y, z) => y >= 72 && (y < 77 && tr.has(x + ',' + z) || y > 73 && y < 78 && co.has(x + ',' + z)), teto: (x, z) => co.has(x + ',' + z) ? 78 : 72 } }
  const olha = (b, i) => s.v('clarPuesto')(b.r, i, b.tapa, b.teto)
  test('com um tronco na frente vira para onde está livre, e debaixo de uma copa muda de lugar', () => {
    for (let v = 0; v < 8; v++) {
      const f = olha(bosque(v, [[20, 13]]), 0); assert.deepEqual([f.i, f.j, f.livre, f.copa], [15, 14, 10, 0], 'fica no seu lugar e só vira'); assert.ok(Math.abs(Math.atan2(f.fz, f.fx) - Math.atan2(-5, 26)) > .2)
      const c = olha(bosque(v, [[16, 13]]), 0); assert.ok(c.i != 15 || c.j != 14); assert.deepEqual([c.livre, c.copa], [10, 0])
      const g = c.g * Math.PI / 180, b = bosque(v, [[16, 13]]); for (let d = 1; d <= 10; d++) assert.ok(!b.tapa(Math.floor(c.x - d * Math.sin(g)), 73, Math.floor(c.z + d * Math.cos(g))), 'o giro que recebe o jogador é o que foi medido')
    }
  })
  test('com dois jogadores entre árvores cada um tem seu lugar, e num bosque fechado sempre responde', () => {
    const b = bosque(2, [[16, 13], [24, 10], [9, 17]]), p = [0, 1, 2, 3].map(i => olha(b, i)); assert.equal(new Set(p.map(q => q.x + ',' + q.z)).size, 4); p.forEach(q => assert.deepEqual([q.livre, q.copa], [10, 0]))
    const t = []; for (let x = 1; x < 48; x += 3) for (let z = 1; z < 48; z += 3) t.push([x, z]); const c = bosque(5, t); for (let i = 0; i < 60; i++) { const q = olha(c, i); assert.ok(Number.isFinite(q.x + q.z + q.g) && !c.tapa(Math.floor(q.x), 72, Math.floor(q.z)), 'nunca dentro de um tronco') }
  })
  test('sem Larkin responde que não; com Larkin o leva, cuida dele ali e, se era uma repetição, o devolve', () => {
    // como o jogo: a altura de um chunk que ninguém pediu é -64
    const pronto = new Set(), pedido = []
    const m = lote(3, 32, 48), pd = new Tag(), nivel = { dimension: 'minecraft:overworld', getChunk: (x, z) => { pronto.add(x + ',' + z) }, getChunkSource: () => ({ addRegionTicket: (t, c, raio) => pedido.push([t, c.x, c.z, raio]) }), getHeight: (t, x, z) => pronto.has(Math.floor(x / 16) + ',' + Math.floor(z / 16)) ? 72 : -64, getBlock: (x, y, z) => ({ id: m.get([x, z].join()) || 'minecraft:stone', blockState: { blocksMotion: () => y < 72 } }), getEntitiesWithin: () => [{ getTags: () => ({ contains: k => k == 'apoc_standing' }) }] }
    const sv = { persistentData: pd, overworld: () => nivel }, G = s.c.global; s.c.cineTomados = () => '{"miner":"Ana"}'
    const gente = () => { const p = { x: 1, y: 2, z: 3, dedo: [], server: sv, level: nivel, getUuid: () => 'a', getUsername: () => 'Ana', getX: () => p.x, getY: () => p.y, getZ: () => p.z, getYaw: () => 40, getBoundingBox: () => ({ inflate: () => 0 }), connection: { teleport(x, y, z) { p.x = x; p.y = y; p.z = z } }, sendData: (_, d) => p.dedo.push(d) }; return p }
    const a = gente(), ma = { nuevo: true }; assert.equal(G.cinePrepara(sv), false); assert.equal(G.cineBaja(a, ma), false); assert.equal(a.dedo[0].no, 1); assert.equal(a.x, 1)
    G.valleLugares = () => JSON.stringify({ k: { m: [['larkin_plaza', 9, 9, 'plaza'], ['larkin_parada_0_1n', 2, 3, 'parada']] } })
    assert.equal(G.cinePrepara(sv), true); assert.deepEqual(pedido, [['P', 3, 4, 4]]); assert.equal(pronto.size, 0)      // pede sem esperar
    const b = gente(), mb = { nuevo: true }; assert.equal(G.cineBaja(b, mb), true); assert.equal(G.cineBaja(b, mb), false); assert.deepEqual([...mb.p], [b.x, b.y, b.z]); assert.equal(b.y, 72); assert.ok(b.dedo[0].de == 1 && b.dedo[0].no == 0 && b.dedo[0].i == 15 && b.dedo[0].j == 12 && b.dedo[0].fx > .9, 'el segundo que llega va al pasillo de al lado')
    G.cineVuelve(b, mb); assert.notEqual(b.x, 1); delete G.valleLugares
    // escolheu depressa: o vale ainda não está pronto (null), mas Larkin já foi reservada quando o mundo nasceu
    // quem desce depressa: o lote é limpo de árvores com o terreno já pronto e antes de reconhecer as marcas; se a limpeza falha, desce igual
    let limpou = 0; s.c.console = Object.assign({}, console, { info() {}, warn() {} }); G.valleParadaLimpia = (q, todo) => { limpou++; assert.ok(q === sv && todo === true && pronto.size == 9 && pd.getString('apoc_cine_larkin') == ''); throw new Error('falha') }
    pd.putString('apoc_cine_larkin', ''); G.valleLugares = () => 'null'; s.c.VD = { antes: { k: { m: [['larkin_parada_0_1n', 2, 3, 'parada']] } } }
    assert.equal(G.cinePrepara(sv), true); assert.equal(G.cineBaja(gente(), { nuevo: true }), true); assert.equal(limpou, 1); delete G.valleParadaLimpia; delete G.valleLugares; delete s.c.VD
    const c = gente(), mc = { nuevo: false }; assert.equal(G.cineBaja(c, mc), true); assert.equal(c.dedo[0].i, 15); G.cineVuelve(c, mc); assert.deepEqual([c.x, c.y, c.z], [1, 2, 3])       // quedó guardada en el mundo
  })
})

describe('escala: 1 bloco é 1 metro', () => {
  const HUESO_MANO = { l: 6, r: 9 }
  const J = f => JSON.parse(fs.readFileSync(P + 'assets/kubejs/cine/' + f + '.json', 'utf8')), T = JSON.parse(fs.readFileSync(path.join(__dirname, 'apoio_cine/escala.json'), 'utf8'))
  test('cada objeto de mão mede o que mede na vida real', () => {
    const malos = [], vistos = {}
    for (const o of T.objetos) {
      const v = J('bus_' + o.de).v, a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < v.length; i += 8) if (v[i + 5] == 21 + o.n) for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], v[i + k] / 100); b[k] = Math.max(b[k], v[i + k] / 100) }
      const m = a.map((x, k) => b[k] - x).sort((x, y) => y - x), tope = o.real[0] < 30 ? 1.3 : 1.1; assert.ok(T.fuentes[o.fuente], o.que); vistos[o.de] = 1
      m.forEach((x, k) => { if (o.real[k] >= 1 && (x / o.real[k] > tope + .005 || x / o.real[k] < .9)) malos.push(`${o.de}, ${o.que}: ${x.toFixed(1)} cm, en la vida real ${o.real[k]}`) })
    }
    assert.ok(Object.keys(vistos).length >= 8); assert.deepEqual(malos, [])
  })
  test('as pessoas medem o mesmo que o jogador', () => {
    for (const n of ['marksman', 'medic', 'miner', 'scavenger', 'athlete', 'ex_con', 'carpenter', 'electrician', 'diner_cook', 'odell', 'june']) { const v = J('bus_' + n).v; let a = 1e9, b = -1e9; for (let i = 0; i < v.length; i += 8) if (v[i + 5] < 17) { a = Math.min(a, v[i + 1]); b = Math.max(b, v[i + 1]) }; assert.ok((b - a) / 1e4 > 1.8 && (b - a) / 1e4 < 1.98, `${n} mide ${(b - a) / 1e4}`) }
  })
  test('REGRESSÃO: o motorista segura o volante, e o volante mede 51 cm', () => {
    const O = J('omnibus').v, c = [-.72, .98, -5.02], ang = 52 * Math.PI / 180, plano = p => { const x = p[0] - c[0], y = p[1] - c[1], z = -(p[2] - c[2]), r = y * Math.sin(ang) + z * Math.cos(ang), h = y * Math.cos(ang) - z * Math.sin(ang); return [Math.hypot(x, r), h] }; let R = 0
    for (let i = 0; i < O.length; i += 8) { const q = plano([O[i] / 1000, O[i + 1] / 1000, O[i + 2] / 1000]); if (Math.abs(q[1]) < .03 && q[0] < .3) R = Math.max(R, q[0]) }
    assert.ok(R > .235 && R < .27, `radio ${R}`)
    const D = J('bus_odell'), A = animacion(P + 'assets/kubejs/textures/cine/bus_odell_anim.png'), lejos = []
    for (const h of [HUESO_MANO.l, HUESO_MANO.r]) {
      const ps = []; let bajo = 1e9; for (let i = 0; i < D.v.length; i += 8) if (D.v[i + 5] == h) { ps.push([D.v[i] / 1e4, D.v[i + 1] / 1e4, D.v[i + 2] / 1e4]); bajo = Math.min(bajo, D.v[i + 1] / 1e4) }
      const f = ps.filter(p => p[1] < bajo + .01), m = [0, 1, 2].map(k => f.reduce((s, p) => s + p[k], 0) / f.length)
      for (let k = 0; k < D.clips.espera.n; k++) {
        const y = D.clips.espera.fila + k, q = [0, 1, 2, 3].map(j => A.v(y, h * 8 + j)), t = [4, 5, 6].map(j => A.v(y, h * 8 + j) * 3.2767), [a, b, d, w] = q, x = [b * m[2] - d * m[1], d * m[0] - a * m[2], a * m[1] - b * m[0]].map((n, i) => n + w * m[i]), r = [m[0] + 2 * (b * x[2] - d * x[1]) + t[0], m[1] + 2 * (d * x[0] - a * x[2]) + t[1], m[2] + 2 * (a * x[1] - b * x[0]) + t[2]]
        const g = plano([-.70 - r[0], r[1], -4.42 - r[2]]), l = Math.hypot(g[0] - .24, g[1]); if (l > .12) lejos.push([h, k, +l.toFixed(3)])
      }
    }
    assert.deepEqual(lejos.slice(0, 4), [])
  })
})

// Aconteceu no jogo: Math.PI não existe no Rhino do pack (dá NaN sem avisar). Uma var declarada num for não vale fora dele.
test('os scripts não usam o que o Rhino do pack não tem', () => {
  const alvos = ['client_scripts', 'server_scripts', 'startup_scripts'].flatMap(d => fs.readdirSync(P + d).filter(f => /^cine/.test(f)).map(f => P + d + '/' + f))
  const r = require('node:child_process').spawnSync(process.execPath, ['--expose-internals', path.join(__dirname, 'apoio_cine/rhino_alcance.js'), ...alvos], { encoding: 'utf8' }), avisos = r.stdout.split('\n').filter(l => /\.js(:\d+)?: /.test(l))
  assert.match(r.stdout, /\d+ avisos/)
  assert.deepEqual(avisos, [])
})

// Aconteceu num vídeo: last_watch_2.ogg chegava a +1,3 dB entre amostras e distorcia.
const FFMPEG = process.env.FFMPEG || 'C:/Program Files/ShareX/ffmpeg.exe'
describe('as pessoas são de Minecraft: caixas e pixels parelhos', () => {
  const A = P + 'assets/kubejs/', ids = ['marksman', 'medic', 'miner', 'scavenger', 'athlete', 'ex_con', 'carpenter', 'electrician', 'diner_cook', 'odell', 'june']
  const V = id => { const v = JSON.parse(fs.readFileSync(A + `cine/bus_${id}.json`, 'utf8')).v, r = []; for (let i = 0; i < v.length; i += 32) r.push([0, 1, 2, 3].map(k => v.slice(i + k * 8, i + k * 8 + 8))); return r }
  test('todas têm o rosto do estilo escolhido: 16 x 16 pixels e nariz que sobressai', () => ids.forEach(id => {
    const c = V(id), z = Math.max(...c.flat().filter(p => p[5] == 4 && p[1] / 1e4 / (.9375 / 16) > 26 && p[1] / 1e4 / (.9375 / 16) < 28.4 && Math.abs(p[0] / 1e4 / (.9375 / 16)) < .7).map(p => p[2] / 1e4 / (.9375 / 16))); assert.ok(z > 4.5 && z < 5.4, `${id}: nariz en ${z}`)
    const im = fs.readFileSync(A + `textures/cine/bus_${id}.png`), W = im.readUInt32BE(16), f = c.find(q => q.every(p => p[5] == 4 && Math.abs(p[2] / 1e4 / (.9375 / 16) - 4) < .01) && Math.abs(q[0][0] - q[2][0]) / 1e4 / (.9375 / 16) > 7.9); assert.equal(Math.round(Math.abs(f[0][3] - f[2][3]) / 8192 * W), 16, id)
  }))
  test('cada pessoa são caixas: poucas faces e todas retângulos', () => ids.forEach(id => {
    const c = V(id); assert.ok(c.length <= 260, `${id}: ${c.length} caras`)
    c.filter(q => q[0][5] < 17).forEach(q => { const d = (a, b) => Math.hypot(...[0, 1, 2].map(k => q[a][k] - q[b][k])); assert.ok(Math.abs(d(0, 1) - d(2, 3)) < 3 && Math.abs(d(1, 2) - d(3, 0)) < 3 && Math.abs(d(0, 2) - d(1, 3)) < 3, `${id}: una cara no es rectángulo`) })
  }))
  test('o corpo mede o mesmo que o jogador', () => ids.forEach(id => {
    const y = V(id).flat().filter(p => p[5] < 17).map(p => p[1] / 1e4 / (.9375 / 16)); assert.ok(Math.min(...y) > -.4 && Math.min(...y) < .1 && Math.max(...y) > 31.9 && Math.max(...y) < 32.7, `${id}: ${Math.min(...y)} a ${Math.max(...y)}`)
  }))
  test('os assentos estão na altura das pernas', () => assert.equal(JSON.parse(fs.readFileSync(A + 'cine/omnibus.json', 'utf8')).asientos, 1))
})

test('as pessoas de pé são seis corpos de caixas, da altura do jogador, e todas as cenas os usam', () => {
  const A = P + 'assets/kubejs/', cs = ['cine_abertura.js', 'cine_despertar.js'].map(f => fs.readFileSync(P + 'client_scripts/' + f, 'utf8'))
  for (let n = 0; n < 6; n++) {
    const j = JSON.parse(fs.readFileSync(A + `cine/still_${n}.json`, 'utf8')), y = {}; let alto = 0, cara = 0, nuca = 0
    assert.deepEqual(j.huesos.map(h => h.n), ['base', 'torso', 'head']); cs.forEach(c => assert.ok(c.includes(`'still_${n}'`)))
    j.huesos.forEach(h => { y[h.n] = (y[h.padre] || 0) + h.pivote[1]; for (let i = 0; i < h.v.length; i += 5) { alto = Math.max(alto, y[h.n] + h.v[i + 1]); assert.ok(y[h.n] + h.v[i + 1] > -0.03); if (h.n == 'head') { cara = Math.min(cara, h.v[i + 2]); nuca = Math.max(nuca, h.v[i + 2]) } } })
    assert.ok(alto > 1.75 && alto < 2.0, `still_${n} mide ${alto}`); assert.ok(j.huesos.reduce((s, h) => s + h.v.length / 20, 0) < 400)
    // a frente é -Z: o nariz e as sobrancelhas sobressaem dos 4 pixels da cabeça para esse lado
    assert.ok(cara < -0.24, `still_${n} mira para atrás`)
  }
})


test('os sons do prólogo e da despedida existem e duram o que a cena pode chegar a durar', () => {
  const S = JSON.parse(fs.readFileSync(P + 'assets/kubejs/sounds.json', 'utf8')), dur = n => { const b = fs.readFileSync(P + 'assets/kubejs/sounds/cine/' + n + '.ogg'), i = b.lastIndexOf('OggS'), h = b.indexOf('\x01vorbis', 0, 'latin1'); assert.ok(S['cine.' + n], n); return Number(b.readBigInt64LE(i + 6)) / b.readUInt32LE(h + 12) }
  const js = f => fs.readFileSync(P + 'client_scripts/' + f + '.js', 'utf8'), num = (t, k) => Number(new RegExp('\\b' + k + ': ([0-9.]+)').exec(t)[1]), p = js('cine_prologo'), d = js('cine_despertar')
  assert.ok(dur('thursday_1') >= num(p, 'ESPERA') + num(p, 'TOPE') - .1, 'a espera fica muda'); assert.ok(dur('thursday_2') >= num(p, 'DUR') - num(p, 'ESPERA')); assert.ok(dur('five_thirty_2') >= num(d, 'DUR') - num(d, 'SE_VAN') - .3)
})
test('nenhum som passa de -1 dBTP', { skip: !fs.existsSync(FFMPEG) && 'no hay ffmpeg' }, () => {
  const d = path.join(P, 'assets/kubejs/sounds/cine')
  const altos = fs.readdirSync(d).filter(f => f.endsWith('.ogg')).map(f => [f, Number(/Peak:\s+(-?[\d.]+)/.exec(require('node:child_process').spawnSync(FFMPEG, ['-hide_banner', '-i', path.join(d, f), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr)[1])])
  assert.ok(altos.length >= 10)
  assert.deepEqual(altos.filter(x => x[1] > -1), [])
})
