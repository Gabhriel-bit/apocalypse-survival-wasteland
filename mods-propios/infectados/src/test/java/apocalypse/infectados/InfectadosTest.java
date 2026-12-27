package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import net.minecraft.world.phys.Vec3;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class InfectadosTest {
    @BeforeAll static void abre() { Datos.carga(); }

    @Test void losTresPuntosTienenCuatroNivelesCadaVezMasLivianos() {
        assertTrue(Datos.personas.length >= 4, "personas " + Datos.personas.length);
        for (Datos.Persona p : Datos.personas) { int antes = Integer.MAX_VALUE; assertEquals(Detalle.NIVELES, p.nivel.length); for (Datos.Malla[] l : p.nivel) { int n = 0; for (Datos.Malla m : l) n += m.nc; assertTrue(n <= antes, p.nombre); antes = n; } }
    }

    @Test void lasMallasNoSalenDeSusLimites() {
        for (Datos.Persona p : Datos.personas) for (Datos.Malla[] l : p.nivel) for (Datos.Malla m : l) {
            for (int i : m.ind) assertTrue(i >= 0 && i < m.nv); for (float u : m.uv) assertTrue(u >= 0 && u <= 1); for (byte b : m.pieza) assertTrue(b >= 0 && b < Datos.PIEZAS); for (int i = 0; i < m.nv; i++) assertTrue(m.h0[i] < Datos.nh && m.h1[i] < Datos.nh && m.peso[i] >= .49f && m.peso[i] <= 1.001f);
        }
    }

    @Test void cadaCorteTieneMunonYTapa() { for (Datos.Persona p : Datos.personas) for (int k = 1; k < Datos.PIEZAS; k++) for (int s = 0; s < 2; s++) assertTrue(p.munon[k][s].nc > 0, p.nombre + " pieza " + k); }

    @Test void estanTodasLasAnimaciones() { for (String c : new String[]{"quieto", "arrastra", "ataque", "golpe_cabeza", "golpe_torso", "golpe_izq", "golpe_der", "golpe_pierna", "muere_frente", "muere_atras", "gatea"}) assertNotNull(Datos.CLIPS.get(c), c); }

    @Test void enReposoLasMatricesSonIdentidad() {
        Pose p = new Pose(); for (int i = 0; i < Datos.nh; i++) p.q[i * 4 + 3] = 1; p.resuelve(Datos.junta); float[] id = {1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0}; for (int i = 0; i < p.m.length; i++) assertEquals(id[i % 12], p.m[i], 1e-5);
    }

    /** Alto real del cuerpo en cada clip: nadie se hunde ni flota. */
    @Test void elCuerpoQuedaSobreElPiso() {
        for (String c : new String[]{"quieto", "arrastra", "gatea", "muere_frente", "muere_atras"}) for (Datos.Persona q : Datos.personas) for (float f = 0; f <= 1; f += .125f) {
            if (c.equals("gatea") && q.oficio.startsWith("_") && !q.oficio.equals("_crawler")) continue;   // los especiales no pierden las piernas: solo gatea el que ya anda asi
            Pose p = new Pose(); p.pon(Datos.CLIPS.get(c), f); if (c.equals("gatea") || c.startsWith("muere")) p.raiz[1] += q.alza(c, f); p.resuelve(q.junta, q.rigida); double min = 9;
            for (Datos.Malla m : q.nivel[1]) for (int i = 0; i < m.nv; i++) { int s = m.h0[i] * 12 + 4, t = m.h1[i] * 12 + 4, j = i * 3; double w = m.peso[i], x = m.xyz[j], y = m.xyz[j + 1], z = m.xyz[j + 2]; min = Math.min(min, w * (p.m[s] * x + p.m[s + 1] * y + p.m[s + 2] * z + p.m[s + 3]) + (1 - w) * (p.m[t] * x + p.m[t + 1] * y + p.m[t + 2] * z + p.m[t + 3])); }
            assertTrue(min > -.09 && min < .09, q.nombre + " " + c + " " + f + " piso " + min);
        }
    }

    @Test void sinBrazoTampocoHayAntebrazo() { int m = 1 << Datos.BRAZO_I; assertTrue(Datos.falta(m, Datos.ANTE_I)); assertFalse(Datos.falta(m, Datos.ANTE_D)); assertFalse(Datos.sinPierna(m)); assertTrue(Datos.sinPierna(1 << Datos.PANT_D)); }

    private static int tiro(float giro, double lado, double alto, int falta) { // parado adelante, a 5 bloques. giro 0 mira a +Z
        Vec3 pos = new Vec3(10, 64, -3); double a = Math.toRadians(giro); Vec3 fr = new Vec3(-Math.sin(a), 0, Math.cos(a)), izq = new Vec3(Math.cos(a), 0, Math.sin(a)); return Zonas.busca(Datos.personas[1], 1, pos, giro, 1, falta, pos.add(fr.scale(5)).add(izq.scale(lado)).add(0, alto, 0), fr.reverse());
    }

    @Test void elDisparoEncuentraLaZonaEnCualquierGiro() {
        for (float g = -180; g < 180; g += 45) {
            assertEquals(0, tiro(g, 0, 1.15, 0), "torso " + g); int c = -1; for (double y = 1.4; y < 1.8 && c != Datos.CABEZA; y += .04) c = tiro(g, 0, y, 0); assertEquals(Datos.CABEZA, c, "cabeza " + g);
            boolean i = false, d = false; for (double x = .05; x < .3; x += .03) { int a = tiro(g, x, .3, 0), b = tiro(g, -x, .3, 0); i |= a == Datos.PANT_I; d |= b == Datos.PANT_D; assertNotEquals(Datos.PANT_D, a); assertNotEquals(Datos.PANT_I, b); } assertTrue(i && d, "piernas " + g);
        }
    }

    @Test void pasarLejosNoCuenta() { assertEquals(-1, tiro(0, 1.2, 1, 0)); }

    @Test void loQueYaFaltaNoSeVuelveAGolpear() { int f = 1 << Datos.CABEZA; for (double y = 1.3; y < 2; y += .05) assertNotEquals(Datos.CABEZA, tiro(0, 0, y, f)); }

    /** Los espejados salian negros con shader: la normal que se deduce del orden de los vertices tiene que mirar igual que la escrita. */
    @Test void elEspejadoNoQuedaDadoVuelta() {
        Pose p = new Pose(); p.pon(Datos.CLIPS.get("arrastra"), .2f); Datos.Persona q = Datos.personas[1]; p.resuelve(q.junta, q.rigida); float[] h = new float[Datos.nh * 12]; int[] mal = new int[2], n = new int[2];
        for (int v = 0; v < 2; v++) { Escritor.porCamara(p.m, new float[]{v == 0 ? 1 : -1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0}, h); Escritor.vacia(); for (Datos.Malla m : q.nivel[0]) Escritor.malla(m, h, 0, -1, 0, 0, -1, 1, false);
            for (int c = 0; c < Escritor.vertices / 4; c++) { double[][] x = new double[4][3]; for (int k = 0; k < 4; k++) for (int e = 0; e < 3; e++) x[k][e] = org.lwjgl.system.MemoryUtil.memGetFloat(Escritor.memoria() + (c * 4L + k) * Escritor.BYTES + e * 4); int nor = org.lwjgl.system.MemoryUtil.memGetInt(Escritor.memoria() + c * 4L * Escritor.BYTES + 32); double[] a = {x[2][0] - x[0][0], x[2][1] - x[0][1], x[2][2] - x[0][2]}, b = {x[3][0] - x[1][0], x[3][1] - x[1][1], x[3][2] - x[1][2]}; double g = (a[1] * b[2] - a[2] * b[1]) * (byte) nor + (a[2] * b[0] - a[0] * b[2]) * (byte) (nor >> 8) + (a[0] * b[1] - a[1] * b[0]) * (byte) (nor >> 16); n[v]++; if (g < 0) mal[v]++; } }
        assertTrue(n[0] > 100 && n[0] == n[1]); assertEquals(0, mal[0], "caras al reves sin espejo"); assertEquals(0, mal[1], "caras al reves en el espejo");
    }

    /** AK de TaCZ contra 48 de vida, como en el juego: 8,18 por bala, repartidas entre muslo y pantorrilla. */
    @Test void dosOTresBalasEnLaMismaPiernaLaCortan() {
        float[] a = new float[Datos.PIEZAS]; assertEquals(-1, Miembros.suma(a, Datos.PANT_D, 8.18f, 48, 0)); assertEquals(-1, Miembros.suma(a, Datos.MUSLO_D, 8.18f, 48, 0)); assertEquals(Datos.PANT_D, Miembros.suma(a, Datos.PANT_D, 8.18f, 48, 0));
        assertEquals(-1, Miembros.suma(new float[Datos.PIEZAS], 0, 100, 20, 0), "el torso no se corta"); float[] b = new float[Datos.PIEZAS]; Miembros.suma(b, Datos.BRAZO_I, 5, 100, 0); assertEquals(2.5f, b[Datos.ANTE_I]); assertEquals(0, b[Datos.BRAZO_D]);
    }

    /** El servidor puede pedir mas daño en la cabeza. Con 1 o mas, el infectado muere antes por la vida que por la cabeza. */
    @Test void laCabezaAguantaLoQueDiceElServidor() {
        for (float pide : new float[]{.4f, .7f, 1f}) { float[] a = new float[Datos.PIEZAS]; float vida = 40, puesto = 0; while (Miembros.suma(a, Datos.CABEZA, 2, vida, 0, pide) < 0) puesto += 2; puesto += 2; assertEquals(vida * pide, puesto, .01f); }
        float[] p = new float[Datos.PIEZAS]; assertEquals(Datos.PANT_D, Miembros.suma(p, Datos.PANT_D, 12, 40, 0, 1f), "la pierna no depende de la cabeza");
        assertTrue(Reglas.partes()); assertEquals(.4f, Reglas.cabeza(), "de fabrica, sin archivo");
    }
}
