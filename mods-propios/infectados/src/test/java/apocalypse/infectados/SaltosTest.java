package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

/** Ningun hueso de la pierna puede dar un salto de un cuadro al otro. Corriendo, la canilla izquierda se daba vuelta 180 grados. */
class SaltosTest {
    private static final String[] HUESOS = {"thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"};
    @BeforeAll static void abre() { Datos.carga(); }

    /** Mayor giro de un hueso entre dos cuadros, en grados, a 80 cuadros por segundo. */
    private static float[] peor(Datos.Persona per, float inicio, float zancada, double[] vel) {
        Andar a = new Andar(); a.inicio = inicio; a.zancada = zancada; a.mide(per, 1); Pose p = new Pose(); double z = 0; float[][] antes = new float[6][]; float[] peor = new float[6]; a.tick(0, 0, 0, 0, true, 0, 1, per.junta, AndarTest.LISO);
        for (int t = 0; t < vel.length; t++) {
            double z0 = z; z += vel[t] / 20; a.tick(0, 0, z, 0, true, 0, 1, per.junta, AndarTest.LISO);
            for (int s = 1; s <= 4; s++) {
                float pt = s / 4f; p.marcha(a.velocidad(pt), a.faseA + (a.fase - a.faseA) * pt); p.resuelve(per.junta, per.rigida); a.piernas(p, per, 0, 0, z0 + (z - z0) * pt, 0, 1, pt);
                for (int h = 0; h < 6; h++) { int k = Datos.h(HUESOS[h]) * 12; float[] m = new float[9]; for (int r = 0; r < 3; r++) System.arraycopy(p.m, k + r * 4, m, r * 3, 3); if (antes[h] != null && t > 20) { float tr = 0; for (int i = 0; i < 9; i++) tr += m[i] * antes[h][i]; peor[h] = Math.max(peor[h], (float) Math.toDegrees(Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))))); } antes[h] = m; }
            }
        }
        return peor;
    }

    @Test void ningunHuesoSaltaAVelocidadPareja() {
        for (double v : new double[]{.3, .8, 1.5, 2.33, 3}) for (int n = 0; n < 6; n++) { double[] q = new double[140]; java.util.Arrays.fill(q, v); float[] r = peor(Datos.personas[Quien.PRIMERA + n * 9], n / 6f, .93f + n * .025f, q); for (int h = 0; h < 6; h++) assertTrue(r[h] < 30, v + " m/s " + HUESOS[h] + " salta " + r[h] + " grados"); }
    }

    @Test void alArrancarYFrenarTampocoSeDaVuelta() {
        double[] q = new double[240]; for (int t = 0; t < q.length; t++) q[t] = t % 60 < 35 ? 2.33 : 0; float[] r = peor(Datos.personas[Quien.PRIMERA], 0, 1, q); for (int h = 0; h < 6; h++) assertTrue(r[h] < 30, HUESOS[h] + " salta " + r[h] + " grados");
    }

    /** El que se arrastra: el ciclo sale de los metros recorridos, no del paso del momento por todo lo caminado. */
    @Test void elCaminoRecorridoNoSaltaAlCambiarLaVelocidad() {
        Andar a = new Andar(); Datos.Persona per = Datos.personas[Quien.PRIMERA]; double z = 0; a.tick(0, 0, 0, 0, true, 0, 1, per.junta, AndarTest.LISO);
        for (int t = 0; t < 400; t++) { double d = (t % 40 < 20 ? .3 : 1.2) / 20; z += d; a.tick(0, 0, z, 0, true, 0, 1, per.junta, AndarTest.LISO); assertEquals(d, a.camino - a.caminoA, 1e-3); }
    }

    /** El rastrero: al pasar la mano hacia atras, el brazo se daba vuelta 176 grados en un cuadro. */
    @Test void elBrazoDelRastreroNoSeDaVuelta() {
        String[] H = {"uarm_l", "farm_l", "uarm_r", "farm_r"}; int n = 0;
        for (Datos.Persona q : Datos.personas) if (q.oficio.equals("_crawler")) for (float des = 0; des < 1; des += .25f) { n++; float[][] antes = new float[4][];
            for (int c = 0; c <= 240; c++) {
                float t = c / 60f, fase = t / Pose.CICLO_CUATRO + des; Pose p = new Pose(); p.cuatro(fase, t + des * 9, 0, 0, 0); p.resuelve(q.junta, q.rigida); p.apoya(q.nivel[1], true); p.manos(q, fase, 0, 0, 0, 0, 1);
                for (int h = 0; h < 4; h++) { int k = Datos.h(H[h]) * 12; float[] m = new float[9]; for (int r = 0; r < 3; r++) System.arraycopy(p.m, k + r * 4, m, r * 3, 3); if (antes[h] != null) { float tr = 0; for (int i = 0; i < 9; i++) tr += m[i] * antes[h][i]; double g = Math.toDegrees(Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2)))); assertTrue(g < 40, q.nombre + " " + H[h] + " salta " + g + " grados en " + c); } antes[h] = m; }
            } } assertTrue(n > 0);
    }

    /** El golpe pesado: los brazos llegan abajo en el momento del daño, no antes, y no bajan en camara lenta. */
    @Test void elGolpePesadoLlegaConElDano() {
        for (String o : new String[]{"_zombie_brute", "_mutant_brute", "_rotten_mutant"}) { int[] g = Tipos.golpe(o); assertEquals(-1, Tipos.golpe(g, g[0] / (float) g[1])[1], .01f, o); assertTrue(Tipos.golpe(g, (g[0] - 1f) / g[1])[1] > -.2f, o + " se ve llegar antes del daño"); assertEquals(1, Tipos.golpe(g, (g[0] - 4.1f) / g[1])[1], .01f, o + " empieza a bajar demasiado pronto"); }
    }

    /** Borde del puno que apoya, del que se arrastra a esa fase, con el avance sumado. */
    private static double[] puno(Pose p, Datos.Persona per, float fase, int falta, float golpe, char lado) {
        p.gatea(fase, 0, falta, golpe, 1, 0); p.raiz[1] += per.alza("gatea", 0); p.resuelve(per.junta, per.rigida); p.tira(per, fase, falta, golpe, 1, 0);
        int h = Datos.h("farm_" + lado), s = h * 12; double u = .9375 / 16, x = per.junta[h * 3], y = per.junta[h * 3 + 1] - 6 * u, z = per.junta[h * 3 + 2] - 2 * u; double[] r = new double[3]; for (int i = 0; i < 3; i++) r[i] = p.m[s + i * 4] * x + p.m[s + i * 4 + 1] * y + p.m[s + i * 4 + 2] * z + p.m[s + i * 4 + 3]; r[2] += fase * Pose.CICLO_GATEA; return r;
    }

    /** Sin una pierna avanza porque tira con las manos: antes pasaban a 19 cm del piso. */
    @Test void elQueSeArrastraClavaLaManoEnElPiso() {
        for (int n = 0; n < 6; n++) { Datos.Persona per = Datos.personas[Quien.PRIMERA + n * 9]; Pose p = new Pose(); double[] a = null; for (float f = .04f; f < .47f; f += .02f) { double[] b = puno(p, per, f, 1 << Datos.PANT_I, 0, 'l'); assertTrue(Math.abs(b[1]) < .02, per.oficio + ": la mano queda a " + b[1] + " en " + f); if (a != null) assertTrue(Math.hypot(b[0] - a[0], b[2] - a[2]) < .006, per.oficio + ": la mano apoyada se corre en " + f); a = b; } }
    }

    /** Pega con el brazo que le queda y el otro sigue apoyado. */
    @Test void elQueSeArrastraPegaConElBrazoQueTiene() {
        Datos.Persona per = Datos.personas[Quien.PRIMERA]; int pierna = 1 << Datos.PANT_I, brazo = 1 << Datos.BRAZO_D | 1 << Datos.ANTE_D; Pose p = new Pose();
        assertTrue(puno(p, per, .25f, pierna, 1, 'r')[1] > .4, "la derecha sube"); assertTrue(Math.abs(puno(p, per, .25f, pierna, 1, 'l')[1]) < .02, "la izquierda sigue apoyada"); assertTrue(puno(p, per, .25f, pierna | brazo, 1, 'l')[1] > .4, "sin la derecha pega con la izquierda");
    }

    /** La zona de impacto usa la misma pose que se dibuja: un tiro al puno apoyado tiene que darle al antebrazo. */
    @Test void elTiroALaManoApoyadaLeDaAlBrazo() {
        int bien = 0, n = 0; for (int q = 0; q < 6; q++) { Datos.Persona per = Datos.personas[Quien.PRIMERA + q * 9]; double[] b = puno(new Pose(), per, .25f, 1 << Datos.PANT_I, 0, 'l'); double z = b[2] - .25 * Pose.CICLO_GATEA;
            for (double x = -.08; x < .09; x += .04) for (double y = .02; y < .15; y += .04) { n++; if (Zonas.busca(per, 1, net.minecraft.world.phys.Vec3.ZERO, 0, 1, 1 << Datos.PANT_I, new net.minecraft.world.phys.Vec3(b[0] + x, y, z + 2), new net.minecraft.world.phys.Vec3(0, 0, -1)) == Datos.ANTE_I) bien++; } }
        assertTrue(bien > n * .85, bien + " de " + n);
    }

    /** Al frenar, el pie que quedo adelante se acomoda: el talon no puede levantarse de golpe. */
    @Test void alFrenarElTalonSubeDeAPoco() {
        Andar a = new Andar(); Datos.Persona per = Datos.personas[Quien.PRIMERA]; double z = 0, q = 1.6; a.tick(0, 0, 0, 0, true, 0, 1, per.junta, AndarTest.LISO); double[] r = new double[5]; double peor = 0; int pasos = 0;
        for (int t = 0; t < 90; t++) { if (t >= 50) q *= .55; z += q / 20; a.tick(0, 0, z, 0, true, 0, 1, per.junta, AndarTest.LISO); for (int l = 0; l < 2; l++) { Andar.Pie k = a.pie[l]; if (t < 52 || !k.vuela || k.ua > 0 || k.suave < 1.2f) continue; k.mira(0, r); double i = r[4]; k.mira(1 / 3f, r); peor = Math.max(peor, Math.abs(r[4] - i)); pasos++; } }
        assertTrue(pasos > 0, "no dio ningun paso al frenar");
        assertTrue(peor < 3, "el pie gira " + peor + " grados en un cuadro");
    }
}
