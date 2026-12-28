// Com as hordas apagadas pela história a cama tem de funcionar. O The Hordes não sabe que estão apagadas: a horda cancelada continua marcada
// para trás e, passado o dia dela, ele recusa a cama a todos, todas as noites. Aqui, enquanto estão apagadas, a próxima fica sempre no futuro.
// Ao acendê-las de novo a conta sai do dia em que voltaram: a próxima é no primeiro dia múltiplo de 7 depois dele, como no resto do pack
// (música, vizinhos e história). Vale também para quem estava fora do servidor. Num mundo que nunca as apagou, nada disto faz nada.
const HDE_Dados = Java.loadClass('net.smileycorp.hordes.hordeevent.capability.HordeSavedData')
const HDE_Tag = Java.loadClass('net.minecraft.nbt.CompoundTag')
const HDE_CADA = 7                          // hordeSpawnDays
const HDE_MINIMO = 'apoc_horda_minima'      // no mundo: nenhuma horda antes deste dia
const HDE = { t: 0, erro: false }

function hdeProximo(dia) { return (Math.floor(dia / HDE_CADA) + 1) * HDE_CADA }      // sempre depois de `dia`. Pura

function hdeAcerta(player, minimo) {
  var d = HDE_Dados.getData(player.server.overworld()), h = d['getEvent(net.minecraft.server.level.ServerPlayer)'](player), n
  if (h.isActive() || Number(h.getNextDay()) >= minimo) return false
  // "day" é o dia da última horda: ao entrar no servidor o The Hordes refaz a próxima a partir dele, então mudar só nextDay não dura
  n = new HDE_Tag(); n.putInt('day', minimo - HDE_CADA); n.putInt('nextDay', minimo)
  h.readFromNBT(n); d.setDirty()
  return true
}

function hdePasso(server) {
  var pd = server.persistentData, m = Number(pd.getInt(HDE_MINIMO)), novo
  if (global.HISTC.sinJueves) {
    novo = hdeProximo(Math.floor(Number(server.overworld().getDayTime()) / 24000))
    if (novo != m) { pd.putInt(HDE_MINIMO, novo); m = novo }
  }
  if (m > 0) server.players.forEach(p => { hdeAcerta(p, m) })
}

function hdeTenta(server) { try { hdePasso(server) } catch (e) { if (!HDE.erro) { HDE.erro = true; console.error('[Apocalypse] beds without hordes: ' + e) } } }
ServerEvents.tick(event => { if (++HDE.t % 20 == 0) hdeTenta(event.server) })
PlayerEvents.loggedIn(event => { hdeTenta(event.server) })
