package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.UUID;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

/** Costo de una horda sin abrir el juego: cuantas caras se mandan a la placa y cuanto tarda el procesador en armarlas. */
class CostoTest {
    @BeforeAll static void abre() { Datos.carga(); }

    /** n en filas de diez delante de la camara, desde 3,5 bloques: la misma escena que se mide en el juego. */
    static float[][] horda(int n) { float[][] p = new float[n][]; for (int i = 0; i < n; i++) { int c = i % 10, f = i / 10; p[i] = new float[]{(c - 4.5f) * 1.25f + (f % 2 == 1 ? .4f : 0), -1.62f, -(3.5f + f * 1.9f)}; } return p; }

    record Costo(long cuerpo, long sombra, double ms, int[] niveles) {}

    static Costo mide(int n, int calidad, int vueltas) {
        float[][] p = horda(n); float[] d = new float[n]; for (int i = 0; i < n; i++) d[i] = (float) Math.sqrt(p[i][0] * p[i][0] + p[i][2] * p[i][2]); float[] o = d.clone(); Arrays.sort(o); int[] antes = new int[n], nv = new int[n], cuenta = new int[Detalle.NIVELES]; Arrays.fill(antes, -1); Detalle.reparte(o, n, antes, calidad, nv);
        Pose pose = new Pose(); float[] h = new float[Datos.nh * 12]; long cuerpo = 0, sombra = 0, t0 = 0; Datos.Persona[] q = new Datos.Persona[n]; for (int i = 0; i < n; i++) q[i] = Datos.personas[Quien.persona(Quien.semilla(new UUID(i * 7919L + 13, i)))];
        for (int v = -vueltas; v < vueltas; v++) {
            if (v == 0) { t0 = System.nanoTime(); cuerpo = sombra = 0; }
            for (int i = 0; i < n; i++) {
                int l = nv[Arrays.binarySearch(o, d[i])]; if (v == 0) cuenta[l]++; pose.marcha(1, i * .13f); pose.resuelve(q[i].junta, q[i].rigida); float s = 1f; float[] c = {-s, 0, 0, 0, s, 0, 0, 0, -s, p[i][0], p[i][1], p[i][2]}; /* giro 180: mira a la camara */ c[8] = s; c[0] = s; Escritor.porCamara(pose.m, c, h);
                Escritor.vacia(); for (Datos.Malla m : q[i].nivel[l]) cuerpo += Escritor.malla(m, h, 0, -1, 0, 0, -1, 1 / s, true); for (Datos.Malla m : q[i].nivel[Detalle.sombra(l)]) sombra += Escritor.malla(m, h, 0, -1, 0, 0, -1, 1 / s, false);
            }
        }
        return new Costo(cuerpo / vueltas, sombra / vueltas, (System.nanoTime() - t0) / 1e6 / vueltas, cuenta);
    }

    /** Tope de caras con sombra para 100. Los realistas mandaban 21.570, 16.819 y 10.587; el zombi del juego base, 7.200. */
    @Test void unaHordaNoPasaSuPresupuesto() throws IOException {
        StringBuilder t = new StringBuilder(); int[] tope = {14400, 12000, 10400};
        for (int c = 0; c < 3; c++) for (int n : new int[]{30, 100, 250}) { Costo x = mide(n, c, 60); t.append(String.format(java.util.Locale.ROOT, "calidad %d  %3d infectados: %6d caras del cuerpo, %6d de la sombra, %.2f ms, niveles %s%n", c, n, x.cuerpo, x.sombra, x.ms, Arrays.toString(x.niveles))); if (n == 100) assertTrue(x.cuerpo + x.sombra < tope[c], t.toString()); }
        Files.createDirectories(Path.of("build")); Files.writeString(Path.of("build/costo.txt"), t.toString());
    }

    @Test void losCercanosRecibenMasDetalleYElCupoSeRespeta() {
        int n = 250; float[] d = new float[n]; int[] a = new int[n], l = new int[n]; for (int i = 0; i < n; i++) { d[i] = i * .2f; a[i] = -1; }
        for (int c = 0; c < 3; c++) { Detalle.reparte(d, n, a, c, l); int[] k = new int[Detalle.NIVELES]; for (int i = 0; i < n; i++) { if (i > 0) assertTrue(l[i] >= l[i - 1]); k[l[i]]++; } for (int q = 0; q < 4; q++) assertTrue(k[q] <= Detalle.CUPO[c][q], "calidad " + c + " " + Arrays.toString(k)); }
    }

    @Test void enElLimiteNoTitila() { int[] l = new int[1]; Detalle.reparte(new float[]{7.3f}, 1, new int[]{0}, 0, l); assertEquals(0, l[0]); Detalle.reparte(new float[]{7.3f}, 1, new int[]{1}, 0, l); assertEquals(1, l[0]); Detalle.reparte(new float[]{8.5f}, 1, new int[]{0}, 0, l); assertEquals(1, l[0]); }

    @Test void deMilInfectadosCasiNingunoSeRepite() { org.junit.jupiter.api.Assumptions.assumeTrue(Datos.personas.length > 90, "faltan los 16 oficios"); 
        java.util.Set<String> v = new java.util.HashSet<>(); java.util.Set<Integer> p = new java.util.HashSet<>(); java.util.Random r = new java.util.Random(5);
        for (int i = 0; i < 1000; i++) { long s = Quien.semilla(new UUID(r.nextLong(), r.nextLong())); int q = Quien.persona(s); p.add(q); v.add(q + "/" + Quien.espejo(s) + "/" + Quien.rasgo(s, 11, 8) + "/" + Quien.rasgo(s, 13, 8)); }
        assertTrue(p.size() >= 90, "personas usadas " + p.size()); assertTrue(v.size() > 900, "distintos " + v.size());
    }

    @Test void elTiroEnUnoEspejadoPegaDelOtroLado() {
        net.minecraft.world.phys.Vec3 o = net.minecraft.world.phys.Vec3.ZERO; int si = 0; for (double x = .05; x < .3; x += .03) { int a = Zonas.busca(Datos.personas[1], 1, o, 0, 1, 0, new net.minecraft.world.phys.Vec3(x, .3, 5), new net.minecraft.world.phys.Vec3(0, 0, -1)), b = Zonas.busca(Datos.personas[1], -1, o, 0, 1, 0, new net.minecraft.world.phys.Vec3(-x, .3, 5), new net.minecraft.world.phys.Vec3(0, 0, -1)); assertEquals(a, b); if (a > 0) si++; } assertTrue(si > 0);
    }
}
