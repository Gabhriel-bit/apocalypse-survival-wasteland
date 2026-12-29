// priority: 5
// Apocalypse Survival - Os primeiros minutos depois de acordar na parada de Larkin.
// inicio_seguro.js limpa a praça onde o mundo começa, uma vez, ao entrar. Desde que se desce do ônibus o jogador acorda na parada, a uns
// 200 blocos dali, e a proteção da cena só alcança 16 blocos e acaba 5 segundos depois: quem estava logo além chegava andando.
// Aqui, enquanto dura o tempo de cada jogador novo, nenhum infectado nasce nem entra a menos de DISTANCIA blocos do lugar onde ele acordou.
//
// Para mudar a dificuldade do começo bastam estes dois números. MINUTOS: 0 desliga tudo.
const PARADA = { DISTANCIA: 40, MINUTOS: 3, zonas: [], novos: [], tick: 0 }
//
// - O tempo é de cada um e começa quando ele recebe o controle. Só anda com ele conectado: sair e voltar não o gasta nem o renova.
// - O lugar não acompanha o jogador: quem se afasta da parada sai da proteção.
// - Com vários jogadores, a parada continua limpa enquanto sobrar tempo a algum deles; quem já gastou o seu volta a ser perseguido ali.
// - Ficam: os que perseguem um jogador que não está protegido (também a horda dele), os que têm nome, os que nunca somem e os da história.
// - Dentro dela nenhum infectado escolhe o protegido como alvo, a não ser que ele tenha batido primeiro.
// - Nesse mesmo tempo o calor e o frio não tiram vida, onde quer que ele esteja: ele ainda não teve como achar sombra, água ou roupa. A tela
//   avisa igual, e a sede e a fome seguem.
// Gravado em player.persistentData.apoc_cine: parada_fica (ticks que faltam; 0 = já passou) e parada_x, parada_y, parada_z.

const $ParadaCaixa = Java.loadClass('net.minecraft.world.phys.AABB')

function paradaConta() { global.CINE.parada = PARADA.zonas.length }
// uma vez por jogador. q: [x, y, z] de onde ele acorda
global.paradaAbre = (p, q) => {
  var d = cineDados(p)
  if (PARADA.MINUTOS <= 0 || d.contains('parada_fica') || String(p.level.dimension) != 'minecraft:overworld') return false
  d.putInt('parada_fica', Math.round(PARADA.MINUTOS * 1200)); d.putDouble('parada_x', q[0]); d.putDouble('parada_y', q[1]); d.putDouble('parada_z', q[2])
  console.info('[Cine] ' + p.getUsername() + ': ' + PARADA.MINUTOS + ' minutos sem infectados a ' + PARADA.DISTANCIA + ' blocos de ' + q.map(n => Math.round(n)).join(', '))
  paradaZonas(p.server, 0); paradaVarre(p.server)
  return true
}
// as de quem está conectado e ainda tem tempo. passou: ticks desde a última vez. Enquanto olha a cena o tempo não anda
function paradaZonas(server, passou) {
  PARADA.zonas = []
  server.getPlayerList().getPlayers().forEach(p => {
    var d = cineDados(p), f = Number(d.getInt('parada_fica')), u = String(p.getUuid()), m = CINES.s[u]
    if (f <= 0) return
    if (passou > 0 && (m === undefined || m.fin)) { f = Math.max(0, f - passou); d.putInt('parada_fica', f) }
    if (f > 0) PARADA.zonas.push({ u: u, x: Number(d.getDouble('parada_x')), y: Number(d.getDouble('parada_y')), z: Number(d.getDouble('parada_z')) })
  })
  paradaConta()
}
function paradaDentro(e) {
  if (String(e.level.dimension) != 'minecraft:overworld') return false
  var x = Number(e.getX()), y = Number(e.getY()), z = Number(e.getZ()), R = PARADA.DISTANCIA
  return PARADA.zonas.some(q => Math.abs(y - q.y) <= R && (x - q.x) * (x - q.x) + (z - q.z) * (z - q.z) <= R * R)
}
function paradaDele(u) { return PARADA.zonas.some(q => q.u == u) }
// está atrás de alguém que não é um dos protegidos? A horda leva anotado de quem é, e o alvo só depois
function paradaDeOutro(e) {
  var a = e.getTarget ? e.getTarget() : null
  if (a != null && a.isPlayer() && !paradaDele(String(a.getUuid()))) return true
  var h = typeof hgCap == 'function' ? hgCap(e) : null, u = h != null ? String(h.getPlayerUUID()) : ''
  return u != '' && !paradaDele(u)
}
function paradaTira(e) {
  if (!e.isLiving() || !e.isMonster() || !e.isAlive() || !e.removeWhenFarAway) return false
  if (e.hasCustomName() || e.isPersistenceRequired() || !e.removeWhenFarAway(16384) || e.getTags().contains('apoc_standing')) return false
  if (!paradaDentro(e) || paradaDeOutro(e)) return false
  e.discard()
  return true
}
function paradaVarre(server) {
  var lv = server.overworld(), R = PARADA.DISTANCIA
  PARADA.zonas.forEach(q => lv.getEntitiesWithin(new $ParadaCaixa(q.x - R, q.y - R, q.z - R, q.x + R, q.y + R, q.z + R)).forEach(e => {
    if (paradaTira(e) || !e.isLiving() || !e.isMonster() || !e.getTarget) return
    var a = e.getTarget()                                    // o que fica (tem nome, é de outro) larga o protegido
    if (a != null && a.isPlayer() && global.paradaPoupa(e, a)) e.setTarget(null)
  }))
}
// startup_scripts/cine_motor.js pergunta antes de um mob escolher alvo
global.paradaPoupa = (e, a) => paradaDele(String(a.getUuid())) && paradaDentro(a) && e.isMonster() && e.getLastHurtByMob() != a

EntityEvents.hurt(event => {
  if (PARADA.zonas.length == 0) return
  var p = event.entity
  if (p.isPlayer() && !p.level.isClientSide() && /hy(per|po)thermia$/.test(String(event.source.getType())) && Number(cineDados(p).getInt('parada_fica')) > 0) event.cancel()
})
// o que acaba de nascer se olha no fim do mesmo tick, quando já se sabe quem ele persegue: some antes de alguém o ver
EntityEvents.spawned(event => { if (global.CINE.parada > 0 && event.entity.isLiving() && event.entity.isMonster()) PARADA.novos.push(event.entity) })
ServerEvents.tick(event => {
  PARADA.tick++
  try {
    if (PARADA.novos.length > 0) PARADA.novos.splice(0).forEach(e => paradaTira(e))
    if (PARADA.tick % 10 != 0) return
    paradaZonas(event.server, 10)
    if (PARADA.zonas.length > 0) paradaVarre(event.server)
  } catch (e) { global.cineErro('parada', e) }
})
ServerEvents.unloaded(event => { PARADA.zonas = []; PARADA.novos = []; paradaConta() })
