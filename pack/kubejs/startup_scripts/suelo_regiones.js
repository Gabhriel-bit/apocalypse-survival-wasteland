// Prototipo: manchas del suelo por región. Calcos planos, sin choque ni objeto; el dibujo va en el resource pack propio (prototipos/scripts/texturas.py).
StartupEvents.registry('block', event => {
  ['rust', 'mud', 'coal', 'soil', 'moss'].forEach(n => { ['', '_thin'].forEach(k => { event.create('apocalypse:ground_' + n + k).soundType('gravel').hardness(0.1).box(0, 0, 0, 16, 1, 16).notSolid().noCollision().noDrops().noItem().renderType('cutout') }) })
})
