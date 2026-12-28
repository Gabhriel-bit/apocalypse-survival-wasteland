// Lanchonete, camping, parquinho, helicóptero, lixão, celeiro, silos e represa: as peças que o mapa coloca fora das cidades.
const test = require('node:test'), assert = require('node:assert'), fs = require('fs'), path = require('path'), zlib = require('zlib')
const K = path.join(__dirname, '../../pack/kubejs'), LC = K + '/data/apocalypse/lostcities', J = p => JSON.parse(fs.readFileSync(p, 'utf8')), nome = r => r.split(':')[1]
const PECAS = { valle_parador: 2, valle_helicoptero: 2, valle_basural_0: 2, valle_basural_1: 2, valle_granero_0: 2, valle_granero_1: 2, cutler_feria: 2, cutler_camping: 3 }

// leitor mínimo de NBT: só o que uma plantilla de estrutura usa
function nbt(b) {
  let i = 0; const u16 = () => (i += 2, b.readUInt16BE(i - 2)), s = () => { const n = u16(); i += n; return b.toString('utf8', i - n, i) }, i32 = () => (i += 4, b.readInt32BE(i - 4))
  const v = t => {
    if (t == 1) return b.readInt8(i++); if (t == 2) return (i += 2, b.readInt16BE(i - 2)); if (t == 3) return i32(); if (t == 4) return (i += 8, b.readBigInt64BE(i - 8)); if (t == 5) return (i += 4, b.readFloatBE(i - 4)); if (t == 6) return (i += 8, b.readDoubleBE(i - 8)); if (t == 8) return s()
    if (t == 7) { const n = i32(); i += n; return null } if (t == 11) { const n = i32(); i += 4 * n; return null } if (t == 12) { const n = i32(); i += 8 * n; return null }
    if (t == 9) { const q = b[i++], n = i32(), r = []; for (let a = 0; a < n; a++) r.push(v(q)); return r }
    const o = {}; for (let q; (q = b[i++]);) { const n = s(); o[n] = v(q) } return o
  }
  i = 1; s(); return v(10)
}
const REPRESA = [0, 1].map(n => nbt(zlib.gunzipSync(fs.readFileSync(`${K}/data/apocalypse/structures/cutler_represa_${n}.nbt`))))

test('cada peça tem o tamanho combinado e todas as partes existem', () => {
  for (const [n, l] of Object.entries(PECAS)) {
    const m = J(`${LC}/multibuildings/${n}.json`); assert.deepEqual([m.dimx, m.dimz], [l, l], n)      // fora de uma cidade o Lost Cities aceita até 2x2; o camping fica dentro de Cutler's Landing
    const letras = new Set(J(`${LC}/palettes/${n}.json`).palette.map(q => q.char))
    for (const e of m.buildings.flat()) {
      const p = J(`${LC}/buildings/${nome(e)}.json`); assert.equal(p.minfloors, p.maxfloors, e); assert.equal(p.maxcellars, 0, e)
      for (const { part } of p.parts) { const q = J(`${LC}/parts/${nome(part)}.json`); if (nome(part) != 'vacio') for (const c of q.slices.flat().join('')) assert.ok(letras.has(c), part + ' ' + c) }
    }
  }
})

test('a represa cabe em duas metades de 48x32 e deixa o rio passar', () => {
  // regressão: um ar escrito dentro do vão abriria um poço no rio
  REPRESA.forEach((r, n) => {
    assert.deepEqual(r.size, [48, 48, 32]); const B = new Set(r.blocks.map(b => b.pos.join())); assert.ok(!r.palette.some(p => p.Name == 'minecraft:water'))
    for (let k = 0; k < 7; k++) for (let x = 18 + 9 * k; x < 24 + 9 * k; x++) if (Math.floor(x / 48) == n) for (let y = 7; y < 17; y++) for (let z = 9; z < 25; z++) assert.ok(!B.has([x % 48, y, z].join()), `vão ${k + 1}: ${x},${y},${z}`)
  })
})

test('cada placa existe nos três idiomas', () => {
  const T = ['en_us', 'es_es', 'pt_br'].map(l => J(`${K}/assets/apocalypse_signs/lang/${l}.json`)), usa = new Set()
  const junta = s => { for (const m of s.matchAll(/apocalypse\.sign\.[\w.]+\.\d/g)) usa.add(m[0]) }
  for (const n in PECAS) junta(fs.readFileSync(`${LC}/palettes/${n}.json`, 'utf8'))
  REPRESA.forEach(r => junta(JSON.stringify(r, (k, v) => typeof v == 'bigint' ? String(v) : v))); assert.ok(usa.size > 150, String(usa.size))
  for (const k of usa) for (const t of T) assert.ok(k in t, k)
})

test('os oito lugares são reconhecidos pelo saque', () => {
  const s = fs.readFileSync(K + '/server_scripts/cuartos_datos.js', 'utf8')
  for (const l of ['parador', 'camping', 'feria', 'helicoptero', 'basural', 'granero', 'silo', 'represa']) assert.match(s, new RegExp(`^    ${l}: \\{.+\\}`, 'm'), l)
})
