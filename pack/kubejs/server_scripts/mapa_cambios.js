// priority: 48
// Lo que cambió en el mundo, anotado a mano sobre lo impreso. No es un radar: solo lo escribe quien lo vio de cerca y lleva un papel. Va en los datos de cada jugador, en 'cambios': [qué, x, z, de quién habla]
// cut: puente cortado. gone: edificio caído. post: control caído. clear: zona despejada. home: la base propia. moved: gente que se mudó (la llama la historia con global.mapaAnota). body: donde quedó su cuerpo (server_scripts/cuerpo.js). safe: edificio infestado que ya quedó limpio
var MC = { MAX: 40, CASAS: 24, CASA: 24, casas: {}, VE: 60, CAE: 0.45, VUELVE: 0.8, LIMPIA: 20, CALMA: 1200, DIAS: 3, masa: null, muertes: {}, pend: [] }
var MC_VALE = ['cut', 'gone', 'post', 'clear', 'home', 'moved', 'body', 'safe']

// ---------- las notas de cada uno ----------
function mcBusca(d, q, r) { var i, l = d.cambios || []; for (i = 0; i < l.length; i++) if (l[i][0] == q && l[i][3] == r) return i; return -1 }
// los edificios limpios tienen su propio tope y son lo primero que se borra: nunca le quitan el lugar a otra nota
function mcSobra(l, q) { var s = l.filter(c => c[0] == 'safe').length, i; while (l.length >= MC.MAX || q == 'safe' && s >= MC.CASAS) { for (i = 0; i < l.length && l[i][0] != 'safe'; i++); if (i == l.length) { if (q == 'safe') return false; i = 0 } else s--; l.splice(i, 1) } return true }
// si el edificio cayó, esa nota manda y el visto se borra
var mcCaida = (c, x, z) => (c[0] == 'gone' || c[0] == 'post') && Math.abs(c[1] - x) <= MC.CASA && Math.abs(c[2] - z) <= MC.CASA
function mcPone(p, q, x, z, r, dia) {
  var d = mjsLee(p), i; if (!d.hojas.length || MC_VALE.indexOf(q) < 0 || !(Math.abs(x) <= 4800 && Math.abs(z) <= 3200)) return false
  d.cambios = d.cambios || []; r = String(r); i = mcBusca(d, q, r); x = Math.round(x); z = Math.round(z)
  if (i >= 0) { if (d.cambios[i][1] == x && d.cambios[i][2] == z && q != 'clear') return false; d.cambios.splice(i, 1) }
  if (q == 'safe' && d.cambios.some(c => mcCaida(c, x, z))) return false
  d.cambios = d.cambios.filter(c => c[0] != 'safe' || !mcCaida([q, x, z], c[1], c[2])); if (!mcSobra(d.cambios, q)) return false; d.cambios.push(q == 'clear' ? [q, x, z, r, dia] : [q, x, z, r]); mjsGuarda(p, d); mjsManda(p); if (i < 0) p.sendData('apoc_anota', { k: q }); return true
}
function mcSaca(p, q, r) { var d = mjsLee(p), i = mcBusca(d, q, String(r)); if (i < 0) return false; d.cambios.splice(i, 1); mjsGuarda(p, d); mjsManda(p); return true }
// para la historia: la gente de un lugar se fue. Con quién: un jugador; x, z: el lugar
global.mapaAnota = (p, q, x, z, r) => mcPone(p, String(q), Number(x), Number(z), r === undefined ? Math.round(x) + ',' + Math.round(z) : r)
global.mapaBorra = (p, q, r) => mcSaca(p, String(q), r)

// ---------- edificios y controles: cuánto sobresalen del suelo ----------
// La primera vez que alguien los tiene cerca se guarda cuánto miden; caen cuando queda menos de la mitad. Con getHeight, que ya está calculada: no lee bloque por bloque
function mcMide(lv, x, z, r, paso, base) {
  var h = [], af = [], a, b, m, s = 0, v; for (a = -r; a <= r; a += paso) for (b = -r; b <= r; b += paso) { if (!lv.hasChunk(Math.floor((x + a) / 16), Math.floor((z + b) / 16))) return null; v = Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x + a, z + b)); h.push(v) }
  // el suelo se busca afuera, porque un edificio grande tapa toda la zona que se mide. Ni lo más bajo, que puede ser un río, ni lo más alto, que puede ser un techo vecino
  if (base !== undefined) m = base; else { for (a = r; a <= r + 48; a += 6) [[a, 0], [-a, 0], [0, a], [0, -a]].forEach(o => { if (!lv.hasChunk(Math.floor((x + o[0]) / 16), Math.floor((z + o[1]) / 16))) return; af.push(Number(lv.getHeight(VR_Tipo.MOTION_BLOCKING_NO_LEAVES, x + o[0], z + o[1]))) }); af.sort((a, b) => a - b); if (!af.length) return null; m = af[Math.floor(af.length / 4)] }
  h.forEach(q => { if (q > m) s += q - m }); return [m, s]
}
function mcMasas(server) { if (!MC.masa) try { MC.masa = JSON.parse(String(server.persistentData.getString('apoc_masa')) || '{}') } catch (e) { MC.masa = {} } return MC.masa }
// devuelve 1 si está entero, -1 si cayó, 0 si no se sabe
function mcEntero(server, lv, id, x, z, r, paso, minimo) {
  var t = mcMasas(server), m = t[id], v = mcMide(lv, x, z, r, paso, m ? m[0] : undefined); if (!v) return 0
  if (!m) { if (v[1] < minimo) return 0; t[id] = v; server.persistentData.putString('apoc_masa', JSON.stringify(t)); return 1 }
  return v[1] < m[1] * MC.CAE ? -1 : v[1] > m[1] * MC.VUELVE ? 1 : 0
}

// ---------- puentes ----------
// el primer lugar cerca de (px, pz) donde al puente le faltan tres bloques seguidos de lado a lado: [x, z]; null si está entero; false si no se ve bien
function mcHueco(lv, b, px, pz) {
  var ya = {}, falta = 0, vio = 0, a, c, k, tr, i, n, s, dx, dz, L, nx, nz, x, z, y, j, h, hay, q, agua
  for (a = -3; a <= 3; a++) for (c = -3; c <= 3; c++) {
    k = (Math.floor(px / 16) + a) + ',' + (Math.floor(pz / 16) + c); tr = VR.cerca && VR.cerca[k]; if (!tr) continue
    for (i = 0; i < tr.length; i++) {
      s = tr[i]; if (!VR.tipos[s[0]] == !!b[3] || ya[s[0] + ',' + s[1]]) continue; ya[s[0] + ',' + s[1]] = 1; dx = s[4] - s[2]; dz = s[5] - s[3]; L = Math.sqrt(dx * dx + dz * dz); if (!L) continue
      if (Math.abs(s[2] - b[0]) > b[2] / 2 + 16 || Math.abs(s[3] - b[1]) > b[2] / 2 + 16) continue
      nx = -dz / L; nz = dx / L
      for (n = 0; n < L; n++) {
        x = s[2] + dx * n / L; z = s[3] + dz * n / L; if (Math.abs(x - px) > 40 || Math.abs(z - pz) > 40) continue
        k = Math.floor(x / 16) + ',' + Math.floor(z / 16); if (!VR.hechas[k] || VR.k == k && VR.tarea || VR.cola.some(e => e[0] == k)) return false; q = k.split(','); if (!lv.hasChunk(Number(q[0]), Number(q[1]))) return false
        y = Number(lv.getHeight(VR_Tipo.OCEAN_FLOOR, Math.round(x), Math.round(z))); agua = !lv.getBlockState(new VR_Pos(Math.round(x), VL_MAR - 1, Math.round(z))).getFluidState().isEmpty(); hay = false
        h = Math.max(Math.round(s[6] + (s[7] - s[6]) * n / L) - 1, VL_MAR)   // la calzada de vrChunk
        for (j = -2; j <= 2 && !hay; j += 2) { q = Number(lv.getHeight(VR_Tipo.OCEAN_FLOOR, Math.round(x + nx * j), Math.round(z + nz * j))) - 1; if (q >= h - 2) hay = true }
        vio++; if (hay || (!agua && y > h - 5)) falta = 0; else if (++falta >= 3) return [Math.round(x), Math.round(z)]
      }
    }
  }
  return vio > 3 ? null : false
}

// ---------- mirar alrededor de cada jugador ----------
function mcMira(server, p) {
  var lv = server.overworld(), d = mjsLee(p), r = VD.r, x = Number(p.x), z = Number(p.z), n = server.getTickCount(), dia = Math.floor(Number(lv.getDayTime()) / 24000); if (!d.hojas.length || String(p.level.dimension) != 'minecraft:overworld') return
  var cerca = (a, b, m) => Math.abs(a - x) < m && Math.abs(b - z) < m, dice = (e, q, a, b, id) => { if (e < 0) mcPone(p, q, a, b, id); else if (e > 0) mcSaca(p, q, id) }
  r.lugares.forEach(l => { if (vlHay(l) && !l.real && cerca(l.x, l.z, MC.VE)) dice(mcEntero(server, lv, 'l' + l.id, l.x, l.z, 16, 4, 120), 'gone', l.x, l.z, l.id) })
  if (r.sobre) {
    var h = String(server.persistentData.getString('apoc_sobre')).split(';')
    r.sobre.controles.forEach((c, i) => { if (h.indexOf('c' + i) >= 0 && cerca(c[0], c[1], MC.VE)) dice(mcEntero(server, lv, 'c' + i, c[0], c[1], 10, 2, 20), 'post', c[0], c[1], i) })
    r.sobre.puentes.forEach((b, i) => { if (!cerca(b[0], b[1], b[2] / 2 + 40)) return; var g = mcHueco(lv, b, x, z), v = mcBusca(d, 'cut', String(i)); if (g) mcPone(p, 'cut', b[0], b[1], i); else if (g === null && v >= 0 && cerca(b[0], b[1], 40)) mcSaca(p, 'cut', i) })
  }
  // la base: donde se despierta. Si duerme en otro lado, se tacha una y se dibuja la otra
  var c = p.getRespawnPosition(), v = mcBusca(d, 'home', 'yo'); if (c && String(p.getRespawnDimension().location()) == 'minecraft:overworld') mcPone(p, 'home', Number(c.getX()), Number(c.getZ()), 'yo'); else if (v >= 0) mcSaca(p, 'home', 'yo')
  // despejado: mató a muchos ahí y hace un minuto que no aparece otro. A los tres días ya no se puede asegurar
  for (var k in MC.muertes) { var u = MC.muertes[k], e = k.split('|'); if (n - u.t > 6000) { delete MC.muertes[k]; continue } if (e[0] == p.username && u.n >= MC.LIMPIA && n - u.t > MC.CALMA && cerca(u.x, u.z, MC.VE)) { delete MC.muertes[k]; mcPone(p, 'clear', u.x, u.z, e[1], dia) } }
  ;(mjsLee(p).cambios || []).filter(q => q[0] == 'clear' && dia - q[4] >= MC.DIAS).forEach(q => { mcSaca(p, 'clear', q[3]) })
}
EntityEvents.death(event => {
  var e = event.entity, p = event.source ? event.source.player : null, l, k; if (!p || !VD.r || !e.isMonster() || String(e.level.dimension) != 'minecraft:overworld') return
  l = VD.r.lugares.filter(q => vlHay(q) && Math.abs(q.x - e.x) < MC.VE && Math.abs(q.z - e.z) < MC.VE)[0]; if (!l) return
  k = p.username + '|' + l.id; if (!MC.muertes[k]) MC.muertes[k] = { n: 0, t: 0, x: l.x, z: l.z }; MC.muertes[k].n++; MC.muertes[k].t = event.server.getTickCount()
})
// ---------- edificio infestado que ya quedó limpio ----------
// Lost Souls marca a los suyos con "_ls_/dimensión/x/z", la primera casilla del edificio, y lleva la cuenta. Acá solo se anota cuál mirar: se le pregunta al terminar el tic, cuando ya contó esta muerte
EntityEvents.death(event => {
  var e = event.entity, l, i, q; if (String(e.level.dimension) != 'minecraft:overworld' || !e.getTags) return
  l = e.getTags().toArray(); for (i = 0; i < l.length; i++) { q = String(l[i]).split('/'); if (q[0] == '_ls_' && q.length > 3) MC.casas[q[q.length - 2] + ',' + q[q.length - 1]] = 1 }
})
// el centro del edificio si ya no queda ninguno, o null
function mcLimpio(lv, x, z) {
  var info = Java.loadClass('mcjty.lostsouls.setup.ModSetup').lostCities.getLostInfo(lv), d, m; if (info == null) return null
  d = Java.loadClass('mcjty.lostsouls.data.LostSoulData').getSoulData(lv, x, z, info); if (!d.isHaunted() || !(Number(d.getTotalMobs()) > 0) || Number(d.getNumberKilled()) < Number(d.getTotalMobs())) return null
  m = info.getChunkInfo(x, z).getMultiBuildingInfo(); return [x * 16 + (m ? Number(m.w()) : 1) * 8, z * 16 + (m ? Number(m.h()) : 1) * 8]
}
function mcCasas(server) {
  var l = MC.casas, k, q, c; MC.casas = {}
  for (k in l) { q = k.split(','); c = mcLimpio(server.overworld(), Number(q[0]), Number(q[1])); if (c) server.players.forEach(p => { if (String(p.level.dimension) == 'minecraft:overworld' && Math.abs(c[0] - p.x) < MC.VE && Math.abs(c[1] - p.z) < MC.VE) mcPone(p, 'safe', c[0], c[1], k) }) }
}
// uno por vez: cada jugador mira a su alrededor cada cinco segundos
ServerEvents.tick(event => {
  var s = event.server, t = s.getTickCount(); if (!VD.r || VD.C || VD.falta) return
  if (Object.keys(MC.casas).length) try { mcCasas(s) } catch (e) { MC.casas = {}; if (!MC.queja2) { MC.queja2 = 1; console.error('mapa, edificio limpio: ' + e + ' ' + (e.stack || '')) } }
  if (t % 100 == 53) { MC.pend = []; s.players.forEach(p => { MC.pend.push(p) }) }
  if (!MC.pend.length) return
  try { mcMira(s, MC.pend.shift()) } catch (e) { if (!MC.queja) { MC.queja = 1; console.error('mapa, lo que cambió: ' + e + ' ' + (e.stack || '')) } }
})
ServerEvents.loaded(event => { MC.masa = null; MC.muertes = {}; MC.casas = {}; MC.pend = [] })
