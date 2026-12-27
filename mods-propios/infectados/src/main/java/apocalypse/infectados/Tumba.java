package apocalypse.infectados;

import java.util.Map;

/**
 * Como termina de caer un muerto. El clip deja el cuerpo rigido y Persona.alza lo sube entero hasta que lo mas bajo toca: quedaba apoyado en la cabeza o en un brazo, con la cadera a 25 cm del piso.
 * Aca se apoya el tronco, cada miembro cae hasta el piso por su peso, y lo que esta tocando el piso no patina. Se calcula una vez por persona y clip; por cuadro son una suma y nueve giros.
 * Uso: en lugar de p.raiz[1] += per.alza(clip, fase), poner Tumba.pon(p, per, clip, fase).
 */
public final class Tumba {
    private static final int N = 48; private static final float DESDE = .42f, /** los brazos se abren antes de que llegue la cabeza */ BRAZOS = .50f, HASTA = .80f, PISO = -.01f;
    private static final Map<Datos.Persona, Map<String, Tumba>> HECHAS = new java.util.concurrent.ConcurrentHashMap<>();
    private final float[] x = new float[N + 1], y = new float[N + 1], z = new float[N + 1], giro = new float[Datos.nh * 4]; private final int[] mueve;

    private static final java.util.Set<Datos.Persona> PEDIDAS = java.util.concurrent.ConcurrentHashMap.newKeySet();
    private static final java.util.concurrent.ExecutorService APARTE = java.util.concurrent.Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r, "infectados-caidas"); t.setDaemon(true); t.setPriority(Thread.MIN_PRIORITY); return t; });

    /** Para que lado cae: al azar, salvo los que de un lado se atraviesan. Al gigante y al Mutant Brute, boca abajo, el hombro les cruza la cabeza y los pies se les enredan. En el Split Head, segun la variante, la mitad abierta de la cabeza tapa el brazo de un lado o del otro. */
    public static String cual(Datos.Persona per, float azar) {
        String o = per.oficio; if (o.equals("_mutant_zombie") || o.equals("_mutant_brute")) return "muere_atras";
        if (o.equals("_split_head_zombie")) return per.nombre.endsWith("_1") || per.nombre.endsWith("_2") ? "muere_frente" : "muere_atras";
        return azar < .5f ? "muere_atras" : "muere_frente"; }
    private static Tumba de(Datos.Persona per, String clip) { return HECHAS.computeIfAbsent(per, k -> new java.util.concurrent.ConcurrentHashMap<>()).computeIfAbsent(clip, k -> new Tumba(per, Datos.CLIPS.get(k), k.equals("muere_atras"))); }
    /** Deja hechas sus dos caidas en otro hilo, para que matar a muchos de golpe no trabe el juego. Se llama cuando aparece; si muere antes, se calcula en el momento. */
    public static void prepara(Datos.Persona per) { if (PEDIDAS.add(per)) APARTE.execute(() -> { de(per, "muere_atras"); de(per, "muere_frente"); }); }

    /** peso: cuanto entro ya la caida; 0 es la postura que tenia vivo. */
    public static void pon(Pose p, Datos.Persona per, String clip, float fase, float peso) {
        Tumba t = de(per, clip); abre(p, per, clip.equals("muere_atras"), fase, peso);
        float f = Math.max(0, Math.min(1, fase)); t.afloja(p, f); float u = f * N; int k = Math.min(N - 1, (int) u); u -= k;
        p.raiz[0] += (t.x[k] + (t.x[k + 1] - t.x[k]) * u) * peso; p.raiz[1] += (t.y[k] + (t.y[k + 1] - t.y[k]) * u) * peso; p.raiz[2] += (t.z[k] + (t.z[k + 1] - t.z[k]) * u) * peso;
    }

    /** Lo que el clip no sabe de cada cuerpo. De espaldas, el brazo derecho de las personas comunes se abre al tocar el piso: el pelo largo y los sombreros caian encima del antebrazo. A los especiales no, porque sus brazos los levantarian. */
    private static void abre(Pose p, Datos.Persona per, boolean atras, float fase, float peso) {
        p.abre(per, fase, peso); if (!atras || per.oficio.startsWith("_")) return;
        float k = Math.max(0, Math.min(1, (fase - 0.55f) / 0.35f)); if (k > 0) p.ladea(Datos.h("uarm_r"), -38 * k * k * (3 - 2 * k) * peso);
    }
    private void afloja(Pose p, float fase) {
        for (int i = 0; i < mueve.length; i++) { float d = i >= 3 && i <= 6 ? BRAZOS : DESDE, k = Math.min(1, (fase - d) / (HASTA - DESDE)); if (k <= 0) continue; k = k * k * (3 - 2 * k); int o = mueve[i] * 4; float a = giro[o] * k, b = giro[o + 1] * k, c = giro[o + 2] * k, w = 1 + (giro[o + 3] - 1) * k, n = 1 / (float) Math.sqrt(a * a + b * b + c * c + w * w); antes(p.q, o, a * n, b * n, c * n, w * n); }
    }
    /** q = r por q: gira el hueso en los ejes de su padre. */
    private static void antes(float[] q, int o, float x, float y, float z, float w) { float a = q[o], b = q[o + 1], c = q[o + 2], d = q[o + 3]; q[o] = w * a + x * d + y * c - z * b; q[o + 1] = w * b - x * c + y * d + z * a; q[o + 2] = w * c + x * b - y * a + z * d; q[o + 3] = w * d - x * a - y * b - z * c; }

    private final Datos.Persona per; private final Datos.Clip c; private final Pose p = new Pose(); private final boolean atras;
    private Tumba(Datos.Persona per, Datos.Clip c, boolean atras) {
        this.per = per; this.atras = atras; this.c = c; for (int i = 0; i < Datos.nh; i++) giro[i * 4 + 3] = 1;
        int pel = Datos.h("pelvis"); mueve = new int[]{pel, Datos.h("neck"), Datos.h("head"), Datos.h("uarm_l"), Datos.h("farm_l"), Datos.h("uarm_r"), Datos.h("farm_r"), Datos.h("thigh_l"), Datos.h("calf_l"), Datos.h("thigh_r"), Datos.h("calf_r")};
        long cad = 1L << pel, pecho = 1L << Datos.h("chest"), tronco = cad | pecho | 1L << Datos.h("spine");
        // 1: la cadera y el pecho a la misma altura
        float mejor = 9; int g = 0; for (int a = -30; a <= 30; a += 2) { reposa(); eje(pel, 1, 0, 0, a); p.resuelve(per.junta, per.rigida); float d = Math.abs(bajo(cad) - bajo(pecho)) + Math.abs(a) * .0002f; if (d < mejor) { mejor = d; g = a; } }
        fija(pel, 1, 0, 0, g);
        // 2: cada miembro, del cuerpo hacia la punta, baja o sube hasta tocar
        for (int i = 1; i < mueve.length; i++) {
            int h = mueve[i]; if (per.rigida && (i == 4 || i == 6 || i == 8 || i == 10)) continue; long grupo = hijos(i == 7 || i == 9 ? h + 1 : h); /* el muslo se apoya por la pantorrilla: la tela que nace en la cadera no sube al girarlo y lo levantaba hasta el tope */ float tope = i == 1 ? 45 : i == 2 ? 35 : i == 3 || i == 5 ? 80 : i == 4 || i == 6 ? 100 : i == 7 || i == 9 ? 60 : 40;
            reposa(); p.resuelve(per.junta, per.rigida); float piso = bajo(tronco) + .003f, b0 = bajo(grupo) - piso; if (Math.abs(b0) < .012f) continue; if (i < 3 && b0 > 0) tope *= 1 - per.ancho()[2] * .9f;   // la cabeza sube del piso lo que haga falta, pero no se deja caer entre los hombros: se metia en el brazo
            float[] v = centro(grupo), j = lugar(h); float dx = v[0] - j[0], dz = v[2] - j[2], n = (float) Math.sqrt(dx * dx + dz * dz); if (n < .02f) { dx = 0; dz = 1; n = 1; } float ex = -dz / n, ez = dx / n, s = b0 > 0 ? -1 : 1, a = 0;
            while (a < tope) { a += 2; reposa(); eje(h, ex, 0, ez, a * s); p.resuelve(per.junta, per.rigida); float b = bajo(grupo) - piso; if (b0 > 0 ? b <= 0 : b >= -.004f) break; }
            fija(h, ex, 0, ez, a * s); if (i == 4 || i == 6) aparta(mueve[i - 1]);
        }
        // 3: altura en cada instante, y corrimiento para que lo apoyado no patine
        long apoyo = hijos(Datos.h("thigh_l")) | hijos(Datos.h("thigh_r")) | cad; float[] antes = null; for (int f = 0; f <= N; f++) {
            float fase = f / (float) N; p.pon(c, fase); abre(p, per, atras, fase, 1); afloja(p, fase); p.resuelve(per.junta, per.rigida); y[f] = PISO - bajo(-1L, 0); float[] w = puntos(y[f], apoyo);
            if (f > 0) { float d = 9, mx = 0, mz = 0; for (int i = 0; i < w.length; i += 3) if (w[i + 1] < .035f && antes[i + 1] < .035f) { float a = w[i] - antes[i], b = w[i + 2] - antes[i + 2], q = a * a + b * b; if (q < d) { d = q; mx = a; mz = b; } } x[f] = x[f - 1] - mx; z[f] = z[f - 1] - mz; }
            antes = w;
        }
    }
    /** Un antebrazo que cae sobre la cara se abre hacia afuera, para el lado que menos gire y sin meterse en la cadera. */
    private void aparta(int h) {
        long cab = 1L << Datos.h("head"), cad = 1L << Datos.h("pelvis"), ante = hijos(h + 1); reposa(); p.resuelve(per.junta, per.rigida); if (lejos(centro(cab), ante) > .28f) return; float d = Math.min(.24f, lejos(centro(cad), ante));
        for (int a = 4; a <= 120; a += 4) for (int s = 1; s >= -1; s -= 2) { reposa(); eje(h, 0, 1, 0, a * s); p.resuelve(per.junta, per.rigida); if (lejos(centro(cab), ante) < .32f || lejos(centro(cad), ante) < d) continue; fija(h, 0, 1, 0, a * s); return; }
    }
    private float lejos(float[] c, long grupo) { float r = 9; for (Datos.Malla k : per.nivel[1]) for (int i = 0; i < k.nv; i++) if ((grupo >> k.h0[i] & 1) != 0 && k.peso[i] > .9f) { float a = punto(k, i, 0) - c[0], b = punto(k, i, 2) - c[2]; r = Math.min(r, a * a + b * b); } return (float) Math.sqrt(r); }
    private void reposa() { p.pon(c, 1); abre(p, per, atras, 1, 1); afloja(p, 1); }
    /** Giro en ejes del mundo, sobre la pose ya aflojada. */
    private float[] eje(int h, float ex, float ey, float ez, float grados) {
        int d = Datos.padre[h]; float a = ex, b = ey, e = ez; if (d >= 0) { p.resuelve(per.junta, per.rigida); float[] m = p.m; int s = d * 12; a = m[s] * ex + m[s + 4] * ey + m[s + 8] * ez; b = m[s + 1] * ex + m[s + 5] * ey + m[s + 9] * ez; e = m[s + 2] * ex + m[s + 6] * ey + m[s + 10] * ez; }
        double r = Math.toRadians(grados) / 2; float k = (float) Math.sin(r), w = (float) Math.cos(r); float[] q = {a * k, b * k, e * k, w}; antes(p.q, h * 4, q[0], q[1], q[2], q[3]); return q;
    }
    private void fija(int h, float ex, float ey, float ez, float grados) { reposa(); float[] q = eje(h, ex, ey, ez, grados); antes(giro, h * 4, q[0], q[1], q[2], q[3]); }
    private static long hijos(int h) { long r = 1L << h; for (int i = h + 1; i < Datos.nh; i++) if (Datos.padre[i] >= 0 && (r >> Datos.padre[i] & 1) != 0) r |= 1L << i; return r; }
    private float[] lugar(int h) { int s = h * 12; float a = per.junta[h * 3], b = per.junta[h * 3 + 1], e = per.junta[h * 3 + 2]; float[] m = p.m; return new float[]{m[s] * a + m[s + 1] * b + m[s + 2] * e + m[s + 3], m[s + 4] * a + m[s + 5] * b + m[s + 6] * e + m[s + 7], m[s + 8] * a + m[s + 9] * b + m[s + 10] * e + m[s + 11]}; }
    private float punto(Datos.Malla k, int i, int fila) { int s = k.h0[i] * 12 + fila * 4, t = k.h1[i] * 12 + fila * 4, j = i * 3; float w = k.peso[i], a = k.xyz[j], b = k.xyz[j + 1], e = k.xyz[j + 2]; float[] m = p.m; return w * (m[s] * a + m[s + 1] * b + m[s + 2] * e + m[s + 3]) + (1 - w) * (m[t] * a + m[t + 1] * b + m[t + 2] * e + m[t + 3]); }
    private float bajo(long grupo) { return bajo(grupo, 1); }
    private float bajo(long grupo, int nivel) { float r = 9; for (Datos.Malla k : per.nivel[nivel]) for (int i = 0; i < k.nv; i++) if ((grupo >> k.h0[i] & 1) != 0) r = Math.min(r, punto(k, i, 1)); return r; }
    private float[] centro(long grupo) { float[] r = new float[3]; int n = 0; for (Datos.Malla k : per.nivel[1]) for (int i = 0; i < k.nv; i++) if ((grupo >> k.h0[i] & 1) != 0) { n++; for (int f = 0; f < 3; f++) r[f] += punto(k, i, f); } for (int f = 0; f < 3; f++) r[f] /= Math.max(1, n); return r; }
    /** Lo que no es pierna ni cadera va a 9 de alto: lo que lleva en la mano no arrastra el cuerpo. */
    private float[] puntos(float alto, long grupo) { int n = 0, o = 0; for (Datos.Malla k : per.nivel[1]) n += k.nv; float[] r = new float[n * 3]; for (Datos.Malla k : per.nivel[1]) for (int i = 0; i < k.nv; i++) { r[o++] = punto(k, i, 0); r[o++] = (grupo >> k.h0[i] & 1) != 0 ? punto(k, i, 1) + alto : 9; r[o++] = punto(k, i, 2); } return r; }
}
