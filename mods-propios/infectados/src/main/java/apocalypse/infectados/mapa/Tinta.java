package apocalypse.infectados.mapa;

/** De lo guardado al color. Carta militar: tonos apagados, relieve con sombra y curvas de nivel cada 8 bloques. */
public final class Tinta {
    public static final int NADA = 0, AGUA = 1, HIERBA = 2, BOSQUE = 3, TIERRA = 4, ARENA = 5, PIEDRA = 6, NIEVE = 7, CAMINO = 8, EDIFICIO = 9, LAVA = 10, CULTIVO = 11, VIA = 12;
    private static final int[] COLOR = {0, 0x34505E, 0x66723F, 0x3C4D2B, 0x71633F, 0x9B8C60, 0x6B6D63, 0xB4BAB2, 0x99957F, 0x3B3A33, 0xC2501E, 0x86833F, 0x23231F};
    private static final int CURVA = 0x3F3520, BORDE = 0x8E6B45;
    public static final int PASO = 8, MAESTRA = 40;

    private Tinta() {}

    static boolean natural(int c) { return c >= HIERBA && c <= NIEVE || c == CULTIVO; }

    /** c: la columna; n y o: la de al norte y la de al oeste (la misma c si no se conocen). Devuelve 0xAARRGGBB; 0 si no se exploró. */
    public static int argb(short c, short n, short o) {
        int k = Region.clase(c); if (k == NADA || k >= COLOR.length) return 0;
        int cn = Region.clase(n), co = Region.clase(o), t = Region.tono(c), h = Region.altura(c), hn = cn == NADA ? h : Region.altura(n), ho = co == NADA ? h : Region.altura(o), r = COLOR[k];
        if (k == AGUA) return 0xFF000000 | luz(r, 1.12f - .1f * t);
        if (k == EDIFICIO) return 0xFF000000 | (cn != EDIFICIO || co != EDIFICIO ? BORDE : luz(r, .85f + .16f * t));
        if (k == VIA || k == LAVA) return 0xFF000000 | r;
        float l = 1; if (natural(cn) || cn == k) l += .055f * Math.max(-3, Math.min(3, h - hn)); if (natural(co) || co == k) l += .055f * Math.max(-3, Math.min(3, h - ho));
        if (k == BOSQUE) l += .05f * (t - 1.5f); r = luz(r, l);
        if (natural(k)) { int e = Math.floorDiv(h, PASO), a = natural(cn) ? Math.floorDiv(hn, PASO) : e, b = natural(co) ? Math.floorDiv(ho, PASO) : e; if (a != e || b != e) r = mezcla(r, CURVA, Math.floorDiv(h, MAESTRA) != Math.floorDiv(a != e ? hn : ho, MAESTRA) ? .75f : .4f); }
        return 0xFF000000 | r;
    }

    static int luz(int c, float l) { return tope((c >> 16 & 255) * l) << 16 | tope((c >> 8 & 255) * l) << 8 | tope((c & 255) * l); }
    static int mezcla(int a, int b, float p) { return tope((a >> 16 & 255) * (1 - p) + (b >> 16 & 255) * p) << 16 | tope((a >> 8 & 255) * (1 - p) + (b >> 8 & 255) * p) << 8 | tope((a & 255) * (1 - p) + (b & 255) * p); }
    private static int tope(float v) { return Math.max(0, Math.min(255, Math.round(v))); }

    /** NativeImage guarda los colores al revés: 0xAABBGGRR */
    public static int alReves(int c) { return c & 0xFF00FF00 | (c & 255) << 16 | c >> 16 & 255; }

    public static int en(short[] d, int x, int z) { int i = z * Region.LADO + x; short c = d[i]; return argb(c, z > 0 ? d[i - Region.LADO] : c, x > 0 ? d[i - 1] : c); }

    /** el promedio de 4 x 4 columnas, para el mapa visto de lejos */
    public static int lejos(short[] d, int x, int z) {
        int r = 0, g = 0, b = 0, n = 0;
        for (int j = 0; j < 4; j++) for (int i = 0; i < 4; i++) { int c = en(d, x * 4 + i, z * 4 + j); if (c == 0) continue; n++; r += c >> 16 & 255; g += c >> 8 & 255; b += c & 255; }
        return n < 4 ? 0 : 0xFF000000 | r / n << 16 | g / n << 8 | b / n;
    }

    /** cada cuántos bloques va una línea de la cuadrícula, para que queden a 44 puntos o más. pp: puntos de interfaz por bloque */
    public static int cuadro(double pp) { for (int c : new int[] {10, 25, 50, 100, 250, 500, 1000, 2500, 5000}) if (c * pp >= 44) return c; return 10000; }
}
