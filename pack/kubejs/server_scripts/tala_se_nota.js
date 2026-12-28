// Explica, uma vez por jogador, por que o primeiro tronco demora com o machado: o Tree Harvester derruba a árvore inteira.
// As lascas e o estalo de cada avanço são de client_scripts/tala_se_nota.js.
BlockEvents.leftClicked(event => {
  var p = event.player, b = event.block
  if (p == null || p.isCrouching() || p.persistentData.getBoolean('apoc_tala')) return
  // um tronco solto numa casa não é árvore: tem de haver outro em cima
  if (!p.mainHandItem.hasTag('minecraft:axes') || !b.hasTag('minecraft:logs') || !b.up.hasTag('minecraft:logs')) return
  p.persistentData.putBoolean('apoc_tala', true)
  p.setStatusMessage(Text.translate('apocalypse.tala.arvore_inteira'))
})
