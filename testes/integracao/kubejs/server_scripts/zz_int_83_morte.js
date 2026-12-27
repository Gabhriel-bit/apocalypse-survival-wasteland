// Integracion de "morir y volver", sobre la base de calidad-pruebas (zz_int_00_base.js): jugadores conectados, muertes y reapariciones de verdad.
// Casos: docs/calidad/casos-muerte.md. Comando: /kubejs custom_command int_muerte
const MTI_Mano = Java.loadClass('net.minecraft.world.InteractionHand'), MTI_X = 900, MTI_Y = 200, MTI_Z = 0
function mtiJunta(s, id) { return mtLista(s).reduce((n, p) => n + intConta(p, id), 0) }
function mtiBultos(s) { var l = mtRaiz(s).getCompound('bultos'), r = []; l.getAllKeys().forEach(k => { r.push({ id: String(k), b: l.getCompound(k) }) }); return r }
function mtiEnBultos(s, id) { return mtiBultos(s).reduce((n, q) => { MT_Death.fromNBT(q.b.getCompound('cosas')).getAllItems().forEach(i => { if (String(i.getId()) == id) n += Number(i.getCount()) }); return n }, 0) }
// Array.from({ length: n }) del Rhino del pack devuelve lugares vacios: van a mano
function mtiVeces(n, f) { var r = []; for (var i = 0; i < n; i++) r.push(f()); return r }
intSuite('muerte', c => {
  var s = c.server, L = c.level, X = MTI_X, Y = MTI_Y, Z = MTI_Z, v = c.v
  var caido = p => MT.caidos[mtU(p)] !== undefined, garra = p => MT.garras[mtU(p)] !== undefined
  var pega = (p, n, z) => { p.invulnerableTime = 0; p.attack(z ? L.damageSources().mobAttack(z) : L.damageSources().generic(), n) }
  var limpio = p => { p.persistentData.remove('apoc_caidas'); p.persistentData.remove('apoc_cura'); delete MT.prot[mtU(p)]; delete MT.libre[mtU(p)]; if (caido(p)) mtLevanta(p, 20); p.removeAllEffects(); p.setHealth(p.getMaxHealth()); delete MT.prot[mtU(p)] }
  // connection.player lo cambia la conexion en el juego; sin eso, un teleport mueve al jugador viejo
  var renace = n => { var p = s.getPlayerList().respawn(INT.bots[n], false); p.connection.player = p; INT.bots[n] = p; return p }
  var zombi = (x, z) => intMob(L, 'minecraft:zombie', X + x, Y, Z + z, { NoAI: true, PersistenceRequired: true })
  var cosa = tipo => intPerto(L, X, Y, Z, 30).filter(e => String(e.type) == tipo && e.persistentData.contains('mt_id'))
  var vence = seg => mtiBultos(s).forEach(q => q.b.putInt('t', seg * 20))
  return [
    [0, () => {
      intPlataforma(s, X, Y, Z, 20); intLimpa(L, X, Y, Z, 30); v.dt = Number(L.getDayTime()); intDia(s, 5, 1000); s.runCommandSilent('gamerule doMobSpawning false')
      mtRaiz(s).putString('modo', 'survivor'); mtRaiz(s).put('bultos', NBT.compoundTag()); MT.azar = () => 1        // sin agarres al azar
      v.a = intBot(s, 'BotAna', X, Y, Z); v.b = intBot(s, 'BotBeto', X + 2, Y, Z); [v.a, v.b].forEach(p => p.getInventory().clearContent())
    }],
    // ---- caido
    [70, () => { limpio(v.a); limpio(v.b); v.muertes = estCustom(v.a, 'deaths'); pega(v.a, 500) }],
    [2, () => {
      c.ok('un golpe mortal deja caido, no muerto', caido(v.a) && v.a.isAlive(), 'vida ' + v.a.getHealth())
      c.igual('caer no suma una muerte', estCustom(v.a, 'deaths'), v.muertes)
      c.ok('no queda ningun cuerpo', intPerto(L, X, Y, Z, 20).every(e => String(e.type) != 'corpse:corpse'))
      v.queda = MT.caidos[mtU(v.a)].queda; c.ok('aguanta 45 segundos', v.queda > 880 && v.queda <= 900, v.queda)
      pega(v.a, 5); c.ok('un golpe en el piso quita 2 segundos', v.queda - MT.caidos[mtU(v.a)].queda >= 40, MT.caidos[mtU(v.a)].queda); c.ok('y no quita vida', v.a.isAlive())
      v.a.give(Item.of('minecraft:apple')); mtTecla(v.a, 'cura', true); c.igual('sin nada con que curarse, no se cura', MT.caidos[mtU(v.a)].cura, -1)
      v.t0 = MT.tick
    }]].concat(mtiVeces(17, () => [5, () => { if (caido(v.a)) v.b.interactOn(v.a, MTI_Mano.MAIN_HAND) }])).concat([
    [2, () => { c.ok('C1: un compañero lo levanta en 4 segundos', !caido(v.a) && v.a.isAlive() && Number(v.a.getHealth()) <= 6.5, 'vida ' + v.a.getHealth()); limpio(v.a); pega(v.a, 500) }],
    [2, () => { v.b.interactOn(v.a, MTI_Mano.MAIN_HAND) }],
    [30, () => { c.ok('C3: si el otro suelta, se corta y sigue caido', caido(v.a) && MT.caidos[mtU(v.a)].levanta == null); v.a.give(Item.of('legendarysurvivaloverhaul:bandage', 3)); mtTecla(v.a, 'cura', true) }],
    [125, () => { c.ok('C4: se venda solo', !caido(v.a) && v.a.isAlive()); c.igual('gasta dos vendas', intConta(v.a, 'legendarysurvivaloverhaul:bandage'), 1); v.a.persistentData.putString('apoc_caidas', String(mtAgora(s))); delete MT.prot[mtU(v.a)]; pega(v.a, 500) }],
    [2, () => { c.ok('C6: la segunda dura 25 segundos', caido(v.a) && MT.caidos[mtU(v.a)].queda <= 500, caido(v.a) ? MT.caidos[mtU(v.a)].queda : 'no cayo'); mtTecla(v.a, 'rinde', true) }],
    // ---- morir de verdad: las cosas
    [1, () => { v.a.getInventory().clearContent(); v.a.give(Item.of('minecraft:diamond', 5)); v.a.setItemSlot('head', Item.of('minecraft:iron_helmet')); v.a.setItemSlot('offhand', Item.of('minecraft:shield')); v.a.setXpLevel(7) }],
    [45, () => {
      c.ok('soltarse es morir', !v.a.isAlive()); c.igual('un bulto con todo', mtiEnBultos(s, 'minecraft:diamond') + '/' + mtiEnBultos(s, 'minecraft:iron_helmet') + '/' + mtiEnBultos(s, 'minecraft:shield'), '5/1/1')
      c.ok('sin cuerpo de Corpse', intPerto(L, X, Y, Z, 30).every(e => String(e.type) != 'corpse:corpse')); c.igual('nada suelto en el piso', Object.keys(intItensNoChao(L, X, Y, Z, 30)).join(), '')
      c.ok('ni experiencia suelta', intPerto(L, X, Y, Z, 30).every(e => String(e.type) != 'minecraft:experience_orb'))
      v.a = renace('BotAna'); intLeva(v.a, X, Y, Z + 3)
    }],
    [30, () => {
      c.ok('sabe donde quedaron sus cosas', cuerpoLee(v.a).some(q => q.m && Math.abs(q.x - X) < 6 && Math.abs(q.z - Z) < 6), String(v.a.persistentData.getString('apoc_cuerpos')))
      c.ok('despierta debil: vida maxima 14', Number(v.a.getMaxHealth()) <= 14.01, v.a.getMaxHealth()); c.ok('con media vida', Number(v.a.getHealth()) <= 11, v.a.getHealth()); c.ok('con hambre', Number(v.a.getFoodLevel()) <= 14, v.a.getFoodLevel())
      intLeva(v.a, X, Y, Z + 3); v.caja = cosa('minecraft:interaction'); c.igual('el abrigo y la mochila estan en el piso', v.caja.length + '/' + cosa('minecraft:item_display').length, '1/2')
      v.b.interactOn(v.caja[0], MTI_Mano.MAIN_HAND); c.igual('otro no puede abrirlo', mtiEnBultos(s, 'minecraft:diamond') + '/' + intConta(v.b, 'minecraft:diamond'), '5/0')
      v.a.interactOn(v.caja[0], MTI_Mano.MAIN_HAND); v.a.interactOn(v.caja[0], MTI_Mano.MAIN_HAND)
      c.igual('su dueño recupera todo, una vez', intConta(v.a, 'minecraft:diamond') + '/' + mtiEnBultos(s, 'minecraft:diamond'), '5/0')
      c.igual('la armadura vuelve a su lugar', String(v.a.getItemBySlot('head').getId()) + ' ' + String(v.a.getItemBySlot('offhand').getId()), 'minecraft:iron_helmet minecraft:shield'); c.igual('y la experiencia', v.a.getXpLevel(), 7)
    }],
    // ---- el que se pone tu abrigo
    [2, () => { c.igual('el bulto desaparece', cosa('minecraft:interaction').length, 0); c.igual('y el aviso se borra', cuerpoLee(v.a).filter(q => q.m).length, 0); v.a.persistentData.putInt('apoc_debil', 100); mtDebilBaja(v.a, 100); c.ok('la debilidad se va', Number(v.a.getMaxHealth()) > 14.1, v.a.getMaxHealth()); limpio(v.a); INT.bots.BotAna.kill() }],
    [2, () => { v.a = renace('BotAna') }],
    [5, () => { intLeva(v.a, X, Y, Z + 8); v.a.setGameMode('creative'); v.b.setGameMode('creative'); vence(301) }],
    [40, () => {
      var z = cosa('minecraft:zombie'); c.igual('a los 5 minutos se levanta uno', z.length + '/' + cosa('minecraft:interaction').length, '1/0'); if (!z.length) return
      c.igual('20 de vida, sin la escala del dia', z[0].getMaxHealth(), 20); c.igual('lleva tu casco', String(z[0].getItemBySlot('head').getId()), 'minecraft:iron_helmet'); c.igual('tus cosas siguen a salvo', mtiEnBultos(s, 'minecraft:diamond'), 5)
      z[0].setPos(X + 45, Y + 3, Z); v.z = z[0]
    }],
    [25, () => { if (v.z) c.ok('no se aleja mas de 30 bloques', mtDist2(v.z, X, Y, Z) < 1000, Math.sqrt(mtDist2(v.z, X, Y, Z))); v.antes = intPerto(L, X, Y, Z, 30).filter(e => String(e.type) == 'minecraft:zombie').length; vence(1201) }],
    [40, () => {
      var z = cosa('minecraft:zombie'); c.igual('a los 20 es mas duro', z.length ? z[0].getMaxHealth() : '-', 40)
      var g = intPerto(L, X, Y, Z, 30).filter(e => String(e.type) == 'minecraft:zombie').length - v.antes; c.ok('y lo acompañan 2 o 3', g >= 2 && g <= 3, g)
      if (z.length) { z[0].invulnerableTime = 0; z[0].attack(L.damageSources().playerAttack(v.b), 9999) }
    }],
    [30, () => {
      c.igual('vencido: vuelve a ser un bulto', cosa('minecraft:zombie').length + '/' + cosa('minecraft:interaction').length, '0/1'); c.igual('no solto nada', Object.keys(intItensNoChao(L, X, Y, Z, 40)).filter(k => /diamond|helmet|shield|leather/.test(k)).join(), ''); c.igual('todo adentro', mtiEnBultos(s, 'minecraft:diamond'), 5)
      vence(3000)
    }],
    [40, () => {
      c.igual('y ya no se levanta', cosa('minecraft:zombie').length, 0); intPerto(L, X, Y, Z, 60).forEach(e => { if (String(e.type) == 'minecraft:zombie') e.discard() }); var k = cosa('minecraft:interaction'); v.a.setGameMode('survival'); v.b.setGameMode('survival')
      // inventario lleno: lo que no entra queda anotado
      v.a.getInventory().clearContent(); for (var i = 0; i < 36; i++) v.a.getInventory().setItem(i, Item.of('minecraft:dirt', 64))
      if (k.length) v.a.interactOn(k[0], MTI_Mano.MAIN_HAND)
      c.igual('sin lugar, nada se pierde', intConta(v.a, 'minecraft:diamond') + mtiEnBultos(s, 'minecraft:diamond'), 5)
    }],
    [30, () => {
      v.a.getInventory().clearContent(); var k = cosa('minecraft:interaction'); c.igual('el resto sigue en el piso', k.length, 1); if (k.length) v.a.interactOn(k[0], MTI_Mano.MAIN_HAND)
      c.igual('al hacer lugar, sale', intConta(v.a, 'minecraft:diamond'), 5); intLimpa(L, X, Y, Z, 40)
    }],
    // ---- la radio
    [5, () => {
      v.a.getInventory().clearContent(); s.runCommandSilent('setblock ' + (X + 6) + ' ' + Y + ' ' + (Z + 6) + ' kubejs:quiet_set'); v.r = L.getBlock(X + 6, Y, Z + 6)
      mtUsaRadio(v.a, v.r); c.igual('radio sin fusible', mtRadio(s, mtU(v.a)).estado, 'sin_fusible'); v.a.setMainHandItem(Item.of('kubejs:fuse', 2)); mtUsaRadio(v.a, v.r)
      c.igual('con fusible', mtRadio(s, mtU(v.a)).estado, 'lista'); c.igual('gasta uno', intConta(v.a, 'kubejs:fuse'), 1); limpio(v.a); v.a.kill()
    }],
    [2, () => { v.a = renace('BotAna') }],
    [6, () => { c.ok('despierta al lado de la radio', mtDist2(v.a, X + 6, Y, Z + 6) < 16, [v.a.getX(), v.a.getY(), v.a.getZ()].map(q => Math.round(q)).join(' ')); c.igual('se quema el fusible', mtRadio(s, mtU(v.a)).estado, 'sin_fusible'); intLeva(v.a, X, Y, Z); v.a.kill() }],
    [2, () => { v.a = renace('BotAna') }],
    [6, () => { c.ok('sin fusible no despierta en la radio', mtDist2(v.a, X + 6, Y, Z + 6) > 100 || String(v.a.level.getDimension()) != 'minecraft:overworld'); intLeva(v.a, X, Y, Z); limpio(v.a); mtRaiz(s).put('bultos', NBT.compoundTag()); v.a.removeAllEffects() }],
    // ---- agarre. 65: quien acaba de aparecer no recibe daño durante 60 ticks, cosa de Minecraft
    [65, () => { v.a.persistentData.remove('apoc_debil'); mtDebil(v.a); limpio(v.a); MT.azar = () => 0; v.z = [zombi(1, 0), zombi(0, 1), zombi(-1, 0)]; pega(v.a, 2, v.z[0]); c.ok('un zombi lo agarra', garra(v.a)); c.igual('agarrar no quita vida', v.a.getHealth(), v.a.getMaxHealth()); pega(v.a, 2, v.z[1]); pega(v.a, 0.5, v.z[2]); c.igual('A3: dos como maximo', MT.garras[mtU(v.a)].z.length, 2); pega(v.b, 0.5, v.z[0]); c.ok('A4: un zombi no agarra a dos', !garra(v.b)); MT.azar = () => 1 }],
    [2, () => { c.ok('el agarre dura y no lo deja caminar', garra(v.a) && Number(v.a.getAttributeValue('minecraft:generic.movement_speed')) < 0.001, Number(v.a.getAttributeValue('minecraft:generic.movement_speed'))); v.z.slice(0, 2).forEach(z => z.kill()) }],
    [3, () => { c.ok('A1: si matan al zombi queda libre', !garra(v.a)); c.ok('y vuelve a caminar', Number(v.a.getAttributeValue('minecraft:generic.movement_speed')) > 0.05, Number(v.a.getAttributeValue('minecraft:generic.movement_speed'))); MT.azar = () => 0; delete MT.prot[mtU(v.a)]; c.ok('A5: descanso sin otro agarre', !mtPuede(v.a, v.z[2])); limpio(v.a); pega(v.a, 2, v.z[2]); MT.azar = () => 1; c.ok('otro agarre', garra(v.a)) }]
  ]).concat([[3, () => { c.ok('sigue agarrado hasta forcejear', garra(v.a)) }]]).concat(mtiVeces(13, () => [3, () => mtTecla(v.a, 'toque', true)])).concat([
    [3, () => { c.ok('forcejear 12 veces lo suelta', !garra(v.a)); c.ok('sin daño', Number(v.a.getHealth()) >= Number(v.a.getMaxHealth()) - 0.6, v.a.getHealth()); limpio(v.a); MT.azar = () => 0; pega(v.a, 2, v.z[2]); MT.azar = () => 1 }],
    [30, () => { c.ok('sin forcejear, a mitad de camino sigue agarrado', garra(v.a)) }],
    [40, () => { c.ok('si no se suelta, termina igual', !garra(v.a)); c.ok('y lo muerde', Number(v.a.getHealth()) < Number(v.a.getMaxHealth()) - 1, v.a.getHealth()); c.ok('la velocidad vuelve', Number(v.a.getAttributeValue('minecraft:generic.movement_speed')) > 0.05, v.a.getAttributeValue('minecraft:generic.movement_speed')); limpio(v.a); limpio(v.b); v.z[2].discard(); intLeva(v.b, X + 2, Y, Z) }],
    // ---- caen todos, directa y definitiva
    [5, () => { pega(v.a, 500) }],
    [5, () => { c.ok('cae el primero', caido(v.a)); pega(v.b, 500) }],
    [5, () => { c.ok('C5: al caer el ultimo mueren todos', !v.a.isAlive() && !v.b.isAlive()); v.a = renace('BotAna'); v.b = renace('BotBeto') }],
    [6, () => { [v.a, v.b].forEach(p => { limpio(p); intLeva(p, X, Y, Z) }); v.a.attack(L.damageSources().fellOutOfWorld(), 9999) }],
    [2, () => { c.ok('C7: el vacio mata en el acto', !v.a.isAlive() && !caido(v.a)); v.a = renace('BotAna') }],
    [6, () => { intLeva(v.a, X, Y, Z); limpio(v.a); v.a.setGameMode('creative'); v.a.attack(L.damageSources().fellOutOfWorld(), 9999) }],
    [2, () => { c.ok('C11: en creativo no cae', !caido(v.a)); if (!v.a.isAlive()) v.a = renace('BotAna'); v.a.setGameMode('survival') }],
    [65, () => { limpio(v.a); intLeva(v.a, X, Y, Z); pega(v.a, 500) }],
    [5, () => { v.k = Number(MT.caidos[mtU(v.a)] ? MT.caidos[mtU(v.a)].queda : -1); intSai(s, 'BotAna') }],
    [10, () => { v.a = intBot(s, 'BotAna') }],
    [5, () => { c.ok('salir caido no salva: vuelve caido con el mismo tiempo', caido(v.a) && Math.abs(MT.caidos[mtU(v.a)].queda - v.k) < 60, caido(v.a) ? MT.caidos[mtU(v.a)].queda + ' de ' + v.k : 'de pie') }],
    [5, () => {
      limpio(v.a); MT.azar = () => Math.random(); ['BotAna', 'BotBeto'].forEach(n => intSai(s, n)); mtRaiz(s).put('bultos', NBT.compoundTag()); mtRaiz(s).put('radios', NBT.compoundTag())
      L.setDayTime(v.dt); s.runCommandSilent('gamerule doMobSpawning true'); intPlataforma(s, X, Y, Z, 20); intLimpa(L, X, Y, Z, 40)
    }]
  ])
})
