import dev.latvian.mods.rhino.*;
import java.nio.file.*;
import java.util.*;

/**
 * Corre los scripts de la historia en el Rhino del pack, con un servidor y jugadores que son objetos de Java, como en el juego.
 * La lista de jugadores de KubeJS (EntityArrayList) es un ArrayList y no cambia su forEach: acá va un ArrayList.
 *   java -cp rhino.jar Ciclo.java antes.js script1.js script2.js ... prueba.js      escribe el último valor
 */
public class Ciclo {
    public static class Nbt {
        final Map<String, Object> m = new HashMap<>();
        public boolean contains(String k) { return m.containsKey(k); }
        public void put(String k, Nbt v) { m.put(k, v); }
        public Nbt getCompound(String k) { return m.get(k) instanceof Nbt n ? n : new Nbt(); }
        public String getString(String k) { return m.get(k) instanceof String s ? s : ""; }
        public void putString(String k, String v) { m.put(k, v); }
        public int getInt(String k) { return m.get(k) instanceof Integer i ? i : 0; }
        public void putInt(String k, int v) { m.put(k, v); }
        public boolean getBoolean(String k) { return getInt(k) != 0; }
        public void putBoolean(String k, boolean v) { m.put(k, v ? 1 : 0); }
        public void remove(String k) { m.remove(k); }
    }
    public static class Nivel {
        public long hora = 1000;
        public long getDayTime() { return hora; }
        public String getDimension() { return "minecraft:overworld"; }
        public boolean hasChunk(int x, int z) { return false; }                 // sin terreno: no se buscan muebles
    }
    public static class Etapas { final Set<String> l = new HashSet<>(); public boolean has(String s) { return l.contains(s); } public boolean add(String s) { return l.add(s); } }
    public static class Bolsa { public int getContainerSize() { return 0; } }
    public static class Servidor {
        final Nbt pd = new Nbt(); final Nivel lv = new Nivel(); final List<Jugador> l = new ArrayList<>();
        public List<Jugador> getPlayers() { return new ArrayList<>(l); }
        public Nbt getPersistentData() { return pd; }
        public Nivel overworld() { return lv; }
        public Nbt nbt() { return new Nbt(); }
        public int runCommandSilent(String c) { return 0; }
        public Jugador entra(String nombre) { Jugador j = new Jugador(this, nombre); l.add(j); return j; }
    }
    public static class Jugador {
        final Servidor s; final String n; final UUID u; final Nbt pd = new Nbt(); final Etapas e = new Etapas();
        public double x = 9000, z = 9000; public boolean vivo = true, mira = false; public final List<String> recibe = new ArrayList<>();
        Jugador(Servidor s, String n) { this.s = s; this.n = n; u = UUID.nameUUIDFromBytes(n.getBytes()); }
        public UUID getUuid() { return u; }
        public String getUsername() { return n; }
        public Servidor getServer() { return s; }
        public Nivel getLevel() { return s.lv; }
        public boolean isAlive() { return vivo; }
        public boolean isSpectator() { return mira; }
        public boolean isRemoved() { return false; }
        public double getX() { return x; }
        public double getY() { return 64; }
        public double getZ() { return z; }
        public double distanceToEntity(Jugador o) { return Math.hypot(x - o.x, z - o.z); }
        public Etapas getStages() { return e; }
        public Nbt getPersistentData() { return pd; }
        public Bolsa getInventory() { return new Bolsa(); }
        public void give(Object i) { recibe.add("item"); }
        public void sendData(String canal, Object d) { recibe.add(canal); }
    }
    public static void main(String[] a) throws Exception {
        Context cx = Context.enter();
        ScriptableObject s = cx.initStandardObjects();
        ScriptableObject.putProperty(s, "SERVIDOR", Context.javaToJS(cx, new Servidor(), s), cx);
        Object r = null;
        for (String f : a) r = cx.evaluateString(s, Files.readString(Path.of(f)), Path.of(f).getFileName().toString(), 1, null);
        System.out.println(cx.toString(r));
    }
}
