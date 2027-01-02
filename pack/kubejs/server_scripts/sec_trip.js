// priority: 24
// A5 · la isla de barcazas, los tres que esperan, el cruce y la función de los sábados. Guardado: apoc_sec_trip = {y, vive, paso, casa, muda}.
// La isla la pone el mapa: es una pieza del lugar 'puerto' con uno de cuatro giros. Las marcas están contadas dentro de la pieza (docs de los edificios).
global.TRIP = { D: null, VA: {}, PZ: /^apocalypse:barcaza_isla_([eson])$/, GENTE: ['nora', 'abel', 'tess'], TABLAS: 16, LUZ: /torch|lantern|lamp|glow/, LADO: { e: [1, 0], s: [0, 1], o: [-1, 0], n: [0, -1] },
  M: {
    e: { mesa: [11, 6, 12], camas: [[8, 6, 10], [10, 6, 10], [14, 6, 10]], tablones: [25, 6, 11], silla: [5, 6, 11] },
    s: { mesa: [19, 6, 11], camas: [[21, 6, 8], [21, 6, 10], [21, 6, 14]], tablones: [20, 6, 25], silla: [20, 6, 5] },
    o: { mesa: [20, 6, 19], camas: [[23, 6, 21], [21, 6, 21], [17, 6, 21]], tablones: [6, 6, 20], silla: [26, 6, 20] },
    n: { mesa: [12, 6, 20], camas: [[10, 6, 23], [10, 6, 21], [10, 6, 17]], tablones: [11, 6, 6], silla: [11, 6, 26] }
  } }
var TR = global.TRIP
TR.datos = s => { if (!TR.D) try { TR.D = JSON.parse(String(s.persistentData.getString('apoc_sec_trip')) || '{}') } catch (e) { TR.D = {} } return TR.D }
TR.guarda = s => { s.persistentData.putString('apoc_sec_trip', JSON.stringify(TR.D)) }
// { g: giro, x, z: esquina }, o null: en este mundo no hubo sitio, o el valle todavía se está calculando
TR.isla = () => {
  if (TR.finge) return TR.finge
  if (typeof VD == 'undefined' || !VD.r || VD.C) return null
  var r = null; VD.r.lugares.forEach(l => { if (l.id == 'puerto' && l.fs) l.fs.forEach(f => { var m = TR.PZ.exec(String(f[0])); if (m) r = { g: m[1], x: f[1] * 16, z: f[2] * 16 } }) }); return r
}
// una marca en el mundo. y: el piso de la cubierta, medido en el borde de los tablones, que está a cielo abierto
TR.en = (i, m, y) => [i.x + m[0], y + m[1] - 6, i.z + m[2]]
// dónde pararse al lado de una marca, sin salir de la cubierta
TR.pie = (lv, p) => { for (var r = 0; r <= 3; r++) for (var x = -r; x <= r; x++) for (var z = -r; z <= r; z++) if (Math.max(Math.abs(x), Math.abs(z)) == r && psPiso(lv, p[0] + x, p[1], p[2] + z)) return [p[0] + x, p[1], p[2] + z]; return null }
// el sitio de Deegan en el puerto. Se guarda: la noche que ayuda en el muro está en otro lado y el puerto sigue donde estaba
TR.puerto = s => {
  var e = global.histSitio ? global.histSitio(s, 'deegan') : null, D = TR.datos(s), c = e && e.lugar != 'muro' ? [Number(e.x), Number(e.y), Number(e.z)] : null
  if (c && String(c) != String(D.e)) { D.e = c; TR.guarda(s) }
  return D.e ? { x: D.e[0], y: D.e[1], z: D.e[2] } : null
}
TR.luz = p => [p.getMainHandItem(), p.getOffhandItem()].some(i => TR.LUZ.test(String(i.id)) || (String(i.id) == 'kubejs:flashlight' && i.nbt != null && i.nbt.getBoolean('on')))
TR.noche = s => { var h = PS.hora(s); return h >= 13000 && h < 23200 }
TR.oye = (s, p, l) => { PS.dice(s, p, 'nora', l.map(k => 'apocalypse.side.trip.' + k)) }
function trCorre(s, t) { s.runCommandSilent('execute in minecraft:overworld run ' + t) }
// de dos tablas de ancho, del borde a la orilla. Solo donde hay agua o aire: no pisa nada
TR.tiende = (s, i, y) => {
  var lv = s.overworld(), t = TR.en(i, TR.M[i.g].tablones, y), d = TR.LADO[i.g], n = 0, k, w, x, z, p, b, h, j, r, fin
  for (w = 0; w < 2; w++) for (k = 1, fin = false; k <= 24 && !fin; k++) {
    x = t[0] + d[0] * k + (d[0] ? 0 : w); z = t[2] + d[1] * k + (d[1] ? 0 : w)
    if (!psLibre(lv, x, t[1], z) && lv.getBlockState(new PS_Pos(x, t[1], z)).getFluidState().isEmpty()) {            // la barranca: si es más alta que un paso, escalones hacia atrás
      for (h = 1; h < 9 && !psPiso(lv, x, t[1] + h, z); h++);
      for (j = 1; j < h && h < 9 && j < k; j++) for (r = 0; r < h - j; r++) { trCorre(s, 'setblock ' + (x - d[0] * j) + ' ' + (t[1] + r) + ' ' + (z - d[1] * j) + ' minecraft:spruce_planks keep'); n++ }
      break
    }
    p = new PS_Pos(x, t[1] - 1, z); b = lv.getBlockState(p); fin = b.getFluidState().isEmpty() && !b.getCollisionShape(lv, p).isEmpty()
    if (!fin) { trCorre(s, 'setblock ' + x + ' ' + (t[1] - 1) + ' ' + z + ' minecraft:spruce_planks'); n++ } else if (k < 3) fin = false          // el borde de la barcaza todavía es barcaza
  }
  trCorre(s, 'playsound minecraft:block.wood.place block @a ' + t.join(' ') + ' 1 0.8'); return n
}
// los tres llegan al puerto y se quedan a vivir ahí
TR.llega = (s, como) => {
  var D = TR.datos(s), e = TR.puerto(s), lv = s.overworld(), c, k, q; if (D.casa || !e) return false
  c = PS.piso(lv, e.x + 4, e.z + 3, 10, true) || PS.piso(lv, e.x + 4, e.z + 3, 10, false) || { x: Math.floor(e.x), y: Math.floor(e.y), z: Math.floor(e.z) }
  SC.camas(s, c, 3)
  TR.GENTE.forEach((id, n) => { k = psPisoEn(lv, c.x + (n - 1) * 2, c.y, c.z + 1) || c; PS.quita(s, id); PS.vive(s, id, k.x, k.y, k.z); PS.dato(s, id).pueblo = 'landing' })
  D.casa = como; TR.guarda(s); PS.guarda(s); console.info('[Sec] trip: la compañía en el puerto, ' + como); return true
}
SC.tick.trip = (s, n) => {
  if (n % 20 != 13) return
  var i = TR.isla(), e = TR.puerto(s), D = TR.datos(s), lv = s.overworld(), t, q, cerca = null
  if (!i || !e) return
  if (D.y === undefined) {                                                    // la altura de la cubierta se mide una vez, con la isla cargada
    t = [i.x + TR.M[i.g].tablones[0], i.z + TR.M[i.g].tablones[2]]; if (!psCerca(s, i.x + 16, i.z + 16, 160) || !psCargado(lv, t[0], t[1]) || !psCargado(lv, i.x, i.z) || !psCargado(lv, i.x + 31, i.z + 31)) return
    q = PS.piso(lv, t[0] + 0.5, t[1] + 0.5, 0, false); if (!q) { if (!TR.queja) { TR.queja = 1; console.warn('[Sec] trip: la isla no tiene cubierta en ' + t) } return }
    D.y = q.y; TR.guarda(s)
  }
  if (!D.vive && psCargado(lv, i.x, i.z) && psCargado(lv, i.x + 31, i.z + 31)) {
    t = TR.M[i.g].camas.map(m => TR.pie(lv, TR.en(i, m, D.y))); if (t.some(p => !p)) return
    TR.GENTE.forEach((id, k) => { q = PS.dato(s, id); q.l = 'isla'; q.c = t[k] }); D.vive = 1; TR.guarda(s); PS.guarda(s)
  }
  if (!D.vive) return
  s.players.forEach(p => {
    if (p.isSpectator() || String(p.level.dimension) != 'minecraft:overworld') return
    var a = SC.dist(p, { x: i.x + 16, z: i.z + 16 }), b = SC.dist(p, e), u = String(p.uuid), v = TR.VA[u]
    if (!D.casa) {
      if (b < 48 && SC.hecho(p, 'a4_deegan') && !SC.hecho(p, 'trip_see')) SC.evento(p, 'trip_visto')
      if (a < 40 && String(SC.dato(p, 'trip')) == 'con') cerca = p
      if (!SC.hecho(p, 'trip_meet')) return
      if (SC.hecho(p, 'trip_planks')) { if (b < 20 && a > 26) TR.llega(s, 'tablas') }
      else if (a < 18) TR.VA[u] = TR.noche(s) ? { lejos: false } : null       // recién de noche hay a quién seguir
      else if (v) {
        if (!v.lejos && a > 26) { v.lejos = true; TR.oye(s, p, ['behind']) }
        if (v.lejos && TR.luz(p)) { delete TR.VA[u]; TR.oye(s, p, ['light_nora_1']) }
        else if (v.lejos && !TR.noche(s)) { delete TR.VA[u]; TR.oye(s, p, ['dawn_nora_1']) }
        else if (b < 20 && TR.llega(s, 'remo')) { delete TR.VA[u]; SC.evento(p, 'trip_remo') }
      }
    }
    if (D.casa && b < 48 && SC.hecho(p, 'trip_meet') && !SC.hecho(p, 'trip_row') && !SC.hecho(p, 'trip_planks')) SC.evento(p, 'trip_remo')          // los trajo otro: este grupo también termina
    if (D.casa && b < 48 && SC.hecho(p, 'trip_meet') && !SC.hecho(p, 'trip_home') && !global.HIST.avance(hwCtx(p)).n['evento:trip_casa']) SC.evento(p, 'trip_casa')
  })
  // Deegan va: aparece en la cubierta mientras quien lo llevó anda por ahí, y vuelve a su barco después
  q = PS.dato(s, 'deegan')
  if (cerca && !q.visita) { t = TR.pie(lv, TR.en(i, TR.M[i.g].silla, D.y)); if (t) { PS.quita(s, 'deegan'); q.visita = t; D.fue = 1; TR.guarda(s); PS.guarda(s) } }
  if (!cerca && D.fue && q.visita && (D.casa || !psCerca(s, i.x + 16, i.z + 16, 56))) { delete q.visita; delete q.c; delete q.l; delete D.fue; PS.quita(s, 'deegan'); TR.guarda(s); PS.guarda(s) }
  if (D.casa) TR.funcion(s, e, D)
}
// los sábados, a las dos y a las cuatro: sin una palabra. Deegan adelante y los tres sentados
TR.GESTOS = ['otea', 'mano_en_cadera', 'talk', 'hide', 'brazos_cruzados', 'work']
TR.hoy = s => { var h = PS.hora(s), e = global.histSitio(s, 'deegan'); return !!e && e.lugar != 'muro' && PS.dia(s) % 7 == 2 && !PS.horda(s) && h >= 7600 && h < 11000 }
TR.funcion = (s, e, D) => {
  var h = PS.hora(s), lv = s.overworld(), v, q, hay = 0, todos = ['deegan'].concat(TR.GENTE)
  if (!TR.hoy(s) || !psCerca(s, e.x, e.z, 64) || PS.dato(s, 'deegan').visita) {
    if (D.muda) { todos.forEach(id => { q = PS.dato(s, id); delete q.quieta; delete q.sale; if (PS.vivos[id]) PS.vivos[id].meta = null }); delete D.muda; TR.guarda(s); PS.guarda(s) }
    return
  }
  if (!D.muda) {
    q = [psPisoEn(lv, Math.floor(e.x), Math.floor(e.y), Math.floor(e.z))].concat([-2, 0, 2].map(k => { for (var r = 4; r > 1; r--) { var o = psPisoEn(lv, Math.floor(e.x) + k, Math.floor(e.y), Math.floor(e.z) + r); if (o) return o } return null }))
    if (q.some(o => !o)) return                                       // sin lugar para sentarse no hay función: nadie se sube a nada
    D.muda = q.map(o => [o.x, o.y, o.z]); TR.guarda(s)
  }
  todos.forEach((id, k) => {
    v = PS.vivos[id]; q = PS.dato(s, id); if (!v || q.m) return
    if (!q.quieta) {
      q.sale = D.muda[k]; if (Math.pow(Number(v.e.x) - q.sale[0] - 0.5, 2) + Math.pow(Number(v.e.z) - q.sale[2] - 0.5, 2) > 3.2) return
      q.quieta = 'sit'
    }
    psGiro(v.e, k ? 180 : 0)                                            // el público está al sur y mira al norte
    if (!k) q.quieta = h < 8000 ? 'idle' : TR.GESTOS[Math.floor(h / 120) % TR.GESTOS.length]; else hay++
  })
  if (h < 8000 || hay < 1 || !PS.dato(s, 'deegan').quieta) return
  s.players.forEach(p => { if (!p.isSpectator() && String(p.level.dimension) == 'minecraft:overworld' && SC.dist(p, e) < 20 && SC.hecho(p, 'trip_home') && !SC.hecho(p, 'trip_show')) SC.evento(p, 'trip_funcion') })
}
SC.alHablar('nora', (s, p) => {
  var D = TR.datos(s), i = TR.isla()
  if (D.casa || !i || !SC.hecho(p, 'trip_meet') || SC.hecho(p, 'trip_row') || SC.hecho(p, 'trip_planks')) return false
  if (D.paso) { SC.evento(p, 'trip_tablas'); return true }                 // otro ya los tendió
  if (TR.noche(s)) { TR.oye(s, p, ['night_nora_1']); return true }
  if (!SC.saca(p, 'minecraft:planks', TR.TABLAS)) { TR.oye(s, p, ['need_nora_1']); return true }
  D.paso = TR.tiende(s, i, D.y) || 1; TR.guarda(s); SC.evento(p, 'trip_tablas'); return true
})
ServerEvents.loaded(event => { TR.D = null; TR.VA = {}; TR.queja = 0 })
