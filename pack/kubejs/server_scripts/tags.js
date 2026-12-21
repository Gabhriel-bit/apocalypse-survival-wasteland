// Apocalypse Survival - tags

ServerEvents.tags('block', event => {
  // Troncos ficam por conta do Tree Harvester (árvore inteira cai, folhas somem, muda replantada).
  // O FTB Ultimine ignora troncos para os dois mods não processarem a mesma árvore.
  event.add('ftbultimine:excluded_blocks', '#minecraft:logs')
})
