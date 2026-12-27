// priority: 1100
// Morir y volver (prototipo): los números y las cuentas, sin nada de Minecraft. Se prueban con node. Diseño: docs/arte/mods/muerte.md
// Tiempos en ticks (20 = 1 segundo). Dentro de funciones que se llaman muchas veces va var, no const/let (Rhino).
const MTR = {
  MODO: { story: { precisa: 8, dura: 80, suelo: 1200, guarda: true, debil: 0, fusible: false },
    survivor: { precisa: 12, dura: 60, suelo: 900, guarda: false, debil: 9600, fusible: true },
    final: { precisa: 12, dura: 60, suelo: 600, guarda: false, debil: 0, fusible: false, definitiva: true } },
  // caído: la segunda en 10 minutos dura 25 de cada 45 partes; la tercera es muerte directa
  VENTANA: 12000, SEGUNDA: 25 / 45, GOLPE: 40, LEVANTA: 80, CURA: 120, CURA_CADA: 24000, RINDE: 40, AYUDA: 12, GRUPO: 64,
  VIDA_AMIGO: 6, VIDA_SOLO: 4,
  DIRECTA: /^(outOfWorld|lava|drown|genericKill|infection)$/,
  // agarre
  CHANCE: 0.06, SEGUNDO: 0.3, DIA: 2, DESCANSO: 400, DOS: { precisa: 18, dura: 80 }, MANTIENE: 0.8, MORDIDA: 6, CADA: 2, ATURDE: 20,
  // las cosas
  ZOMBI: 6000, DURO: 24000, CORREA: 30, VIDA: [0, 0, 20, 40], ARMADURA: [0, 0, 2, 4],
  // al despertar
  COMIDA: 14, SATURA: 3, SED: 10, VIDA_DESPIERTA: 10, VIDA_DEBIL: 14, LENTO: -0.1, PROTEGE: 100, COME: 1200
}
global.MTR = MTR
// cuánto aguanta en el piso; 0 = muere en el acto. antes: momentos de las caídas anteriores
MTR.suelo = (modo, antes, ahora) => {
  var n = antes.filter(t => ahora - t < MTR.VENTANA && ahora >= t).length, s = MTR.MODO[modo].suelo
  return n == 0 ? s : n == 1 ? Math.round(s * MTR.SEGUNDA) : 0
}
MTR.recientes = (antes, ahora) => antes.filter(t => ahora - t < MTR.VENTANA && ahora >= t)
// 1 = abrigo y mochila en el piso, 2 = alguien los lleva puestos, 3 = lo mismo, más duro. Vencido vuelve a 1 para siempre
MTR.etapa = b => b.vencido ? 1 : b.t < MTR.ZOMBI ? 1 : b.t < MTR.DURO ? 2 : 3
// el reloj de un bulto un segundo después. Con horda o jefe no pasa de la etapa 1, pero lo que ya se levantó sigue levantado
MTR.reloj = (b, pasa, espera) => {
  if (b.vencido || !pasa) return b.t
  if (espera && b.t < MTR.ZOMBI) return Math.min(b.t + 20, MTR.ZOMBI - 20)
  return Math.min(b.t + 20, MTR.DURO)
}
// ¿se suelta? toques: los que contó el servidor
MTR.suelta = (g, azar) => g.toques >= g.precisa || (g.mantiene && azar < MTR.MANTIENE)
// el servidor acepta un toque cada CADA ticks: ni la demora de la red ni un programa que pulsa solo cambian el resultado
MTR.toque = (g, tick) => { if (tick - g.ult < MTR.CADA) return false; g.ult = tick; g.toques++; return true }
MTR.rumbo = (dx, dz) => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(Math.round(Math.atan2(dx, -dz) * 4 / 3.141592653589793) + 8) % 8]
MTR.barra = (parte, n) => { var k = Math.max(0, Math.min(n, Math.round(parte * n))); return ['|'.repeat(k), '|'.repeat(n - k)] }
// dónde se despierta: radio con fusible, cama, Larkin
MTR.despierta = (radio, usaFusible, cama) => radio == 'lista' || (radio == 'sin_fusible' && !usaFusible) ? 'radio' : cama ? 'cama' : 'larkin'
// dónde caen las cosas: anillos cada vez más lejos hasta que uno sirve. sirve(x, y, z) -> bool
MTR.seguro = (x, y, z, sirve) => {
  for (var r = 0; r <= 64; r += r < 8 ? 1 : 4) {
    for (var i = 0; i < (r ? 16 : 1); i++) {
      var a = i * 0.39269908, X = x + Math.round(Math.sin(a) * r), Z = z + Math.round(Math.cos(a) * r)
      for (var k = 0; k <= 12; k++) { var d = k % 2 ? (k + 1) / 2 : -k / 2; if (sirve(X, y + d, Z)) return [X, y + d, Z] }
    }
  }
  return null
}
