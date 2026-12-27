// Avisa quem está a até 48 blocos que alguém abriu uma porta ou está revistando um móvel. O gesto é de cada cliente (gestos_jogador.js em client_scripts).
// O fim do gesto vai para todos da dimensão: quem se afastou no meio não pode ficar vendo o gesto para sempre.
// Sem o Player Animator no servidor não manda nada.
const GJS = { toco: {}, revisa: {} }
const GJS_LIGADO = Platform.isLoaded('playeranimator')

function gjsAvisa(p, gesto) {
  if (!GJS_LIGADO || p.isSpectator()) return
  var lejos = 48 * 48, d = { q: String(p.uuid), g: gesto }
  p.level.players.forEach(o => { if (gesto == '' || o.distanceToEntitySqr(p) < lejos) o.sendData('apoc_gesto', d) })
}

BlockEvents.rightClicked(event => {
  if (String(event.hand) != 'MAIN_HAND') return
  var p = event.player, id = String(p.uuid)
  if (p.isCrouching()) return
  GJS.toco[id] = event.block.entity != null && event.block.inventory != null ? p.tickCount : -99
  if (event.block.hasTag('minecraft:doors') || event.block.hasTag('minecraft:fence_gates')) gjsAvisa(p, 'open_door')
})

// tela aberta pelo servidor logo depois de tocar um bloco com itens dentro
PlayerEvents.inventoryOpened(event => {
  var p = event.player, id = String(p.uuid)
  if (p.tickCount - (GJS.toco[id] === undefined ? -99 : GJS.toco[id]) > 5) return
  GJS.revisa[id] = true
  gjsAvisa(p, 'search')
})
PlayerEvents.inventoryClosed(event => {
  var id = String(event.player.uuid)
  if (!GJS.revisa[id]) return
  delete GJS.revisa[id]
  gjsAvisa(event.player, '')
})
PlayerEvents.loggedOut(event => { var id = String(event.player.uuid); delete GJS.toco[id]; delete GJS.revisa[id] })
