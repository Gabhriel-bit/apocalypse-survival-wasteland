package apocalypse.infectados;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Que parte de la cabeza dibujada entra en la franja que TaCZ cuenta como tiro a la cabeza: altura de los ojos, 25 cm para arriba y para abajo. */
class OjosTest {
    static double[] cabeza(Datos.Persona q, long s, float vel, float fase) { return cabeza(q, s, vel, fase, null); }
    static double[] cabeza(Datos.Persona q, long s, float vel, float fase, Tipos.Tipo t) {
        Pose p = new Pose(); Datos.Clip quieto = Datos.CLIPS.get("quieto"); int espina = Datos.h("spine"), pecho = Datos.h("chest"), cuello = Datos.h("neck"), cab = Datos.h("head"); p.marcha(vel, fase); float k = vel < .1f ? 1 : 0; p.mezcla(quieto, fase, k, -1); p.endereza(k);
        p.gira(espina, Quien.rasgo(s, 20, 9) - 3, Quien.rasgo(s, 21, 11) - 5); p.ladea(cuello, (Quien.rasgo(s, 22, 21) - 10) * .9f); p.gira(cab, Quien.rasgo(s, 23, 15) - 7, 0); if (t != null) { p.gira(espina, t.espina() * .6f, 0); p.gira(pecho, t.espina() * .4f, 0); p.gira(cuello, -t.espina() * .5f + t.cabeza(), 0); } p.nivela(17, 34, 15); p.resuelve(q.junta, q.rigida);
        float U = .9375f / 16, e = Quien.escala(s) * (t == null ? 1 : t.escala()); int h = cab * 12; double lo = 9, hi = -9, ojos = 0;
        for (int i = 0; i < 8; i++) { double x = ((i & 1) * 8 - 4) * U, y = (24 + (i >> 1 & 1) * 8) * U, z = ((i >> 2) * 8 - 4) * U, w = (p.m[h + 4] * x + p.m[h + 5] * y + p.m[h + 6] * z + p.m[h + 7]) * e; lo = Math.min(lo, w); hi = Math.max(hi, w); }
        ojos = (p.m[h + 5] * 28 * U + p.m[h + 6] * 4 * U + p.m[h + 7]) * e; double oz = (p.m[h + 6] * -8 * U) * e + ojos; return new double[]{lo, hi, ojos, oz};
    }
    @org.junit.jupiter.api.BeforeAll static void abre() { Datos.carga(); }
    /** Parte de los infectados con los ojos dibujados dentro de la franja, si los de la entidad estan a esa altura. */
    static double dentro(float vel, double ojos) {
        int n = 0; for (int i = 0; i < 400; i++) { long s = Quien.semilla(new UUID(7, i * 7919L)); if (Math.abs(cabeza(Datos.personas[Quien.persona(s)], s, vel, (i * .137f) % 1)[2] - ojos) < .25) n++; } return n / 400.;
    }
    @Test void apuntarALaCaraCuentaComoCabeza() {
        for (float vel : new float[]{0, .6f, 1.2f, 2.3f}) { double d = dentro(vel, Miembros.OJOS), antes = dentro(vel, Miembros.DE_PIE); System.out.printf("vel %.1f: %.0f%% (antes %.0f%%)%n", vel, d * 100, antes * 100); assertTrue(d >= .95, "a " + vel + " m/s solo " + d); assertTrue(antes < .7, "la prueba no distingue la altura de fabrica"); }
    }
    @Test void elPechoNoCuentaComoCabeza() {
        for (float vel : new float[]{0, .6f, 1.2f, 2.3f}) { double de = 0; for (int i = 0; i < 400; i++) { long s = Quien.semilla(new UUID(7, i * 7919L)); de += Math.max(0, cabeza(Datos.personas[Quien.persona(s)], s, vel, (i * .137f) % 1)[0] - (Miembros.OJOS - .25)); } assertTrue(de / 400 < .03, "la franja baja " + de / 400 + " m del menton, a " + vel + " m/s"); }
    }
}
