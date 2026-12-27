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
  const elegido = () => { const t = new Tag(), d = new Tag(); d.m.personaje = 'medic'; t.m.apoc_cine = d; return t }      // é de noite
  const novo = (n, o) => { const p = Object.assign({ persistentData: elegido(), server: sv, level: sv.nivel, getBoundingBox: () => ({ inflate: () => 0 }), distanceToSqr(o) { return (this.x - o.x) ** 2 + (this.z - o.z) ** 2 }, clearFire() { this.fuego = false }, latency: 0, tickCount: 9999, hurtTime: 0, dedo: [], x: 0, y: 64, z: 0, jogado: 0, suelo: true, golpe: null, vehiculo: false, vivo: true, tele: 0, fuego: false,
    getUuid: () => n, getUsername: () => n, isAlive() { return this.vivo }, isSpectator: () => false, isPassenger() { return this.vehiculo }, isSleeping: () => false, isOnFire() { return this.fuego }, isInLava: () => false, isInWater: () => false, onGround() { return this.suelo }, getAbilities: () => ({ flying: false }),
    getLastHurtByMob() { return this.golpe }, getLastHurtByMobTimestamp() { return this.golpe }, getX() { return this.x }, getY() { return this.y }, getZ() { return this.z }, teleportTo(x, y, z) { this.x = x; this.y = y; this.z = z; this.tele++ }, setAirSupply() {}, getMaxAirSupply: () => 300, sendData(_, d) { this.dedo.push(d) } }, o); p.stats = { getPlayTime: () => p.jogado }; sv.on[n] = p; return p }
  const manda = (p, d) => { const t = new Tag(); t.m = d; s.ev['N.dataReceived']({ player: p, data: t }); if (d.a == 'listo' && !p.lento) manda(p, { a: 'firme' }) }   // lento: su juego todavía no corre parejo
  const pasa = seg => { for (let i = 0; i < seg * 20; i++) { s.reloj.t += 50; s.ev['S.tick']({ server: sv }) } }
  const abre = p => p.dedo.filter(d => d.a == 'abre'), sale = p => { delete sv.on[p.getUuid()]; s.ev['P.loggedOut']({ player: p }) }
  beforeEach(() => { sv = { on: {}, bichos: [], nivel: { getDayTime: () => sv.hora, getEntitiesWithin: () => sv.bichos.filter(b => !b.fuera) }, hora: 20000, persistentData: new Tag(), getPlayerList: () => ({ getPlayer: u => sv.on[u] || null, getPlayers: () => Object.values(sv.on) }) }; s = carrega('server_scripts/cine.js') })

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
  test('se outro jogador luta ao lado, os zumbis dele não somem', () => { const a = novo('a'), b = novo('b', { golpe: 9999 }); manda(a, { a: 'listo' }); pasa(5); const z = { isLiving: () => true, isMonster: () => true, hasCustomName: () => false, isPersistenceRequired: () => false, removeWhenFarAway: () => true, getTarget: () => b, discard() { this.fuera = true } }; sv.bichos.push(z); pasa(1); assert.ok(!z.fuera) })
  test('uma cena inteira manda poucos pacotes', () => { const a = novo('a'); manda(a, { a: 'listo' }); pasa(39); manda(a, { a: 'fim', modo: 'vista' }); pasa(20); assert.ok(a.dedo.length <= 21, a.dedo.length) })
  test('com outra tela aberta tempo demais volta para a espera sem gastar a vez', () => { const a = novo('a'); manda(a, { a: 'listo' }); pasa(5); manda(a, { a: 'fim', modo: 'tarde' }); assert.equal(a.persistentData.getCompound('apoc_cine').getInt('opening'), 0); pasa(45); assert.equal(abre(a).length, 2) })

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


describe('o código real do cliente com um Minecraft simulado', () => {
  // qualquer classe de Java responde a qualquer coisa; anota os erros que o código captura e os textos que desenha
  function cliente(idioma) {
    const cosa = n => new Proxy(function () {}, { get: (o, k) => k === Symbol.toPrimitive ? h => h === 'string' ? n : 1 : k === 'toString' ? () => n : k === 'valueOf' ? () => 1 : cosa(n + '.' + String(k)), apply: () => cosa(n + '()'), construct: () => cosa(n), set: () => true })
    const r = { ahora: 5e6, errores: [], dichos: new Set(), mandado: [], ev: {}, dibujos: 0, rect: [], W: 640, H: 360 }, A = P + 'assets/', lang = JSON.parse(fs.readFileSync(A + 'apocalypse_cine/lang/' + (idioma || 'en_us') + '.json', 'utf8'))
    // a escala da tela é seguida de verdade: os retângulos ficam anotados em pixels de interface, e as letras com o tamanho
    const pila = [1]; r.letras = []; r.items = []; r.faltan = []
    const pose = { pushPose() { pila.push(pila[pila.length - 1]) }, popPose() { pila.pop(); assert.ok(pila.length > 0) }, scale(x) { pila[pila.length - 1] *= x }, translate() {} }, esc = r.esc = () => pila[pila.length - 1]
    const g = new Proxy({}, { get: (_, k) => k == 'guiWidth' ? () => r.W : k == 'guiHeight' ? () => r.H : k == 'pose' ? () => pose : k == 'renderFakeItem' ? (s, x) => r.items.push([s.i, x]) : k == 'fill' ? (...a) => { assert.ok(a.every(Number.isFinite), 'fill ' + a); r.rect.push(a.map((v, i) => i < 4 ? v * esc() : v)) } : cosa('g.' + String(k)) })
    const pl = { isAlive: () => true, sendData: (c, d) => r.mandado.push(d), hurtTime: 0, containerMenu: { containerId: 0 }, input: {}, getRandom: () => 0, getGameProfile: () => ({ getName: () => 'Jogador_1234567' }), getYaw: () => 0, getPitch: () => 0, displayClientMessage: t => r.dichos.add('>' + t.getString()) }, cl = { player: pl, screen: null, options: { hideGui: false, showSubtitles: () => ({ get: () => true }), getSoundSourceVolume: () => 1, languageCode: idioma || 'en_us' }, getSoundManager: () => r.sm, getTextureManager: () => cosa('tm'),
      getMainRenderTarget: () => ({ width: 1280, height: 720, frameBufferId: 1, bindWrite() {} }), setScreen: x => { cl.screen = x }, getCameraEntity: () => pl, getWindow: () => ({ getWindow: () => 1 }), getFps: () => 60, isPaused: () => false, font: cosa('font'), level: { getDayTime: () => 23867 } }
    r.suena = []; r.sm = { play: s => r.suena.push(s.n), stop: s => r.suena.push('-' + s.n), pause: () => r.suena.push('-pausa'), resume() {}, updateSourceVolume() {} }
    const oye = n => new Proxy({}, { get: (_, k) => (...a) => { (r.ev[n + '.' + k] = r.ev[n + '.' + k] || []).push(a[a.length - 1]) } }), G = { CINE: { CANAL: 'x', activa: false, erro: {}, cabina: cosa('cabina'), sh: cosa('sh'), post: cosa('post') }, cineErro: (d, e) => r.errores.push(d + ': ' + (e.stack || e)) }
    const faltan = { v: [0, 0, 0, 0, 0, 0, 0, 255] }, c = { global: G, console: { info() {}, error(m) { r.errores.push(m) } }, Client: cl, Java: { loadClass: cosa }, Item: { exists: () => false, of: (i, n) => ({ i, n, withNBT() { return this }, isEmpty: () => r.faltan.includes(i) }) }, ClientEvents: oye('C'), NetworkEvents: oye('N'),
      JsonIO: { readString: f => { const q = P + String(f).replace('kubejs/', ''); return fs.existsSync(q) ? fs.readFileSync(q, 'utf8') : JSON.stringify(faltan) } }, Text: { of: x => ({ s: String(x), font() { return this }, getVisualOrderText() { return this.s }, getString() { return this.s } }), translate: k => ({ getString: () => { assert.ok(lang[k] !== undefined, 'falta el texto ' + k); return lang[k] } }) } }
    vm.createContext(c); c.__r = r; vm.runInContext('Date.now = () => __r.ahora', c)
    vm.runInContext(['cine_dibujo', 'cine_paso', 'cine_abertura'].map(n => P + 'client_scripts/' + n + '.js').filter(f => fs.existsSync(f)).map(f => fs.readFileSync(f, 'utf8')).join('\n') + `
      ;cineLargo = c => { __r.dichos.add(c.s); return c.s.length * 4.6 }; cineLetra = (g, c) => { __r.dichos.add(c.s); __r.letras.push([c.s, __r.esc() * 11]) }; this.__v = n => eval(n)`, c)
    const pinta = () => c.__v('cPinta')(g), tick = () => { r.ev['C.tick'].forEach(f => f({})) }
    return Object.assign(r, { c, v: n => c.__v(n), g, cl, G, dato: d => r.ev['N.dataReceived'].forEach(f => f({ data: { getString: k => d[k] || '', getDouble: k => d[k] || 0 } })), tecla: k => { G.cineTecla(k, true); G.cineTecla(k, false) },
      pasa: seg => { for (let i = 0; i < seg * 20; i++) { r.ahora += 50; tick(); if (G.CINE.activa) { r.rect = []; pinta() } } } })
  }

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


// Nada maior do que na vida real. A tabela, com as fontes, está em apoio_cine/escala.json


// Aconteceu no jogo: Math.PI não existe no Rhino do pack (dá NaN sem avisar). Uma var declarada num for não vale fora dele.
test('os scripts não usam o que o Rhino do pack não tem', () => {
  const alvos = ['client_scripts', 'server_scripts', 'startup_scripts'].flatMap(d => fs.readdirSync(P + d).filter(f => /^cine/.test(f)).map(f => P + d + '/' + f))
  const r = require('node:child_process').spawnSync(process.execPath, ['--expose-internals', path.join(__dirname, 'apoio_cine/rhino_alcance.js'), ...alvos], { encoding: 'utf8' }), avisos = r.stdout.split('\n').filter(l => /\.js(:\d+)?: /.test(l))
  assert.match(r.stdout, /\d+ avisos/)
  assert.deepEqual(avisos, [])
})

// Aconteceu num vídeo: last_watch_2.ogg chegava a +1,3 dB entre amostras e distorcia.
const FFMPEG = process.env.FFMPEG || 'C:/Program Files/ShareX/ffmpeg.exe'

test('as pessoas de pé são seis corpos de caixas, da altura do jogador, e todas as cenas os usam', () => {
  const A = P + 'assets/kubejs/', cs = ['cine_abertura.js'].map(f => fs.readFileSync(P + 'client_scripts/' + f, 'utf8'))
  for (let n = 0; n < 6; n++) {
    const j = JSON.parse(fs.readFileSync(A + `cine/still_${n}.json`, 'utf8')), y = {}; let alto = 0, cara = 0, nuca = 0
    assert.deepEqual(j.huesos.map(h => h.n), ['base', 'torso', 'head']); cs.forEach(c => assert.ok(c.includes(`'still_${n}'`)))
    j.huesos.forEach(h => { y[h.n] = (y[h.padre] || 0) + h.pivote[1]; for (let i = 0; i < h.v.length; i += 5) { alto = Math.max(alto, y[h.n] + h.v[i + 1]); assert.ok(y[h.n] + h.v[i + 1] > -0.03); if (h.n == 'head') { cara = Math.min(cara, h.v[i + 2]); nuca = Math.max(nuca, h.v[i + 2]) } } })
    assert.ok(alto > 1.75 && alto < 2.0, `still_${n} mide ${alto}`); assert.ok(j.huesos.reduce((s, h) => s + h.v.length / 20, 0) < 400)
    // a frente é -Z: o nariz e as sobrancelhas sobressaem dos 4 pixels da cabeça para esse lado
    assert.ok(cara < -0.24, `still_${n} mira para atrás`)
  }
})


test('nenhum som passa de -1 dBTP', { skip: !fs.existsSync(FFMPEG) && 'no hay ffmpeg' }, () => {
  const d = path.join(P, 'assets/kubejs/sounds/cine')
  const altos = fs.readdirSync(d).filter(f => f.endsWith('.ogg')).map(f => [f, Number(/Peak:\s+(-?[\d.]+)/.exec(require('node:child_process').spawnSync(FFMPEG, ['-hide_banner', '-i', path.join(d, f), '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf8' }).stderr)[1])])
  assert.ok(altos.length >= 4)
  assert.deepEqual(altos.filter(x => x[1] > -1), [])
})
