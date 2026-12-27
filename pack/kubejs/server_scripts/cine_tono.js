// Apocalypse Survival - Cinemáticas: The Tone, quando toca e o que fazem os infectados.
// A primeira noite de horda de cada um (dia múltiplo de 7, às 18000, igual a ambientacao.js), ao mesmo tempo para todos os do Overworld. Uma vez por jogador.
// Quem está em outra cena ou morto não a gasta: fica para a horda seguinte.
// Na nota grave os infectados próximos freiam um segundo, viram juntos para o jogador e vão atrás dele. NoAI não é usado: se o servidor cair nesse segundo, nenhum fica congelado.
// Os Standing não se mexem: qualquer criatura com a etiqueta "apoc_standing" fica fora, e também as que global.cineTonoQuieta(entidad) disser.

const CTONO = { RAIO: 28, ALTO: 12, MAX: 40, GRAVE: 44, DURA: 22, noche: null, v: {}, tick: 0 }

function ctonoNoche(server) { var t = Number(server.overworld().getDayTime()), d = Math.floor(t / 24000); return d > 0 && d % 7 == 0 && t % 24000 >= 18000 }
function ctonoManda(p, repite) {
  var d = cineDados(p)
  if ((!repite && Number(d.getInt('tone')) == 1) || !p.isAlive() || p.isSpectator() || global.cineOcupado(p) && CINES.s[String(p.getUuid())] !== undefined || String(p.level.dimension) != 'minecraft:overworld') return false
  if (!repite) d.putInt('tone', 1)
  p.sendData(global.CINE.CANAL, { a: 'tono' })
  CTONO.v[String(p.getUuid())] = { t: CTONO.tick, m: null }
  console.info('[Cine] ' + p.getUsername() + ' oye the_tone')
  return true
}
// a história pede com global.cineSolo(player, 'tone'): true se toca agora ou se já ouviu
CINES.LIBRE.tone = p => Number(cineDados(p).getInt('tone')) == 1 || ctonoManda(p, false)
CINES.ORDEN.tone = src => ctonoManda(src.getPlayerOrException(), true)       // /cine tone
function ctonoMira(e, p) {
  var dx = Number(p.getX()) - Number(e.getX()), dz = Number(p.getZ()) - Number(e.getZ()), alvo = Math.atan2(-dx, dz) * 180 / 3.14159265, a = Number(e.getYaw()), d = ((alvo - a) % 360 + 540) % 360 - 180, n = a + Math.max(-32, Math.min(32, d))
  e.setYaw(n); e.setYBodyRot(n); e.setYHeadRot(n)
}
function ctonoCerca(p) {
  var r = [], x = Number(p.getX()), z = Number(p.getZ())
  p.level.getEntitiesWithin(p.getBoundingBox().inflate(CTONO.RAIO, CTONO.ALTO, CTONO.RAIO)).forEach(e => {
    if (!e.isLiving() || !e.isMonster() || !e.isAlive() || !e.getNavigation || e.isPassenger() || e.getTags().contains('apoc_standing') || (global.cineTonoQuieta && global.cineTonoQuieta(e))) return
    r.push({ e: e, d: Math.pow(Number(e.getX()) - x, 2) + Math.pow(Number(e.getZ()) - z, 2) })
  })
  r.sort((a, b) => a.d - b.d)
  return r.slice(0, CTONO.MAX).map(o => o.e)
}
function ctonoPaso(server) {
  Object.keys(CTONO.v).forEach(u => {
    var o = CTONO.v[u], n = CTONO.tick - o.t, p = server.getPlayerList().getPlayer($CineUUID.fromString(u))
    if (p == null || !p.isAlive() || n > CTONO.GRAVE + CTONO.DURA) { delete CTONO.v[u]; return }
    if (n < CTONO.GRAVE) return
    if (o.m == null) o.m = ctonoCerca(p)
    var fin = n == CTONO.GRAVE + CTONO.DURA, sobrevive = !p.isCreative() && !p.isSpectator()
    o.m.forEach(e => {
      if (!e.isAlive() || e.level != p.level) return
      e.getNavigation().stop()
      ctonoMira(e, p)
      // O Mob Senses recusa o alvo se está escuro e o jogador está mais longe do que se vê sem luz (uns 3 blocos), e a nota toca à meia-noite.
      // Só deixa passar se o jogador acaba de ferir o mob: é assim que fica anotado
      if (fin && sobrevive && e.setTarget) { if (e.setLastHurtByMob) e.setLastHurtByMob(p); e.setTarget(p) }
    })
  })
}
ServerEvents.tick(event => {
  CTONO.tick++
  if (Object.keys(CTONO.v).length > 0) ctonoPaso(event.server)
  if (CTONO.tick % 10 != 0) return
  var n = ctonoNoche(event.server), empieza = n && CTONO.noche === false
  CTONO.noche = n
  if (empieza) event.server.getPlayerList().getPlayers().forEach(p => ctonoManda(p, false))
})
ServerEvents.unloaded(event => { CTONO.v = {}; CTONO.noche = null })
