// priority: -20
// Las personas del valle, dibujadas con su propio cuerpo sobre un comerciante errante (sin mod nuevo). Usa las piezas de cine_mundo.js.
// El servidor (personas.js) manda quién es y qué hace dentro del nombre: el campo `insertion` del estilo dice "persona:<id>:<pose>".
// Archivos: cine/p_<id>.json, cine/p_anims.json (poses de todos) y textures/cine/p_<id>.png.
global.PERSM = { an: null, uso: {}, erro: false, cuello: {}, FPS: 8, QUIETA: { sleep: 1, hide: 1 } }

function pmLe(id) {
  var G = global.CINE3D, M = global.PERSM, n = 'p_' + id, d
  if (!M.an) M.an = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/p_anims.json')))
  if (G.d[n + '_c']) return
  d = JSON.parse(String(JsonIO.readString('kubejs/assets/kubejs/cine/' + n + '.json')))
  d.anims = M.an.anims
  // la cabeza va aparte: así mira a quien le habla sin rearmar el cuerpo
  d.huesos.forEach(h => { if (h.n == 'head') { G.d[n + '_c'] = { huesos: [{ n: 'head', padre: null, pivote: [0, 0, 0], v: h.v }], anims: {} }; h.v = [] } })
  G.d[n] = d; G.t[n + '_c'] = c3Tipo(n)
}
// dónde queda el cuello en ese cuadro de la pose. Los huesos son iguales en todos
function pmCuello(id, anim, i, t) {
  var M = global.PERSM, k = anim + i, a, m, J = c3J()
  if (M.cuello[k]) return M.cuello[k]
  a = M.an.anims[anim]; m = new J.M4()
  global.CINE3D.d['p_' + id].huesos.forEach(h => {
    if (h.n != 'hips' && h.n != 'chest' && h.n != 'head') return
    var q = c3Pose(a, h.n, t) || [0, 0, 0, 0, 0, 0], p = h.pivote
    m.translate(p[0] + q[3], p[1] + q[4], p[2] + q[5]).rotateZ(q[2]).rotateY(q[1]).rotateX(q[0])
  })
  return M.cuello[k] = new J.Transf(m)
}
function pmGiro(a, b, t) { var d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return a + d * t }

global.persDibuja = (id, anim, t, pose, buf, luz, tapa, giro, baja) => {
  var J = c3J(), M = global.PERSM, a, q, i, esc
  pmLe(id); M.uso[id] = Date.now()
  a = M.an.anims[anim]; if (!a) { anim = 'idle'; a = M.an.anims.idle }
  esc = M.an.esc[id] || 1
  if (anim != 'walk') t = Math.floor(t * M.FPS) / M.FPS
  t = t % a.dur; if (t < 0) t += a.dur
  q = Math.max(1, Math.round(a.dur * global.CINE3D.CUADROS)); i = Math.floor(t / a.dur * q) % q
  if (esc != 1) pose.scale(esc, esc, esc)
  global.cine3dDesenha('p_' + id, anim, t, pose, buf, luz, tapa, '')
  pose.pushPose()
  pose.pushTransformation(pmCuello(id, anim, i, (i + 0.5) / q * a.dur))
  if (!M.QUIETA[anim]) { pose.mulPose(J.Axis.YP.rotationDegrees(-giro)); pose.mulPose(J.Axis.XP.rotationDegrees(-baja)) }
  global.cine3dDesenha('p_' + id + '_c', '', 0, pose, buf, luz, tapa, '')
  pose.popPose(); pose.popPose()
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderLivingEvent$Pre', event => {
    var e = event.getEntity()
    if (String(e.type) != 'minecraft:wandering_trader' || !e.hasCustomName()) return
    var s = e.getCustomName().getStyle().getInsertion(), p, pt, ps, cuerpo, cabeza, v, M = global.PERSM, a, anim, t, m
    if (s == null) return
    p = String(s).split(':'); if (p[0] != 'persona') return
    try {
      event.setCanceled(true)
      pmLe(p[1]); pt = Number(event.getPartialTick()); ps = event.getPoseStack(); anim = p[2] || 'idle'
      cuerpo = pmGiro(Number(e.yBodyRotO), Number(e.yBodyRot), pt); cabeza = pmGiro(Number(e.yHeadRotO), Number(e.yHeadRot), pt)
      cabeza = Math.max(-70, Math.min(70, pmGiro(0, cabeza - cuerpo, 1)))
      v = Number(e.walkAnimation.speed(pt)); t = Date.now() % 3600000 / 1000 + Number(e.getId()) * 0.37
      if (v > 0.09 && anim != 'sleep') { anim = 'walk'; a = M.an.anims.walk; t = Number(e.walkAnimation.position(pt)) / 4 / a.metros / (M.an.esc[p[1]] || 1) * a.dur }
      ps.pushPose()
      ps.mulPose(c3J().Axis.YP.rotationDegrees(180 - cuerpo))
      m = Number(e.deathTime); if (m > 0) ps.mulPose(c3J().Axis.ZP.rotationDegrees(Math.min(1, (m + pt) / 14) * 90))
      global.persDibuja(p[1], anim, t, ps, event.getMultiBufferSource(), event.getPackedLight(), Number(e.hurtTime) > 0 || m > 0 ? 196608 : 655360, cabeza, Number(e.getXRot()))
      ps.popPose()
    } catch (err) { if (!M.erro) { M.erro = true; console.error('[Personas] dibujo: ' + err) } }
  })
  // lo que hace un minuto que nadie ve se suelta: cada persona guarda sus cuadros ya armados
  ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ClientTickEvent', event => {
    if (String(event.phase) != 'END') return
    var M = global.PERSM, G = global.CINE3D, ya
    M.n = (M.n || 0) + 1; if (M.n % 400 != 0) return
    ya = Date.now()
    Object.keys(M.uso).forEach(id => {
      if (ya - M.uso[id] < 60000) return
      delete M.uso[id]
      Object.keys(G.q).forEach(k => { if (k.indexOf('p_' + id + '/') == 0 || k.indexOf('p_' + id + '_c/') == 0) delete G.q[k] })
    })
  })
}
