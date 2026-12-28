// Disparos ao longe: os infectados da rua que os ouvem caminham até lá.
// O som e o momento são de quem chama: global.DISPAROS = { oyen: [], ultimo: null }, e a cada disparo oyen[i](server, d) com
// d = { x, z, desde, dura, alcance, noche, dim }. Sem isso, este script não faz nada.
// Nenhum infectado nasce por causa de um disparo e nenhum recebe o jogador como alvo: só mudam de rumo os que já estavam por perto.
// Ficam onde estão os dos prédios infestados, os chefes, os que têm nome e os que já perseguem alguém. Em noite de horda ninguém vai.
const DIS = {
  CADA: 24000,       // ticks do servidor entre dois disparos que atraem: 20 minutos. Provisório
  ALCANCE: 96,       // blocos do disparo ao infectado que o ouve, se quem chama não diz outro
  MAX: 6,            // quantos vão, os mais próximos do disparo
  DURA: 1200,        // ticks que caminham, no máximo: 60 segundos
  CHEGA: 8,          // blocos do ponto em que param
  PASSO: 14,         // de quantos em quantos blocos se pede o caminho: mais longe o jogo não o encontra
  lista: null, ultimo: null, tick: 0, vai: null
}
const DIS_Alto = Java.loadClass('net.minecraft.world.level.levelgen.Heightmap$Types').MOTION_BLOCKING_NO_LEAVES
const DIS_AABB = Java.loadClass('net.minecraft.world.phys.AABB')

// o próximo ponto do caminho, em linha reta até o disparo
function disPasso(x, z, d) { var dx = d.x - x, dz = d.z - z, k = Math.sqrt(dx * dx + dz * dz), f = k <= DIS.PASSO ? 1 : DIS.PASSO / k; return { x: x + dx * f, z: z + dz * f, falta: k } }
function disHorda(t) { var dia = Math.floor(t / 24000); return dia > 0 && dia % 7 == 0 && t % 24000 >= 18000 }
function disServe(e, dim) {
  if (!DIF_ZUMBIS[String(e.type)] || !e.isAlive() || String(e.level.dimension) != dim) return false
  if (e.hasCustomName() || e.isPersistenceRequired() || e.isPassenger() || e.isNoAi() || e.getTarget() != null) return false
  var livre = true
  e.getTags().forEach(t => { if (String(t).indexOf('_ls_/') == 0 || String(t) == 'apoc_standing') livre = false })
  // na rua: nada além de folhas por cima. Quem está numa caverna ou dentro de um prédio fica
  return livre && Number(e.level.getHeight(DIS_Alto, Math.floor(e.x), Math.floor(e.z))) - Number(e.y) < 2
}
function disOuve(server, d) {
  var agora = Number(server.getTickCount())
  if (DIS.vai || (DIS.ultimo != null && agora - DIS.ultimo < DIS.CADA)) return 0
  var dim = String(d.dim || 'minecraft:overworld'), L = server.getLevel(dim), r = Number(d.alcance) || DIS.ALCANCE, l = [], v = { x: Number(d.x), z: Number(d.z), ate: agora + DIS.DURA, l: [], n: 0, chegou: 0, viu: 0, alvo: 0 }, i, e, k
  if (L == null || disHorda(Number(server.overworld().getDayTime()))) return 0
  var perto = L.getEntitiesWithin(new DIS_AABB(v.x - r, -64, v.z - r, v.x + r, 320, v.z + r))
  for (i = 0; i < perto.size(); i++) {
    e = perto.get(i); k = Math.pow(Number(e.x) - v.x, 2) + Math.pow(Number(e.z) - v.z, 2)
    if (k <= r * r && k > DIS.CHEGA * DIS.CHEGA && e.isLiving() && disServe(e, dim)) l.push({ e: e, k: k, x: Number(e.x), z: Number(e.z) })
  }
  l.sort((a, b) => a.k - b.k)
  v.l = l.slice(0, DIS.MAX); v.n = v.l.length
  if (v.n) { DIS.ultimo = agora; DIS.vai = v }       // um disparo que ninguém ouviu não gasta a espera
  console.info('[Disparos] em ' + Math.round(v.x) + ' ' + Math.round(v.z) + ': ' + l.length + ' ouvem, ' + v.n + ' vão')
  return v.n
}
function disAnda(agora) {
  var v = DIS.vai
  v.l = v.l.filter(q => {
    var e = q.e, p
    if (!e.isAlive() || e.isRemoved()) return false
    // viu alguém: daqui em diante é dele, com o comportamento de sempre
    if (e.getTarget() != null) { v.viu++; if (e.getTarget().isPlayer()) v.alvo++; return false }
    p = disPasso(Number(e.x), Number(e.z), v)
    if (p.falta <= DIS.CHEGA) { v.chegou++; e.getNavigation().stop(); return false }
    if (e.level.hasChunk(Math.floor(p.x) >> 4, Math.floor(p.z) >> 4)) e.getNavigation().moveTo(p.x, Number(e.level.getHeight(DIS_Alto, Math.floor(p.x), Math.floor(p.z))), p.z, 1)
    return true
  })
  if (v.l.length == 0 || agora >= v.ate) {
    console.info('[Disparos] fim: ' + v.n + ' foram, ' + v.chegou + ' chegaram, ' + v.viu + ' viram alguém no caminho (' + v.alvo + ' um jogador)')
    DIS.vai = null
  }
}
ServerEvents.tick(event => {
  if (++DIS.tick % 20 != 0) return
  // entra na lista sem depender de qual script carrega primeiro nem de um /reload
  if (global.DISPAROS && global.DISPAROS.oyen && DIS.lista !== global.DISPAROS.oyen) { DIS.lista = global.DISPAROS.oyen; DIS.lista.push(disOuve) }
  if (DIS.vai) disAnda(Number(event.server.getTickCount()))
})
ServerEvents.unloaded(event => { DIS.vai = null; DIS.ultimo = null })
