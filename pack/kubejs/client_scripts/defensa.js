// Apocalypse Survival - para qué sirve cada pieza de defensa, en su descripción. Lógica: server_scripts/defensa.js
ItemEvents.tooltip(event => {
  Object.keys(global.DEFENSA.PIEZA).forEach(id => {
    var P = global.DEFENSA.PIEZA[id], r = P.r[0][0]
    event.add(id, Text.gray(Text.translate('apocalypse.defense.tip.wall', String(P.t), Text.translate(r.startsWith('#') ? 'apocalypse.defense.planks' : String(Item.of(r).getDescriptionId())))))
  })
})
