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
        double sx, sy, sz, ox, oy, oz; float sg, og; public float u; float ua, alza, talon, /** talon arriba con la punta todavia en el piso, 0 a 1 */ pre, preA, salio, /** cuanto se abre hacia afuera en el aire, metros */ abre, /** despacio despega rapido, para no rozar; corriendo, de a poco */ suave = .8f; public int apoyado = 9; boolean hecho; /** en el aire con el cuerpo: no busca el piso */ boolean cuelga; float inc, incA, /** cuanto del paso hace por tick, como minimo */ prisa;
        final int lado; Pie(int l) { lado = l; }

        /** El que frena o arranca levanta el talon de a poco: de golpe, la punta empujaba el tobillo 5 cm en un cuadro. A paso parejo (suave = .8) no cambia nada. */
        private double talonDeAPoco(double f) { double q = Math.min(1, f / Math.max(1e-6, .6 * (suave - .8))); return q * q * (3 - 2 * q); }

        /** x, y, z del apoyo, giro, inclinacion del pie (+ = talon arriba) */
        void mira(float pt, double[] r) {
            if (cuelga) { r[0] = ox + (x - ox) * pt; r[1] = oy + (y - oy) * pt; r[2] = oz + (z - oz) * pt; r[3] = og + dif(giro - og) * pt; r[4] = incA + (inc - incA) * pt; return; }
            if (!vuela) { r[0] = x; r[1] = y; r[2] = z; r[3] = giro; double w = preA + (pre - preA) * pt; r[4] = -14 * Math.max(0, 1 - (apoyado + pt) / 2.5) + DESPEGA[lado] * w * w * (3 - 2 * w); return; }
            if (prisa > 0) { double f = ua + (u - ua) * pt, q = f * f * (3 - 2 * f); r[0] = sx + (ox + (x - ox) * pt - sx) * q; r[1] = sy + (oy + (y - oy) * pt - sy) * Math.min(1, f * 1.15); r[2] = sz + (oz + (z - oz) * pt - sz) * q; r[3] = sg + dif(og + dif(giro - og) * pt - sg) * q; r[4] = salio * (1 - q); return; }   // aterriza
            boolean sube = y > sy + .2, cae = y < sy - .2; double f = ua + (u - ua) * pt, fh = sube ? Math.max(0, (f - .22) / .78) : cae ? Math.min(1, f / .72) : Math.max(0, Math.min(1, (f - .10f) / .88f)), q = fh * fh * fh * (10 - 15 * fh + 6 * fh * fh), tx = ox + (x - ox) * pt, ty = oy + (y - oy) * pt, tz = oz + (z - oz) * pt, h = sube ? Math.min(1, f * 2.2) : cae ? Math.max(0, (f - .30) / .70) : f; h = h * h * (3 - 2 * h);
            r[0] = sx + (tx - sx) * q; r[2] = sz + (tz - sz) * q; r[1] = sy + (ty - sy) * h + alza * (cae ? .5 : 1) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(f, .8))), suave); r[3] = sg + dif(og + dif(giro - og) * pt - sg) * Math.min(1, f * 1.3); r[4] = salio * (1 - f) * (1 - f) * (1 - f) + talon * 6.75 * f * (1 - f) * (1 - f) * talonDeAPoco(f) - 14 * f * f * f;
            double g = Math.toRadians(r[3]), b = abre * Math.pow(Math.sin(Math.PI * f), 4) * (lado == 0 ? 1 : -1); r[0] += b * Math.cos(g); r[2] += b * Math.sin(g);
        }
    }

    public final Pie[] pie = {new Pie(0), new Pie(1)};
    /** velocidad del tick anterior; 0 quieto a 1 andando, sin saltos */ public float vA, anda, andaA; /** metros recorridos, para el que se arrastra */ public float camino, caminoA; public float v, fase, faseA, acel, acelA, curva, curvaA; /** altura del piso que siente la cadera */ public double piso, pisoA; public boolean aire; private int ticksAire;
    /** Cayendo: 0 a 1. Agachado por el golpe contra el piso: 0 a 1, mas cuanto mas alta la caida. */ public float vuelo, vueloA, agacha, agachaA; private double alto; private float fuerza; private int desde = 99;
    /** Ticks desde el ultimo daño; lo pone quien lo dibuja. El empujon del juego lo tira casi dos metros atras con un saltito: ahi los pies van con el cuerpo, no clavados. */ public int golpeado = 99; /** Ya no da pasos; el pie que estaba en el aire termina de bajar. */ public boolean muerto; private boolean lanzado; /** cuanto del salto se ve: el empujon, menos de la mitad; bajar un bloque, todo */ private double sal = 1; private final double[] aca = new double[5];
    private double lx, ly, lz, vx, vz; private float lg; private boolean listo;

    public static float largo(float v) { return .50f + .45f * (float) Math.pow(v, .9); }
    public static float apoyo(float v) { return Math.max(.36f, Math.min(.66f, .68f - .13f * v)); }
    static float dif(double g) { return (float) (g - 360 * Math.floor((g + 180) / 360)); }

    /** -1 si el cuerpo se dibuja en espejo: el pie 0 pasa a estar a la derecha. Ponerlo antes del primer tick. */
    public int espejo = 1; /** Donde arranca el ciclo (0 a 1) y cuanto mas largo o mas corto da el paso (cerca de 1). Ponerlos antes del primer tick. */ public float inicio = 0, zancada = 1;
    /** Largo real del pie hacia adelante y hacia atras del tobillo, en metros: la suela no puede atravesar un escalon. */
    private float punta = .17f, talon = .12f, /** cuanto separa cada pie del centro, de mas: los de muslos gruesos no pueden pisar juntos */ ancho;
    public void mide(Datos.Persona q, float esc) { ancho = q.ancho()[0]; punta = Math.max(.12f, Math.max(q.punta[0], q.punta[1])) * esc + .02f; talon = Math.max(.10f, -Math.min(q.talon[0], q.talon[1])) * esc + .02f; }

    /** Cuanto dobla las rodillas al caer de esa altura. Bajar un escalon o un bloque no se nota. */
    public static float golpe(double caida) { return (float) Math.max(0, Math.min(1, (caida - 1.3) / 2.7)); }
    /** Baja de golpe en tres ticks y se levanta en catorce. */
    public static float resorte(int t) { if (t < 3) { float q = (t + 1) / 3f; return q * q * (3 - 2 * q); } float u = Math.min(1, (t - 2) / 14f); return 1 - u * u * (3 - 2 * u); }

    public void olvida() { listo = false; }

    /** Punto del piso bajo el tobillo con la persona quieta. */
    private void reposo(int l, double x, double z, float giro, float[] j, float esc, float quieta, double[] r) {
        int k = Datos.h(l == 0 ? "foot_l" : "foot_r") * 3; double a = Math.toRadians(giro), c = Math.cos(a), s = Math.sin(a), px = espejo * (j[k] + (l == 0 ? .01 + ancho : -.02 - ancho) + (1 - Math.min(1, quieta)) * Math.min(9, Math.abs(curva)) * .03 * (l == 0 ? 1 : -1)) * esc, pz = (j[k + 2] + quieta * (l == 0 ? .07 : -.09)) * esc; r[0] = x + px * c - pz * s; r[1] = z + px * s + pz * c;
    }

    private final double[] t = new double[2];

    public void tick(double x, double y, double z, float giro, boolean enSuelo, float agua, float esc, float[] j, Suelo s) {
        double dx = x - lx, dz = z - lz, d = Math.sqrt(dx * dx + dz * dz);
        if (!listo || d > 2.5 || Math.abs(y - ly) > 3) { listo = true; piso = pisoA = y; v = vA = anda = andaA = acel = acelA = curva = curvaA = 0; fase = faseA = inicio; vx = vz = 0; vuelo = vueloA = agacha = agachaA = 0; alto = y; desde = 99; lx = x; ly = y; lz = z; lg = giro; lanzado = false; for (Pie p : pie) { p.cuelga = false; p.prisa = 0; reposo(p.lado, x, z, giro, j, esc, 1, t); planta(p, y, s, giro); } return; }
        boolean antes = lanzado; double suelo = lanzado || aire || !enSuelo ? s.altura(x, z, y) : y; if (Double.isNaN(suelo)) suelo = y - 1.3; boolean emp = !enSuelo && golpeado < 8, caeB = !enSuelo && y - ly < -.05 && y - suelo > .3; if (!lanzado) sal = emp ? .4 : 1; lanzado = agua < .1f && (lanzado || aire ? !enSuelo || y - suelo > .12 : emp || caeB); double ve = lanzado ? suelo + (y - suelo) * sal : y;
        double av = d; if (lanzado || golpeado < 14) { double a = Math.toRadians(giro); av = Math.max(0, Math.min(d, -Math.sin(a) * dx + Math.cos(a) * dz)); }   // empujado hacia atras no es correr
        float va = vA = v; v += (float) (av * 20 - v) * .35f; andaA = anda; { float o = v > .12f ? 1 : 0; anda += Math.max(-.14f, Math.min(.2f, (o - anda) * .45f)); if (Math.abs(o - anda) < .01f) anda = o; } vx += (dx - vx) * .45; vz += (dz - vz) * .45; double vm = Math.sqrt(vx * vx + vz * vz); boolean camina = av * 20 > .10; float L = largo(v) * esc * zancada;
        caminoA = camino; camino += (float) d; if (camino > 4000) { camino -= 4000; caminoA -= 4000; } faseA = fase; if (camina) fase += (float) av / L; if (fase > 1000) { fase -= 1000; faseA -= 1000; }
        acelA = acel; acel += ((v - va) * 20 - acel) * .3f; curvaA = curva; curva += (dif(giro - lg) * Math.min(1, v) - curva) * .25f; ticksAire = enSuelo ? 0 : ticksAire + 1; aire = ticksAire > 6 && y - ly < -.3; if (aire) lanzado = false;
        vueloA = vuelo; vuelo += ((aire ? 1 : lanzado ? .3f : 0) - vuelo) * (aire || lanzado || antes ? .3f : .6f); agachaA = agacha; desde++; if (!enSuelo) alto = Math.max(alto, y); else { float f = golpe(alto - y); if (f > 0 && agua < .1f) { fuerza = f; desde = 0; } else if (antes && sal < 1) { fuerza = .28f; desde = 0; } alto = y; } agacha = fuerza * resorte(desde);
        for (Pie p : pie) {
            int l = p.lado; float ap = apoyo(v) - (l == 1 ? COJERA : 0), f = fase - (l == 1 ? DESFASE : 0); f -= (float) Math.floor(f);
            if (p.vuela && p.u >= 1) { p.vuela = false; p.hecho = true; p.apoyado = p.prisa > 0 ? 3 : -1; p.prisa = 0; } if (f < ap) p.hecho = false;
            if (aire || lanzado) {   // va con el cuerpo: parte de donde esta el pie y se acomoda de a poco
                p.mira(1, aca); reposo(l, x, z, giro, j, esc, aire ? 2 : 1, t); double sube = Math.max(0, Math.min(1, (y - suelo) / .5)), ty = aire ? y + (l == 0 ? .02 : .20) * esc : ve + (l == 0 ? .02 : .10) * sube * esc; if (!aire) { double a = Math.toRadians(giro), f2 = (l == 0 ? .12 : .32) * sube * esc; t[0] -= Math.sin(a) * f2; t[1] += Math.cos(a) * f2; }
                if (!p.cuelga) { p.cuelga = p.vuela = true; p.u = p.ua = 0; p.inc = (float) aca[4]; p.pre = p.preA = 0; } p.ox = aca[0]; p.oy = aca[1]; p.oz = aca[2]; p.og = (float) aca[3]; double bx = aca[0] + dx, bz = aca[2] + dz, by = aca[1] + (y - ly) * (aire ? 1 : sal);
                p.x = bx + (t[0] - bx) * .4; p.z = bz + (t[1] - bz) * .4; p.y = by + Math.max(-.22, (ty - by) * (ty < by ? .75 : .5)); p.giro = p.og + dif(salida(l, giro) - p.og) * .4f; p.incA = p.inc; p.inc += ((l == 0 ? 14 : 22) * (aire ? 1 : (float) sube) - p.inc) * .4f; continue;
            }
            if (p.cuelga) { p.mira(1, aca); p.cuelga = false; p.u = p.ua = 0; p.sx = aca[0]; p.sy = aca[1]; p.sz = aca[2]; p.sg = (float) aca[3]; p.salio = (float) aca[4]; p.alza = .015f; p.talon = p.abre = 0; p.prisa = .34f; }
            float ritmo = camina ? (float) av / L / (1 - ap) : 0;
            p.preA = p.pre; { float w = !camina || muerto || p.vuela || p.hecho || f > .93f ? 0 : Math.max(0, Math.min(1, (f + (float) av / L - (ap - .15f)) / .15f)); p.pre = w > p.pre ? w : p.pre + (w - p.pre) * .5f; }
            if (!p.vuela) { p.apoyado++;
                Pie o = pie[1 - l]; reposo(l, x, z, giro, j, esc, camina ? 0 : 1, t); double ex = p.x - t[0], ez = p.z - t[1], e = Math.sqrt(ex * ex + ez * ez); float g = Math.abs(dif(p.giro - salida(l, giro))); boolean otro = !o.vuela || o.u > .7f;
                boolean lejos = e > (camina ? L * ap * .55 + .20 : .13), torcido = g > (camina ? 50 : 32), alto = Math.abs(p.y - y) > .8; if (!muerto && (camina && f >= ap && f < .93f && !p.hecho || otro && (lejos || torcido) || alto || e > .75 * esc)) { suelta(p, giro, v); p.alza = ((l == 0 ? .085f : .055f) + (l == 0 ? .085f : .075f) * marcha()) * (camina ? 1 : .95f) + .12f * agua; if (!camina) { float corto = (float) Math.max(.45, Math.min(1, Math.max(e / .32, g / 40))); p.alza *= corto; p.talon *= corto; if (!torcido) p.suave = 1.3f; } }
            }
            if (p.vuela) {
                p.ua = p.u; p.u = Math.min(1, p.u + Math.max(p.prisa, Math.max(ritmo, camina ? 1 / 13f : 1 / 8f))); p.ox = p.x; p.oy = p.y; p.oz = p.z; p.og = p.giro;
                if (p.ua < .8f) { double falta = (1 - p.u) / Math.max(1e-3, p.u - p.ua), q = vm < 1e-4 || !camina ? 0 : Math.min(1, v / .3) * L * ap * .47 / vm; falta = camina ? Math.min(falta, p.prisa > 0 ? 1 : 14) : 0; reposo(l, x, z, giro, j, esc, camina && p.prisa == 0 ? 0 : 1, t); if (p.prisa > 0) { t[0] += dx * .6; t[1] += dz * .6; } else { t[0] += vx * (falta + q); t[1] += vz * (falta + q); } planta(p, y, s, giro); }
                if (p.ua == 0) { p.ox = p.x; p.oy = p.y; p.oz = p.z; p.og = p.giro; }
            }
        }
        // la cadera sigue a los pies: sobre el mas bajo, un poco hacia el mas alto
        double lo = 1e9, hi = -1e9; for (Pie p : pie) { double h = p.vuela && p.u < .35f ? p.sy : p.y; lo = Math.min(lo, h); hi = Math.max(hi, h); } double q = aire ? y : lanzado ? ve : antes ? Math.min(y, lo) : lo + (hi - lo) * .22; pisoA = piso; if (aire || lanzado) { piso += (y - ly) * (aire ? 1 : sal); piso += (q - piso) * .5; } else piso += (q - piso) * .42; piso = Math.max(y - (lanzado || golpeado < 20 ? 1.2 : .24), Math.min(y + .55, piso)); lx = x; ly = y; lz = z; lg = giro;
    }

    private float salida(int l, float giro) { return giro + espejo * (l == 0 ? -8 : 20); }

    private void suelta(Pie p, float giro, float v) { if (p.vuela) return; p.vuela = true; p.u = p.ua = 0; p.sx = p.x; p.sy = p.y; p.sz = p.z; p.sg = p.giro; p.salio = DESPEGA[p.lado] * p.preA * p.preA * (3 - 2 * p.preA) - 14 * Math.max(0, 1 - p.apoyado / 2.5f); /* si recien apoyo, todavia tiene la punta arriba */ p.pre = p.preA = 0; p.suave = Math.max(.8f + .22f * marcha(), .8f + .4f * Math.max(0, Math.min(1, acel / 6))); /* al arrancar, de a poco: la rodilla saltaba */ p.abre = p.lado == 0 ? .012f : .05f; p.talon = p.lado == 0 ? 28 + 27 * marcha() : 20 + 25 * marcha(); }

    /** Lleva el destino t al piso real. Si ahi hay pared o vacio, acorta el paso. */
    private void planta(Pie p, double y, Suelo s, float giro) {
        double h = s.altura(t[0], t[1], y); double a = Math.toRadians(giro), px = -Math.sin(a), pz = Math.cos(a); if (!(h > y - .4)) { double d = ((t[0] - lx) * px + (t[1] - lz) * pz) / 2; t[0] -= px * d; t[1] -= pz * d; h = s.altura(t[0], t[1], y); if (!(h > y - .4)) h = y; }   // un bloque para abajo no se alcanza con el pie: se queda en el borde hasta que el cuerpo baja
        double k = s.altura(t[0] + px * punta, t[1] + pz * punta, y);   // la punta no puede quedar metida en un escalon
        if (k > h + .12) { if (k - y < 1.05 && k - p.sy < 1.05) { t[0] += px * punta; t[1] += pz * punta; h = k; } else { t[0] -= px * .15; t[1] -= pz * .15; } } if (s.altura(t[0] - px * talon, t[1] - pz * talon, y) > h + .12 && p.sy > h + .12) { t[0] += px * talon; t[1] += pz * talon; h = Double.isNaN(k) ? h : Math.min(h, k); }   // ni el talon en el que baja
        p.x = t[0]; p.y = h; p.z = t[1]; p.giro = salida(p.lado, giro);
    }

    /** Al morir andando, el pie que quedo lejos de donde lo pone la caida da un paso hasta ahi. dx, dz: lo que ya avanzo, en ejes del cuerpo; alto: cuanto sube; plano: 0 como estaba, 1 apoyado entero. */
    public void paso(Pose p, Datos.Persona j, double cx, double cy, double cz, float giro, float esc, float pt, int lado, float dx, float dz, float alto, float plano) {
        double a = Math.toRadians(giro), c = Math.cos(a), s = Math.sin(a); pie[lado].mira(pt, r); double x = (r[0] - cx) / esc, y = (r[1] - cy) / esc, z = (r[2] - cz) / esc;
        p.pierna(lado, j, espejo * (float) (x * c + z * s) + dx, (float) y + alto, (float) (-x * s + z * c) + dz, espejo * dif(giro - r[3]) * (1 - plano), (float) r[4] * (1 - plano), (float) ((pie[lado].vuela ? Math.min(pie[lado].sy, pie[lado].y) : r[1]) - cy) / esc);
    }

    /** El que cae deja los pies clavados donde los tenia y los suelta de a poco; mientras, el cuerpo se corre hasta que los de la caida quedan en el mismo lugar. t: 0 cuando empieza a soltarlos. */
    public void cae(Pose p, Datos.Persona per, boolean frente, float t, double cx, double cy, double cz, float giro, float esc, float pt, float[] corre) {
        float k = 1 - Math.max(0, Math.min(1, t / .22f)); k = k * k * (3 - 2 * k); float u = Math.max(0, Math.min(1, t / .22f));
        p.zona = .02f + .06f * Math.min(1, u * 4);
        if (k > 0 || u < 1) {   // cuanto hay que correr el cuerpo para que sus pies caigan donde estan los de verdad; se corre de a poco mientras los suelta
            float[] f = p.pies(per, frente); piernas(p, per, cx, cy, cz, giro, esc, pt); float[] g = p.pies(per, frente); if (t <= 0 || corre[2] < 0) corre[2] = Math.hypot(g[0] - f[0], g[1] - f[1]) <= Math.hypot(g[2] - f[2], g[3] - f[3]) ? 0 : 1; int s = (int) corre[2], o = 1 - s; if (k > 0) for (int c = 0; c < 2; c++) corre[c] = g[s * 2 + c] - f[s * 2 + c];
            float dx = f[o * 2] + corre[0] - g[o * 2], dz = f[o * 2 + 1] + corre[1] - g[o * 2 + 1], le = (float) Math.min(1, Math.hypot(dx, dz) / .22), va = u * u * (3 - 2 * u); va = (float) Math.pow(va, .8);
            float x = corre[0] * (1 - k), z = corre[1] * (1 - k); p.raiz[0] += x; p.raiz[2] += z; p.resuelve(per.junta, per.rigida); int pe = Datos.h("pelvis") * 12 + 7; float an = p.m[pe]; piernas(p, per, cx, cy, cz, giro, esc, pt); float w = Math.max(0, Math.min(1, (u - .45f) / .55f)), ko = 1 - w * w * (3 - 2 * w);
            if (per.rigida) ko = k; else paso(p, per, cx, cy, cz, giro, esc, pt, o, dx * va, dz * va, .10f * le * (float) Math.pow(Math.sin(Math.PI * u), .7), va);
            p.leePiernas(ko, ko); p.raiz[1] += (p.m[pe] - an) * k; p.raiz[0] -= x; p.raiz[2] -= z;
        }
        p.raiz[0] += corre[0] * (1 - k); p.raiz[2] += corre[1] * (1 - k); p.resuelve(per.junta, per.rigida); p.noHunde(per.nivel[1], (float) (pisoA + (piso - pisoA) * pt - cy) / esc - .01f); p.zona = .02f;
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
