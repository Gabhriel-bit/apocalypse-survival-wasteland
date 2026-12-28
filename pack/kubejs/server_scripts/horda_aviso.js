// Quantos dias faltam para a próxima horda de cada jogador, pelo que o The Hordes guarda e não pela conta do dia.
// Os avisos da tela (mochila_apoc.js), o rádio do cinto (cinturon.js) e o tablet (tablet_campo.js) leem daqui.
// O The Hordes começa a horda às 18000 do primeiro dia >= nextDay em que o jogador está acordado: quem dorme antes da meia-noite no dia 7
// passa a horda para a noite do dia 8, e quem entra tarde num servidor tem a dele logo na primeira noite. Só lê; não muda a horda.
const HAV_Dados = Java.loadClass('net.smileycorp.hordes.hordeevent.capability.HordeSavedData')
const HAV_Config = Java.loadClass('net.smileycorp.hordes.config.HordeEventConfig')
const HAV_REPETE = 10       // segundos: manda de novo mesmo sem mudar, para quem acabou de entrar ou trocou de mundo
const HAV = { t: 0, foi: {}, erro: false }

// 0 = esta noite, 1 = amanhã...; -1 = não há mais hordas (a história as apagou). `ultima`: até que hora ela ainda pode começar. Pura
function havConta(o) {
  if (o.apagada) return -1
  if (o.ativa && o.hora >= 12000) return 0                                  // já começou; de madrugada só acaba de passar
  return Math.max(o.proxima, o.dia + (o.hora > o.ultima ? 1 : 0)) - o.dia
}

function havDias(player) {
  var ow = player.server.overworld(), t = Number(ow.getDayTime())
  var h = HAV_Dados.getData(ow)['getEvent(net.minecraft.server.level.ServerPlayer)'](player)      // com o UUID a sobrecarga é ambígua no Rhino
  return havConta({
    dia: Math.floor(t / 24000), hora: t % 24000, proxima: Number(h.getNextDay()), ativa: Boolean(h.isActive()), apagada: Boolean(global.HISTC.sinJueves),
    ultima: Number(HAV_Config.hordeStartTime.get()) + Number(HAV_Config.hordeStartBuffer.get())
  })
}

ServerEvents.tick(event => {
  if (++HAV.t % 20 != 0) return
  var repete = HAV.t % (20 * HAV_REPETE) == 0
  event.server.players.forEach(p => {
    try {
      var d = havDias(p), id = String(p.getUuid())
      if (!repete && HAV.foi[id] === d) return
      HAV.foi[id] = d
      p.sendData('apoc_horda', { d: d })
    } catch (e) { if (!HAV.erro) { HAV.erro = true; console.error('[Apocalypse] horde warning: ' + e) } }
  })
})
PlayerEvents.loggedOut(event => { delete HAV.foi[String(event.player.getUuid())] })
