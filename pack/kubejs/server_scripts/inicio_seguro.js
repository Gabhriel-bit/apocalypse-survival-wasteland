// priority: 30
// Dónde se aparece en un mundo nuevo, y dónde se vuelve a nacer sin cama: en el suelo, a cielo abierto, sin agua, lava ni desnivel, y sin un zombi encima.
// El juego elige el punto antes de que exista el terreno y después acepta la copa de un árbol o un techo. Acá se corrige una sola vez, cuando el terreno del inicio ya está y todavía no entró nadie.
// Vale igual si el mundo empieza en la plaza de Larkin (VD_INICIO_EN_LARKIN): se busca desde el punto que haya.
var IS_Pos = Java.loadClass('net.minecraft.core.BlockPos'), IS_Tipo = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types')
var IS = { R: 96, LIMPIA: 24 }                                   // hasta dónde busca (el juego ya cargó 176 bloques a la redonda) y a qué distancia no queda un monstruo
// suelo de verdad o de calle. Nada de hojas, troncos, techos de losa, autos ni muebles
var IS_SUELO = /^minecraft:(grass_block|dirt|coarse_dirt|rooted_dirt|podzol|mycelium|moss_block|mud|packed_mud|clay|(red_)?sand|(red_|smooth_)?sandstone|gravel|stone|smooth_stone|andesite|diorite|granite|tuff|(mossy_)?cobblestone|(cracked_|mossy_)?stone_bricks|snow_block|\w+_concrete|\w*terracotta)$/
// lo que no estorba al pie
var IS_AIRE = /^minecraft:(air|cave_air|grass|tall_grass|fern|large_fern|dead_bush|snow|dandelion|poppy|cornflower|oxeye_daisy|azure_bluet|\w+_tulip|allium|lily_of_the_valley|brown_mushroom|red_mushroom)$|^apocalypse:(leaf_litter|puddle|ground_)/
var IS_MALO = /lava|magma|fire|cactus|sweet_berry|wither_rose|powder_snow|cobweb|spawner|pointed_dripstone/

// m: { alto(x, z): el primer aire sobre el suelo, sin contar hojas; cielo(x, z): el primer aire sobre todo; id(x, y, z); agua(x, y, z); listo(x, z): ¿el chunk está cargado? }
function isSirve(m, x, z) {
  var y = m.alto(x, z), i, j, h, q; if (!m.listo(x, z) || m.cielo(x, z) > y + 2 || !IS_SUELO.test(m.id(x, y - 1, z)) || !IS_AIRE.test(m.id(x, y, z)) || !IS_AIRE.test(m.id(x, y + 1, z))) return null
  for (i = -4; i <= 4; i++) for (j = -4; j <= 4; j++) {
    if (!m.listo(x + i, z + j)) return null; h = m.alto(x + i, z + j); q = Math.max(Math.abs(i), Math.abs(j))
    if (q <= 1 ? h != y : q <= 2 ? Math.abs(h - y) > 1 : h < y - 3) return null                     // se puede dar un paso para cualquier lado sin caer
    if (m.agua(x + i, h - 1, z + j) || IS_MALO.test(m.id(x + i, h - 1, z + j)) || IS_MALO.test(m.id(x + i, h, z + j))) return null
  }
  // un techo plano también es parejo: tiene que estar a la altura de lo que lo rodea, no arriba
  var l = []; for (i = -16; i <= 16; i += 4) for (j = -16; j <= 16; j += 4) if (m.listo(x + i, z + j)) l.push(m.alto(x + i, z + j)); l.sort((a, b) => a - b)
  return y - l[Math.floor(l.length * 0.3)] > 3 ? null : y
}
// el más cercano al punto pedido, en anillos: [x, y, z] o null
function isBusca(m, x, z, R) {
  var r, i, j, y; for (r = 0; r <= R; r++) for (i = -r; i <= r; i++) for (j = -r; j <= r; j += Math.abs(i) == r ? 1 : Math.max(1, 2 * r)) { y = isSirve(m, x + i, z + j); if (y !== null) return [x + i, y, z + j] }
  return null
}
function isMundo(lv) {
  var alto = (t, x, z) => Number(lv.getHeight(t, x, z))
  return { alto: (x, z) => alto(IS_Tipo.MOTION_BLOCKING_NO_LEAVES, x, z), cielo: (x, z) => alto(IS_Tipo.MOTION_BLOCKING, x, z), id: (x, y, z) => String(lv.getBlock(x, y, z).id), agua: (x, y, z) => !lv.getBlockState(new IS_Pos(x, y, z)).getFluidState().isEmpty(), listo: (x, z) => lv.hasChunk(Math.floor(x / 16), Math.floor(z / 16)) }
}
// solo en un mundo que acaba de nacer (startup_scripts/valle_nace.js): en uno ya jugado el punto de inicio no se toca
ServerEvents.loaded(event => {
  if (!global.mundoNace) return; global.mundoNace = false
  try {
    var lv = event.server.overworld(), p = lv.getSharedSpawnPos(), a = [Number(p.getX()), Number(p.getZ())], q = isBusca(isMundo(lv), a[0], a[1], IS.R)
    if (!q) { console.warn('[Apocalypse] No safe ground near the start; the game keeps its own'); return }
    lv.setDefaultSpawnPos(new IS_Pos(q[0], q[1], q[2]), 0); event.server.runCommandSilent('gamerule spawnRadius 0')   // con radio el juego sortea otra columna, y puede ser un árbol
    console.info('[Apocalypse] Start moved to safe ground: ' + q.join(',') + ' (' + Math.round(Math.sqrt((q[0] - a[0]) * (q[0] - a[0]) + (q[2] - a[1]) * (q[2] - a[1]))) + ' blocks)')
  } catch (e) { console.error('[Apocalypse] safe start: ' + e) }
})
// quien aparece por primera vez, o vuelve a nacer sin cama, no lo hace al lado de un monstruo. No se toca al que tiene nombre o no desaparece (jefes y gente de la historia)
function isLimpia(p, R) {
  var n = 0; if (String(p.level.dimension) != 'minecraft:overworld') return n
  p.level.getEntities().forEach(e => { if (e.isLiving() && e.isMonster() && !e.hasCustomName() && !e.isPersistenceRequired() && Math.abs(e.x - p.x) <= R && Math.abs(e.z - p.z) <= R && Math.abs(e.y - p.y) <= R) { e.discard(); n++ } }); return n
}
PlayerEvents.loggedIn(event => { var p = event.player, d = p.persistentData; if (d.getBoolean('apoc_llego')) return; d.putBoolean('apoc_llego', true); try { if (Number(p.stats.getPlayTime()) < 100) isLimpia(p, IS.LIMPIA) } catch (e) { console.error('[Apocalypse] safe start, first login: ' + e) } })
PlayerEvents.respawned(event => { try { if (event.player.getRespawnPosition() == null) isLimpia(event.player, IS.LIMPIA / 2) } catch (e) { console.error('[Apocalypse] safe start, respawn: ' + e) } })
