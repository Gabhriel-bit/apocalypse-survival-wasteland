// Quanto patinam os pés de um modelo: há contato quando a sola está a menos de 2,5 cm do chão, e patinar é o que se move no mundo o ponto
// mais parado da sola enquanto há contato. mide(modelo, quadros por segundo, dur, estado(t) -> {p, giro, pose}, piso(x, z))
const fs = require('fs'), G = Math.PI / 180
const mul = (a, b) => a.map((_, i) => { const r = i / 4 | 0, c = i % 4; return a[r * 4] * b[c] + a[r * 4 + 1] * b[4 + c] + a[r * 4 + 2] * b[8 + c] + a[r * 4 + 3] * b[12 + c] })
const T = (x, y, z) => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z, 0, 0, 0, 1], RX = a => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0, 0, 0, 0, 1] }
const RY = a => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, 0, 0, 0, 1] }, RZ = a => { const c = Math.cos(a), s = Math.sin(a); return [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1] }
const ap = (m, v) => [0, 1, 2].map(i => m[i * 4] * v[0] + m[i * 4 + 1] * v[1] + m[i * 4 + 2] * v[2] + m[i * 4 + 3])
// as mesmas contas que o jogo faz
function huesos(d, e) { const M = {}; for (const h of d.huesos) { const k = (e.pose || {})[h.n], p = h.pivote, o = k || [0, 0, 0, 0, 0, 0]; M[h.n] = [h.padre == null ? mul(T(...e.p), RY((e.giro || 0) * G)) : M[h.padre], T(p[0] + o[3], p[1] + o[4], p[2] + o[5]), RZ(o[2]), RY(o[1]), RX(o[0])].reduce(mul) } return M }
function clip(d, nome, t) { const a = d.anims[nome], r = {}; t %= a.dur; for (const h in a.huesos) { const k = a.huesos[h]; let i = 0; while (i < k.length - 2 && k[i + 1][0] < t) i++; const f = (t - k[i][0]) / (k[i + 1][0] - k[i][0]); r[h] = k[i].slice(1).map((v, j) => v + (k[i + 1][j + 1] - v) * f) } return r }
function suelas(d) { const r = {}; for (const l of ['l', 'r']) { const h = d.huesos.find(h => h.n == 'foot_' + l) || d.huesos.find(h => h.n == 'shin_' + l), v = []; for (let i = 0; i < h.v.length; i += 5) v.push(h.v.slice(i, i + 3)); const y = Math.min(...v.map(q => q[1])), s = v.filter(q => q[1] < y + .02).sort((a, b) => a[2] - b[2]); r[l] = { h: h.n, p: [s[0], s[s.length - 1]] } } return r }
function mide(d, fps, dur, estado, piso = () => 0, lim = .025) {
  const S = suelas(d), n = Math.round(dur * fps), r = { cm_por_metro: 0, max_cm_s: 0, hunde_cm: 0, contacto: 0, metros: 0, rodilla: 0 }; let a = null, pa = null, ha = null
  for (let i = 0; i <= n; i++) {
    const e = estado(i / fps), M = huesos(d, e), q = {}; for (const l in S) q[l] = S[l].p.map(p => ap(M[S[l].h], p)); if (pa) r.metros += Math.hypot(e.p[0] - pa[0], e.p[2] - pa[2])
    let toca = false
    for (const l in S) { for (const p of q[l]) r.hunde_cm = Math.max(r.hunde_cm, 100 * (piso(p[0], p[2]) - p[1])); if (!a) continue; const m = q[l].map((p, j) => { const b = a[l][j]; return p[1] - piso(p[0], p[2]) < lim && b[1] - piso(b[0], b[2]) < lim ? Math.hypot(p[0] - b[0], p[2] - b[2]) : 1e9 }), x = Math.min(...m); if (x < 1e9) { toca = true; r.cm_por_metro += 100 * x; r.max_cm_s = Math.max(r.max_cm_s, 100 * x * fps) } }
    if (toca) r.contacto++; a = q; pa = e.p
  }
  r.cm_por_metro /= Math.max(.01, r.metros); r.contacto /= n; return r
}
module.exports = { mide, huesos, clip, suelas, ap }
if (require.main === module) { const [m, an, v] = process.argv.slice(2), d = JSON.parse(fs.readFileSync(m, 'utf8')); console.log(an, 'a', v, 'm/s:', Object.entries(mide(d, 60, 12, t => ({ p: [0, 0, -v * t], giro: 0, pose: clip(d, an, t) }))).map(([k, x]) => k + ' ' + x.toFixed(2)).join('; ')) }
