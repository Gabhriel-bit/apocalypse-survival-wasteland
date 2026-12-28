// Apocalypse Survival - Prédio infestado: o aviso ao entrar e os baús, que abrem sempre mas acordam alguns infectados.
// O Lost Souls trancava os baús até o prédio ficar limpo; a tranca fica desligada (lockChestsUntilCleared). Quem está infestado, quantos nascem
// e quantos faltam é sempre a conta do próprio mod.

// O aviso de prédio infestado também sai daqui. O do mod vale para o lote inteiro, com a calçada e o quintal, e aparecia no meio da rua:
// fica desligado (announceEnter, que só controla o texto) e este espera a pessoa estar mesmo dentro. Quem está infestado e quantos
// nascem continua com o mod.

// os dados do prédio, ou null quando o prédio não está infestado ou já ficou limpo: as mesmas perguntas de ForgeEventHandlers.isHaunted
function ptDado(level, pos) {
  var x = pos.getX() >> 4, z = pos.getZ() >> 4, info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(level)
  if (info == null || String(level.getDifficulty()) == 'PEACEFUL') return null
  var tipo = info.getChunkInfo(x, z).getBuildingType()
  if (tipo == null || Java.loadClass('mcjty.lostsouls.setup.Config').getExcludedBuildings().contains(tipo)) return null
  var d = Java.loadClass('mcjty.lostsouls.data.LostSoulData').getSoulData(level, x, z, info), n = Math.round(Number(d.getTotalMobs()) - Number(d.getNumberKilled()))
  return d.isHaunted() && n > 0 ? { d: d, n: n } : null
}

const PT_Alto = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES, PT_Pos = Java.loadClass('net.minecraft.core.BlockPos')
const PT_VOLTA = [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 2], [2, -2], [-2, 2], [-2, -2]], PT_LONGE = 16
// dentro: coberto, também em volta (um toldo ou um beiral cobre só um lado), e com parede em pelo menos três dos quatro lados (a cobertura de um
// posto não tem). As paredes se olham por cima dos móveis e das portas. Árvore não conta como teto
function ptDentro(level, x, y, z) {
  var coberto = (a, b) => Number(level.getHeight(PT_Alto, a, b)) > y + 2
  // encostado tudo coberto, para não valer o vão entre dois beirais; a dois passos, quase tudo
  if (!coberto(x, z) || PT_VOLTA.some(q => !coberto(x + q[0] / 2, z + q[1] / 2)) || PT_VOLTA.filter(q => coberto(x + q[0], z + q[1])).length < 6) return false
  return PT_VOLTA.slice(0, 4).filter(q => {
    for (var i = 1; i <= PT_LONGE; i++) if (level.getBlockState(new PT_Pos(x + q[0] / 2 * i, y + 2, z + q[1] / 2 * i)).blocksMotion()) return true
    return false
  }).length >= 3
}
// uma vez por pessoa e por prédio, e outra depois do mesmo intervalo que o mod usa (messageInterval)
global.PT_AVISOS = {}
function ptAvisa(p) {
  var level = p.getLevel(), pos = p.blockPosition(), x = pos.getX(), y = pos.getY(), z = pos.getZ()
  if (p.isSpectator() || !ptDentro(level, x, y, z)) return false
  var q = ptDado(level, pos); if (!q) return false
  var u = String(p.uuid), l = global.PT_AVISOS[u] = global.PT_AVISOS[u] || {}, k = String(q.d.hashCode()), agora = Number(level.getLevelData().getGameTime())        // level.getGameTime() não resolve no Rhino
  if (l[k] !== undefined && agora - l[k] < Number(Java.loadClass('mcjty.lostsouls.setup.Config').MESSAGE_INTERVAL.get())) return false
  l[k] = agora
  p.tell(Text.translate('apocalypse.predio.infestado'))
  return true
}
ServerEvents.loaded(event => {                                        // mundos já criados guardam as opções ligadas
  if (!Platform.isLoaded('lostsouls')) return
  try { ['ANNOUNCE_ENTER', 'LOCK_CHESTS_UNTIL_CLEARED'].forEach(k => { var a = Java.loadClass('mcjty.lostsouls.setup.Config')[k]; if (a.get()) a.set(false) }) } catch (e) { console.error('[Apocalypse] prédio infestado: ' + e) }
})
ServerEvents.tick(event => {
  if (Number(event.server.getTickCount()) % 40 != 0 || !Platform.isLoaded('lostsouls')) return
  event.server.players.forEach(p => { try { ptAvisa(p) } catch (e) { if (!global.PT_ERRO) { global.PT_ERRO = true; console.error('[Apocalypse] aviso de prédio infestado: ' + e) } } })
})
PlayerEvents.loggedOut(event => { delete global.PT_AVISOS[String(event.player.uuid)] })

// ---------- os baús abrem sempre, e abrir faz barulho ----------
// A primeira vez que alguém abre um baú de saque num prédio infestado, alguns infectados acordam e vêm. São do próprio prédio: primeiro os que
// já andam por perto, e só se faltar nascem outros, a 8 a 16 blocos, dentro do prédio e fora da vista de todos. Levam a etiqueta do Lost
// Souls, então cada um conta para limpar o prédio, e nunca acordam mais do que os que ainda faltam: abrir baús não soma infectados ao total.
const PT_ACORDA = { comum: 2, forte: 4, min: 8, max: 16, alto: 5, tentativas: 90 }
// baús que guardam armas, munição ou coisa de laboratório
const PT_FORTES = ['delegacia', 'militar', 'cofre', 'laboratorio', 'esconderijo'].map(n => 'apocalypse:chests/' + n)
const PT_AABB = Java.loadClass('net.minecraft.world.phys.AABB'), PT_Vec3 = Java.loadClass('net.minecraft.world.phys.Vec3'), PT_Clip = Java.loadClass('net.minecraft.world.level.ClipContext')
const PT_ClipBloco = Java.loadClass('net.minecraft.world.level.ClipContext$Block'), PT_ClipAgua = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid')

// chama: os recém-nascidos que ainda não perseguem quem abriu, [infectado, pessoa, ticks que faltam]. nota: o que deu o último baú, para as provas
const PTA = { chama: [], nota: null }
// pelo servidor: level.runCommandSilent roda com a permissão de cada jogador, e quem não é operador não toca som nem põe bloco
function ptManda(level, cmd) { level.getServer().runCommandSilent('execute in ' + String(level.getDimension()) + ' run ' + cmd) }

function ptQuantos(tabela, faltam) { return Math.min(faltam, PT_FORTES.indexOf(String(tabela)) >= 0 ? PT_ACORDA.forte : PT_ACORDA.comum) }
// de que prédio é o lugar: o primeiro chunk dele, ou '' onde não há prédio. Pelo nome não serve: cada pedaço tem o seu, e nem sempre com o mesmo fim
function ptLote(level, x, z) {
  var t = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(level).getChunkInfo(x >> 4, z >> 4).getBuildingType()
  return t == null ? '' : ptRaiz(level, x, z).join()
}
// o primeiro chunk do prédio: é o que o Lost Souls escreve na etiqueta dos seus, e o mapa de papel anota o prédio limpo por ele (mapa_cambios.js)
function ptRaiz(level, x, z) {
  var m = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(level).getChunkInfo(x >> 4, z >> 4).getMultiBuildingInfo()
  return m == null ? [x >> 4, z >> 4] : [(x >> 4) - Number(m.offsetX()), (z >> 4) - Number(m.offsetZ())]
}
function ptLivre(level, x, y, z) {
  var duro = a => level.getBlockState(new PT_Pos(x, a, z)).blocksMotion()
  return duro(y - 1) && level.getBlockState(new PT_Pos(x, y, z)).isAir() && level.getBlockState(new PT_Pos(x, y + 1, z)).isAir() && Number(level.getHeight(PT_Alto, x, z)) > y + 1
}
function ptVisto(level, x, y, z) {
  var alvo = new PT_Vec3(x + 0.5, y + 1.5, z + 0.5), r = false
  level.getServer().players.forEach(p => {
    if (r || p.getLevel() != level || p.isSpectator() || Math.pow(p.x - x, 2) + Math.pow(p.y - y, 2) + Math.pow(p.z - z, 2) > 2304) return
    if (String(level.clip(new PT_Clip(p.getEyePosition(), alvo, PT_ClipBloco.VISUAL, PT_ClipAgua.NONE, p)).getType()) == 'MISS') r = true
  })
  return r
}
// onde nasce um: [x, y, z], ou null. sorte dá um número de 0 a 1; nota conta por que cada lugar não serviu
function ptOnde(level, c, lote, sorte, nota) {
  for (var i = 0; i < PT_ACORDA.tentativas; i++) {
    var a = sorte() * 6.283185, d = PT_ACORDA.min + sorte() * (PT_ACORDA.max - PT_ACORDA.min), x = Math.floor(c[0] + 0.5 + Math.cos(a) * d), z = Math.floor(c[2] + 0.5 + Math.sin(a) * d)
    if (ptLote(level, x, z) != lote) { nota.fora++; continue }
    var chao = false
    // o andar do baú primeiro, depois um pouco acima e abaixo
    for (var k = 0; k <= PT_ACORDA.alto * 2; k++) {
      var y = c[1] + (k % 2 ? (k + 1) / 2 : -k / 2)
      if (ptLivre(level, x, y, z)) { if (!ptVisto(level, x, y, z)) return [x, y, z]; chao = true; break }
    }
    if (chao) nota.visto++; else nota.semChao++
  }
  return null
}
// a vítima fica anotada como quem bateu por último: sem isso o Mob Senses cancela o alvo no escuro
function ptChama(e, p) { e.setLastHurtByMob(p); e.setTarget(p) }
// num recém-nascido isso ainda não vale: o Mob Senses pede um golpe depois do tick 0. Chama de novo nos ticks seguintes, até ele vir
function ptInsiste() {
  PTA.chama = PTA.chama.filter(q => { if (!q[0].isAlive() || !q[1].isAlive() || q[0].getTarget() == q[1]) return false; ptChama(q[0], q[1]); return --q[2] > 0 })
}
ServerEvents.tick(event => { if (PTA.chama.length) try { ptInsiste() } catch (e) { PTA.chama = []; console.error('[Apocalypse] baú de prédio infestado: ' + e) } })
ServerEvents.unloaded(event => { PTA.chama = []; PTA.nota = null })
function ptAcorda(p, c, quantos) {
  var level = p.getLevel(), lote = ptLote(level, c[0], c[2]), r = 0, novos = 0, i, m = PT_ACORDA.max, nota = PTA.nota = { quer: quantos, perto: 0, fora: 0, semChao: 0, visto: 0, quem: [] }
  level.getEntitiesWithin(new PT_AABB(c[0] - m, c[1] - 6, c[2] - m, c[0] + m + 1, c[1] + 7, c[2] + m + 1)).forEach(e => {
    if (r >= quantos || !e.isAlive() || !e.setTarget) return
    var dele = false; e.getTags().forEach(t => { if (String(t).indexOf('_ls_/') == 0) dele = true })
    if (dele && ptLote(level, Math.floor(e.x), Math.floor(e.z)) == lote) { ptChama(e, p); nota.quem.push(e); nota.perto++; r++ }
  })
  if (r >= quantos) return r
  var mobs = Java.loadClass('mcjty.lostsouls.setup.Config').getDefaultSettings().getMobs()      // a lista do pack, em lostsouls-server.toml
  for (i = r; i < quantos; i++) {
    var q = ptOnde(level, c, lote, () => Math.random(), nota); if (q == null) break
    var e = level.createEntity(String(Java.loadClass('mcjty.lostsouls.varia.Tools').getRandomFromList(level.getRandom(), mobs))); if (e == null) continue
    e.setPos(q[0] + 0.5, q[1], q[2] + 0.5); e.addTag('_ls_/' + String(level.getDimension()) + '/' + ptRaiz(level, c[0], c[2]).join('/'))
    e.spawn(); ptChama(e, p); PTA.chama.push([e, p, 20]); nota.quem.push(e); r++
    if (++novos == 1) ptManda(level, 'playsound minecraft:entity.zombie.ambient hostile @a ' + q[0] + ' ' + q[1] + ' ' + q[2] + ' 1.2 0.8')
  }
  return r
}

BlockEvents.rightClicked(event => {
  if (event.level.isClientSide() || !Platform.isLoaded('lostsouls')) return
  try {
    var p = event.player, bau = event.block.getEntity()
    if (bau == null || !(bau instanceof Java.loadClass('noobanidus.mods.lootr.api.blockentity.ILootBlockEntity'))) return
    if (String(event.hand) != 'MAIN_HAND' || p.isFake() || p.isSpectator() || p.isCreative()) return
    if (p.shiftKeyDown && !(p.getMainHandItem().isEmpty() && p.getOffhandItem().isEmpty())) return      // agachado com algo na mão o baú não abre
    var pos = event.block.getPos(), q = ptDado(event.level, pos), c = [pos.getX(), pos.getY(), pos.getZ()], d = event.server.persistentData, k = String(event.level.getDimension()) + '|' + c.join(',')
    if (q == null || Java.loadClass('net.minecraft.world.level.block.ChestBlock').isChestBlockedAt(event.level, pos)) return
    if (!d.contains('infest_baus')) d.put('infest_baus', {})
    if (d.getCompound('infest_baus').contains(k)) return                  // uma vez por baú: reabrir, ou abrir depois de outro, é silencioso
    d.getCompound('infest_baus').putBoolean(k, true)
    if (ptAcorda(p, c, ptQuantos(bau.getTable(), q.n)) > 0) p.setStatusMessage(Text.translate('apocalypse.predio.acordou', String(q.n)))
  } catch (e) { console.error('[Apocalypse] baú de prédio infestado: ' + e) }
})
