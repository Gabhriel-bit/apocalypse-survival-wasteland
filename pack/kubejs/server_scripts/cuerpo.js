// priority: 40
// Onde ficou o corpo de quem morreu. Quem guarda as coisas é o mod Corpse; aqui só se lembra de onde ele está, para o aviso
// ao renascer (startup_scripts/cuerpo_aviso.js) e para a nota no mapa de papel (mapa_cambios.js). O histórico do Corpse mostra
// coordenadas e nada diz que ele existe; as marcas de morte do Xaero estão apagadas de propósito, porque o mapa é de papel.
// player.persistentData.apoc_cuerpos: [{ u: uuid do corpo, x, y, z, d: dimensão }], o último é o mais novo. Sobrevive à morte.
// m: 1 = casaco e mochila da morte com resgate (muerte.js), que não deixa corpo do Corpse. Quem sabe se ainda estão lá é muerte.js: aqui não se procura nada.
const CUERPO = { MAX: 5, ESPERA: 5, CERCA: 40, FALTA: 3, pend: {}, falta: {}, AABB: Java.loadClass('net.minecraft.world.phys.AABB') }

function cuerpoLee(p) { try { return JSON.parse(String(p.persistentData.getString('apoc_cuerpos')) || '[]') } catch (e) { return [] } }
function cuerpoGuarda(p, l) { p.persistentData.putString('apoc_cuerpos', JSON.stringify(l)) }
function cuerpoManda(p, avisa) {
  var l = cuerpoLee(p), c = l[l.length - 1]
  p.sendData('apoc_cuerpo', { d: c ? JSON.stringify(c) : '', avisa: avisa === true })
}
function cuerpoBusca(level, x, y, z, r) {
  return level.getEntitiesWithin(new CUERPO.AABB(x - r, y - 80, z - r, x + r, y + 80, z + r)).filter(e => String(e.type) == 'corpse:corpse')
}
function cuerpoNota(p, c) { if (c.d == 'minecraft:overworld' && global.mapaAnota) global.mapaAnota(p, 'body', c.x, c.z, c.u) }
function cuerpoSaca(p, u) {
  cuerpoGuarda(p, cuerpoLee(p).filter(c => c.u != u))
  delete CUERPO.falta[u]
  if (global.mapaBorra) global.mapaBorra(p, 'body', u)
  cuerpoManda(p, false)
}

// O corpo nasce depois deste evento, e a morte ainda pode ser cancelada: procura uns ticks mais tarde. Sem corpo ou vazio, nada
EntityEvents.death('minecraft:player', event => {
  var p = event.entity
  CUERPO.pend[String(p.getUuid())] = { t: event.server.getTickCount() + CUERPO.ESPERA, lv: p.level, x: Number(p.x), y: Number(p.y), z: Number(p.z) }
})
function cuerpoAnota(p, m) {
  var u = String(p.getUuid()), l = cuerpoLee(p), novo = false
  cuerpoBusca(m.lv, m.x, m.y, m.z, 8).forEach(e => {
    var id = String(e.getUuid()), dono = e.getCorpseUUID()
    if (!dono.isPresent() || String(dono.get()) != u || e.isEmpty() || l.some(c => c.u == id)) return
    l.push({ u: id, x: Math.round(e.x), y: Math.round(e.y), z: Math.round(e.z), d: String(m.lv.dimension) }); novo = true
  })
  if (!novo) return
  while (l.length > CUERPO.MAX) { if (global.mapaBorra) global.mapaBorra(p, 'body', l[0].u); l.shift() }
  cuerpoGuarda(p, l)
  if (p.isAlive()) cuerpoManda(p, true)      // já renasceu
}

// l: [[id, x, y, z, dimensão]], do mais velho ao mais novo: tudo o que o jogador tem no chão agora. Sem mudança não manda nada
global.cuerpoPone = (p, l, avisa) => {
  var tem = cuerpoLee(p), velhos = tem.filter(c => c.m), novos = l.slice(-CUERPO.MAX).map(q => ({ u: q[0], x: q[1], y: q[2], z: q[3], d: q[4], m: 1 }))
  var igual = velhos.length == novos.length && velhos.every((c, i) => c.u == novos[i].u && c.x == novos[i].x && c.y == novos[i].y && c.z == novos[i].z && c.d == novos[i].d)
  if (igual && !(avisa && novos.length)) return
  if (global.mapaBorra) velhos.forEach(c => { if (!novos.some(n => n.u == c.u)) global.mapaBorra(p, 'body', c.u) })
  cuerpoGuarda(p, tem.filter(c => !c.m).concat(novos))
  cuerpoManda(p, avisa === true && novos.length > 0)
}

// Recuperado: esvaziou o corpo, ou ele não está mais onde ficou (três olhadas seguidas de perto, para não confundir com terreno que ainda carrega)
function cuerpoMira(p) {
  cuerpoLee(p).forEach(c => {
    if (c.m || String(p.level.dimension) != c.d) return
    if (Math.abs(p.x - c.x) > CUERPO.CERCA || Math.abs(p.z - c.z) > CUERPO.CERCA) { delete CUERPO.falta[c.u]; return }
    var e = cuerpoBusca(p.level, c.x, c.y, c.z, 24).filter(q => String(q.getUuid()) == c.u)[0]
    if (e) { delete CUERPO.falta[c.u]; if (e.isEmpty()) cuerpoSaca(p, c.u); return }
    CUERPO.falta[c.u] = (CUERPO.falta[c.u] || 0) + 1
    if (CUERPO.falta[c.u] >= CUERPO.FALTA) cuerpoSaca(p, c.u)
  })
}
ServerEvents.tick(event => {
  var s = event.server, t = s.getTickCount()
  Object.keys(CUERPO.pend).forEach(u => {
    var m = CUERPO.pend[u]
    if (t < m.t) return
    delete CUERPO.pend[u]
    s.players.forEach(p => { if (String(p.getUuid()) == u) cuerpoAnota(p, m) })
  })
  if (t % 20 == 13) s.players.forEach(p => { if (p.isAlive()) cuerpoMira(p) })
  if (t % 100 == 37) s.players.forEach(p => { cuerpoLee(p).forEach(c => { cuerpoNota(p, c) }) })      // também para quem lê a primeira folha depois de morrer
})
PlayerEvents.respawned(event => { cuerpoManda(event.player, cuerpoLee(event.player).length > 0) })
PlayerEvents.loggedIn(event => { cuerpoManda(event.player, false) })
ServerEvents.loaded(event => { CUERPO.pend = {}; CUERPO.falta = {} })
