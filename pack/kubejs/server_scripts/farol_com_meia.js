// priority: 0
// Com a mão vazia: levanta a meia e apaga, ou acende. O lampião da missão do porto tem a marca da história por cima e não chega aqui.
const FMEIA_TROCA = { 'apocalypse:sock_lantern': 'apocalypse:sock_lantern_off', 'apocalypse:sock_lantern_off': 'apocalypse:sock_lantern' }

function fmeiaTroca(bloco) {
  var novo = FMEIA_TROCA[String(bloco.id)], p = bloco.properties
  if (!novo) return false
  bloco.set(novo, { hanging: String(p.get('hanging')), waterlogged: String(p.get('waterlogged')) })
  return novo == 'apocalypse:sock_lantern' ? 'acende' : 'apaga'
}
global.fmeiaTroca = fmeiaTroca

Object.keys(FMEIA_TROCA).forEach(id => {
  BlockEvents.rightClicked(id, event => {
    if (event.level.isClientSide() || String(event.hand) != 'MAIN_HAND' || !event.item.isEmpty() || event.player.isCrouching()) return
    var b = event.block, fez = fmeiaTroca(b)
    if (!fez) return
    event.server.runCommandSilent('execute in ' + event.level.dimension + ' positioned ' + b.x + ' ' + b.y + ' ' + b.z + ' run playsound ' + (fez == 'acende' ? 'minecraft:item.flintandsteel.use' : 'minecraft:block.wool.place') + ' block @a[distance=..12] ~ ~ ~ 0.6 1')
    event.player.swing()
  })
})
