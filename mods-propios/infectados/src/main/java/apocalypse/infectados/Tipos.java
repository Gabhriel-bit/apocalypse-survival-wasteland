package apocalypse.infectados;

import java.util.HashMap;
import java.util.IdentityHashMap;
import java.util.Map;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;

/** Los mobs especiales que ya trae el pack: quien es cada uno, que tamaño tiene y como se para. Solo aspecto; el mob, su vida y lo que hace siguen siendo de su mod. */
public final class Tipos {
    /** Porte: grados que se suman a la postura. codo: cuanto dobla los antebrazos; abre: cuanto separa los brazos; tiembla: grados de temblor; quieto: 1 = el brazo derecho no se balancea. */
    public record Tipo(String id, String oficio, float escala, float espina, float cabeza, float hombro, float codo, float abre, float tiembla, float tieso) {}
    private static final Map<String, Tipo> POR_ID = new HashMap<>(); private static final Map<EntityType<?>, Object> POR_TIPO = new IdentityHashMap<>(); private static final Object NADA = new Object();

    /** El jefe es el mismo mob que otro, con nombre: se reconoce por ese nombre, que es el que le pone el pack. */
    public static final String CERO = "Patient Zero"; private static final String MUTANTE = "mutantmonsters:mutant_zombie"; private static Tipo cero;

    private static void pon(String id, float escala, float espina, float cabeza, float hombro, float codo, float abre, float tiembla, float tieso) { POR_ID.put(id, new Tipo(id, "_" + id.substring(id.indexOf(':') + 1), escala, espina, cabeza, hombro, codo, abre, tiembla, tieso)); }
    static {
        pon("rottencreatures:mummy", 1.15f, 2, 0, 4, -34, 3, 0, .7f);
        pon("rottencreatures:zombie_lackey", 1f, 1, 0, 2, -14, 11, 0, 0);
        pon("rottencreatures:dead_beard", 1.09f, -6, 3, 4, -18, 12, 0, .3f);
        pon("rottencreatures:burned", 1.02f, 6, -4, -34, -78, 9, .8f, .8f);          // el calor encoge los musculos: brazos doblados al frente
        pon("rottencreatures:frostbitten", 1f, 10, 0, -10, -64, -3, 1.1f, .6f);       // encogido de frio
        pon("rottencreatures:zap", 1f, 2, 0, 2, -10, 5, 7f, .5f);                   // espasmos
        pon("rottencreatures:immortal", 1.02f, -2, 0, 0, -16, 13, 0, .4f);
        pon("mutantszombies:spitter", 1.3f, -11, 2, 6, -16, 15, 0, 0);                // echado atras por el peso del vientre
        pon("hordes:zombie_player", 1f, 3, 0, 0, -8, 0, 0, 0); como("hordes:husk_player", "hordes:zombie_player"); como("hordes:drowned_player", "hordes:zombie_player");
        pon("minecraft:zombie_villager", 1f, 4, 0, 2, -20, 2, 0, 0);
        pon(MUTANTE, 1.76f, 2, -3, 8, -16, 20, 0, 0);
        pon("rottencreatures:swampy", 1f, 6, -2, 2, -18, 6, 0, .2f);
        pon("rottencreatures:undead_miner", 1f, 5, -2, 0, -24, 3, 0, 0);
        pon("mutantszombies:crawler", 1f, 0, 0, 0, 0, 0, 0, 0);
        pon("mutantszombies:blister_zombie", 1.22f, -3, 0, 4, -14, 15, 0, .2f);       // las ampollas no le dejan cerrar los brazos
        pon("mutantszombies:split_head_zombie", 1.25f, 4, 0, -2, -20, 5, 1.2f, 0);
        pon("mutantszombies:zombie_brute", 1.5f, 4, -3, 9, -14, 12, 0, 0);
        pon("mutantszombies:mutant_brute", 1.85f, 3, -4, 12, -12, 14, 0, 0);
        pon("mutantszombies:rotten_mutant", 1.32f, 4, 3, 4, -10, 10, .6f, .3f);
        pon("mutantszombies:mutant_zombie", 1f, 6, -2, 0, -12, 6, 0, .4f); POR_ID.put("mutantszombies:mutant_zombie", conOficio(POR_ID.get("mutantszombies:mutant_zombie"), "_mutante"));   // se llama igual que el gigante de Mutant Monsters
        cero = new Tipo("mutantmonsters:mutant_zombie", "_patient_zero", 1.8f, 1, -2, 4, -30, 14, 0, 0);
    }

    private static void como(String id, String otro) { Tipo t = POR_ID.get(otro); POR_ID.put(id, new Tipo(id, t.oficio, t.escala, t.espina, t.cabeza, t.hombro, t.codo, t.abre, t.tiembla, t.tieso)); }
    private static Tipo conOficio(Tipo t, String o) { return new Tipo(t.id, o, t.escala, t.espina, t.cabeza, t.hombro, t.codo, t.abre, t.tiembla, t.tieso); }

    /** Golpes de Mutants and Zombies, en ticks: {cuando cae el daño, cuanto dura, brazos: 1 los dos, 4 solo el derecho}. Son los del mob; aca solo se dibujan. */
    private static final Map<String, int[]> GOLPES = Map.of("_blister_zombie", new int[]{5, 12, 4}, "_split_head_zombie", new int[]{4, 12, 4}, "_zombie_brute", new int[]{9, 16, 1}, "_mutant_brute", new int[]{13, 30, 1}, "_rotten_mutant", new int[]{18, 26, 1}, "_mutante", new int[]{4, 11, 4}, "_crawler", new int[]{4, 12, 4}, "_spitter", new int[]{10, 20, 1});
    public static int[] golpe(String oficio) { return GOLPES.get(oficio); }
    /** Brazos a la altura justa en cada momento del golpe: arriba antes, abajo en el tick del daño. avance: 0 a 1, negativo si no esta pegando. */
    public static float[] golpe(int[] g, float avance) { float t = avance * g[1]; return golpazo(avance < 0 ? -1 : t, Math.max(g[0] * .6f, g[0] - 4), g[0], g[0] + (g[1] - g[0]) * .3f, g[1]); }
    /**
     * Escupida, en ticks. aire: desde que empezo a juntar aire, o -1 si no esta en eso (el mob tarda 10); despues: desde que escupio.
     * Se echa atras mientras junta aire, tira la cabeza adelante cuando sale y vuelve. {peso, 1 atras a -1 adelante}
     */
    public static float[] escupe(float aire, float despues) { float t = aire >= 0 ? Math.min(aire, 10) : despues >= 0 ? 10 + despues : -1; return golpazo(t, 8.5f, 11.5f, 13, 20); }
    /** El que anda en cuatro patas y trepa paredes. */
    private static final java.util.Set<String> GRANDES = java.util.Set.of("_mutante", "_zombie_brute", "_mutant_brute", "_mutant_zombie", "_patient_zero", "_rotten_mutant");
    /** Antebrazos tan anchos que rozan el muslo. */
    public static boolean brazosGrandes(String oficio) { return GRANDES.contains(oficio); }
    /** Cuanto se dobla al tocar el piso. Los de brazos grandes, un quinto: con el cuerpo tan bajo hundian los punos y al levantarse saltaba el pie. */
    public static float amortigua(String oficio) { return brazosGrandes(oficio) ? .2f : 1; }
    /** Grados que los lleva separados siempre. Zombie Brute y Mutant Zombie ya los llevan bien: mas abiertos rozan la cabeza. */
    public static float separa(String oficio) { return oficio.equals("_zombie_brute") || oficio.equals("_mutant_zombie") ? 0 : 5; }
    public static boolean rastrero(Tipo t) { return t != null && t.oficio.equals("_crawler"); }

    /**
     * Altura de los ojos, {la que le da su mod, la que va con la cara dibujada}. TaCZ cuenta como tiro a la cabeza 25 cm para arriba y para abajo de los ojos, y estos cuerpos van
     * encorvados: apuntando a la cara, casi ninguno contaba. Medidas por OjosTest, quietos y andando. El Crawler no esta: su problema es la caja que recibe los golpes.
     */
    private static final Map<String, float[]> OJOS = Map.ofEntries(
        Map.entry("_zombie_player", new float[]{1.74f, 1.43f}), Map.entry("_zombie_villager", new float[]{1.74f, 1.43f}), Map.entry("_swampy", new float[]{1.74f, 1.42f}), Map.entry("_undead_miner", new float[]{1.74f, 1.42f}),
        Map.entry("_zap", new float[]{1.74f, 1.43f}), Map.entry("_zombie_lackey", new float[]{1.74f, 1.44f}), Map.entry("_burned", new float[]{1.74f, 1.45f}), Map.entry("_frostbitten", new float[]{1.74f, 1.39f}),
        Map.entry("_immortal", new float[]{1.74f, 1.48f}), Map.entry("_dead_beard", new float[]{1.74f, 1.6f}), Map.entry("_mummy", new float[]{1.74f, 1.65f}), Map.entry("_mutante", new float[]{1.89f, 1.42f}),
        Map.entry("_blister_zombie", new float[]{1.955f, 1.78f}), Map.entry("_split_head_zombie", new float[]{2.125f, 1.78f}), Map.entry("_spitter", new float[]{2.295f, 1.75f}), Map.entry("_rotten_mutant", new float[]{2.295f, 1.99f}),
        Map.entry("_zombie_brute", new float[]{2.295f, 1.96f}), Map.entry("_mutant_brute", new float[]{2.975f, 2.82f}), Map.entry("_mutant_zombie", new float[]{2.8f, 2.23f}), Map.entry("_patient_zero", new float[]{2.8f, 2.4f}));
    /** La altura que le corresponde, o la misma si no es la de su mod: los bebes, los tumbados y los que otro mod agranda quedan como estan. */
    public static float ojos(Tipo t, float suya) { float[] o = t == null ? null : OJOS.get(t.oficio); return o == null || Math.abs(suya - o[0]) >= .05f ? suya : o[1]; }
    static float ojosDeFabrica(Tipo t) { float[] o = OJOS.get(t.oficio); return o == null ? 0 : o[0]; }

    private Tipos() {}
    public static Tipo cero() { return cero; }
    public static java.util.Collection<Tipo> todos() { return POR_ID.values(); }
    public static Tipo de(String id) { return POR_ID.get(id); }
    public static Tipo de(EntityType<?> t) { Object o = POR_TIPO.get(t); if (o == null) { Tipo x = POR_ID.get(String.valueOf(BuiltInRegistries.ENTITY_TYPE.getKey(t))); o = x == null || Quien.deOficio(x.oficio, 0) < 0 ? NADA : x; synchronized (POR_TIPO) { POR_TIPO.put(t, o); } } return o == NADA ? null : (Tipo) o; }
    public static Tipo de(Entity e) { Tipo t = de(e.getType()); return t != null && t.id.equals(MUTANTE) && e.hasCustomName() && e.getCustomName().getString().equals(CERO) ? cero : t; }
    /** Los que este mod dibuja: el zombi comun y los de la lista. */
    public static boolean dibuja(Entity e) { return e.getType() == EntityType.ZOMBIE || de(e) != null; }

    /** Golpe que se ve venir: {cuanto pesa el gesto 0..1, 1 = brazos arriba a -1 = abajo}. Sube hasta t1, baja hasta t2, se queda hasta t3 y vuelve en t4. */
    public static float[] golpazo(float t, float t1, float t2, float t3, float t4) { if (t < 0 || t >= t4) return new float[]{0, 1}; float w = t < t1 ? suave(t / t1) : t < t3 ? 1 : 1 - suave((t - t3) / (t4 - t3)), u = (t - t1) / (t2 - t1), g = t < t1 ? 1 : t < t2 ? 1 - 2 * u * u : -1; return new float[]{w, g}; }
    /** Manotazo de un zombi. t: ticks desde que pego; carga: cuanto tiene ya levantado el brazo esperando el proximo. El daño del juego cae en t=0, por eso la carga va antes. Despues el golpe se apaga mientras entra la carga del proximo: elegir el mayor de los dos daba un tiron. */
    public static float[] manotazo(float t, float carga) {
        if (t >= 0 && t < 11) { float s = t < 6 ? 0 : suave((t - 6) / 5), w = t < 6 ? Math.max(carga, Math.min(1, t / 1.5f)) : 1 - s, g = t < 2f ? 1 - 2 * suave(t / 2f) : -1, c = carga * s, n = w + c; return new float[]{n, n < 1e-4f ? 1 : (w * g + c) / n}; } return new float[]{carga, 1};
    }
    /**
     * Cuanto hay que girar el cuerpo dibujado para que quede de frente a quien ataca. El juego deja el torso hasta 75 grados torcido cuando el zombi se para, y el brazo pegaba para otro lado.
     * dif: cabeza menos cuerpo, en grados.
     */
    public static float encara(float dif, boolean ataca, float v) { return ataca ? dif * .85f * Math.max(0, Math.min(1, 1.6f - v)) : 0; }

    /** Cuanto levanta el brazo mientras espera. agresivo: el juego avisa unos 10 ticks antes de pegar. Entre golpe y golpe queda a media altura, para que se vea venir. */
    public static float espera(boolean cerca, boolean agresivo, int desdeGolpe) { return !cerca || desdeGolpe <= 7 ? 0 : agresivo ? 1 : desdeGolpe < 40 ? .55f : 0; }
    /** Cuanto se acerca por tick el brazo a lo que pide espera(). Los dos primeros ticks del golpe no afloja: caia a la mitad y volvia a subir antes de pegar. */
    public static float afloja(int desdeGolpe, boolean agresivo) { return desdeGolpe >= 0 && desdeGolpe < 2 ? 0 : desdeGolpe >= 0 && desdeGolpe < 5 ? .7f : agresivo ? .45f : .25f; }
    /** Pegado al jugador, el dibujo se para un poco mas atras: si no, le mete la cabeza en la cara. Metros, segun la distancia entre los dos. La zona donde se le pega no cambia. */
    public static float aparta(double d) { return (float) Math.max(0, Math.min(.30, (1.05 - d) * .75)); }
    /**
     * Cuanta luz da ese tipo en ese instante, 0 a 1. Es para reconocerlo de noche, asi que cada uno lo hace a su manera: las brasas laten, la lampara falla de a ratos,
     * el cable chispea poco y los ojos solo devuelven algo de luz. fase: distinta en cada mob. t en ticks. furia: el quemado que corre.
     */
    public static float brillo(String oficio, float t, float fase, boolean furia) {
        switch (oficio) {
            case "_burned": return furia ? 1 : .62f + .20f * (float) Math.sin(t * .13f + fase * 40) + .08f * (float) Math.sin(t * .37f + fase * 90);
            case "_undead_miner": { int k = (int) (t / 3 + fase * 900); return k % 47 < 4 && k % 2 == 0 ? .25f : .9f; }
            case "_zap": { int k = (int) (t / 2 + fase * 700); return azar(k / 14) % 3 == 0 && azar(k) % 2 == 0 ? 1 : 0; }
            case "_crawler": case "_mutant_zombie": case "_patient_zero": case "_zombie_brute": case "_mutant_brute": case "_rotten_mutant": return .42f;
            default: return 0;
        }
    }
    /** El shader aplasta los tonos medios: lo que sin shader ya molesta, con shader casi no se ve. */
    public static float ajusta(float brillo, boolean conShader, boolean ojos) { return brillo <= 0 ? 0 : Math.min(1, conShader ? brillo * (ojos ? 2.1f : 1.15f) : brillo * (ojos ? 1 : .8f)); }
    private static int azar(int k) { k *= 0x9E3779B1; return (k ^ k >>> 15) * 0x85EBCA6B >>> 8; }

    private static float suave(float x) { return x * x * (3 - 2 * x); }

    /** Temblor o espasmo, entre -1 y 1. Los espasmos vienen en rachas, no seguidos. */
    public static float temblor(float tiempo, float desfase, int cual, boolean rachas) {
        float t = tiempo + desfase * 40, s = (float) (Math.sin(t * 31 + cual * 2.1) * .6 + Math.sin(t * 47 + cual * 4.3) * .4); if (!rachas) return s; float r = (float) Math.sin(t * 1.7 + Math.sin(t * .63) * 2); return s * Math.max(0, r - .55f) / .45f;
    }
}
