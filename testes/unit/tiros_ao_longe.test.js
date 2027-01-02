// Tiros ao longe: quando soam, onde, quem é chamado e que o som existe.  node --test testes/unit/tiros_ao_longe.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm')
const K = path.join(__dirname, '../../pack/kubejs'), le = p => fs.readFileSync(path.join(K, p), 'utf8'), SV = le('server_scripts/tiros_ao_longe.js'), CL = le('client_scripts/tiros_ao_longe_som.js')
const modulo = c => { const m = { exports: {} }; vm.runInNewContext(c, { module: m, global: {}, Math, console }); return m.exports }
const T = modulo(SV), S = modulo(CL), sorte = s => () => (s = (s * 16807) % 2147483647) / 2147483647

test('de 12 a 25 minutos de dia, de 7 a 14 de noite', () => {
  as.deepEqual([0, 1].map(a => T.tirEspera(false, a) / 1200), [12, 25]); as.deepEqual([0, 1].map(a => T.tirEspera(true, a) / 1200), [7, 14])
})
test('a mesma série nunca sai duas vezes seguidas, e todas saem', () => {
  const r = sorte(7); let antes = ''; const vistas = new Set()
  for (let i = 0; i < 2000; i++) { const k = T.tirSerie(i % 2 == 0, antes, r()); as.ok(T.TIR_SERIES[k], k); as.notEqual(k, antes); vistas.add(k); antes = k }
  as.equal(vistas.size, Object.keys(T.TIR_SERIES).length)
})
test('o que atrai fica entre 90 e 160 blocos do jogador mais próximo; o resto, mais longe; e muda de lado', () => {
  const r = sorte(11), l = [{ x: 0, z: 0 }, { x: 120, z: 40 }]; let lado = null, achou = 0
  for (let i = 0; i < 1000; i++) {
    const atrai = i % 3 == 0, o = T.tirOnde(l, atrai, lado, r); if (!o) continue
    const d = Math.min(...l.map(p => Math.hypot(p.x - o.x, p.z - o.z))); as.ok(atrai ? d >= 90 && d <= 160 : d >= 190 && d <= 380, 'a ' + d)
    if (lado != null) as.ok(Math.cos(o.lado - lado) <= 0.5); lado = o.lado; achou++
  }
  as.ok(achou > 950, achou)
})
test('de perto se ouve mais que de longe e a gravação não se repete', () => {
  as.equal(S.tisComo(95).g, 'perto'); as.equal(S.tisComo(200).g, 'longe'); for (let d = 90; d < 480; d += 10) { const v = S.tisComo(d).v; as.ok(v >= 0.25 && v <= 1, d + ': ' + v) }
  as.ok(S.tisComo(100).v > S.tisComo(160).v && S.tisComo(200).v > S.tisComo(360).v)
  const u = {}; let a = ''; const r = sorte(3); for (let i = 0; i < 300; i++) { const q = S.tisQual('fuzil', 'longe', u, r()); as.notEqual(q, a); a = q }
})
test('toda arma das séries tem as seis gravações, em mono, com legenda nos três idiomas', () => {
  const sons = JSON.parse(le('assets/apocalypse_tiros/sounds.json')), L = ['en_us', 'es_es', 'pt_br'].map(l => JSON.parse(le('assets/apocalypse_tiros/lang/' + l + '.json')))
  const armas = new Set(Object.values(T.TIR_SERIES).flatMap(s => s.l.map(q => q[1])))
  for (const a of armas) for (const g of ['perto', 'longe']) for (const i of [1, 2, 3]) {
    const e = sons[a + '.' + g + i]; as.ok(e, a + '.' + g + i); L.forEach(l => as.ok(l[e.subtitle], e.subtitle))
    const b = fs.readFileSync(path.join(K, 'assets/apocalypse_tiros/sounds', e.sounds[0].name.split(':')[1] + '.ogg')), v = b.indexOf('\x01vorbis', 0, 'latin1'); as.equal(b[v + 11], 1, 'canais de ' + e.sounds[0].name)
  }
})

// o servidor de mentira: um relógio, jogadores e o que cada um recebeu
function mundo(op = {}) {
  const ouve = {}, erros = [], recebe = []; let agora = 0
  const ev = n => new Proxy({}, { get: (_, q) => (a, f) => { (ouve[n + '.' + q] = ouve[n + '.' + q] || []).push(f || a) } })
  const jog = (nome, x, z, q = {}) => ({ x, y: q.y ?? 70, z, stats: { getPlayTime: () => q.jogado ?? 99999 }, level: { dimension: q.dim || 'minecraft:overworld', getHeight: () => 70 }, isAlive: () => true, isSpectator: () => false, isSleeping: () => !!q.dorme, getUuid: () => nome, sendData: (c, d) => recebe.push([nome, c, d, agora]) })
  const server = { getTickCount: () => agora, players: op.players ? op.players(jog) : [jog('a', 0, 0)] }, global = { cineOcupado: () => !!op.cena, ENC: { a: op.encontro || null } }
  const c = { global, Math: Object.create(Math, { random: { value: sorte(op.sorte || 5) } }), JSON, Number, String, console: { info() {}, error: e => erros.push(String(e)) }, Java: { loadClass: () => ({ MOTION_BLOCKING_NO_LEAVES: 1 }) }, PS: { horda: () => !!op.horda, hora: () => op.relogio ? agora % 24000 : op.hora ?? 6000 }, ServerEvents: ev('S'), EntityEvents: ev('E') }
  Object.getOwnPropertyNames(Math).forEach(k => { if (k != 'random') Object.defineProperty(c.Math, k, { value: Math[k] }) }); vm.runInNewContext(SV, c)
  const chamadas = []; global.DISPAROS.oyen.push((s, d) => chamadas.push(d)); if (op.quebra) global.DISPAROS.oyen.unshift(() => { throw Error('x') })
  return { erros, recebe, chamadas, server, fere: nome => ouve['E.hurt'].forEach(f => f({ entity: { getUuid: () => nome }, server })), anda(t) { for (const fim = agora + t; agora < fim; agora++) ouve['S.tick'].forEach(f => f({ server })) } }
}
test('em dez horas de dia soam de 24 a 50 séries, e perto de um terço chama os infectados', () => {
  const m = mundo(); m.anda(720000); as.deepEqual(m.erros, []); as.ok(m.recebe.length >= 24 && m.recebe.length <= 50, m.recebe.length); const q = m.chamadas.length / m.recebe.length; as.ok(q > .12 && q < .6, q)
  m.chamadas.forEach(d => { as.equal(d.dim, 'minecraft:overworld'); as.equal(d.alcance, 96); as.ok(d.dura > 0 && Number.isInteger(d.x) && Number.isInteger(d.z)) })
})
for (const [n, op] of Object.entries({ 'com cena aberta': { cena: true }, 'num encontro': { encontro: { x: 0 } }, 'em noite de horda': { horda: true }, 'com alguém dormindo': { players: j => [j('a', 0, 0, { dorme: true })] }, 'nos primeiros dez minutos de quem chega': { players: j => [j('a', 0, 0, { jogado: 5000 })] }, 'debaixo da terra': { players: j => [j('a', 0, 0, { y: 30 })] }, 'em outra dimensão': { players: j => [j('a', 0, 0, { dim: 'minecraft:the_nether' })] } }))
  test('não soa ' + n, () => { const m = mundo(op); m.anda(120000); as.equal(m.recebe.length, 0); as.equal(m.chamadas.length, 0); as.deepEqual(m.erros, []) })
test('não soa em combate, e volta depois', () => {
  const m = mundo(); for (let i = 0; i < 300; i++) { m.fere('a'); m.anda(200) } as.equal(m.recebe.length, 0); m.anda(60000); as.ok(m.recebe.length > 0)
})
test('quem está a mais de 480 blocos não ouve, e uma escuta que falha não cala as outras', () => {
  const m = mundo({ players: j => [j('a', 0, 0), j('longe', 5000, 0, { y: 30 })], quebra: true }); m.anda(720000); as.ok(m.recebe.every(r => r[0] == 'a')); as.ok(m.chamadas.length > 0); as.ok(m.erros.every(e => e.includes('escuta')))
})
test('com o relógio andando, por minuto de noite soa mais que por minuto de dia', () => {
  const m = mundo({ relogio: true }); m.anda(24000 * 200); const n = m.recebe.filter(r => r[3] % 24000 >= 13000 && r[3] % 24000 < 23000).length, d = m.recebe.length - n, noite = n / (200 * 10000 / 72000), dia = d / (200 * 14000 / 72000)
  as.ok(noite > dia * 1.4 && noite < 7 && dia > 2.5, 'por hora: noite ' + noite.toFixed(1) + ', dia ' + dia.toFixed(1)); console.log('por hora: noite ' + noite.toFixed(1) + ', dia ' + dia.toFixed(1))
})
