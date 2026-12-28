// Objetos do saque com modelo próprio: arquivos, limites do jogo, tamanho na mão, relógio e bússola.  node --test testes/unit/saque.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const W = path.join(__dirname, '../../pack/resourcepacks/Apocalypse Survival - World/assets'), REAL = JSON.parse(fs.readFileSync(path.join(__dirname, 'dados/saque.json'), 'utf8'))
const modelo = id => { const [n, r] = id.split(':'); return JSON.parse(fs.readFileSync(`${W}/${n}/models/item/${r}.json`, 'utf8')) }, curto = m => m.replace(':item/', ':')
const achata = m => m.parent ? { ...achata(modelo(curto(m.parent))), ...m, textures: { ...achata(modelo(curto(m.parent))).textures, ...m.textures } } : m

function confere(id) {
  const m = achata(modelo(id)); assert.ok(m.elements.length > 0)
  for (const t of Object.values(m.textures)) { const [n, r] = t.split(':'); assert.ok(fs.existsSync(`${W}/${n}/textures/${r}.png`), t) }
  for (const e of m.elements) { for (let i = 0; i < 3; i++) assert.ok(e.from[i] >= -16 && e.to[i] <= 32 && e.from[i] <= e.to[i]); for (const f of Object.values(e.faces)) { assert.ok(m.textures[f.texture.slice(1)], f.texture); assert.ok(f.uv.every(v => v >= 0 && v <= 16)) } }
  for (const v of ['thirdperson_righthand', 'firstperson_righthand', 'ground', 'gui', 'fixed']) assert.ok(m.display[v], 'falta ' + v)
  return m
}
test('69 objetos', () => assert.equal(Object.keys(REAL).length, 69))
for (const id of Object.keys(REAL)) test(id, () => {
  // o que é muito pequeno vai a 0,16 m para se distinguir; o resto, no máximo 1,45 vez o real
  const m = confere(id), lado = i => Math.max(...m.elements.map(e => e.to[i])) - Math.min(...m.elements.map(e => e.from[i])), mao = Math.max(lado(0), lado(1), lado(2)) / 16 * m.display.thirdperson_righthand.scale[0] * .9375
  assert.ok(mao >= .08 && mao <= Math.max(.2, REAL[id] * 1.45), `na mão mede ${mao.toFixed(2)} m; o real é ${REAL[id]}`)
})
test('o relógio marca as 24 horas', () => {
  const o = modelo('minecraft:clock').overrides; assert.equal(o.length, 24)
  o.forEach(p => confere(curto(p.model)))
  // o valor do jogo segue a curva do sol (DimensionType.timeOfDay): dividir o dia em 24 partes iguais atrasa o relógio à tarde
  const sol = t => { const d = (((t / 24000 - .25) % 1) + 1) % 1; return d + (.5 - Math.cos(d * Math.PI) / 2 - d) / 3 }
  for (let m = 0; m < 1440; m += 10) {
    const v = sol((m / 60 * 1000 - 6000 + 24000) % 24000), q = o.filter(p => p.predicate['minecraft:time'] <= v).pop(), h = q.model.includes('clock_') ? +q.model.slice(-2) : 12
    assert.equal(h, Math.floor(m / 60), `às ${Math.floor(m / 60)}:${m % 60} o relógio marca ${h}`)
  }
  assert.equal(new Set(o.map(p => p.model)).size, 24)
})
test('a bússola aponta 16 rumos, sem buraco na volta', () => {
  const o = modelo('minecraft:compass').overrides; o.forEach(p => confere(curto(p.model))); assert.equal(new Set(o.map(p => p.model)).size, 16)
  const a = o.map(p => p.predicate['minecraft:angle']); assert.equal(a[0], 0); a.forEach((v, i) => assert.ok(!i || v > a[i - 1])); assert.equal(o.at(-1).model, o[0].model)
})
// lê um PNG RGBA de 8 bits, para olhar a cor pintada em cada face
function png(f) {
  const b = fs.readFileSync(f), w = b.readUInt32BE(16), h = b.readUInt32BE(20), P = []; assert.deepEqual([b[24], b[25], b[28]], [8, 6, 0], 'PNG RGBA de 8 bits')
  for (let i = 8; i < b.length;) { const n = b.readUInt32BE(i); if (b.toString('latin1', i + 4, i + 8) == 'IDAT') P.push(b.subarray(i + 8, i + 8 + n)); i += n + 12 }
  const d = require('zlib').inflateSync(Buffer.concat(P)), o = Buffer.alloc(w * h * 4), l = w * 4
  for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) {
    const a = x > 3 ? o[y * l + x - 4] : 0, c = y ? o[(y - 1) * l + x] : 0, e = x > 3 && y ? o[(y - 1) * l + x - 4] : 0, p = a + c - e, k = [Math.abs(p - a), Math.abs(p - c), Math.abs(p - e)]
    o[y * l + x] = d[y * (l + 1) + 1 + x] + [0, a, c, (a + c) >> 1, k[0] <= k[1] && k[0] <= k[2] ? a : k[1] <= k[2] ? c : e][d[y * (l + 1)]]
  }
  return (u, v) => [...o.subarray((Math.floor(v / 16 * h) * w + Math.floor(u / 16 * w)) * 4).subarray(0, 4)]
}
test('a ponta da agulha é vermelha nos 16 rumos, e aponta para o rumo certo', () => {
  const ids = ['minecraft:compass', ...Array.from({ length: 15 }, (_, i) => `minecraft:apoc/compass_${String(i + 1).padStart(2, '0')}`)]
  ids.forEach((id, i) => {
    const m = achata(modelo(id)), cor = png(`${W}/minecraft/textures/${m.textures.t.split(':')[1]}.png`)
    const partes = m.elements.filter(e => Math.abs(e.from[1] - 3) < 1e-6 && Math.abs(e.to[1] - 3.35) < .02); assert.equal(partes.length, 2, id)
    const lado = partes.map(e => { const q = e.faces.up.uv, [r, g] = cor((q[0] + q[2]) / 2, (q[1] + q[3]) / 2); return r > g * 1.6 })
    assert.deepEqual(lado.filter(Boolean).length, 1, id + ' uma ponta vermelha'); const e = partes[lado.indexOf(true)]
    // centro da metade vermelha, girado como o jogo gira: 0 é para cima, sentido do relógio
    let x = (e.from[0] + e.to[0]) / 2 - 8, z = (e.from[2] + e.to[2]) / 2 - 8; const a = (e.rotation ? e.rotation.angle : 0) * Math.PI / 180
    ;[x, z] = [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)]
    const rumo = (Math.atan2(x, -z) * 180 / Math.PI + 360) % 360, d = Math.abs(rumo - i * 22.5); assert.ok(Math.min(d, 360 - d) < 1, `${id} aponta ${rumo.toFixed(1)}`)
  })
})
// o ícone inteiro cabe na casa de 16 pixels
test('nenhum ícone sai da casa do inventário', () => {
  const R = (p, g) => { const [a, b, c] = g.map(v => v * Math.PI / 180); let [x, y, z] = p; [x, y] = [x * Math.cos(c) - y * Math.sin(c), x * Math.sin(c) + y * Math.cos(c)]; [x, z] = [x * Math.cos(b) + z * Math.sin(b), -x * Math.sin(b) + z * Math.cos(b)]; return [x, y * Math.cos(a) - z * Math.sin(a)] }
  const EIXO = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, fora = []
  for (const id of Object.keys(REAL)) {
    const m = achata(modelo(id)), g = m.display.gui, t = g.translation || [0, 0, 0], P = []
    for (const e of m.elements) for (const x of [e.from[0], e.to[0]]) for (const y of [e.from[1], e.to[1]]) for (const z of [e.from[2], e.to[2]]) {
      let p = [x, y, z]
      if (e.rotation) { const o = e.rotation.origin, k = EIXO[e.rotation.axis], a = e.rotation.angle * Math.PI / 180, v = p.map((n, i) => n - o[i]), c = Math.cos(a), s = Math.sin(a), pr = v[0] * k[0] + v[1] * k[1] + v[2] * k[2], cr = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]]; p = v.map((n, i) => n * c + cr[i] * s + k[i] * pr * (1 - c) + o[i]) }
      const [u, w] = R(p.map(n => (n - 8) * g.scale[0]), g.rotation); P.push(Math.abs(u + t[0]), Math.abs(w + t[1]))
    }
    const q = Math.max(...P); if (q > 8.35) fora.push(`${id} ${q.toFixed(2)}`)
  }
  assert.deepEqual(fora, [])
})
test('a lã branca muda só como item; o bloco fica como estava', () => assert.ok(!fs.existsSync(`${W}/minecraft/models/block/white_wool.json`)))
