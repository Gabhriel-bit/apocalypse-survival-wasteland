// priority: -20
// La gente de pie de la historia: el dibujo. El cuerpo es un soporte de armadura (no pelea, nadie lo persigue y casi no gasta) y la figura, una de las seis de la escena de llegada.
// El servidor (historia_mundo.js, hwDePie) lo dice dentro del nombre: el campo `insertion` del estilo es "de_pie:<número>:<pose>:<carbón>".
// Pose: nada, 'echado' (se acuesta boca arriba) o 'atento' (gira despacio hacia quien se le acerca). Dibuja con las piezas de cine_mundo.js.
global.DEPIE = { FIGURAS: 6, LEJOS: 96, MIRA: 9, CAE: 40, ojo: {}, tapa: false, mira: 0, erro: false }

// vecinos distintos, tanto al costado como adelante
global.dpFigura = n => (n + Math.floor(n / 8) * 3) % global.DEPIE.FIGURAS
// el carbón: la misma figura con la mitad de la luz que tenga
global.dpCarbon = luz => ((luz & 240) >> 1 & 240) | (((luz >> 16 & 240) >> 1 & 240) << 16)
global.dpGiro = (a, b, k) => { var d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return a + d * k }

// la escena de llegada trae sus propias figuras si el servidor todavía no puso a nadie: mientras las dibuja, las del mundo esperan, así no se ven dos en cada marca
global.dpTapa = ya => {
  var D = global.DEPIE, m
  if (ya - D.mira > 250) { D.mira = ya; m = global.cdMide ? global.cdMide() : null; D.tapa = m != null && m.real && m.filas > 0 }
  return D.tapa
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderLivingEvent$Pre', event => {
    var e = event.getEntity()
    if (!e.hasCustomName() || String(e.type) != 'minecraft:armor_stand') return
    var D = global.DEPIE, s = e.getCustomName().getStyle().getInsertion(), p, n, ps, t, giro, yo, dx, dz, d, k, o, ya, luz, Eje
    if (s == null) return
    p = String(s).split(':'); if (p[0] != 'de_pie') return
    try {
      event.setCanceled(true)
      yo = c3J().MC.getInstance().player; if (yo == null) return
      dx = Number(yo.getX()) - Number(e.getX()); dz = Number(yo.getZ()) - Number(e.getZ()); d = Math.sqrt(dx * dx + dz * dz)
      ya = Date.now()
      if (d > D.LEJOS || d < 0.75 || global.dpTapa(ya)) return                    // tampoco si uno está parado en el mismo lugar
      n = Number(p[1]); t = ya % 3600000 / 1000; giro = Number(e.getYRot()); luz = Number(event.getPackedLight()); ps = event.getPoseStack(); Eje = c3J().Axis
      if (p[2] == 'atento') {
        k = 'e' + e.getId(); o = D.ojo[k] || (D.ojo[k] = { g: giro, t: ya })
        o.g = global.dpGiro(o.g, d < D.MIRA && d > 0.6 ? Math.atan2(-dx, dz) * 57.2958 : giro, Math.min(1, (ya - o.t) / 1000 * 1.4)); o.t = ya; giro = o.g
      }
      ps.pushPose()
      if (p[2] == 'echado') {
        k = Math.min(1, (Number(e.tickCount) + Number(event.getPartialTick())) / D.CAE); k = k * k * (3 - 2 * k)
        ps.translate(0, 0.3 * k, 0); ps.mulPose(Eje.YP.rotationDegrees(180 - giro)); ps.mulPose(Eje.XP.rotationDegrees(90 * k)); ps.translate(0, -0.95 * k, 0)
      } else {
        ps.mulPose(Eje.YP.rotationDegrees(180 - giro)); ps.mulPose(Eje.ZP.rotationDegrees(0.45 * Math.sin(t * 0.6 + n * 1.7)))       // apenas se balancea: está vivo
      }
      k = 0.97 + 0.01 * (n % 7); ps.scale(k, k, k)
      global.cine3dDesenha('still_' + global.dpFigura(n), '', 0, ps, event.getMultiBufferSource(), p[3] == '1' ? global.dpCarbon(luz) : luz, 655360, '')
      ps.popPose()
    } catch (err) { if (!D.erro) { D.erro = true; console.error('[Historia] standing people: ' + err) } }
  })
}
