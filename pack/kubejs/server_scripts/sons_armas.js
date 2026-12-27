// Apocalypse Survival - golpe no ar: só o cliente sabe que errou. Ele avisa, e o servidor confere a arma e toca para os outros.
NetworkEvents.dataReceived('apoc_golpe', event => {
  var p = event.player, m = global.somArmaMaterial(p.getMainHandItem())
  if (m) global.somArmaToca(p, m + '.swing', 1, 0.2, 8)
})
