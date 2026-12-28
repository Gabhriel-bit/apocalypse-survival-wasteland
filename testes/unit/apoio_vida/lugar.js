// Prueba personas_lugar.js con lugares de verdad (lugares/*.json, recortes de un mundo guardado) y dibuja lo que encontró.
// node lugar.js parada_9001 [x y z] [radio]
const fs = require('fs'), path = require('path'), vm = require('vm')
const RAIZ = process.env.APOC_RAIZ || path.join(__dirname, '../../..'), F = path.join(RAIZ, 'pack/kubejs/server_scripts/personas_lugar.js')
// lo que no choca. En el juego lo dice el bloque; acá, su nombre
const SUELTO = /:air$|:cave_air$|grass$|fern|_sign$|dead_bush|flower|floor_grime|button|vine|cobweb|rubble_low|hangingclothes|curtain|glassshards|blackboard|calendar|corkboard|mirror|wastepaper|_leaves_|potatoes|wheat|carrots|beetroots|lever|torch|cup|newspaper|book$|bottle|poster|rail$|low_plate|carpet|^minecraft:snow$|roundlamps|exhaustfan|ventilationopening/
const LADO = { south: 0, west: 90, north: 180, east: 270 }
function mundo(nombre) {
  const m = JSON.parse(fs.readFileSync(path.join(__dirname, 'lugares', nombre + '.json'), 'utf8')); if (!m.b) { m.b = []; for (let i = 0; i < m.r.length; i += 2) for (let n = m.r[i + 1]; n > 0; n--) m.b.push(m.r[i]) }
  const pal = m.pal.map(t => { const [id, ...p] = t.split('|'), o = Object.fromEntries(p.map(q => q.split('='))); const pu = /_door$|:door_\d+$/.test(id), s = o.libre ? o.libre == '1' : SUELTO.test(id) && !/grass_block/.test(id); return { id, libre: s, piso: !s && !pu, puerta: pu, abierta: o.open == 'true', lado: LADO[o.facing], techo: !/:air$|glass_pane|_sign$/.test(id) && !s } })
  const i = (x, y, z) => { x -= m.x; y -= m.y; z -= m.z; return x < 0 || y < 0 || z < 0 || x >= m.n || z >= m.n || y >= m.h ? -1 : (y * m.n + z) * m.n + x }, aire = { id: 'minecraft:air', libre: true, piso: false }
  const en = (x, y, z) => { const k = i(x, y, z); return Object.assign({}, k < 0 ? aire : pal[m.b[k]]) }
  return { m, en, cielo: (x, y, z) => { for (; y < m.y + m.h; y++) if (en(x, y, z).techo) return false; return true }, suelo: id => id == 'minecraft:farmland' ? 'huerta' : '' }
}
function explora(nombre, c, R) { const g = { console }; g.global = g; vm.createContext(g); vm.runInContext(fs.readFileSync(F, 'utf8'), g); const L = mundo(nombre); c = c || L.m.c; const C = g.LUGAR.nuevo(c[0], c[1], c[2], R || 14, L); let v = 0; while (!g.LUGAR.paso(C, () => true)) v++; return { LG: g.LUGAR, C, L, vueltas: v } }
module.exports = { explora, mundo }
if (require.main === module) {
  const [n, x, y, z, R] = process.argv.slice(2), { LG, C, L, vueltas } = explora(n, x && [x, y, z].map(Number), Number(R || 14)), S = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (let c = C.z - C.R; c <= C.z + C.R; c++) { let f = ''; for (let a = C.x - C.R; a <= C.x + C.R; a++) { let q = null; for (const d of [0, 1, -1, 2, -2]) q = q || C.cel[a + ',' + (C.y + d) + ',' + c]; f += a == C.x && c == C.z ? '@' : q ? (q.cielo ? S[q.r].toLowerCase() : S[q.r]) : C.puertas.some(p => p.x == a && p.z == c) ? '+' : L.en(a, C.y, c).libre ? ' ' : '#' } console.log(f) }
  console.log(C.n + ' casillas, ' + C.reg.length + ' cuartos ' + C.reg.map((r, i) => S[i] + (r.cielo ? ' afuera ' : ' ') + r.n).join(', ') + ', ' + vueltas + ' vueltas, techo ' + C.techo)
  for (const t in C.sit) console.log(t + ': ' + C.sit[t].map(s => (s.bloque || '').replace(/^\w+:/, '') + ' ' + (s.bx === undefined ? [Math.floor(s.x), s.y, Math.floor(s.z)] : [s.bx, s.by, s.bz]).join(',') + (s.cielo ? ' (afuera)' : '')).join(' | '))
}
