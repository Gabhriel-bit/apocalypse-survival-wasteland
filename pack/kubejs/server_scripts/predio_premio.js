// Apocalypse Survival - Baú de prêmio: oito prédios não tinham nenhum baú, e limpá-los só dava uma chance de Blueprint.
// Quando um deles fica limpo, aparece um baú com coisas do lugar, encostado numa parede, dentro do prédio e perto de quem está lá. Um por prédio e
// por mundo, com saque próprio para cada jogador (Lootr). Se ninguém está dentro ou não há onde pôr, aparece quando alguém entrar: por isso vale
// também para prédios que já estavam limpos num mundo criado antes. O que sai de cada um está em scripts/botin/matriz.txt, linhas premio|...
// Que prédio está infestado e quantos faltam é a conta do Lost Souls.

// lote do Lost Cities -> tabela
const PP_LUGAR = { aceria: 'aceria', escuela: 'escuela', estacion_tren: 'estacion_tren', mina: 'mina', pueblo_bomberos_0_2: 'bomberos', pueblo_deposito: 'deposito', pueblo_iglesia_0_2: 'iglesia', pueblo_estacion_0_2n: 'gasolinera' }
const PP_PASSO = 40, PP_PERTO = 3, PP_LONGE = 12
const PP_Pos = Java.loadClass('net.minecraft.core.BlockPos'), PP_Alto = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES
const PP_LADO = [['north', 0, -1], ['south', 0, 1], ['west', -1, 0], ['east', 1, 0]]

// 'apocalypse:escuela_1_2' no chunk (x, z) -> { lote, x, z } com o canto do lote; null se não é um dos oito
function ppLote(tipo, x, z) {
  var m = /^apocalypse:(.+)_(\d+)_(\d+)$/.exec(String(tipo))
  return m && PP_LUGAR[m[1]] ? { lote: m[1], x: x - Number(m[2]), z: z - Number(m[3]) } : null
}
function ppTipo(level, x, z) { return Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(level).getChunkInfo(x, z).getBuildingType() }
// o lote do chunk, se já ficou limpo
function ppLimpo(level, x, z) {
  var info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(level); if (info == null) return null
  var q = ppLote(info.getChunkInfo(x, z).getBuildingType(), x, z); if (!q) return null
  var d = Java.loadClass('mcjty.lostsouls.data.LostSoulData').getSoulData(level, x, z, info)
  return d.isHaunted() && Number(d.getTotalMobs()) > 0 && Number(d.getNumberKilled()) >= Number(d.getTotalMobs()) ? q : null
}
// o chão do andar mais baixo do prédio, com os porões (a mina tem seis): abaixo disso é caverna, que também tem teto mas não é o prédio
function ppFundo(level, x, z) {
  var info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(level), q = info.getChunkInfo(x >> 4, z >> 4)
  return Number(info.getRealHeight(q.getCityLevel())) - 6 * Number(q.getNumCellars())
}
// debaixo de um teto, com os quatro lados também. Não é o ptDentro do aviso: numa nave grande as paredes ficam longe demais para ele
function ppCoberto(level, x, y, z) { return [[0, 0]].concat(PP_LADO.map(l => [l[1], l[2]])).every(l => Number(level.getHeight(PP_Alto, x + l[0], z + l[1])) > y + 2) }
// para que lado olha um baú posto ali, ou null: chão firme, ar em cima, parede atrás e passo livre na frente. Nunca ao lado de uma porta
function ppServe(level, x, y, z) {
  var est = (a, b, c) => level.getBlockState(new PP_Pos(a, b, c)), ar = (a, b, c) => est(a, b, c).isAir(), r = null
  if (!ar(x, y, z) || !ar(x, y + 1, z) || !est(x, y - 1, z).isCollisionShapeFullBlock(level, new PP_Pos(x, y - 1, z))) return null
  if (PP_LADO.some(l => String(level.getBlock(x + l[1], y, z + l[2]).id).indexOf('door') >= 0)) return null
  PP_LADO.forEach(l => {
    if (r || !ar(x + l[1], y, z + l[2]) || !ar(x + l[1], y + 1, z + l[2]) || !est(x + l[1], y - 1, z + l[2]).blocksMotion()) return
    if (est(x - l[1], y, z - l[2]).isCollisionShapeFullBlock(level, new PP_Pos(x - l[1], y, z - l[2]))) r = l[0]
  })
  return r && ppCoberto(level, x, y, z) ? r : null
}
// o lugar mais perto da pessoa: [x, y, z, lado], ou null
function ppOnde(level, c, q) {
  var l = [], i, j, k
  for (i = -PP_LONGE; i <= PP_LONGE; i++) for (j = -PP_LONGE; j <= PP_LONGE; j++) { var d = Math.sqrt(i * i + j * j); if (d >= PP_PERTO && d <= PP_LONGE) l.push([d, i, j]) }
  l.sort((a, b) => a[0] - b[0])
  for (k = 0; k < 3; k++) for (i = 0; i < l.length; i++) {              // o andar da pessoa primeiro, depois um degrau acima ou abaixo
    var x = c[0] + l[i][1], y = c[1] + [0, 1, -1][k], z = c[2] + l[i][2], t = ppLote(ppTipo(level, x >> 4, z >> 4), x >> 4, z >> 4)
    if (!t || t.lote != q.lote || t.x != q.x || t.z != q.z || y < ppFundo(level, x, z)) continue
    var lado = ppServe(level, x, y, z); if (lado) return [x, y, z, lado]
  }
  return null
}
// pelo servidor: level.runCommandSilent roda com a permissão de cada jogador, e quem não é operador não põe bloco nem toca som
function ppManda(level, cmd) { level.getServer().runCommandSilent('execute in ' + String(level.getDimension()) + ' run ' + cmd) }
// em que condição parou a última vez de cada pessoa, para as provas: spectator (ou jogo em paz), not_clean (nem um dos oito, ou ainda sujo), given (já deu),
// cave (debaixo do prédio), no_roof (sem teto), no_spot (sem lugar para o baú), not_placed (o bloco não ficou), placed
const PPA = { porque: {} }
function ppPara(p, m) { PPA.porque[String(p.username)] = m; return null }
ServerEvents.unloaded(event => { PPA.porque = {} })
function ppPremia(p) {
  var level = p.getLevel(), b = p.blockPosition(), c = [b.getX(), b.getY(), b.getZ()], d = level.getServer().persistentData
  if (p.isSpectator() || String(level.getDifficulty()) == 'PEACEFUL') return ppPara(p, 'spectator')
  var q = ppLimpo(level, c[0] >> 4, c[2] >> 4); if (!q) return ppPara(p, 'not_clean')
  var k = String(level.getDimension()) + '|' + q.lote + '|' + q.x + ',' + q.z
  if (!d.contains('premio_predios')) d.put('premio_predios', {})
  if (d.getCompound('premio_predios').contains(k)) return ppPara(p, 'given')
  if (c[1] < ppFundo(level, c[0], c[2])) return ppPara(p, 'cave')
  if (!ppCoberto(level, c[0], c[1], c[2])) return ppPara(p, 'no_roof')
  var o = ppOnde(level, c, q); if (!o) return ppPara(p, 'no_spot')
  ppManda(level, 'setblock ' + o[0] + ' ' + o[1] + ' ' + o[2] + ' lootr:lootr_chest[facing=' + o[3] + ']{LootTable:"apocalypse:registro/premio_' + PP_LUGAR[q.lote] + '"}')
  if (String(level.getBlock(o[0], o[1], o[2]).id) != 'lootr:lootr_chest') return ppPara(p, 'not_placed ' + o.join(' '))
  d.getCompound('premio_predios').putBoolean(k, true)
  // o som e o brilho saem do baú: dizem para que lado procurar
  ppManda(level, 'playsound minecraft:block.chest.open block @a ' + o[0] + ' ' + o[1] + ' ' + o[2] + ' 1.5 0.8')
  ppManda(level, 'particle minecraft:happy_villager ' + (o[0] + 0.5) + ' ' + (o[1] + 1.1) + ' ' + (o[2] + 0.5) + ' 0.4 0.4 0.4 0 24')
  level.getServer().players.forEach(a => {
    if (a.getLevel() != level) return
    var e = Math.sqrt(Math.pow(a.x - o[0] - 0.5, 2) + Math.pow(a.z - o[2] - 0.5, 2)); if (e <= 48) a.tell(Text.translate('apocalypse.search.prize', String(Math.max(1, Math.round(e)))).green())
  })
  ppPara(p, 'placed ' + o.join(' ')); return o
}
ServerEvents.tick(event => {
  if (Number(event.server.getTickCount()) % PP_PASSO != 20 || !Platform.isLoaded('lostsouls')) return
  event.server.players.forEach(p => { try { ppPremia(p) } catch (e) { if (!global.PP_ERRO) { global.PP_ERRO = true; console.error('[Apocalypse] baú de prêmio: ' + e) } } })
})
