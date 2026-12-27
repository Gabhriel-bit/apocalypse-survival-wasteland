// priority: 20
// C1 · On the Roof. Alguien arriba de un auto y tres muertos alrededor. Versiones: Marisol, Pete, y el techo vacío con una nota.
// Salidas: llega caminando a Larkin / sigue por su cuenta con comida y llega en dos días / sigue sin comida y no se sabe más / salta y puede morir / nadie se acercó.
var RF = 'apocalypse.side.roof.'
;[['marisol', 'Marisol Vega', ['minecraft:paper', 'apocalypse.side.marisol.item'], ['anota', 'mano_en_cadera', 'idle']], ['pete', 'Pete Gorman', ['minecraft:wooden_shovel', 'apocalypse.side.pete.item'], ['work', 'mano_en_cadera', 'brazos_cruzados']]].forEach(q => {
  PS.persona({ id: q[0], nombre: q[1], lugar: [], radio: 9, tarea: q[3], deja: q[2], dice: [{ t: ['apocalypse.side.' + q[0] + '.a1'] }, { t: ['apocalypse.side.' + q[0] + '.a2'] }] })
  SC.alHablar(q[0], (s, p, agachado) => rfHabla(s, p, q[0], agachado))
})
function rfMuertos(s, a) { var l = s.overworld().getEntitiesWithin(new PS_AABB(a.x - 16, a.y - 8, a.z - 16, a.x + 17, a.y + 9, a.z + 17)), n = 0, i; for (i = 0; i < l.size(); i++) if (psEnemigo(l.get(i))) n++; return n }
function rfOyen(s, a, id, k) { s.players.forEach(p => { if (SC.dist(p, a) < 60) PS.dice(s, p, id, [RF + k + '_' + id + '_1']) }) }
// lo más alto del auto donde caben los pies. El bloque del centro da el choque de todo el modelo: se mira, columna por columna, qué parte queda debajo de quien se para en el medio
function rfTecho(lv, a) {
  var m = [a.x, a.y + 1, a.z], p = new PS_Pos(a.x, a.y, a.z), l = lv.getBlockState(p).getCollisionShape(lv, p).toAabbs(), alto = 0
  ;[[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(q => {
    var t = 0, i, b; for (i = 0; i < l.size(); i++) { b = l.get(i); if (b.minX < q[0] + 0.75 && b.maxX > q[0] + 0.25 && b.minZ < q[1] + 0.75 && b.maxZ > q[1] + 0.25) t = Math.max(t, Number(b.maxY)) }
    if (t > alto + 0.01) { alto = t; m = [a.x + q[0], a.y + t, a.z + q[1]] }
  })
  return m
}
EN.suma({
  id: 'roof', dias: [1, 9999], versiones: [{ id: 'marisol', quien: 'marisol' }, { id: 'pete', quien: 'pete' }, { id: 'nota' }],
  empieza: (s, a) => {
    var lv = s.overworld(), p = new PS_Pos(a.x, a.y, a.z), b, i, e, q, g
    s.runCommandSilent('execute in minecraft:overworld run setblock ' + a.x + ' ' + a.y + ' ' + a.z + ' doomsday_decoration:' + (a.v.id == 'pete' ? 'discardgreypickuptruck' : 'discardbluepickuptruck') + ' keep')
    b = lv.getBlockState(p); if (b.isAir()) return false
    q = rfTecho(lv, a); a.tx = q[0]; a.alto = q[1]; a.tz = q[2]
    if (!a.v.quien) {
      e = lv.createEntity('minecraft:item'); e.setPos(a.tx + 0.5, a.alto + 0.2, a.tz + 0.5); e.setItem(rfNota()); e.setNoGravity(true); e.setMotion(0, 0, 0); e.setUnlimitedLifetime(); e.spawn()
      s.runCommandSilent('execute in minecraft:overworld run setblock ' + (a.x + 2) + ' ' + a.y + ' ' + a.z + ' minecraft:barrel[facing=up]{Items:[{Slot:3b,id:"minecraft:cooked_beef",Count:3b},{Slot:11b,id:"minecraft:baked_potato",Count:5b},{Slot:14b,id:"minecraft:string",Count:4b}]} keep'); return true
    }
    q = PS.dato(s, a.v.quien); q.c = [a.tx, Math.floor(a.alto + 0.01), a.tz]; q.l = 'ruta'; q.quieta = 'hide'; q.alto = a.alto
    e = psNace(s, PS.gente[a.v.quien], a.tx + 0.5, a.alto, a.tz + 0.5).e
    for (i = 0; i < 3; i++) { g = lv.createEntity('minecraft:zombie'); g.setPos(a.x + 0.5 + Math.cos(i * 2.094) * 3, a.y, a.z + 0.5 + Math.sin(i * 2.094) * 3); g.persistentData.putBoolean('apoc_enc', true); g.spawn(); g.setTarget(e) }
    return true
  },
  sigue: (s, a) => {
    var ya = Number(s.getTickCount()), q, v, p, id = a.v.quien; if (!id) return ya - a.t0 > 1200 ? 'fin' : ''
    q = PS.dato(s, id); v = PS.vivos[id]; if (q.m) return 'fin'
    if (a.fase == 0) {
      p = psCerca(s, a.x, a.z, 40); if (p && !a.grito) { a.grito = ya; rfOyen(s, a, id, 'shout') }
      if (rfMuertos(s, a) == 0) a.fase = 1
      else if (a.grito && ya - a.grito > 4800) { rfOyen(s, a, id, 'late'); a.fase = 1; a.salto = true }      // cuatro minutos con alguien cerca que no hace nada
      if (a.fase == 1) { delete q.quieta; delete q.alto; a.baja = ya; if (v) { v.e.setInvulnerable(false); v.e.setNoAi(false); a.pie = psPisoEn(s.overworld(), a.x + 2, a.y, a.z); v.meta = a.pie || { x: a.x + 2, y: a.y, z: a.z }; v.hasta = ya + 600; v.tarea = 'idle' } q.c = [a.x + 2, a.y, a.z]; q.libre = 1; PS.sucio = true; if (!a.salto) rfOyen(s, a, id, 'thanks') }
      return ''
    }
    // si a los cuatro segundos no encontró por dónde bajar, baja igual
    if (a.baja && ya - a.baja > 80) { if (v && a.pie && Number(v.e.y) > a.y + 0.6) v.e.setPos(a.pie.x + 0.5, a.pie.y, a.pie.z + 0.5); a.baja = 0 }
    return q.decidio ? 'fin' : ''          // aunque venga caminando contigo: si lo dejas esperando, los demás encuentros siguen
  },
  termina: (s, a) => { var id = a.v.quien, q; if (!id) return; q = PS.dato(s, id); if (q.m || q.sigue || q.hogar || q.viene) return; delete q.quieta; delete q.alto; delete q.libre; delete q.c; PS.quita(s, id); PS.sucio = true }       // nadie ayudó: se fue por su cuenta
})
// el paquete es el de Create: se abre con clic derecho y trae la dirección escrita
function rfPaquete() { return Item.of('create:cardboard_package_10x8').withNBT({ Address: '9 Mill Street', Items: { Size: 9, Items: [{ Slot: 0, id: 'minecraft:leather', Count: 5 }, { Slot: 1, id: 'legendarysurvivaloverhaul:bandage', Count: 1 }] } }).withName(Text.translate(RF + 'gift_marisol')) }
function rfNota() { return Item.of('minecraft:paper').withNBT({ historia: RF + 'note' }).withName(Text.translate(RF + 'note.title')) }
function rfHabla(s, p, id, agachado) {
  var q = PS.dato(s, id), o, inv, i, it
  if (!q.libre || q.hogar || q.sigue) return false
  o = EN.pregunta(p, 'roof_' + id, RF + 'ask', RF + 'walk', RF + 'food', agachado); if (o === null) return true
  delete q.libre; q.decidio = o + 1
  PS.dice(s, p, id, [RF + 'bye_' + id + '_1'])
  p.give(id == 'pete' ? Item.of('immersiveengineering:lantern', 2) : rfPaquete())
  if (o == 0) { PS.sigue(s, id, p); return true }
  inv = p.getInventory(); for (i = 0; i < inv.getContainerSize(); i++) { it = inv.getItem(i); if (it.isEdible() && !it.isEmpty()) { it.shrink(1); q.viene = PS.dia(s) + 2; break } }
  if (!q.viene) { PS.dice(s, p, id, [RF + 'no_food']); q.viene = -1 }
  q.se_va = 1; PS.sucio = true; return true
}
// el camino a Larkin, y los que vienen solos
SC.tick.techo = (s, n) => {
  if (n % 20 != 3) return
  var l = global.histLugar(s, 'parada'), dia = PS.dia(s)
  ;['marisol', 'pete'].forEach(id => {
    var q = PS.dato(s, id), v = PS.vivos[id]
    if (q.m) return
    // el servidor se reinició a mitad del encuentro: se fue sola, y puede volver a pasar
    if ((q.quieta || q.libre) && !(EN.a && EN.a.v.quien == id)) { delete q.quieta; delete q.libre; delete q.alto; delete q.c; PS.quita(s, id); PS.sucio = true; delete enDatos(s).v['roof:' + id]; enGuarda(s); return }
    if (q.sigue && !q.hogar && v && l && Math.sqrt(Math.pow(Number(v.e.x) - l.x, 2) + Math.pow(Number(v.e.z) - l.z, 2)) < 30) { var ok = SC.muda(s, id, v.e); if (!ok) { delete q.sigue; q.se_va = 1; q.viene = -1 } s.players.forEach(p => { if (SC.dist(p, l) < 60) PS.dice(s, p, id, [ok ? RF + 'there_' + id + '_1' : RF + 'full']) }) }
    if (q.se_va && (!v || !psCerca(s, v.e.x, v.e.z, 26))) { delete q.se_va; delete q.c; PS.quita(s, id); PS.sucio = true }
    if (q.viene > 0 && dia >= q.viene && l && !q.hogar && SC.vecinos(s) < SC.LARKIN && psCargado(s.overworld(), l.x, l.z) && !psCerca(s, l.x, l.z, 14)) { delete q.viene; SC.muda(s, id, null) }
  })
}
