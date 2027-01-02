package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

class PosturaTest {
    @BeforeAll static void abre() { Datos.carga(); }

    /** Grados que se inclina hacia adelante el eje de ese hueso. */
    static double inclina(Pose p, String h) { int s = Datos.h(h) * 12; return Math.toDegrees(Math.atan2(p.m[s + 9], p.m[s + 5])); }

    @Test void quietoYPegandoNoQuedaDobladoEnDos() {
        for (float f = 0; f < 1; f += .1f) { Pose p = new Pose(); p.pon(Datos.CLIPS.get("quieto"), f); p.endereza(1); p.resuelve(Datos.junta); assertTrue(inclina(p, "chest") < 26, "pecho " + inclina(p, "chest")); assertTrue(Math.abs(inclina(p, "head")) < 25, "cabeza " + inclina(p, "head"));
            for (float t = 0; t < 11; t += .5f) { p = new Pose(); p.pon(Datos.CLIPS.get("quieto"), f); p.endereza(1); float[] m = Tipos.manotazo(t, 1); p.manotazo(m[0], m[1], true); p.resuelve(Datos.junta); assertTrue(inclina(p, "chest") < 24, "pegando, pecho " + inclina(p, "chest")); } }
    }

    /** Se vio en el juego el 26/12: con la postura y el rasgo de cada uno, la cabeza quedaba acostada 35 grados. */
    @Test void laCabezaNoQuedaAcostadaEnElHombro() {
        int cuello = Datos.h("neck"), cab = Datos.h("head"), pe = Datos.h("chest");
        for (float f = 0; f < 1; f += .1f) for (float r = -30; r <= 30; r += 15) for (float x = -40; x <= 40; x += 20) {
            Pose p = new Pose(); p.pon(Datos.CLIPS.get("quieto"), f); p.endereza(1); p.ladea(cuello, r); p.gira(pe, x / 2, 0); p.gira(cab, x, 20); p.nivela(17, 34, 15); p.resuelve(Datos.junta); int s = cab * 12; double lado = Math.toDegrees(Math.atan2(p.m[s + 1], p.m[s + 5])), frente = inclina(p, "head");
            assertTrue(Math.abs(lado) < 15.5 && frente < 17.5 && frente > -34.5, "costado " + lado + " frente " + frente); float n = 0; for (int i = 0; i < 4; i++) n += p.q[cab * 4 + i] * p.q[cab * 4 + i]; assertEquals(1, n, 1e-3);
        }
        Pose p = new Pose(); for (int i = 0; i < Datos.nh; i++) p.q[i * 4 + 3] = 1; p.gira(cab, 5, 30); float[] a = p.q.clone(); p.nivela(17, 34, 15); assertArrayEquals(a, p.q, 1e-4f);   // poco inclinada: no se toca, y el giro hacia los lados se conserva
    }

    static double bajo(Pose p, Datos.Persona q, String... huesos) {
        double min = 9; for (Datos.Malla m : q.nivel[1]) for (int i = 0; i < m.nv; i++) { boolean va = huesos.length == 0; for (String h : huesos) va |= m.h0[i] == Datos.h(h); if (!va) continue; int s = m.h0[i] * 12 + 4, t = m.h1[i] * 12 + 4, j = i * 3; double w = m.peso[i], x = m.xyz[j], y = m.xyz[j + 1], z = m.xyz[j + 2]; min = Math.min(min, w * (p.m[s] * x + p.m[s + 1] * y + p.m[s + 2] * z + p.m[s + 3]) + (1 - w) * (p.m[t] * x + p.m[t + 1] * y + p.m[t + 2] * z + p.m[t + 3])); } return min;
    }
    static Pose enCuatro(Datos.Persona q, float f, float encoge, float vuela, float cae) { Pose p = new Pose(); p.cuatro(f, 0, encoge, vuela, cae); p.resuelve(q.junta); p.apoya(q.nivel[1], true); p.manos(q, f, encoge, vuela, cae, 0, 1); return p; }

    /** Con la animacion de arrastrarse parecia hacer la plancha: panza en el piso y brazos al aire. */
    @Test void elQueAndaEnCuatroPatasApoyaManosYRodillas() {
        for (Datos.Persona q : Datos.personas) if (q.oficio.equals("_crawler")) { double manos = 9, rodilla = 9; for (float f = 0; f < 1; f += .125f) { Pose p = enCuatro(q, f, 0, 0, 0); double iz = bajo(p, q, "farm_l", "hand_l"), de = bajo(p, q, "farm_r", "hand_r"), ro = bajo(p, q, "calf_l", "thigh_l"), pa = bajo(p, q, "pelvis"), cab = bajo(p, q, "head"), todo = bajo(p, q);
                String d = String.format("%s %.2f: manos %.2f %.2f rodilla %.2f panza %.2f cabeza %.2f todo %.2f", q.nombre, f, iz, de, ro, pa, cab, todo); System.out.println(d); assertTrue(Math.abs(todo) < .06, d); assertTrue(Math.min(iz, de) < .05 && Math.min(iz, de) > -.05, d); assertTrue(ro < .16, d); assertTrue(pa > .10, d); assertTrue(cab > .25, d); assertTrue(Math.abs(inclina(p, "head")) < 25, d + " mira " + inclina(p, "head")); } }
    }

    /** Deja las poses en build/cuatro.txt para dibujarlas sin abrir el juego. */
    @Test void guardaLasPosesDelQueAndaEnCuatro() throws Exception {
        Datos.Persona q = null; for (Datos.Persona x : Datos.personas) if (x.nombre.equals("crawler_1")) q = x; assertNotNull(q); StringBuilder b = new StringBuilder(); for (float[] c : new float[][]{{0, 0, 0, 0}, {.25f, 0, 0, 0}, {.5f, 0, 0, 0}, {.75f, 0, 0, 0}, {.1f, 1, 0, 0}, {.1f, 0, 1, 0}, {.1f, 0, 0, 1}, {.1f, 0, 0, 0, 1, 1}, {.1f, 0, 0, 0, 1, -1}}) { Pose p = enCuatro(q, c[0], c[1], c[2], c[3]); if (c.length > 4) p.manos(q, c[0], 0, 0, 0, c[4], c[5]); for (float v : p.m) { assertTrue(Float.isFinite(v)); b.append(v).append(' '); } b.append('\n'); }
        java.nio.file.Files.writeString(java.nio.file.Path.of("build/cuatro.txt"), b);
    }

    /** La mano que apoya no patina: el cuerpo avanza lo mismo que ella retrocede. */
    @Test void lasManosDelQueAndaEnCuatroNoPatinan() {
        Datos.Persona q = null; for (Datos.Persona x : Datos.personas) if (x.oficio.equals("_crawler")) q = x; int h = Datos.h("farm_l"); float[] a = new float[3], b = new float[3]; double peor = 0; float paso = .02f;
        for (float f = .04f; f < .44f; f += paso) { Pose p = enCuatro(q, f, 0, 0, 0); dedo(p, q, h, a); p = enCuatro(q, f + paso, 0, 0, 0); dedo(p, q, h, b); peor = Math.max(peor, Math.abs(b[2] - a[2] + paso * Pose.CICLO_CUATRO) / (paso * Pose.CICLO_CUATRO)); } System.out.println("patina " + peor); assertTrue(peor < .35, "patina " + peor);
    }
    static void dedo(Pose p, Datos.Persona q, int h, float[] r) { int s = h * 12; float x = q.junta[h * 3], y = q.punta(h), z = q.junta[h * 3 + 2]; for (int i = 0; i < 3; i++) r[i] = p.m[s + i * 4] * x + p.m[s + i * 4 + 1] * y + p.m[s + i * 4 + 2] * z + p.m[s + i * 4 + 3]; }

    static float[] mano(float t, float carga) { Pose p = new Pose(); p.pon(Datos.CLIPS.get("quieto"), .2f); p.endereza(1); float[] m = Tipos.manotazo(t, carga); p.manotazo(m[0], m[1], true); p.resuelve(Datos.junta); float[] r = new float[3]; p.punto(Datos.h("hand_r"), Datos.junta, Datos.h("hand_r"), r); return r; }

    @Test void elBrazoSubePegaALaAlturaDelPechoYVuelve() {
        float[] arriba = mano(-9, 1), pega = mano(4, 1), vuelve = mano(10.9f, 0); assertTrue(arriba[1] > 1.6f, "cargado a " + arriba[1]); assertTrue(pega[1] > 1.05f && pega[1] < 1.5f, "pega a " + pega[1]); assertTrue(pega[2] > .45f, "alcanza " + pega[2]); assertTrue(vuelve[1] < 1f, "vuelve a " + vuelve[1]);
    }

    @Test void elManotazoNoPegaSaltos() { for (float c : new float[]{0, 1}) { float[] a = mano(0, c); for (float t = .25f; t < 14; t += .25f) { float[] b = mano(t, c); double d = Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]) + (a[2] - b[2]) * (a[2] - b[2])); assertTrue(d < .30, "salto de " + d + " en " + t); a = b; } } }

    /** Con el brazo ya cargado, al pegar va derecho hacia adelante. Se aflojaba a la mitad en el primer tick, daba un tiron y volvia a subir. */
    @Test void elBrazoCargadoNoSeAflojaAlPegar() {
        for (float inicial : new float[]{1, .55f}) { float carga = inicial; for (int t = 0; t < 3; t++) { float antes = carga; carga += (Tipos.espera(true, false, t) - carga) * Tipos.afloja(t, false); for (float k = 0; k < 1; k += .1f) { float w = Tipos.manotazo(t + k, antes + (carga - antes) * k)[0]; assertTrue(w > inicial - .01, "a los " + (t + k) + " ticks el brazo cargado a " + inicial + " queda en " + w); } } }
        assertTrue(mano(2, 1)[2] > .45, "a los dos ticks ya esta adelante");
    }

    static Pose cayendo(Datos.Persona q, float vuelo, float agacha, float t) { Pose p = new Pose(); p.pon(Datos.CLIPS.get("quieto"), .2f); p.endereza(1); p.caida(vuelo, agacha, t); p.nivela(17, 34, 15); p.resuelve(q.junta); p.pierna(0, q, q.junta[Datos.h("foot_l") * 3], vuelo * .02f, .07f, 8, 0); p.pierna(1, q, q.junta[Datos.h("foot_r") * 3], vuelo * .20f, -.09f, -20, 0); return p; }

    /** Al tocar el piso baja la cadera y las manos, sin que nada atraviese el suelo; y no se ve nada si solo bajo un bloque. */
    @Test void alCaerDoblaLasRodillasSinHundirse() throws Exception {
        Datos.Persona q = java.util.Arrays.stream(Datos.personas).filter(x -> x.nombre.equals("vecino_1")).findFirst().orElseThrow(); StringBuilder b = new StringBuilder(); String dice = ""; double peor = 9, parado = bajo(cayendo(q, 0, 0, 0), q, "pelvis"), pm = bajo(cayendo(q, 0, 0, 0), q, "hand_l", "farm_l");
        for (float[] c : new float[][]{{0, 0, 0}, {.5f, 0, .1f}, {1, 0, .1f}, {1, 0, .4f}, {0, .5f, 0}, {0, 1, 0}, {0, .3f, 0}}) { Pose p = cayendo(q, c[0], c[1], c[2]); peor = Math.min(peor, bajo(p, q)); dice += String.format("%.1f/%.1f: todo %.2f manos %.2f %.2f pies %.2f %.2f%n", c[0], c[1], bajo(p, q), bajo(p, q, "hand_l", "farm_l"), bajo(p, q, "hand_r", "farm_r"), bajo(p, q, "foot_l", "calf_l"), bajo(p, q, "foot_r", "calf_r")); for (float v : p.m) { assertTrue(Float.isFinite(v)); b.append(v).append(' '); } b.append('\n'); }
        java.nio.file.Files.writeString(java.nio.file.Path.of("build/caida.txt"), b); assertTrue(peor > -.08, dice); Pose p = cayendo(q, 0, 1, 0); assertTrue(parado - bajo(p, q, "pelvis") > .25, "la cadera casi no baja"); assertTrue(pm - bajo(p, q, "hand_l", "farm_l") > .3, "las manos no bajan");
        assertEquals(0, Andar.golpe(1.2)); assertEquals(1, Andar.golpe(6)); assertTrue(Andar.golpe(3) > .5); assertEquals(0, Andar.resorte(40)); for (int t = 1; t < 30; t++) assertTrue(Math.abs(Andar.resorte(t) - Andar.resorte(t - 1)) < .55);
    }

    @Test void soloSeAgachaSiCayoDeAlto() {
        for (double h : new double[]{1, 4}) { Andar a = new Andar(); float max = 0, vu = 0; double y = h, v = 0; for (int t = 0; t < 60; t++) { boolean piso = t < 5 || y <= 0; if (!piso) { v += .08; y = Math.max(0, y - v); } a.tick(0, t < 5 ? h : y, 0, 0, piso, 0, 1, Datos.junta, (x, z, yy) -> yy > h - .1 && t0(yy, h) ? h : 0); max = Math.max(max, a.agacha); vu = Math.max(vu, a.vuelo); } if (h < 2) assertEquals(0, max); else { assertTrue(max > .8, "agacha " + max); assertTrue(vu > .5, "vuelo " + vu); assertEquals(0, a.agacha, .01); } }
    }
    private static boolean t0(double y, double h) { return y >= h; }

    /** Despues de pegar, el brazo vuelve a cargarse sin tirones, tenga la carga que tenga: a 60 cuadros la mano no salta. */
    @Test void elBrazoVuelveACargarseSinSaltos() {
        for (float c : new float[]{0, .2f, .3f, .55f, .8f, 1}) { float[] a = null; for (float t = 5; t < 13; t += 1 / 3f) { float[] b = mano(t, c); if (a != null) assertTrue(Math.hypot(Math.hypot(b[0] - a[0], b[1] - a[1]), b[2] - a[2]) < .16, "carga " + c + " a los " + t + " ticks"); a = b; } }
    }
    /** Los de pantorrilla gruesa levantan el talon para no meterla en el piso; al dejar de hacer falta, el pie baja de a poco. */
    @Test void elTalonBajaDeAPoco() {
        for (Datos.Persona q : Datos.personas) { if (!q.nombre.matches("(spitter|undead_miner|patient_zero|zombie_brute|mutante)_1")) continue; int h = Datos.h("foot_r") * 12; float antes = 0;
            for (float inc : new float[]{12, 0, -14}) for (int d = inc < 0 ? 60 : 0, k = d; k <= 200; k++) {   // con la punta arriba, desde donde la pierna llega: antes de eso baja la cadera
                Pose p = new Pose(); p.pon(Datos.CLIPS.get("quieto"), .2f); p.raiz[1] -= .05f; p.resuelve(q.junta, q.rigida); p.pierna(1, q, -.1f, 0, -.5f + k * .004f, 0, inc, 0); float a = (float) Math.toDegrees(Math.atan2(p.m[h + 9], p.m[h + 10])); if (k > d) assertTrue(Math.abs(a - antes) < 6, q.nombre + " con " + inc + ", paso " + k + ": de " + antes + " a " + a + " grados"); antes = a; } }
    }

    /** La garra del Crawler sube en arco por delante del hombro: si pasa pegada, el codo se pliega y el antebrazo da media vuelta en dos cuadros. */
    @Test void laGarraDelCrawlerNoSePliega() {
        int[] g = Tipos.golpe("_crawler"); int h = Datos.h("farm_r") * 12; for (Datos.Persona q : Datos.personas) { if (!q.oficio.equals("_crawler")) continue; float[] a = null;
            for (float t = 0; t <= g[0] * .6f; t += 1 / 3f) { float[] w = Tipos.golpe(g, t / g[1]); Pose p = new Pose(); p.cuatro(.2f, 1, 0, 0, 0); p.resuelve(q.junta, q.rigida); p.apoya(q.nivel[1], true); p.manos(q, .2f, 0, 0, 0, w[0], w[1]); float[] b = {p.m[h + 1], p.m[h + 5], p.m[h + 9]};
                if (a != null) { double giro = Math.toDegrees(Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])))); assertTrue(giro < 33, q.nombre + " a los " + t + " ticks: " + giro + " grados en un cuadro"); } a = b; } }
    }

    /** Quien tiene golpe propio pega con los dos brazos: el manotazo de los comunes cede mientras dura, o el derecho queda arriba en el momento del daño. */
    @Test void elGolpePropioNoLlevaElManotazoEncima() throws Exception { String s = java.nio.file.Files.readString(java.nio.file.Path.of("src/main/java/apocalypse/infectados/cliente/RenderInfectado.java")); assertTrue(s.contains("ma[0] *= 1 - Estado.gesto(e, pt)[1]")); assertNull(Tipos.golpe("_mutant_zombie")); assertNull(Tipos.golpe("_patient_zero")); }

    /** Todos los de brazos gigantes que pegan con los dos, doblados y con la cadera baja: los punos frenan en el piso, y el brazo sigue unido al hombro. */
    @Test void losPunosFrenanEnElPiso() {
        int hundidos = 0; for (Datos.Persona q : Datos.personas) { if (!Tipos.brazosGrandes(q.oficio)) continue;
            for (float baja : new float[]{0, .1f, .25f, .4f}) { Pose p = new Pose(); p.pon(Datos.CLIPS.get("quieto"), 0); for (String b : new String[]{"uarm_l", "uarm_r"}) { p.frena(Datos.h(b), 1); p.gira(Datos.h(b), -45, 0); } p.gira(Datos.h("spine"), 40, 0); p.raiz[1] -= baja; p.resuelve(q.junta, q.rigida);
                float antes = puno(p, q); int h = Datos.h("uarm_r") * 12; float[] j = q.junta, o = p.m.clone(); int e = Datos.h("uarm_r") * 3; p.punos(q, 0); float ahora = puno(p, q); if (antes < -.02f) { hundidos++; assertEquals(0, ahora, .012, q.nombre + " bajando " + baja); } else if (antes > 0) assertArrayEquals(o, p.m, q.nombre + ": no tocaba el piso y se movio");
                for (int f = 0; f < 12; f += 4) assertEquals(o[h + f] * j[e] + o[h + f + 1] * j[e + 1] + o[h + f + 2] * j[e + 2] + o[h + f + 3], p.m[h + f] * j[e] + p.m[h + f + 1] * j[e + 1] + p.m[h + f + 2] * j[e + 2] + p.m[h + f + 3], .002, q.nombre + ": se despego el hombro"); } }
        assertTrue(hundidos > 10, "solo " + hundidos);
    }
    private static float puno(Pose p, Datos.Persona q) { float r = 9; for (Datos.Malla k : q.nivel[1]) for (int i = 0; i < k.nv; i++) { int h = k.h0[i]; if (h != Datos.h("farm_l") && h != Datos.h("hand_l") && h != Datos.h("farm_r") && h != Datos.h("hand_r")) continue; int s = h * 12 + 4, e = i * 3; r = Math.min(r, p.m[s] * k.xyz[e] + p.m[s + 1] * k.xyz[e + 1] + p.m[s + 2] * k.xyz[e + 2] + p.m[s + 3]); } return r; }

    /** Al volar por un golpe sube el muslo; el antebrazo tiene que estar mas afuera, de los dos lados igual. */
    @Test void alVolarLosBrazosGrandesSeSeparan() {
        for (Datos.Persona q : Datos.personas) { if (!Tipos.brazosGrandes(q.oficio)) continue; float[] x = new float[4]; for (int v = 0; v < 2; v++) { Pose p = new Pose(); for (String b : new String[]{"uarm_l", "uarm_r"}) p.frena(Datos.h(b), 1); p.abreBrazos(20 * v); p.resuelve(q.junta, q.rigida); int k = 0; for (String b : new String[]{"hand_l", "hand_r"}) { int h = Datos.h(b), s = h * 12, e = h * 3; x[v * 2 + k++] = p.m[s] * q.junta[e] + p.m[s + 1] * q.junta[e + 1] + p.m[s + 2] * q.junta[e + 2] + p.m[s + 3]; } }
            assertTrue(Math.abs(x[2]) - Math.abs(x[0]) > .1 && Math.abs(x[3]) - Math.abs(x[1]) > .1, q.nombre + " " + java.util.Arrays.toString(x)); }
        assertFalse(Tipos.brazosGrandes("vecino"));
    }

    /** Al pegar no se separan (el hombro iria a la cabeza), volando se separan del todo, y entre medio no hay saltos. */
    @Test void losBrazosGrandesSeCierranParaPegar() {
        assertEquals(5, Pose.abiertos(0, 0, 5), 1e-4); assertEquals(0, Pose.abiertos(0, 1, 5), 1e-4); for (float g = 0; g <= 1; g += .25f) { assertEquals(20, Pose.abiertos(.3f, g, 5), 1e-4); assertEquals(20, Pose.abiertos(1, g, 5), 1e-4); }
        for (float v = 0; v < .3f; v += .01f) for (float g = 0; g < 1; g += .05f) { assertTrue(Pose.abiertos(v + .01f, g, 5) >= Pose.abiertos(v, g, 5)); assertEquals(Pose.abiertos(v, g, 5), Pose.abiertos(v + .01f, g + .05f, 5), 1.1); }
    }

    /** Al caer de cuatro bloques, caminando: los de brazos grandes no hunden los punos. Doblados como los demas, entraban entre 25 y 64 cm. */
    @Test void losBrazosGrandesNoTocanElPisoAlAterrizar() throws Exception {
        float peor = 9; for (Datos.Persona q : Datos.personas) { if (!Tipos.brazosGrandes(q.oficio)) continue; for (float f = 0; f < 1; f += .125f) { Pose p = new Pose(); p.marcha(1, f); p.caida(0, Tipos.amortigua(q.oficio), 0); p.resuelve(q.junta, q.rigida); if (q.oficio.equals("_mutante")) p.punos(q, 0); peor = Math.min(peor, puno(p, q)); } }
        assertTrue(peor > -.08, "puno a " + peor); assertEquals(1, Tipos.amortigua("vecino"), 0);
        assertTrue(java.nio.file.Files.readString(java.nio.file.Path.of("src/main/java/apocalypse/infectados/cliente/RenderInfectado.java")).contains("Tipos.amortigua(per.oficio) * "));
    }

    /** Al caer de un techo se agacha del todo: los antebrazos bajan por afuera de las pantorrillas, no por adentro. */
    @Test void alCaerDeUnTechoLosBrazosBajanPorAfuera() {
        for (Datos.Persona q : Datos.personas) { if (q.oficio.startsWith("_")) continue; Pose p = cayendo(q, 0, 1, 0);
            for (String l : new String[]{"_l", "_r"}) { float[] x = new float[2]; int k = 0; for (String b : new String[]{"hand", "calf"}) { int h = Datos.h(b + l), s = h * 12, e = h * 3; x[k++] = Math.abs(p.m[s] * q.junta[e] + p.m[s + 1] * q.junta[e + 1] + p.m[s + 2] * q.junta[e + 2] + p.m[s + 3]); } assertTrue(x[0] - x[1] > .22, q.nombre + l + " mano a " + x[0] + ", pantorrilla a " + x[1]); } }
    }
}
