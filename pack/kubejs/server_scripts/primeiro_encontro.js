// Apocalypse Survival - o primeiro infectado de cada jogador avisa antes de bater.
// Uma vez na vida de cada jogador neste mundo: o infectado que o persegue rosna perto dele e, por um segundo, nenhum infectado o
// acerta. Se o golpe vier antes do rosnado (pelas costas, de um salto), ele não conta e é ele que faz rosnar.
const PEN_PERTO = 7            // blocos
const PEN_ESPERA = 20          // ticks, do rosnado ao primeiro golpe que vale
const PEN_SOM = 'mutantmonsters:entity.mutant_zombie.ambient'      // mono, 1 s
const PEN = { feito: {}, ate: {} }      // por uuid; o que vale é o que está guardado no mundo ('apoc_primeiro')

function penFalta(server, u) {
  if (PEN.feito[u]) return false
  if (server.persistentData.getCompound('apoc_primeiro').contains(u)) { PEN.feito[u] = true; return false }
  return true
}
function penComeca(server, p, e) {
  var u = String(p.uuid), t = server.persistentData.getCompound('apoc_primeiro')
  t.putBoolean(u, true); server.persistentData.put('apoc_primeiro', t)
  PEN.feito[u] = true; PEN.ate[u] = Number(server.getTickCount()) + PEN_ESPERA
  server.runCommandSilent('execute in ' + p.level.dimension + ' run playsound ' + PEN_SOM + ' hostile ' + p.username + ' ' + [e.x, e.y + 1.5, e.z].map(n => Number(n).toFixed(2)).join(' ') + ' 1 0.8 0.7')
}
// na abertura, ou ainda sem classe, ninguém o fere: não é o primeiro encontro
function penLivre(p) { return p.isAlive() && !p.isCreative() && !p.isSpectator() && !(global.cineOcupado && global.cineOcupado(p)) && !(typeof clsPendente == 'function' && clsPendente(p)) }
function penInfectado(e) { return e != null && !!DIF_ZUMBIS[String(e.type)] }

EntityEvents.hurt('minecraft:player', event => {
  var p = event.entity, quem = event.source.getActual(), u
  if (p.level.isClientSide() || !penInfectado(quem)) return
  u = String(p.uuid)
  if (penFalta(event.server, u) && penLivre(p)) penComeca(event.server, p, quem)
  if (PEN.ate[u] === undefined) return
  if (Number(event.server.getTickCount()) >= PEN.ate[u]) { delete PEN.ate[u]; return }
  event.cancel()
})
ServerEvents.tick(event => {
  var s = event.server
  if (Number(s.getTickCount()) % 5 != 0) return
  s.players.forEach(p => {
    if (!penFalta(s, String(p.uuid)) || !penLivre(p)) return
    var c = p.getBoundingBox().inflate(PEN_PERTO), l = p.level.getEntitiesWithin(c), i, e
    for (i = 0; i < l.size(); i++) {
      e = l.get(i)
      if (penInfectado(e) && e.getTarget() != null && String(e.getTarget().uuid) == String(p.uuid) && e.hasLineOfSight(p)) { penComeca(s, p, e); return }
    }
  })
})
