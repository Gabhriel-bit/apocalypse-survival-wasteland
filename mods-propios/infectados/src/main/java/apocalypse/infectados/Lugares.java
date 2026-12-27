package apocalypse.infectados;

import com.google.gson.Gson;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.mojang.logging.LogUtils;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import net.minecraft.core.registries.Registries;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.packs.resources.ResourceManager;
import net.minecraft.server.packs.resources.SimpleJsonResourceReloadListener;
import net.minecraft.util.profiling.ProfilerFiller;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.levelgen.structure.Structure;

/**
 * Quien aparece en cada lugar. Se escribe en datapacks: data/ESPACIO/infectados/lugares/NOMBRE.json
 * {"estructuras": ["mod:gas_station"], "oficios": {"gasolinera": 5, "mecanico": 3}, "resto": 0.3}
 * edificios: los que pone Lost Cities. "apocalypse:hospital" vale para todas sus partes y variantes: apocalypse:hospital_0_2, apocalypse:pueblo_hospital_1.
 * resto: que parte sale de la mezcla general, para que ningun lugar sea un uniforme. Un generador tambien puede pedir un oficio con ForgeData:{infectados_oficio:"soldado"}.
 */
public final class Lugares extends SimpleJsonResourceReloadListener {
    public static final String PEDIDO = "infectados_oficio";
    public record Lugar(Set<String> estructuras, Set<String> edificios, TreeMap<String, Integer> oficios, float resto) {}
    private static List<Lugar> todos = List.of();

    public Lugares() { super(new Gson(), "infectados/lugares"); }

    @Override protected void apply(Map<ResourceLocation, JsonElement> m, ResourceManager r, ProfilerFiller p) {
        List<Lugar> l = new ArrayList<>(); TreeSet<String> sin = new TreeSet<>(); for (Map.Entry<ResourceLocation, JsonElement> e : new TreeMap<>(m).entrySet()) try { l.add(lee(e.getValue().getAsJsonObject())); } catch (SinOficio x) { sin.add(x.getMessage()); } catch (RuntimeException x) { LogUtils.getLogger().error("infectados: lugar {} mal escrito: {}", e.getKey(), x.getMessage()); } if (!sin.isEmpty()) LogUtils.getLogger().info("infectados: {} lugares sin usar, faltan los oficios {}", m.size() - l.size(), sin); todos = l;
    }

    /** El oficio pedido no esta entre las personas de esta version del mod. */
    static final class SinOficio extends IllegalArgumentException { SinOficio(String o) { super(o); } }

    static Lugar lee(JsonObject o) {
        Set<String> s = lista(o, "estructuras"), d = lista(o, "edificios"); if (!o.has("estructuras") && !o.has("edificios")) throw new IllegalArgumentException("sin estructuras ni edificios"); TreeMap<String, Integer> q = new TreeMap<>();
        for (Map.Entry<String, JsonElement> e : o.getAsJsonObject("oficios").entrySet()) { if (Quien.deOficio(e.getKey(), 0) < 0) throw new SinOficio(e.getKey()); if (e.getValue().getAsInt() <= 0) throw new IllegalArgumentException("peso de " + e.getKey()); q.put(e.getKey(), e.getValue().getAsInt()); }
        if (q.isEmpty()) throw new IllegalArgumentException("sin oficios"); return new Lugar(s, d, q, o.has("resto") ? o.get("resto").getAsFloat() : .3f);
    }

    private static Set<String> lista(JsonObject o, String n) { Set<String> s = new HashSet<>(); if (o.has(n)) o.getAsJsonArray(n).forEach(x -> s.add(x.getAsString())); return s; }

    /** El nombre pedido aparece entero, entre guiones bajos, en el nombre del edificio. */
    static boolean es(String pedido, String edificio) { int a = pedido.indexOf(':'), b = edificio.indexOf(':'); return pedido.substring(0, a + 1).equals(edificio.substring(0, b + 1)) && ("_" + edificio.substring(b + 1) + "_").contains("_" + pedido.substring(a + 1) + "_"); }

    /** Persona para esa semilla en ese lugar, o -1 si le toca la mezcla general. */
    static int elige(Lugar l, long semilla) {
        if (Quien.rasgo(semilla, 30, 1000) < l.resto * 1000) return -1; int t = l.oficios.values().stream().mapToInt(x -> x).sum(), k = Quien.rasgo(semilla, 31, t); for (Map.Entry<String, Integer> e : l.oficios.entrySet()) if ((k -= e.getValue()) < 0) return Quien.deOficio(e.getKey(), Quien.rasgo(semilla, 32, 1 << 16)); return -1;
    }

    /** Se llama una vez por infectado, cuando nace. */
    static void nace(Entity e, ServerLevel w) {
        CompoundTag t = e.getPersistentData(); if (t.contains(Quien.GUARDADO)) return; long s = Quien.semilla(e.getUUID());
        if (t.contains(PEDIDO)) { int p = Quien.deOficio(t.getString(PEDIDO), Quien.rasgo(s, 32, 1 << 16)); if (p >= 0) { t.putInt(Quien.GUARDADO, p); return; } }
        if (todos.isEmpty()) return; Set<String> ids = new HashSet<>(); var reg = w.registryAccess().registryOrThrow(Registries.STRUCTURE); for (Structure x : w.structureManager().getAllStructuresAt(e.blockPosition()).keySet()) if (w.structureManager().getStructureAt(e.blockPosition(), x).isValid()) ids.add(String.valueOf(reg.getKey(x)));
        String ed = Edificios.en(w, e.blockPosition()); if (ids.isEmpty() && ed == null) return;
        for (Lugar l : todos) if (l.estructuras.stream().anyMatch(ids::contains) || ed != null && l.edificios.stream().anyMatch(p -> es(p, ed))) { int p = elige(l, s); if (p >= 0) t.putInt(Quien.GUARDADO, p); return; }
    }
}
