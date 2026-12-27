package apocalypse.infectados;

import com.mojang.logging.LogUtils;
import java.lang.reflect.Method;
import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.Level;

/** Que edificio de Lost Cities hay en ese lugar. Usa la API publica de ese mod (MIT) y solo si esta instalado. */
final class Edificios {
    private static Object mod; private static Method ciudad, chunk, varios, tipo, id; private static boolean no;

    private Edificios() {}

    static String en(ServerLevel w, BlockPos p) {
        if (no) return null;
        try {
            if (mod == null) {
                String a = "mcjty.lostcities.api.ILost"; Class<?> c = Class.forName(a + "ChunkInfo"); ciudad = Class.forName(a + "Cities").getMethod("getLostInfo", Level.class); chunk = Class.forName(a + "CityInformation").getMethod("getChunkInfo", int.class, int.class);
                varios = c.getMethod("getMultiBuildingInfo"); id = c.getMethod("getBuildingId"); tipo = Class.forName(a + "ChunkInfo$MultiBuildingInfo").getMethod("buildingType"); mod = Class.forName("mcjty.lostcities.LostCities").getField("lostCitiesImp").get(null);
            }
            Object i = ciudad.invoke(mod, w); if (i == null) return null; Object c = chunk.invoke(i, p.getX() >> 4, p.getZ() >> 4); if (c == null) return null; Object m = varios.invoke(c), n = m != null ? tipo.invoke(m) : id.invoke(c); return n == null ? null : n.toString();
        } catch (ReflectiveOperationException | LinkageError | RuntimeException x) { no = true; if (!(x instanceof ClassNotFoundException)) LogUtils.getLogger().warn("infectados: no pude preguntarle a Lost Cities que edificio hay; se usan solo las estructuras", x); return null; }
    }
}
