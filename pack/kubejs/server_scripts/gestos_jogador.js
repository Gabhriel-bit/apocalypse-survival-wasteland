// Avisa quem está a até 48 blocos que alguém abriu uma porta, está revistando um móvel ou desmontando com uma ferramenta. O gesto é de cada cliente (gestos_jogador.js em client_scripts).
// O fim do gesto vai para todos da dimensão: quem se afastou no meio não pode ficar vendo o gesto para sempre.
// Sem o Player Animator no servidor não manda nada.
const GJS = { toco: {}, revisa: {} }
const GJS_LIGADO = Platform.isLoaded('playeranimator')

function gjsAvisa(p, gesto, ticks) {
  if (!GJS_LIGADO || p.isSpectator()) return
  var lejos = 48 * 48, d = { q: String(p.uuid), g: gesto, t: ticks || 0 }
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

// Desmontar: global.herramientaMano (herramienta_mano.js) já avisa a primeira pessoa de quem trabalha. Aqui o mesmo aviso vai para quem está olhando.
// O original fica guardado: recarregar os scripts não empilha um aviso em cima do outro.
const GJS_TRABALHO = { palanca: 1, martillo: 1, sierra: 1, destornillador: 1, llave: 1, tijera: 1 }
if (GJS_LIGADO && global.herramientaMano) {
  if (!global.GJS_MANO) global.GJS_MANO = global.herramientaMano
  global.herramientaMano = (p, h, ticks) => {
    global.GJS_MANO(p, h, ticks)
    var t = Math.max(0, Math.round(Number(ticks))), g = String(h)
    if (t == 0) gjsAvisa(p, '')
    else if (g == 'mano') gjsAvisa(p, 'search', t)
    else if (GJS_TRABALHO[g]) gjsAvisa(p, 'work_' + g, t)
  }
}
