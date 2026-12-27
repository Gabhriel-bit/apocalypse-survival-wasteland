package apocalypse.infectados;

/** Cuanto detalle le toca a cada infectado. Los mas cercanos primero, con un cupo por nivel: una horda no cuesta mas que su cupo. */
public final class Detalle {
    public static final int NIVELES = 5;
    /** Hasta cuantos bloques sirve cada nivel; el ultimo es la silueta. */
    static final float[] HASTA = {7, 15, 28, 48};
    /** Cuantos caben en cada nivel: alto, medio, bajo. */
    public static final int[][] CUPO = {{8, 18, 40, 90}, {4, 12, 26, 60}, {0, 3, 14, 40}};

    private Detalle() {}

    /** d: distancias ordenadas de menor a mayor; antes: nivel que tenia cada uno (-1 si es nuevo); sale en nivel. */
    public static void reparte(float[] d, int n, int[] antes, int calidad, int[] nivel) {
        int[] c = CUPO[calidad]; int l = 0, usados = 0;
        for (int i = 0; i < n; i++) {
            while (l < 4 && (usados >= c[l] || d[i] > HASTA[l])) { l++; usados = 0; }
            int q = l; if (antes[i] >= 0 && antes[i] == l - 1 && d[i] < HASTA[l - 1] * 1.12f && d[i] > HASTA[l - 1]) q = l - 1;   // no titila en el limite
            nivel[i] = q; usados++;
        }
    }

    /** Nivel para dibujar la sombra: la silueta alcanza, salvo muy cerca, donde se notaria sobre el propio cuerpo. */
    public static int sombra(int nivel) { return nivel == 0 ? 2 : nivel == 1 ? 3 : 4; }

    /** Cada cuantos ticks se recalcula la pose: de cerca en cada cuadro, de lejos 20 y 10 veces por segundo. */
    public static float espera(int nivel) { return nivel < 2 ? 0 : nivel == 2 ? .6f : nivel == 3 ? 1 : 2; }
}
