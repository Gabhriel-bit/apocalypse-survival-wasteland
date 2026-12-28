package apocalypse.infectados;

import com.mojang.logging.LogUtils;
import java.lang.reflect.Constructor;
import java.lang.reflect.Field;
import java.lang.reflect.Method;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Function;
import java.util.function.IntPredicate;
import net.minecraft.Util;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.TicketType;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.chunk.ChunkStatus;

/**
 * Lo que el calculo del valle (valle_datos.js) va a necesitar, preparado en otro hilo. El script pregunta si ya esta y, si no, sigue en el proximo tick: el servidor no espera parado.
 * Nada de esto cambia el resultado: despues el script hace la misma pregunta de siempre, y Minecraft o Lost Cities contestan de memoria.
 */
public final class Adelanto {
    private static final TicketType<ChunkPos> BOLETO = TicketType.create("apocalypse_valle", (a, b) -> Long.compare(a.toLong(), b.toLong()), 400);
    private static final Map<String, CompletableFuture<?>> PEDIDOS = new ConcurrentHashMap<>();
    private static Method caracter; private static Field esCiudad; private static Constructor<?> coord; private static boolean no;

    private Adelanto() {}

    /** Los comienzos de las estructuras de un chunk. Se llama desde el hilo del servidor. true: ya se puede pedir sin esperar. */
    public static boolean comienzos(ServerLevel w, int x, int z) {
        String k = "c" + x + ',' + z; if (PEDIDOS.containsKey(k)) return listo(k);
        ChunkPos p = new ChunkPos(x, z); ChunkStatus s = ChunkStatus.STRUCTURE_STARTS;
        w.getChunkSource().addRegionTicket(BOLETO, p, -ChunkStatus.getDistance(s), p);   // si nadie lo retiene, el juego lo suelta en el tick siguiente
        // pedido desde otro hilo, getChunkFuture no espera
        return pide(k, CompletableFuture.supplyAsync(() -> w.getChunkSource().getChunkFuture(x, z, s, true), Util.backgroundExecutor()).thenCompose(Function.identity()));
    }

    /**
     * Los edificios grandes de una zona de Lost Cities (lado x lado chunks). Los resuelve todos juntos la primera vez que se le pregunta por un chunk de ciudad de ahi, y despues quedan en su memoria.
     * Solo se le piden las caracteristicas del chunk: no leen el mundo, asi que ese hilo nunca espera al del servidor.
     */
    public static boolean zona(Object datos, ResourceKey<Level> dim, int x0, int z0, int lado) {
        String k = "z" + x0 + ',' + z0; if (no) return true; if (PEDIDOS.containsKey(k)) return listo(k);
        try {
            if (caracter == null) {
                Class<?> c = Class.forName("mcjty.lostcities.varia.ChunkCoord"), d = Class.forName("mcjty.lostcities.worldgen.IDimensionInfo"), q = Class.forName("mcjty.lostcities.api.LostChunkCharacteristics");
                coord = c.getConstructor(ResourceKey.class, int.class, int.class); esCiudad = q.getField("isCity"); caracter = Class.forName("mcjty.lostcities.worldgen.lost.BuildingInfo").getMethod("getChunkCharacteristics", c, d);
            }
        } catch (ReflectiveOperationException | LinkageError x) { no = true; LogUtils.getLogger().warn("infectados: no pude adelantar las zonas de Lost Cities; el valle las pide como antes", x); return true; }
        return pide(k, CompletableFuture.runAsync(() -> primera(lado * lado, i -> {
            try { return esCiudad.getBoolean(caracter.invoke(null, coord.newInstance(dim, x0 + i % lado, z0 + i / lado), datos)); } catch (ReflectiveOperationException | RuntimeException x) { return false; }   // un edificio roto: lo cuenta el script cuando pregunte
        }), Util.backgroundExecutor()));
    }

    /** Al empezar un calculo. */
    public static void limpia() { PEDIDOS.clear(); }

    /** El primer chunk de ciudad alcanza para que la zona entera quede resuelta. */
    static int primera(int n, IntPredicate ciudad) { for (int i = 0; i < n; i++) if (ciudad.test(i)) return i; return -1; }

    static boolean pide(String k, CompletableFuture<?> f) { PEDIDOS.put(k, f.handle((r, x) -> null)); return listo(k); }   // se guarda solo que termino, no el chunk

    static boolean listo(String k) { CompletableFuture<?> f = PEDIDOS.get(k); return f == null || f.isDone(); }   // si fallo tambien: el script pregunta y se ve el error de siempre
}
