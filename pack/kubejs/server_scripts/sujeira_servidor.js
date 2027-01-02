// Sujeira: quem soma e quem tira. Nada por tick: progressao.js chama sucControla(player) na passada que já faz a cada 40 ticks.
const SUC_MEM = {}            // uuid -> registro; vai para o jogador ao mudar de nível e ao sair
const SUC_CAMPOS = ['b', 'm', 'pb', 'pm'], SUC_HORAS = ['tb', 'tm', 'w']

function sucHora(p) { return Number(p.level.getLevelData().getGameTime()) }
function sucDe(p) {
  var id = String(p.getUuid())
  if (!SUC_MEM[id]) {
    var r = global.SUC.nuevo(), pd = p.persistentData
    if (pd.contains('apoc_suc')) { var n = pd.getCompound('apoc_suc'); SUC_CAMPOS.forEach(k => { r[k] = n.getInt(k) }); SUC_HORAS.forEach(k => { r[k] = Number(n.getLong(k)) }) }
    SUC_MEM[id] = r
  }
  return SUC_MEM[id]
}
function sucGuarda(p, r) {
  var c = p.persistentData.getCompound('apoc_suc')
  SUC_CAMPOS.forEach(k => { c.putInt(k, r[k]) }); SUC_HORAS.forEach(k => { c.putLong(k, r[k]) })
  p.persistentData.put('apoc_suc', c)
}
function sucAvisa(p, r) { sucGuarda(p, r); p.sendData(global.SUC.CANAL, { b: r.b, m: r.m, tb: r.tb, tm: r.tm, w: r.w }) }
function sucSuena(p) {        // só quando baixa um nível de verdade: um som curto de água e seis gotas
  var en = 'execute as ' + p.getUuid() + ' at @s run '
  p.server.runCommandSilent(en + 'playsound minecraft:entity.generic.splash player @a[distance=..12] ~ ~ ~ 0.18 1.5')
  p.server.runCommandSilent(en + 'particle minecraft:splash ~ ~1 ~ 0.25 0.4 0.25 0 6')
}
function sucControla(p) {
  var r = sucDe(p), t = sucHora(p), agua = p.isInWater(), sucio = r.b + r.m > 0
  var agachado = p.isCrouching() || (p.isVisuallyCrawling() && !agua)
  if (!sucio && !agachado) return
  var res = global.SUC.control(r, { agua: agua, lluvia: sucio && !agua && p.isInWaterOrRain(), agachado: agachado && p.block.down.hasTag('minecraft:dirt') }, t)
  if (res > 0) sucAvisa(p, r)
  if (res == 2) sucSuena(p)
}

EntityEvents.death(event => {
  var e = event.entity, p = event.source.player
  if (p == null || e.level.isClientSide() || e.isPlayer() || p.isFake()) return
  var r = sucDe(p)
  if (global.SUC.suma(r, 'b', global.SUC.puntos(p.getDistance(e.getX(), e.getY(), e.getZ())), sucHora(p))) sucAvisa(p, r)
})
EntityEvents.hurt('minecraft:player', event => {
  if (String(event.source.getType()) != 'fall') return
  var p = event.entity, r = sucDe(p)
  if (global.SUC.suma(r, 'm', global.SUC.P_CAIDA * Math.ceil(event.damage / 2), sucHora(p))) sucAvisa(p, r)
})
global.SUC.TRAPOS.forEach(id => ItemEvents.rightClicked(id, event => {
  var p = event.player, r = sucDe(p), t = sucHora(p)
  if (global.SUC.nivel(r, 'b', t) + global.SUC.nivel(r, 'm', t) == 0) return
  if (!p.isInWaterOrRain() && p.inventory.count('minecraft:water_bucket') == 0) {
    var inv = p.inventory, k = -1
    for (var i = 0; i < inv.getContainerSize() && k < 0; i++) { var s = inv.getItem(i); if (String(s.id) == 'minecraft:potion' && s.nbt != null && String(s.nbt.getString('Potion')) == 'minecraft:water') k = i }
    if (k < 0) { p.displayClientMessage(Text.translate('hud.apocalypse.grime_needs_water'), true); return }
    inv.getItem(k).shrink(1); p.give('minecraft:glass_bottle')
  }
  global.SUC.limpia(r, t); sucAvisa(p, r); sucSuena(p); p.swing(); event.cancel()
}))
PlayerEvents.loggedIn(event => { sucAvisa(event.player, sucDe(event.player)) })
PlayerEvents.respawned(event => { SUC_MEM[String(event.player.getUuid())] = global.SUC.nuevo(); sucAvisa(event.player, sucDe(event.player)) })
PlayerEvents.loggedOut(event => { var id = String(event.player.getUuid()); if (SUC_MEM[id]) sucGuarda(event.player, SUC_MEM[id]); delete SUC_MEM[id] })
global.sucAlDespertar = p => { if (!p.level.isDay() || p.level.canSeeSky(p.blockPosition())) return; var r = sucDe(p); global.SUC.duerme(r, sucHora(p)); sucAvisa(p, r) }
