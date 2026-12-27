// Apocalypse Survival - Baú de prédio infestado: quantos infectados ainda faltam.
// O Lost Souls tranca os baús até matar um número de infectados dentro do prédio, e só diz que não abre. O aviso dele sai no chat, no idioma
// de cada um (defaultconfigs/lostsouls-server.toml traz a chave do texto); aqui entra o número, em cima da barra, no mesmo clique.
// A conta é a do próprio mod. O KubeJS ouve o clique antes do Lost Souls cancelar, porque ouve o evento mais específico.

// null quando o mod deixaria abrir: as mesmas perguntas de ForgeEventHandlers.isHaunted
function ptFaltam(level, pos) {
  var x = pos.getX() >> 4, z = pos.getZ() >> 4, info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(level)
  if (info == null || String(level.getDifficulty()) == 'PEACEFUL') return null
  var tipo = info.getChunkInfo(x, z).getBuildingType()
  if (tipo == null || Java.loadClass('mcjty.lostsouls.setup.Config').getExcludedBuildings().contains(tipo)) return null
  var d = Java.loadClass('mcjty.lostsouls.data.LostSoulData').getSoulData(level, x, z, info), n = Math.round(Number(d.getTotalMobs()) - Number(d.getNumberKilled()))
  return d.isHaunted() && n > 0 ? n : null
}

BlockEvents.rightClicked(event => {
  if (event.level.isClientSide() || !Platform.isLoaded('lostsouls')) return
  try {
    var bau = event.block.getEntity()
    if (bau == null || !(bau instanceof Java.loadClass('net.minecraft.world.level.block.entity.RandomizableContainerBlockEntity'))) return
    var n = ptFaltam(event.level, event.block.getPos())
    if (n != null) event.player.setStatusMessage(n == 1 ? Text.translate('apocalypse.predio.falta_um') : Text.translate('apocalypse.predio.faltam', String(n)))
  } catch (e) { console.error('[Apocalypse] baú de prédio infestado: ' + e) }
})
