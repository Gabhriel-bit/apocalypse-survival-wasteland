// La terminal táctica, lado del jugador: pasa los mensajes entre el servidor y el mapa, que dibuja el mod propio (mods-propios/infectados, paquete mapa).
var MTC = null; if (Platform.isLoaded('infectados')) try { MTC = Java.loadClass('apocalypse.infectados.mapa.Terminal') } catch (e) { console.warn('Tactical map: ' + e) }

// dice si la terminal manda sobre la tecla del mapa; con abre = true, además abre el mapa grande
global.mapaTactico = function (abre) { if (!MTC || !MTC.activa()) return false; if (abre === true) MTC.abre(global.mapaTeclaAbrir()); return true }

NetworkEvents.dataReceived('apoc_tac', event => {
  var j = String(event.data.getString('j')), k = String(event.data.getString('k')); if (j != '' && MTC) MTC.recibe(j)
  if (k == '') return
  Client.player.playSound(k == 'on' ? 'minecraft:block.note_block.bit' : 'minecraft:block.lever.click', 0.35, k == 'on' ? 1.6 : 0.9); Client.gui.setOverlayMessage(Text.translate('apocalypse.tac.' + k), false)
})
ClientEvents.tick(event => { if (!MTC || !Client.player) return; var j = MTC.sale(); if (j) Client.player.sendData('apoc_tac', { j: String(j) }) })
