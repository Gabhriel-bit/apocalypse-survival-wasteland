package apocalypse.infectados.mapa;

import it.unimi.dsi.fastutil.longs.LongArrayFIFOQueue;
import it.unimi.dsi.fastutil.longs.LongOpenHashSet;
import it.unimi.dsi.fastutil.objects.Reference2ByteOpenHashMap;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.tags.BlockTags;
import net.minecraft.tags.FluidTags;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.EmptyBlockGetter;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.level.chunk.ChunkStatus;
import net.minecraft.world.level.chunk.LevelChunk;
import net.minecraft.world.level.levelgen.Heightmap;

/** Lee la superficie de lo que el jugador ya tiene cargado, de a poco. Nunca mira cuevas: solo lo que se ve desde arriba. */
final class Lector {
    /** clases que no llegan al archivo: SALTA se mira a través; OBRA se decide según lo que tenga debajo */
    private static final byte SALTA = 30, OBRA = 29, HOJA = 28, TRONCO = 27, COCIDA = 26;
    private static final long TOPE = 600_000;                       // 0,6 ms por tic
    private final Reference2ByteOpenHashMap<BlockState> clases = new Reference2ByteOpenHashMap<>();
    private final LongArrayFIFOQueue cola = new LongArrayFIFOQueue(); private final LongOpenHashSet en = new LongOpenHashSet();
    private final BlockPos.MutableBlockPos p = new BlockPos.MutableBlockPos(); private int vuelta;
    long gastado, leidos;                                           // para medir

    Lector() { clases.defaultReturnValue((byte) -1); }

    void pide(int cx, int cz) { long k = ChunkPos.asLong(cx, cz); if (en.add(k)) cola.enqueue(k); }

    /** lo recién llegado primero; con la cola vacía se repasa un chunk de los cercanos, por si alguien construyó o rompió algo */
    void tic(ClientLevel l, Atlas a, int cx, int cz) {
        long t = System.nanoTime(); int n = cola.size();
        if (n == 0) { int q = vuelta++ % 81; pide(cx + q % 9 - 4, cz + q / 9 - 4); n = 1; }
        for (; n > 0; n--) {
            long k = cola.dequeueLong(); int x = ChunkPos.getX(k), z = ChunkPos.getZ(k);
            LevelChunk c = l.getChunkSource().getChunk(x, z, ChunkStatus.FULL, false); if (c == null) { en.remove(k); continue; }
            Region r = a.paraEscribir(x >> 5, z >> 5); if (r == null) { cola.enqueue(k); continue; }   // el archivo todavía se está leyendo
            en.remove(k); if (chunk(l, c, r, (x & 31) * 16, (z & 31) * 16)) a.cambio(r, (x & 31) * 16, (z & 31) * 16); leidos++;
            if (System.nanoTime() - t > TOPE) break;
        }
        gastado += System.nanoTime() - t;
    }

    private boolean chunk(ClientLevel l, LevelChunk c, Region r, int ox, int oz) {
        boolean si = false; int bx = c.getPos().getMinBlockX(), bz = c.getPos().getMinBlockZ();
        for (int z = 0; z < 16; z++) for (int x = 0; x < 16; x++) {
            short v = columna(l, c, bx + x, bz + z); int i = (oz + z) * Region.LADO + ox + x;
            if (v != 0 && r.d[i] != v) { r.d[i] = v; si = true; }
        }
        return si;
    }

    private short columna(ClientLevel l, LevelChunk c, int x, int z) {
        int y = c.getHeight(Heightmap.Types.WORLD_SURFACE, x, z), piso = l.getMinBuildHeight(), alto = 0; boolean arbol = false; byte k = SALTA;
        for (int n = 0; n < 56 && y >= piso; n++, y--) { k = clase(c.getBlockState(p.set(x, y, z))); if (k == HOJA || k == TRONCO) { if (!arbol) alto = y; arbol = true; } else if (k != SALTA) break; }
        if (y < piso) return 0;
        if (arbol) return k == OBRA && hueco(c, x, y, z) ? obra(l, c, x, y, z) : Region.junta(Tinta.BOSQUE, y, alto);
        if (k == Tinta.AGUA) { int h = 0; while (h < 3 && clase(c.getBlockState(p.set(x, y - 1 - h * 2, z))) == Tinta.AGUA) h++; return Region.junta(k, y, h); }
        if (k == OBRA) return obra(l, c, x, y, z);
        if (k == COCIDA) return hueco(c, x, y, z) ? obra(l, c, x, y, z) : Region.junta(Tinta.ARENA, y, 0);
        return k > 25 ? 0 : Region.junta(k, y, 0);
    }

    /** ¿hay un cuarto debajo? Un techo sí; una calle no */
    private boolean hueco(LevelChunk c, int x, int y, int z) { for (int k = 1; k < 8; k++) if (clase(c.getBlockState(p.set(x, y - k, z))) == SALTA) return true; return false; }

    private short obra(ClientLevel l, LevelChunk c, int x, int y, int z) {
        if (!hueco(c, x, y, z)) return Region.junta(Tinta.CAMINO, y, 0);
        boolean aire = false;                                      // un puente: aire y después agua
        for (int k = 1; k < 28; k++) { byte q = clase(c.getBlockState(p.set(x, y - k, z))); if (q == SALTA) aire = true; else if (aire) { if (q == Tinta.AGUA) return Region.junta(Tinta.CAMINO, y, 0); break; } }
        int m = c.getBlockState(p.set(x, y, z)).getMapColor(l, p).col; return Region.junta(Tinta.EDIFICIO, y, ((m >> 16 & 255) * 3 + (m >> 8 & 255) * 6 + (m & 255)) / 10 >> 6);
    }

    private byte clase(BlockState s) { byte k = clases.getByte(s); if (k < 0) { k = mira(s); clases.put(s, k); } return k; }

    private static byte mira(BlockState s) {
        if (s.isAir()) return SALTA;
        if (s.getFluidState().is(FluidTags.WATER)) return Tinta.AGUA; if (s.getFluidState().is(FluidTags.LAVA)) return Tinta.LAVA;
        String n = BuiltInRegistries.BLOCK.getKey(s.getBlock()).getPath();
        if (s.is(BlockTags.LEAVES)) return HOJA; if (s.is(BlockTags.LOGS) || n.startsWith("dead_tree")) return TRONCO;
        if (s.is(BlockTags.RAILS) || n.equals("track")) return Tinta.VIA;
        if (s.is(BlockTags.CROPS) || s.is(Blocks.FARMLAND)) return Tinta.CULTIVO;
        if (s.is(Blocks.SNOW)) return SALTA;                       // la nevada pasa y la calle sigue ahí
        try { if (s.getCollisionShape(EmptyBlockGetter.INSTANCE, BlockPos.ZERO).isEmpty()) return SALTA; } catch (RuntimeException e) { return OBRA; }
        if (s.is(Blocks.SNOW_BLOCK) || s.is(BlockTags.ICE)) return Tinta.NIEVE;
        if (s.is(Blocks.GRASS_BLOCK) || s.is(Blocks.MOSS_BLOCK)) return Tinta.HIERBA; if (s.is(BlockTags.DIRT) || s.is(Blocks.DIRT_PATH)) return Tinta.TIERRA;
        if (s.is(BlockTags.SAND) || s.is(Blocks.GRAVEL) || s.is(Blocks.CLAY) || s.is(Blocks.SANDSTONE)) return Tinta.ARENA;
        if (s.is(BlockTags.TERRACOTTA)) return COCIDA; if (s.is(BlockTags.BASE_STONE_OVERWORLD) || n.endsWith("_ore")) return Tinta.PIEDRA;
        return OBRA;
    }
}
