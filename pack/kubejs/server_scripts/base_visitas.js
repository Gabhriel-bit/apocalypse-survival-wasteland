// priority: 17
// Lo que llega a la base propia: visitas de día y, si hay un buzón (doomsday_decoration:mailbox_1 o _2), notas de los vecinos. Nadie transmite por radio: los pedidos van por escrito.
// Una visita cada 3 días como mucho y una nota cada 4. Solo con alguien en casa. No atender ninguna no cuesta nada: la nota espera para siempre.
BS.V = { CADA: 3, NOTA: 4, DESDE: 2 }
var BV = BS.V
// quién escribe, qué falta y qué deja a la vista cuando se cumple. Cada pedido, una vez por base
BV.PED = [
  { id: 'cake', de: 'odell', si: { vivo: 'odell' }, pide: ['minecraft:cake', 1], da: [['minecraft:compass', 1], ['minecraft:honeycomb', 4]], deja: 'minecraft:cake' },
  { id: 'broth', de: 'ruth', pide: ['minecraft:mushroom_stew', 1], da: [['legendarysurvivaloverhaul:bandage', 3]] },
  { id: 'lamp', de: 'pete', pide: ['immersiveengineering:lantern', 1], da: [['minecraft:gravel', 32], ['minecraft:iron_ingot', 4]], deja: 'immersiveengineering:lantern' },
  { id: 'parcel', de: 'marisol', da: [['minecraft:leather', 3], ['minecraft:glass_bottle', 3], ['minecraft:sugar', 6]] }
]
function bvDe(s, k) { var t = bsDatos(s); return t['v:' + k] || (t['v:' + k] = { h: {} }) }
function bvVecino(s, id) { var q = PS.dato(s, id); return !q.m && !q.sigue && !q.visita && !q.base && !q.va_base && !q.quieta }
BV.quienes = s => PS.orden.filter(id => { var q = PS.dato(s, id); return bvVecino(s, id) && !q.herida && (id == 'dace' || (BS.OFICIO[id] && q.hogar && q.pueblo == 'larkin')) })
BV.pedidos = (s, k) => { var t = bvDe(s, k), c = hwCtxMundo(s); return BV.PED.filter(o => !t.h[o.id] && (PS.gente[o.de].historia ? global.HIST.cumple(c, o.si) && !!global.histSitio(s, o.de) : bvVecino(s, o.de) && !!PS.dato(s, o.de).hogar)) }
BV.buzon = (s, b) => {
  var lv = s.overworld(), x, y, z
  for (x = -20; x <= 20; x++) for (z = -20; z <= 20; z++) for (y = -4; y <= 6; y++) if (/^(doomsday_decoration:|apocalypse:searched_)mailbox_[12]$/.test(String(lv.getBlockState(new PS_Pos(b.x + x, b.y + y, b.z + z)).getBlock().getId()))) return [b.x + x, b.y + y, b.z + z]
  return null
}
function bvAfuera(s, b, r0, r1) {
  var lv = s.overworld(), i, a, r, x, z, q
  for (i = 0; i < 24; i++) { a = Math.random() * 6.283185; r = r0 + Math.random() * (r1 - r0); x = Math.floor(b.x + Math.cos(a) * r); z = Math.floor(b.z + Math.sin(a) * r); if (!psCargado(lv, x, z)) continue; q = PS.piso(lv, x, z, 0, false); if (q && lv.canSeeSky(new PS_Pos(q.x, q.y + 1, q.z)) && Math.abs(q.y - b.y) < 9) return [q.x, q.y, q.z] }
  return null
}
BV.llega = (s, p, b, id) => { var c = bvAfuera(s, b, 13, 20); if (!c) return false; var q = PS.dato(s, id); PS.quita(s, id); q.visita = c; q.v_dia = PS.dia(s); q.v_de = b.k; delete q.v_dio; q.l = 'visita'; q.c = c.slice(); PS.sucio = true; return true }
BV.vuelve = (s, id) => { var q = PS.dato(s, id); PS.quita(s, id); ['visita', 'v_dia', 'v_de', 'v_dio', 'sale', 'c', 'l'].forEach(k => { delete q[k] }); if (q.hogar) { q.c = q.hogar.slice(); q.l = 'hogar' } PS.sucio = true }
SC.tick.visitas = (s, n) => {
  if (n % 40 != 23) return
  var dia = PS.dia(s), h = PS.hora(s), visto = {}
  PS.orden.forEach(id => {
    var q = PS.dato(s, id), v; if (!q.visita || q.m || q.v_dia === undefined) return          // sin v_dia, lo llevó otra misión: no es una visita a una base
    v = PS.vivos[id]
    if (q.sale) { if (!v || !psCerca(s, v.e.x, v.e.z, 24)) BV.vuelve(s, id); return }
    if (dia != q.v_dia || h > 10500 || h < 500) { if (!v) { BV.vuelve(s, id); return } q.sale = bvAfuera(s, { x: q.visita[0], y: q.visita[1], z: q.visita[2] }, 36, 52) || q.visita; PS.sucio = true }
  })
  if (h < 1500 || h > 8000 || PS.horda(s) || dia < BV.DESDE) return
  s.players.forEach(p => {
    var b = BS.de(p), t, l, u, it; if (!b || visto[b.k] || String(p.level.dimension) != 'minecraft:overworld' || p.isSpectator() || SC.dist(p, b) > 32) return
    visto[b.k] = 1; t = bvDe(s, b.k)
    // la mañana después de la horda vienen a ver si seguís ahí
    if ((t.v === undefined || dia - t.v >= BV.CADA || (dia % 7 == 1 && dia > 7 && t.v != dia)) && !PS.orden.some(id => PS.dato(s, id).v_de == b.k)) { l = BV.quienes(s); if (l.length) { if (l.length > 1) l = l.filter(id => id != t.ult); u = l[Math.floor(Math.random() * l.length)]; if (BV.llega(s, p, b, u)) { t.v = dia; t.ult = u; bsGuarda(s) } } }
    if (!t.abre && (t.n === undefined || dia - t.n >= BV.NOTA)) {
      l = BV.pedidos(s, b.k); if (!l.length) return
      u = BV.buzon(s, b); if (!u) return
      t.abre = l[0].id; t.n = dia; bsGuarda(s)
      it = Item.of('minecraft:paper').withNBT({ historia: BA + 'note_' + l[0].id }).withName(Text.translate(BA + 'note_' + l[0].id + '.title'))
      s.overworld().getBlock(u[0], u[1] + 1, u[2]).popItem(it); s.runCommandSilent('execute in minecraft:overworld run playsound minecraft:block.barrel.close block @a ' + u.join(' ') + ' 0.8 1.3')
    }
  })
}
// el que vino de visita habla de otra cosa y deja algo chico, una vez
;['dace'].concat(Object.keys(BS.OFICIO)).forEach(id => { SC.alHablar(id, (s, p, agachado) => {
  var q = PS.dato(s, id), b; if (!q.visita || q.sale || agachado) return false
  if (q.v_dio) { PS.dice(s, p, id, [BA + 'visit_later']); return true }
  q.v_dio = 1; PS.sucio = true; b = BS.de(p)
  PS.dice(s, p, id, [BA + (PS.dia(s) % 7 == 1 && PS.dia(s) > 7 ? 'visit_after' : 'visit_' + id + '_1')].concat(b && !BV.buzon(s, b) ? [BA + 'visit_mailbox'] : []))
  p.give(id == 'dace' ? Item.of('minecraft:coal', 6) : id == 'ruth' ? Item.of('minecraft:baked_potato', 4) : id == 'pete' ? Item.of('minecraft:torch', 8) : Item.of('minecraft:paper', 6)); return true
}) })
BV.PED.forEach(o => { SC.alHablar(o.de, (s, p) => {
  var k = bsClave(p), t = bvDe(s, k), q, v, c; if (t.abre != o.id) return false
  if (o.pide && !bvSaca(p, o.pide[0], o.pide[1])) return false
  delete t.abre; t.h[o.id] = PS.dia(s) + 1; bsGuarda(s); PS.dice(s, p, o.de, [BA + 'done_' + o.id + '_' + o.de + '_1']); o.da.forEach(d => { p.give(Item.of(d[0], d[1])) })
  v = PS.vivos[o.de]; if (o.deja && v) { c = psPisoEn(s.overworld(), Math.floor(v.e.x) + 1, Math.floor(v.e.y), Math.floor(v.e.z)); if (c) s.runCommandSilent('execute in minecraft:overworld run setblock ' + c.x + ' ' + c.y + ' ' + c.z + ' ' + o.deja + ' keep') }
  return true
}) })
function bvSaca(p, id, n) { var inv = p.getInventory(), i, it, t = 0, k; for (i = 0; i < inv.getContainerSize(); i++) { it = inv.getItem(i); if (String(it.getId()) == id) t += Number(it.getCount()) } if (t < n) return false; for (i = 0; i < inv.getContainerSize() && n > 0; i++) { it = inv.getItem(i); if (String(it.getId()) != id) continue; k = Math.min(n, Number(it.getCount())); it.shrink(k); n -= k } return true }
