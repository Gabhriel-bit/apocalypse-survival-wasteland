package apocalypse.infectados;

/** Mezcla de clips y matrices por hueso (12 numeros: 3x3 por filas y traslado). Reutilizable, sin crear objetos por cuadro. */
public final class Pose {
    public final float[] q, raiz = new float[3], m;
    private final float[] t;

    public Pose() { Datos.carga(); q = new float[Datos.nh * 4]; t = new float[Datos.nh * 4]; m = new float[Datos.nh * 12]; }

    public void pon(Datos.Clip c, float fase) { muestra(c, fase, q, raiz); }

    /** Interpola hacia el clip. desde = primer hueso afectado por la mezcla segun mascara de bits. */
    public void mezcla(Datos.Clip c, float fase, float peso, int huesos) {
        if (peso <= 0) return; float[] r = {0, 0, 0}; muestra(c, fase, t, r);
        for (int i = 0; i < Datos.nh; i++) if ((huesos >> i & 1) != 0) nlerp(q, t, i * 4, peso);
        for (int k = 0; k < 3; k++) raiz[k] += (huesos == -1 ? r[k] - raiz[k] : r[k]) * peso;
    }

    /** Suma un gesto por encima de la pose actual (los golpes). */
    public void suma(Datos.Clip c, float fase, float peso) {
        float[] r = {0, 0, 0}; muestra(c, fase, t, r);
        for (int i = 0; i < Datos.nh; i++) {
            int o = i * 4; float w = t[o + 3], x = t[o] * peso, y = t[o + 1] * peso, z = t[o + 2] * peso; w = 1 + (w - 1) * peso; float n = 1f / (float) Math.sqrt(w * w + x * x + y * y + z * z); x *= n; y *= n; z *= n; w *= n;
            float a = q[o], b = q[o + 1], d = q[o + 2], e = q[o + 3];
            q[o] = e * x + a * w + b * z - d * y; q[o + 1] = e * y - a * z + b * w + d * x; q[o + 2] = e * z + a * y - b * x + d * w; q[o + 3] = e * w - a * x - b * y - d * z;
        }
        for (int k = 0; k < 3; k++) raiz[k] += r[k] * peso;
    }

    public void gira(int h, float rx, float ry) {   // grados
        double a = Math.toRadians(rx) / 2, b = Math.toRadians(ry) / 2; float x = (float) (Math.sin(a) * Math.cos(b)), y = (float) (Math.cos(a) * Math.sin(b)), z = (float) (-Math.sin(a) * Math.sin(b)), w = (float) (Math.cos(a) * Math.cos(b));
        int o = h * 4; float p = q[o], s = q[o + 1], d = q[o + 2], e = q[o + 3];
        q[o] = w * p + x * e + y * d - z * s; q[o + 1] = w * s - x * d + y * e + z * p; q[o + 2] = w * d + x * s - y * p + z * e; q[o + 3] = w * e - x * p - y * s - z * d;
    }

    /** Inclina la cabeza o el torso hacia un hombro. */
    private static int espina = -1, pecho, cuello, brazoI, brazoD;
    private static void busca() { if (espina < 0) { pecho = Datos.h("chest"); cuello = Datos.h("neck"); brazoI = Datos.h("uarm_l"); brazoD = Datos.h("uarm_r"); espina = Datos.h("spine"); } }
    /** Quieto, el cuerpo de cajas parece doblado en dos: aca se endereza. cuanto: 0 a 1. */
    public void endereza(float cuanto) { if (cuanto <= 0) return; busca(); gira(espina, -11 * cuanto, 0); gira(pecho, -9 * cuanto, 0); gira(cuello, 13 * cuanto, 0); }

    /** vuelo: cae con los brazos abiertos, que buscan de donde agarrarse. agacha: toca el piso, dobla las rodillas y casi apoya las manos; las piernas las acomoda despues pierna(). */
    public void caida(float vuelo, float agacha, float tiempo) {
        busca(); if (vuelo > .02f) { float s = (float) Math.sin(tiempo * 11), c = (float) Math.cos(tiempo * 9); for (int l = 0; l < 2; l++) { int b = l == 0 ? brazoI : brazoD, g = l == 0 ? 1 : -1; frena(b, vuelo); frena(b + 1, vuelo); gira(b, vuelo * (-38 + 16 * (l == 0 ? s : c)), 0); ladea(b, vuelo * g * (62 + 12 * (l == 0 ? c : s))); gira(b + 1, vuelo * (-26 + 10 * c), 0); } gira(pecho, 8 * vuelo, 0); gira(cuello, 10 * vuelo, 0); }
        if (agacha > .02f) { raiz[1] -= .28f * agacha; raiz[2] -= .10f * agacha; gira(espina, 17 * agacha, 0); gira(pecho, 13 * agacha, 0); gira(cuello, -16 * agacha, 0); for (int l = 0; l < 2; l++) { int b = l == 0 ? brazoI : brazoD, g = l == 0 ? 1 : -1; frena(b, agacha); frena(b + 1, agacha); gira(b, -46 * agacha, 0); ladea(b, g * 26 * agacha); gira(b + 1, -10 * agacha, 0); } }
    }

    /** Metros que avanza en un ciclo el que anda en cuatro patas. */
    public static final float CICLO_CUATRO = .95f;
    /** Manos y rodillas en el piso. La pierna derecha esta quebrada: no empuja, va atras. fase en ciclos; encoge: antes de saltar; vuela: en el aire; cae: se desploma. Todo de 0 a 1. */
    /** Cuanto se desplomo el que anda en cuatro patas. */ public static float desploma(float ticks) { float t = Math.max(0, Math.min(1, ticks / 10)); return t * t * (3 - 2 * t); }
    public void cuatro(float fase, float tiempo, float encoge, float vuela, float cae) {
        busca(); int pel = Datos.h("pelvis"), cab = Datos.h("head"), mi = Datos.h("thigh_l"), md = Datos.h("thigh_r"), pi = Datos.h("calf_l"), pd = Datos.h("calf_r"); java.util.Arrays.fill(q, 0); for (int i = 0; i < Datos.nh; i++) q[i * 4 + 3] = 1; java.util.Arrays.fill(raiz, 0);
        float s = (float) Math.sin(fase * Math.PI * 2), c = (float) Math.cos(fase * Math.PI * 2), r = (float) Math.sin(tiempo * 2.2f), n = (1 - vuela) * (1 - cae);
        gira(pel, 86 - 10 * encoge - 14 * vuela + 12 * cae, 3 * s * n); ladea(pel, 2 * c * n); gira(espina, -5 + 1.5f * r * n + 8 * encoge, -7 * s * n); gira(pecho, -4 + r * n, -8 * s * n);
        gira(cuello, -39 + 26 * cae, 5 * s * n); gira(cab, -37 - 6 * vuela + 24 * cae, 3 * s * n); ladea(cab, 8 * n);
        gira(mi, -78 + 20 * s * n - 12 * encoge + 78 * vuela + 46 * cae, 0); ladea(mi, 7); gira(pi, 86 - 6 * s * n + 16 * encoge - 58 * vuela - 50 * cae, 0); gira(md, -20 + 5 * c * n + 20 * vuela + 8 * cae, 0); ladea(md, -12); gira(pd, 9 + 4 * s * n, 0); gira(Datos.h("foot_l"), 14 + 12 * s * n, 0); gira(Datos.h("foot_r"), 22 + 6 * c * n, 0); raiz[2] -= .12f * encoge;
    }
    /** Baja o sube todo hasta que lo mas bajo del cuerpo toque el piso. Va despues de resuelve. sinBrazos: los brazos se acomodan despues. */
    public void apoya(Datos.Malla[] cuerpo, boolean sinBrazos) {
        busca(); float min = 9; for (Datos.Malla k : cuerpo) for (int i = 0; i < k.nv; i++) { if (sinBrazos && (k.h0[i] >= brazoI && k.h0[i] <= brazoI + 2 || k.h0[i] >= brazoD && k.h0[i] <= brazoD + 2)) continue; int s = k.h0[i] * 12 + 4, t = k.h1[i] * 12 + 4, j = i * 3; float w = k.peso[i], x = k.xyz[j], y = k.xyz[j + 1], z = k.xyz[j + 2]; min = Math.min(min, w * (m[s] * x + m[s + 1] * y + m[s + 2] * z + m[s + 3]) + (1 - w) * (m[t] * x + m[t + 1] * y + m[t + 2] * z + m[t + 3])); }
        if (min < 9) for (int h = 0; h < Datos.nh; h++) m[h * 12 + 7] -= min;
    }

    /** Las manos del que anda en cuatro patas. Mientras apoya, la mano queda quieta en el piso y el cuerpo pasa por encima: medio ciclo cada una. zarpa: peso del golpe con la derecha; alto: 1 arriba, -1 abajo. */
    public void manos(Datos.Persona per, float fase, float encoge, float vuela, float cae, float zarpa, float alto) {
        busca(); double mx = 0, mz = 0; for (int b : new int[]{brazoI, brazoD}) { int s = pecho * 12; float[] j = per.junta; for (int k = 0; k < 3; k++) { mx += m[s + k] * j[b * 3 + k] / 2; mz += m[s + 8 + k] * j[b * 3 + k] / 2; } mx += m[s + 3] / 2; mz += m[s + 11] / 2; }   // el medio de los hombros: cada hombro se mece y arrastraba la mano apoyada
        for (int l = 0; l < 2; l++) {
            int b = l == 0 ? brazoI : brazoD, g = l == 0 ? 1 : -1; float f = fase + (l == 0 ? 0 : .5f); f -= (float) Math.floor(f); float medio = CICLO_CUATRO / 4, v = f < .5f ? 0 : (f - .5f) * 2, z = f < .5f ? medio - f * CICLO_CUATRO : -medio + 2 * medio * (v * v * (3 - 2 * v)) - CICLO_CUATRO / 2 * v * (1 - v) * (1 - 2 * v), y = (float) Math.sin(v * Math.PI) * .17f;
            float[] j = per.junta; float ax = j[b * 3], ay = j[b * 3 + 1], az = j[b * 3 + 2]; int pc = pecho * 12; float hx = m[pc] * ax + m[pc + 1] * ay + m[pc + 2] * az + m[pc + 3], hy = m[pc + 4] * ax + m[pc + 5] * ay + m[pc + 6] * az + m[pc + 7], hz = m[pc + 8] * ax + m[pc + 9] * ay + m[pc + 10] * az + m[pc + 11];
            double tx = mx + g * (Math.abs(per.junta[b * 3]) + .13), ty = y + .015, tz = mz + .16 + z; tx = mez(tx, hx + g * .1, encoge); tz = mez(tz, hz - .04, encoge); tx = mez(tx, hx - g * .04, vuela); ty = mez(ty, hy + .2, vuela); tz = mez(tz, hz + .75, vuela); tx = mez(tx, hx + g * .25, cae); ty = mez(ty, .12, cae); tz = mez(tz, hz + .3, cae);
            if (l == 1 && zarpa > 0) { double u = (1 - alto) / 2, arco = 4 * zarpa * (1 - zarpa); tx = mez(tx, hx - 0.3 + 0.54 * u, zarpa) - 0.2 * arco; ty = mez(ty, hy + .55 - .55 * u, zarpa); tz = mez(tz, hz + .38 + .38 * u, zarpa) + 0.25 * arco; }
            brazo(b, j, hx, hy, hz, tx, ty, tz, per.punta(b + 1), new double[]{g * .8, .1, -1});
        }
    }
    /** Metros por ciclo del que se arrastra sin una pierna: dos brazadas. */
    public static final float CICLO_GATEA = .7f;
    /** Medio ancho de la caja del antebrazo. De largo mide seis pixeles. No sirve mirar la malla: puede llevar algo en la mano. */
    private static final float ANCHO = 2 * .9375f / 16;
    /** El tronco del que se arrastra, antes de resuelve: se retuerce menos que en el clip, que llevaba el hombro 25 cm de lado a lado y lo metia en la cabeza. golpe y alto: los de tira; levanta el pecho y se tira encima. cae: 0 a 1, deja caer la cabeza al morir. */
    public void gatea(float fase, float tiempo, int falta, float golpe, float alto, float cae) {
        busca(); pon(Datos.CLIPS.get("gatea"), fase); int c = Datos.h("head"), p = Datos.h("pelvis"); frena(p, .7f); gira(p, 84 * .7f, 0); frena(espina, .7f); gira(espina, -7 * .7f, 0); frena(pecho, .7f); gira(pecho, -15 * .7f, 0);
        float vive = 1 - cae, r = (float) Math.sin(tiempo * 2.2f) * vive, w = (float) Math.sin(tiempo * .9f) * vive; gira(pecho, 2.5f * r - golpe * (3 + 3 * alto), 0); gira(c, golpe * (3 + 3 * alto), 7 * w * (1 - golpe)); gira(p, 0, 1.5f * w); ladea(Datos.h("thigh_l"), 2 * r); ladea(Datos.h("thigh_r"), 2 * w);
        frena(cuello, .75f); gira(cuello, -26 * .75f + 26 * cae, 0); frena(c, .75f); gira(c, -36 * .75f + 24 * cae, 0); gira(cuello, 8 * golpe, Datos.falta(falta, Datos.ANTE_D) ? 8 * golpe : -8 * golpe);   // aparta la cara del hombro que pega
    }
    /** Los brazos del que se arrastra: una mano queda clavada en el piso y tira, la otra va a buscar mas adelante. Va despues de resuelve. fase en ciclos, sin el vaiven de respirar; el brazo cortado no se toca.
     *  golpe: peso del zarpazo, con la derecha si la tiene; alto: 1 arriba, -1 abajo; cae: 0 a 1 al morir. El brazo llega a 40 cm por delante del hombro: mas lejos, la mano resbala. */
    public void tira(Datos.Persona per, float fase, int falta, float golpe, float alto, float cae) {
        busca(); float[] j = per.junta; int pega = Datos.falta(falta, Datos.ANTE_D) ? 0 : 1, pc = pecho * 12; double lejos = -.19 + .95 * (j[brazoI * 3 + 1] - j[Datos.h("pelvis") * 3 + 1]);   // donde quedan los hombros, sin el vaiven del cuerpo: si no, arrastra la mano apoyada
        noHunde(per.nivel[1], 0); float hombros = 0; for (int b : new int[]{brazoI, brazoD}) hombros += (m[pc + 4] * j[b * 3] + m[pc + 5] * j[b * 3 + 1] + m[pc + 6] * j[b * 3 + 2] + m[pc + 7]) / 2; if (hombros > .40f) baja(hombros - .40f);   // al que lleva un bolso o una campera gruesa lo levantaba, y el brazo no llegaba al piso
        piernas(per, falta);
        for (int l = 0; l < 2; l++) {
            if (Datos.falta(falta, l == 0 ? Datos.ANTE_I : Datos.ANTE_D)) continue; int b = l == 0 ? brazoI : brazoD, g = l == 0 ? 1 : -1, s = (b + 1) * 12; float f = fase + (l == 0 ? 0 : .5f); f -= (float) Math.floor(f); double medio = CICLO_GATEA / 4, v = f < .5f ? 0 : (f - .5f) * 2;
            double a = .12, u0 = (v - a) / (1 - 2 * a), lado = medio + a * CICLO_GATEA / 2, z = f < .5f ? medio - f * CICLO_GATEA : u0 <= 0 ? -medio - v * CICLO_GATEA / 2 : u0 >= 1 ? medio + (1 - v) * CICLO_GATEA / 2 : -lado + 2 * lado * (u0 * u0 * (3 - 2 * u0)) - CICLO_GATEA / 2 * (1 - 2 * a) * u0 * (1 - u0) * (1 - 2 * u0);   // la que vuelve sube y baja casi derecho
            double hx = m[pc] * j[b * 3] + m[pc + 1] * j[b * 3 + 1] + m[pc + 2] * j[b * 3 + 2] + m[pc + 3], hy = m[pc + 4] * j[b * 3] + m[pc + 5] * j[b * 3 + 1] + m[pc + 6] * j[b * 3 + 2] + m[pc + 7], hz = m[pc + 8] * j[b * 3] + m[pc + 9] * j[b * 3 + 1] + m[pc + 10] * j[b * 3 + 2] + m[pc + 11];
            double x = g * (Math.abs(j[b * 3]) + .08), y = .10 * Math.pow(Math.max(0, Math.sin(v * Math.PI)), v < .5 ? 1 : .6) * (1 - cae), k = l == pega ? 1 - golpe : 1; z += lejos;
            double px = x, py = y, pz = z; if (k < 1) { double e = Math.max(0, (golpe - .4) / .6), u = (1 - alto) / 2, arco = 4 * golpe * k; px = mez(px, hx + g * (.34 - .30 * u), e) + g * .15 * arco; py = mez(py, hy + .5 - .45 * u, golpe) + .12 * arco + .2 * k * Math.min(1, golpe * 5); pz = mez(pz, hz + .32 + .3 * u, e); }
            float bajo = j[b * 3 + 4] - 3 * ANCHO, x0 = j[b * 3 + 3], z0 = j[b * 3 + 5] - ANCHO; double[] codo = {g, 0, -1}; brazo(b, j, hx, hy, hz, px, py, pz, bajo, codo, k);
            for (int i = 0; i < 5; i++) { px += k * (x - (m[s] * x0 + m[s + 1] * bajo + m[s + 2] * z0 + m[s + 3])); py += k * (y - (m[s + 4] * x0 + m[s + 5] * bajo + m[s + 6] * z0 + m[s + 7])); pz += k * (z - (m[s + 8] * x0 + m[s + 9] * bajo + m[s + 10] * z0 + m[s + 11])); brazo(b, j, hx, hy, hz, px, py, pz, bajo, codo, k); }   // toca siempre el mismo borde del puno, y ese borde es el que queda quieto
        }
    }
    /** Las piernas que le quedan se apoyan: si el pie quedo debajo del piso, la pierna entera gira en la cadera lo justo. */
    private void piernas(Datos.Persona per, int falta) {
        float[] j = per.junta; for (String n : new String[]{"thigh_l", "thigh_r"}) { int b = Datos.h(n), o = b * 12; float hy = m[o + 4] * j[b * 3] + m[o + 5] * j[b * 3 + 1] + m[o + 6] * j[b * 3 + 2] + m[o + 7], hz = m[o + 8] * j[b * 3] + m[o + 9] * j[b * 3 + 1] + m[o + 10] * j[b * 3 + 2] + m[o + 11];
            for (int v = 0; v < 4; v++) { float y = 9, z = 0; for (Datos.Malla k : per.nivel[1]) for (int i = 0; i < k.nv; i++) { int h = k.h0[i]; if (h != b + 1 && h != b + 2) continue; int s = h * 12 + 4, e = i * 3; float q = m[s] * k.xyz[e] + m[s + 1] * k.xyz[e + 1] + m[s + 2] * k.xyz[e + 2] + m[s + 3]; if (q < y) { y = q; z = m[s + 4] * k.xyz[e] + m[s + 5] * k.xyz[e + 1] + m[s + 6] * k.xyz[e + 2] + m[s + 7]; } }
                if (y >= -.002f) break; double r = Math.hypot(y - hy, z - hz), g = Math.asin(Math.max(-1, Math.min(1, (hy - y) / r))) - Math.asin(Math.max(-1, Math.min(1, hy / r))); float c = (float) Math.cos(g), w = (float) Math.sin(g);
                for (int h = b; h <= b + 2; h++) for (int k = 0; k < 4; k++) { int s = h * 12 + 4 + k; float y0 = m[s] - (k == 3 ? hy : 0), z0 = m[s + 4] - (k == 3 ? hz : 0); m[s] = y0 * c - z0 * w + (k == 3 ? hy : 0); m[s + 4] = z0 * c + y0 * w + (k == 3 ? hz : 0); } } }
    }
    private static double mez(double a, double b, double w) { return a + (b - a) * w; }

    /** Pone codo y mano para que la punta llegue a ese lugar. Escribe directo las matrices del brazo, el antebrazo y la mano. bajo: altura de la punta con el brazo colgando. */
    private void brazo(int b, float[] j, double hx, double hy, double hz, double tx, double ty, double tz, float bajo, double[] codo) { brazo(b, j, hx, hy, hz, tx, ty, tz, bajo, codo, 0); }
    /** dorso: con 1, el antebrazo lleva el dorso para arriba, y asi apoya siempre el mismo borde. */
    private void brazo(int b, float[] j, double hx, double hy, double hz, double tx, double ty, double tz, float bajo, double[] codo, double dorso) {
        int c = b + 1; double[] a = {j[b * 3], j[b * 3 + 1], j[b * 3 + 2]}, e = {j[c * 3], j[c * 3 + 1], j[c * 3 + 2]}, r1 = {e[0] - a[0], e[1] - a[1], e[2] - a[2]}, r2 = {0, bajo - e[1], 0}, d = {tx - hx, ty - hy, tz - hz}; double L1 = largo(r1), L2 = largo(r2), n = largo(d), D = Math.max(Math.abs(L1 - L2) + .02, Math.min((L1 + L2) * .995, n)); for (int i = 0; i < 3; i++) d[i] /= n;
        double pk = codo[0] * d[0] + codo[1] * d[1] + codo[2] * d[2]; double[] k = {codo[0] - d[0] * pk, codo[1] - d[1] * pk, codo[2] - d[2] * pk}; double lk = largo(k), ca = Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), sa = Math.sqrt(1 - ca * ca); double[] E = new double[3], x1 = new double[3], x2 = new double[3];
        for (int i = 0; i < 3; i++) { k[i] /= lk; x1[i] = d[i] * L1 * ca + k[i] * L1 * sa; x2[i] = d[i] * D - x1[i]; } E[0] = hx + x1[0]; E[1] = hy + x1[1]; E[2] = hz + x1[2]; double[] f = {0, 0, 1};
        hueso(b, base(x1, frente(x1, d, k)), base(r1, f), a, new double[]{hx, hy, hz}); double[] fr = frente(x2, d, k); if (dorso > 0) { double r = largo(fr); for (int i = 0; i < 3; i++) fr[i] = fr[i] / r * (1 - dorso) + (i == 1 ? dorso : 0); } hueso(c, base(x2, fr), base(r2, f), e, E); System.arraycopy(m, c * 12, m, (c + 1) * 12, 12);
    }
    /** Frente del hueso x, siempre del mismo lado del plano del brazo (d: hombro a mano, k: hacia el codo). Con -k a secas se daba vuelta cuando el brazo pasaba hacia atras. */
    private static double[] frente(double[] x, double[] d, double[] k) { double a = x[0] * d[0] + x[1] * d[1] + x[2] * d[2], b = x[0] * k[0] + x[1] * k[1] + x[2] * k[2]; return new double[]{d[0] * b - k[0] * a, d[1] * b - k[1] * a, d[2] * b - k[2] * a}; }
    private static double largo(double[] v) { return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]); }
    /** Ejes de un hueso que va hacia x y mira hacia z: lateral, contrario al hueso, frente. */
    private static double[][] base(double[] x, double[] z) { double n = largo(x); double[] y = {-x[0] / n, -x[1] / n, -x[2] / n}; double p = z[0] * y[0] + z[1] * y[1] + z[2] * y[2]; double[] w = {z[0] - y[0] * p, z[1] - y[1] * p, z[2] - y[2] * p}; n = largo(w); w[0] /= n; w[1] /= n; w[2] /= n; return new double[][]{{y[1] * w[2] - y[2] * w[1], y[2] * w[0] - y[0] * w[2], y[0] * w[1] - y[1] * w[0]}, y, w}; }
    private void hueso(int h, double[][] a, double[][] r, double[] junta, double[] lugar) { int s = h * 12; for (int i = 0; i < 3; i++) { double t = lugar[i]; for (int k = 0; k < 3; k++) { double v = a[0][i] * r[0][k] + a[1][i] * r[1][k] + a[2][i] * r[2][k]; m[s + i * 4 + k] = (float) v; t -= v * junta[k]; } m[s + i * 4 + 3] = (float) t; } }

    private static int cadera = -1, cabeza;
    /** Las inclinaciones de la animacion, la postura y el rasgo de cada uno se suman: sin un tope, la cabeza termina acostada en el hombro. Grados hacia adelante, hacia atras y de costado, respecto al piso. */
    public void nivela(float adelante, float atras, float costado) {
        busca(); if (cadera < 0) { cabeza = Datos.h("head"); cadera = Datos.h("pelvis"); } float[] c = {0, 0, 0, 1}; for (int h : new int[]{cadera, espina, pecho, cuello}) por(c, q[h * 4], q[h * 4 + 1], q[h * 4 + 2], q[h * 4 + 3]);
        float[] m = c.clone(); int o = cabeza * 4; por(m, q[o], q[o + 1], q[o + 2], q[o + 3]); double ux = 2 * (m[0] * m[1] - m[2] * m[3]), uy = 1 - 2 * (m[0] * m[0] + m[2] * m[2]), uz = 2 * (m[1] * m[2] + m[0] * m[3]);
        double f = Math.toDegrees(Math.atan2(uz, uy)), l = Math.toDegrees(Math.atan2(ux, uy)), f2 = tope(f, f > 0 ? adelante : atras), l2 = tope(l, costado), tx = Math.tan(Math.toRadians(l2)), tz = Math.tan(Math.toRadians(f2)), n = Math.sqrt(1 + tx * tx + tz * tz); tx /= n; double ty = 1 / n; tz /= n;
        double x = uy * tz - uz * ty, y = uz * tx - ux * tz, z = ux * ty - uy * tx, w = 1 + ux * tx + uy * ty + uz * tz, k = Math.sqrt(x * x + y * y + z * z + w * w); if (k < 1e-6) return;      // el giro mas corto de una vertical a la otra
        float[] r = {-c[0], -c[1], -c[2], c[3]}; por(r, (float) (x / k), (float) (y / k), (float) (z / k), (float) (w / k)); por(r, m[0], m[1], m[2], m[3]); System.arraycopy(r, 0, q, o, 4);
    }
    /** Hasta la mitad del tope no cambia nada; despues se frena de a poco, sin pasarlo. */
    private static double tope(double v, double max) { double a = Math.abs(v), h = max / 2; return a <= h ? v : Math.signum(v) * (h + h * Math.tanh((a - h) / h)); }
    private static void por(float[] a, float x, float y, float z, float w) { float p = a[0], s = a[1], d = a[2], e = a[3]; a[0] = e * x + p * w + s * z - d * y; a[1] = e * y - p * z + s * w + d * x; a[2] = e * z + p * y - s * x + d * w; a[3] = e * w - p * x - s * y - d * z; }

    /** Manotazo con un brazo. Peso del gesto y altura del brazo (1 cargado arriba, -1 pegando al pecho): ver Tipos.manotazo. */
    public void manotazo(float peso, float alto, boolean derecho) {
        if (peso <= 0) return; busca(); int b = derecho ? brazoD : brazoI, o = derecho ? brazoI : brazoD, s = derecho ? 1 : -1; endereza(peso); frena(b, peso); frena(b + 1, peso);
        gira(b, peso * (-117 - 41 * alto), 0); ladea(b, peso * s * (5 + 6 * alto)); gira(b + 1, peso * (-24 - 22 * alto), 0); gira(o, -14 * peso, 0); gira(pecho, peso * (1 - 5 * alto), peso * s * (-4 - 13 * alto)); gira(cuello, 0, peso * s * (3 + 11 * alto));
    }
    /** Lleva el hueso hacia la posicion de descanso: 1 = no se balancea. */
    public void frena(int h, float cuanto) { int o = h * 4; float s = q[o + 3] < 0 ? -1 : 1, k = 1 - cuanto, n = 0; q[o] *= k; q[o + 1] *= k; q[o + 2] *= k; q[o + 3] = q[o + 3] * k + s * cuanto; for (int i = 0; i < 4; i++) n += q[o + i] * q[o + i]; n = (float) Math.sqrt(n); for (int i = 0; i < 4; i++) q[o + i] /= n; }
    public void ladea(int h, float rz) { double a = Math.toRadians(rz) / 2; float z = (float) Math.sin(a), w = (float) Math.cos(a); int o = h * 4; float p = q[o], s = q[o + 1], d = q[o + 2], e = q[o + 3]; q[o] = w * p - z * s; q[o + 1] = w * s + z * p; q[o + 2] = w * d + z * e; q[o + 3] = w * e - z * d; }

    private static void muestra(Datos.Clip c, float fase, float[] q, float[] raiz) {
        int n = c.cuadros, nq = Datos.nh * 4; float f; int a, b;
        if (c.bucle) { f = (fase - (float) Math.floor(fase)) * n; a = (int) f % n; b = (a + 1) % n; f -= (int) f; } else { f = Math.max(0, Math.min(1, fase)) * (n - 1); a = (int) f; b = Math.min(n - 1, a + 1); f -= a; }
        System.arraycopy(c.giro, a * nq, q, 0, nq);
        for (int i = 0; i < Datos.nh; i++) { int o = i * 4, s = b * nq + o; float d = q[o] * c.giro[s] + q[o + 1] * c.giro[s + 1] + q[o + 2] * c.giro[s + 2] + q[o + 3] * c.giro[s + 3], g = d < 0 ? -f : f, l = 0; for (int k = 0; k < 4; k++) { q[o + k] = q[o + k] * (1 - f) + c.giro[s + k] * g; l += q[o + k] * q[o + k]; } l = 1f / (float) Math.sqrt(l); for (int k = 0; k < 4; k++) q[o + k] *= l; }
        for (int k = 0; k < 3; k++) raiz[k] = c.raiz[a * 3 + k] * (1 - f) + c.raiz[b * 3 + k] * f;
    }

    private static void nlerp(float[] q, float[] t, int o, float f) {
        float d = 0, l = 0; for (int k = 0; k < 4; k++) d += q[o + k] * t[o + k]; float g = d < 0 ? -f : f;
        for (int k = 0; k < 4; k++) { q[o + k] = q[o + k] * (1 - f) + t[o + k] * g; l += q[o + k] * q[o + k]; } l = 1f / (float) Math.sqrt(l); for (int k = 0; k < 4; k++) q[o + k] *= l;
    }

    private void junta(int a, int b, float cuanto) {   // el giro de b pasa a a, y b queda derecho
        int o = a * 4, s = b * 4; float x = q[s] * cuanto, y = q[s + 1] * cuanto, z = q[s + 2] * cuanto, w = 1 + (q[s + 3] - 1) * cuanto, n = 1 / (float) Math.sqrt(x * x + y * y + z * z + w * w); x *= n; y *= n; z *= n; w *= n; float c = q[o], d = q[o + 1], e = q[o + 2], f = q[o + 3];
        q[o] = f * x + c * w + d * z - e * y; q[o + 1] = f * y - c * z + d * w + e * x; q[o + 2] = f * z + c * y - d * x + e * w; q[o + 3] = f * w - c * x - d * y - e * z; q[s] = q[s + 1] = q[s + 2] = 0; q[s + 3] = 1;
    }

    /** Va despues de poner o mezclar una caida: los grandes abren los muslos y no giran tanto la cabeza, que tienen hundida entre los hombros. */
    public void abre(Datos.Persona per, float fase, float peso) { float[] a = per.ancho(); if (a[1] == 0 && a[2] == 0) return; busca(); int m = Datos.h("thigh_l"), n = Datos.h("thigh_r"); float k = Math.max(0, Math.min(1, (fase - .1f) / .3f)); k = k * k * (3 - 2 * k) * peso; ladea(m, a[1] * peso); ladea(n, -a[1] * peso); frena(cuello, a[2] * k); frena(Datos.h("head"), a[2] * k); if (a.length > 3) { frena(brazoI, a[3] * k); frena(brazoD, a[3] * k); } }
    /** Vuelve a leer de las matrices los giros de las piernas, ya apoyadas por Andar.piernas, y los mezcla: asi el que cae deja los pies donde los tenia hasta que se le van. Despues hay que volver a resolver. */
    public void leePiernas(float peso) { leePiernas(peso, peso); }
    public void leePiernas(float izq, float der) {
        for (String n : PIERNAS) { float peso = n.endsWith("_l") ? izq : der; int h = Datos.h(n), a = Datos.padre[h] * 12, b = h * 12, o = h * 4; double[] r = new double[9]; for (int i = 0; i < 3; i++) for (int k = 0; k < 3; k++) r[i * 3 + k] = m[a + i] * m[b + k] + m[a + 4 + i] * m[b + 4 + k] + m[a + 8 + i] * m[b + 8 + k];
            double w = Math.sqrt(Math.max(0, 1 + r[0] + r[4] + r[8])) / 2, x = Math.sqrt(Math.max(0, 1 + r[0] - r[4] - r[8])) / 2, y = Math.sqrt(Math.max(0, 1 - r[0] + r[4] - r[8])) / 2, z = Math.sqrt(Math.max(0, 1 - r[0] - r[4] + r[8])) / 2;
            t[o] = (float) Math.copySign(x, r[7] - r[5]); t[o + 1] = (float) Math.copySign(y, r[2] - r[6]); t[o + 2] = (float) Math.copySign(z, r[3] - r[1]); t[o + 3] = (float) w; nlerp(q, t, o, peso); }
    }
    /** Donde apoya cada pie: x, z de la punta o del talon del izquierdo y del derecho. */
    public float[] pies(Datos.Persona per, boolean punta) { float[] r = new float[4], j = per.junta; for (int l = 0; l < 2; l++) { int h = Datos.h(l == 0 ? "foot_l" : "foot_r"), s = h * 12; float x = j[h * 3], z = j[h * 3 + 2] + (punta ? per.punta : per.talon)[l]; r[l * 2] = m[s] * x + m[s + 2] * z + m[s + 3]; r[l * 2 + 1] = m[s + 8] * x + m[s + 10] * z + m[s + 11]; } return r; }
    /** Si algo quedo debajo de ese piso, sube todo lo justo. Va despues de resuelve. */
    public void noHunde(Datos.Malla[] cuerpo, float piso) { float min = 9; for (Datos.Malla k : cuerpo) for (int i = 0; i < k.nv; i++) { int s = k.h0[i] * 12 + 4, u = k.h1[i] * 12 + 4, j = i * 3; float w = k.peso[i], x = k.xyz[j], y = k.xyz[j + 1], z = k.xyz[j + 2]; min = Math.min(min, w * (m[s] * x + m[s + 1] * y + m[s + 2] * z + m[s + 3]) + (1 - w) * (m[u] * x + m[u + 1] * y + m[u + 2] * z + m[u + 3])); } if (min < piso) baja(min - piso); }
    /** Cuanto separa los brazos gigantes: siempre unos grados (fijo), para que el muslo no les entre al andar; mas al volar por un golpe, cuando el muslo sube; nada mientras pega. */
    public static float abiertos(float vuelo, float pega, float fijo) { float v = Math.min(1, vuelo / .3f); return 20 * v + fijo * (1 - v) * (1 - Math.max(0, Math.min(1, pega))); }
    /** Separa los dos brazos del cuerpo, en grados. */
    public void abreBrazos(float g) { if (g < .01f) return; busca(); ladea(brazoI, g); ladea(brazoD, -g); }
    /** Los brazos gigantes que pegan para abajo frenan en el piso: el brazo entero gira en el hombro, hacia adelante, lo justo. Con las piernas ya puestas. */
    public void punos(Datos.Persona per, float piso) {
        busca(); float[] j = per.junta; for (int b : new int[]{brazoI, brazoD}) { int o = pecho * 12; float hy = m[o + 4] * j[b * 3] + m[o + 5] * j[b * 3 + 1] + m[o + 6] * j[b * 3 + 2] + m[o + 7], hz = m[o + 8] * j[b * 3] + m[o + 9] * j[b * 3 + 1] + m[o + 10] * j[b * 3 + 2] + m[o + 11];
            for (int v = 0; v < 8; v++) { float y = 9, z = 0; for (Datos.Malla k : per.nivel[1]) for (int i = 0; i < k.nv; i++) { int h = k.h0[i]; if (h != b + 1 && h != b + 2) continue; int s = h * 12 + 4, e = i * 3; float q = m[s] * k.xyz[e] + m[s + 1] * k.xyz[e + 1] + m[s + 2] * k.xyz[e + 2] + m[s + 3]; if (q < y) { y = q; z = m[s + 4] * k.xyz[e] + m[s + 5] * k.xyz[e + 1] + m[s + 6] * k.xyz[e + 2] + m[s + 7]; } }
                if (y >= piso - .002f) break; double r = Math.hypot(y - hy, z - hz), g = Math.acos(Math.max(0, Math.min(1, (hy - piso) / r))) - Math.atan2(z - hz, hy - y); if (g <= 0) break; float c = (float) Math.cos(g), n = (float) Math.sin(g);
                for (int h = b; h <= b + 2; h++) for (int k = 0; k < 4; k++) { int s = h * 12 + 4 + k; float y0 = m[s] - (k == 3 ? hy : 0), z0 = m[s + 4] - (k == 3 ? hz : 0); m[s] = y0 * c + z0 * n + (k == 3 ? hy : 0); m[s + 4] = z0 * c - y0 * n + (k == 3 ? hz : 0); } } }
    }
    private static final String[] PIERNAS = {"thigh_l", "calf_l", "foot_l", "thigh_r", "calf_r", "foot_r"};

    private static int[] recto;
    /** rigida: cuerpo de seis cajas. Torso, brazos y piernas giran enteros. */
    public void resuelve(float[] junta, boolean rigida) {
        if (rigida) { if (recto == null) { recto = new int[]{Datos.h("spine"), Datos.h("chest"), Datos.h("uarm_l"), Datos.h("farm_l"), Datos.h("hand_l"), Datos.h("uarm_r"), Datos.h("farm_r"), Datos.h("hand_r"), Datos.h("thigh_l"), Datos.h("calf_l"), Datos.h("foot_l"), Datos.h("thigh_r"), Datos.h("calf_r"), Datos.h("foot_r")}; } int[] r = recto; junta(r[0], r[1], 1); for (int k = 2; k < 14; k += 3) { junta(r[k], r[k + 1], .55f); junta(r[k], r[k + 2], 0); } }
        resuelve(junta);
    }

    /** Matrices de los huesos sobre la malla en reposo. */
    public void resuelve(float[] junta) {
        for (int i = 0; i < Datos.nh; i++) {
            int o = i * 4, s = i * 12; float x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3], cx = junta[i * 3], cy = junta[i * 3 + 1], cz = junta[i * 3 + 2];
            float a = 1 - 2 * (y * y + z * z), b = 2 * (x * y - z * w), c = 2 * (x * z + y * w), d = 2 * (x * y + z * w), e = 1 - 2 * (x * x + z * z), f = 2 * (y * z - x * w), g = 2 * (x * z - y * w), h = 2 * (y * z + x * w), k = 1 - 2 * (x * x + y * y);
            float tx = cx - a * cx - b * cy - c * cz, ty = cy - d * cx - e * cy - f * cz, tz = cz - g * cx - h * cy - k * cz; int p = Datos.padre[i];
            if (p < 0) { m[s] = a; m[s + 1] = b; m[s + 2] = c; m[s + 3] = tx + raiz[0]; m[s + 4] = d; m[s + 5] = e; m[s + 6] = f; m[s + 7] = ty + raiz[1]; m[s + 8] = g; m[s + 9] = h; m[s + 10] = k; m[s + 11] = tz + raiz[2]; continue; }
            int v = p * 12;
            for (int r = 0; r < 3; r++) { float A = m[v + r * 4], B = m[v + r * 4 + 1], C = m[v + r * 4 + 2], T = m[v + r * 4 + 3]; m[s + r * 4] = A * a + B * d + C * g; m[s + r * 4 + 1] = A * b + B * e + C * h; m[s + r * 4 + 2] = A * c + B * f + C * k; m[s + r * 4 + 3] = A * tx + B * ty + C * tz + T; }
        }
    }

    public void punto(int hueso, float[] junta, int j, float[] sal) {
        int s = hueso * 12; float x = junta[j * 3], y = junta[j * 3 + 1], z = junta[j * 3 + 2]; for (int r = 0; r < 3; r++) sal[r] = m[s + r * 4] * x + m[s + r * 4 + 1] * y + m[s + r * 4 + 2] * z + m[s + r * 4 + 3];
    }

    // ---- pierna apoyada en un punto del piso
    private static final float[] R1 = new float[9], R2 = new float[9], A = new float[9], B = new float[9], R3 = new float[9];

    /** Columnas: lateral, -eje del hueso, frente. */
    private static void base(float x, float y, float z, float kx, float ky, float kz, float[] o) {
        float n = -1 / (float) Math.sqrt(x * x + y * y + z * z); x *= n; y *= n; z *= n; float d = kx * x + ky * y + kz * z; kx -= x * d; ky -= y * d; kz -= z * d; n = 1 / (float) Math.sqrt(kx * kx + ky * ky + kz * kz); kx *= n; ky *= n; kz *= n;
        o[0] = y * kz - z * ky; o[3] = z * kx - x * kz; o[6] = x * ky - y * kx; o[1] = x; o[4] = y; o[7] = z; o[2] = kx; o[5] = ky; o[8] = kz;
    }

    /** El hueso que sigue despues de una bisagra: conserva el eje lateral del anterior (primera columna de o) y solo cambia la direccion. */
    private static void bisagra(float x, float y, float z, float[] o) {
        float n = -1 / (float) Math.sqrt(x * x + y * y + z * z); x *= n; y *= n; z *= n; float a = o[0], b = o[3], c = o[6]; o[1] = x; o[4] = y; o[7] = z; o[2] = b * z - c * y; o[5] = c * x - a * z; o[8] = a * y - b * x;
    }

    private static void porT(float[] a, float[] b, float[] o) { for (int r = 0; r < 3; r++) for (int c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c * 3] + a[r * 3 + 1] * b[c * 3 + 1] + a[r * 3 + 2] * b[c * 3 + 2]; }

    private void pon(int h, float[] R, float[] j, float x, float y, float z) { int s = h * 12; for (int r = 0; r < 3; r++) { for (int c = 0; c < 3; c++) m[s + r * 4 + c] = R[r * 3 + c]; m[s + r * 4 + 3] = (r == 0 ? x : r == 1 ? y : z) - R[r * 3] * j[h * 3] - R[r * 3 + 1] * j[h * 3 + 1] - R[r * 3 + 2] * j[h * 3 + 2]; } }

    /** Pierna de una sola caja: apunta al apoyo. El cuerpo baja lo justo para que el pie que carga toque el piso, asi tampoco patina. */
    public void piernaRigida(int lado, Datos.Persona per, float px, float pz, float giro, float baja, float minimo) {
        float[] j = per.junta; int mu = Datos.h(lado == 0 ? "thigh_l" : "thigh_r"), pa = mu + 1, pi = mu + 2, s = Datos.padre[mu] * 12; float ax = j[mu * 3], ay = j[mu * 3 + 1], az = j[mu * 3 + 2]; if (lado == 0) for (int i = 0; i < Datos.nh; i++) m[i * 12 + 7] -= baja;
        float hx = m[s] * ax + m[s + 1] * ay + m[s + 2] * az + m[s + 3], hy = m[s + 4] * ax + m[s + 5] * ay + m[s + 6] * az + m[s + 7], hz = m[s + 8] * ax + m[s + 9] * ay + m[s + 10] * az + m[s + 11], dx = px - hx, dz = pz - hz, h = (float) Math.sqrt(dx * dx + dz * dz), k = h > ay * .75f ? ay * .75f / h : 1; dx *= k; dz *= k; float dy = -(float) Math.sqrt(ay * ay - dx * dx - dz * dz), g = (float) Math.toRadians(giro) * .5f;
        hy += Math.max(0, Math.min(.16f, minimo - (hy + dy - .117f * h * k / ay)));   // la que vuela sube lo justo para no rozar el piso; el tope queda dentro del torso
        base(dx, dy, dz, (float) Math.sin(g), 0, (float) Math.cos(g), A); base(0, -1, 0, 0, 0, 1, B); porT(A, B, R1); for (int i = mu; i <= pi; i++) { int o = i * 12; for (int r = 0; r < 3; r++) { for (int c = 0; c < 3; c++) m[o + r * 4 + c] = R1[r * 3 + c]; m[o + r * 4 + 3] = (r == 0 ? hx : r == 1 ? hy : hz) - R1[r * 3] * ax - R1[r * 3 + 1] * ay - R1[r * 3 + 2] * az; } }
    }

    /** Altura de la cadera de ese lado, sin contar el largo de la pierna, y cuanto se abre hasta el apoyo: cuanto hay que bajar el cuerpo. */
    public float faltaBajar(int lado, Datos.Persona per, float px, float py, float pz) {
        float[] j = per.junta; int mu = Datos.h(lado == 0 ? "thigh_l" : "thigh_r"), s = Datos.padre[mu] * 12; float ax = j[mu * 3], ay = j[mu * 3 + 1], az = j[mu * 3 + 2], hx = m[s] * ax + m[s + 1] * ay + m[s + 2] * az + m[s + 3], hy = m[s + 4] * ax + m[s + 5] * ay + m[s + 6] * az + m[s + 7], hz = m[s + 8] * ax + m[s + 9] * ay + m[s + 10] * az + m[s + 11], h2 = Math.min((px - hx) * (px - hx) + (pz - hz) * (pz - hz), ay * ay * .56f); return hy - py - (float) Math.sqrt(ay * ay - h2);
    }

    public void baja(float cuanto) { for (int i = 0; i < Datos.nh; i++) m[i * 12 + 7] -= cuanto; }
    /** Cuanto tiene que bajar la cadera para que el talon llegue al piso con ese angulo. 0 si llega. */
    public float falta(int lado, Datos.Persona per, float px, float py, float pz, float giro, float inc) {
        float[] j = per.junta; int mu = Datos.h(lado == 0 ? "thigh_l" : "thigh_r"), pa = mu + 1, pi = mu + 2, s = Datos.padre[mu] * 12; float ax = j[mu * 3], ay = j[mu * 3 + 1], az = j[mu * 3 + 2], hx = m[s] * ax + m[s + 1] * ay + m[s + 2] * az + m[s + 3], hy = m[s + 4] * ax + m[s + 5] * ay + m[s + 6] * az + m[s + 7], hz = m[s + 8] * ax + m[s + 9] * ay + m[s + 10] * az + m[s + 11];
        float l = (largo(j, mu, pa) + largo(j, pa, pi)) * .984f, al = j[pi * 3 + 1], ta = per.talon[lado]; double k = Math.toRadians(inc), g = Math.toRadians(giro), st = Math.sin(k), ct = Math.cos(k), wy = -al + ct * al + st * ta, wz = ta + st * al - ct * ta, dx = px + Math.sin(g) * wz - hx, dz = pz + Math.cos(g) * wz - hz, h = l * l - dx * dx - dz * dz;
        return h <= 0 ? .14f : (float) Math.max(0, hy - (py + al + wy) - Math.sqrt(h));
    }
    private static float largo(float[] j, int a, int b) { float x = j[b * 3] - j[a * 3], y = j[b * 3 + 1] - j[a * 3 + 1], z = j[b * 3 + 2] - j[a * 3 + 2]; return (float) Math.sqrt(x * x + y * y + z * z); }

    /** Suela en (px, py, pz), en el espacio del modelo. Si no llega, levanta el talon girando sobre la punta. Llamar despues de resuelve(). */
    public void pierna(int lado, Datos.Persona per, float px, float py, float pz, float giro, float inc) { una(lado, per, px, py, pz, giro, inc); }
    /** suelo: altura del piso bajo ese pie. La pantorrilla de varios especiales es mas gruesa que el pie y entraba en el piso al inclinarse: levanta el talon lo justo, apoyado o en el aire, asi no salta al despegar. */
    public void pierna(int lado, Datos.Persona per, float px, float py, float pz, float giro, float inc, float suelo) {
        una(lado, per, px, py, pz, giro, inc); float[] c = per.canilla(lado); if (c[0] > c[1] || !per.oficio.startsWith("_")) return; float d = entra(lado, c, suelo); if (d < .005f) return; float a = 0, b = 55, era = inc; inc = Math.max(0, inc);
        for (int v = 0; v < 6; v++) { float k = v == 0 ? b : (a + b) / 2; una(lado, per, px, py, pz, giro, inc + k); if (entra(lado, c, suelo) < .005f) b = k; else if (v == 0) break; else a = k; }
        float w = Math.min(1, (d - .005f) / zona); una(lado, per, px, py, pz, giro, era + (inc + b - era) * w * w * (3 - 2 * w));   // de a poco: al dejar de hacer falta, la rodilla saltaba 20 grados en un cuadro
    }
    /** en cuantos bloques de roce se suelta ese talon; al morir, en mas: la cadera baja rapido */ public float zona = .02f;
    private float entra(int lado, float[] c, float suelo) { int s = Datos.h(lado == 0 ? "calf_l" : "calf_r") * 12 + 4; float min = 9; for (int e = 0; e < 4; e++) min = Math.min(min, m[s] * c[e & 1] + m[s + 1] * c[2] + m[s + 2] * c[3 + (e >> 1)] + m[s + 3]); return suelo - min; }
    private void una(int lado, Datos.Persona per, float px, float py, float pz, float giro, float inc) {
        float[] j = per.junta; int mu = Datos.h(lado == 0 ? "thigh_l" : "thigh_r"), pa = mu + 1, pi = mu + 2, s = Datos.padre[mu] * 12; float ax = j[mu * 3], ay = j[mu * 3 + 1], az = j[mu * 3 + 2], bx = j[pa * 3] - ax, by = j[pa * 3 + 1] - ay, bz = j[pa * 3 + 2] - az, cx = j[pi * 3] - j[pa * 3], cy = j[pi * 3 + 1] - j[pa * 3 + 1], cz = j[pi * 3 + 2] - j[pa * 3 + 2];
        float hx = m[s] * ax + m[s + 1] * ay + m[s + 2] * az + m[s + 3], hy = m[s + 4] * ax + m[s + 5] * ay + m[s + 6] * az + m[s + 7], hz = m[s + 8] * ax + m[s + 9] * ay + m[s + 10] * az + m[s + 11], l1 = (float) Math.sqrt(bx * bx + by * by + bz * bz), l2 = (float) Math.sqrt(cx * cx + cy * cy + cz * cz), al = j[pi * 3 + 1], punta = per.punta[lado], talon = per.talon[lado], g = (float) Math.toRadians(giro), sg = (float) Math.sin(g), cg = (float) Math.cos(g), dx, dy, dz, D, st, ct;
        float alto = 0, bajo = 0; int paso = 0; for (float th = inc, da = 99, ta = inc; ; th = paso == 99 ? ta : paso > 0 ? (alto + bajo) / 2 : Math.max(th, 0) + 3) {
            float k = (float) Math.toRadians(th), qy = -al, qz = th >= 0 ? punta : talon; st = (float) Math.sin(k); ct = (float) Math.cos(k); float wy = qy - (ct * qy - st * qz), wz = qz - (st * qy + ct * qz); dx = px + sg * wz - hx; dy = py + al + wy - hy; dz = pz + cg * wz - hz; D = (float) Math.sqrt(dx * dx + dy * dy + dz * dz); if (paso == 99) break; if (paso == 0 && (D < (l1 + l2) * .985f || th >= 72)) { if (th <= inc + .01f || th >= 72) break; paso = 1; alto = th; bajo = Math.max(inc, th - 3); }
            else if (paso == 0) { if (D >= da) paso = 99; else { da = D; ta = th; } }   // con el cuerpo cayendo para atras, levantar el talon aleja el pie: se queda como estaba
            else if (paso > 0) { if (D < (l1 + l2) * .985f) alto = th; else bajo = th; if (++paso > 6) break; }
        }
        float e = Math.max(.12f, Math.min(D, (l1 + l2) * .998f)); dx /= D; dy /= D; dz /= D; float t = g * .4f + (lado == 0 ? .16f : -.38f), kx = (float) Math.sin(t), ky = 0, kz = (float) Math.cos(t), n = kx * dx + kz * dz; kx -= dx * n; ky -= dy * n; kz -= dz * n; n = 1 / (float) Math.sqrt(kx * kx + ky * ky + kz * kz); kx *= n; ky *= n; kz *= n;
        float ca = Math.max(-1, Math.min(1, (l1 * l1 + e * e - l2 * l2) / (2 * l1 * e))), sa = (float) Math.sqrt(1 - ca * ca), ux = dx * ca + kx * sa, uy = dy * ca + ky * sa, uz = dz * ca + kz * sa, rx = hx + ux * l1, ry = hy + uy * l1, rz = hz + uz * l1, fx = hx + dx * e, fy = hy + dy * e, fz = hz + dz * e;
        base(ux, uy, uz, kx, ky, kz, A); base(bx, by, bz, 0, 0, 1, B); porT(A, B, R1); bisagra(fx - rx, fy - ry, fz - rz, A); base(cx, cy, cz, 0, 0, 1, B); porT(A, B, R2);
        R3[0] = cg; R3[1] = sg * st; R3[2] = sg * ct; R3[3] = 0; R3[4] = ct; R3[5] = -st; R3[6] = -sg; R3[7] = cg * st; R3[8] = cg * ct; pon(mu, R1, j, hx, hy, hz); pon(pa, R2, j, rx, ry, rz); pon(pi, R3, j, fx, fy, fz);
    }

    /** Postura de marcha para esa velocidad (m/s): mezcla las dos marchas vecinas en la misma fase. */
    public void marcha(float v, float fase) {
        boolean baja = v < 1; Datos.Clip a = Datos.CLIPS.get(baja ? "arrastra" : "camina"), b = Datos.CLIPS.get(baja ? "camina" : "corre"); pon(a, fase); mezcla(b, fase, Math.max(0, Math.min(1, baja ? (v - .45f) / .55f : (v - 1) / 1.3f)), -1);
    }
}
