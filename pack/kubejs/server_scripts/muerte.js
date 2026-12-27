// priority: 1000
// Morir y volver (prototipo). Diseño: docs/arte/mods/muerte.md. Números: muerte_regla.js. Textos: lore-historia, muerte.csv.
// La prioridad alta importa: caer no es morir, y lazaro.js, estatisticas.js y classes_atributos.js no pueden enterarse de una caída.
// Datos: server.persistentData.apoc_muerte { modo, n, bultos: { id: {...} }, radios: { uuid: {...} } }
//        player.persistentData.apoc_caido (ticks que le quedan), apoc_caidas (momentos), apoc_debil (ticks), apoc_cura (cuándo se curó solo)
// Sin nada por tick, salvo para quien está caído, agarrado, débil o cerca de un bulto.
const MT_RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), MT_Pos = Java.loadClass('net.minecraft.core.BlockPos'), MT_Pose = Java.loadClass('net.minecraft.world.entity.Pose')
const MT_Death = Java.loadClass('de.maxhenkel.corpse.corelib.death.Death'), MT_Sed = Java.loadClass('sfiomn.legendarysurvivaloverhaul.util.CapabilityUtil'), MT_UUID = Java.loadClass('java.util.UUID')
const MT_Json = Java.loadClass('net.minecraft.network.chat.Component$Serializer')
const MT_Prop = Java.loadClass('net.minecraft.world.level.block.state.properties.BlockStateProperties')
const MT = { caidos: {}, garras: {}, prot: {}, muere: {}, acorda: {}, libre: {}, vivos: {}, criando: false, morde: false, tick: 0, prueba: [], experiencia: {}, azar: () => Math.random() }
global.MT = MT
const MT_AGARRAN = { 'minecraft:zombie': 1, 'minecraft:zombie_villager': 1, 'minecraft:husk': 1, 'hordes:zombie_player': 1, 'hordes:husk_player': 1 }

function mtErro(donde, e) { console.error('[muerte] ' + donde + ': ' + e) }
function mtU(p) { return String(p.getUuid()) }
function mtTx(k) { return Text.translate('apocalypse.death.' + k) }
function mtTx1(k, a) { return Text.translate('apocalypse.death.' + k, a) }
function mtTx2(k, a, b) { return Text.translate('apocalypse.death.' + k, a, b) }
function mtAgora(server) { return Number(server.overworld().getLevelData().getGameTime()) }
function mtRaiz(server) {
  var pd = server.persistentData
  if (!pd.contains('apoc_muerte')) { var n = NBT.compoundTag(); n.putString('modo', 'survivor'); n.put('bultos', NBT.compoundTag()); n.put('radios', NBT.compoundTag()); pd.put('apoc_muerte', n) }
  return pd.getCompound('apoc_muerte')
}
function mtModo(server) { var m = String(mtRaiz(server).getString('modo')); return MTR.MODO[m] ? m : 'survivor' }
function mtLista(server) { var l = []; server.getPlayerList().getPlayers().forEach(p => { l.push(p) }); return l.concat(MT.prueba) }
function mtJugador(server, u) { var r = null; mtLista(server).forEach(p => { if (mtU(p) == u) r = p }); return r }
function mtDist2(p, x, y, z) { var a = Number(p.getX()) - x, b = Number(p.getY()) - y, c = Number(p.getZ()) - z; return a * a + b * b + c * c }
function mtDim(l) { return String(l.getDimension()) }
function mtManda(p, a, v) { try { var d = NBT.compoundTag(); d.putString('a', a); d.putBoolean('v', v); p.sendData(global.MT_CANAL, d) } catch (e) { mtErro('avisar al cliente', e) } }
function mtBarra(parte) { var b = MTR.barra(parte, 20); return Text.of(' ').append(Text.yellow(b[0])).append(Text.darkGray(b[1])) }
function mtDebajo(p, t) { p.displayClientMessage(t, true) }
function mtTitulo(p, t, sub) { try { p.server.runCommandSilent('title ' + p.username + ' times 5 40 10'); p.server.runCommandSilent('title ' + p.username + ' subtitle ' + MT_Json.toJson(sub)); p.server.runCommandSilent('title ' + p.username + ' title ' + MT_Json.toJson(t)) } catch (e) { mtErro('titulo', e) } }
function mtDePie(p) { return p.isAlive() && !p.isSpectator() && !p.isCreative() && !MT.caidos[mtU(p)] }
// el grupo son los que están en el lugar, no los conectados
function mtGrupo(p) {
  var x = Number(p.getX()), y = Number(p.getY()), z = Number(p.getZ()), u = mtU(p)
  return mtLista(p.server).filter(q => mtU(q) != u && q.isAlive() && !q.isSpectator() && !q.isCreative() && mtDim(q.level) == mtDim(p.level) && mtDist2(q, x, y, z) < MTR.GRUPO * MTR.GRUPO)
}
global.mtQuieto = p => { var u = mtU(p); return MT.caidos[u] !== undefined || MT.garras[u] !== undefined }
// solo mientras mira una escena. cineOcupado no sirve: tambien da verdadero todo el primer dia, mientras espera The Last Watch
function mtEscena(p) { return Boolean(global.cineProtegido && global.cineProtegido(p)) }

// ---------- caído ----------
function mtMomentos(p) { var s = String(p.persistentData.getString('apoc_caidas')); return s ? s.split(',').map(Number) : [] }
function mtTumba(p, fuente, ticks) {
  var u = mtU(p), ahora = mtAgora(p.server), l = MTR.recientes(mtMomentos(p), ahora)
  l.push(ahora); p.persistentData.putString('apoc_caidas', l.join(','))
  p.setHealth(2); p.extinguish(); if (p.isPassenger()) p.stopRiding()
  p.closeMenu()
  mtAlPiso(p, fuente, ticks, ticks)
  var g = mtGrupo(p), pie = g.filter(mtDePie)
  g.forEach(q => q.tell(mtTx1(p.stages.has('cap6_ok') ? 'down.mate_bearers' : 'down.mate', p.username)))
  // cayó el último: nadie va a venir para ninguno
  if (g.length > 0 && pie.length == 0) p.server.scheduleInTicks(1, () => { mtTodos(p.server, [p].concat(g)) })
  mtTitulo(p, mtTx('down.you').red(), mtTx(pie.length ? 'down.hold' : 'down.alone'))
}
function mtAlPiso(p, fuente, ticks, total) {
  var u = mtU(p)
  MT.caidos[u] = { p: p, queda: ticks, total: total, fuente: fuente, golpe: 0, levanta: null, cura: -1, rinde: -1 }
  p.persistentData.putInt('apoc_caido', ticks)
  p.setForcedPose(MT_Pose.SWIMMING); p.modifyAttribute('minecraft:generic.movement_speed', 'apoc_caido', -0.75, 'multiply_total')
  mtManda(p, 'caido', true)
}
function mtSuelta(p) {
  var u = mtU(p)
  delete MT.caidos[u]; p.persistentData.remove('apoc_caido')
  p.setForcedPose(null); p.removeAttribute('minecraft:generic.movement_speed', 'apoc_caido')
  mtManda(p, 'caido', false)
}
function mtLevanta(p, vida) { mtSuelta(p); p.setHealth(vida); MT.prot[mtU(p)] = MT.tick + 20; mtDebajo(p, mtTx('down.up').green()) }
// la muerte de verdad: ahora sí se entera todo el mundo
function mtMuere(p) {
  var c = MT.caidos[mtU(p)], fuente = c && c.fuente ? c.fuente : p.damageSources().generic()
  if (c) mtSuelta(p)
  MT.muere[mtU(p)] = true
  p.setHealth(0); p.die(fuente)
}
function mtTodos(server, l) {
  l = l.filter(p => MT.caidos[mtU(p)])
  if (l.length == 0) return
  l.forEach(p => p.tell(mtTx('all.down').red()))
  try { mtJefe(l[0]) } catch (e) { mtErro('jefe', e) }
  l.forEach(mtMuere)
}
// Patient Zero recupera la vida si cae todo el grupo
function mtJefe(p) {
  if (!mtJefeCerca(p)) return
  var j = mtJefeCerca(p), pd = j.persistentData
  pd.putDouble('pz_vida', PZ_VIDA); pd.putInt('pz_fase', 1); pd.putInt('pz_pustulas_vivas', 0); j.setHealth(j.getMaxHealth())
  console.info('[muerte] el jefe recupera la vida: cayó todo el grupo')
}
function mtJefeCerca(p) {
  var r = null, x = Number(p.getX()), y = Number(p.getY()), z = Number(p.getZ())
  p.level.getEntitiesWithin(AABB.of(x - 96, y - 40, z - 96, x + 96, y + 40, z + 96)).forEach(e => { if (e.isAlive() && e.persistentData.getBoolean('apoc_pz')) r = e })
  return r
}
// Last Dawn sigue mientras quede alguien en pie: la transmisión pasa a manos de otro
function mtTransmision(p) {
  var pd = p.server.persistentData
  if (!pd.getBoolean('apoc_am_ativo') || String(pd.getString('apoc_am_jogador')) != String(p.username)) return
  var otro = mtGrupo(p).filter(mtDePie)[0]
  if (otro) { pd.putString('apoc_am_jogador', String(otro.username)); console.info('[muerte] Last Dawn sigue con ' + otro.username) }
}
function mtAntes(p) {
  var u = mtU(p)
  mtTransmision(p)
  if (MT.garras[u]) mtLibre(u, false)
  if (MT.caidos[u]) mtSuelta(p)
  p.persistentData.remove('apoc_debil')
  MT.acorda[u] = MT.tick; MT.experiencia[u] = Number(p.getXpLevel())
}
function mtCae(p, fuente) {
  var u = mtU(p), tipo = String(fuente.getType())
  if (p.isCreative() || p.isSpectator()) { mtAntes(p); return false }
  var ticks = MT.muere[u] || MT.caidos[u] || MTR.DIRECTA.test(tipo) || p.isInLava() || mtEscena(p) ? 0 : MTR.suelo(mtModo(p.server), mtMomentos(p), mtAgora(p.server))
  delete MT.muere[u]
  if (ticks == 0) { mtAntes(p); return false }
  if (MT.garras[u]) mtLibre(u, false)
  mtTumba(p, fuente, ticks)
  return true
}
EntityEvents.death(event => {
  var e = event.entity, corta = false
  if (e.level.isClientSide()) return
  try { corta = e.isPlayer() ? mtCae(e, event.source) : e.persistentData.contains('mt_id') && mtVence(e) } catch (x) { mtErro('muerte', x) }
  if (corta) event.cancel()      // al final y fuera del try: cancel() sale lanzando un error propio de KubeJS
})
function mtTiene(p, id) { var n = 0, v = p.getInventory(); for (var i = 0; i < 41; i++) if (String(v.getItem(i).id) == id) n += Number(v.getItem(i).getCount()); return n }
function mtGasta(p, id, n) { var v = p.getInventory(); for (var i = 0; i < 41 && n > 0; i++) if (String(v.getItem(i).id) == id) { var k = Math.min(n, Number(v.getItem(i).getCount())); v.getItem(i).shrink(k); n -= k } }
const MT_CURA = [['legendarysurvivaloverhaul:medkit', 1], ['legendarysurvivaloverhaul:bandage', 2]]
function mtConQue(p) {
  var ult = p.persistentData.contains('apoc_cura') ? Number(p.persistentData.getLong('apoc_cura')) : -1e9
  return mtAgora(p.server) - ult < MTR.CURA_CADA ? null : MT_CURA.filter(q => mtTiene(p, q[0]) >= q[1])[0] || null
}
function mtCaidoTick(server, u) {
  var c = MT.caidos[u], p = c.p
  if (!p.isAlive()) { delete MT.caidos[u]; return }
  if (p.isInLava()) return mtMuere(p)
  var l = c.levanta
  if (l && (MT.tick - l.ult > 8 || !mtDePie(l.p) || mtDist2(l.p, Number(p.getX()), Number(p.getY()), Number(p.getZ())) > 6.25)) l = c.levanta = null
  if (l) {
    var k = (MT.tick - l.ini) / MTR.LEVANTA
    if (k >= 1) return mtLevanta(p, MTR.VIDA_AMIGO)
    if (MT.tick % 5 == 0) { mtDebajo(l.p, Text.of(p.username).append(mtBarra(k))); mtDebajo(p, Text.of(l.p.username).append(mtBarra(k))) }
    return                             // mientras lo levantan, el tiempo no corre
  }
  if (c.cura >= 0) {
    var q = mtConQue(p)
    if (!q) c.cura = -1
    else if (MT.tick - c.cura >= MTR.CURA) { mtGasta(p, q[0], q[1]); p.persistentData.putLong('apoc_cura', mtAgora(server)); return mtLevanta(p, MTR.VIDA_SOLO) }
  }
  if (c.rinde >= 0 && MT.tick - c.rinde >= MTR.RINDE) return mtMuere(p)
  if (--c.queda <= 0) return mtMuere(p)
  if (MT.tick % 20 == 0) p.persistentData.putInt('apoc_caido', c.queda)
  if (MT.tick % 5 == 0) {
    var con = mtConQue(p), t = c.cura >= 0 ? Text.of('').append(Item.of(con[0]).getHoverName()).append(mtBarra((MT.tick - c.cura) / MTR.CURA))
      : MT.tick % 160 < 80 && con ? mtTx2('down.patch', Text.keybind('key.use'), Item.of(con[0]).getHoverName()).append(mtBarra(c.queda / c.total)) : mtTx1('down.let_go', Text.keybind('key.sneak')).append(mtBarra(c.queda / c.total))
    mtDebajo(p, t)
  }
  if (MT.tick % 10 == 0) mtDistrae(p)
}
// si hay alguien en pie cerca, van por esa persona; si no, se acercan despacio
function mtDistrae(p) {
  var x = Number(p.getX()), y = Number(p.getY()), z = Number(p.getZ()), otro = mtGrupo(p).filter(q => mtDePie(q) && mtDist2(q, x, y, z) < MTR.AYUDA * MTR.AYUDA)[0]
  p.level.getEntitiesWithin(AABB.of(x - 16, y - 6, z - 16, x + 16, y + 6, z + 16)).forEach(e => {
    if (!e.isLiving() || !e.isMonster() || e.getTarget() == null || !e.getTarget().isPlayer() || mtU(e.getTarget()) != mtU(p)) return
    if (otro) e.setTarget(otro); else e.potionEffects.add('minecraft:slowness', 30, 2, false, false)
  })
}

// ---------- agarre ----------
function mtPuede(p, z) {
  var u = mtU(p), s = p.server, g = MT.garras[u]
  if (!MT_AGARRAN[String(z.getType())] || z.persistentData.contains('mt_id') || z.isBaby() || p.isPassenger() || p.isCreative() || mtEscena(p)) return false
  if (Math.floor(Number(s.overworld().getDayTime()) / 24000) + 1 < MTR.DIA) return false
  for (var k in MT.garras) if (MT.garras[k].z.some(q => q.getId() == z.getId())) return false        // un jugador por zombi
  if (g) return g.z.length < 2 && MT.azar() < MTR.SEGUNDO
  return !(MT.libre[u] > MT.tick) && MT.azar() < MTR.CHANCE
}
function mtAgarra(p, z) {
  var u = mtU(p), g = MT.garras[u], m = MTR.MODO[mtModo(p.server)]
  if (g) { g.z.push(z); g.precisa = MTR.DOS.precisa; g.fim = Math.max(g.fim, g.ini + MTR.DOS.dura); return }
  MT.garras[u] = { p: p, z: [z], ini: MT.tick, fim: MT.tick + m.dura, precisa: m.precisa, toques: 0, ult: -9, mantiene: false, x: Number(p.getX()), y: Number(p.getY()), zz: Number(p.getZ()), fuera: false }
  p.closeMenu(); p.modifyAttribute('minecraft:generic.movement_speed', 'apoc_garra', -1, 'multiply_total')
  mtManda(p, 'garra', true); mtTitulo(p, mtTx('grab.you').red(), mtTx1('grab.free', Text.keybind('key.jump')))
  mtGrupo(p).forEach(q => mtDebajo(q, mtTx1('grab.mate', p.username).red()))
}
function mtLibre(u, gana) {
  var g = MT.garras[u]
  delete MT.garras[u]; MT.libre[u] = MT.tick + MTR.DESCANSO
  g.p.removeAttribute('minecraft:generic.movement_speed', 'apoc_garra'); mtManda(g.p, 'garra', false)
  if (!gana) return
  g.z.forEach(z => { if (z.isAlive()) { z.potionEffects.add('minecraft:slowness', MTR.ATURDE, 9, false, false); z.setTarget(null); z.knockback(0.6, Number(g.p.getX()) - Number(z.getX()), Number(g.p.getZ()) - Number(z.getZ())) } })
  MT.prot[u] = Math.max(MT.prot[u] || 0, MT.tick + MTR.ATURDE)
  mtDebajo(g.p, mtTx('grab.loose').green())
}
function mtGarraTick(server, u) {
  var g = MT.garras[u], p = g.p
  if (!p.isAlive()) { mtLibre(u, false); return }
  g.z = g.z.filter(z => z.isAlive() && !z.isRemoved() && mtDist2(z, g.x, g.y, g.zz) < 16)       // un compañero lo mató, o desapareció: libre en el acto
  if (g.z.length == 0) return mtLibre(u, true)
  if (mtDist2(p, g.x, g.y, g.zz) > 0.09) p.teleportTo(g.x, g.y, g.zz)
  g.z.forEach((z, i) => { var a = (Number(p.getYaw()) + (i ? 150 : 0)) * 0.0174532925; z.getNavigation().stop(); z.teleportTo(g.x - Math.sin(a) * 0.8, g.y, g.zz + Math.cos(a) * 0.8); z.getLookControl().setLookAt(Number(p.getX()), Number(p.getEyeY()), Number(p.getZ()), 90, 90) })        // con la entidad, KubeJS no sabe cuál de las formas elegir
  if (MTR.suelta(g, 2)) return mtLibre(u, true)
  if (MT.tick % 4 == 0) mtDebajo(p, mtTx1('grab.free', Text.keybind('key.jump')).append(mtBarra(g.toques / g.precisa)))
  if (MT.tick < g.fim) return
  if (MTR.suelta(g, MT.azar())) return mtLibre(u, true)
  var z = g.z[0]
  mtLibre(u, false)
  // la mordida es un golpe del zombi: The Hordes hace la misma tirada de infección que con cualquier otro
  MT.morde = true; try { p.invulnerableTime = 0; p.attack(p.damageSources().mobAttack(z), MTR.MORDIDA) } finally { MT.morde = false }
}
NetworkEvents.dataReceived('apoc_muerte', event => mtTecla(event.player, String(event.data.getString('a')), Boolean(event.data.getBoolean('v'))))
function mtTecla(p, a, v) {
  var u = mtU(p), g = MT.garras[u], c = MT.caidos[u]
  if (a == 'toque' && g) { if (v) MTR.toque(g, MT.tick) }
  else if (a == 'mantiene' && g) g.mantiene = v
  else if (a == 'cura' && c) c.cura = v && mtConQue(p) ? MT.tick : -1
  else if (a == 'rinde' && c) c.rinde = v ? MT.tick : -1
}

EntityEvents.hurt(event => {
  var p = event.entity, corta = false
  if (p.level.isClientSide()) return
  try { corta = mtGolpe(p, event.source) } catch (e) { mtErro('golpe', e) }
  if (corta) event.cancel()
})
function mtGolpe(p, fuente) {
  var autor = fuente.getActual(), directa = MTR.DIRECTA.test(String(fuente.getType()))
  if (autor != null && autor.isPlayer()) { delete MT.prot[mtU(autor)]; if (global.mtQuieto(autor)) return true }       // atacar corta la protección
  if (!p.isPlayer() || directa) return false
  var u = mtU(p), c = MT.caidos[u]
  if (c) { if (MT.tick - c.golpe >= 10) { c.golpe = MT.tick; c.queda = Math.max(1, c.queda - MTR.GOLPE) } return true }       // en el piso, un golpe quita tiempo, no vida
  if (MT.prot[u] > MT.tick) return true
  if (MT.morde || autor == null || !autor.isLiving() || autor.isPlayer()) return false
  if (MT.garras[u] && MT.garras[u].z.some(z => z.getId() == autor.getId())) return true
  if (!mtPuede(p, autor)) return false
  mtAgarra(p, autor)
  return true
}
// en el piso no se usa nada
function mtNo(event, p) { if (p != null && p.isPlayer() && !p.level.isClientSide() && global.mtQuieto(p)) event.cancel() }
ItemEvents.rightClicked(event => mtNo(event, event.player))
BlockEvents.leftClicked(event => mtNo(event, event.player))
BlockEvents.broken(event => mtNo(event, event.player))
BlockEvents.placed(event => mtNo(event, event.entity))
ServerEvents.command(event => { var p = event.getParseResults().getContext().getSource().getPlayer(); if (p != null && !p.hasPermissions(2)) mtNo(event, p) })

// ---------- el abrigo y la mochila ----------
global.mtExperiencia = e => e.isPlayer() && MT.acorda[mtU(e)] !== undefined
// Corpse arma el cuerpo con todo adentro. Se lee antes de que entre al mundo, se anota y no entra: nunca hay dos copias.
EntityEvents.spawned(event => {
  var e = event.entity, corta = false
  if (e.level.isClientSide()) return
  try {
    if (String(e.getType()) == 'corpse:corpse') corta = mtConvierte(e)
    else if (!MT.criando && e.persistentData.contains('mt_id')) corta = true        // vuelve del disco con su zona: se rehace desde los datos
  } catch (x) { mtErro('cuerpo', x) }
  if (corta) event.cancel()
})
function mtConvierte(cuerpo) {
  var m = cuerpo.getDeath(), u = String(m.getPlayerUUID()), s = cuerpo.server
  if (MT.acorda[u] === undefined || MT.tick - MT.acorda[u] > 5) return false            // un cuerpo de antes, o de otra cosa: sigue como hoy
  var xp = MT.experiencia[u] || 0
  if (m.getAllItems().size() == 0 && xp == 0) return true
  var modo = MTR.MODO[mtModo(s)], b = NBT.compoundTag(), l = cuerpo.level, q = mtLugar(l, Number(cuerpo.getX()), Number(cuerpo.getY()), Number(cuerpo.getZ())), r = mtRaiz(s)
  b.putString('dueno', u); b.putString('nombre', String(m.getPlayerName())); b.put('cosas', m.toNBT()); b.putInt('xp', xp)
  b.putInt('t', modo.definitiva ? MTR.DURO : 0); b.putBoolean('guarda', modo.guarda === true)
  if (!q) { var d = mtRadio(s, u); if (d) { l = d.level; q = [d.x, d.y, d.z] } else { var w = s.overworld().getSharedSpawnPos(); l = s.overworld(); q = [Number(w.getX()), Number(w.getY()), Number(w.getZ())] } }
  mtPone(b, l, q)
  var id = 'b' + (r.getInt('n') + 1); r.putInt('n', r.getInt('n') + 1); r.getCompound('bultos').put(id, b)
  console.info('[muerte] ' + b.getString('nombre') + ' deja sus cosas: ' + id + ' en ' + q.join(' '))
  return true
}
function mtPone(b, l, q) { b.putString('dim', mtDim(l)); b.putInt('x', q[0]); b.putInt('y', q[1]); b.putInt('z', q[2]) }
function mtLugar(l, x, y, z) {
  x = Math.floor(x); z = Math.floor(z); y = Math.max(Math.floor(y), Number(l.getMinBuildHeight()) + 1)
  var ve = {}, bl = (a, b, c) => { var k = a + ',' + b + ',' + c; if (ve[k] === undefined) { var p = new MT_Pos(a, b, c); ve[k] = l.isLoaded(p) ? l.getBlockState(p) : null } return ve[k] }
  return MTR.seguro(x, y, z, (a, b, c) => {
    var s = bl(a, b, c), d = bl(a, b - 1, c)
    return s != null && d != null && s.getFluidState().isEmpty() && !s.blocksMotion() && d.blocksMotion() && d.getFluidState().isEmpty()
  })
}
function mtB(b) { return { t: Number(b.getInt('t')), vencido: Boolean(b.getBoolean('vencido')) } }
function mtNivel(server, dim) { return server.getLevel(new MT_RL(dim)) }
function mtCrea(l, id, tipo, b, faz) {
  var e = l.createEntity(tipo)
  e.persistentData.putString('mt_id', id); e.setPosition(b.getInt('x') + 0.5, b.getInt('y'), b.getInt('z') + 0.5); faz(e)
  MT.criando = true; try { e.spawn() } finally { MT.criando = false }
  return e
}
function mtBorra(id) { var v = MT.vivos[id]; delete MT.vivos[id]; if (v) v.l.forEach(e => { if (!e.isRemoved()) e.discard() }) }
function mtDibuja(server, id, b, etapa) {
  var l = mtNivel(server, String(b.getString('dim'))), v = []
  if (etapa == 1) {
    // dos dibujos y una caja para el clic: nada que se pueda matar, empujar ni recoger
    v.push(mtCrea(l, id, 'minecraft:item_display', b, e => e.mergeNbt('{item:{id:"minecraft:leather_chestplate",Count:1b},item_display:"fixed",transformation:{translation:[-0.2f,0.06f,0f],scale:[0.9f,0.9f,0.9f],left_rotation:[0.7071f,0f,0f,0.7071f],right_rotation:[0f,0f,0f,1f]}}')))
    v.push(mtCrea(l, id, 'minecraft:item_display', b, e => e.mergeNbt('{item:{id:"minecraft:chest",Count:1b},transformation:{translation:[0.35f,0.22f,0.1f],scale:[0.45f,0.45f,0.45f],left_rotation:[0f,0.3827f,0f,0.9239f],right_rotation:[0f,0f,0f,1f]}}')))
    v.push(mtCrea(l, id, 'minecraft:interaction', b, e => e.mergeNbt('{width:1.4f,height:0.8f,response:1b}')))
  } else v.push(mtCrea(l, id, 'minecraft:zombie', b, e => mtViste(server, e, b, etapa)))
  MT.vivos[id] = { l: v, etapa: etapa }
}
// lleva puesto lo tuyo, pero no le sirve: ni daño, ni armadura, ni encantamientos; y no se le cae
function mtDisfraz(it) { var c = it.copy(), t = c.getOrCreateTag(); c.setCount(1); t.remove('Enchantments'); t.put('AttributeModifiers', NBT.listTag()); t.putBoolean('Unbreakable', true); return c }
function mtViste(server, e, b, etapa) {
  var m = MT_Death.fromNBT(b.getCompound('cosas')), vacio = i => i == null || i.isEmpty(), a = m.getArmorInventory(), main = m.getMainInventory(), arma = null
  e.persistentData.putBoolean('apoc_dif', true)              // sin la vida ni la élite de cada día (dificuldade.js)
  e.mergeNbt('{IsBaby:0b,CanPickUpLoot:0b,PersistenceRequired:1b,ArmorDropChances:[0f,0f,0f,0f],HandDropChances:[0f,0f]}')
  for (var i = 0; i < 9 && !arma; i++) if (!vacio(main.get(i)) && main.get(i).isDamageableItem()) arma = main.get(i)
  ;['feet', 'legs', 'chest', 'head'].forEach((s, i) => { var it = a.get(i); if (vacio(it)) it = s == 'chest' || s == 'head' ? Item.of('minecraft:leather_' + (s == 'chest' ? 'chestplate' : 'helmet')) : null; if (it) e.setItemSlot(s, mtDisfraz(it)) })
  if (arma) e.setItemSlot('mainhand', mtDisfraz(arma))
  mtFuerza(e, etapa)
  var d = mtJugador(server, String(b.getString('dueno')))
  e.setCustomName(mtTx(d != null && d.stages.has('cap6_ok') ? 'pack.after' : 'pack.before'))
}
function mtFuerza(e, etapa) { [['max_health', MTR.VIDA[etapa]], ['armor', MTR.ARMADURA[etapa]], ['attack_damage', 3]].forEach(q => e.setAttributeBaseValue('minecraft:generic.' + q[0], q[1])); e.setHealth(MTR.VIDA[etapa]) }
// lo vencieron, o se cayó en lava: vuelve a ser un bulto quieto y ya no se levanta
function mtVence(e) {
  var id = String(e.persistentData.getString('mt_id')), b = mtRaiz(e.server).getCompound('bultos')
  if (b.contains(id)) {
    b = b.getCompound(id); b.putBoolean('vencido', true)
    var q = mtLugar(e.level, Number(e.getX()), Number(e.getY()), Number(e.getZ())); if (q) mtPone(b, e.level, q)
  }
  e.setHealth(1); mtBorra(id); if (!e.isRemoved()) e.discard()
  return true
}
function mtHorda(p) { try { return Boolean(LZ_Hordas.getData(p.server.overworld())['getEvent(net.minecraft.server.level.ServerPlayer)'](p).isActive()) } catch (e) { return false } }
function mtBultos(server) {
  var l = mtRaiz(server).getCompound('bultos'), ids = []
  l.getAllKeys().forEach(k => { ids.push(String(k)) })
  ids.forEach(id => { try { mtBulto(server, id, l.getCompound(id)) } catch (e) { mtErro('bulto ' + id, e) } })
}
function mtBulto(server, id, b) {
  var d = mtJugador(server, String(b.getString('dueno'))), o = mtB(b), v = MT.vivos[id]
  if (b.getBoolean('guarda')) return                    // modo Story: vuelven con el dueño al despertar
  var activo = d != null && d.isAlive() && !MT.caidos[mtU(d)] && !mtEscena(d)
  var t = MTR.reloj(o, activo, activo && o.t < MTR.ZOMBI && (mtHorda(d) || (mtDim(d.level) == String(b.getString('dim')) && mtDist2(d, b.getInt('x'), b.getInt('y'), b.getInt('z')) < 9216 && mtJefeCerca(d) != null)))
  if (t != o.t) { b.putInt('t', t); o.t = t }
  var l = mtNivel(server, String(b.getString('dim'))), x = b.getInt('x'), y = b.getInt('y'), z = b.getInt('z'), cerca = null, dist = 1e18
  if (l == null) return
  mtLista(server).forEach(p => { if (mtDim(p.level) != String(b.getString('dim'))) return; var q = mtDist2(p, x, y, z); if (q < dist) { dist = q; cerca = p } })
  if (v && v.l.some(e => e.isRemoved())) { mtBorra(id); v = null }
  if (dist > 9216) { if (v) mtBorra(id); return }
  if (dist > 4096 || !l.isLoaded(new MT_Pos(x, y, z))) return
  var etapa = MTR.etapa(o)
  if (etapa > 1 && String(server.getWorldData().getDifficulty()).toLowerCase().indexOf('peaceful') >= 0) etapa = 1
  if (v && v.etapa != etapa && v.etapa == 2 && etapa == 3) { mtFuerza(v.l[0], 3); v.etapa = 3 }
  if (!v || v.etapa != etapa) { if (v) mtBorra(id); mtDibuja(server, id, b, etapa); v = MT.vivos[id] }
  if (etapa == 1) return
  if (mtDist2(v.l[0], x, y, z) > MTR.CORREA * MTR.CORREA) { v.l[0].setTarget(null); v.l[0].teleportTo(x + 0.5, y, z + 0.5) }
  if (etapa == 3 && !b.getBoolean('guardia') && dist < 576) {
    b.putBoolean('guardia', true)
    for (var i = 0, n = 2 + Math.floor(Math.random() * 2); i < n; i++) { var q = mtLugar(l, x + (i ? 3 : -3), y, z + i * 2 - 2); if (q) { var g = l.createEntity('minecraft:zombie'); g.setPosition(q[0] + 0.5, q[1], q[2] + 0.5); g.spawn() } }
  }
}
// dónde quedó lo suyo. El aviso al despertar y la nota en el mapa de papel son de cuerpo.js
function mtDonde(p, avisa) {
  if (!global.cuerpoPone) return
  var l = mtRaiz(p.server).getCompound('bultos'), r = []
  l.getAllKeys().forEach(k => { var b = l.getCompound(k); if (String(b.getString('dueno')) == mtU(p) && !b.getBoolean('guarda') && b.contains('dim')) r.push([String(k), Number(b.getInt('x')), Number(b.getInt('y')), Number(b.getInt('z')), String(b.getString('dim'))]) })
  r.sort((a, b) => Number(a[0].slice(1)) - Number(b[0].slice(1)))
  global.cuerpoPone(p, r, avisa)
}
// primero se borra la anotación, después se entrega. Lo que no entra queda anotado
function mtEntrega(p, id) {
  var l = mtRaiz(p.server).getCompound('bultos'), b = l.getCompound(id), m = MT_Death.fromNBT(b.getCompound('cosas')), v = p.getInventory(), sobra = [], faltan = []
  l.remove(id); mtBorra(id)
  var pone = (lista, desde) => { for (var i = 0; i < lista.size(); i++) { var it = lista.get(i); if (it.isEmpty()) continue; if (v.getItem(desde + i).isEmpty()) v.setItem(desde + i, it.copy()); else sobra.push(it.copy()) } }
  pone(m.getArmorInventory(), 36); pone(m.getOffHandInventory(), 40); pone(m.getMainInventory(), 0)
  m.getAdditionalItems().forEach(it => { sobra.push(it.copy()) })
  sobra.forEach(it => { v.add(it); if (!it.isEmpty()) faltan.push(it) })
  if (b.getInt('xp') > 0) p.addXPLevels(b.getInt('xp'))
  if (faltan.length) {
    var c = NBT.listTag(), n = b.getCompound('cosas')
    faltan.forEach((it, i) => { var t = it.save(NBT.compoundTag()); c.add(t) })
    ;['MainInventory', 'ArmorInventory', 'OffHandInventory'].forEach(k => n.put(k, NBT.listTag())); n.put('Items', c); b.putInt('xp', 0); b.putBoolean('vencido', true); l.put(id, b)
  }
  p.inventoryMenu.broadcastChanges()
  mtDebajo(p, mtTx('pack.back').green())
  mtDonde(p, false)
  console.info('[muerte] ' + p.username + ' recupera ' + id + (faltan.length ? ', quedan ' + faltan.length : ''))
  return faltan.length
}
ItemEvents.entityInteracted(event => {
  var p = event.player, e = event.target, corta = false
  if (p.level.isClientSide()) return
  try {
    if (global.mtQuieto(p)) corta = true
    else if (e.isPlayer() && MT.caidos[mtU(e)]) { var c = MT.caidos[mtU(e)]; if (c.levanta && mtU(c.levanta.p) == mtU(p)) c.levanta.ult = MT.tick; else if (!c.levanta) c.levanta = { p: p, ini: MT.tick, ult: MT.tick }; corta = true }
    else if (e.persistentData.contains('mt_id') && !e.isLiving()) {
      var id = String(e.persistentData.getString('mt_id')), l = mtRaiz(p.server).getCompound('bultos'); corta = true
      if (l.contains(id)) { if (String(l.getCompound(id).getString('dueno')) == mtU(p)) mtEntrega(p, id); else mtDebajo(p, Text.of(String(l.getCompound(id).getString('nombre'))).gray()) }      // solo el dueño
    }
  } catch (x) { mtErro('clic', x) }
  if (corta) event.cancel()
})

// ---------- la radio y el despertar ----------
// getValue devuelve un java.lang.Boolean, que llega como objeto: Boolean(v) da verdadero hasta con false (un if lo lee bien). Se compara el texto.
function mtLuce(estado) { return String(estado.getValue(MT_Prop.LIT)) == 'true' }
function mtRadio(server, u) {
  var r = mtRaiz(server).getCompound('radios')
  if (!r.contains(u)) return null
  r = r.getCompound(u); var l = mtNivel(server, String(r.getString('dim')))
  if (l == null) return null
  var b = l.getBlock(r.getInt('x'), r.getInt('y'), r.getInt('z'))
  return { level: l, x: r.getInt('x'), y: r.getInt('y'), z: r.getInt('z'), b: b, estado: String(b.id) != 'kubejs:quiet_set' ? 'rota' : mtLuce(b.getBlockState()) ? 'lista' : 'sin_fusible' }
}
function mtLuz(l, x, y, z, v) {       // setValue no acepta un booleano de JavaScript: se vuelve a poner el mismo bloque con sus propiedades
  var b = l.getBlock(x, y, z), q = b.getProperties(), n = {}
  q.keySet().forEach(k => { n[String(k)] = String(q.get(k)) })
  n.lit = v ? 'true' : 'false'; b.set(String(b.id), n, 3)
}
BlockEvents.rightClicked(event => {
  var p = event.player, corta = false
  if (p == null || p.level.isClientSide()) return
  try {
    if (global.mtQuieto(p)) corta = true
    else if (String(event.block.id) == 'kubejs:quiet_set' && String(event.hand) == 'MAIN_HAND') { mtUsaRadio(p, event.block); corta = true }
  } catch (e) { mtErro('radio', e) }
  if (corta) event.cancel()
})
function mtUsaRadio(p, b) {
  var x = Number(b.x), y = Number(b.y), z = Number(b.z), tiene = mtLuce(b.getBlockState()), it = p.getMainHandItem()
  if (!tiene && String(it.id) == 'kubejs:fuse') { if (!p.isCreative()) it.shrink(1); mtLuz(b.level, x, y, z, true); tiene = true }
  var n = NBT.compoundTag(); mtPone(n, b.level, [x, y, z]); mtRaiz(p.server).getCompound('radios').put(mtU(p), n)
  mtDebajo(p, tiene ? mtTx1('roll.done', mtSitio(b.level, x, z)) : mtTx('roll.no_fuse').red())
}
function mtSitio(l, x, z) { return Text.of(x + ', ' + z) }           // hasta que cada refugio tenga su nombre
BlockEvents.broken('kubejs:quiet_set', event => {
  var x = Number(event.block.x), y = Number(event.block.y), z = Number(event.block.z), s = event.server || event.player.server, r = mtRaiz(s).getCompound('radios'), dim = mtDim(event.level)
  mtLista(s).forEach(p => { var n = r.contains(mtU(p)) ? r.getCompound(mtU(p)) : null; if (n && n.getInt('x') == x && n.getInt('y') == y && n.getInt('z') == z && String(n.getString('dim')) == dim) p.tell(mtTx('roll.gone').red()) })
  if (mtLuce(event.block.getBlockState())) event.block.popItem(Item.of('kubejs:fuse'))
})
function mtDespierta(p) {
  var s = p.server, u = mtU(p), m = MTR.MODO[mtModo(s)], r = m.definitiva ? null : mtRadio(s, u), donde = MTR.despierta(r ? r.estado : 'nada', m.fusible, p.getRespawnPosition() != null), q = null
  if (donde == 'radio') { q = mtLugar(r.level, r.x, r.y, r.z); if (!q) donde = p.getRespawnPosition() != null ? 'cama' : 'larkin' }       // la taparon: nunca dentro de una pared
  if (donde == 'radio') {
    p.teleportTo(new MT_RL(mtDim(r.level)), q[0] + 0.5, q[1], q[2] + 0.5, p.getYaw(), 0)
    if (m.fusible) { mtLuz(r.level, r.x, r.y, r.z, false); p.tell(mtTx('roll.burned').gray()) }
    if (global.cineSolo) global.cineSolo(p, 'radio')        // la escena de cinematicas-3d; sin ella, el despertar es el mismo
  } else {
    if (r) p.tell(mtTx(r.estado == 'rota' ? 'roll.gone' : 'roll.no_fuse').red())
    if (donde == 'larkin') p.tell(mtTx(m.definitiva ? 'final.next' : 'wake.larkin').gray())
  }
  p.setFoodLevel(MTR.COMIDA); p.setSaturation(MTR.SATURA)
  try { var c = MT_Sed.getThirstCapability(p); c.setHydrationLevel(MTR.SED); c.setSaturation(1) } catch (e) { mtErro('sed', e) }
  if (m.debil) { p.persistentData.putInt('apoc_debil', m.debil); mtDebil(p); p.tell(mtTx('wake.weak').gray()) }
  p.setHealth(MTR.VIDA_DESPIERTA); MT.prot[u] = MT.tick + MTR.PROTEGE
  var l = mtRaiz(s).getCompound('bultos'), mios = []
  l.getAllKeys().forEach(k => { if (String(l.getCompound(k).getString('dueno')) == u) mios.push(String(k)) })
  mios.forEach(id => { if (l.getCompound(id).getBoolean('guarda')) mtEntrega(p, id) })
  mtDonde(p, true)
  if (m.definitiva) mtOtra(p)
  console.info('[muerte] ' + p.username + ' despierta en ' + donde)
  return donde
}
// muerte definitiva: empieza otra persona. Se van la clase, los puntos y la inmunidad; quedan la historia, las quests y la base
function mtOtra(p) {
  p.persistentData.remove('apoc_classes'); p.stages.remove('imune_infeccao')
  if (global.mtPersonaNueva) global.mtPersonaNueva(p)
}
PlayerEvents.respawned(event => {
  var p = event.player, u = mtU(p)
  if (MT.acorda[u] === undefined) return
  delete MT.acorda[u]; delete MT.experiencia[u]
  // classes.js pone la vida al máximo un tick después de volver
  p.server.scheduleInTicks(3, () => { try { mtDespierta(p) } catch (e) { mtErro('despertar', e) } })
})
function mtDebil(p) {
  p.removeAttribute('minecraft:generic.max_health', 'apoc_debil'); p.removeAttribute('minecraft:generic.movement_speed', 'apoc_debil')
  if (p.persistentData.getInt('apoc_debil') <= 0) return
  var mas = Number(p.getMaxHealth()) - MTR.VIDA_DEBIL
  if (mas > 0) p.modifyAttribute('minecraft:generic.max_health', 'apoc_debil', -mas, 'addition')
  p.modifyAttribute('minecraft:generic.movement_speed', 'apoc_debil', MTR.LENTO, 'multiply_base')
  if (Number(p.getHealth()) > Number(p.getMaxHealth())) p.setHealth(p.getMaxHealth())
}
// al calor de una fogata encendida o al lado de una radio, la debilidad pasa al doble
function mtAbrigo(p) {
  var x = Math.floor(p.getX()), y = Math.floor(p.getY()), z = Math.floor(p.getZ())
  for (var a = -4; a <= 4; a++) for (var c = -4; c <= 4; c++) for (var b = -1; b <= 1; b++) { var s = p.level.getBlockState(new MT_Pos(x + a, y + b, z + c)), n = String(s.getBlock().getId()); if ((n == 'minecraft:campfire' || n == 'kubejs:quiet_set') && mtLuce(s)) return true }
  return false
}
function mtDebilBaja(p, n) { var k = p.persistentData.getInt('apoc_debil'); if (k <= 0) return; k = Math.max(0, k - n); p.persistentData.putInt('apoc_debil', k); if (k == 0) mtDebil(p) }
ItemEvents.foodEaten(event => { if (event.player != null && !event.player.level.isClientSide()) mtDebilBaja(event.player, MTR.COME) })

// ---------- reloj, entrar y salir ----------
ServerEvents.tick(event => {
  MT.tick++
  var s = event.server
  for (var u in MT.garras) try { mtGarraTick(s, u) } catch (e) { mtErro('agarre', e); mtLibre(u, false) }      // pase lo que pase, nadie queda clavado en el piso
  for (var c in MT.caidos) try { mtCaidoTick(s, c) } catch (e) { mtErro('caido', e) }
  if (MT.tick % 20 == 0) mtBultos(s)
  if (MT.tick % 100 == 70) mtLista(s).forEach(p => { if (p.isAlive()) try { mtDonde(p, false) } catch (e) { mtErro('aviso', e) } })      // el muerto que lo llevaba cayó en otro lado
  if (MT.tick % 100 == 50) mtLista(s).forEach(p => { if (p.persistentData.getInt('apoc_debil') > 0) mtDebilBaja(p, mtAbrigo(p) ? 200 : 100) })
})
PlayerEvents.loggedOut(event => {
  var p = event.player, u = mtU(p), c = MT.caidos[u]
  try {
    // cerrar el juego nunca es la mejor defensa: quien se va agarrado vuelve caído
    if (MT.garras[u]) { mtLibre(u, false); p.persistentData.putInt('apoc_caido', Math.max(1, MTR.suelo(mtModo(p.server), mtMomentos(p), mtAgora(p.server)))) }
    if (c) { p.persistentData.putInt('apoc_caido', c.queda); delete MT.caidos[u] }
  } catch (e) { mtErro('salir', e) }
  delete MT.prot[u]; delete MT.libre[u]
})
PlayerEvents.loggedIn(event => {
  var p = event.player, k = p.persistentData.getInt('apoc_caido')
  p.removeAttribute('minecraft:generic.movement_speed', 'apoc_garra'); mtDebil(p)
  if (k > 0 && p.isAlive()) mtAlPiso(p, null, k, MTR.MODO[mtModo(p.server)].suelo)
})
ServerEvents.unloaded(event => { MT.caidos = {}; MT.garras = {}; MT.vivos = {}; MT.prot = {}; MT.acorda = {} })
ServerEvents.commandRegistry(event => {
  var C = event.commands, r = C.literal('deathmode').requires(s => s.hasPermission(2))
  ;['story', 'survivor', 'final'].forEach(m => { r = r.then(C.literal(m).executes(c => { mtRaiz(c.source.server).putString('modo', m); c.source.sendSystemMessage(mtTx('mode.' + m)); return 1 })) })
  event.register(r)
})
ServerEvents.recipes(event => {
  event.shapeless('2x kubejs:fuse', ['#forge:glass_panes', '#forge:ingots/copper']).id('apocalypse:muerte/fuse')
  event.shaped('kubejs:quiet_set', ['PNP', 'CRC', 'PPP'], { P: '#minecraft:planks', N: 'minecraft:note_block', C: '#forge:ingots/copper', R: 'minecraft:redstone' }).id('apocalypse:muerte/quiet_set')
})
