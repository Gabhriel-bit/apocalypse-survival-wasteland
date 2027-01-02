package apocalypse.infectados;

import java.util.Locale;
import java.util.TreeMap;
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
        double[] c = {24 * U, 32 * U, 28 * U, 4 * U, -4 * U}; if (Math.abs(q.junta[cab * 3 + 1] - c[0]) > .001) c = propia(q, cab);   // seis especiales tienen otras proporciones
        for (int i = 0; i < 8; i++) { double x = ((i & 1) * 8 - 4) * U, y = c[i >> 1 & 1], z = c[3 + (i >> 2)], w = (p.m[h + 4] * x + p.m[h + 5] * y + p.m[h + 6] * z + p.m[h + 7]) * e; lo = Math.min(lo, w); hi = Math.max(hi, w); }
        ojos = (p.m[h + 5] * c[2] + p.m[h + 6] * c[3] + p.m[h + 7]) * e; return new double[]{lo, hi, ojos};
    }
    @org.junit.jupiter.api.BeforeAll static void abre() { Datos.carga(); }
    /** Cabeza de un cuerpo con medidas propias, de su malla: abajo, arriba, ojos (los que brillan, o el medio), adelante y atras. */
    static double[] propia(Datos.Persona q, int cab) {
        double[] r = {9, -9, 0, -9, 9}; double y7 = 0; int n7 = 0; for (Datos.Malla m : q.nivel[1]) for (int i = 0; i < m.nv; i++) if (m.h0[i] == cab && m.peso[i] > .5f) { double y = m.xyz[i * 3 + 1], z = m.xyz[i * 3 + 2]; if (m.capa == 7) { y7 += y; n7++; continue; } r[0] = Math.min(r[0], y); r[1] = Math.max(r[1], y); r[3] = Math.max(r[3], z); r[4] = Math.min(r[4], z); }
        r[2] = n7 > 0 ? y7 / n7 : (r[0] + r[1]) / 2; return r;
    }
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
    /** Quieto, a paso lento y andando: parte de los de ese tipo con los ojos dibujados dentro de la franja, en el peor de los tres casos. {parte, metros que la franja baja del menton} */
    static double[] peor(Tipos.Tipo t, double ojos) {
        double peor = 1, baja = 0; for (float vel : new float[]{0, .6f, 1.2f}) { int n = 0; for (int i = 0; i < 200; i++) { double[] c = cabeza(Datos.personas[Quien.deOficio(t.oficio(), i)], Quien.semilla(new UUID(7, i * 7919L)), vel, (i * .137f) % 1, t); if (Math.abs(c[2] - ojos) < .25) n++; baja += Math.max(0, c[0] - (ojos - .25)) / 600; } peor = Math.min(peor, n / 200.); }
        return new double[]{peor, baja};
    }
    @Test void laCaraDeLosEspecialesCuentaComoCabeza() {
        java.util.List<Tipos.Tipo> l = new java.util.ArrayList<>(Tipos.todos()); l.add(Tipos.cero());
        for (Tipos.Tipo t : l) {
            if (Tipos.rastrero(t)) { org.junit.jupiter.api.Assertions.assertEquals(.64f, Tipos.ojos(t, .64f)); continue; }
            float de = Tipos.ojosDeFabrica(t), a = Tipos.ojos(t, de); assertTrue(a < de, t.oficio() + " no tiene altura propia"); double[] hoy = peor(t, de), con = peor(t, a);
            System.out.printf(Locale.ROOT, "OJOS %-20s %.2f -> %.2f: %.0f%% -> %.0f%%, bajo el menton %.3f m%n", t.oficio(), de, a, hoy[0] * 100, con[0] * 100, con[1]);
            // la cabeza del Mutant Brute mide dos metros y la franja medio: no entra toda
            assertTrue(con[0] >= (t.oficio().equals("_mutant_brute") ? .8 : .94), t.oficio() + " solo " + con[0]); assertTrue(con[1] < .03, t.oficio() + " baja del menton " + con[1]);
        }
    }
    @Test void losBebesYLosAgrandadosQuedanComoEstan() { for (float y : new float[]{.93f, .3f, 1.6f, 2.6f}) org.junit.jupiter.api.Assertions.assertEquals(y, Tipos.ojos(Tipos.de("minecraft:zombie_villager"), y)); org.junit.jupiter.api.Assertions.assertEquals(1.74f, Tipos.ojos(null, 1.74f)); }
}
