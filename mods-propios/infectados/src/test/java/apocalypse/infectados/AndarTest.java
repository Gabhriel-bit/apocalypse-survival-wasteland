package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

/** Patinaje medido sobre la suela real de la malla: cuanto se mueve en el mundo mientras esta a menos de 2,5 cm del piso. */
class AndarTest {
    static float[][] suela = new float[2][6]; static Datos.Persona per; static final StringBuilder TABLA = new StringBuilder();
    interface Ruta { double[] en(int tick); }   // x, y, z, giro
    record Res(double patina, double apoyado, double maximo, double hunde, double ciclos, double noLlega) {}

    @BeforeAll static void abre() {
        Datos.carga(); usa(1);
    }

    static String[] pieDe = {"foot_l", "foot_r"};
    /** Mide sobre la suela de esa persona. La de seis cajas no tiene pie: la suela es la base de la pierna. */
    static void usa(int n) {
        per = Datos.personas[n]; pieDe = per.rigida ? new String[]{"thigh_l", "thigh_r"} : new String[]{"foot_l", "foot_r"};
        for (int l = 0; l < 2; l++) { int h = Datos.h(pieDe[l]); float min = 9, a = 9, b = -9; for (Datos.Malla m : per.nivel[0]) for (int i = 0; i < m.nv; i++) if (m.h0[i] == h) min = Math.min(min, m.xyz[i * 3 + 1]); for (Datos.Malla m : per.nivel[0]) for (int i = 0; i < m.nv; i++) if (m.h0[i] == h && m.xyz[i * 3 + 1] < min + .02f) { float z = m.xyz[i * 3 + 2]; if (z < a) { a = z; System.arraycopy(m.xyz, i * 3, suela[l], 0, 3); } if (z > b) { b = z; System.arraycopy(m.xyz, i * 3, suela[l], 3, 3); } } }
    }

    static Res corre(String nombre, Ruta ruta, Andar.Suelo suelo, int ticks, boolean viejo) {
        Andar an = new Andar(); an.mide(per, 1); Pose p = new Pose(); double[] a = ruta.en(0); an.tick(a[0], a[1], a[2], (float) a[3], true, 0, 1, per.junta, suelo); double[][] ant = new double[4][]; double pat = 0, api = 0, max = 0, hunde = 0, camino = 0, noLlega = 0; int SUB = 4; float pos = 0, vel = 0; double f0 = an.fase;
        for (int t = 1; t <= ticks; t++) {
            double[] b = ruta.en(t); boolean piso = Math.abs(b[1] - suelo.altura(b[0], b[2], b[1])) < .01; an.tick(b[0], b[1], b[2], (float) b[3], piso, 0, 1, per.junta, suelo); double d = Math.hypot(b[0] - a[0], b[2] - a[2]); camino += d; vel += (Math.min(1, (float) d * 4) - vel) * .4f; pos += vel;
            for (int s = 1; s <= SUB; s++) {
                float pt = s / (float) SUB; double cx = a[0] + (b[0] - a[0]) * pt, cy = a[1] + (b[1] - a[1]) * pt, cz = a[2] + (b[2] - a[2]) * pt; float g = (float) (a[3] + Andar.dif(b[3] - a[3]) * pt);
                if (viejo) { p.pon(Datos.CLIPS.get("arrastra"), (pos - vel * (1 - pt)) / 4f / .30f); p.resuelve(per.junta, per.rigida); }   // reloj equivocado a proposito
                else { p.marcha(an.v, an.faseA + (an.fase - an.faseA) * pt); p.raiz[1] += an.pisoA + (an.piso - an.pisoA) * pt - cy; p.resuelve(per.junta, per.rigida); an.piernas(p, per, cx, cy, cz, g, 1, pt); }
                double A = Math.toRadians(g), c = Math.cos(A), q = Math.sin(A);
                for (int l = 0; l < 2; l++) { int h = Datos.h(pieDe[l]) * 12; double menor = 9; for (int e = 0; e < 2; e++) {
                    float x = suela[l][e * 3], y = suela[l][e * 3 + 1], z = suela[l][e * 3 + 2]; double X = p.m[h] * x + p.m[h + 1] * y + p.m[h + 2] * z + p.m[h + 3], Y = p.m[h + 4] * x + p.m[h + 5] * y + p.m[h + 6] * z + p.m[h + 7], Z = p.m[h + 8] * x + p.m[h + 9] * y + p.m[h + 10] * z + p.m[h + 11];
                    double[] w = {cx + X * c - Z * q, cy + Y, cz + X * q + Z * c, 0}; double su = suelo.altura(w[0], w[2], w[1] + .1); w[3] = Double.isNaN(su) ? 9 : w[1] - su; double[] o = ant[l * 2 + e]; if (w[3] < .025) hunde = Math.max(hunde, -w[3]); menor = Math.min(menor, o != null && w[3] < .025 && o[3] < .025 ? Math.hypot(w[0] - o[0], w[2] - o[2]) : 9); ant[l * 2 + e] = w; }
                    if (menor < 9) { pat += menor; if (!viejo && !an.pie[l].vuela && an.pie[l].apoyado > 0) api = Math.max(api, menor * 20 * SUB); /* el tick en que toca el piso solo cuenta para el total */ max = Math.max(max, menor * 20 * SUB); } if (!viejo && !an.pie[l].vuela) { int k = h; float[] j = per.junta; int n = h / 12 * 3; double tx = p.m[k] * j[n] + p.m[k + 1] * j[n + 1] + p.m[k + 2] * j[n + 2] + p.m[k + 3]; /* tobillo */ if (Double.isNaN(tx)) noLlega++; } }
            }
            a = b;
        }
        Res r = new Res(100 * pat / Math.max(.5, camino), api * 100, max * 100, hunde * 100, (an.fase - f0) / (ticks / 20.), noLlega); TABLA.append(String.format(java.util.Locale.ROOT, "%-24s patina %5.1f cm/m  apoyado %5.1f cm/s  pico %4.0f cm/s  hunde %4.1f cm  %.2f ciclos/s%n", nombre, r.patina, r.apoyado, r.maximo, r.hunde, r.ciclos)); return r;
    }

    static final Andar.Suelo LISO = (x, z, y) -> 0; static Ruta recta(double v) { return t -> new double[]{0, 0, v * t / 20, 0}; }
    static void bien(Res r, double lim) { assertTrue(r.patina < lim, r + "\n" + TABLA); assertTrue(r.apoyado < 110, r + "\n" + TABLA); assertTrue(r.hunde < 6, r + "\n" + TABLA); assertTrue(r.ciclos < 2, r.toString()); }

    @Test void ningunaVelocidadPatina() { for (double v : new double[]{.3, .45, .8, 1, 1.5, 2.33, 3}) bien(corre("recta " + v + " m/s", recta(v), LISO, 200, false), 4.5); }
    @Test void laDeSeisCajasTampocoPatina() { usa(0); try { for (double v : new double[]{.45, 1, 2.33}) { Res r = corre("seis cajas " + v + " m/s", recta(v), LISO, 200, false); assertTrue(r.patina < 12 && r.hunde < 6, r + "\n" + TABLA); } } finally { usa(1); } }
    /** Control: si el paso no sigue a los metros recorridos, el medidor tiene que notarlo. */
    @Test void elMedidorDetectaElPatinaje() { assertTrue(corre("control, reloj mal", recta(1), LISO, 200, true).patina > 25); }
    @Test void arrancaYFrena() { bien(corre("arranca y frena", t -> { double z = 0; for (int i = 0; i < t; i++) z += i % 60 < 35 ? 2.33 / 20 : 0; return new double[]{0, 0, z, 0}; }, LISO, 300, false), 3); }
    @Test void giraCaminando() { bien(corre("circulo de 2 m", t -> { double a = t / 20. * 1.0 / 2; return new double[]{2 * Math.cos(a), 0, 2 * Math.sin(a), Math.toDegrees(a)}; }, LISO, 300, false), 4); }
    @Test void giraEnElLugar() { Res r = corre("gira en el lugar", t -> new double[]{0, 0, 0, Math.min(180, t * 3)}, LISO, 120, false); assertTrue(r.patina < 45 && r.apoyado < 15, r + "\n" + TABLA); }
    @Test void subeEscalera() { Andar.Suelo s = (x, z, y) -> Math.max(0, Math.min(8, Math.floor(z) * .5)); bien(corre("escalera de medio bloque", t -> { double z = -2 + 1.5 * t / 20; return new double[]{0, s.altura(0, z, 0), z, 0}; }, s, 240, false), 4); }
    @Test void bajaEscalera() { Andar.Suelo s = (x, z, y) -> -Math.max(0, Math.min(8, Math.floor(z) * .5)); bien(corre("baja escalera", t -> { double z = -2 + 1.5 * t / 20; return new double[]{0, s.altura(0, z, 0), z, 0}; }, s, 240, false), 4); }
    @Test void subeUnBloque() { Andar.Suelo s = (x, z, y) -> z >= 3 ? 1 : 0; bien(corre("sube un bloque", t -> { double z = 1.5 * t / 20, y = z < 2.3 ? 0 : z < 3.2 ? Math.min(1.2, (z - 2.3) * 2.6) : 1; return new double[]{0, y, z, 0}; }, s, 100, false), 4); }
    /** Lo que mas gira un hueso de las piernas entre dos cuadros a 60 por segundo, en grados, y donde quedan los pies al final. La ruta es la del servidor; el cliente la recibe cada 3 ticks y la alcanza en 3 pasos. */
    static double[] tiron(Ruta ruta, Andar.Suelo suelo, int golpe, int ticks) {
        Andar an = new Andar(); an.mide(per, 1); Pose p = new Pose(); double[] red = ruta.en(0).clone(), meta = red, a = red.clone(); int pasos = 0; float[] antes = null; double peor = 0; int[] H = {Datos.h("thigh_l"), Datos.h("calf_l"), Datos.h("foot_l"), Datos.h("thigh_r"), Datos.h("calf_r"), Datos.h("foot_r")};
        for (int t = 1; t <= ticks; t++) {
            if (t % 3 == 0 || t == golpe + 1) { meta = ruta.en(t); pasos = 3; } if (pasos > 0) { for (int c = 0; c < 3; c++) red[c] += (meta[c] - red[c]) / pasos; pasos--; } double[] b = {red[0], red[1], red[2], 0};
            an.golpeado = t > golpe && t <= golpe + 10 ? t - golpe - 1 : 99; an.tick(b[0], b[1], b[2], 0, meta[4] > 0, 0, 1, per.junta, suelo);
            for (int s = 1; s <= 3 && t > 20; s++) {
                float pt = s / 3f; double cy = a[1] + (b[1] - a[1]) * pt; p.marcha(an.velocidad(pt), an.faseA + (an.fase - an.faseA) * pt); float q = 1 - an.andando(pt); p.mezcla(Datos.CLIPS.get("quieto"), t / 80f, q, -1); p.endereza(q); p.raiz[1] += an.pisoA + (an.piso - an.pisoA) * pt - cy; p.resuelve(per.junta, per.rigida); an.piernas(p, per, a[0] + (b[0] - a[0]) * pt, cy, a[2] + (b[2] - a[2]) * pt, 0, 1, pt);
                if (antes != null) for (int h : H) { double tr = 0; for (int f = 0; f < 3; f++) for (int c = 0; c < 3; c++) tr += p.m[h * 12 + f * 4 + c] * antes[h * 12 + f * 4 + c]; peor = Math.max(peor, Math.toDegrees(Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))))); } antes = p.m.clone();
            }
            a = b;
        }
        double cola = 0; for (Andar.Pie q : an.pie) if (!q.vuela) cola = Math.max(cola, Math.max(Math.hypot(q.x - red[0], q.z - red[2]), Math.abs(q.y - suelo.altura(red[0], red[2], red[1])))); return new double[]{peor, cola};
    }
    /** El golpe del juego: 0,4 bloques por tick hacia atras y el saltito. Sin tratarlo aparte, los pies quedaban clavados y las piernas saltaban mas de 100 grados. */
    static Ruta empujon(double v, int k) { return t -> { double z = v * Math.min(t, k) / 20, y = 0, vz = v / 40 - .4, vy = .36; boolean piso = true; for (int i = k; i < t; i++) { z += vz; y += vy; piso = y <= 0; if (piso) y = 0; vz *= piso ? .546 : .91; if (piso) vz += v / 20 * .454; vy = piso ? 0 : (vy - .08) * .98; } return new double[]{0, y, z, 0, piso ? 1 : 0}; }; }
    @Test void elEmpujonNoTiraDeLasPiernas() { for (double v : new double[]{0, .6, 1, 2.33}) for (int k = 60; k < 80; k += 5) { double[] r = tiron(empujon(v, k), LISO, k, k + 60); assertTrue(r[0] < 36, "a " + v + " m/s, golpe en " + k + ": " + r[0] + " grados en un cuadro"); assertTrue(r[1] < .75, "los pies no volvieron: " + r[1]); } }
    /** Tirarse de un borde: el pie no busca el piso de abajo antes de que el cuerpo caiga. */
    @Test void bajarUnBloqueNoDoblaElCuerpo() { for (double alto : new double[]{1, 3}) for (double v : new double[]{1, 2.33}) { Andar.Suelo s = (x, z, y) -> z < 5 ? 0 : y > 1.3 - alto ? Double.NaN : -alto; Andar.Suelo s1 = alto > 1 ? s : (x, z, y) -> z < 5 ? 0 : -alto; Ruta r = t -> { double z = 0, y = 0, vy = 0; boolean piso = true; for (int i = 0; i < t; i++) { z += v / 20; if (z > 5.3 && y > -alto) { vy = (vy - .08) * .98; y = Math.max(-alto, y + vy); } piso = z <= 5.3 || y <= -alto; } return new double[]{0, y, z, 0, piso ? 1 : 0}; }; double[] d = tiron(r, s1, -99, (int) (5.3 / v * 20) + 40); assertTrue(d[0] < 30, "baja " + alto + " a " + v + ": " + d[0] + " grados en un cuadro"); } }
    @org.junit.jupiter.api.AfterAll static void escribe() throws java.io.IOException { java.nio.file.Files.writeString(java.nio.file.Path.of("build/patinaje.txt"), TABLA); }

    /** Al frenar, un pie que recien apoyo a veces vuelve a despegar: sale con la inclinacion que tenia. Si se endereza de golpe, la cadera baja 4 cm en un cuadro. */
    @Test void alFrenarElPieNoSeEnderezaDeGolpe() {
        for (double v : new double[]{.4, .6, .8, 1, 1.2, 1.6, 2.33}) for (int para = 40; para < 60; para++) { Andar an = new Andar(); an.mide(per, 1); double z = 0, vz = v / 20; double[] a = new double[5]; double[][] antes = new double[2][];
            for (int k = 0; k < para + 30; k++) { if (k >= para) vz *= .5; z += vz; an.tick(0, 0, z, 0, true, 0, 1, per.junta, LISO);
                for (int l = 0; l < 2; l++) { an.pie[l].mira(0, a); if (antes[l] != null && k > 2) assertEquals(antes[l][4], a[4], 1.5, "a " + v + " m/s, frena en " + para + ", tick " + k + ", pie " + l); an.pie[l].mira(1, a); antes[l] = a.clone(); } } }
    }

    /** En una curva cerrada el pie que pasa rodea al otro: sin abrir el paso, los de piernas gruesas metian un pie en la otra pantorrilla. */
    @Test void enLaCurvaLosPiesNoSeCruzan() {
        for (int lado : new int[]{1, -1}) for (double v : new double[]{1, 1.4}) { Andar an = new Andar(); an.mide(per, 1); double[] a = new double[5], b = new double[5]; double junto = 9;
            for (int k = 0; k < 160; k++) { double g = k / 20. * v / 1.6; an.tick(lado * (1.6 * Math.cos(g) - 1.6), 0, 1.6 * Math.sin(g), (float) Math.toDegrees(lado * g), true, 0, 1, per.junta, LISO);
                if (k > 30) for (float pt = 0; pt < 1; pt += .25f) { an.pie[0].mira(pt, a); an.pie[1].mira(pt, b); junto = Math.min(junto, Math.hypot(a[0] - b[0], a[2] - b[2])); } }
            assertTrue(junto > .28, "a " + v + " m/s, lado " + lado + ": los tobillos pasan a " + junto); }
    }

    /** Muere andando y sin empujon (casi todas las armas): el pie que quedo atras tiene que dar un paso, no volver arrastrado por el piso. */
    @Test void alMorirAndandoElPieDaUnPaso() {
        double peor = 0; int pasos = 0; for (String c : new String[]{"muere_atras", "muere_frente"}) for (double v : new double[]{.8, 1.4, 2.33}) for (int m = 40; m < 60; m += 2) {
            Andar an = new Andar(); an.mide(per, 1); double z = 0; for (int k = 0; k < m; k++) { z += v / 20; an.tick(0, 0, z, 0, true, 0, 1, per.junta, LISO); } an.muerto = true;
            float[] corre = {0, 0, -1}; double[] o = null; double arrastra = 0, camino = 0; float antes = c.equals("muere_atras") ? .24f : .05f;
            for (int f = 0; f <= 13; f++) { float t = f / 60f, seg = t + antes; if (f % 3 == 0) an.tick(0, 0, z, 0, true, 0, 1, per.junta, LISO);
                Pose p = new Pose(); p.pon(Datos.CLIPS.get(c), Math.max(0, seg) / Datos.CLIPS.get(c).segundos); p.resuelve(per.junta, per.rigida); an.cae(p, per, c.equals("muere_frente"), t, 0, 0, z, 0, 1, f % 3 / 3f, corre);
                int l = 1 - (int) corre[2], h = Datos.h(l == 0 ? "foot_l" : "foot_r") * 12; double bajo = 9; for (int e = 0; e < 2; e++) bajo = Math.min(bajo, p.m[h + 4] * suela[l][e * 3] + p.m[h + 5] * suela[l][e * 3 + 1] + p.m[h + 6] * suela[l][e * 3 + 2] + p.m[h + 7]);
                float[] q = p.pies(per, c.equals("muere_frente")); double[] w = {q[l * 2], q[l * 2 + 1]}; if (o != null) { double d = Math.hypot(w[0] - o[0], w[1] - o[1]); camino += d; if (bajo < .02) arrastra += d; } o = w; }
            if (camino > .2) { pasos++; peor = Math.max(peor, arrastra); } }
        assertTrue(pasos > 10, "solo " + pasos); assertTrue(peor < .20, "arrastra el pie " + peor + " bloques");
    }

    /** Arranca a correr de golpe, como el que recien ve al jugador: el pie que quedo atras no puede salir disparado del piso. */
    @Test void alArrancarElPieDespegaDeAPoco() {
        double peor = 0; for (double v : new double[]{1.8, 2.33, 2.8}) { Andar an = new Andar(); an.mide(per, 1); double z = 0, q = 0; double[] a = new double[5]; double[] y = {0, 0};
            for (int k = 0; k < 40; k++) { q = k < 10 ? 0 : Math.min(v, q + v * .35); z += q / 20; an.tick(0, 0, z, 0, true, 0, 1, per.junta, LISO);
                for (int s = 1; s <= 3; s++) for (int l = 0; l < 2; l++) { an.pie[l].mira(s / 3f, a); if (k > 10 && k < 20 && l == 0) peor = Math.max(peor, a[1] - y[l]); y[l] = a[1]; } } }
        assertTrue(peor < .043, "sube " + peor + " en un sesentavo de segundo");
    }
}
