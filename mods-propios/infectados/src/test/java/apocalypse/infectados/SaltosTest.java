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
}
