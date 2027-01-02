// Apocalypse Survival - defensa de base: los zombies gastan las piezas, el jugador las revisa y las repara. Tabla: startup_scripts/defensa.js
//
// - Cada medio segundo, cada zombie con objetivo mira qué tiene delante. Si es una pieza de la tabla, la golpea; si pisa alambre, se lastima y lo gasta.
// - Solo se guarda lo golpeado (persistentData.apoc_defensa: "dimensión,x,y,z" -> "id original|aguante que queda"). Sin estados ni entidades por bloque.
// - Mano vacía: cuánto queda y con qué se repara. Con el material: repara y levanta las filas caídas.
// Dentro de funciones es var, declarada arriba (Rhino).

const DEF_PASO = 10, DEF_TOPE = 120, DEF_RADIO = 32
const DEF_Pos = Java.loadClass('net.minecraft.core.BlockPos'), DEF_Mano = Java.loadClass('net.minecraft.world.InteractionHand'), DEF_Evento = Java.loadClass('net.minecraft.world.level.gameevent.GameEvent')
const DEF_Clip = Java.loadClass('net.minecraft.world.level.ClipContext'), DEF_ClipB = Java.loadClass('net.minecraft.world.level.ClipContext$Block'), DEF_ClipF = Java.loadClass('net.minecraft.world.level.ClipContext$Fluid'), DEF_V = Java.loadClass('net.minecraft.world.phys.Vec3')
const DEF_DIR = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }
global.DEF_CONTA = { pasadas: 0, mobs: 0, golpes: 0, lejos: 0, ms: 0 }
var defVuelta = 0, defTocadas = {}, defLejos = []      // de la pasada: piezas ya golpeadas y mobs que no llegaron a nada

// ---------- cálculo puro (testes/unit/defensa.test.js)
function defForma(P, h) { var i; for (i = 0; i < P.f.length; i++) if (h > P.f[i][0]) return i; return -1 }
// grieta de 0 a 9 dentro de la forma actual
function defGrieta(P, h) {
  var i = defForma(P, h), arriba, abajo
  if (i < 0) return -1
  arriba = i == 0 ? P.t : P.f[i - 1][0]; abajo = P.f[i][0]
  return Math.max(-1, Math.min(9, Math.floor((1 - (h - abajo) / (arriba - abajo)) * 10) - 1))
}
function defLee(s, id) {   // lo guardado vale solo si el bloque sigue siendo una forma de esa pieza
  var c = String(s || '').split('|'), T = global.DEFENSA.PIEZA, P = T[c[0]]
  if (c.length == 2 && P && (P.f.some(f => f[1] == id) || id == c[0] + '_open')) return { o: c[0], P: P, h: parseFloat(c[1]) }
  return T[id] ? { o: id, P: T[id], h: T[id].t } : null
}
// columnas que un mob puede tocar yendo hacia (dx, dz): derecho, y si va en diagonal, cada eje
function defDelante(x, z, dx, dz) {
  var d = Math.sqrt(dx * dx + dz * dz), l
  if (d < 0.5) return []
  dx /= d; dz /= d
  l = [[x + dx * 0.85, z + dz * 0.85]]
  if (Math.abs(dx) > 0.35) l.push([x + (dx > 0 ? 0.8 : -0.8), z])
  if (Math.abs(dz) > 0.35) l.push([x, z + (dz > 0 ? 0.8 : -0.8)])
  return l
}
// de lejos: el camino termina en el bloque pegado al muro, y a veces el mob frena en el borde, a 1,0 del muro. Llega a 1,05, pero solo a un bloque vecino del suyo
function defDelanteLejos(x, z, dx, dz) {
  var d = Math.sqrt(dx * dx + dz * dz), l = [], i, c
  if (d < 0.5) return l
  dx /= d; dz /= d
  c = [[x + dx * 1.05, z + dz * 1.05]]
  if (Math.abs(dx) > 0.35) c.push([x + (dx > 0 ? 1.05 : -1.05), z])
  if (Math.abs(dz) > 0.35) c.push([x, z + (dz > 0 ? 1.05 : -1.05)])
  for (i = 0; i < c.length; i++) if (Math.abs(Math.floor(c[i][0]) - Math.floor(x)) <= 1 && Math.abs(Math.floor(c[i][1]) - Math.floor(z)) <= 1) l.push(c[i])
  return l
}

// ---------- mundo
function defGuarda(server) {
  var pd = server.persistentData
  if (!pd.contains('apoc_defensa')) pd.put('apoc_defensa', {})
  return pd.getCompound('apoc_defensa')
}
function defClave(b) { return String(b.dimension) + ',' + b.x + ',' + b.y + ',' + b.z }
// el bloque de la pieza; las celdas de choque de Doomsday Decoration (Hesco, bolsa larga) llevan a su dueño
function defBloque(level, x, y, z) {
  var b = level.getBlock(x, y, z), it, p
  if (String(b.id) != 'doomsday_decoration:vehicle_collision') return b
  if (!b.entity) return null
  it = b.entity.getOwners().iterator()
  if (!it.hasNext()) return null
  p = it.next()
  return level.getBlock(p.getX(), p.getY(), p.getZ())
}
function defMarca(b, etapa) { b.level.destroyBlockProgress(-1 - (Math.abs(b.x * 31 + b.y * 1009 + b.z * 7919) % 1000000), new DEF_Pos(b.x, b.y, b.z), etapa) }
function defSuena(b, id, vol, tono) { b.level.getServer().runCommandSilent('execute in ' + b.dimension + ' run playsound ' + id + ' block @a ' + b.x + ' ' + b.y + ' ' + b.z + ' ' + vol + ' ' + tono) }

// n > 0 gasta, n < 0 repara. Devuelve lo que queda, o null si no es una pieza
function defCambia(server, b, n, mob) {
  var g = defGuarda(server), k = defClave(b), id = String(b.id), d = defLee(g.getString(k), id), h, i, nova, cara
  if (!d) return null
  h = Math.min(d.P.t, d.h - n); i = defForma(d.P, h)
  if (i < 0) {
    g.remove(k); defTrancas(server).remove(k); defMarca(b, -1); defSuena(b, global.DEFENSA.SONIDO[d.P.son][1], 1, 0.8)
    b.set('minecraft:air')
  } else {
    nova = d.P.f[i][1]
    if (nova != id && !id.endsWith('_open')) {
      cara = b.properties.facing
      defMarca(b, -1); defSuena(b, global.DEFENSA.SONIDO[d.P.son][1], 1, n > 0 ? 0.8 : 1.2)
      b.set(nova, cara ? { facing: String(cara) } : {})
    } else defMarca(b, defGrieta(d.P, h))
    if (h >= d.P.t && nova == d.o) g.remove(k); else g.putString(k, d.o + '|' + h.toFixed(2))
  }
  if (mob && (i < 0 || nova != id)) mob.gameEvent(DEF_Evento.BLOCK_DESTROY)      // se cae una fila: lo oye el resto
  return Math.max(0, h)
}
global.defensaCambia = defCambia

function defMob(server, level, e) {
  var x = e.getX(), y = Math.floor(e.getY() + 0.1), z = e.getZ(), T = global.DEFENSA.PIEZA, b = level.getBlock(Math.floor(x), y, Math.floor(z)), P = T[String(b.id)], t
  if (P && P.pua !== undefined) {
    if (P.pua && global.DEF_CONTA.pasadas % 2 == 0) e.attack(P.pua)
    defCambia(server, b, 0.25, e)
    return
  }
  t = e.getTarget()
  if (!t || !t.isAlive()) return
  if (!defGolpea(server, level, e, defDelante(x, z, t.getX() - x, t.getZ() - z), y, false)) defLejos.push(e)
}
// golpea la primera pieza de esas columnas. De lejos, solo si nadie pegado la golpea en esta pasada (una horda no gasta más rápido) y si no hay otro bloque en medio
function defGolpea(server, level, e, c, y, lejos) {
  var T = global.DEFENSA.PIEZA, i, j, q, k
  for (i = 0; i < c.length; i++) for (j = 0; j < 2; j++) {
    q = defBloque(level, Math.floor(c[i][0]), y + j, Math.floor(c[i][1]))
    if (!q || !T[String(q.id)] || T[String(q.id)].pua !== undefined) continue
    k = defClave(q)
    if (lejos && (defTocadas[k] || !defLibre(level, e, c[i][0], y + j + 0.5, c[i][1], k))) continue
    if (!lejos) defTocadas[k] = true
    defCambia(server, q, e.getMaxHealth() >= 80 ? 2 : 0.5, e)
    global.DEF_CONTA.golpes++; if (lejos) global.DEF_CONTA.lejos++
    if (Math.random() < 0.5) { e.swing(DEF_Mano.MAIN_HAND); defSuena(q, global.DEFENSA.SONIDO[T[String(q.id)] ? T[String(q.id)].son : 'arena'][0], 0.6, 0.8) }
    return true
  }
  return false
}
// nada entre el mob y ese punto, salvo la propia pieza (clave k)
function defLibre(level, e, x, y, z, k) {
  var h = level.clip(new DEF_Clip(new DEF_V(e.getX(), Math.max(e.getY() + 0.25, y), e.getZ()), new DEF_V(x, y, z), DEF_ClipB.COLLIDER, DEF_ClipF.NONE, e)), p, q
  if (String(h.getType()) != 'BLOCK') return true
  p = h.getBlockPos(); q = defBloque(level, p.getX(), p.getY(), p.getZ())
  return !!q && defClave(q) == k
}

function defPasada(server) {
  var vistos = {}, l = [], ps = server.getPlayers(), i, j, e, lista, p, n, t0 = Date.now()
  for (i = 0; i < ps.size(); i++) {
    p = ps.get(i)
    if (p.isSpectator()) continue
    lista = p.level.getEntitiesWithin(p.getBoundingBox().inflate(DEF_RADIO, 12, DEF_RADIO))
    for (j = 0; j < lista.size(); j++) {
      e = lista.get(j)
      if (!e.isMonster() || !e.isAlive() || vistos[e.getId()] || !e.getTarget) continue
      vistos[e.getId()] = 1; l.push(e)
    }
  }
  n = Math.min(l.length, DEF_TOPE); defTocadas = {}; defLejos = []
  for (i = 0; i < n; i++) { e = l[(defVuelta + i) % l.length]; defMob(server, e.level, e) }
  for (i = 0; i < defLejos.length; i++) {
    e = defLejos[i]; p = e.getTarget()
    defGolpea(server, e.level, e, defDelanteLejos(e.getX(), e.getZ(), p.getX() - e.getX(), p.getZ() - e.getZ()), Math.floor(e.getY() + 0.1), true)
  }
  defVuelta = l.length > DEF_TOPE ? (defVuelta + DEF_TOPE) % l.length : 0
  global.DEF_CONTA.pasadas++; global.DEF_CONTA.mobs += n; global.DEF_CONTA.ms += Date.now() - t0
}
ServerEvents.tick(event => { if (event.server.getTickCount() % DEF_PASO == 3) try { defPasada(event.server) } catch (err) { if (global.DEF_CONTA.pasadas % 200 == 0) console.error('[defensa] ' + err) } })

// ---------- el jugador
function defHist(p, nombre) { if (global.histEvento) global.histEvento(p, nombre, 1) }      // misiones: historia-juego
function defAviso(p, clave, args) { p.displayClientMessage(args ? Text.translate('apocalypse.defense.' + clave, args) : Text.translate('apocalypse.defense.' + clave), true) }
function defNombre(id) { return Text.translate(id.startsWith('#') ? 'apocalypse.defense.planks' : String(Item.of(id).getDescriptionId())) }
function defSirve(item, r) { return r[0].startsWith('#') ? item.hasTag(r[0].substring(1)) : String(item.id) == r[0] }

BlockEvents.rightClicked(e => {
  var b, d, i, g, r, h
  if (String(e.hand) != 'MAIN_HAND' || e.player.isFake()) return
  b = defBloque(e.level, e.block.x, e.block.y, e.block.z)
  if (!b) return
  if (String(b.id).startsWith('apocalypse:door_bar') && e.item.isEmpty() && !e.player.shiftKeyDown) { defTranca(e, b); return e.cancel() }
  g = defGuarda(e.server); d = defLee(g.getString(defClave(b)), String(b.id))
  if (!d) return
  if (e.item.isEmpty()) {
    if (!e.player.shiftKeyDown && d.P.son == 'madera') return
    defAviso(e.player, 'state', [defNombre(d.o), String(Math.ceil(d.h / d.P.t * 100)), defNombre(d.P.r[0][0])])
    if (d.h < d.P.t) defMarca(b, defGrieta(d.P, d.h))
    return e.cancel()
  }
  if (d.h >= d.P.t) return                              // entera: el material se coloca como siempre
  for (i = 0; i < d.P.r.length; i++) {
    r = d.P.r[i]
    if (!defSirve(e.item, r)) continue
    h = defCambia(e.server, b, -r[1], null)
    if (!e.player.isCreative()) e.item.shrink(1)
    defSuena(b, d.P.son == 'arena' ? 'minecraft:block.sand.place' : d.P.son == 'madera' ? 'minecraft:block.wood.place' : 'minecraft:block.chain.place', 1, 0.9)
    defHist(e.player, 'defensa_repara')
    defAviso(e.player, 'repaired', [String(Math.ceil(h / d.P.t * 100))])
    return e.cancel()
  }
})
// levantar una pieza muy gastada no la devuelve: si no, romper y volver a poner sería reparar gratis
BlockEvents.broken(e => {
  var b = defBloque(e.level, e.block.x, e.block.y, e.block.z), id, g, d, i
  if (!b) return
  id = String(b.id)
  if (!global.DEFENSA.PIEZA[id] && id != 'apocalypse:door_bar_open') return
  g = defGuarda(e.server); d = defLee(g.getString(defClave(b)), id)
  g.remove(defClave(b)); defTrancas(e.server).remove(defClave(b)); defMarca(b, -1)
  if (!d || d.h >= d.P.t || e.player.isCreative()) return
  i = defForma(d.P, d.h)
  if (d.h - d.P.f[i][0] >= ((i == 0 ? d.P.t : d.P.f[i - 1][0]) - d.P.f[i][0]) / 2) return
  defSuena(b, global.DEFENSA.SONIDO[d.P.son][1], 1, 0.8); defAviso(e.player, 'ruined')
  b.set('minecraft:air')
  e.cancel()
})
BlockEvents.placed(e => { if (global.DEFENSA.PIEZA[String(e.block.id)]) defGuarda(e.server).remove(defClave(e.block)) })

// ---------- tranca: detrás de cada puerta hay, o no, un tirante puesto
function defTranca(e, b) {
  var abre = String(b.id) == 'apocalypse:door_bar', cara = String(b.properties.facing)
  b.set(abre ? 'apocalypse:door_bar_open' : 'apocalypse:door_bar', { facing: cara })
  defMarca(b, -1); defAnota(e.server, defClave(b), null, !abre)
  defSuena(b, 'minecraft:block.wooden_trapdoor.' + (abre ? 'open' : 'close'), 0.7, 0.7)
  defAviso(e.player, abre ? 'unbarred' : 'barred')
}
function defTrancada(level, x, y, z) {   // (x, y, z): la mitad de abajo de la puerta
  var c, b
  for (c in DEF_DIR) { b = level.getBlock(x + DEF_DIR[c][0], y, z + DEF_DIR[c][1]); if (String(b.id) == 'apocalypse:door_bar' && String(b.properties.facing) == c) return true }
  return false
}
function defFirme(b) { return b.blockState.canOcclude() && !defEsPuerta(b) }
function defEsPuerta(b) { return b.hasTag('minecraft:doors') }
BlockEvents.rightClicked(e => {
  if (!defEsPuerta(e.block)) return
  if (!defTrancada(e.level, e.block.x, e.block.y - (String(e.block.properties.half) == 'upper' ? 1 : 0), e.block.z)) return
  if (String(e.item.id) == 'apocalypse:door_bar') return
  defSuena(e.block, 'minecraft:block.wooden_door.close', 0.6, 0.6)
  if (String(e.hand) == 'MAIN_HAND') defAviso(e.player, 'door_barred')
  e.cancel()
})
// va a la altura de la mitad de abajo de una puerta; en otro lado no tiene de qué agarrarse
BlockEvents.placed('apocalypse:door_bar', e => {
  var b = e.block, cara = String(b.properties.facing), d = DEF_DIR[cara], puerta = e.level.getBlock(b.x - d[0], b.y, b.z - d[1]), x = b.x, y = b.y, z = b.z, L = e.level, q
  if (!defEsPuerta(puerta)) { if (e.entity && e.entity.isPlayer()) defAviso(e.entity, 'needs_door'); return e.cancel() }
  // los ganchos van en la pared: a los dos lados tiene que haber un bloque firme, ni aire ni vidrio ni otra puerta
  if (!defFirme(L.getBlock(puerta.x + d[1], y, puerta.z + d[0])) || !defFirme(L.getBlock(puerta.x - d[1], y, puerta.z - d[0]))) { if (e.entity && e.entity.isPlayer()) defAviso(e.entity, 'needs_wall'); return e.cancel() }
  q = e.entity && e.entity.isPlayer() ? String(e.entity.getUuid()) : null
  if (String(puerta.properties.half) != 'upper') { if (q) defAnota(e.server, defClave(b), q, true); return }
  if (String(L.getBlock(x, y - 1, z).id) != 'minecraft:air') return e.cancel()
  e.server.scheduleInTicks(1, () => { L.getBlock(x, y, z).set('minecraft:air'); L.getBlock(x, y - 1, z).set('apocalypse:door_bar', { facing: cara }); if (q) defAnota(L.getServer(), defClave(L.getBlock(x, y - 1, z)), q, true) })
})

// quién puso cada tranca y desde cuándo está puesta: apoc_trancas, "dimensión,x,y,z" -> "uuid|hora" (-1: quitada)
function defTrancas(server) {
  var pd = server.persistentData
  if (!pd.contains('apoc_trancas')) pd.put('apoc_trancas', {})
  return pd.getCompound('apoc_trancas')
}
function defAnota(server, k, uuid, puesta) {
  var t = defTrancas(server), quien = uuid || String(t.getString(k)).split('|')[0]
  if (quien) t.putString(k, quien + '|' + (puesta ? Number(server.overworld().getDayTime()) : -1))
}
// toda la noche: puesta desde antes de las 13000 del día anterior
function defAguanto(desde, dia) { return desde >= 0 && desde <= dia * 24000 - 11000 }
function defAmanece(server, dia) {
  var t = defTrancas(server), l = [], it, i, c, d, L, b, ps, p, dados = {}
  for (it = t.getAllKeys().iterator(); it.hasNext();) l.push(String(it.next()))
  for (i = 0; i < l.length; i++) {
    c = l[i].split(','); d = String(t.getString(l[i])).split('|')
    L = server.getLevel(c[0])
    if (dados[d[0]] || !defAguanto(Number(d[1]), dia) || !L || !L.isLoaded(new DEF_Pos(Number(c[1]), Number(c[2]), Number(c[3])))) continue
    b = L.getBlock(Number(c[1]), Number(c[2]), Number(c[3]))
    if (String(b.id) != 'apocalypse:door_bar') { if (String(b.id) != 'apocalypse:door_bar_open') t.remove(l[i]); continue }
    for (ps = server.getPlayers().iterator(); ps.hasNext();) { p = ps.next(); if (String(p.getUuid()) == d[0]) { dados[d[0]] = 1; defHist(p, 'defensa_tranca') } }
  }
}
ServerEvents.tick(event => {
  var s = event.server, pd, dia
  if (s.getTickCount() % 100 != 51) return
  pd = s.persistentData; dia = Math.floor(Number(s.overworld().getDayTime()) / 24000)
  if (!pd.contains('apoc_trancas_dia')) { pd.putInt('apoc_trancas_dia', dia); return }
  if (dia == pd.getInt('apoc_trancas_dia')) return
  if (dia > pd.getInt('apoc_trancas_dia')) defAmanece(s, dia)
  pd.putInt('apoc_trancas_dia', dia)
})

// ---------- recetas
ServerEvents.recipes(event => {
  var DD = 'doomsday_decoration:', bolsa = DD + 'sandbag_5', tela = ['immersiveengineering:hemp_fabric', '#minecraft:wool'], tierra = ['minecraft:dirt', 'minecraft:coarse_dirt', 'minecraft:gravel', '#minecraft:sand'], R = 'apocalypse:defensa/'
  event.shapeless('4x ' + bolsa, [tela, tierra, tierra, tierra, tierra]).id(R + 'bolsa')
  event.shapeless(DD + 'sandbag_3', ['3x ' + bolsa]).id(R + 'bolsas_3')
  event.shaped(DD + 'sandbag_2', ['BB', 'BB'], { B: bolsa }).id(R + 'bolsas_1m')
  event.shaped(DD + 'sandbag_4', [' B ', 'B B', 'B B'], { B: bolsa }).id(R + 'bolsas_075')
  event.shaped(DD + 'sandbag', ['BBB', 'B B', 'B B'], { B: bolsa }).id(R + 'bolsas_2m')
  event.shaped(DD + 'hesco', ['RTR', 'EEE', 'RER'], { R: 'minecraft:iron_bars', T: tela, E: tierra }).id(R + 'hesco')
  event.shaped('2x ' + DD + 'wiremesh', ['P P', 'AAA', 'P P'], { P: 'minecraft:stick', A: ['createaddition:iron_wire', 'minecraft:iron_nugget'] }).id(R + 'caballo_de_frisa')
  event.shaped('2x ' + DD + 'wiremesh_2', ['AAA', 'R R'], { R: 'minecraft:iron_bars', A: 'createaddition:iron_wire' }).id(R + 'malla')
  event.shapeless(DD + 'wiremesh_3', [DD + 'wiremesh_2']).id(R + 'malla_baja')
  event.shapeless(DD + 'cornerwiremesh', [DD + 'wiremesh_2', DD + 'wiremesh_2']).id(R + 'malla_esquina')
  // desarmarlo devuelve hasta 4 tablones o 4 pepitas (3 y una de premio del oficio): cuesta eso, para que hacerlo y desarmarlo nunca dé ganancia
  event.shaped(DD + 'woodenpallets', ['NTN', 'T T', 'NTN'], { T: '#minecraft:planks', N: 'minecraft:iron_nugget' }).id(R + 'pale')
  event.shaped('apocalypse:door_bar', ['H H', 'TTT'], { H: 'minecraft:iron_ingot', T: '#minecraft:planks' }).id(R + 'tranca')
})
