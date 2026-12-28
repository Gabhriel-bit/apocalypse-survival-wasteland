package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

/** El agarre entero sobre la postura de siempre: llega andando, forcejea y muerde, se suelta o se corta en cualquier momento. */
class AgarreTest {
    @BeforeAll static void abre() { Datos.carga(); }
    private static final String[] FIN = {"muerde", "suelta", "corta", ""};

    /** Mayor giro (grados) y mayor corrimiento (metros) de un hueso entre dos cuadros, a 80 por segundo, y donde. */
    private static String corre(Datos.Persona per, String fin, int cuando) {
        Andar a = new Andar(); a.mide(per, 1); Pose p = new Pose(); double z = 0; Toma to = null; float[] antes = null; String mal = null; float gira = 0, corre = 0; a.tick(0, 0, 0, 0, true, 0, 1, per.junta, AndarTest.LISO);
        for (int t = 0; t < 200; t++) {
            double z0 = z; z += t < 40 ? 1.4 / 20 : t < 47 ? .6 / 7 : 0; if (t == 40) to = new Toma(40); if (t == 40 + cuando) to.pasa(fin, t); a.tick(0, 0, z, 0, true, 0, 1, per.junta, AndarTest.LISO);
            for (int s = 1; s <= 4; s++) {
                float pt = s / 4f, w = 0; double cz = z0 + (z - z0) * pt; p.marcha(a.velocidad(pt), a.faseA + (a.fase - a.faseA) * pt); p.mezcla(Datos.CLIPS.get("quieto"), t / 84f, 1 - a.andando(pt), -1);
                if (to != null) w = to.pon(p, t + pt); p.resuelve(per.junta, per.rigida); float cad = p.m[7]; a.piernas(p, per, 0, 0, cz, 0, 1, pt); if (w > 0) Toma.piernas(p, per, w, cad);
                for (int h = 0; t > 20 && h < Datos.nh; h++) for (int i = 0; i < 12; i++) assertTrue(Float.isFinite(p.m[h * 12 + i]));
                float[] m = p.m.clone(); if (antes != null && t > 38) for (int h = 0; h < Datos.nh; h++) {
                    float tr = 0; int o = h * 12; for (int r = 0; r < 3; r++) for (int c = 0; c < 3; c++) tr += m[o + r * 4 + c] * antes[o + r * 4 + c]; float g = (float) Math.toDegrees(Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)))), d = 0;
                    for (int r = 0; r < 3; r++) { float x = -antes[o + r * 4 + 3] + m[o + r * 4 + 3]; for (int c = 0; c < 3; c++) x += (m[o + r * 4 + c] - antes[o + r * 4 + c]) * per.junta[h * 3 + c]; d += x * x; } d = (float) Math.sqrt(d);
                    if (g > gira) { gira = g; if (g > 24) mal = Datos.hueso[h] + " gira " + g + " en " + (t - 40 + pt); } if (d > corre) { corre = d; if (d > .10f) mal = Datos.hueso[h] + " se corre " + d + " en " + (t - 40 + pt); } }
                antes = m;
            }
        }
        assertTrue(to.acabo(200), "no termina: " + fin); return mal;
    }

    @Test void nadaSaltaTermineComoTermine() {
        for (int n : new int[]{0, 17}) for (String f : FIN) for (int c : f.equals("muerde") ? new int[]{60} : new int[]{1, 7, 13, 24, 31, 42, 53, 59}) { String m = corre(Datos.personas[Quien.PRIMERA + n], f, c); assertNull(m, f + " a los " + c + " ticks: " + m); }
    }
    /** Los dientes llegan cuando el servidor hace el daño: 5 ticks despues de perder (AGR.CLAVA). */
    @Test void laMordidaLlegaConElDano() {
        Datos.Persona per = Datos.personas[Quien.PRIMERA]; Pose p = new Pose(); int c = Datos.h("head"); float[] z = new float[25], s = new float[3];
        for (int t = 0; t <= 24; t++) { p.pon(Datos.CLIPS.get("muerde"), Math.min(.9999f, t / 24f)); p.resuelve(per.junta, per.rigida); p.punto(c, per.junta, c, s); z[t] = s[2]; }
        float max = 0; for (float v : z) max = Math.max(max, v); assertTrue(z[5] > max - .03f, "a los 5 ticks " + z[5] + " de " + max); assertTrue(z[0] < max - .1f, "sale desde atras " + z[0] + " de " + max);
    }
    /** En primera persona el ojo del agarrado esta a .68 de los pies del zombi (AGR.DIST): la cara queda siempre a mas de .30, y se mueve sin saltos. */
    @Test void laCaraNoEntraEnLaCamara() {
        Pose p = new Pose(); int c = Datos.h("head"), o = c * 12; float cerca = 9, lejos = 0, salto = 0;
        for (int n : new int[]{0, 17}) for (String clip : new String[]{"agarra", "muerde", "suelta"}) { Datos.Persona per = Datos.personas[Quien.PRIMERA + n]; Datos.Clip k = Datos.CLIPS.get(clip); int cu = (int) (k.segundos * 80); float ant = Float.NaN;
            for (int t = 0; t < cu; t++) {
                p.pon(k, t / (float) cu); p.resuelve(per.junta, per.rigida); Toma.aparta(p, per, .38f, 1); float z = -9; float[] j = per.junta;
                for (int i = 0; i < 4; i++) z = Math.max(z, p.m[o + 8] * (j[c * 3] + (i < 2 ? -.24f : .24f)) + p.m[o + 9] * (j[c * 3 + 1] + (i % 2) * .47f) + p.m[o + 10] * (j[c * 3 + 2] + .27f) + p.m[o + 11]);
                cerca = Math.min(cerca, .68f - z); lejos = Math.max(lejos, .68f - z); if (t > 0) salto = Math.max(salto, Math.abs(z - ant)); ant = z;
            } }
        System.out.println("cara a la camara: de " + cerca + " a " + lejos + " m, mayor paso " + salto); assertTrue(cerca > .30f, "cerca " + cerca); assertTrue(salto < .06f, "salto " + salto);
        for (float z = -1; z < 2; z += .01f) assertTrue(Toma.atras(z + .01f, .38f) >= Toma.atras(z, .38f) - 1e-6f && z - Toma.atras(z, .38f) <= z + 1e-6f);
    }
    @Test void siElAvisoNoLlegaTerminaSolo() { Toma t = new Toma(10); assertFalse(t.acabo(75)); assertTrue(t.acabo(10 + Toma.ESPERA + Toma.SALE)); t = new Toma(10); t.pasa("muerde", 70); t.pasa("mordido", 85); assertEquals(1, t.peso(93), 1e-6); assertTrue(t.acabo(94.1 + Toma.SALE)); }
}
