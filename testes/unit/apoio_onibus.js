// Quanto da tela a gente do ônibus tapa colada na câmera, com as figuras, os ossos e os gestos de verdade.
// tapa(estado) mede um quadro; caminhos() lista tudo o que a câmera faz: entrada, passos A e D, olhadas pela janela inteiras e cortadas, e a descida.
const fs = require('fs'), zlib = require('zlib')
module.exports = (K, g, V) => {
g.G = g.BUSG; g.V = V
function png(f) { const b = fs.readFileSync(f), W = b.readUInt32BE(16), H = b.readUInt32BE(20), d = []; let i = 8; while (i < b.length) { const n = b.readUInt32BE(i), t = b.toString('latin1', i + 4, i + 8); if (t == 'IDAT') d.push(b.subarray(i + 8, i + 8 + n)); i += 12 + n }
  const r = zlib.inflateSync(Buffer.concat(d)), L = W * 4, o = Buffer.alloc(L * H); for (let y = 0; y < H; y++) { const q = r[y * (L + 1)]; for (let x = 0; x < L; x++) { const A = x > 3 ? o[y * L + x - 4] : 0, B = y ? o[(y - 1) * L + x] : 0, C = x > 3 && y ? o[(y - 1) * L + x - 4] : 0, P = A + B - C, a = Math.abs(P - A), e = Math.abs(P - B), z = Math.abs(P - C); o[y * L + x] = r[y * (L + 1) + 1 + x] + [0, A, B, (A + B) >> 1, a <= e && a <= z ? A : e <= z ? B : C][q] } }
  return (y, k) => ((o[y * L + k * 2] << 8 | o[y * L + k * 2 + 1]) - 32768) / 32767 }
const M = {}; [...g.G.ids, 'odell'].forEach(n => { const D = JSON.parse(fs.readFileSync(`${K}/assets/kubejs/cine/bus_${n}.json`, 'utf8')); M[n] = { v: D.v, c: D.clips, a: png(`${K}/assets/kubejs/textures/cine/bus_${n}_anim.png`), h: {} }; for (let i = 5; i < D.v.length; i += 8) { M[n].h[D.v[i]] = 1; M[n].h[D.v[i + 1]] = 1 } })
const fila = (C, t) => C.fila + Math.min(C.n - 1, Math.max(0, C.bucle ? (t * C.fps) % (C.n - 1) : t * C.fps))
function figura(q) {                     // vértices já no mundo; o giro da cabeça para os lados não conta
  const m = M[q.id], y = Math.round(fila(m.c[q.clip], q.t)), w = q.mezcla === undefined || !q.desde ? 1 : q.mezcla, y2 = w < 1 ? Math.round(fila(m.c[q.desde[0]], q.desde[1])) : 0, B = {}
  for (const h in m.h) { let a = [0, 1, 2, 3].map(j => m.a(y, h * 8 + j)), p = [4, 5, 6].map(j => m.a(y, h * 8 + j) * 3.2767); if (w < 1) { const r = [0, 1, 2, 3].map(j => m.a(y2, h * 8 + j)), s = a.reduce((x, v, j) => x + v * r[j], 0) < 0 ? -1 : 1; a = a.map((v, j) => s * r[j] * (1 - w) + v * w); p = p.map((v, j) => m.a(y2, h * 8 + 4 + j) * 3.2767 * (1 - w) + v * w) } const n = Math.hypot(...a); B[h] = a.map(v => v / n).concat(p) }
  const o = new Float64Array(m.v.length / 8 * 3), S = Math.sin(q.giro * Math.PI / 180), C = Math.cos(q.giro * Math.PI / 180)
  for (let i = 0, k = 0; i < m.v.length; i += 8, k += 3) { const x = m.v[i] / 1e4, yy = m.v[i + 1] / 1e4, z = m.v[i + 2] / 1e4, W = m.v[i + 7] / 255; let X = 0, Y = 0, Z = 0
    for (const [h, pe] of [[m.v[i + 5], W], [m.v[i + 6], 1 - W]]) { if (pe <= 0) continue; const [a, b, d, e, px, py, pz] = B[h], ux = b * z - d * yy + e * x, uy = d * x - a * z + e * yy, uz = a * yy - b * x + e * z; X += pe * (x + 2 * (b * uz - d * uy) + px); Y += pe * (yy + 2 * (d * ux - a * uz) + py); Z += pe * (z + 2 * (a * uy - b * ux) + pz) }
    const f = Math.max(0, Y + q.p[1] - .42); o[k] = X * C + Z * S + q.p[0] + (q.inclina || 0) * f * (.6 + .6 * f); o[k + 1] = Y + q.p[1]; o[k + 2] = -X * S + Z * C + q.p[2] }
  return o
}
const NX = 24, NY = 14, CERCA = .38
function tapa(e) {                       // fração da tela com algo a menos de CERCA metros, e quem
  const F = [0, 1, 2].map(i => e.mira[i] - e.cam[i]), l = Math.hypot(...F); F.forEach((v, i) => F[i] = v / l); const r = Math.hypot(F[0], F[2]), R = [-F[2] / r, 0, F[0] / r], U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]], th = Math.tan(e.fov * Math.PI / 360), D = new Float64Array(NX * NY).fill(9), Q = new Array(NX * NY)
  for (const q of e.gente) { if (!M[q.id] || Math.hypot(q.p[0] - e.cam[0], q.p[2] - e.cam[2]) > 1.3) continue; const v = figura(q)
    for (let i = 0; i < v.length; i += 12) for (const [a, b, d] of [[0, 3, 6], [0, 6, 9]]) {
      const p = [a, b, d].map(j => [v[i + j] - e.cam[0], v[i + j + 1] - e.cam[1], v[i + j + 2] - e.cam[2]]); if (p.every(x => x[0] * F[0] + x[1] * F[1] + x[2] * F[2] < 0) || Math.min(...p.map(x => Math.hypot(...x))) > 1) continue
      const A = p[0], E1 = [0, 1, 2].map(k => p[1][k] - A[k]), E2 = [0, 1, 2].map(k => p[2][k] - A[k]), N = [E1[1] * E2[2] - E1[2] * E2[1], E1[2] * E2[0] - E1[0] * E2[2], E1[0] * E2[1] - E1[1] * E2[0]], NA = N[0] * A[0] + N[1] * A[1] + N[2] * A[2]; if (Math.abs(NA) > CERCA * 1.6 * Math.hypot(...N)) continue
      for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const sx = (2 * (x + .5) / NX - 1) * th * 16 / 9, sy = (1 - 2 * (y + .5) / NY) * th, d0 = F[0] + R[0] * sx + U[0] * sy, d1 = F[1] + R[1] * sx + U[1] * sy, d2 = F[2] + R[2] * sx + U[2] * sy, nd = N[0] * d0 + N[1] * d1 + N[2] * d2; if (Math.abs(nd) < 1e-9) continue; const t = NA / nd, n = y * NX + x; if (t < .02 || t > CERCA || t > D[n]) continue
        const X = d0 * t - A[0], Y = d1 * t - A[1], Z = d2 * t - A[2], c1 = Y * E2[2] - Z * E2[1], c2 = Z * E2[0] - X * E2[2], c3 = X * E2[1] - Y * E2[0], N2 = N[0] ** 2 + N[1] ** 2 + N[2] ** 2, u = (c1 * N[0] + c2 * N[1] + c3 * N[2]) / N2, k1 = E1[1] * Z - E1[2] * Y, k2 = E1[2] * X - E1[0] * Z, k3 = E1[0] * Y - E1[1] * X, w = (k1 * N[0] + k2 * N[1] + k3 * N[2]) / N2; if (u >= 0 && w >= 0 && u + w <= 1) { D[n] = t; Q[n] = q.id } } } }
  let n = 0, m = {}; D.forEach((d, i) => { if (d < 9) { n++; m[Q[i]] = (m[Q[i]] || 0) + 1 } }); return [n / D.length, Object.entries(m).sort((a, b) => b[1] - a[1]).map(x => x[0])[0] || '', Math.min(...D)]
}
const L = [], G = (i, t0, fin) => ({ [i]: fin === undefined ? { t0 } : { t0, fin } }), N = 9
for (let j = 0; j < N; j++) L.push([`entrada > ${j}`, t => g.busEstado({ t, de: -1, a: j, t0: 2.6, gestos: {}, aire: 1 }), 2.6, 5.6])
for (let i = 0; i < N; i++) for (const s of [1, -1]) for (const h of [9, 18.4, 28, 46.5]) for (const lleva of [1.2, 7]) { const j = (i + s + N) % N, d = g.busDura(i, j), an = { de: i, a: i, t0: h - lleva - .9 }; L.push([`${i} > ${j} aos ${h} s, depois de ${lleva}`, t => g.busEstado({ t, de: i, a: j, t0: h, antes: an, gestos: G(i, h - lleva, h + .2), aire: 1 }), h, h + d + .3]) }
for (let i = 0; i < N; i++) for (const v of g.V) L.push([`olhada ${v[0]} de ${i}`, t => g.busEstado({ t, de: i, a: i, t0: 0, gestos: G(i, 1), aire: 1 }), v[0], v[0] + v[1]])
for (let i = 0; i < N; i++) for (const v of [g.V[0], g.V[1], g.V[3]]) for (const u of [.3, .5, .7]) for (const s of [1, -1]) { const h = v[0] + v[1] * u, j = (i + s + N) % N; L.push([`olhada ${v[0]} cortada em ${u * 100} % de ${i} > ${j}`, t => g.busEstado({ t, de: i, a: j, t0: h, antes: { de: i, a: i, t0: 0 }, gestos: G(i, 1, h + .2), aire: 1 }), h, h + g.busDura(i, j) + .3]) }
for (let i = 0; i < N; i++) for (const h of [9, 16.3, 26, 47]) L.push([`desce ${i} aos ${h} s`, t => g.busEstado({ t, de: i, a: i, t0: 0, gestos: G(i, 1), aire: 1, elige: { i, t0: h } }), h, h + 7.4])
return { tapa, caminhos: L }
}
