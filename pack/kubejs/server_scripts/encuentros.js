// priority: 22
// Encuentros cortos de la ruta (2 a 10 minutos). No son misiones del libro: pasan una vez cada tanto, con versiones, y dejan algo a la vista.
// Un encuentro: { id, dias: [desde, hasta], noche: false, versiones: [{ id, quien }], empieza(s, a), sigue(s, a) -> 'fin' cuando terminó, termina(s, a) }
// Reglas: uno por vez en todo el mundo, al menos un día y medio entre dos, el mismo no vuelve antes de 9 días y una versión no se repite nunca con la misma persona.
// Aparece adelante, sobre la ruta, a 48 a 76 bloques, sin nadie mirando de cerca y lejos de los lugares de la historia. Si no hay sitio bueno, no pasa nada.
global.ENC = { l: [], a: null, d: null, ENTRE: 36000, VUELVE: 9, AZAR: 0.2 }
var EN = global.ENC
EN.suma = e => { EN.l.push(e) }
function enDatos(s) { if (!EN.d) { try { EN.d = JSON.parse(String(s.persistentData.getString('apoc_encuentros')) || '{}') } catch (e) { EN.d = {} } EN.d.u = EN.d.u || {}; EN.d.v = EN.d.v || {} } return EN.d }
function enGuarda(s) { s.persistentData.putString('apoc_encuentros', JSON.stringify(EN.d)) }
function enAhora(s) { return Number(s.overworld().getDayTime()) }

// un punto de la ruta entre r0 y r1 del jugador, al aire y parejo. Devuelve { x, y, z } o null
EN.punto = (s, p, r0, r1) => {
  if (EN.finge) return EN.finge(p)
  if (typeof VD == 'undefined' || !VD.r || VD.C) return null              // mientras se calcula, los lugares todavía no tienen su edificio y no se podrían esquivar
  var o = [], px = Number(p.x), pz = Number(p.z), en = false, i
  VD.r.caminos.forEach(c => { var j, k, a, b, n, x, z, d; if (c.t > 1) return; for (j = 0; j < c.p.length - 1; j++) { a = c.p[j]; b = c.p[j + 1]; if (Math.min(Math.abs(a[0] - px), Math.abs(b[0] - px)) > 200 || Math.min(Math.abs(a[1] - pz), Math.abs(b[1] - pz)) > 200) continue; n = Math.max(1, Math.round(vlDist(a, b) / 8)); for (k = 0; k < n; k++) { x = a[0] + (b[0] - a[0]) * k / n; z = a[1] + (b[1] - a[1]) * k / n; d = Math.sqrt(Math.pow(x - px, 2) + Math.pow(z - pz, 2)); if (d < 26) en = true; if (d >= r0 && d <= r1) o.push([x, z]) } } })
  if (!en) return null                                 // el jugador no está en la ruta
  o = o.filter(q => !VD.r.lugares.some(l => vlHay(l) && Math.abs(l.x - q[0]) < 110 && Math.abs(l.z - q[1]) < 110) && !Object.keys(VD.r.pueblos).some(k => Math.abs(VD.r.pueblos[k][0] - q[0]) < 180 && Math.abs(VD.r.pueblos[k][1] - q[1]) < 180))
  for (i = 0; i < 12 && o.length; i++) { var q = o.splice(Math.floor(Math.random() * o.length), 1)[0], f = enSirve(s, q[0], q[1], r0); if (f) return f }
  return null
}
function enSirve(s, x, z, r0) {
  var lv = s.overworld(), q, i, h; if (!psCargado(lv, Math.floor(x), Math.floor(z)) || psCerca(s, x, z, r0 - 4)) return null
  q = PS.piso(lv, x, z, 4, false); if (!q || !lv.canSeeSky(new PS_Pos(q.x, q.y + 1, q.z))) return null
  for (i = 0; i < 4; i++) { h = Number(lv.getHeight(PS_Alto.MOTION_BLOCKING_NO_LEAVES, q.x + [4, -4, 0, 0][i], q.z + [0, 0, 4, -4][i])); if (Math.abs(h - q.y) > 2) return null }
  return q
}
// las versiones que todavía pueden pasar en este mundo
EN.quedan = (s, e) => e.versiones.filter(v => { var d = enDatos(s), q; if (d.v[e.id + ':' + v.id]) return false; if (!v.quien) return true; q = PS.dato(s, v.quien); return !q.m && !q.hogar && !q.sigue })
EN.elige = (s, p) => {
  var d = enDatos(s), dia = PS.dia(s), noche = PS.hora(s) > 12000
  if (PS.horda(s) || (d.t !== undefined && enAhora(s) - d.t < EN.ENTRE)) return null
  var l = EN.l.filter(e => dia >= e.dias[0] && dia <= e.dias[1] && !!e.noche == noche && (d.u[e.id] === undefined || dia - d.u[e.id] >= EN.VUELVE) && EN.quedan(s, e).length)
  return l.length ? l[Math.floor(Math.random() * l.length)] : null
}
EN.arranca = (s, p, e, cual) => {
  var c = EN.punto(s, p, 48, 76), v, d = enDatos(s); if (!c) return null
  v = EN.quedan(s, e).filter(q => !cual || q.id == cual)[0]; if (!v) return null
  EN.a = { e: e, v: v, x: c.x, y: c.y, z: c.z, t0: Number(s.getTickCount()), solo: 0, fase: 0 }
  if (e.empieza(s, EN.a) === false) { EN.a = null; return null }
  d.t = enAhora(s); d.u[e.id] = PS.dia(s); d.v[e.id + ':' + v.id] = PS.dia(s) + 1; enGuarda(s)
  console.info('[Encuentros] ' + e.id + ':' + v.id + ' en ' + c.x + ' ' + c.y + ' ' + c.z)
  return EN.a
}
EN.para = s => { if (!EN.a) return; try { if (EN.a.e.termina) EN.a.e.termina(s, EN.a) } finally { EN.a = null } }
ServerEvents.tick(event => {
  var s = event.server, n = Number(s.getTickCount()), a = EN.a
  if (n % 20 != 11) return
  try {
    if (a) {
      a.solo = psCerca(s, a.x, a.z, 120) ? 0 : a.solo + 1
      if (a.e.sigue(s, a) == 'fin' || a.solo > 45 || n - a.t0 > 18000) EN.para(s)          // se fueron todos: sigue su vida sin ellos
      return
    }
    if (n % 200 != 11 || EN.apagado || !s.players.length) return
    var p = s.players[Math.floor(Math.random() * s.players.length)], e
    if (String(p.level.dimension) != 'minecraft:overworld' || p.isSpectator() || Math.random() > EN.AZAR) return
    e = EN.elige(s, p); if (e) EN.arranca(s, p, e)
  } catch (x) { console.error('[Encuentros] ' + x + ' ' + (x.stack || '')); EN.a = null }
})
ServerEvents.loaded(event => { EN.a = null; EN.d = null })

// una pregunta con dos salidas, igual que en las misiones: clic, la primera; agachado y clic, la segunda. Devuelve null, 0 o 1
EN.pregunta = (p, id, q, o1, o2, agachado) => {
  var ya = Date.now(), k = String(p.uuid), m = EN.preg || (EN.preg = {})
  if (!m[k] || m[k].id != id || ya - m[k].t > 45000) {
    m[k] = { id: id, t: ya }
    if (typeof hwManda == 'function') hwManda(p, { a: 'pregunta', l: '[]', q: q, o1: o1, o2: o2, n: String(p.username) })
    else [q, o1, o2].forEach(t => p.displayClientMessage(Text.translate(t), false))
    return null
  }
  if (ya - m[k].t < 1500) return null
  delete m[k]; return agachado ? 1 : 0
}
// se muda a Larkin, si queda lugar. LARKIN: cuántos caben además de los de la historia
SC.LARKIN = 8
SC.vecinos = s => PS.orden.filter(k => { var q = PS.dato(s, k); return !q.m && (q.hogar || q.espera_casa) && q.pueblo == 'larkin' }).length
// vuelve: ya era de Larkin o viene de una base; entra siempre y no se le pone otra cama
SC.muda = (s, id, e, vuelve) => {
  var l = global.histLugar ? global.histLugar(s, 'parada') : PS.lugar(s, 'parada'), lv = s.overworld(), c, q = PS.dato(s, id)
  if (!vuelve && (!l || SC.vecinos(s) >= SC.LARKIN)) return false
  if (!l || !psCargado(lv, l.x, l.z)) { q.espera_casa = 1; delete q.hogar; delete q.c; delete q.cama; q.pueblo = 'larkin'; PS.sucio = true; return true }      // llega cuando alguien pase por Larkin
  c = PS.piso(lv, l.x, l.z, 24, true) || (e ? { x: Math.floor(e.x), y: Math.floor(e.y), z: Math.floor(e.z) } : PS.piso(lv, l.x, l.z, 30, false)); if (!c) return false
  if (!vuelve) SC.camas(s, c, 1); PS.vive(s, id, c.x, c.y, c.z); q.pueblo = 'larkin'; delete q.espera_casa; return true
}
