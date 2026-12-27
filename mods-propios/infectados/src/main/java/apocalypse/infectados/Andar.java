package apocalypse.infectados;

/**
 * Paso a paso de un infectado. Cada pie apoyado queda clavado en un punto del mundo hasta que le toca moverse; de ahi salen solos el
 * arranque, la frenada, el giro, los escalones y las pendientes. Se llama una vez por tick y se dibuja entre ticks. No usa clases del cliente.
 * Misma formula que prototipos/realista/marcha.py: largo(v) metros por ciclo y apoyo(v) de ciclo con el pie en el piso.
 */
public final class Andar {
    /** Altura del piso en ese punto, buscando cerca de y. NaN si hay pared o vacio. */
    public interface Suelo { double altura(double x, double z, double y); }

    static final float COJERA = .06f, DESFASE = .53f; static final float[] DESPEGA = {30, 20};

    public static final class Pie {
        public double x, y, z; public float giro; public boolean vuela;           // donde esta apoyado, o hacia donde va
        double sx, sy, sz, ox, oy, oz; float sg, og; public float u; float ua, alza, talon, /** talon arriba con la punta todavia en el piso, 0 a 1 */ pre, preA, salio, /** cuanto se abre hacia afuera en el aire, metros */ abre, /** despacio despega rapido, para no rozar; corriendo, de a poco */ suave = .8f; public int apoyado = 9; boolean hecho;
        final int lado; Pie(int l) { lado = l; }

        /** x, y, z del apoyo, giro, inclinacion del pie (+ = talon arriba) */
        void mira(float pt, double[] r) {
            if (!vuela) { r[0] = x; r[1] = y; r[2] = z; r[3] = giro; double w = preA + (pre - preA) * pt; r[4] = -14 * Math.max(0, 1 - (apoyado + pt) / 2.5) + DESPEGA[lado] * w * w * (3 - 2 * w); return; }
            boolean sube = y > sy + .2, cae = y < sy - .2; double f = ua + (u - ua) * pt, fh = sube ? Math.max(0, (f - .22) / .78) : cae ? Math.min(1, f / .72) : Math.max(0, Math.min(1, (f - .10f) / .88f)), q = fh * fh * fh * (10 - 15 * fh + 6 * fh * fh), tx = ox + (x - ox) * pt, ty = oy + (y - oy) * pt, tz = oz + (z - oz) * pt, h = sube ? Math.min(1, f * 2.2) : cae ? Math.max(0, (f - .62) / .38) : f; h = h * h * (3 - 2 * h);
            r[0] = sx + (tx - sx) * q; r[2] = sz + (tz - sz) * q; r[1] = sy + (ty - sy) * h + alza * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(f, .8))), suave); r[3] = sg + dif(og + dif(giro - og) * pt - sg) * Math.min(1, f * 1.3); r[4] = salio * (1 - f) * (1 - f) * (1 - f) + talon * 6.75 * f * (1 - f) * (1 - f) - 14 * f * f * f;
            double g = Math.toRadians(r[3]), b = abre * Math.pow(Math.sin(Math.PI * f), 4) * (lado == 0 ? 1 : -1); r[0] += b * Math.cos(g); r[2] += b * Math.sin(g);
        }
    }

    public final Pie[] pie = {new Pie(0), new Pie(1)};
    /** velocidad del tick anterior; 0 quieto a 1 andando, sin saltos */ public float vA, anda, andaA; /** metros recorridos, para el que se arrastra */ public float camino, caminoA; public float v, fase, faseA, acel, acelA, curva, curvaA; /** altura del piso que siente la cadera */ public double piso, pisoA; public boolean aire; private int ticksAire;
    /** Cayendo: 0 a 1. Agachado por el golpe contra el piso: 0 a 1, mas cuanto mas alta la caida. */ public float vuelo, vueloA, agacha, agachaA; private double alto; private float fuerza; private int desde = 99;
    private double lx, ly, lz, vx, vz; private float lg; private boolean listo;

    public static float largo(float v) { return .50f + .45f * (float) Math.pow(v, .9); }
    public static float apoyo(float v) { return Math.max(.36f, Math.min(.66f, .68f - .13f * v)); }
    static float dif(double g) { return (float) (g - 360 * Math.floor((g + 180) / 360)); }

    /** -1 si el cuerpo se dibuja en espejo: el pie 0 pasa a estar a la derecha. Ponerlo antes del primer tick. */
    public int espejo = 1; /** Donde arranca el ciclo (0 a 1) y cuanto mas largo o mas corto da el paso (cerca de 1). Ponerlos antes del primer tick. */ public float inicio = 0, zancada = 1;
    /** Largo real del pie hacia adelante y hacia atras del tobillo, en metros: la suela no puede atravesar un escalon. */
    private float punta = .17f, talon = .12f;
    public void mide(Datos.Persona q, float esc) { punta = Math.max(.12f, Math.max(q.punta[0], q.punta[1])) * esc + .02f; talon = Math.max(.10f, -Math.min(q.talon[0], q.talon[1])) * esc + .02f; }

    /** Cuanto dobla las rodillas al caer de esa altura. Bajar un escalon o un bloque no se nota. */
    public static float golpe(double caida) { return (float) Math.max(0, Math.min(1, (caida - 1.3) / 2.7)); }
    /** Baja de golpe en dos ticks y se levanta en catorce. */
    public static float resorte(int t) { if (t < 2) return (t + 1) / 2f; float u = Math.min(1, (t - 1) / 14f); return 1 - u * u * (3 - 2 * u); }

    public void olvida() { listo = false; }

    /** Punto del piso bajo el tobillo con la persona quieta. */
    private void reposo(int l, double x, double z, float giro, float[] j, float esc, float quieta, double[] r) {
        int k = Datos.h(l == 0 ? "foot_l" : "foot_r") * 3; double a = Math.toRadians(giro), c = Math.cos(a), s = Math.sin(a), px = espejo * (j[k] + (l == 0 ? .01 : -.02)) * esc, pz = (j[k + 2] + quieta * (l == 0 ? .07 : -.09)) * esc; r[0] = x + px * c - pz * s; r[1] = z + px * s + pz * c;
    }

    private final double[] t = new double[2];

    public void tick(double x, double y, double z, float giro, boolean enSuelo, float agua, float esc, float[] j, Suelo s) {
        double dx = x - lx, dz = z - lz, d = Math.sqrt(dx * dx + dz * dz);
        if (!listo || d > 2.5 || Math.abs(y - ly) > 3) { listo = true; piso = pisoA = y; v = vA = anda = andaA = acel = acelA = curva = curvaA = 0; fase = faseA = inicio; vx = vz = 0; vuelo = vueloA = agacha = agachaA = 0; alto = y; desde = 99; lx = x; ly = y; lz = z; lg = giro; for (Pie p : pie) { reposo(p.lado, x, z, giro, j, esc, 1, t); planta(p, y, s, giro); } return; }
        float va = vA = v; v += (float) (d * 20 - v) * .35f; andaA = anda; { float o = v > .12f ? 1 : 0; anda += Math.max(-.14f, Math.min(.2f, (o - anda) * .45f)); if (Math.abs(o - anda) < .01f) anda = o; } vx += (dx - vx) * .45; vz += (dz - vz) * .45; double vm = Math.sqrt(vx * vx + vz * vz); boolean camina = d * 20 > .10; float L = largo(v) * esc * zancada;
        caminoA = camino; camino += (float) d; if (camino > 4000) { camino -= 4000; caminoA -= 4000; } faseA = fase; if (camina) fase += (float) d / L; if (fase > 1000) { fase -= 1000; faseA -= 1000; }
        acelA = acel; acel += ((v - va) * 20 - acel) * .3f; curvaA = curva; curva += (dif(giro - lg) * Math.min(1, v) - curva) * .25f; ticksAire = enSuelo ? 0 : ticksAire + 1; aire = ticksAire > 6 && y - ly < -.3;
        vueloA = vuelo; vuelo += ((aire ? 1 : 0) - vuelo) * (aire ? .3f : .6f); agachaA = agacha; desde++; if (!enSuelo) alto = Math.max(alto, y); else { float f = golpe(alto - y); if (f > 0 && agua < .1f) { fuerza = f; desde = 0; } alto = y; } agacha = fuerza * resorte(desde);
        for (Pie p : pie) {
            int l = p.lado; float ap = apoyo(v) - (l == 1 ? COJERA : 0), f = fase - (l == 1 ? DESFASE : 0); f -= (float) Math.floor(f);
            if (p.vuela && p.u >= 1) { p.vuela = false; p.hecho = true; p.apoyado = -1; } if (f < ap) p.hecho = false;
            if (aire) { reposo(l, x, z, giro, j, esc, 2, t); suelta(p, giro, v); p.ua = p.u = .5f; p.ox = p.x; p.oy = p.y; p.oz = p.z; p.x = t[0]; p.y = y + (l == 0 ? .02 : .20) * esc; p.z = t[1]; p.sx = p.x; p.sy = p.y; p.sz = p.z; p.alza = .04f; continue; }
            float ritmo = camina ? (float) d / L / (1 - ap) : 0;
            p.preA = p.pre; { float w = !camina || p.vuela || p.hecho || f > .93f ? 0 : Math.max(0, Math.min(1, (f + (float) d / L - (ap - .15f)) / .15f)); p.pre = w > p.pre ? w : p.pre + (w - p.pre) * .5f; }
            if (!p.vuela) { p.apoyado++;
                Pie o = pie[1 - l]; reposo(l, x, z, giro, j, esc, camina ? 0 : 1, t); double ex = p.x - t[0], ez = p.z - t[1], e = Math.sqrt(ex * ex + ez * ez); float g = Math.abs(dif(p.giro - salida(l, giro))); boolean otro = !o.vuela || o.u > .7f;
                boolean lejos = e > (camina ? L * ap * .55 + .20 : .13), torcido = g > (camina ? 50 : 32), alto = Math.abs(p.y - y) > .8; if (camina && f >= ap && f < .93f && !p.hecho || otro && (lejos || torcido) || alto || e > .75 * esc) { suelta(p, giro, v); p.alza = ((l == 0 ? .085f : .055f) + (l == 0 ? .085f : .075f) * marcha()) * (camina ? 1 : .95f) + .12f * agua; }
            }
            if (p.vuela) {
                p.ua = p.u; p.u = Math.min(1, p.u + Math.max(ritmo, camina ? 1 / 13f : 1 / 7f)); p.ox = p.x; p.oy = p.y; p.oz = p.z; p.og = p.giro;
                if (p.ua < .8f) { double falta = (1 - p.u) / Math.max(1e-3, p.u - p.ua), q = vm < 1e-4 || !camina ? 0 : Math.min(1, v / .3) * L * ap * .47 / vm; falta = camina ? Math.min(falta, 14) : 0; reposo(l, x, z, giro, j, esc, camina ? 0 : 1, t); t[0] += vx * (falta + q); t[1] += vz * (falta + q); planta(p, y, s, giro); }
                if (p.ua == 0) { p.ox = p.x; p.oy = p.y; p.oz = p.z; p.og = p.giro; }
            }
        }
        // la cadera sigue a los pies: sobre el mas bajo, un poco hacia el mas alto
        double lo = 1e9, hi = -1e9; for (Pie p : pie) { double h = p.vuela && p.u < .35f ? p.sy : p.y; lo = Math.min(lo, h); hi = Math.max(hi, h); } double q = aire ? y : lo + (hi - lo) * .22; pisoA = piso; piso += (q - piso) * (aire ? .7 : .42); piso = Math.max(y - .75, Math.min(y + .55, piso)); lx = x; ly = y; lz = z; lg = giro;
    }

    private float salida(int l, float giro) { return giro + espejo * (l == 0 ? -8 : 20); }

    private void suelta(Pie p, float giro, float v) { if (p.vuela) return; p.vuela = true; p.u = p.ua = 0; p.sx = p.x; p.sy = p.y; p.sz = p.z; p.sg = p.giro; p.salio = DESPEGA[p.lado] * p.pre * p.pre * (3 - 2 * p.pre); p.pre = p.preA = 0; p.suave = .8f + .22f * marcha(); p.abre = p.lado == 0 ? .012f : .05f; p.talon = p.lado == 0 ? 28 + 27 * marcha() : 20 + 25 * marcha(); }

    /** Lleva el destino t al piso real. Si ahi hay pared o vacio, acorta el paso. */
    private void planta(Pie p, double y, Suelo s, float giro) {
        double h = s.altura(t[0], t[1], y); if (Double.isNaN(h)) { t[0] = (t[0] + lx) / 2; t[1] = (t[1] + lz) / 2; h = s.altura(t[0], t[1], y); if (Double.isNaN(h)) h = y; }
        double a = Math.toRadians(giro), px = -Math.sin(a), pz = Math.cos(a), k = s.altura(t[0] + px * punta, t[1] + pz * punta, y);   // la punta no puede quedar metida en un escalon
        if (k > h + .12) { if (k - y < 1.05 && k - p.sy < 1.05) { t[0] += px * punta; t[1] += pz * punta; h = k; } else { t[0] -= px * .15; t[1] -= pz * .15; } } if (s.altura(t[0] - px * talon, t[1] - pz * talon, y) > h + .12 && p.sy > h + .12) { t[0] += px * talon; t[1] += pz * talon; h = Double.isNaN(k) ? h : Math.min(h, k); }   // ni el talon en el que baja
        p.x = t[0]; p.y = h; p.z = t[1]; p.giro = salida(p.lado, giro);
    }

    public float velocidad(float pt) { return vA + (v - vA) * pt; }
    /** 0 = quieto, 1 = andando */
    public float andando(float pt) { float u = andaA + (anda - andaA) * pt; return u * u * (3 - 2 * u); }
    /** 0 = arrastra, 1 = corre */
    public float marcha() { return Math.max(0, Math.min(1, (v - .45f) / 1.85f)); }

    private final double[] r = new double[5];

    /** Pone las dos piernas de la pose, ya resuelta, sobre sus apoyos. cx, cy, cz, giro: el cuerpo en este instante. */
    public void piernas(Pose p, Datos.Persona j, double cx, double cy, double cz, float giro, float esc, float pt) {
        double a = Math.toRadians(giro), c = Math.cos(a), s = Math.sin(a);
        if (j.rigida) {
            float baja = -9; for (Pie q : pie) if (!q.vuela || pie[1 - q.lado].vuela) { q.mira(pt, r); double x = (r[0] - cx) / esc, z = (r[2] - cz) / esc; baja = Math.max(baja, p.faltaBajar(q.lado, j, espejo * (float) (x * c + z * s), (float) ((r[1] - cy) / esc), (float) (-x * s + z * c))); }
            for (Pie q : pie) { q.mira(pt, r); double x = (r[0] - cx) / esc, z = (r[2] - cz) / esc; p.piernaRigida(q.lado, j, espejo * (float) (x * c + z * s), (float) (-x * s + z * c), espejo * dif(giro - r[3]), q.lado == 0 ? baja : 0, (float) ((r[1] - cy) / esc) + (q.vuela ? .015f : 0)); } return;
        }
        /* un pie que quedo adelante no llega levantando el talon: baja la cadera */ float cae = 0; for (Pie q : pie) { q.mira(pt, r); double x = (r[0] - cx) / esc, z = (r[2] - cz) / esc, peso = Math.max(Math.min(1, -r[4] / 6), Math.abs(r[1] - cy) > .2 ? 0 : Math.min(1, (-x * s + z * c - .12) / .12)); if (peso <= 0) continue; cae = Math.max(cae, (float) peso * p.falta(q.lado, j, espejo * (float) (x * c + z * s), (float) ((r[1] - cy) / esc), (float) (-x * s + z * c), espejo * dif(giro - r[3]), (float) r[4])); } if (cae > 0) p.baja(Math.min(.14f, cae));
        for (Pie q : pie) { q.mira(pt, r); double x = (r[0] - cx) / esc, y = (r[1] - cy) / esc, z = (r[2] - cz) / esc; p.pierna(q.lado, j, espejo * (float) (x * c + z * s), (float) y, (float) (-x * s + z * c), espejo * dif(giro - r[3]), (float) r[4], aire ? -99 : (float) ((q.vuela ? Math.min(q.sy, q.y) : r[1]) - cy) / esc); }
    }
}
