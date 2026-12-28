// A cabana de Renner e o caminhão de Lou: tamanho, blocos que existem, placas nos três idiomas e o que a história promete de cada lugar
const { test } = require('node:test'), as = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), B = path.join(__dirname, '../../pack/kubejs'), D = path.join(B, 'data/apocalypse/lostcities')
const le = p => JSON.parse(fs.readFileSync(path.join(D, p + '.json'), 'utf8')), PECAS = { valle_camion: [2, 1], stonebrook_lenador: [2, 2] }, cache = {}
const peca = id => cache[id] = cache[id] || (() => {
  const pal = Object.fromEntries(le('palettes/' + id).palette.map(q => [q.char, q])), m = le('multibuildings/' + id), b = new Map()
  m.buildings.forEach((f, i) => f.forEach((q, j) => le('buildings/' + q.split(':')[1]).parts.forEach(e => { const n = e.part.split(':')[1]; if (n == 'vacio') return; le('parts/' + n).slices.forEach((s, y) => s.forEach((l, z) => [...l].forEach((c, x) => { if (c == ' ') return; as.ok(pal[c], id + ' sem letra ' + c); b.set([i * 16 + x, Number(e.range.split(',')[0]) * 6 + y, j * 16 + z].join(), pal[c].block || JSON.stringify(pal[c])) }))) })))
  return { m, b, pal }
})()
const sem = q => q.replace(/\[.*/, ''), em = (id, x, y, z) => peca(id).b.get([x, y, z].join()) || 'minecraft:air', tudo = id => [...peca(id).b.entries()].map(([k, v]) => [k.split(',').map(Number), v])

test('as duas peças têm o tamanho combinado com o mapa', () => {
  for (const [id, [w, d]] of Object.entries(PECAS)) { const m = peca(id).m; as.deepEqual([m.dimx, m.dimz], [w, d], id); as.ok(peca(id).b.size > 500, id) }
})
test('cada pedaço do caminhão é um bloco registrado, com a parte que existe', () => {
  const src = fs.readFileSync(path.join(B, 'startup_scripts/objetos_de_rua.js'), 'utf8'), reg = Object.fromEntries([...src.matchAll(/^\s+c\('(\w+)', '\w+', [\d.]+, (\d+)/gm)].map(q => [q[1], Number(q[2])])); let n = 0
  tudo('valle_camion').forEach(([p, b]) => { const q = /^apocalypse:(cargo_\d+)\[(.*)\]/.exec(b); if (!q) return; n++; as.ok(reg[q[1]], q[1]); const k = /part=(\d+)/.exec(q[2]); as.ok(!k ? reg[q[1]] == 1 : Number(k[1]) < reg[q[1]], b); as.match(q[2], /facing=west/) }); as.ok(n > 225, n + ' pedaços')
})
test('a cabine está aberta atrás dos bancos, com um degrau, e cabe uma pessoa de pé', () => {
  for (const y of [2, 3]) as.equal(sem(em('valle_camion', 9, y, 12)), 'minecraft:air', 'a porta, altura ' + y)
  as.equal(sem(em('valle_camion', 9, 2, 13)), 'minecraft:brown_carpet'); as.equal(sem(em('valle_camion', 9, 3, 13)), 'minecraft:air'); as.notEqual(sem(em('valle_camion', 9, 1, 11)), 'minecraft:air')
})
test('a fila do sul fica livre para a estrada', () => { for (let x = 0; x < 32; x++) { as.equal(em('valle_camion', x, 0, 15), 'minecraft:gravel'); as.equal(sem(em('valle_camion', x, 1, 15)), 'minecraft:air') } })
test('ninguém acendeu nada, e na cabana sobra lenha', () => {
  for (const id in PECAS) as.deepEqual(tudo(id).filter(q => /lit=true|torch|lantern|candle|campfire/.test(q[1])), [], id)
  as.ok(tudo('stonebrook_lenador').filter(([p, b]) => /_log\[/.test(b) && (p[0] > 15 || p[2] > 13)).length > 230)
})
test('dentro da cabana: uma cama, uma mesa para dois e duas cadeiras, sem os restos de uma casa abandonada', () => {
  const c = {}; tudo('stonebrook_lenador').forEach(([[x, y, z], b]) => { if (x >= 7 && x <= 13 && z >= 7 && z <= 11 && y >= 3 && y <= 5) { const n = sem(b).split(':')[1]; c[n] = (c[n] || 0) + 1 } })
  as.equal(c.brown_bed, 2); as.equal(c.low_table, 2); as.equal(c.chair, 2); for (const n of ['stroller', 'sofa', 'desk', 'whitesofa']) as.equal(c[n], undefined, n)
})
test('debaixo do piso da cabana cabe uma pessoa: alçapão, escada e dois blocos de altura', () => {
  as.match(em('stonebrook_lenador', 13, 2, 7), /spruce_trapdoor/); for (const y of [0, 1]) { as.match(em('stonebrook_lenador', 13, y, 7), /metal_ladder/); for (const x of [11, 12]) as.match(sem(em('stonebrook_lenador', x, y, 7)), /:(air|brown_carpet)$/) }
})
test('na cabine se sobe andando: dois degraus que não são móveis, e nenhum rádio por perto', () => {
  as.match(em('valle_camion', 9, 1, 10), /grate_top/); as.match(em('valle_camion', 9, 1, 11), /treated_wood/); as.deepEqual(tudo('valle_camion').filter(q => /:radio\b/.test(q[1])), [])
})
test('as placas existem nos três idiomas e cabem', () => {
  const claves = new Set(); for (const id in PECAS) for (const m of JSON.stringify(le('palettes/' + id)).matchAll(/apocalypse\.sign\.[\w.]+?\.[1-4]\b/g)) claves.add(m[0]); as.equal(claves.size, 12)
  for (const l of ['en_us', 'es_es', 'pt_br']) { const j = JSON.parse(fs.readFileSync(path.join(B, `assets/apocalypse_signs/lang/${l}.json`), 'utf8')); claves.forEach(k => { as.notEqual(j[k], undefined, l + ' ' + k); as.ok([...j[k]].length <= 15, l + ' ' + j[k]) }) }
})
