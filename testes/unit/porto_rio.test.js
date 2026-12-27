// O rio em volta do porto de Cutler's Landing e o lugar da ilha de barcaças, num vale de mentira (apoio_mapa.js)
const { test } = require('node:test'), as = require('node:assert/strict'), { servidor } = require('./apoio_mapa.js')
test('o porto deixa o rio livre e a ilha de barcaças fica na distância que a missão pede', () => {
  const T = {}; for (const k of 'neso') { T['apocalypse:puerto_' + k] = k == 'e' || k == 'o' ? [3, 7] : [7, 3]; T['apocalypse:barcaza_isla_' + k] = [2, 2] }
  // rio de leste a oeste com 200 blocos; no segundo, estreito demais para a ilha; no terceiro, cortado por terra
  for (const [ancho, corte, hay] of [[200, null, true], [40, null, false], [200, 1000, true]]) for (const sin of [false, true]) {
    const agua = (x, z) => z > -400 && z < -400 + ancho && !(corte && x > corte && x < corte + 32), alto = (x, z) => agua(x, z) ? 52 : 70
    const T2 = Object.fromEntries(Object.entries(T).filter(([k]) => !sin || !/isla/.test(k))), q = servidor({ edificios: T2, terreno: (x, z) => ({ agua: agua(x, z), ciudad: false, bosque: false, alto: alto(x, z) }) }); q.v('vdEmpieza(Utils.server)'); q.ctx.ag = agua
    q.v('VD.r = { lugares: [], caminos: [], pueblos: {} }; VD.usados = {}; VD.g.ciudad.fill(0); for (var n = 0; n < VD.g.agua.length; n++) { VD.g.agua[n] = ag((n % 301) * 32 - 4800, Math.floor(n / 301) * 32 - 3200) ? 1 : 0; VD.g.alto[n] = 70 } L1 = { q: "harbor", id: "puerto", x: 900, z: -650 }; vdReserva(Utils.server.overworld(), VD_LC.lostCitiesImp.getLostInfo(Utils.server.overworld()), L1); VD.r.lugares.push(L1); C1 = vlCola(); vdAgua(C1, Utils.server.overworld(), VD_LC.lostCitiesImp.getLostInfo(Utils.server.overworld()), L1); while (C1.paso()) {}')
    const l = q.v('L1'), R = q.v('VD.r').rio, is = (l.fs || []).find(f => /barcaza/.test(f[0])); as.ok(l.f && R, 'sem porto ou sem rio'); as.equal(!!is, hay && !sin, 'ilha com largura ' + ancho)
    // nenhuma água fica como cidade, e as peças ficam
    const N = new Map(q.v('vdNivelRio(Utils.server.overworld())').map(e => [e[0].x + ',' + e[0].z, e[1]])), [w, d] = T[l.f[0]]
    for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) as.equal(N.get((l.f[1] + i) + ',' + (l.f[2] + j)), 71)
    let n = 0; for (let a = -8; a < 9; a++) for (let b = -8; b < 9; b++) { const x = Math.floor(l.x / 16) + a, z = Math.floor(l.z / 16) + b, k = N.get(x + ',' + z); if (agua(x * 16 + 8, z * 16 + 8)) { n++; as.ok(k === 40 || is && k === 71 && x - is[1] < 2 && z - is[2] < 2, 'água como cidade em ' + x + ',' + z) } }; as.ok(n > 10)
    as.ok(R.c.length >= 5 && R.c.every(c => c[2].length == 16)); as.ok(JSON.stringify(R).length < 6000, 'pesa ' + JSON.stringify(R).length)
    if (!is) continue
    const [id, cx, cz] = is, s = id.slice(-1), D = Math.hypot(cx * 16 + 16 - l.x, cz * 16 + 16 - l.z); as.ok(D >= 80 && D <= 250, 'a ' + D)
    for (let x = cx * 16; x < cx * 16 + 32; x++) for (let z = cz * 16; z < cz * 16 + 32; z++) as.ok(agua(x, z), 'a ilha toca a terra')
    if (corte) as.ok((cx * 16 < corte) == (l.x < corte), 'a ilha ficou do outro lado do corte')
    for (const t of [11, 20]) { const mx = cx * 16 + (s == 'e' ? 25 : s == 'o' ? 6 : t), mz = cz * 16 + (s == 's' ? 25 : s == 'n' ? 6 : t); let m = 99; for (let a = -30; a <= 30; a++) for (let b = -30; b <= 30; b++) if (!agua(mx + a, mz + b)) m = Math.min(m, Math.hypot(a, b)); as.ok(m >= 8 && m <= 17, 'margem a ' + m) }
  }
})
test('a água junto do porto volta ao fundo que tinha e o que foi construído fica', () => {
  const M = new Map(), k = (x, y, z) => x + ',' + y + ',' + z, base = (x, y, z) => y > 67 - (x & 15) ? (y > 62 ? 'minecraft:air' : 'minecraft:water') : 'minecraft:dirt', de = (x, y, z) => M.get(k(x, y, z)) || base(x, y, z)
  const lv = { getChunk: () => ({ getInhabitedTime: () => 0 }), getHeight: (t, x, z) => { let y = 90; while (de(x, y, z) == 'minecraft:air') y--; return y + 1 }, getBlockState: p => { const b = de(p.x, p.y, p.z); return { isAir: () => b == 'minecraft:air', getBlock: () => ({ getId: () => b }) } }, setBlock: (p, b) => { M.set(k(p.x, p.y, p.z), String(b)) } }
  for (let y = 60; y < 70; y++) M.set(k(3, y, 3), 'minecraft:oak_planks')
  const s = servidor(); s.ctx.lvR = lv; const F = Array.from({ length: 16 }, (_, i) => i % 4 == 3 ? 66 : 55); s.ctx.qR = [0, 0, F]; const t = s.v('vrCauce(lvR, qR)'); let n = 0; while (!t()) as.ok(n++ < 100)
  as.equal(de(0, 64, 0), 'minecraft:air'); as.equal(de(0, 62, 0), 'minecraft:water'); as.equal(de(0, 56, 0), 'minecraft:water'); as.equal(de(0, 55, 0), 'minecraft:dirt'); as.equal(de(3, 64, 3), 'minecraft:oak_planks'); as.equal(de(13, 54, 0), 'minecraft:dirt')
})
test('um vizinho vencido na memória de Lost Cities não desfaz a altura do rio nem a do porto', () => {
  const T = { 'apocalypse:puerto_s': [7, 3] }, agua = (x, z) => z > -400 && z < -200, q = servidor({ edificios: T, terreno: (x, z) => ({ agua: agua(x, z), ciudad: false, bosque: false, alto: agua(x, z) ? 52 : 78 }) }); q.v('vdEmpieza(Utils.server)'); q.ctx.ag = agua
  q.v('VD.r = { lugares: [], caminos: [], pueblos: {} }; VD.usados = {}; VD.antes = null; L1 = { q: "harbor", id: "puerto", x: 840, z: -424, f: ["apocalypse:puerto_s", 49, -28] }; vdRio(L1); VD.nivel = vdNivelTodo(Utils.server.overworld(), null); VD.nivelI = 0; vdNivela(true)')
  const l = q.v('VD.nivel').map(e => [e[0].x + ',' + e[0].z, e[1]]), pide = l.filter(e => e[1] !== null), igual = () => pide.every(([c, h], i) => pide.slice(i + 1).some(e => e[0] == c) || q.alturas.get(c).getHeight() == h)
  as.ok(pide.length > 50 && igual()); const n = new Set(l.map(e => e[0])); for (const [c] of l) { const [x, z] = c.split(',').map(Number); as.ok(Math.abs(x) > 2 || Math.abs(z) > 2 || n.has(c)) }
  // vence qualquer um dos chunks lidos: na passada seguinte tudo volta a ficar como foi pedido
  for (const c of [...n].filter((_, i) => i % 7 == 0)) { q.alturas.delete(c); q.v('VD.nivelI = 0; vdNivela(true)'); as.ok(igual(), c) }
  // e quem pergunta por um vizinho de fora da lista de alturas não faz Lost Cities ler o grupo outra vez, porque ele também é lido
  const de = new Set(pide.map(e => e[0])), fora = [...n].filter(c => !de.has(c)); as.ok(fora.length); for (const c of fora) as.ok(q.alturas.has(c))
})
