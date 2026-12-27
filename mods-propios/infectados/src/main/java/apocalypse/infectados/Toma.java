package apocalypse.infectados;

/** Un infectado que tiene agarrado a alguien: que clip toca y con cuanto peso va sobre la postura de siempre. Tiempos en ticks. Los numeros del forcejeo son del servidor (agarre_regla.js). */
public final class Toma {
    public static final int ENTRA = 5, CAMBIA = 4, SALE = 7, ESPERA = 80; private static final double CUADROS = 20;
    private Datos.Clip clip = Datos.CLIPS.get("agarra"), antes; private double desde, desdeAntes, fin = -1; private final double inicio;

    public Toma(double ahora) { desde = inicio = ahora; }

    /** como: muerde, suelta; cualquier otra cosa lo deja ir enseguida. */
    public void pasa(String como, double ahora) {
        if (como.equals("mordido")) return;                                          // el clip de la mordida ya trae el final
        if (!como.equals("muerde") && !como.equals("suelta")) { if (fin < 0) fin = ahora; return; }
        antes = clip; desdeAntes = desde; clip = Datos.CLIPS.get(como); desde = ahora; fin = -1;
    }
    /** Si el aviso del servidor no llega nunca, igual termina solo. */
    private double termina() { double t = desde + (antes == null ? ESPERA : clip.segundos * CUADROS); return fin >= 0 ? Math.min(fin, t) : t; }
    public boolean acabo(double ahora) { return ahora >= termina() + SALE || ahora < inicio - 2; }
    public float peso(double ahora) { return suave((ahora - inicio) / ENTRA) * (1 - suave((ahora - termina()) / SALE)); }
    private static float suave(double x) { x = Math.max(0, Math.min(1, x)); return (float) (x * x * (3 - 2 * x)); }
    private static float fase(Datos.Clip c, double desde, double ahora) { return (float) Math.max(0, Math.min(.9999, (ahora - desde) / CUADROS / c.segundos)); }

    /** Mezcla el agarre sobre la postura y devuelve el peso. */
    public float pon(Pose p, double ahora) {
        float w = peso(ahora); if (w <= 0) return 0; float s = antes == null ? 1 : suave((ahora - desde) / CAMBIA);
        if (s < 1) p.mezcla(antes, fase(antes, desdeAntes, ahora), w, -1); p.mezcla(clip, fase(clip, desde, ahora), w * s, -1); return w;
    }
    /** Las piernas del clip en vez de las plantadas por Andar, segun el peso. Va despues de Andar.piernas; `cadera` es la altura de la pelvis antes de llamarla. */
    public static void piernas(Pose p, Datos.Persona per, float w, float cadera) { p.leePiernas(1 - w); p.raiz[1] += (p.m[Datos.h("pelvis") * 12 + 7] - cadera) * (1 - w); p.resuelve(per.junta, per.rigida); }
}
