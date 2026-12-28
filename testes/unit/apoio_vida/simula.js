// Simulador de personas, fuera del juego. Corre la mente real (personas_mente.js y personas_vidas*.js) en un lugar dibujado con letras:
// paredes, puertas, ventanas, lámpara y muebles de verdad. Camina casilla por casilla, ve y oye con límites. Sale el diario de cada persona.
// node simula.js <escena> <persona> [semilla] [horas]      escenas: normal, infectados, horda, ayuda, molesta
// node simula.js todo                                      las cinco escenas de los tres lugares, con 20 semillas, y un resumen de fallas
const fs = require('fs'), path = require('path'), vm = require('vm')
const RAIZ = process.env.APOC_RAIZ || path.join(__dirname, '../../..'), D = path.join(RAIZ, 'pack/kubejs/server_scripts')
const T = JSON.parse(fs.readFileSync(path.join(RAIZ, 'pack/kubejs/assets/apocalypse_side/lang/es_es.json'), 'utf8'))
const txt = k => T['apocalypse.side.' + k] || T[k] || '(' + k + ')'

// # pared  D puerta  V ventana  . piso bajo techo  , afuera  y muebles: c silla  b cama  k cocina  m mesa  a despensa  L lámpara  e escondite
// F fila  O ómnibus  h huerta  s sitio propio  M mula  t tendedero  X salida lejos
const LUGARES = {
  parada: { nombre: 'la parada de Larkin', gente: ['odell', 'toby'], mapa: [
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',X,,,,,,,,,,,,,,,,,,,,,,,,,,,X,,',
    ',,,,,,F,F,F,F,F,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',,,,,,F,F,F,F,F,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,,,,,,,,,########V####,,',
    ',,,,,,,,,,,,,,,,,#b..#..c.m..#,,',
    ',,OOOOOO,,,,,,,,,#...D.......#,,',
    ',,O,,,,,,,,,,,,,,V.b.#...L...V,,',
    ',,,,,,,,,,,,,,,,,#e..#k.a..c.#,,',
    ',,,,,,,,,,,,,,,,,#######D##D##,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,,,,,,hhh,,,,s,,,,,,,,,,',
    ',X,,,,,,,,,,,,,,,,,,,,,,,,,,,X,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,'], donde: { odell: [22, 8], toby: [19, 8] } },
  casa: { nombre: 'la casa de Ruth, en Larkin', gente: ['ruth', 'caleb'], mapa: [
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',X,,,,,,,,,,,,,,,,,,,,,,,,,,,X,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',,,,,,,######V######V####,,,,,,,',
    ',,,,,,,#b...#....m.c....#,,,,,,,',
    ',,,,,,,V.b..D....c......V,,,,,,,',
    ',,,,,,,#....#..........L#,,,,,,,',
    ',,,,,,,#e...#a..k.....e.#,,,,,,,',
    ',,,,,,,##V#####D######D##,,,,,,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,tttt,,,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',X,,,,,,,,,,,,,,,,,,,,,,,,,,,X,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,'], donde: { ruth: [18, 5], caleb: [16, 6] } },
  escuela: { nombre: 'la escuela de Cinder Gap', gente: ['nadine', 'farrow'], mapa: [
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',X,,,,,,,,,,,,,,,,,,,,,,,,,,,X,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',,,,#####V####V#####V######,,,,,',
    ',,,,#s...c......#b...b....#,,,,,',
    ',,,,#..m........D.........V,,,,,',
    ',,,,V.c.....L...#........e#,,,,,',
    ',,,,#a....k..c..#..c.a....#,,,,,',
    ',,,,#e..........#....L....#,,,,,',
    ',,,,###D#####V#######D#####,,,,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
    ',,,,,,,,,M,,,,,,,,,,,,,,,,,,,,,,',
    ',X,,,,,,,,,,,,,,,,,,,,,,,,,,,X,,',
    ',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,'], donde: { nadine: [7, 6], farrow: [12, 6] } }
}
const TIPO = { c: 'silla', b: 'cama', k: 'cocina', m: 'mesa', a: 'despensa', L: 'lampara', e: 'escondite', F: 'fila', O: 'omnibus', h: 'huerta', s: 'mostrador', M: 'mula', t: 'tendedero', X: 'lejos', V: 'ventana', D: 'puerta' }
const NOMBRE = { odell: 'Odell', toby: 'Toby', ruth: 'Ruth', caleb: 'Caleb', nadine: 'Nadine', farrow: 'Farrow' }
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }
const hora = t => { const m = Math.floor((t % 24000) * 0.06) + 360; return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') }

function carga(semilla) {
  const base = { console, HIST: null }; base.global = base; vm.createContext(base)
  fs.readdirSync(D).filter(f => /^personas_(mente|voces|vidas\w*)\.js$/.test(f)).map(f => fs.readFileSync(path.join(D, f), 'utf8')).sort((a, b) => /priority: (-?\d+)/.exec(b)[1] - /priority: (-?\d+)/.exec(a)[1]).forEach(s => vm.runInContext(s, base))
  base.MENTE.azar = azar(semilla); base.MENTE.todo = true; return base.MENTE
}
const DX = [[1, 0], [-1, 0], [0, 1], [0, -1]]
function simula(lugar, escena, semilla, horas) {
  const MN = carga(semilla), L = LUGARES[lugar], R = azar(semilla * 7 + 3), g = L.mapa.map(f => f.split('')), H = g.length, W = g[0].length
  const M = { t: 24000 * (escena == 'horda' ? 7 : escena == 'diez' ? 1 : 2), luz: false, dichasC: [], dichasF: [], puertas: {}, zombis: [], charlas: {}, enCharla: null, dichas: {}, fallas: {}, jug: null, res: {}, cocina: 0, lluvia: false }
  const falla = (k, q) => { (M.fallas[k] = M.fallas[k] || []).push(hora(M.t) + ' ' + q) }
  const en = (x, z) => z < 0 || x < 0 || z >= H || x >= W ? '#' : g[z][x], solido = (x, z) => '#V'.includes(en(x, z)), bajo = (x, z) => !',FOhMtXs'.includes(en(x, z)) || en(x, z) == 's' && lugar == 'escuela'
  const cerrada = (x, z) => en(x, z) == 'D' && M.puertas[x + ',' + z] !== 'abierta'
  // línea libre: cuenta paredes y puertas cerradas; la ventana deja ver
  const linea = (x0, z0, x1, z1) => { let n = Math.max(Math.abs(x1 - x0), Math.abs(z1 - z0)) * 2, p = 0, a = ''; for (let i = 1; i < n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), z = Math.round(z0 + (z1 - z0) * i / n), k = x + ',' + z; if (k == a) continue; a = k; if (en(x, z) == '#' || cerrada(x, z)) p++ } return p }
  const sit = {}; g.forEach((f, z) => f.forEach((c, x) => { if (!TIPO[c]) return; let q = { id: TIPO[c] + '@' + x + ',' + z, x, z }
    if (solido(x, z)) { const d = DX.map(d => [x + d[0], z + d[1]]).find(q => !solido(q[0], q[1]) && en(q[0], q[1]) != 'D' && bajo(q[0], q[1])); if (!d) return; q.x = d[0]; q.z = d[1] }
    if (c == 'O' && (x + z) % 3) return; if (c == 'D' ) { q.px = x; q.pz = z; const d = DX.map(d => [x + d[0], z + d[1]]).find(q => !solido(q[0], q[1]) && bajo(q[0], q[1])); if (!d) return; q.x = d[0]; q.z = d[1]; q.afuera = DX.some(d => !solido(x + d[0], z + d[1]) && !bajo(x + d[0], z + d[1])) }
    (sit[TIPO[c]] = sit[TIPO[c]] || []).push(q) }))
  const camino = (x0, z0, x1, z1, puertas) => { const q = [[x0, z0]], de = { [x0 + ',' + z0]: null }; for (let i = 0; i < q.length; i++) { const [x, z] = q[i]; if (x == x1 && z == z1) { const r = []; let k = x + ',' + z; while (de[k]) { r.unshift(k.split(',').map(Number)); k = de[k] } return r } DX.forEach(d => { const a = x + d[0], b = z + d[1], k = a + ',' + b; if (k in de || solido(a, b) || !puertas && cerrada(a, b)) return; de[k] = x + ',' + z; q.push([a, b]) }) } return null }
  const Y = {}; L.gente.forEach(id => { const y = Y[id] = MN.nueva(id, (MN.gente || {})[id]); y.x = L.donde[id][0]; y.z = L.donde[id][1]; y.y = 0; y.n.sueno = 0.05; y.n.hambre = 0.35; y.dichos = {} })
  const otro = y => Object.values(Y).find(o => o !== y), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
  const di = (y, k, a) => { MN.anota(y, w, '«' + txt(k) + '»', a || '', 'dice'); const u = M.dichas[k]; if (u !== undefined && M.t - u < 20000) falla('frase repetida', k); M.dichas[k] = M.t }
  // las mismas condiciones que en el juego. La historia va por el acto 2: nada de lo que depende de un giro
  const PASOS = { a2_nadine: 1, a1_nota: 1, a1_manana: 1 }, cumple = (y, c) => {
    if (!c) return true; if (Array.isArray(c)) return c.every(o => cumple(y, o)); if (c.no) return !cumple(y, c.no)
    const h = w.h, d = Math.floor(M.t / 24000), J = M.jug || {}, k = Object.keys(c)[0], v = c[k]
    switch (k) {
      case 'hora': return h >= v[0] && h < v[1]; case 'noche': return h >= 13000 && h < 23200; case 'lluvia': return M.lluvia; case 'horda': return w.horda; case 'vispera': return d % 7 == 6 || d > 0 && d % 7 == 0 && h < 17000; case 'semana': return d % 7 == v
      case 'susto': return !!y.alerta && !!MN.cerca(y, w); case 'despejado': return y.limpio > M.t - 1200; case 'haciendo': return !!y.plan && y.plan.a.id == v; case 'necesita': return y.n[v] > 0.55
      case 'trato': { const t = MN.trato(y, 'j'); return t == v || v == 'bien' && t == 'amigo' } case 'recuerda': return !!(y.rec || {})[v]; case 'arma': return !!J.arma; case 'hecho': case 'mundo': return !!PASOS[v]; case 'vive_aqui': return true; case 'en': return v == 'parada' && lugar != 'escuela'
    }
    return false
  }
  // dice algo suyo, o calla con un gesto si hoy ya lo dijo todo
  const habla1 = y => { y.yo = y.yo || {}; const o = MN.frase(MN.voces[y.id], c => cumple(y, c), y.yo, M.t); if (!o) { MN.anota(y, w, MN.trato(y, 'j') == 'mal' ? 'se cruza de brazos y no contesta' : 'asiente y no dice nada', 'hoy ya lo dijo todo', 'jugador'); return } MN.dicho(y.yo, o, M.t); M.dichasF.push([Math.floor(M.t / 24000), o.t[0]]); di(y, o.t[0]) }
  const pareja = (a, b) => { const k = [a.id, b.id].sort().join('+'); return M.charlas[k] = M.charlas[k] || { dia: -1, c: {} } }
  // el mundo que ve la mente: lo mismo que personas_cuerpo.js da en el juego
  const w = {
    get t() { return M.t }, get h() { return M.t % 24000 }, get dia() { return this.h < 12800 || this.h > 23200 }, get lluvia() { return M.lluvia }, get septima() { return Math.floor(M.t / 24000) % 7 == 0 }, get horda() { return this.septima && this.h >= 17000 && this.h < 23200 },
    nombre: o => o ? NOMBRE[o.id || o] : 'nadie', distA: (y, x, z) => Math.hypot(y.x - x, y.z - z), distGente: (y, o) => dist(y, Y[o.id || o] || y),
    veA: (y, id) => { const o = Y[id]; return !o || dist(y, o) < 12 && !linea(y.x, y.z, o.x, o.z) },
    mojado: y => M.lluvia && !bajo(y.x, y.z), luz: () => M.luz,
    frioAhi: y => { const n = w.dia ? 0.12 : 0.42; return Math.max(0, n + (bajo(y.x, y.z) ? -0.1 : M.lluvia ? 0.45 : 0.12) - (M.cocina && bajo(y.x, y.z) ? 0.25 : 0) - (y.plan && y.plan.a.id == 'dormir' ? 0.2 : 0)) },
    compa: y => { const o = otro(y); return o && !(o.plan && o.plan.a.id == 'dormir') ? o : null },
    ocupado: (s, y) => Object.values(Y).some(o => o !== y && M.res[o.id] == s.id && s.id && !s.gente), afuera: s => !s.gente && !s.aca && !bajo(s.x, s.z), mira: (y, q) => { y.ojos = q }, reserva: (y, s) => { M.res[y.id] = s ? s.id : null },
    sitios: (y, t) => {
      if (t == 'compa') { const o = w.compa(y); return o ? [{ id: 'p:' + o.id, gente: true, x: o.x, z: o.z, sigue: o }] : [] }
      if (t == 'cuida' || t == 'con') { const o = Y[y.m[t]]; return o ? [{ id: 'p:' + o.id, gente: true, x: o.x, z: o.z, sigue: o }] : [] }
      if (t == 'reparo') return (sit.silla || []).concat(sit.mesa || [])
      if (t == 'puerta_abierta') return (sit.puerta || []).filter(p => M.puertas[p.px + ',' + p.pz] == 'abierta')
      if (t == 'puerta') return (sit.puerta || []).filter(p => p.afuera)
      if (t == 'lampara' && M.luz === null) return []
      return sit[t] || []
    },
    va: (y, s, modo) => {
      const tx = s.sigue ? s.sigue.x : s.x, tz = s.sigue ? s.sigue.z : s.z
      if (Math.hypot(y.x - tx, y.z - tz) < (s.sigue ? 1.6 : 0.5)) { y.quieto = 0; return 'llego' }
      const c = camino(y.x, y.z, tx, tz, true); if (!c || !c.length) return 'no'
      for (let i = 0; i < (modo == 'corre' ? 2 : 1) && c.length; i++) {
        const [a, b] = c.shift(), p = MN.cerca(y, w); if (p && Math.hypot(a - p.x, b - p.z) < Math.min(y.plan.a.arriesga ? 1.6 : 4, p.d)) { y.plan.quieto++; if (y.plan.quieto > 3) return 'no'; return 'anda' }
        if (cerrada(a, b)) M.puertas[a + ',' + b] = 'abierta'
        const ax = y.x, az = y.z; y.x = a; y.z = b; if (en(ax, az) == 'D' && !y.alerta && MN.azar() < 0.9 || en(ax, az) == 'D' && y.alerta) M.puertas[ax + ',' + az] = 'cerrada'
      }
      return 'anda'
    },
    para: () => {}, pose: (y, p) => { y.pose = p },
    peligros: y => M.zombis.map(z => { const d = dist(y, z), p = linea(y.x, y.z, z.x, z.z); return { id: z.id, x: z.x, z: z.z, dist: d, luz: w.dia ? 1 : M.lluvia ? 0.12 : 0.22, ve: !p, ruido: z.quieto ? 0.25 : 0.8, paredes: p, tras: !!p } }),
    puertaAntes: (y, c) => (sit.puerta || []).some(p => p.afuera && M.puertas[p.px + ',' + p.pz] == 'abierta' && Math.hypot(y.x - p.x, y.z - p.z) < Math.hypot(c.x - p.px, c.z - p.pz) * 0.8),
    separado: (y, c) => !camino(c.x, c.z, y.x, y.z, false),
    sabeDe: (o, c) => o.pel.some(p => p.id == c.id),
    hace: (y, q, s) => {
      if (q == 'prende') M.luz = true; else if (q == 'apaga') { if (w.luz() && (y.alerta || w.horda || !w.compa(y))) M.luz = false }
      else if (q == 'prende_cocina') M.cocina++; else if (q == 'apaga_cocina') M.cocina = Math.max(0, M.cocina - 1)
      else if (q == 'cierra') { if (s.px !== undefined) M.puertas[s.px + ',' + s.pz] = 'cerrada' } else if (q == 'come') { y.n.hambre = Math.max(0, y.n.hambre - 0.6); y.comio = (y.comio || 0) + 1 }
      else if (q == 'avisa') { const o = y.m.cuida ? Y[y.m.cuida] : otro(y); if (MN.avisan(y, o, w) == 'calma') return; const l = ['.low1', '.low2'].map(k => y.id + k).filter(k => T['apocalypse.side.' + k] && !(M.t - M.dichas[k] < 24000)); if (l.length) di(y, l[Math.floor(R() * l.length)], 'susurra') }
      else if (q == 'despejado') { y.limpio = M.t; const k = y.id + '.clear'; if (T['apocalypse.side.' + k] && !(M.t - M.dichas[k] < 24000)) { y.yo = y.yo || {}; MN.dicho(y.yo, { t: [k.replace('apocalypse.side.', '')], si: { despejado: 1 } }, M.t); di(y, k) } }
      else if (q == 'charla') { const o = w.compa(y), c = o && !(o.habla > M.t) && !(y.habla > M.t) && w.charla(y, o); if (!c) return; M.enCharla = { c, i: 0, t: M.t, a: y, b: o }; const m = pareja(y, o); m.dia = Math.floor(M.t / 24000); m.c[c.id] = M.t; M.dichasC.push([m.dia, c.id]); o.habla = M.t + c.t.length * 76 + 20; if (o.plan && o.plan.a.id != 'comida') { MN.suelta(o, w) } }
    },
    charla: (y, o, mira) => M.enCharla || mira && M.enCharla ? null : MN.eligeCharla(y, o, pareja(y, o), c => cumple(y, c), M.t),
    enCharla: y => !!M.enCharla && (M.enCharla.a === y || M.enCharla.b === y)
  }
  // ---------- el jugador y los muertos ----------
  const guion = [], z0 = { parada: [2, 5], casa: [2, 10], escuela: [2, 11] }[lugar], jefe = Y[L.gente[0]], dt = 10
  const zombi = (t, x, z, dur) => guion.push([t, () => { const o = { id: 'z' + M.zombis.length + t, x, z, hasta: M.t + dur, dx: R() < 0.5 ? 1 : -1 }; M.zombis.push(o) }])
  const h0 = M.t
  if (escena == 'infectados') { zombi(8200, 30, z0[1], 1500); zombi(16400, 2, z0[1], 1800); zombi(16650, 30, z0[1], 1300); zombi(20500, 1, z0[1] - 3, 1200) }
  if (escena == 'horda') for (let i = 0; i < 10; i++) zombi(17600 + i * 420, i % 2 ? 1 : 30, (z0[1] + i) % (H - 2) + 1, 2200)
  const habla = (t, por, fn) => guion.push([t, () => { const y = jefe; if (y.alerta || y.plan && y.plan.a.id == 'dormir' && y.plan.llego) return; y.habla = M.t + 120; if (M.enCharla && (M.enCharla.a === y || M.enCharla.b === y)) { M.enCharla = null; MN.anota(y, w, 'corta la charla para atender', '', 'jugador') } if (por) MN.anota(y, w, por, '', 'jugador'); fn(y) }])
  const conf = (y, d) => { const a = MN.trato(y, 'j'), n = MN.confia(y, 'j', d); if (MN.trato(y, 'j') != a) MN.anota(y, w, 'cambia lo que piensa del jugador: ' + { mal: 'desconfía', nuevo: 'le da igual', bien: 'le cae bien', amigo: 'es de confianza' }[MN.trato(y, 'j')], 'confianza ' + n, 'jugador') }
  // el jugador mata a los que andan cerca. Quien lo vio o lo oyó, reacciona
  const mata = () => { const l = M.zombis; M.zombis = []; Object.values(Y).forEach(y => { let supo = false; l.forEach(z => { if (MN.cae(y, w, z.id, 'j', dist(y, z), linea(y.x, y.z, z.x, z.z) < 2)) supo = true }); if (!supo) return; MN.anota(y, w, 've que el jugador mata al infectado y lo mira', '', 'jugador'); rec(y, 'ayudo'); conf(y, 25); guion.push([M.t - h0 + 90, () => { if (y.alerta && MN.cerca(y, w)) return; MN.anota(y, w, 'baja los hombros y asiente hacia el jugador', 'ya pasó', 'jugador'); if (y === jefe) habla1(y) }]); guion.sort((a, b) => a[0] - b[0]) }) }
  const rec = (y, k) => { y.rec = y.rec || {}; y.rec[k] = M.t }
  if (escena == 'ayuda') {
    habla(2600, 'el jugador le trae comida', y => { rec(y, 'regalo'); conf(y, 18); y.n.hambre = Math.max(0, y.n.hambre - 0.2); habla1(y) })
    zombi(7000, 30, z0[1], 700); guion.push([7700, () => mata()])
    habla(10400, 'el jugador vuelve a hablarle', y => { conf(y, 10); habla1(y) }); habla(10560, 'se queda a conversar', habla1); habla(10720, 'sigue la conversación', habla1)
  }
  if (escena == 'molesta') {
    habla(2600, 'el jugador le apunta con un arma', y => { conf(y, -8); M.jug = { arma: 1 }; habla1(y); M.jug = null })
    habla(5200, 'el jugador le saca comida de la despensa, a la vista', y => { rec(y, 'robo'); conf(y, -20); habla1(y) })
    habla(9000, 'el jugador vuelve como si nada', habla1)
    for (let i = 1; i < 14; i++) habla(9000 + i * 25, i == 1 ? 'insiste con más clics' : '', y => { const n = y.diario.length; habla1(y); if (y.callo && /asiente|brazos/.test(y.diario[y.diario.length - 1].q)) y.diario.length = n; if (/asiente|brazos/.test((y.diario[y.diario.length - 1] || {}).q)) y.callo = 1 })
  }
  if (escena == 'normal') { habla(3300, 'el jugador pasa y saluda', habla1); habla(9400, 'el jugador vuelve a pasar', habla1); guion.push([9000, () => { M.lluvia = true; L.gente.forEach(i => MN.anota(Y[i], w, 'empieza a llover', '', 'mundo')) }], [12400, () => { M.lluvia = false; L.gente.forEach(i => MN.anota(Y[i], w, 'deja de llover', '', 'mundo')) }]) }
  if (escena == 'diez') for (let d = 0; d < Math.ceil(horas / 24); d++) {
    const b = d * 24000; [2000 + R() * 2500, 7000 + R() * 4000].forEach(t => habla(Math.round((b + t) / 10) * 10, 'el jugador pasa y habla', habla1))
    if (R() < 0.35) { const t = b + 3000 + R() * 7000; guion.push([t, () => { M.lluvia = true; L.gente.forEach(i => MN.anota(Y[i], w, 'empieza a llover', '', 'mundo')) }], [t + 3000, () => { M.lluvia = false }]) }
    if (R() < 0.3) zombi(b + 5000 + R() * 13000, R() < 0.5 ? 2 : 30, z0[1], 1200)
    if ((d + 1) % 7 == 0) for (let i = 0; i < 10; i++) zombi(b + 17600 + i * 420, i % 2 ? 1 : 30, (z0[1] + i) % (H - 2) + 1, 2200)
  }
  guion.sort((a, b) => a[0] - b[0])
  const uso = {}, act = {}, reloj = {}; let quietos = {}, noche = false
  for (let n = 0; n < (horas || 24) * 1000; n += dt) {
    M.t = h0 + n
    while (guion.length && guion[0][0] <= n) guion.shift()[1]()
    if (w.horda && !noche) { noche = true; L.gente.forEach(i => MN.anota(Y[i], w, 'es la séptima noche', '', 'mundo')) }
    M.zombis = M.zombis.filter(z => M.t < z.hasta); M.zombis.forEach(z => {
      if (n % 30) return; let v = Object.values(Y).filter(y => dist(y, z) < 9 && !linea(y.x, y.z, z.x, z.z))[0], c = v && camino(z.x, z.z, v.x, v.z, false)
      const [a, b] = c && c.length ? c[0] : [z.x + z.dx, z.z + (R() < 0.2 ? R() < 0.5 ? 1 : -1 : 0)]; if (solido(a, b) || cerrada(a, b) || a < 1 || a > W - 2) z.dx *= -1; else { z.x = a; z.z = b }
      if (v && dist(v, z) < 1.2) { falla('la alcanzan', v.id + ' en ' + (v.plan ? v.plan.a.id : 'pausa')); z.hasta = 0 }
    })
    if (M.enCharla) { const C = M.enCharla; if (C.a.alerta || C.b.alerta) M.enCharla = null; else if (M.t >= C.t) { if (C.i >= C.c.t.length) { MN.cuentan(C.a, C.b, w).forEach(q => MN.anota(Y[q.a], w, 'se entera por ' + NOMBRE[q.de] + ' de que hubo infectados cerca', '', 'noticia')); [C.a, C.b].forEach(y => { y.n.compania = Math.max(0, y.n.compania - 0.6) }); M.enCharla = null; M.callo = M.t } else { const k = C.c.t[C.i++], q = Object.keys(Y).find(i => k.includes('_' + i + '_')); Object.values(Y).forEach(y => MN.anota(y, w, NOMBRE[q] + ': «' + txt(k) + '»', '', 'dice')); C.t = M.t + 76 } } }
    Object.values(Y).forEach(y => {
      const p0 = [y.x, y.z], a0 = y.plan && y.plan.a.id; MN.vive(y, w, dt); if (y.alerta && y.plan && ['cubrir', 'protege'].includes(y.plan.a.id)) y.alerta.fue = 1; const a = y.plan ? y.plan.a.id : M.enCharla && (M.enCharla.a === y || M.enCharla.b === y) ? 'charla' : y.alerta ? 'escucha' : y.habla > M.t ? 'con el jugador' : 'entre dos cosas'; if (a == 'entre dos cosas') { y.fijo = y.pose == y.pose0 ? (y.fijo || 0) + dt : 0; y.pose0 = y.pose; y.fijoMax = Math.max(y.fijoMax || 0, y.fijo) } (uso[y.id] = uso[y.id] || {})[a] = (uso[y.id][a] || 0) + dt
      if (y.plan && !y.plan.llego && !(y.habla > M.t) && !y.plan.s.sigue && p0[0] == y.x && p0[1] == y.z) { quietos[y.id] = (quietos[y.id] || 0) + dt; if (quietos[y.id] == 200) falla('trabada', y.id + ' ' + a) } else quietos[y.id] = 0
      if (y.alerta && y.m.cuida && y.plan && ['esconderse', 'apagar', 'cerrar'].includes(y.plan.a.id) && !y.alerta.visto) { y.alerta.visto = 1; if (!y.alerta.fue && dist(y, Y[y.m.cuida]) > 3) falla('no va primero a quien cuida', y.id) }
      if (y.n.hambre > 0.97) reloj[y.id] = (reloj[y.id] || 0) + 1; else reloj[y.id] = 0; if (reloj[y.id] == 100) falla('pasa hambre', y.id)
      if (w.horda && M.luz && !(n % 500) && w.h > 17600) falla('luz en la horda', y.id); if (a0 != a && y.plan) { (act[y.id] = act[y.id] || []).push(a); (y.dias = y.dias || {})[Math.floor(M.t / 24000)] = (y.dias[Math.floor(M.t / 24000)] || []).concat(a); if (y.plan.s && w.afuera(y.plan.s) && !y.alerta && (y.cerro > M.t - 12000 || w.h > 12500 && w.h < 23900)) falla('sale con la casa cerrada', y.id + ' ' + a) }
    })
  }
  Object.values(Y).forEach(y => { const l = act[y.id] || []; for (let i = 1; i < l.length; i++) if (l[i] == l[i - 1] && !MN.ante.some(a => a.id == l[i]) && !['dormir', 'reparo'].includes(l[i])) falla('dos veces seguidas', y.id + ' ' + l[i]); const s = (uso[y.id].dormir || 0) / 1000; if ((horas || 24) == 24 && escena == 'normal' && s < 5) falla('duerme poco', y.id + ' ' + s.toFixed(1) + ' h'); if (escena == 'normal' && (y.comio || 0) < 2) falla('come poco', y.id + ' ' + (y.comio || 0)); y.act = l; y.uso = uso[y.id] })
  return { Y, M, L, MN }
}
const POR = { hambre: 'hambre', sueno: 'sueño', frio: 'frío', cansancio: 'cansancio', trabajo: 'ganas de trabajar', compania: 'ganas de compañía', curiosidad: 'curiosidad', cuidado: 'preocupación', costumbre: 'costumbre', hora: 'es la hora' }
function diario(y, L) { return y.diario.map(e => `${hora(e.t)}  ${{ dice: '   ', miedo: '!  ', traba: 'X  ', jugador: '>  ', noticia: '·  ', mundo: '~  ' }[e.c] || ''}${e.q}${e.por ? ` (${POR[e.por] || e.por})` : ''}`).join('\n') }
// diez días seguidos de la misma casa: qué se repite entre un día y otro
function diez(lugar, semilla, dias) {
  const r = simula(lugar, 'diez', semilla, dias * 24), cuenta = l => { const c = {}; l.forEach(q => (c[q[1]] = c[q[1]] || []).push(q[0])); return c }, c = cuenta(r.M.dichasC), f = cuenta(r.M.dichasF), sim = []
  const salto = o => Math.min(...Object.values(o).filter(l => l.length > 1).map(l => Math.min(...l.slice(1).map((d, i) => d - l[i]))), 99)
  const y = r.Y[LUGARES[lugar].gente[0]], D = Object.keys(y.dias).map(Number).sort((a, b) => a - b), pal = d => y.dias[d].filter(a => !r.MN.ante.some(q => q.id == a)).slice(0, 8)
  for (let i = 1; i < D.length; i++) { const a = pal(D[i - 1]), b = pal(D[i]); sim.push(b.filter((q, k) => a[k] == q).length / Math.max(1, b.length)) }
  const con = new Set(r.M.dichasC.map(q => q[0]))
  return { r, charlas: r.M.dichasC.length, sinCharla: dias - con.size, repC: Object.values(c).filter(l => l.length > 1).length, saltoC: salto(c), frases: r.M.dichasF.length, repF: Object.values(f).filter(l => l.length > 1).length, saltoF: salto(f), igual: sim.reduce((a, b) => a + b, 0) / sim.length, max: Math.max(...sim), manias: D.map(d => pal(d).slice(0, 5).join(' > ')), fijo: Object.fromEntries(Object.values(r.Y).map(y => [y.id, y.fijoMax])), uso: y.uso }
}
module.exports = { diez, simula, diario, LUGARES, hora }
if (require.main === module) {
  const [esc, quien, sem, horas] = process.argv.slice(2)
  if (esc == 'diez') {
    for (const l in LUGARES) { if (quien && !LUGARES[l].gente.includes(quien)) continue; const L = []; for (let s = 1; s <= Number(sem || 10); s++) L.push(diez(l, s, 10)); const p = k => (L.reduce((a, q) => a + q[k], 0) / L.length).toFixed(1), mn = k => Math.min(...L.map(q => q[k])), mx = k => Math.max(...L.map(q => q[k]))
      console.log(`${LUGARES[l].nombre}: ${L.length} veces diez días\n  charlas ${p('charlas')} en diez días; días sin charla ${p('sinCharla')}; charlas repetidas ${p('repC')}, nunca antes de ${mn('saltoC')} días\n  frases al jugador ${p('frases')}; repetidas ${p('repF')}, nunca antes de ${mn('saltoF')} días\n  parecido entre un día y el siguiente: ${(L.reduce((a, q) => a + q.igual, 0) / L.length * 100).toFixed(0)} % de media, ${(mx('max') * 100).toFixed(0)} % como mucho\n  misma postura entre dos cosas: ${(Math.max(...L.flatMap(q => Object.values(q.fijo))) / 20).toFixed(1)} s como mucho; entre dos cosas ${(L.reduce((a, q) => a + (q.uso['entre dos cosas'] || 0), 0) / L.length / 10000).toFixed(1)} h por día\n  mañanas (semilla 1):`); L[0].manias.forEach((m, i) => console.log('    día ' + (i + 1) + ': ' + m))
      const F = {}; L.forEach(q => { for (const k in q.r.M.fallas) F[k] = (F[k] || 0) + q.r.M.fallas[k].length }); console.log('  fallas:', JSON.stringify(F)); fs.mkdirSync(path.join(require('os').tmpdir(), 'diarios'), { recursive: true }); fs.writeFileSync(path.join(require('os').tmpdir(), 'diarios/diez-dias-' + LUGARES[l].gente[0] + '.md'), '# Diez días seguidos: ' + LUGARES[l].nombre + '\n\nSalida del simulador, semilla 1, sin retocar.\n\n```\n' + (() => { let d = 0; return L[0].r.Y[LUGARES[l].gente[0]].diario.map(e => { const n = Math.floor(e.t / 24000), c = n != d ? '\n--- día ' + n + ' ---\n' : ''; d = n; return c + diario({ diario: [e] }) }).join('\n') })() + '\n```\n') }
  } else if (esc == 'todo') {
    const tot = {}, N = Number(quien || 20); let dias = 0
    for (const l in LUGARES) for (const e of ['normal', 'infectados', 'horda', 'ayuda', 'molesta']) for (let s = 1; s <= N; s++) { const r = simula(l, e, s); dias++; for (const k in r.M.fallas) { const c = tot[k + ' · ' + e] = tot[k + ' · ' + e] || { n: 0, ej: [] }; c.n += r.M.fallas[k].length; if (c.ej.length < 3) c.ej.push(l + '#' + s + ' ' + r.M.fallas[k][0]) } }
    console.log(dias + ' días simulados'); Object.keys(tot).sort((a, b) => tot[b].n - tot[a].n).forEach(k => console.log(String(tot[k].n).padStart(5), k, '  p. ej.', tot[k].ej.join(' | ')))
  } else {
    const l = Object.keys(LUGARES).find(k => LUGARES[k].gente.includes(quien)), r = simula(l, esc, Number(sem || 1), Number(horas || 24)), y = r.Y[quien]
    console.log(`${NOMBRE[quien]} · ${LUGARES[l].nombre} · ${esc} · semilla ${sem || 1}\n`); console.log(diario(y)); console.log('\nHoras por actividad:', Object.entries(y.uso).sort((a, b) => b[1] - a[1]).map(q => q[0] + ' ' + (q[1] / 1000).toFixed(1)).join(', ')); console.log('Fallas:', JSON.stringify(r.M.fallas))
  }
}
