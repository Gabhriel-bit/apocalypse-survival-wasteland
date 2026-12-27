// O chão das seis filas na parada de Larkin: rastros compridos e unidos, não um tabuleiro de quadrados soltos; e o jogo continua reconhecendo o lugar
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), { servidor, lee, B } = require('./apoio_mapa.js')
const D = path.join(B, 'data/apocalypse/lostcities'), N = 'larkin_parada_0_1n', le = p => JSON.parse(fs.readFileSync(path.join(D, p + '.json'), 'utf8'))
const paleta = Object.fromEntries(le('palettes/' + N).palette.map(q => [q.char, q.block])), partes = {}, L = 48
// a peça publicada está girada meia volta; aqui (x, z) é o lugar no lote sem girar, como nos scripts
const bloco = (x, y, z) => { x = 47 - x; z = 47 - z; const n = `parts/${N}_${x >> 4}_${z >> 4}_${Math.floor(y / 6)}`, p = partes[n] = partes[n] || (fs.existsSync(path.join(D, n + '.json')) ? le(n).slices : []); return p.length ? paleta[p[y % 6][z % 16][x % 16]] || 'minecraft:air' : 'minecraft:air' }      // sem arquivo: andar vazio
const sem = id => id.replace(/\[.*/, ''), chao = (x, z) => sem(bloco(x, 0, z)), TERRA = /:(coarse_dirt|rooted_dirt|podzol|dirt_path)$/, pisado = (x, z) => TERRA.test(chao(x, z))
const X = [3, 6, 9, 12, 15, 18, 21, 24], Z = [6, 10, 14, 18, 22, 26], marcas = X.flatMap(x => Z.map(z => [x, z])), LADOS = [[1, 0], [-1, 0], [0, 1], [0, -1]]

test('as 48 marcas da fila continuam no lugar, livres, e há um só bloco de caminho', () => {
  marcas.forEach(([x, z]) => { as.equal(chao(x, z), 'minecraft:coarse_dirt', x + ',' + z); as.equal(bloco(x, 1, z), 'minecraft:air', x + ',' + z) })
  const c = []; for (let x = 0; x < L; x++) for (let z = 0; z < L; z++) if (/dirt_path/.test(chao(x, z))) c.push([x, z]); as.deepEqual(c, [[15, 15]])
})
test('nenhuma marca é um quadrado solto: cada fila é um rastro, e as seis se unem', () => {
  const soltas = marcas.filter(([x, z]) => !LADOS.some(([a, b]) => pisado(x + a, z + b))); as.ok(soltas.length <= 4, soltas.length + ' marcas soltas: ' + soltas.join(' '))
  // de uma pessoa à do lado, o chão entre as duas está gasto quase sempre
  let n = 0; Z.forEach(z => X.slice(1).forEach(x => { if ([1, 2].every(d => [-1, 0, 1].some(w => pisado(x - d, z + w)))) n++ })); as.ok(n >= 34, n + ' de 42 vãos gastos')
  const vis = new Set(['26,18']), q = [[26, 18]]; while (q.length) { const [x, z] = q.pop(); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) { const k = (x + a) + ',' + (z + b); if (!vis.has(k) && x + a > 0 && x + a < 30 && z + b > 3 && z + b < 31 && pisado(x + a, z + b)) { vis.add(k); q.push([x + a, z + b]) } } }
  Z.forEach(z => as.ok(X.filter(x => vis.has(x + ',' + z)).length >= 5, 'a fila de z ' + z + ' não se une às outras'))
})
test('os rastros são compridos, de largura irregular, e sobra pasto entre eles', () => {
  const larguras = new Set(); let faixa = 0, pasto = 0
  Z.forEach(z => { for (let x = 3; x < 24; x++) { larguras.add([-1, 0, 1].filter(d => pisado(x, z + d)).length); faixa++; if (/grass_block/.test(chao(x, z + 2))) pasto++ } })
  as.ok(larguras.size >= 3, 'larguras ' + [...larguras]); as.ok(pasto / faixa > .7, 'pasto no meio: ' + pasto / faixa)
  const tipos = new Set(); for (let x = 1; x < 28; x++) for (let z = 4; z < 29; z++) tipos.add(chao(x, z)); for (const t of ['coarse_dirt', 'rooted_dirt', 'podzol', 'grass_block']) as.ok(tipos.has('minecraft:' + t), t)
})
const s = servidor(), src = lee('server_scripts/cine_larkin.js'); s.v(src.slice(src.indexOf('const CLAR = '), src.indexOf('function clarPuestoEn')))
const no = v => { const m = new Map(); for (let x = 0; x < L; x++) for (let z = 0; z < L; z++) m.set(String(s.v('clarGira')(v, x, z)), [x, z]); return m }
test('o jogo reconhece a parada para os oito lados, também se o caminho virar pasto', () => {
  for (let v = 0; v < 8; v++) for (const perdido of [false, true]) {
    const m = no(v), r = s.v('clarMira')([0, 0], (x, y, z) => { const p = m.get(String([x, z])), b = chao(p[0], p[1]); return perdido && /dirt_path/.test(b) ? 'minecraft:grass_block' : b }, () => 72); as.ok(r && r.v == v && r.n == 48, `lado ${v}, ${perdido}: ${JSON.stringify(r)}`)
  }
})
test('quem acorda, acorda onde sempre: o quinto da fila 3, e os outros entre as filas, sem nada debaixo dos pés', () => {
  const passa = /air$|:(grass|fern|dead_bush|floor_grime|.*_carpet|.*_sign)$/
  for (let v = 0; v < 8; v++) {
    const m = no(v), r = { x: 0, z: 0, y: 1, v, n: 48 }, em = (x, y, z) => { const p = m.get(String([x, z])); return p ? bloco(p[0], y, p[1]) : 'minecraft:air' }
    for (let i = 0; i < 6; i++) { const q = s.v('clarPuesto')(r, i, (x, y, z) => !passa.test(sem(em(x, y, z))), (x, z) => { let y = 30; while (y > 0 && passa.test(sem(em(x, y, z)))) y--; return y + 1 }); as.ok(passa.test(sem(bloco(q.i, 1, q.j)))); if (!i) as.deepEqual([q.i, q.j], [15, 14]) }
  }
})
