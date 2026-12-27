package apocalypse.infectados;

import org.lwjgl.system.MemoryUtil;

/** Pasa una malla con sus huesos a vertices listos (36 bytes: posicion, color, uv, overlay, luz, normal). Sin objetos y sin clases del cliente, para poder medirlo en una prueba. */
public final class Escritor {
    public static final int BYTES = 36;
    private static int cabe = 0; private static long mem = 0; public static int vertices;
    private static float[] px = new float[4096 * 3];
    /** Caras escritas desde que se abrio el juego. */
    public static long caras;

    private Escritor() {}

    public static long memoria() { return mem; }
    public static void vacia() { vertices = 0; }

    private static void lugar(int mas) { if (vertices + mas <= cabe) return; cabe = Math.max(vertices + mas, cabe * 2 + 8192); mem = mem == 0 ? MemoryUtil.nmemAllocChecked((long) cabe * BYTES) : MemoryUtil.nmemReallocChecked(mem, (long) cabe * BYTES); }

    /**
     * h: 12 numeros por hueso, ya multiplicados por la camara. solo &lt; 0: lo que queda del cuerpo segun `falta`; solo &gt;= 0: esa pieza y lo que cuelga.
     * tapa: descarta las caras que miran para el otro lado (la camara esta en el origen). color: ABGR. iv: 1 / escala, para que la normal mida 1.
     */
    public static int malla(Datos.Malla m, float[] h, int falta, int solo, int luz, int over, int color, float iv, boolean tapa) {
        if (px.length < m.nv * 3) px = new float[m.nv * 3]; float[] p = px, v = m.xyz; lugar(m.nc * 4);
        for (int i = 0, j = 0; i < m.nv; i++, j += 3) {
            float x = v[j], y = v[j + 1], z = v[j + 2], w = m.peso[i]; int s = m.h0[i] * 12; float X = h[s] * x + h[s + 1] * y + h[s + 2] * z + h[s + 3], Y = h[s + 4] * x + h[s + 5] * y + h[s + 6] * z + h[s + 7], Z = h[s + 8] * x + h[s + 9] * y + h[s + 10] * z + h[s + 11];
            if (w < .995f) { s = m.h1[i] * 12; float u = 1 - w; X = X * w + u * (h[s] * x + h[s + 1] * y + h[s + 2] * z + h[s + 3]); Y = Y * w + u * (h[s + 4] * x + h[s + 5] * y + h[s + 6] * z + h[s + 7]); Z = Z * w + u * (h[s + 8] * x + h[s + 9] * y + h[s + 10] * z + h[s + 11]); }
            p[j] = X; p[j + 1] = Y; p[j + 2] = Z;
        }
        int ver = 0, n = 0; for (int k = 0; k < Datos.PIEZAS; k++) if (solo < 0 ? !Datos.falta(falta, k) : cuelga(k, solo) && !Datos.falta(falta & ~(1 << solo), k)) ver |= 1 << k; if (ver == 0) return 0;
        /* en el espejo la cara queda escrita al reves y el shader, que saca la normal del orden de los vertices, la pinta de negro: se recorre al reves */
        int vuelta = h[0] * (h[5] * h[10] - h[6] * h[9]) - h[1] * (h[4] * h[10] - h[6] * h[8]) + h[2] * (h[4] * h[9] - h[5] * h[8]) < 0 ? 3 : 0;
        long o = mem + (long) vertices * BYTES;
        for (int i = 0; i < m.nc; i++) {
            if ((ver >> m.pieza[i] & 1) == 0) continue; int s = m.hn[i] * 12, a = i * 3, b = i * 4; float x = m.normal[a] * iv, y = m.normal[a + 1] * iv, z = m.normal[a + 2] * iv, nx = h[s] * x + h[s + 1] * y + h[s + 2] * z, ny = h[s + 4] * x + h[s + 5] * y + h[s + 6] * z, nz = h[s + 8] * x + h[s + 9] * y + h[s + 10] * z;
            if (tapa) { int j = m.ind[b] * 3, k = m.ind[b + 2] * 3; float cx = p[j] + p[k], cy = p[j + 1] + p[k + 1], cz = p[j + 2] + p[k + 2], q = nx * cx + ny * cy + nz * cz; if (q > 0 && q * q > .02f * (cx * cx + cy * cy + cz * cz)) continue; }   // el margen perdona cuadros torcidos
            int nor = ((int) (nx * 127) & 255) | ((int) (ny * 127) & 255) << 8 | ((int) (nz * 127) & 255) << 16;
            for (int k = 0; k < 4; k++, o += BYTES) {
                int e = k ^ vuelta, j = m.ind[b + e] * 3, t = i * 8 + e * 2; MemoryUtil.memPutFloat(o, p[j]); MemoryUtil.memPutFloat(o + 4, p[j + 1]); MemoryUtil.memPutFloat(o + 8, p[j + 2]); MemoryUtil.memPutInt(o + 12, color);
                MemoryUtil.memPutFloat(o + 16, m.uv[t]); MemoryUtil.memPutFloat(o + 20, m.uv[t + 1]); MemoryUtil.memPutInt(o + 24, over); MemoryUtil.memPutInt(o + 28, luz); MemoryUtil.memPutInt(o + 32, nor);
            }
            n++;
        }
        vertices += n * 4; caras += n; return n;
    }

    static boolean cuelga(int k, int de) { for (; k >= 0; k = Datos.MADRE[k]) if (k == de) return true; return false; }

    /** Matrices de la pose por la matriz de la camara (columnas m00 m01 m02 m10 ... m32). */
    public static void porCamara(float[] m, float[] c, float[] a) {
        for (int i = 0, n = Datos.nh; i < n; i++) { int s = i * 12;
            for (int k = 0; k < 4; k++) { float x = m[s + k], y = m[s + 4 + k], z = m[s + 8 + k], w = k == 3 ? 1 : 0; a[s + k] = c[0] * x + c[3] * y + c[6] * z + c[9] * w; a[s + 4 + k] = c[1] * x + c[4] * y + c[7] * z + c[10] * w; a[s + 8 + k] = c[2] * x + c[5] * y + c[8] * z + c[11] * w; } }
    }
}
