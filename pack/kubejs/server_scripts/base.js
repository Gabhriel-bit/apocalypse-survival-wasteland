// priority: 18
// Vida en la base propia. La base es donde está la cama en la que renace el jugador, sola o con su grupo: no hay bloque nuevo ni que marcarla.
// Quien ya vive en Larkin se puede mudar si hay una cama libre bajo techo. Come una comida por día de cualquier cofre o barril cercano, y a cambio deja algo de su oficio.
// Nadie muere de hambre: avisa y al tercer día vuelve a Larkin. Si no hay nadie en casa, el día no cuenta: irse a la ruta no castiga.
// Más gente llama más: de noche, con dos o más, vienen de 1 a 3 muertos de más. Ese es el tope, y en noche de horda no se suma nada.
global.BASE = { TOPE: 6, MAX_NOCHE: 3, R: 10, d: null,
  OFICIO: { ruth: [['legendarysurvivaloverhaul:bandage', 1]], marisol: [['minecraft:leather', 1], ['minecraft:string', 2]], pete: [['minecraft:cobblestone', 16], ['minecraft:gravel', 8]] },
  CON: { ruth: 'caleb' } }
var BS = global.BASE, BA = 'apocalypse.side.base.'
function bsDatos(s) { if (!BS.d) { try { BS.d = JSON.parse(String(s.persistentData.getString('apoc_base')) || '{}') } catch (e) { BS.d = {} } } return BS.d }
function bsGuarda(s) { s.persistentData.putString('apoc_base', JSON.stringify(BS.d)) }
function bsClave(p) { return (typeof hwGrupo == 'function' && hwGrupo(p)) || String(p.uuid) }
// { k, x, y, z } de la base de este jugador, o null si no tiene cama en el mundo
BS.de = p => { var r = p.getRespawnPosition(); return r == null || String(p.getRespawnDimension().location()) != 'minecraft:overworld' ? null : { k: bsClave(p), x: Number(r.getX()), y: Number(r.getY()), z: Number(r.getZ()) } }
BS.gente = (s, k) => PS.orden.filter(id => { var q = PS.dato(s, id); return !q.m && (q.base == k || q.va_base == k) })
// los pies de una cama, según hacia dónde mira. Por nombre: en un servidor los métodos de Direction no se ven desde KubeJS
BS.PIES = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] }
// camas bajo techo cerca, sin contar las de los jugadores
BS.camas = (s, b) => {
  var lv = s.overworld(), n = 0, x, y, z, p, t, f, suya = {}
  s.players.forEach(p => { var r = BS.de(p); if (r) suya[r.x + ',' + r.y + ',' + r.z] = 1 })
  for (x = -BS.R; x <= BS.R; x++) for (z = -BS.R; z <= BS.R; z++) for (y = -4; y <= 4; y++) {
    p = new PS_Pos(b.x + x, b.y + y, b.z + z); t = lv.getBlockState(p); if (!(t.getBlock() instanceof PS_Cama) || String(t.getValue(PS_Cama.PART)) != 'head' || lv.canSeeSky(p)) continue
    f = BS.PIES[String(t.getValue(PS_Cama.FACING))]; if (suya[(b.x + x) + ',' + (b.y + y) + ',' + (b.z + z)] || suya[(b.x + x - f[0]) + ',' + (b.y + y) + ',' + (b.z + z - f[1])]) continue
    n++
  }
  return n
}
BS.caben = (s, b, id) => { var g = BS.gente(s, b.k).length, n = BS.CON[id] && !PS.dato(s, BS.CON[id]).m ? 2 : 1; return g + n > BS.TOPE ? 'full' : BS.camas(s, b) < g + n ? 'nobeds' : '' }
// una comida de un cofre o barril del pack cerca de donde vive
BS.come = (s, c) => {
  var lv = s.overworld(), x, y, z, id, inv, i, it
  for (x = -BS.R; x <= BS.R; x++) for (z = -BS.R; z <= BS.R; z++) for (y = -4; y <= 4; y++) {
    id = String(lv.getBlockState(new PS_Pos(c[0] + x, c[1] + y, c[2] + z)).getBlock().getId()); if (!/chest|barrel|crate|fridge|shulker/.test(id) || /lootr|radiotowers/.test(id)) continue
    inv = lv.getBlock(c[0] + x, c[1] + y, c[2] + z).getInventory(); if (!inv) continue
    for (i = 0; i < inv.getSlots(); i++) { it = inv.getStackInSlot(i); if (!it.isEmpty() && it.isEdible()) { inv.extractItem(i, 1, false); return true } }
  }
  return false
}
BS.vuelve = (s, id) => { [id, BS.CON[id]].forEach(k => { if (!k || PS.dato(s, k).m) return; var q = PS.dato(s, k); delete q.base; delete q.va_base; delete q.sigue; delete q.hambre; delete q.comio; SC.muda(s, k, null, true) }); PS.sucio = true }
Object.keys(BS.OFICIO).forEach(id => { SC.alHablar(id, (s, p, agachado) => {
  var q = PS.dato(s, id), b = BS.de(p), k = bsClave(p), no, o, pend = EN.preg && EN.preg[String(p.uuid)] && EN.preg[String(p.uuid)].id == 'base_' + id
  if (q.base == k && q.trae > 0 && !agachado && !pend) { BS.OFICIO[id].forEach(t => { p.give(Item.of(t[0], t[1] * q.trae)) }); q.trae = 0; PS.sucio = true; PS.dice(s, p, id, [BA + 'gives_' + id + '_1']); return true }
  if (!q.hogar || q.sigue || !(agachado || pend)) return false
  if (q.base) { if (q.base != k) return false; o = EN.pregunta(p, 'base_' + id, BA + 'back_ask', BA + 'back', BA + 'stay', agachado); if (o === 0) { PS.dice(s, p, id, [BA + 'back_' + id + '_1']); PS.quita(s, id); BS.vuelve(s, id) } return true }
  no = b ? BS.caben(s, b, id) : 'nobeds'
  if (no) { PS.dice(s, p, id, [BA + no]); return true }
  o = EN.pregunta(p, 'base_' + id, BA + 'ask', BA + 'come', BA + 'not_now', agachado); if (o !== 0) return true
  // si estaba de visita, deja de estarlo: ahora viene a quedarse
  ;[id, BS.CON[id]].forEach(x => { if (x && !PS.dato(s, x).m) { var n = PS.dato(s, x); n.va_base = k; n.partio = PS.dia(s); ['visita', 'v_dia', 'v_de', 'v_dio', 'sale'].forEach(c => { delete n[c] }); PS.sigue(s, x, p) } })
  PS.dice(s, p, id, [BA + 'go_' + id + '_1']); return true
}) })
SC.tick.base = (s, n) => {
  if (n % 40 != 3) return
  var dia = PS.dia(s), h = PS.hora(s), lv = s.overworld(), hecho = {}
  PS.orden.forEach(id => {
    var q = PS.dato(s, id), v = PS.vivos[id], p, b, c, d, l
    if (q.m) return
    if (q.espera_casa) { l = global.histLugar(s, 'parada'); if (l && psCargado(lv, l.x, l.z)) SC.muda(s, id, null, true); return }
    if (q.va_base) {
      if (dia > q.partio + 2) { PS.quita(s, id); BS.vuelve(s, id); return }        // tres días esperando: vuelve
      p = s.players.filter(o => String(o.uuid) == q.sigue)[0]; b = p ? BS.de(p) : null; if (!v || !b || Math.sqrt(Math.pow(Number(v.e.x) - b.x, 2) + Math.pow(Number(v.e.z) - b.z, 2)) > 9) return
      c = PS.piso(lv, b.x, b.z, 8, true, b.y) || b; PS.vive(s, id, c.x, c.y, c.z); q.base = q.va_base; q.pueblo = 'base'; q.comio = dia; q.trae = 0; delete q.va_base; PS.sucio = true
      if (BS.OFICIO[id]) PS.dice(s, p, id, [BA + 'in_' + id + '_1']); return
    }
    if (!q.base || !v || q.comio === dia || h < 1000 || h > 11500) return
    p = psCerca(s, q.hogar[0], q.hogar[2], 64); if (!p) return
    q.comio = dia; PS.sucio = true
    if (BS.come(s, q.hogar)) { q.hambre = 0; if (BS.OFICIO[id]) q.trae = Math.min(3, (q.trae || 0) + 1); return }
    q.hambre = (q.hambre || 0) + 1
    if (!BS.OFICIO[id]) return                                                      // Caleb come con su madre: decide ella
    PS.dice(s, p, id, [BA + (q.hambre >= 3 ? 'leaves' : 'hungry')]); if (q.hambre >= 3) { PS.quita(s, id); if (BS.CON[id]) PS.quita(s, BS.CON[id]); BS.vuelve(s, id) }
  })
  // la noche: más gente, más ruido y más luz
  if (h < 14500 || h > 21000 || PS.horda(s)) return
  s.players.forEach(p => {
    var b = BS.de(p), g, t = bsDatos(s), i, a, x, z, y, e; if (!b || hecho[b.k] || String(p.level.dimension) != 'minecraft:overworld' || SC.dist(p, b) > 48) return
    hecho[b.k] = 1; if (t[b.k] === dia) return
    g = BS.gente(s, b.k).length; t[b.k] = dia; bsGuarda(s)
    for (i = 0; i < BS.noche(g); i++) { a = Math.random() * 6.283185; x = Math.floor(b.x + Math.cos(a) * 44); z = Math.floor(b.z + Math.sin(a) * 44); if (!psCargado(lv, x, z) || psCerca(s, x, z, 24)) continue; y = Number(lv.getHeight(PS_Alto.MOTION_BLOCKING_NO_LEAVES, x, z)); if (!psPiso(lv, x, y, z)) continue; e = lv.createEntity('minecraft:zombie'); e.setPos(x + 0.5, y, z + 0.5); e.persistentData.putBoolean('apoc_base', true); e.spawn(); e.getNavigation().moveTo(b.x, b.y, b.z, 0.9) }
  })
}
BS.noche = g => g < 2 ? 0 : Math.min(BS.MAX_NOCHE, Math.floor(g / 2))
ServerEvents.loaded(event => { BS.d = null })
