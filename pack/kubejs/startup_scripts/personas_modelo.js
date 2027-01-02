// priority: -20
// Las personas del valle, dibujadas con su propio cuerpo sobre un comerciante errante (sin mod nuevo). Usa las piezas de cine_mundo.js.
// El servidor (personas.js) manda quién es y qué hace dentro del nombre: el campo `insertion` del estilo dice "persona:<id>:<pose>".
// Archivos: cine/p_<id>.json, cine/p_anims.json (poses de todos) y textures/cine/p_<id>.png.
// FPS: las poses quietas avanzan a 8 cuadros por segundo; las de VIVA mueven las manos y van a los 20 de CINE3D.
// ANDAR: caminando, 40. El cuerpo avanza en cada cuadro del juego: con 20 el pie apoyado vibraba 4 cm contra el piso
// CAMBIO: milisegundos para pasar de una pose a otra. PASO: cada cuánto se rearma el cuerpo en ese rato (armarlo cuesta, por eso no es cada cuadro)
global.PERSM = { an: null, uso: {}, erro: false, cuello: {}, FPS: 8, QUIETA: { sleep: 1, hide: 1, come: 1, cose: 1, cabecea: 1, silencio: 1, asoma: 1, cierra: 1 }, ANDAR: 40, VIVA: { walk: 1, talk: 1, work: 1, come: 1, cose: 1, cabecea: 1, silencio: 1, asoma: 1, cierra: 1, anota: 1, otea: 1, calienta_manos: 1 }, CAMBIO: 350, PASO: 33, va: {}, falla: {} }

function pmLe(id) {
  var G = global.CINE3D, M = global.PERSM, n = 'p_' + id, d
  if (!M.an) { M.an = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/p_anims.json'))); M.an.anims.walk.cuadros = M.ANDAR }
  if (G.d[n + '_c']) return
  d = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/' + n + '.json')))
  d.anims = M.an.anims
  // la cabeza va aparte: así mira a quien le habla sin rearmar el cuerpo
  d.huesos.forEach(h => { if (h.n == 'head') { G.d[n + '_c'] = { huesos: [{ n: 'head', padre: null, pivote: [0, 0, 0], v: h.v }], anims: {} }; h.v = [] } })
  G.d[n] = d; G.t[n + '_c'] = c3Tipo(n)
}
// dónde queda el cuello en ese cuadro de la pose. Los huesos son iguales en todos
function pmCuello(id, anim, i, t) {
  var M = global.PERSM, k = anim + i
  if (!M.cuello[k]) M.cuello[k] = pmCuelloDe(id, M.an.anims[anim], t)
  return M.cuello[k]
}
function pmCuelloDe(id, a, t) {
  var J = c3J(), m = new J.M4()
  global.CINE3D.d['p_' + id].huesos.forEach(h => {
    if (h.n != 'hips' && h.n != 'chest' && h.n != 'head') return
    var q = c3Pose(a, h.n, t) || [0, 0, 0, 0, 0, 0], p = h.pivote
    m.translate(p[0] + q[3], p[1] + q[4], p[2] + q[5]).rotateZ(q[2]).rotateY(q[1]).rotateX(q[0])
  })
  return new J.Transf(m)
}
// ---- de una pose a otra. v: lo que esa entidad venía haciendo { anim, t, ya, de: pose de salida, desde, n, a, lista, cuello }
function pmPose(id, anim, t) {
  var a = global.PERSM.an.anims[anim], o = {}
  global.CINE3D.d['p_' + id].huesos.forEach(h => { o[h.n] = c3Pose(a, h.n, t) || [0, 0, 0, 0, 0, 0] })
  return o
}
function pmMezcla(a, b, u) {
  var o = {}
  Object.keys(b).forEach(h => { o[h] = b[h].map((x, i) => a[h][i] + (x - a[h][i]) * u) })
  return o
}
function pmParte(v, ya) { var u = Math.max(0, Math.min(1, (ya - v.desde) / global.PERSM.CAMBIO)); return u * u * (3 - 2 * u) }
// gestos de una sola vez (bucle: false): el tiempo corre desde que la persona tomó la pose, y al final se queda en el último cuadro
function pmSigue(v, id, anim) { return v && v.id == id && v.anim == anim }
function pmUnaVez(a, quien, id, anim, ya) { var v = global.PERSM.va[quien]; return pmSigue(v, id, anim) ? Math.min((ya - v.entra) / 1000, a.dur - 0.001) : 0 }
// anota la pose de este cuadro; devuelve v si está cambiando, o null si ya está en la suya
function pmCambia(quien, id, anim, t, ya) {
  var M = global.PERSM, v = M.va[quien]
  if (!v || v.id != id || ya - v.ya > 500 || ya < v.ya || anim == 'sleep' || v.anim == 'sleep') { M.va[quien] = { id: id, anim: anim, t: t, ya: ya, de: null, entra: pmSigue(v, id, anim) ? v.entra : ya }; return null }
  if (v.anim != anim) {
    var sale = pmPose(id, v.anim, v.t)
    v.de = v.de ? pmMezcla(v.de, sale, pmParte(v, v.ya)) : sale
    v.libre = M.QUIETA[v.anim] ? 0 : 1; v.anim = anim; v.desde = ya; v.entra = ya; v.n = -1
  }
  v.t = t; v.ya = ya
  if (v.de && ya - v.desde >= M.CAMBIO) { v.de = null; v.lista = null }
  return v.de ? v : null
}
function pmArma(v, id, ya) {
  var n = Math.floor((ya - v.desde) / global.PERSM.PASO), p, a
  if (n == v.n) return
  p = pmMezcla(v.de, pmPose(id, v.anim, v.t), pmParte(v, ya)); a = { dur: 1, bucle: false, huesos: {} }
  Object.keys(p).forEach(h => { a.huesos[h] = [[0].concat(p[h]), [1].concat(p[h])] })
  v.n = n; v.lista = c3Hornea('p_' + id, a, 0, null); v.cuello = pmCuelloDe(id, a, 0)
}
function pmGiro(a, b, t) { var d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return a + d * t }

// quien: la entidad, para pasar de una pose a otra sin saltos. Sin eso, la pose va directa
global.persDibuja = (id, anim, t, pose, buf, luz, tapa, giro, baja, quien) => {
  var J = c3J(), M = global.PERSM, a, q, i, esc, v, libre, ya = Date.now()
  pmLe(id); M.uso[id] = ya
  a = M.an.anims[anim]; if (!a) { anim = 'idle'; a = M.an.anims.idle }
  esc = M.an.esc[id] || 1
  if (a.bucle === false && quien != null) t = pmUnaVez(a, quien, id, anim, ya)
  if (!M.VIVA[anim]) t = Math.floor(t * M.FPS) / M.FPS
  t = t % a.dur; if (t < 0) t += a.dur
  q = Math.max(1, Math.round(a.dur * (a.cuadros || global.CINE3D.CUADROS))); i = Math.floor(t / a.dur * q) % q
  if (esc != 1) pose.scale(esc, esc, esc)
  v = quien == null ? null : pmCambia(quien, id, anim, t, ya); libre = M.QUIETA[anim] ? 0 : 1
  if (v) { pmArma(v, id, ya); libre = v.libre + (libre - v.libre) * pmParte(v, ya); J.MC.getInstance().getItemRenderer().renderQuadList(pose, buf.getBuffer(c3Tipo('p_' + id)), v.lista, J.Vazio, luz, tapa) }
  else global.cine3dDesenha('p_' + id, anim, t, pose, buf, luz, tapa, '')
  pose.pushPose()
  try {
    pose.pushTransformation(v ? v.cuello : pmCuello(id, anim, i, (i + 0.5) / q * a.dur))
    try {
      if (libre > 0) { pose.mulPose(J.Axis.YP.rotationDegrees(-giro * libre)); pose.mulPose(J.Axis.XP.rotationDegrees(-baja * libre)) }
      global.cine3dDesenha('p_' + id + '_c', '', 0, pose, buf, luz, tapa, '')
    } finally { pose.popPose() }
  } finally { pose.popPose() }
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderLivingEvent$Pre', event => {
    var e = event.getEntity()
    if (String(e.type) != 'minecraft:wandering_trader' || !e.hasCustomName()) return
    var s = e.getCustomName().getStyle().getInsertion(), p, pt, ps, cuerpo, cabeza, v, baja, M = global.PERSM, a, anim, t, m
    if (s == null) return
    p = String(s).split(':'); if (p[0] != 'persona' || Date.now() < (M.falla[p[1]] || 0)) return
    try {
      pmLe(p[1]); pt = Number(event.getPartialTick()); ps = event.getPoseStack(); anim = p[2] || 'idle'
      cuerpo = pmGiro(Number(e.yBodyRotO), Number(e.yBodyRot), pt); cabeza = pmGiro(Number(e.yHeadRotO), Number(e.yHeadRot), pt)
      cabeza = Math.max(-70, Math.min(70, pmGiro(0, cabeza - cuerpo, 1)))
      v = Number(e.walkAnimation.speed(pt)); t = Date.now() % 3600000 / 1000 + Number(e.getId()) * 0.37
      if (v > 0.09 && anim != 'sleep') { anim = 'walk'; a = M.an.anims.walk; t = Number(e.walkAnimation.position(pt)) / 4 / a.metros / (M.an.esc[p[1]] || 1) * a.dur }
      baja = Number(e.getPitch())
      event.setCanceled(true)          // recién acá: si algo de arriba falla, se ve el comerciante y no un hueco
      ps.pushPose()
      try {
        ps.mulPose(c3J().Axis.YP.rotationDegrees(180 - cuerpo))
        m = Number(e.deathTime); if (m > 0) ps.mulPose(c3J().Axis.ZP.rotationDegrees(Math.min(1, (m + pt) / 14) * 90))
        global.persDibuja(p[1], anim, t, ps, event.getMultiBufferSource(), event.getPackedLight(), Number(e.hurtTime) > 0 || m > 0 ? 196608 : 655360, cabeza, baja, String(e.getId()))
      } finally { ps.popPose() }
    } catch (err) { M.falla[p[1]] = Date.now() + 5000; if (!M.erro) { M.erro = true; console.error('[Personas] dibujo: ' + err) } }
  })
  // lo que hace un minuto que nadie ve se suelta: cada persona guarda sus cuadros ya armados
  ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ClientTickEvent', event => {
    if (String(event.phase) != 'END') return
    var M = global.PERSM, G = global.CINE3D, ya
    M.n = (M.n || 0) + 1; if (M.n % 400 != 0) return
    ya = Date.now()
    Object.keys(M.va).forEach(k => { if (ya - M.va[k].ya > 60000) delete M.va[k] })
    Object.keys(M.uso).forEach(id => {
      if (ya - M.uso[id] < 60000) return
      delete M.uso[id]
      Object.keys(G.q).forEach(k => { if (k.indexOf('p_' + id + '/') == 0 || k.indexOf('p_' + id + '_c/') == 0) delete G.q[k] })
    })
  })
}
