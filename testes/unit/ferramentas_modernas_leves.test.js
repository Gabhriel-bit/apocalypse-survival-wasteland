// Ferramentas leves: no chão e na mão dos outros o jogo desenha um modelo com menos faces.  node --test testes/unit/ferramentas_modernas_leves.test.js
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path')
const W = path.join(__dirname, '../../pack/resourcepacks/Apocalypse Survival - World/assets'), A = W.replace('World', 'Ambiente')
const acha = f => fs.existsSync(`${A}/${f}`) ? `${A}/${f}` : `${W}/${f}`
const le = p => { const [n, r] = p.includes(':') ? p.split(':') : ['minecraft', p]; return JSON.parse(fs.readFileSync(acha(`${n}/models/${r}.json`), 'utf8')) }
const faces = m => m.elements.reduce((s, e) => s + Object.keys(e.faces).length, 0)
const FORA = ['ground', 'thirdperson_righthand', 'thirdperson_lefthand'], D = path.join(__dirname, 'dados')
const IDS = fs.readdirSync(D).filter(f => /^ferramentas_modernas_\d+\.json$/.test(f)).flatMap(f => Object.keys(JSON.parse(fs.readFileSync(path.join(D, f), 'utf8'))))
const TODOS = [...new Set(IDS.flatMap(id => { const p = id.replace(':', ':item/'); return [p, ...(le(p).overrides || []).map(o => o.model)] }))]
const visto = (m, onde) => m.loader == 'forge:separate_transforms' ? le((m.perspectives[onde] || m.base).parent) : m.elements ? m : le(m.parent)
const total = []
for (const p of TODOS) test(p, () => {
  const m = le(p), cheio = visto(m, 'firstperson_righthand'), n = faces(cheio); assert.ok(n <= 340, `na mão: ${n} faces`); total.push(faces(visto(m, 'ground'))); if (n <= 110 && faces(visto(m, 'ground')) == n) return   // já é simples
  for (const l of FORA) {
    const v = visto(m, l); assert.ok(faces(v) <= n * .85, `${l}: ${faces(v)} faces de ${n}`); assert.ok(faces(v) <= 230, `${l}: ${faces(v)} faces`); assert.ok(v.display[l], 'falta a postura ' + l)
    for (const e of v.elements) for (let i = 0; i < 3; i++) assert.ok(e.from[i] >= -16 && e.to[i] <= 32 && e.from[i] < e.to[i], 'caixa válida')
    for (const t of Object.values(v.textures)) { const [ns, r] = t.split(':'); assert.ok(fs.existsSync(`${W}/${ns}/textures/${r}.png`), 'textura ' + t) }
    // mesmo tamanho nos dois modelos: a ferramenta não encolhe ao cair no chão
    const lado = x => Math.max(...[0, 1, 2].map(i => Math.max(...x.elements.map(e => e.to[i])) - Math.min(...x.elements.map(e => e.from[i])))) * x.display[l].scale[0]
    assert.ok(Math.abs(lado(v) / lado(cheio) - 1) <= .08, `${l}: ${(lado(v) / 16).toFixed(2)} m contra ${(lado(cheio) / 16).toFixed(2)} m`)
  }
  for (const l of ['firstperson_righthand', 'firstperson_lefthand', 'fixed']) assert.equal(faces(visto(m, l)), n, 'na própria mão e na moldura, o modelo completo')
})
// um item plano do Minecraft tem umas 45 faces: com muitas peças no chão é a média que pesa
test('média no chão', () => { const m = total.reduce((a, b) => a + b, 0) / total.length; assert.ok(total.length >= 80 && m <= 100, `${m.toFixed(0)} faces em média`) })

// O que se vê de cada modelo: pontos pintados (o transparente não conta) em metros, com a cor.
const zlib = require('node:zlib')
const PNG = {}, imagem = f => PNG[f] || (PNG[f] = (() => {
  const b = fs.readFileSync(f), w = b.readUInt32BE(16), h = b.readUInt32BE(20), d = [], tipo = b[25]; let paleta, tr
  assert.equal(b[24], 8, 'PNG de 8 bits')
  for (let i = 8; i < b.length;) { const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8), c = b.subarray(i + 8, i + 8 + n); if (t == 'IDAT') d.push(c); if (t == 'PLTE') paleta = c; if (t == 'tRNS') tr = c; i += n + 12 }
  const q = { 6: 4, 2: 3, 3: 1 }[tipo], r = zlib.inflateSync(Buffer.concat(d)), l = w * q, o = Buffer.alloc(l * h)
  for (let y = 0; y < h; y++) for (let x = 0, f = r[y * (l + 1)]; x < l; x++) {
    const a = x >= q ? o[y * l + x - q] : 0, c = y ? o[(y - 1) * l + x] : 0, e = x >= q && y ? o[(y - 1) * l + x - q] : 0, p = a + c - e, [A, C, E] = [a, c, e].map(v => Math.abs(p - v))
    o[y * l + x] = r[y * (l + 1) + 1 + x] + [0, a, c, (a + c) >> 1, A <= C && A <= E ? a : C <= E ? c : e][f]
  }
  return { w, h, cor: (x, y) => { const i = (y * w + x) * q; return q == 1 ? [...paleta.subarray(o[i] * 3, o[i] * 3 + 3), tr && o[i] < tr.length ? tr[o[i]] : 255] : [o[i], o[i + 1], o[i + 2], q == 4 ? o[i + 3] : 255] } }
})())
const CANTO = { north: [[1, 1, 0], [-1, 0, 0], [0, -1, 0]], south: [[0, 1, 1], [1, 0, 0], [0, -1, 0]], west: [[0, 1, 0], [0, 0, 1], [0, -1, 0]], east: [[1, 1, 1], [0, 0, -1], [0, -1, 0]], up: [[0, 1, 0], [1, 0, 0], [0, 0, 1]], down: [[0, 0, 1], [1, 0, 0], [0, 0, -1]] }
const pontos = (m, passo) => {
  const s = m.display.thirdperson_righthand.scale[0] / 16, r = []
  for (const e of m.elements) for (const [lado, f] of Object.entries(e.faces)) {
    const [c, a, b] = CANTO[lado], t = e.to.map((v, i) => v - e.from[i]), na = Math.ceil(Math.abs(a.reduce((x, v, i) => x + v * t[i], 0)) * s / passo) + 1, nb = Math.ceil(Math.abs(b.reduce((x, v, i) => x + v * t[i], 0)) * s / passo) + 1
    let k = f.texture; while (k[0] == '#') k = m.textures[k.slice(1)]
    const [ns, arq] = k.split(':'), im = imagem(`${W}/${ns}/textures/${arq}.png`), R = e.rotation, [i, j] = R ? { x: [1, 2], y: [2, 0], z: [0, 1] }[R.axis] : [], g = R && R.angle * Math.PI / 180
    assert.ok(!f.rotation, 'face sem giro de textura')
    for (let x = 0; x <= na; x++) for (let y = 0; y <= nb; y++) {
      const u = .001 + .998 * x / na, v = .001 + .998 * y / nb, q = im.cor(Math.min(im.w - 1, Math.floor((f.uv[0] + u * (f.uv[2] - f.uv[0])) * im.w / 16)), Math.min(im.h - 1, Math.floor((f.uv[1] + v * (f.uv[3] - f.uv[1])) * im.h / 16)))
      if (q[3] <= 25) continue
      const p = [0, 1, 2].map(n => e.from[n] + (c[n] + a[n] * u + b[n] * v) * t[n])
      if (R) { const d = p[i] - R.origin[i], h = p[j] - R.origin[j]; p[i] = R.origin[i] + d * Math.cos(g) - h * Math.sin(g); p[j] = R.origin[j] + d * Math.sin(g) + h * Math.cos(g) }
      r.push([p.map(n => n * s), q])
    }
  }
  return r
}
const partes = m => {
  const V = .004, S = new Set(pontos(m, .003).map(([p]) => p.map(n => Math.floor(n / V)).join())); let n = 0
  while (S.size) { const [a] = S, c = [a]; S.delete(a); for (const q of c) { const [x, y, z] = q.split(',').map(Number); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const w = `${x + i},${y + j},${z + k}`; if (S.delete(w)) c.push(w) } } n += c.length >= 8 }
  return n
}
// parte com ferrugem em cada décimo do comprimento
const ferrugem = m => { const P = pontos(m, .006), r = [0, 1, 2].map(i => P.reduce(([a, b], [p]) => [Math.min(a, p[i]), Math.max(b, p[i])], [9, -9])), e = r.map(([a, b]) => b - a).reduce((a, v, i, t) => v > t[a] ? i : a, 0), S = Array.from({ length: 10 }, () => [0, 0]); for (const [p, [R, G, B]] of P) { const b = S[Math.min(9, Math.floor((p[e] - r[e][0]) / (r[e][1] - r[e][0]) * 10))]; b[0] += R > 90 && R < 190 && R > G * 1.8 && G > B * 1.3; b[1]++ } return S.map(b => b[0] / Math.max(1, b[1])) }
const LEVES = TODOS.map(p => [p, visto(le(p), 'firstperson_righthand'), visto(le(p), 'thirdperson_righthand')]).filter(([, a, b]) => faces(a) != faces(b))
test('o modelo leve não solta partes: ponta da fita, estribo da besta', () => {
  // os passadores de linha da vara têm 1 cm e podem ficar soltos; não se nota
  const soltas = LEVES.filter(([p, a, b]) => !/fishing_rod/.test(p) && partes(b) > 1 && partes(b) > partes(a)).map(([p]) => p); assert.deepEqual(soltas, [])
})
test('a ferrugem fica no mesmo lugar nos dois modelos', () => {
  const L = LEVES.map(([p, a, b]) => { const x = ferrugem(a), y = ferrugem(b); return [p, Math.max(...x.map((c, i) => Math.abs(c - y[i])))] }).sort((a, b) => b[1] - a[1])
  if (process.env.VER) console.log(L.slice(0, 16).map(([p, d]) => `${p} ${(d * 100).toFixed(0)}`).join('\n'))
  assert.deepEqual(L.filter(([, d]) => d > .3).map(([p]) => p), [])
})
test('a lateral da fita tem uma cor por fora e outra no furo, sem listras de madeira', () => {
  const m = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../../pack/resourcepacks/Apocalypse Survival - World/assets/sophisticatedstorage/models/item/apoc/packing_tape_leve.json'), 'utf8'))
  const u = new Set(m.elements.flatMap(e => Object.entries(e.faces).filter(([k]) => !/north|south/.test(k)).map(([, f]) => f.uv.join()))); require('node:assert').equal(u.size, 2)
})
