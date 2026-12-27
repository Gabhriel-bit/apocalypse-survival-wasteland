// Onde se nasce num mundo novo e o que a tecla do mapa faz sem nenhuma folha lida, sem abrir o jogo.  node --test testes/unit/inicio_seguro.test.js
const { test } = require('node:test'), as = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path')
const PACK = path.join(__dirname, '../../pack'), lee = p => fs.readFileSync(path.join(PACK, p), 'utf8')

// um terreno de mentira: chao(x, z) é o último bloco sólido; por(x, y, z) devolve o que há acima ou no lugar dele
function jogo(o = {}) {
  const ev = {}, on = n => f => { ev[n] = f }, avisos = [], cmds = [], G = {}
  const chao = o.chao || (() => 70), por = o.por || (() => null), id = (x, y, z) => por(x, y, z) || (y > chao(x, z) ? 'minecraft:air' : y == chao(x, z) ? 'minecraft:grass_block' : 'minecraft:dirt')
  const passa = b => /air$|:(grass|fern|tall_grass|dead_bush|floor_grime|rubble_low|newspaper|\w*sign)$/.test(b), alto = (x, z, f) => { for (let y = 120; y > 40; y--) { const b = id(x, y, z); if (!passa(b) && (f || !/leaves/.test(b))) return y + 1 } return 40 }
  const lv = { inicio: o.inicio || [0, 90, 0], getHeight: (t, x, z) => alto(x, z, t == 'tudo'), getBlock: (x, y, z) => ({ id: [x, y, z].join() == painel ? 'radiotowers:radio_panel' : id(x, y, z) }), getServer: () => server, getChunk: () => 0, getBlockState: p => ({ getFluidState: () => ({ isEmpty: () => !/water|lava/.test(id(p.x, p.y, p.z)) }) }), hasChunk: (x, z) => Math.max(Math.abs(x), Math.abs(z)) <= 11, getSharedSpawnPos: () => ({ getX: () => lv.inicio[0], getZ: () => lv.inicio[2] }), setDefaultSpawnPos: p => { lv.inicio = [p.x, p.y, p.z]; lv.trocas = (lv.trocas || 0) + 1 } }
  const server = { overworld: () => lv, runCommandSilent: c => { cmds.push(c); const t = /^place template radiotowers:tower (\S+) (\S+) (\S+)$/.exec(c); if (t && !o.semModelo) painel = [+t[1] + 2, +t[2] + 25, +t[3] + 5].join() } }; let painel = ''
  const jaTem = { v: false }, ini = o.torres || [], reg = { registryOrThrow: q => ({ get: id => q == 'conjuntos' ? { placement: () => ({ spacing: () => 34, getPotentialStructureChunk: (s, x, z) => ({ x: Math.floor(x / 34) * 34 + 4, z: Math.floor(z / 34) * 34 + 6 }) }) } : id.s }) }
  Object.assign(lv, { registryAccess: () => reg, getChunkSource: () => ({ getGeneratorState: () => ({ getLevelSeed: () => 1 }), getChunk: (x, z) => ({ getStartForStructure: q => { const t = ini.find(t => t[0] == q && Math.floor(t[1] / 34) == Math.floor(x / 34) && Math.floor(t[2] / 34) == Math.floor(z / 34)); if (o.quebra) throw new Error('quebrou'); return t ? { isValid: () => true, getBoundingBox: () => ({ minX: () => x * 16 - 8, maxX: () => x * 16 + 8, minZ: () => z * 16 - 8, maxZ: () => z * 16 + 8 }) } : null } }) }) })
  const ctx = vm.createContext({ VD: o.vale, VD_INICIO_EN_LARKIN: true, Platform: { isLoaded: () => !o.semMod }, global: G, console: { info: a => avisos.push(a), warn: a => avisos.push(a), error: a => avisos.push('ERRO ' + a) }, ServerEvents: { loaded: on('carga') }, PlayerEvents: { loggedIn: on('entra'), respawned: on('renasce') }, Java: { loadClass: n => /GuaranteedSpawnTowerData/.test(n) ? { get: () => ({ setPlaced: v => { jaTem.v = v } }) } : /Registries/.test(n) ? { STRUCTURE_SET: 'conjuntos', STRUCTURE: 'estruturas' } : /ResourceLocation/.test(n) ? class { constructor(s) { this.s = s } } : /BlockPos/.test(n) ? class { constructor(x, y, z) { Object.assign(this, { x, y, z }) } } : { MOTION_BLOCKING_NO_LEAVES: 'chao', MOTION_BLOCKING: 'tudo' } } })
  vm.runInContext(lee('kubejs/server_scripts/inicio_seguro.js'), ctx); return { jaTem, ev, lv, server, cmds, avisos, G, id, alto, nasce() { G.mundoNace = true; ev.carga({ server }) } }
}
const arvores = (x, y, z) => { const a = x - Math.round(x / 9) * 9, b = z - Math.round(z / 9) * 9; return a == 0 && b == 0 && y > 70 && y < 77 ? 'minecraft:oak_log' : Math.max(Math.abs(a), Math.abs(b)) <= 3 && y > 76 && y < 80 ? 'minecraft:oak_leaves' : null }

test('num bosque o início cai no chão, a céu aberto, e não na copa', () => {
  const q = jogo({ por: arvores }); q.nasce(); const [x, y, z] = q.lv.inicio
  as.equal(y, 71); as.equal(q.alto(x, z, true), 71, 'debaixo de uma árvore'); as.ok(Math.hypot(x, z) < 12); as.deepEqual(q.cmds, ['gamerule spawnRadius 0']); as.ok(!q.avisos.some(a => /ERRO/.test(a)))
})
test('nunca num telhado, à beira de uma queda, na água nem junto da lava', () => {
  const predio = jogo({ chao: (x, z) => Math.max(Math.abs(x), Math.abs(z)) <= 12 ? 90 : 70 }); predio.nasce(); as.equal(predio.lv.inicio[1], 71); as.ok(Math.max(...[0, 2].map(i => Math.abs(predio.lv.inicio[i]))) >= 15)
  const morro = jogo({ chao: (x, z) => 90 - Math.floor(Math.hypot(x, z) / 5) * 5 * (Math.hypot(x, z) < 20 ? 1 : 0) - (Math.hypot(x, z) < 20 ? 0 : 20) }); morro.nasce(); const [a, b, c] = morro.lv.inicio; for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) as.ok(morro.alto(a + i, c + j) >= b - 3, 'à beira de uma queda ' + morro.lv.inicio)
  const lago = jogo({ por: (x, y, z) => Math.hypot(x, z) < 30 && y == 70 ? 'minecraft:water' : null }); lago.nasce(); as.ok(Math.hypot(lago.lv.inicio[0], lago.lv.inicio[2]) >= 30)
  const lava = jogo({ por: (x, y, z) => Math.hypot(x, z) < 5 && y == 70 ? 'minecraft:lava' : null }); lava.nasce(); as.ok(Math.hypot(lava.lv.inicio[0], lava.lv.inicio[2]) >= 8)
})
test('sem lugar bom fica o do jogo, com aviso; num mundo já começado nada muda', () => {
  const mar = jogo({ por: (x, y) => y == 70 ? 'minecraft:water' : null }); mar.nasce(); as.equal(mar.lv.trocas, undefined); as.ok(/No safe ground/.test(mar.avisos[0])); as.deepEqual(mar.cmds, [])
  const velho = jogo({ por: arvores }); velho.ev.carga({ server: velho.server }); as.equal(velho.lv.trocas, undefined); velho.nasce(); velho.ev.carga({ server: velho.server }); as.equal(velho.lv.trocas, 1)
  as.match(lee('kubejs/startup_scripts/valle_nace.js'), /CreateSpawnPosition', event => \{\s*global\.mundoNace = true/)
})
test('ninguém chega nem renasce com um zumbi em cima; chefes e gente da história ficam', () => {
  const q = jogo(), bicho = (x, o = {}) => ({ x, y: 71, z: 0, fora: false, isLiving: () => true, isMonster: () => !o.vaca, hasCustomName: () => !!o.nome, isPersistenceRequired: () => !!o.fixo, discard() { this.fora = true } })
  const l = [bicho(3), bicho(20), bicho(40), bicho(3, { nome: 1 }), bicho(3, { fixo: 1 }), bicho(3, { vaca: 1 }), { x: 1, y: 71, z: 0, isLiving: () => false }], d = {}, p = { x: 0, y: 71, z: 0, level: { dimension: 'minecraft:overworld', getEntities: () => l }, stats: { getPlayTime: () => 0 }, cama: null, getRespawnPosition: () => p.cama, persistentData: { getBoolean: k => !!d[k], putBoolean: (k, v) => { d[k] = v } } }
  q.ev.entra({ player: p }); as.deepEqual(l.map(e => !!e.fora), [true, true, false, false, false, false, false]); l[0].fora = l[1].fora = false; q.ev.entra({ player: p }); as.ok(!l[0].fora, 'só na primeira vez')
  p.cama = {}; q.ev.renasce({ player: p }); as.ok(!l[0].fora, 'com cama não'); p.cama = null; q.ev.renasce({ player: p }); as.deepEqual([l[0].fora, l[1].fora], [true, false]); as.ok(!q.avisos.some(a => /ERRO/.test(a)), q.avisos[0])
})
test('a tecla do mapa: com o papel em uso o mapa grande do Xaero nunca abre, e sem folha lida sai um aviso', () => {
  const s = lee('kubejs/client_scripts/mapa_jugador.js'), f = n => s.split('\n').find(l => l.startsWith('global.' + n + ' = ')), ditos = [], abertos = []
  const c = vm.createContext({ global: {}, MJ: { d: { hojas: [] }, hoja: null }, mjAbre: (h, k) => abertos.push([h, k]), mjTxt: k => k, Client: { gui: { setOverlayMessage: t => ditos.push(t) } } }); vm.runInContext(f('mapaPorTecla') + '\n' + f('mapaAlAbrir'), c)
  const tela = n => { const e = { fora: false, getNewScreen: () => n && { getClass: () => ({ getName: () => n }) }, setCanceled() { e.fora = true } }; c.global.mapaAlAbrir(e); return e.fora }
  c.global.mapaPorTecla(); as.deepEqual([ditos, abertos], [['ui.none'], []]); c.MJ.d.hojas = ['leaflet', 'road']; c.global.mapaPorTecla(); as.deepEqual([ditos.length, abertos], [1, [['road', true]]])
  as.equal(tela('xaero.map.gui.GuiMap'), false, 'num mundo antigo o Xaero continua'); c.global.mapaPapel = true; as.equal(tela('xaero.map.gui.GuiMap'), true); as.equal(tela('net.minecraft.client.gui.screens.ChatScreen'), false); as.equal(tela(null), false)
  as.match(lee('kubejs/startup_scripts/mapa_jugador.js'), /ScreenEvent\$Opening'.*global\.mapaAlAbrir\(e\)/)
  for (const f of fs.readdirSync(path.join(PACK, 'kubejs/assets/apocalypse_mapa/lang'))) as.ok(JSON.parse(lee('kubejs/assets/apocalypse_mapa/lang/' + f))['apocalypse.map.ui.none'], f)
})
test('a missão promete uma torre de rádio perto do início: se a natural está perto, o mod não põe outra; se não, põe a dele', () => {
  as.match(lee('config/radiotowers-common.toml'), /^\s*guaranteeSpawnTower = true$/m)
  const perto = jogo({ torres: [['radiotowers:radiotower_2', 4, 6]] }); perto.nasce(); as.equal(perto.jaTem.v, true); as.ok(perto.avisos.some(a => /Natural radio tower \d+ blocks/.test(a)))
  const longe = jogo({ torres: [['radiotowers:radiotower', 4, 6]], inicio: [-150, 90, -90] }); longe.nasce(); as.equal(longe.jaTem.v, false, 'a mais de 160 blocos não conta')
  const nenhuma = jogo(); nenhuma.nasce(); as.equal(nenhuma.jaTem.v, false); const mau = jogo({ torres: [['radiotowers:radiotower', 4, 6]], quebra: 1 }); mau.nasce(); as.equal(mau.jaTem.v, false, 'com erro, o mod põe a dele'); as.equal(mau.lv.inicio[1], 71)
  const velho = jogo({ torres: [['radiotowers:radiotower', 4, 6]] }); velho.ev.carga({ server: velho.server }); as.equal(velho.jaTem.v, false)
  for (const n of ['leaf', 'main', 'sand', 'spruce']) { const z = JSON.parse(lee(`kubejs/data/apotheosis/worldgen/structure_set/tower_${n}.json`)).placement.exclusion_zone; as.equal(z.other_set, 'radiotowers:radiotower'); as.ok(z.chunk_count >= 4 && z.chunk_count <= 16) }
})

// ---------- Larkin com as peças de verdade ----------
// as quadras do plano, nos seus chunks, com rua em volta e um prédio alto onde não há peça lida. O piso da cidade fica em y 70
const LC = 'kubejs/data/apocalypse/lostcities/', lc = p => JSON.parse(lee(LC + p + '.json'))
function peca(id) {
  const n = id.split(':')[1], pal = {}, b = new Map(); for (const e of lc('palettes/' + n).palette) pal[e.char] = String(e.block || e.blocks[0].block || 'minecraft:stone').split('[')[0]
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (const q of lc(`buildings/${n}_${i}_${j}`).parts) {
    const a = q.part.split(':')[1]; if (a == 'vacio') continue
    lc('parts/' + a).slices.forEach((f, y) => { const t = Array.isArray(f) ? f.join('') : f; for (let k = 0; k < 256; k++) if (t[k] != ' ' && !/air$/.test(pal[t[k]] || '')) b.set([i * 16 + k % 16, y + 6 * Number(q.range.split(',')[0]), j * 16 + (k >> 4)].join(), pal[t[k]] || 'minecraft:stone') })
  }
  return b
}
function larkin(filtro = () => true, o = {}) {
  const G = {}; vm.runInContext(lee('kubejs/server_scripts/ciudad_datos.js'), vm.createContext({ global: G, console }))
  const m = G.CIUDAD.map(q => [q.id, 4 * q.a + 1, 4 * q.b + 1, q.uso, q.ruina, q.w || 3, q.d || 3]).filter(filtro), ler = m.filter(q => /^(plaza|baldio)$/.test(q[3])).map(q => [q, peca(q[0])]), pl = m.find(q => q[3] == 'plaza')
  const por = (x, y, z) => {
    if (y < 70) return 'minecraft:dirt'; for (const [q, b] of ler) { const i = x - q[1] * 16, j = z - q[2] * 16; if (i >= 0 && j >= 0 && i < 48 && j < 48) return b.get([i, y - 70, j].join()) || 'minecraft:air' }
    const a = ((Math.floor(x / 16) % 4) + 4) % 4, b = ((Math.floor(z / 16) % 4) + 4) % 4; return !a || !b ? (y == 70 ? 'minecraft:gray_concrete' : 'minecraft:air') : y < 90 ? 'minecraft:bricks' : 'minecraft:air'
  }
  return { m, pl, q: jogo(Object.assign({ por, inicio: [pl[1] * 16 + 8, 90, pl[2] * 16 + 44], vale: { antes: { k: { f: 1, m } } } }, o)) }
}
test('o mundo novo começa na praça de Larkin, no chão da própria praça', () => {
  assertLigado(); const { pl, q } = larkin(), pedido = [...q.lv.inicio]; q.nasce(); const [x, y, z] = q.lv.inicio
  as.ok(x >= pl[1] * 16 && x < pl[1] * 16 + 48 && z >= pl[2] * 16 && z < pl[2] * 16 + 48, 'fora da praça: ' + q.lv.inicio); as.ok(Math.hypot(x - pedido[0], z - pedido[2]) <= 24); as.ok(y >= 70 && y <= 72); as.match(q.id(x, y - 1, z), /grass_block|dirt|podzol|stone|andesite|concrete/); as.ok(!q.avisos.some(a => /ERRO/.test(a)), q.avisos.join())
})
function assertLigado() { const s = lee('kubejs/server_scripts/valle_datos.js'); as.match(s, /^var VD_INICIO_EN_LARKIN = true/m); as.match(s, /vdSinMeteoro\(lv, k\); vdSinTorres\(lv, k\)/) }
test('a torre de Larkin fica num terreno baldio, plano, a menos de 260 blocos da praça, e o mod não põe outra', () => {
  for (const [f, max] of [[() => true, 170], [m => m[0] != 'apocalypse:pueblo_baldio_0_2', 210], [m => m[3] != 'baldio' || m[0] == 'apocalypse:pueblo_baldio_0_1', 260]]) {
    const { m, q } = larkin(f); q.nasce(); const c = q.cmds.find(c => /^place template/.test(c)), [x, y, z] = c.split(' ').slice(3).map(Number), i = q.lv.inicio
    const lote = m.find(k => k[3] == 'baldio' && x >= k[1] * 16 && x + 12 <= k[1] * 16 + 48 && z >= k[2] * 16 && z + 19 <= k[2] * 16 + 48); as.ok(lote, 'fora de um baldio: ' + c); as.ok(y >= 69 && y <= 71, c)
    let torto = 0; for (let a = 0; a < 12; a++) for (let b = 0; b < 19; b++) if (Math.abs(q.alto(x + a, z + b) - 1 - y) > 1) torto++; as.ok(torto <= 34, lote[0] + ': ' + torto + ' de 228 colunas fora do nível')
    as.equal(q.jaTem.v, true); as.ok(Math.hypot(x + 6 - i[0], z + 9 - i[2]) < max, c); as.ok(q.cmds.some(k => /^fill .* minecraft:grass_block replace minecraft:wet_sponge$/.test(k))); as.ok(!q.avisos.some(a => /ERRO/.test(a)), q.avisos.join())
  }
  for (const [f, o] of [[m => m[3] != 'baldio', {}], [() => true, { semModelo: 1 }]]) { const { q } = larkin(f, o); q.nasce(); as.equal(q.jaTem.v, false, 'sem lugar ou sem modelo, o mod põe a dele'); as.ok(!q.avisos.some(a => /ERRO/.test(a)), q.avisos.join()) }
})
test('sem praça na semente, o início é o seguro de sempre', () => { const q = jogo({ por: arvores, vale: { antes: null } }); q.nasce(); as.equal(q.lv.inicio[1], 71); as.ok(!q.cmds.some(c => /place/.test(c))); as.ok(!q.avisos.some(a => /ERRO/.test(a))) })
