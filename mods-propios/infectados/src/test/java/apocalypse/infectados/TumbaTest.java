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

    /** Lo mas bajo de esas partes del cuerpo en el momento k de la caida, en metros. */
    static float bajo(Datos.Persona q, String clip, float k, String... partes) {
        Pose p = new Pose(); p.pon(Datos.CLIPS.get(clip), k); Tumba.pon(p, q, clip, k, 1); p.resuelve(q.junta, q.rigida); float a = 9;
        for (String parte : partes) { int h = Datos.h(parte), s = h * 12 + 4; for (Datos.Malla m : q.nivel[1]) for (int i = 0; i < m.nv; i++) if (m.h0[i] == h) { int j = i * 3; a = Math.min(a, p.m[s] * m.xyz[j] + p.m[s + 1] * m.xyz[j + 1] + p.m[s + 2] * m.xyz[j + 2] + p.m[s + 3]); } }
        return a;
    }

    /** Boca abajo no queda como un bote: con la caida casi terminada, y antes del humo, el pecho y las piernas ya estan en el piso. */
    @Test void bocaAbajoLlegaEnteroAlPiso() throws Exception {
        List<Float> pies = new ArrayList<>(), pecho = new ArrayList<>(); StringBuilder altos = new StringBuilder();
        for (int i = Quien.PRIMERA; i < Quien.comunes(); i += 3) { Datos.Persona q = Datos.personas[i]; float a = Math.max(bajo(q, "muere_frente", .84f, "calf_l", "foot_l"), bajo(q, "muere_frente", .84f, "calf_r", "foot_r")), b = bajo(q, "muere_frente", .84f, "chest"); pies.add(a); pecho.add(b); if (a > .08f || b > .08f) altos.append(q.nombre).append(" pies ").append(Math.round(a * 100)).append(" pecho ").append(Math.round(b * 100)).append("; "); }
        Collections.sort(pies); Collections.sort(pecho); int n = pies.size(); String r = n + " personas; mitad, 9 de cada 10 y la peor: pies " + pies.get(n / 2) + " " + pies.get(n * 9 / 10) + " " + pies.get(n - 1) + ", pecho " + pecho.get(n / 2) + " " + pecho.get(n * 9 / 10) + " " + pecho.get(n - 1) + "; altos: " + altos;
        java.nio.file.Files.writeString(java.nio.file.Path.of("build/boca_abajo.txt"), r); assertTrue(pies.get(n * 9 / 10) < .10f && pecho.get(n * 9 / 10) < .10f, r);
    }

    static Datos.Persona de(String n) { for (Datos.Persona q : Datos.personas) if (q.nombre.equals(n)) return q; throw new AssertionError("ya no existe " + n); }
    /** Cada uno cae para el lado que le queda bien: el gigante y el Mutant Brute de espaldas, el Split Head segun la variante, los demas al azar. */
    @Test void cadaTipoCaeParaSuLado() {
        for (float a : new float[]{0, .3f, .49f, .5f, .8f, 1}) { for (String n : new String[]{"mutant_zombie_1", "mutant_brute_2", "split_head_zombie_3", "split_head_zombie_4"}) assertEquals("muere_atras", Tumba.cual(de(n), a), n); for (String n : new String[]{"split_head_zombie_1", "split_head_zombie_2"}) assertEquals("muere_frente", Tumba.cual(de(n), a), n); assertEquals(a < .5f ? "muere_atras" : "muere_frente", Tumba.cual(de("vecino_1"), a)); }
    }

    /** El dibujo pregunta una sola vez para que lado cae: si otra linea vuelve a mirar el azar, planta los pies de la otra caida. */
    @Test void elDibujoUsaLaCaidaElegida() throws Exception { String s = java.nio.file.Files.readString(java.nio.file.Path.of("src/main/java/apocalypse/infectados/cliente/RenderInfectado.java")); assertTrue(s.contains("Tumba.cual(per, des)")); assertFalse(java.util.regex.Pattern.compile("des\\s*(<|>=)\\s*\\.5f").matcher(s).find()); }

    /** Los dedos no atraviesan el piso mientras cae: se mide con la malla de cerca, que es la que se ve. */
    @Test void losDedosNoSeHunden() {
        StringBuilder mal = new StringBuilder(); int n = 0, h = 0;
        for (int i = Quien.PRIMERA; i < Datos.personas.length; i += 5) { Datos.Persona q = Datos.personas[i]; if (q.oficio.equals("_crawler")) continue;
            for (String c : new String[]{"muere_atras", "muere_frente"}) { if (!c.equals(Tumba.cual(q, c.equals("muere_atras") ? 0 : 1))) continue; float peor = 0; n++;
                for (int k = 0; k <= 36; k++) { Pose p = new Pose(); p.pon(Datos.CLIPS.get(c), k / 36f); Tumba.pon(p, q, c, k / 36f, 1); p.resuelve(q.junta, q.rigida); peor = Math.min(peor, fondo(p, q)); }
                if (peor < -.03f) { h++; mal.append(q.nombre).append(' ').append(c).append(' ').append(Math.round(peor * 1000)).append("mm; "); } } }
        assertTrue(h == 0, h + " de " + n + ": " + mal);
    }
    static float fondo(Pose p, Datos.Persona q) { float a = 9; for (Datos.Malla m : q.nivel[0]) for (int i = 0; i < m.nv; i++) { int s = m.h0[i] * 12 + 4, t = m.h1[i] * 12 + 4, j = i * 3; float w = m.peso[i], x = m.xyz[j], y = m.xyz[j + 1], z = m.xyz[j + 2]; a = Math.min(a, w * (p.m[s] * x + p.m[s + 1] * y + p.m[s + 2] * z + p.m[s + 3]) + (1 - w) * (p.m[t] * x + p.m[t + 1] * y + p.m[t + 2] * z + p.m[t + 3])); } return a; }

    /** Cayendo de espaldas la pierna deja de llegar al pie clavado: el pie se estira con ella, no salta a pararse en la punta. */
    @Test void elPieNoSaltaCuandoLaPiernaNoLlega() {
        for (String n : new String[]{"vecino_1", "granjero_1", "zombie_brute_1"}) for (int l = 0; l < 2; l++) for (float fase : new float[]{.3f, .42f, .5f}) { Datos.Persona q = de(n); int h = Datos.h(l == 0 ? "foot_l" : "foot_r") * 12; float antes = 0;
            for (int k = 0; k <= 160; k++) { Pose p = new Pose(); p.pon(Datos.CLIPS.get("muere_atras"), fase); p.resuelve(q.junta, q.rigida); p.pierna(l, q, l == 0 ? .1f : -.1f, 0, k * .005f, 0, 0, 0); float a = (float) Math.toDegrees(Math.atan2(p.m[h + 9], p.m[h + 10])); if (k > 0) assertTrue(Math.abs(a - antes) < 14, n + " pierna " + l + " fase " + fase + " a " + k * .5f + " cm: de " + antes + " a " + a + " grados"); antes = a; } }
    }
}
