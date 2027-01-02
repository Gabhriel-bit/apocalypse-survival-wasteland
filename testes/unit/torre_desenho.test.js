// O desenho da Torre de Monitoramento no cliente: a arma não entra no bloco nas inclinações fortes, não some quando o bloco sai
// da tela, o clarão sai da ponta do cano e cada LED tem uma cor só.
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
const { carrega } = require('./ambiente')
const PACK = path.join(__dirname, '../../pack')
const MODELOS = path.join(PACK, 'kubejs/assets/kubejs/models/block')
const cliente = globais => carrega(['startup_scripts/torre_monitoramento.js', 'client_scripts/torre_monitoramento.js'], { cliente: true, globais })
const perto = (a, b, folga = 1e-6) => assert.ok(Math.abs(a - b) <= folga, a + ' x ' + b)
// um rifle visto de lado: cano, carregador embaixo, luneta em cima e coronha atrás do eixo
const RIFLE = [[0, 0.05, 0.9], [0.02, 0.01, 0.89], [0, -0.45, 0.2], [0, -0.45, 0.3], [0, 0.3, 0], [0, 0.3, 0.2], [0, 0, -0.45], [0, -0.1, -0.45]]

test('nada da arma entra na torre a 90°, nem para cima nem para baixo, e nivelada ela não sai do lugar', () => {
  const s = cliente(), parede = s.TMC.PIVO - 0.5
  const md = { boca: s.tmcPonta(RIFLE), fora: s.tmcTabela(s.tmcContorno(RIFLE), 1), dentro: s.tmcTabela(s.tmcContorno(RIFLE), -1) }
  assert.equal(s.tmcAfasta(md, 0, 0), 0)
  for (const [giro, lado] of [[0, 1], [180, -1]]) for (const pitch of [-90, 90]) {
    const d = s.tmcAfasta(md, giro, pitch)
    assert.ok(d > 0.1 && d < s.TMC_AFASTA.max, pitch + ': ' + d)
    for (const p of RIFLE) assert.ok(parede + d + lado * p[1] * Math.sign(pitch) >= 0, giro + '/' + pitch + ' ' + p)
  }
})
test('o garfo avança aos poucos: nunca mais de 3 cm por grau', () => {
  const s = cliente(), ct = s.tmcContorno(RIFLE), md = { fora: s.tmcTabela(ct, 1), dentro: s.tmcTabela(ct, -1) }
  for (const giro of [0, 50, 180]) for (let g = -90; g < 90; g++) assert.ok(Math.abs(s.tmcAfasta(md, giro, g + 1) - s.tmcAfasta(md, giro, g)) < 0.03, giro + ' ' + g)
})
test('arma sem medida fica como antes: no eixo, com a boca perto de onde a bala nasce', () => {
  const s = cliente()
  assert.equal(s.tmcAfasta(null, 0, 90), 0)
  assert.equal(s.tmcAfasta({ boca: [0, 0, 1], fora: null, dentro: null }, 0, 90), 0)
})
test('a medida fica guardada por arma e acessórios; sem modelo ainda, tenta de novo', () => {
  const s = cliente(), arma = mira => ({ getNbt: () => ({ getString: k => (k == 'GunId' ? 'tacz:ak47' : ''), getCompound: k => ({ getCompound: () => ({ getString: () => (k == 'AttachmentSCOPE' ? mira : '') }) }) }) })
  let pontos = [], vezes = 0
  s.global.mede = () => { vezes++; return pontos }; s.roda('tmcPontos = () => global.mede()')
  assert.equal(s.tmcMedida(arma('')).fora, null)
  pontos = RIFLE
  const md = s.tmcMedida(arma(''))
  assert.ok(md.fora); assert.equal(s.tmcMedida(arma('')), md); assert.equal(vezes, 2)
  assert.notEqual(s.tmcMedida(arma('tacz:scope_8x')), md); assert.equal(vezes, 3)
})
test('a boca acompanha a face, o giro, a inclinação e o avanço do garfo', () => {
  const s = cliente(), md = { boca: [0, 0, 1], fora: null, dentro: null }
  for (const fc of s.TMC.FACES) {
    const frente = s.tmcBoca(md, fc, fc.yaw, 0), cima = s.tmcBoca(md, fc, fc.yaw, -90), baixo = s.tmcBoca(md, fc, fc.yaw, 90)
    perto(frente[0], 0.5 + fc.dx * (s.TMC.PIVO + 1)); perto(frente[1], s.TMC.PIVO_Y); perto(frente[2], 0.5 + fc.dz * (s.TMC.PIVO + 1))
    perto(cima[1], s.TMC.PIVO_Y + 1); perto(baixo[1], s.TMC.PIVO_Y - 1); perto(cima[0], 0.5 + fc.dx * s.TMC.PIVO)
  }
  const tab = [0.3, 0.3]; while (tab.length < 37) tab.push(0.3)
  perto(s.tmcBoca({ boca: [0, 0, 1], fora: tab, dentro: tab }, s.TMC.FACES[1], s.TMC.FACES[1].yaw, 90)[0], 0.5 + s.TMC.PIVO + 0.3)
})
test('a ponta é o ponto mais à frente, com silenciador ou sem', () => {
  const s = cliente()
  perto(s.tmcPonta(RIFLE)[2], 0.9)
  perto(s.tmcPonta(RIFLE.concat([[0.03, 0.05, 1.3], [-0.03, 0.05, 1.3]]))[2], 1.3)
  perto(s.tmcPonta(RIFLE.concat([[0.03, 0.05, 1.3], [-0.03, 0.05, 1.3]]))[0], 0)
})
test('cada aviso do servidor é um som, um recuo e um clarão na ponta do cano, e sem aviso não há nenhum', () => {
  const feitas = []
  const Client = { particleEngine: { createParticle: (tipo, x, y, z, vx, vy, vz) => { const p = { x, y, z, v: [vx, vy, vz], setLifetime(n) { this.vida = n } }; feitas.push(p); return p } } }
  const s = cliente({ Client }), sons = []; s.global.som = (...a) => sons.push(a); s.roda('tmcSom = (...a) => global.som(...a)')
  const t = s.tmcTorre({ getPos: () => ({ getX: () => 10, getY: () => 64, getZ: () => 20 }) })
  const avisa = (x, f) => s.dispara('NetworkEvents.dataReceived', { data: { getInt: k => ({ x, y: 64, z: 20, f })[k] } }, s.TMC.CANAL_TIRO)
  avisa(10, 1)
  assert.equal(feitas.length, 0, 'sem arma não há clarão')
  t.medida[1] = { boca: [0, 0, 1], fora: null, dentro: null }; t.pitch[1] = 0
  avisa(11, 1)
  assert.equal(feitas.length, 0, 'torre que este cliente não conhece')
  avisa(10, 1)
  assert.equal(feitas.length, 2); assert.equal(sons.length, 2); assert.deepEqual(sons[1].slice(1), [1, 10, 64, 20])      // o primeiro foi o da face sem arma
  assert.deepEqual([...t.recuo], [0, 1, 0, 0])
  for (const p of feitas) { perto(p.x, 10.5 + s.TMC.PIVO + 1); perto(p.z, 20.5); assert.ok(p.vida >= 3 && p.vida <= 6); assert.deepEqual(p.v, [0, 0, 0]) }
  assert.deepEqual(s.log.error, [])
  assert.doesNotMatch(fs.readFileSync(path.join(PACK, 'kubejs/server_scripts/torre_monitoramento.js'), 'utf8'), /sendParticles/)
})
test('a face escondida pelo TaCZ, encolhida a zero longe da arma, não conta na medida', () => {
  const s = cliente()
  assert.ok(s.tmcArea([[0, 0, 0], [0, 0, 0.1], [0, 0.1, 0.1], [0, 0.1, 0]]) > 0.009)
  assert.equal(s.tmcArea([[0, 9, 0], [0, 9, 0], [0, 9, 0], [0, 9, 0]]), 0)
})
test('a caixa de desenho do .sm cobre a arma: sem ela o MBD2 só desenha a torre com o bloco na tela', () => {
  const b = fs.readFileSync(path.join(PACK, 'ldlib/assets/mbd2/machine/torre_monitoramento.sm'))
  const em = b.indexOf('renderingBox')
  assert.ok(em > 0)
  const le = k => { const i = b.indexOf(k, em); assert.ok(i > 0 && i - em < 300, k); return b.readDoubleBE(i + k.length) }
  for (const e of ['X', 'Y', 'Z']) { assert.ok(le('min' + e) <= -2.5, 'min' + e); assert.ok(le('max' + e) >= 3.5, 'max' + e) }
})
test('as peças da torre têm modelo, e nenhuma face pega cor de fora da própria textura', () => {
  const s = cliente()
  const nomes = fs.readdirSync(MODELOS).filter(f => f.startsWith('torre_'))
  assert.ok(nomes.includes('torre_haste.json'))
  for (const f of nomes) for (const el of JSON.parse(fs.readFileSync(path.join(MODELOS, f), 'utf8')).elements || []) for (const [lado, face] of Object.entries(el.faces)) {
    // sem uv o Minecraft usa a posição do elemento, que passa de 16 quando a peça sai do bloco
    const uv = face.uv || { up: [el.from[0], el.from[2], el.to[0], el.to[2]], down: [el.from[0], el.from[2], el.to[0], el.to[2]], north: [el.from[0], el.from[1], el.to[0], el.to[1]], south: [el.from[0], el.from[1], el.to[0], el.to[1]] }[lado] || [el.from[2], el.from[1], el.to[2], el.to[1]]
    for (const v of uv) assert.ok(v >= 0 && v <= 16, f + ' ' + lado + ' ' + uv)
  }
  assert.ok(s)
})
