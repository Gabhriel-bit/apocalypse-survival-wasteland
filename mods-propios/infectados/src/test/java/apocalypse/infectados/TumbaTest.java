package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

/** El muerto termina acostado en el piso, no apoyado en la cabeza o en un brazo. */
class TumbaTest {
    @BeforeAll static void abre() { Datos.carga(); }

    /** {lo mas bajo del cuerpo, lo mas bajo de la cadera}, en metros, al final de la caida. */
    static float[] queda(Datos.Persona q, String clip, boolean antes) {
        Pose p = new Pose(); p.pon(Datos.CLIPS.get(clip), 1); if (antes) p.raiz[1] += q.alza(clip, 1); else Tumba.pon(p, q, clip, 1, 1); p.resuelve(q.junta, q.rigida); int pel = Datos.h("pelvis"); float a = 9, b = 9;
        for (Datos.Malla m : q.nivel[1]) for (int i = 0; i < m.nv; i++) { int s = m.h0[i] * 12 + 4, t = m.h1[i] * 12 + 4, j = i * 3; float w = m.peso[i], x = m.xyz[j], y = m.xyz[j + 1], z = m.xyz[j + 2], h = w * (p.m[s] * x + p.m[s + 1] * y + p.m[s + 2] * z + p.m[s + 3]) + (1 - w) * (p.m[t] * x + p.m[t + 1] * y + p.m[t + 2] * z + p.m[t + 3]); a = Math.min(a, h); if (m.h0[i] == pel) b = Math.min(b, h); } return new float[]{a, b};
    }

    @Test void laCaderaTerminaEnElPiso() throws Exception {
        List<Float> cad = new ArrayList<>(), hoy = new ArrayList<>(); StringBuilder altos = new StringBuilder(); long t0 = System.nanoTime(); int n = 0;
        for (int i = Quien.PRIMERA; i < Datos.personas.length; i++) { Datos.Persona q = Datos.personas[i]; if (q.oficio.equals("_crawler") || i % 3 != 0) continue; for (String c : new String[]{"muere_atras", "muere_frente"}) { float[] r = queda(q, c, false); n++; cad.add(r[1]); hoy.add(queda(q, c, true)[1]); if (r[1] > .10f) altos.append(q.nombre).append(' ').append(c).append(' ').append(Math.round(r[1] * 100)).append(" cm; "); assertTrue(r[0] > -.05f, q.nombre + " " + c + " atraviesa el piso: " + r[0]); assertTrue(r[1] < .30f, q.nombre + " " + c + " cadera a " + r[1]); } }
        Collections.sort(cad); Collections.sort(hoy); java.nio.file.Files.writeString(java.nio.file.Path.of("build/tumba.txt"), n + " caidas; cadera, mitad y 9 de cada 10: antes " + hoy.get(n / 2) + " y " + hoy.get(n * 9 / 10) + ", ahora " + cad.get(n / 2) + " y " + cad.get(n * 9 / 10) + "; " + (System.nanoTime() - t0) / n / 1000 + " us cada una\naltos: " + altos + "\n");
        assertTrue(cad.get(n * 8 / 10) < .10f, "ocho de cada diez deben quedar a menos de 10 cm: " + altos); assertTrue(hoy.get(n / 2) > .15f, "la comparacion con lo de antes ya no sirve");
    }

    /** De un cuadro al otro el cuerpo no salta. */
    @Test void laCaidaNoPegaSaltos() { for (int i = Quien.PRIMERA; i < Quien.comunes(); i += 17) for (String c : new String[]{"muere_atras", "muere_frente"}) { Datos.Persona q = Datos.personas[i]; Pose p = new Pose(); float s = Datos.CLIPS.get(c).segundos; float[] a = null; for (int k = 0; k <= 60 * s; k++) { p.pon(Datos.CLIPS.get(c), k / (60 * s)); Tumba.pon(p, q, c, k / (60 * s), 1); p.resuelve(q.junta, q.rigida); float[] b = new float[3]; p.punto(Datos.h("pelvis"), q.junta, Datos.h("pelvis"), b); if (a != null) assertTrue(Math.hypot(Math.hypot(b[0] - a[0], b[1] - a[1]), b[2] - a[2]) < .13, q.nombre + " " + c + " cuadro " + k); a = b; } } }
}
