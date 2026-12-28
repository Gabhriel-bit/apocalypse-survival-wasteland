// Apocalypse Survival - Baú de prédio infestado: quantos infectados ainda faltam.
// O Lost Souls tranca os baús até matar um número de infectados dentro do prédio, e só diz que não abre. O aviso dele sai no chat, no idioma
// de cada um (defaultconfigs/lostsouls-server.toml traz a chave do texto); aqui entra o número, em cima da barra, no mesmo clique.
// A conta é a do próprio mod. O KubeJS ouve o clique antes do Lost Souls cancelar, porque ouve o evento mais específico.

// O aviso de prédio infestado também sai daqui. O do mod vale para o lote inteiro, com a calçada e o quintal, e aparecia no meio da rua:
// fica desligado (announceEnter, que só controla o texto) e este espera a pessoa estar mesmo dentro. Quem está infestado, quantos nascem e a
// tranca continuam com o mod.

// os dados do prédio, ou null quando o mod deixaria abrir: as mesmas perguntas de ForgeEventHandlers.isHaunted
function ptDado(level, pos) {
  var x = pos.getX() >> 4, z = pos.getZ() >> 4, info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(level)
  if (info == null || String(level.getDifficulty()) == 'PEACEFUL') return null
  var tipo = info.getChunkInfo(x, z).getBuildingType()
  if (tipo == null || Java.loadClass('mcjty.lostsouls.setup.Config').getExcludedBuildings().contains(tipo)) return null
  var d = Java.loadClass('mcjty.lostsouls.data.LostSoulData').getSoulData(level, x, z, info), n = Math.round(Number(d.getTotalMobs()) - Number(d.getNumberKilled()))
  return d.isHaunted() && n > 0 ? { d: d, n: n } : null
}
function ptFaltam(level, pos) { var q = ptDado(level, pos); return q && q.n }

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
ServerEvents.loaded(event => {                                        // mundos já criados guardam a opção ligada
  if (!Platform.isLoaded('lostsouls')) return
  try { var a = Java.loadClass('mcjty.lostsouls.setup.Config').ANNOUNCE_ENTER; if (a.get()) a.set(false) } catch (e) { console.error('[Apocalypse] aviso de prédio infestado: ' + e) }
})
ServerEvents.tick(event => {
  if (Number(event.server.getTickCount()) % 40 != 0 || !Platform.isLoaded('lostsouls')) return
  event.server.players.forEach(p => { try { ptAvisa(p) } catch (e) { if (!global.PT_ERRO) { global.PT_ERRO = true; console.error('[Apocalypse] aviso de prédio infestado: ' + e) } } })
})
PlayerEvents.loggedOut(event => { delete global.PT_AVISOS[String(event.player.uuid)] })

BlockEvents.rightClicked(event => {
  if (event.level.isClientSide() || !Platform.isLoaded('lostsouls')) return
  try {
    var bau = event.block.getEntity()
    if (bau == null || !(bau instanceof Java.loadClass('net.minecraft.world.level.block.entity.RandomizableContainerBlockEntity'))) return
    var n = ptFaltam(event.level, event.block.getPos())
    if (n != null) event.player.setStatusMessage(n == 1 ? Text.translate('apocalypse.predio.falta_um') : Text.translate('apocalypse.predio.faltam', String(n)))
  } catch (e) { console.error('[Apocalypse] baú de prédio infestado: ' + e) }
})
