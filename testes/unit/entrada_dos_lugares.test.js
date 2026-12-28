// Um lugar de campo em cima de um muro ganha uma escada até o chão, e só quando não dá para entrar a pé.  node --test testes/unit/entrada_dos_lugares.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), vm = require('node:vm'), { lee } = require('./apoio_mapa.js')
const nome = b => String(b).replace(/^minecraft:/, '').replace(/\[.*/, ''), LADO = [[0, 1], [1, 0], [-1, 0], [0, -1]], LADO_DE = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }
const forma = n => /^(air|grass|water)$/.test(n) ? 0 : /fence/.test(n) ? 1.5 : 1
// um lugar de 32 x 32 no nível 72, em 0..31, e o terreno em volta: f(x, z) é o primeiro bloco livre
function mundo(f, dentro = () => null) {
  const B = new Map(), k = (x, y, z) => x + ',' + y + ',' + z, no = (x, z) => x >= 0 && x < 32 && z >= 0 && z < 32
  const de = (x, y, z) => { const p = B.get(k(x, y, z)); if (p) return p; const h = no(x, z) ? 72 : f(x, z), m = no(x, z) ? dentro(x, z, y) : null; return m || (y < h ? 'dirt' : 'air') }
  const alto = (x, z) => { for (let y = 110; y > 40; y--) if (forma(nome(de(x, y, z))) && !/leaves/.test(nome(de(x, y, z)))) return y + 1 }
  const lv = { getHeight: (t, x, z) => alto(x, z), setBlock: (p, b) => B.set(k(p.x, p.y, p.z), b), getBlockState: p => { const n = nome(de(p.x, p.y, p.z)), c = forma(n); return { isAir: () => n == 'air', getBlock: () => ({ getId: () => 'minecraft:' + n }), getFluidState: () => ({ isEmpty: () => true }), getCollisionShape: () => ({ isEmpty: () => !c, max: () => c }) } } }
  const diz = [], ctx = vm.createContext({ lv, console: { info: s => diz.push(s), warn: s => diz.push('AVISO ' + s) }, Java: { loadClass: () => ({ Y: 1 }) }, VR_Tipo: {}, VR_Pos: class { constructor(x, y, z) { this.x = x; this.y = y; this.z = z } }, vrBloque: s => s, VR_NATURAL: /leaves|log|grass/ })
  vm.runInContext(lee('server_scripts/a_valle_escalera.js'), ctx); const obra = vm.runInContext("vrEscalera(lv, ['lugar', 0, 0, 32, 32])", ctx); let n = 0; while (!obra()) as.ok(++n < 5000)
  // quem anda: sobe até meio bloco sem pular ou um pulando, desce até três; um degrau de escada tem a metade baixa do lado de fora
  const passa = (x, z, y, dx, dz, pulo) => { for (let h = Math.ceil(y + 1); h >= y - 5; h--) { const b = de(x, h, z), s = forma(nome(b)); if (!s) continue; const m = /facing=(\w+)/.exec(b), t = m && LADO_DE[m[1]][0] == dx && LADO_DE[m[1]][1] == dz ? h + .5 : h + s; if (t > y + pulo || t < y - 3) return null; for (let j = h + 1; j < h + 3; j++) if (forma(nome(de(x, j, z)))) return null; return h + s } return null }
  const chega = (pulo, alvo = [16, 10]) => { const v = new Map(), l = []; for (let a = -22; a < 54; a++) for (const [x, z] of [[a, -22], [a, 53], [-22, a], [53, a]]) if (!v.has(x + ',' + z)) { v.set(x + ',' + z, 1); l.push([x, z, alto(x, z)]) } for (let i = 0; i < l.length; i++) for (const [a, b] of LADO) { const x = l[i][0] + a, z = l[i][1] + b; if (v.has(x + ',' + z) || x < -23 || z < -23 || x > 54 || z > 54) continue; const y = passa(x, z, l[i][2], a, b, pulo); if (y === null) continue; v.set(x + ',' + z, 1); l.push([x, z, y]) } return v.has(alvo.join()) }
  return { diz, B, chega, postos: [...B].filter(b => b[1] != 'minecraft:air') }
}
test('num terreno no mesmo nível, ou com uma entrada larga, nada é posto', () => {
  for (const f of [() => 72, () => 71, () => 73, (x, z) => x >= 10 && x < 14 && z > 31 ? 71 : z > 31 ? 71 - Math.min(3, z - 31) : 66]) { const q = mundo(f); as.deepEqual(q.postos, []); as.deepEqual(q.diz, []) }
})
test('em cima de um muro de 2 a 12 blocos: escada na frente, que se sobe sem pular', () => {
  for (let m = 2; m <= 12; m++) { const q = mundo(() => 72 - m); as.equal(q.diz.length, 1, q.diz.join()); as.match(q.diz[0], new RegExp(`${m} steps, facing north`)); as.ok(q.chega(.6), 'muro de ' + m); as.ok(q.postos.every(b => { const [x, , z] = b[0].split(',').map(Number); return z > 31 && x >= 12 && x <= 19 }), 'fora da frente'); as.equal(q.postos.filter(b => /stairs/.test(b[1])).length, m * 3) }
})
test('na descida a escada segue até alcançar o chão, sem buraco embaixo', () => {
  const q = mundo((x, z) => z > 31 ? 69 - Math.floor((z - 32) / 2) : 60); as.ok(q.chega(1)); const c = new Set(q.postos.map(b => b[0])); for (const [p, b] of q.postos) if (/stairs/.test(b)) { const [x, y, z] = p.split(',').map(Number), h = 69 - Math.floor((z - 32) / 2); for (let j = y - 1; j >= h; j--) as.ok(c.has([x, j, z].join()), 'oco em ' + [x, j, z]) }
})
test('se a frente não serve, sai por outro lado; se nenhum serve, só avisa', () => {
  const q = mundo((x, z) => z > 31 ? 40 : x > 31 ? 67 : 40); as.match(q.diz[0], /facing west/); as.ok(q.chega(1)); const n = mundo(() => 45); as.match(n.diz[0], /AVISO.*no way in/); as.deepEqual(n.postos, [])
})
test('com cerca em volta, a escada só sai do portão', () => {
  const q = mundo(() => 68, (x, z, y) => (x == 0 || z == 0 || x == 31 || z == 31) && !(z == 31 && x >= 4 && x <= 8) && y == 72 ? 'iron_fence' : null); as.ok(q.chega(.6)); as.ok(q.postos.every(b => { const x = Number(b[0].split(',')[0]); return x >= 4 && x <= 8 }))
})
test('uma fresta de duas casas no fundo não conta como entrada, e o mato não atrapalha', () => {
  const q = mundo((x, z) => z < 0 && x >= 3 && x <= 4 ? Math.max(67, 71 + z + 1) : 67); as.match(q.diz[0], /facing north/); as.ok(q.chega(.6))
})
test('as peças partidas são um lugar só, e só entram os lugares de campo', () => {
  const ctx = vm.createContext({ console }); for (const n of ['a_valle_zona', 'a_valle_escalera']) vm.runInContext(lee(`server_scripts/${n}.js`), ctx)
  const r = JSON.parse(vm.runInContext("JSON.stringify(veLugares({ ridge: { m: [[vzIndice('stonebrook_lenador'), -77, 168], [vzIndice('stonebrook_mansion'), 0, 0]] }, campo: { m: [[vzIndice('valle_basural_0'), 122, -175], [vzIndice('valle_basural_1'), 124, -175], [vzIndice('valle_camion'), 5, 6]] } }))", ctx))
  as.deepEqual(r, [['stonebrook_lenador', -1232, 2688, 32, 32], ['valle_basural', 1952, -2800, 64, 32], ['valle_camion', 80, 96, 32, 16]])
})
