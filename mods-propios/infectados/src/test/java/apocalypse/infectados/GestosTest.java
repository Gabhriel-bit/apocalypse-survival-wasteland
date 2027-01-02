package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

class GestosTest {
    @org.junit.jupiter.api.BeforeAll static void abre() { Datos.carga(); }
    private static Pose quieto() { Pose p = new Pose(); p.pon(Datos.CLIPS.get("quieto"), .3f); return p; }
    private static float dif(Pose a, Pose b, int h) { float d = 0; for (int k = 0; k < 4; k++) d += a.q[h * 4 + k] * b.q[h * 4 + k]; return (float) Math.toDegrees(2 * Math.acos(Math.min(1, Math.abs(d)))); }

    @Test void cadaOficioComunTieneSuGesto() { java.util.Set<String> g = new java.util.HashSet<>(); for (int i = Quien.PRIMERA; i < Quien.comunes(); i++) { String o = Datos.personas[i].oficio; assertNotNull(Gestos.de(o), o); g.add(Gestos.de(o)); } assertTrue(g.size() >= 12, "gestos distintos " + g.size()); }

    @Test void soloQuietoYDeARatos() {
        Pose a = quieto(), b = quieto(); Gestos.pon(b, "obrero", 1.5f, 0, 0); assertArrayEquals(a.q, b.q, 0); int on = 0; for (int i = 0; i < 6000; i++) if (Gestos.peso(i * .05f, .4f) > 0) on++; assertTrue(on > 900 && on < 2000, "ticks con gesto " + on);
    }

    /** Ningun hueso salta entre un tick y el siguiente, las piernas no se enteran y nada pasa del limite de un cuerpo. */
    @Test void entraYSaleSinSaltos() {
        int pelvis = Datos.h("pelvis"), muslo = Datos.h("thigh_l"), pie = Datos.h("foot_r");
        for (int i = Quien.PRIMERA; i < Quien.comunes(); i++) { String o = Datos.personas[i].oficio; Pose z = null, base = quieto(); for (int k = -10; k < 90; k++) { Pose p = quieto(); Gestos.pon(p, o, k * .05f + 11, 0, 1); for (int h : new int[]{pelvis, muslo, pie}) assertEquals(0, dif(p, base, h), .2f, o); if (z != null) for (int h = 0; h < Datos.nh; h++) assertTrue(dif(p, z, h) < 34, o + " hueso " + h + " tick " + k + " salta " + dif(p, z, h)); z = p; } }
    }

    /** Las manos quedan delante del cuerpo o al costado, nunca atravesando la espalda ni por debajo del piso. */
    @Test void lasManosNoAtraviesanElCuerpo() {
        int mI = Datos.h("hand_l"), mD = Datos.h("hand_r"); for (int i = Quien.PRIMERA; i < Quien.comunes(); i++) { Datos.Persona q = Datos.personas[i]; for (int k = 0; k < 68; k++) { Pose p = quieto(); p.endereza(1); Gestos.pon(p, q.oficio, k * .05f, 0, 1); p.resuelve(q.junta, q.rigida); for (int h : new int[]{mI, mD}) { float[] j = q.junta; int s = h * 12; float y = p.m[s + 4] * j[h * 3] + p.m[s + 5] * j[h * 3 + 1] + p.m[s + 6] * j[h * 3 + 2] + p.m[s + 7], z = p.m[s + 8] * j[h * 3] + p.m[s + 9] * j[h * 3 + 1] + p.m[s + 10] * j[h * 3 + 2] + p.m[s + 11]; assertTrue(y > .3f && y < 2.3f, q.oficio + " alto " + y); assertTrue(z > -.35f, q.oficio + " atras " + z); } } }
    }
}
