// Apocalypse Survival - la mano se mueve según la herramienta al desarmar. Primera persona, solo dibujo.
// El servidor llama a global.herramientaMano(player, herramienta, ticks) una vez al empezar y con 0 ticks si se corta. Nada por tick.
global.HER_MANO = { h: false, desde: 0, hasta: 0, J: false, err: 0 }
global.HER_PERIODO = { palanca: 1500, martillo: 720, sierra: 460, destornillador: 950, llave: 1150, tijera: 620 }      // milisegundos por movimiento

function herSuave(u) { return u * u * (3 - 2 * u) }
// Punto por donde pasa el eje de la herramienta en la mano: girar en Y ahí es girar sobre el propio eje
global.HER_PUNO = [0.6475, -0.52, -0.6825]
// posición en bloques y giro en grados. u = 0..1 dentro del movimiento; empieza y termina igual, así se repite sin salto.
// La punta no puede salir de la pantalla: lo comprueba testes/unit/herramientas.test.js
function herPose(h, u) {
  var o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 }, s = Math.sin(u * 6.2832), k
  if (h == 'palanca') { k = u < 0.72 ? herSuave(u / 0.72) : 1 - herSuave((u - 0.72) / 0.28); o.rx = -30 * k + (u < 0.72 ? 1.2 * Math.sin(u * 60) * k : 0); o.y = -0.10 * k; o.z = 0.06 * k }        // aprieta despacio, tiembla y cede
  if (h == 'martillo') { k = u < 0.55 ? herSuave(u / 0.55) : 1 - Math.min(1, (u - 0.55) / 0.13); o.rx = 24 * k - (u > 0.68 ? 14 * Math.sin((u - 0.68) / 0.32 * 3.1416) : 0); o.rz = 12 * k; o.x = -0.10 * k; o.y = 0.06 * k }
  if (h == 'sierra') { o.z = -0.08 - 0.12 * s; o.x = -0.13 - 0.03 * s; o.y = -0.02 + 0.02 * Math.cos(u * 6.2832); o.rx = -4 * s }
  if (h == 'destornillador') { k = u < 0.65 ? herSuave(u / 0.65) : 1 - herSuave((u - 0.65) / 0.35); o.rx = -48; o.ry = -150 * k; o.x = -0.14; o.y = 0.18; o.z = -0.05 * k }      // apunta al mueble y gira sobre su eje
  if (h == 'llave') { k = u < 0.6 ? herSuave(u / 0.6) : 1 - herSuave((u - 0.6) / 0.4); o.rx = -14; o.rz = 48 * k - 6; o.x = -0.02; o.y = 0.08 * k }
  if (h == 'tijera') { k = 0.5 - 0.5 * Math.cos(u * 6.2832); o.ry = 14 * k; o.rx = -8 * k; o.z = -0.10 * k }
  return o
}
// intensidad: entra en 160 ms y sale en 160 ms
function herFuerza(agora, desde, hasta) { return Math.max(0, Math.min(1, (agora - desde) / 160, (hasta - agora) / 160)) }
global.HER_POSE = herPose; global.HER_FUERZA = herFuerza

global.herramientaMano = (player, herramienta, ticks) => { player.sendData('apoc_mano', { h: String(herramienta), t: Math.max(0, Math.round(Number(ticks))) }) }

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderHandEvent', event => {
    var M = global.HER_MANO
    if (!M.h || M.err > 2) return
    try {
      var ya = Date.now(), f = herFuerza(ya, M.desde, M.hasta)
      if (ya > M.hasta) { M.h = false; return }
      if (String(event.getHand()) != 'MAIN_HAND') return
      if (!M.J) M.J = Java.loadClass('com.mojang.math.Axis')
      var p = herPose(M.h, ((ya - M.desde) % global.HER_PERIODO[M.h]) / global.HER_PERIODO[M.h]), s = event.getPoseStack()
      s.translate(p.x * f, p.y * f, p.z * f)
      var c = global.HER_PUNO; s.translate(c[0], c[1], c[2])
      if (p.rx) s.mulPose(M.J.XP.rotationDegrees(p.rx * f))
      if (p.ry) s.mulPose(M.J.YP.rotationDegrees(p.ry * f))
      if (p.rz) s.mulPose(M.J.ZP.rotationDegrees(p.rz * f))
      s.translate(-c[0], -c[1], -c[2])
    } catch (e) { M.err++; console.error('[Apocalypse] herramienta en la mano: ' + e) }
  })
}
