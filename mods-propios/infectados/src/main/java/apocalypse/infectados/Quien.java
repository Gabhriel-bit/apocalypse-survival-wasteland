package apocalypse.infectados;

import java.util.Map;
import java.util.UUID;
import java.util.WeakHashMap;
import net.minecraft.world.entity.Entity;

/** Que persona es cada infectado. Sale de su UUID, asi cliente y servidor dicen lo mismo sin hablarse; si el servidor lo eligio (por el lugar), manda eso. */
public final class Quien {
    public static final String GUARDADO = "infectados_quien";
    /** En el cliente: lo que eligio el servidor. */
    public static final Map<Entity, Integer> CLIENTE = new WeakHashMap<>();
    /** Las tres primeras personas del archivo son las versiones X, Y y Z: solo para comparar. */
    public static final int PRIMERA = 3;

    private Quien() {}

    static long mezcla(long x) { x = (x ^ x >>> 30) * 0xBF58476D1CE4E5B9L; x = (x ^ x >>> 27) * 0x94D049BB133111EBL; return x ^ x >>> 31; }
    public static long semilla(UUID u) { return mezcla(u.getMostSignificantBits() ^ mezcla(u.getLeastSignificantBits())); }
    /** Numero de 0 a n-1, distinto para cada rasgo. */
    public static int rasgo(long s, int cual, int n) { return (int) Math.floorMod(mezcla(s + cual * 0x9E3779B97F4A7C15L), (long) n); }

    private static int comunes = -1;
    /** Cuantas personas se sortean. Las de oficio "_..." van al final y son solo para escenas. */
    static int comunes() { if (comunes < 0) { int n = Datos.personas.length; while (n > PRIMERA && Datos.personas[n - 1].oficio.startsWith("_")) n--; comunes = n; } return comunes; }

    /** Oficios dibujados que no se sortean, porque el pack ya tiene pieles de lo mismo. */
    static final java.util.Set<String> FRENADOS = java.util.Set.of("preso", "granjero", "guardia");
    private static int[] sorteo;
    private static int[] sorteo() { if (sorteo == null) sorteo = java.util.stream.IntStream.range(PRIMERA, comunes()).filter(i -> !FRENADOS.contains(Datos.personas[i].oficio)).toArray(); return sorteo; }

    public static int persona(long s) { int[] q = sorteo(); return q.length == 0 ? Math.min(1, Datos.personas.length - 1) : q[rasgo(s, 1, q.length)]; }
    public static int persona(Entity e) {
        int p = e.level() != null && e.level().isClientSide ? CLIENTE.getOrDefault(e, -1) : e.getPersistentData().contains(GUARDADO) ? e.getPersistentData().getInt(GUARDADO) : -1; return p >= 0 && p < Datos.personas.length ? p : persona(e, semilla(e.getUUID()));
    }
    /** Un especial siempre es uno de los suyos; el zombi comun, cualquiera de los comunes. */
    private static int persona(Entity e, long s) { Tipos.Tipo t = Tipos.de(e); return t == null ? persona(s) : deOficio(t.oficio(), rasgo(s, 1, 1 << 20)); }
    public static float escala(Entity e) { Tipos.Tipo t = Tipos.de(e); return escala(semilla(e.getUUID())) * (t == null ? 1 : t.escala()); }

    /** -1: izquierda y derecha cambiadas; cojea del otro lado y las heridas quedan del otro lado. */
    public static int espejo(long s) { return rasgo(s, 2, 2) == 0 ? 1 : -1; }
    /** De 1,76 a 1,89 m sin gorra; el jugador se dibuja de 1,88. Mas bajo no: la zona de golpe mide 1,95 para todos y un tiro por arriba de la cabeza pegaria igual. */
    public static float escala(long s) { return .975f + (rasgo(s, 3, 256) / 255f - .5f) * .07f; }

    /** Una persona de ese oficio, o -1. "soldado" vale para todas las unidades; "soldado_signals", solo para esa. */
    static boolean es(Datos.Persona p, String o) { return p.oficio.equals(o) || p.oficio.startsWith(o + "_"); }
    public static int deOficio(String o, int azar) { int n = 0; for (Datos.Persona p : Datos.personas) if (es(p, o)) n++; if (n == 0) return -1; int k = Math.floorMod(azar, n); for (int i = 0; i < Datos.personas.length; i++) if (es(Datos.personas[i], o) && k-- == 0) return i; return -1; }
}
