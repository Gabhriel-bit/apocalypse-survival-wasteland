// O baú que aparece ao limpar um prédio que não tinha nenhum.  node --test testes/unit/predio_premio.test.js
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path')
const { carrega, RAIZ, Tag } = require('./ambiente')
const LC = path.join(RAIZ, 'data/apocalypse/lostcities'), le = p => JSON.parse(fs.readFileSync(path.join(LC, p), 'utf8'))

// uma escola de 3 x 3 chunks a partir do chunk (10, 20): paredes por fora, um muro com uma porta no meio, chão em y 63 e teto em y 70
function mundo(o = {}) {
  const X0 = 160, Z0 = 320, postos = {}, ditos = [], cmds = [], P = class { constructor(x, y, z) { this.x = x; this.y = y; this.z = z } }
  const tipo = 'tipo' in o ? o.tipo : (x, z) => x >= 10 && x < 13 && z >= 20 && z < 23 ? 'apocalypse:escuela_' + (x - 10) + '_' + (z - 20) : null
  const s = carrega(['server_scripts/predio_premio.js'], { java: {
    'net.minecraft.core.BlockPos': P, 'net.minecraft.world.level.levelgen.Heightmap$Types': { MOTION_BLOCKING_NO_LEAVES: 'a' },
    'mcjty.lostsouls.setup.ModSetup': { lostCities: { getLostInfo: () => ({ getRealHeight: n => 51 + n * 6, getChunkInfo: (x, z) => ({ getBuildingType: () => tipo(x, z), getCityLevel: () => o.nivel || 2, getNumCellars: () => o.poroes || 0 }) }) } },
    'mcjty.lostsouls.data.LostSoulData': { getSoulData: () => ({ isHaunted: () => o.infestado !== false, getTotalMobs: () => 40, getNumberKilled: () => 'mortos' in o ? o.mortos : 40 }) }
  } })
  const id = (x, y, z) => {
    if (postos[[x, y, z]]) return postos[[x, y, z]]
    if (y <= 63 || y == 70) return 'minecraft:stone'
    const i = x - X0, j = z - Z0; if (i < 0 || j < 0 || i > 47 || j > 47) return 'minecraft:air'
    if (i == 0 || j == 0 || i == 47 || j == 47) return 'minecraft:stone'
    if (i == 24) return j == 24 ? 'minecraft:oak_door' : 'minecraft:stone'
    return o.cheio ? 'minecraft:carpet' : 'minecraft:air'
  }
  const duro = q => !/air|carpet|door/.test(q), srv = { players: [], persistentData: new Tag({ premio_predios: {} }), runCommandSilent: c => { assert.match(c, /^execute in minecraft:overworld run /); c = c.slice(35); cmds.push(c); const m = /^setblock (\S+) (\S+) (\S+) ([a-z_:]+)/.exec(c); if (m && !o.falha) postos[[+m[1], +m[2], +m[3]]] = m[4] } }
  const level = {
    getServer: () => srv, getDifficulty: () => o.dificuldade || 'NORMAL', getDimension: () => 'minecraft:overworld', getHeight: (t, x, z) => x >= X0 && x < X0 + 48 && z >= Z0 && z < Z0 + 48 ? 71 : 64,
    getBlock: (x, y, z) => ({ id: id(x, y, z) }), getBlockState: p => ({ isAir: () => id(p.x, p.y, p.z) == 'minecraft:air', blocksMotion: () => duro(id(p.x, p.y, p.z)), isCollisionShapeFullBlock: () => duro(id(p.x, p.y, p.z)) }),
    runCommandSilent: () => assert.fail('roda com a permissão do jogador: sem operador não põe nada')
  }
  const pessoa = (x, z, y = 64) => { const p = { username: 'Alguem', x: x + 0.5, y, z: z + 0.5, getLevel: () => level, isSpectator: () => !!o.espectador, blockPosition: () => ({ getX: () => x, getY: () => y, getZ: () => z }), tell: t => ditos.push(String(t)) }; srv.players.push(p); return p }
  return { s, level, pessoa, ditos, cmds, id, baus: () => Object.keys(postos).map(k => k.split(',').map(Number)) }
}

test('limpo o prédio, aparece um baú encostado na parede, perto de quem está dentro, e só um', () => {
  const r = mundo(), p = r.pessoa(170, 340), o = r.s.ppPremia(p); assert.ok(o)
  const [x, y, z, lado] = o, [dx, dz] = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }[lado], d = Math.hypot(x - 170, z - 340)
  assert.equal(y, 64); assert.ok(d >= 3 && d <= 12, String(d)); assert.equal(r.id(x - dx, y, z - dz), 'minecraft:stone'); assert.equal(r.id(x + dx, y, z + dz), 'minecraft:air')
  assert.match(r.cmds[0], /^setblock \d+ 64 \d+ lootr:lootr_chest\[facing=\w+\]\{LootTable:"apocalypse:registro\/premio_escuela"\}$/)
  assert.equal(r.ditos.length, 1); assert.match(r.ditos[0], /^There was a chest hidden in this building, \d+ blocks from you\.$/)
  assert.equal(r.s.ppPremia(p), null); assert.equal(r.s.ppPremia(r.pessoa(200, 350)), null); assert.equal(r.baus().length, 1)
})
test('nada antes de limpar, num prédio sem infestação, em outro prédio, na rua, em paz ou para espectador', () => {
  for (const o of [{ mortos: 39 }, { infestado: false }, { tipo: () => 'apocalypse:hotel_0_0' }, { tipo: () => null }, { dificuldade: 'PEACEFUL' }, { espectador: true }]) { const r = mundo(o); assert.equal(r.s.ppPremia(r.pessoa(170, 340)), null, JSON.stringify(o)); assert.deepEqual(r.cmds, []) }
  const r = mundo(); assert.equal(r.s.ppPremia(r.pessoa(150, 340)), null)
})
test('sem lugar agora, fica para depois: não se perde', () => {
  const r = mundo({ cheio: true }), p = r.pessoa(170, 340); assert.equal(r.s.ppPremia(p), null)
  const f = mundo({ falha: true }), q = f.pessoa(170, 340); assert.equal(f.s.ppPremia(q), null); assert.equal(f.s.ppPremia(q), null); assert.deepEqual(f.ditos, []); assert.match(f.s.v('PPA.porque.Alguem'), /não ficou no lugar/); assert.match(r.s.v('PPA.porque.Alguem'), /não há onde/)
})
test('numa caverna debaixo do prédio não aparece; nos porões sim', () => {
  // o mesmo lugar, com o prédio 12 blocos acima: tem teto e paredes, mas não é o prédio
  const r = mundo({ nivel: 4 }); assert.equal(r.s.ppPremia(r.pessoa(170, 340)), null); assert.match(r.s.v('PPA.porque.Alguem'), /caverna/); assert.deepEqual(r.cmds, []); assert.equal(r.s.ppOnde(r.level, [170, 64, 340], { lote: 'escuela', x: 10, z: 20 }), null)
  const p = mundo({ nivel: 4, poroes: 2 }); assert.ok(p.s.ppPremia(p.pessoa(170, 340)))
})
test('nunca ao lado de uma porta', () => { const r = mundo(); for (const [x, z] of [[183, 340], [185, 344], [181, 345]]) assert.equal(r.s.ppServe(r.level, 183, 64, 344), null, x + ',' + z); assert.ok(r.s.ppServe(r.level, 183, 64, 340)) })
test('os oito lotes existem no pack, não têm baú próprio, e cada um tem a sua tabela', () => {
  const { s } = mundo(), l = Object.entries({ aceria: 'aceria', escuela: 'escuela', estacion_tren: 'estacion_tren', mina: 'mina', pueblo_bomberos_0_2: 'bomberos', pueblo_deposito: 'deposito', pueblo_iglesia_0_2: 'iglesia', pueblo_estacion_0_2n: 'gasolinera' })
  for (const [lote, tabela] of l) {
    le('multibuildings/' + lote + '.json').buildings.forEach((f, i) => f.forEach((n, j) => assert.deepEqual({ ...s.ppLote(n, 100 + i, 200 + j) }, { lote, x: 100, z: 200 }, n)))
    const t = JSON.parse(fs.readFileSync(path.join(RAIZ, 'data/apocalypse/loot_tables/registro/premio_' + tabela + '.json'), 'utf8')); assert.equal(t.pools[0].rolls, 6)
  }
})
