package apocalypse.infectados;

import java.util.Map;

/**
 * Lo que cada uno repite cuando esta quieto: restos de lo que hacia. Solo dibujo, y solo de la cintura para arriba.
 * De a ratos: unos tres segundos cada once a dieciocho, cada infectado a su tiempo.
 */
public final class Gestos {
    public static final float DURA = 3.4f;
    /** Solo para mirarlos: todos a la vez y sin pausa. */ public static boolean siempre;
    private static final Map<String, String> DE = Map.ofEntries(
        Map.entry("policia", "radio"), Map.entry("guardia", "radio"), Map.entry("soldado_signals", "radio"), Map.entry("soldado_headquarters", "reloj"), Map.entry("oficina", "reloj"),
        Map.entry("enfermeria", "tose"), Map.entry("medico", "tose"), Map.entry("camillero", "tose"), Map.entry("soldado_medical", "tose"), Map.entry("traje", "tose"),
        Map.entry("paciente", "vientre"), Map.entry("evacuado", "vientre"), Map.entry("vecino", "rasca"), Map.entry("vecina", "cubre"), Map.entry("pijama", "cabecea"),
        Map.entry("obrero", "martilla"), Map.entry("mecanico", "martilla"), Map.entry("minero", "martilla"), Map.entry("soldado_engineers", "martilla"), Map.entry("bombero", "martilla"), Map.entry("cocina", "pica"),
        Map.entry("soldado", "apunta"), Map.entry("cazador", "apunta"), Map.entry("sujeto", "tic"), Map.entry("preso", "tironea"), Map.entry("granjero", "otea"), Map.entry("soldado_air_supply", "otea"), Map.entry("repartidor", "llama"), Map.entry("gasolinera", "llama"));
    private static int espina = -1, pecho, cuello, cabeza, bI, aI, bD, aD;

    private Gestos() {}

    /** El del oficio, o el de su familia: soldado_1st_cordon hace lo de soldado. null: ninguno. */
    public static String de(String oficio) { String g = DE.get(oficio); if (g != null) return g; int i = oficio.indexOf('_'); return i > 0 ? DE.get(oficio.substring(0, i)) : null; }

    /** Cuanto del gesto se ve en ese instante, 0 a 1. t en segundos; des: 0 a 1, propio de cada uno. */
    public static float peso(float t, float des) { if (siempre) return 1; float c = 11 + des * 7, u = (t + des * 97) % c; return u >= DURA ? 0 : suave(u / .55f) * suave((DURA - u) / .7f); }
    private static float suave(float x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }

    /** calma: 1 quieto y sin nadie a quien perseguir, 0 si camina o ataca. */
    public static void pon(Pose p, String oficio, float t, float des, float calma) {
        if (calma <= .02f) return; String g = de(oficio); if (g == null) return; float k = peso(t, des) * calma; if (k <= .01f) return;
        if (espina < 0) { pecho = Datos.h("chest"); cuello = Datos.h("neck"); cabeza = Datos.h("head"); bI = Datos.h("uarm_l"); aI = Datos.h("farm_l"); bD = Datos.h("uarm_r"); aD = Datos.h("farm_r"); espina = Datos.h("spine"); }
        float s = (float) Math.sin(t * 1.9f), r = (float) Math.sin(t * 8.5f);
        switch (g) {
            case "radio" -> { der(p, k, -58, 20, -104); p.gira(cabeza, 10 * k, -20 * k); p.ladea(cuello, -8 * k); }
            case "reloj" -> { izq(p, k, -52, -20, -82); p.gira(cuello, 14 * k, 0); p.gira(cabeza, 14 * k, 14 * k); }
            case "tose" -> { float c = Math.max(0, r); der(p, k, -84, 24, -96); p.gira(espina, k * (10 + 9 * c), 0); p.gira(pecho, k * (6 + 8 * c), 0); p.gira(cuello, k * 8 * c, 0); }
            case "vientre" -> { izq(p, k, -24, -22, -80); der(p, k, -30, 22, -74); p.gira(espina, 14 * k, 0); p.gira(pecho, 8 * k, 5 * s * k); p.ladea(espina, 4 * s * k); }
            case "rasca" -> { der(p, k, -116 + 5 * r, 14, -112 + 9 * r); p.ladea(cabeza, 10 * k); p.gira(cabeza, 8 * k, 12 * k); }
            case "cubre" -> { izq(p, k, -86, -16, -92); der(p, k, -86, 16, -92); p.gira(pecho, k * (8 + 3 * r), 0); p.gira(cabeza, 16 * k, 0); }
            case "cabecea" -> { float c = suave((float) (Math.sin(t * 1.5f) * .5 + .5)); p.gira(cuello, k * 26 * c, 0); p.gira(cabeza, k * 16 * c, 0); p.gira(espina, k * 5 * c, 0); p.ladea(espina, 5 * s * k); }
            case "martilla" -> { float c = golpe(t * .9f); der(p, k, -48 - 68 * c, 4, -40 - 30 * c); p.gira(pecho, k * (8 - 10 * c), k * 10 * c); p.gira(cabeza, 8 * k, 0); }
            case "pica" -> { izq(p, k, -40, -16, -58); der(p, k, -42 - 14 * Math.max(0, r), 6, -62 - 20 * Math.max(0, r)); p.gira(espina, 8 * k, 0); p.gira(cabeza, 16 * k, 0); }
            case "apunta" -> { izq(p, k, -80, -20, -22); der(p, k, -74, 12, -48); p.gira(pecho, 0, 16 * s * k); p.gira(cabeza, 7 * k, 0); p.ladea(cabeza, 7 * k); }
            case "tic" -> { float c = Math.max(0, r) * ((int) (t * 2.7f) % 3 == 0 ? 0 : 1); p.gira(cabeza, 0, k * 26 * c); p.ladea(cuello, k * 14 * c); p.gira(bI, -16 * k * c, 0); p.gira(aI, -34 * k * c, 0); }
            case "tironea" -> { float c = golpe(t * 1.3f); izq(p, k, -38, -14 + 22 * c, -70); der(p, k, -38, 14 - 22 * c, -70); p.gira(espina, 6 * k, 0); p.gira(cabeza, 14 * k, 0); }
            case "otea" -> { der(p, k, -106, 20, -106); p.gira(cuello, -6 * k, 22 * s * k); p.gira(pecho, -4 * k, 9 * s * k); }
            case "llama" -> { float c = Math.max(0, r); der(p, k, -72, 6, -46 - 24 * c); p.gira(cabeza, 0, 10 * s * k); p.ladea(cabeza, 6 * k); }
            default -> { }
        }
    }
    /** Levanta despacio y baja de golpe. */
    private static float golpe(float x) { x -= (float) Math.floor(x); return x < .62f ? suave(x / .62f) : x < .78f ? 1 - suave((x - .62f) / .16f) : 0; }
    private static void izq(Pose p, float k, float sube, float abre, float codo) { p.frena(bI, k); p.frena(aI, k); p.gira(bI, sube * k, 0); p.ladea(bI, abre * k); p.gira(aI, codo * k, 0); }
    private static void der(Pose p, float k, float sube, float abre, float codo) { p.frena(bD, k); p.frena(aD, k); p.gira(bD, sube * k, 0); p.ladea(bD, abre * k); p.gira(aD, codo * k, 0); }
}
