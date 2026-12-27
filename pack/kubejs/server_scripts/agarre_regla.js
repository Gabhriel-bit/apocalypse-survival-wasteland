// priority: 900
// Agarre con mordida: los números y las cuentas, sin nada de Minecraft. Se prueban con node (testes/unit/agarre.test.js).
// Tiempos en ticks (20 = 1 segundo). DIA es el del panel ("Day N").
const AGR = {
  CHANCE: 0.06, DIA: 2, DURA: 60, TOQUES: 12, CADA: 2,
  MANTIENE: 0.8, SOSTIENE: 40,          // mantener la tecla: al menos 40 de los 60 ticks, y entonces 80 %
  MORDIDA: 6, CLAVA: 5, SUELTA: 15,     // desde que pierde: cuándo se ven los dientes en el hombro (ahí cae el daño) y cuándo lo suelta
  ATURDE: 20, DESCANSO: 400, MAXIMO: 1, // de frente entra uno solo; el tope aprobado, para cuando estén las otras formas, es dos
  DIST: 0.68, LLEGA: 7, SALE: 7, EMPUJA: 0.38,   // se arrima y sale empujado por la misma curva que el dibujo
   FRENTE: 60, ALTO: 0.6, LEJOS: 2
}
global.AGR = AGR
// el servidor acepta un toque cada CADA ticks: ni la demora de la red ni un programa que pulsa solo cambian el resultado
AGR.tecla = (g, baja, tick) => { g.aperta = baja; if (!baja || tick - g.ult < AGR.CADA) return false; g.ult = tick; g.toques++; return true }
AGR.pasa = g => { if (g.aperta) g.sosten++ }
// qué toca ahora: '' sigue, 'suelta', 'muerde'
AGR.resuelve = (g, tick, azar) => g.toques >= AGR.TOQUES ? 'suelta' : tick < g.fim ? '' : g.sosten >= AGR.SOSTIENE && azar < AGR.MANTIENE ? 'suelta' : 'muerde'
AGR.curva = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x) }
// grados entre hacia dónde mira y dónde está el otro, 0 a 180
AGR.angulo = (yaw, dx, dz) => { var a = Math.atan2(-dx, dz) * 57.29577951 - yaw; a = ((a % 360) + 540) % 360 - 180; return Math.abs(a) }
AGR.barra = (parte, n) => { var k = Math.max(0, Math.min(n, Math.round(parte * n))); return ['|'.repeat(k), '|'.repeat(n - k)] }
