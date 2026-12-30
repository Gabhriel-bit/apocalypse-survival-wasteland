package apocalypse.infectados.mapa;

import com.mojang.blaze3d.platform.NativeImage;
import com.mojang.blaze3d.platform.TextureUtil;
import it.unimi.dsi.fastutil.longs.Long2ObjectOpenHashMap;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ConcurrentLinkedQueue;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;
import net.minecraft.client.renderer.texture.AbstractTexture;
import net.minecraft.server.packs.resources.ResourceManager;
import org.slf4j.Logger;

/** Lo explorado de un jugador en un mundo. El disco y los colores van en otro hilo; aquí solo se toca lo ya listo. */
final class Atlas {
    private static final Logger LOG = com.mojang.logging.LogUtils.getLogger();
    private static final ExecutorService DISCO = Executors.newSingleThreadExecutor(r -> { Thread t = new Thread(r, "Tactical map"); t.setDaemon(true); t.setPriority(Thread.MIN_PRIORITY); return t; });
    private static final int L = Region.LADO, CHICO = L / 4, MAX_HOJAS = 56, MAX_LEJOS = 700;

    /** Una textura que vive solo en la gráfica */
    static final class Lamina extends AbstractTexture {
        private int filtro = -1;
        Lamina(int lado) { TextureUtil.prepareImage(getId(), lado, lado); }
        void sube(NativeImage i, int x, int z) { bind(); i.upload(0, x, z, 0, 0, i.getWidth(), i.getHeight(), false, false); i.close(); }
        void suave(boolean s) { int f = s ? 1 : 0; if (f != filtro) { filtro = f; setFilter(s, false); } }
        @Override public void load(ResourceManager m) {}
    }

    private static final class Hoja { Region r; Lamina cerca; boolean pedida, pintando; int x0 = L, z0 = L, x1, z1; long uso, sube; }
    private static final class Lejos { Lamina t; boolean pintando, vieja = true; long uso, hecha; }

    private final Path dir; private final Long2ObjectOpenHashMap<Hoja> hojas = new Long2ObjectOpenHashMap<>(); private final Long2ObjectOpenHashMap<Lejos> lejos = new Long2ObjectOpenHashMap<>();
    /** regiones que tienen archivo */
    private final Set<Long> hay = ConcurrentHashMap.newKeySet(); private volatile boolean listado;
    private final ConcurrentLinkedQueue<Runnable> listo = new ConcurrentLinkedQueue<>(); private boolean cerrado; private long guardo = System.currentTimeMillis();

    Atlas(Path dir) {
        this.dir = dir;
        DISCO.execute(() -> { if (Files.isDirectory(dir)) try (Stream<Path> s = Files.list(dir)) { s.forEach(f -> { Long k = Region.deNombre(f.getFileName().toString()); if (k != null) hay.add(k); }); } catch (IOException e) { LOG.warn("Tactical map: {}", e.toString()); } listado = true; });
    }

    boolean listo() { return listado; }
    boolean existe(long k) { return hay.contains(k) || hojas.containsKey(k) && hojas.get(k).r != null; }
    int cuantas() { int n = hay.size(); for (long k : hojas.keySet()) if (!hay.contains(k)) n++; return n; }

    /** null: todavía se está leyendo */
    Region paraEscribir(int rx, int rz) { return listado ? hoja(Region.clave(rx, rz)).r : null; }

    private Hoja hoja(long k) {
        Hoja h = hojas.get(k); if (h == null) hojas.put(k, h = new Hoja()); h.uso = System.currentTimeMillis();
        if (h.r == null && !h.pedida) {
            h.pedida = true; Hoja q = h; if (!hay.contains(k)) { h.r = new Region(Region.x(k), Region.z(k)); return h; }
            DISCO.execute(() -> { short[] d = lee(k); listo.add(() -> { if (!cerrado) q.r = new Region(Region.x(k), Region.z(k), d); }); });
        }
        return h;
    }

    private short[] lee(long k) {
        Path f = dir.resolve(Region.nombre(k));
        try { return Region.lee(f); } catch (IOException | RuntimeException e) {
            LOG.warn("Tactical map: {}: {}", f.getFileName(), e.toString());   // un archivo roto se aparta y esa zona se vuelve a explorar
            try { Files.move(f, f.resolveSibling(f.getFileName() + ".bad"), StandardCopyOption.REPLACE_EXISTING); } catch (IOException x) { LOG.warn("Tactical map: {}", x.toString()); } return new short[L * L];
        }
    }

    void cambio(Region r, int x, int z) {
        r.sucia = true; long k = Region.clave(r.rx, r.rz); Hoja h = hojas.get(k); if (h != null) { h.x0 = Math.min(h.x0, x); h.z0 = Math.min(h.z0, z); h.x1 = Math.max(h.x1, Math.min(L, x + 17)); h.z1 = Math.max(h.z1, Math.min(L, z + 17)); }
        Lejos q = lejos.get(k); if (q != null) q.vieja = true;
    }

    /** la textura a un punto por bloque, o null si falta */
    Lamina cerca(long k) {
        if (!existe(k)) return null; Hoja h = hoja(k); if (h.r == null) return h.cerca; long t = System.currentTimeMillis();
        if (h.cerca == null) {
            if (h.pintando) return null; h.pintando = true; short[] d = h.r.d.clone(); limpia(h);
            DISCO.execute(() -> { NativeImage i = pinta(d, 0, 0, L, L); listo.add(() -> { h.pintando = false; if (cerrado || hojas.get(k) != h) { i.close(); return; } h.cerca = new Lamina(L); h.cerca.sube(i, 0, 0); }); });
        } else if (h.x1 > h.x0 && t - h.sube > 250) { h.sube = t; h.cerca.sube(pinta(h.r.d, h.x0, h.z0, h.x1 - h.x0, h.z1 - h.z0), h.x0, h.z0); limpia(h); }
        return h.cerca;
    }

    private static void limpia(Hoja h) { h.x0 = h.z0 = L; h.x1 = h.z1 = 0; }
    private static NativeImage pinta(short[] d, int x, int z, int w, int a) { NativeImage i = new NativeImage(w, a, false); for (int q = 0; q < a; q++) for (int p = 0; p < w; p++) i.setPixelRGBA(p, q, Tinta.alReves(Tinta.en(d, x + p, z + q))); return i; }

    /** la textura a un punto cada cuatro bloques */
    Lamina lejos(long k) {
        if (!existe(k)) return null; Lejos q = lejos.get(k); if (q == null) lejos.put(k, q = new Lejos()); long t = q.uso = System.currentTimeMillis();
        if (q.vieja && !q.pintando && t - q.hecha > 2000) {
            Lejos f = q; q.pintando = true; q.vieja = false; Hoja h = hojas.get(k); short[] d = h != null && h.r != null ? h.r.d.clone() : null;
            DISCO.execute(() -> { short[] e = d != null ? d : lee(k); NativeImage i = new NativeImage(CHICO, CHICO, false); for (int b = 0; b < CHICO; b++) for (int a = 0; a < CHICO; a++) i.setPixelRGBA(a, b, Tinta.alReves(Tinta.lejos(e, a, b))); listo.add(() -> { f.pintando = false; f.hecha = System.currentTimeMillis(); if (cerrado) { i.close(); return; } if (f.t == null) f.t = new Lamina(CHICO); f.t.sube(i, 0, 0); }); });
        }
        return q.t;
    }

    /** en el hilo del juego, una vez por tic */
    void tic() {
        for (int n = 0; n < 4; n++) { Runnable r = listo.poll(); if (r == null) break; r.run(); }
        long t = System.currentTimeMillis(); if (t - guardo > 30_000) { guardo = t; guarda(); }
        while (hojas.size() > MAX_HOJAS) { long v = 0; Hoja m = null; for (var e : hojas.long2ObjectEntrySet()) if (m == null || e.getValue().uso < m.uso) { m = e.getValue(); v = e.getLongKey(); } if (t - m.uso < 3000) break; guarda(v, m); if (m.cerca != null) m.cerca.releaseId(); hojas.remove(v); }
        while (lejos.size() > MAX_LEJOS) { long v = 0; Lejos m = null; for (var e : lejos.long2ObjectEntrySet()) if (m == null || e.getValue().uso < m.uso) { m = e.getValue(); v = e.getLongKey(); } if (t - m.uso < 3000 || m.pintando) break; if (m.t != null) m.t.releaseId(); lejos.remove(v); }
    }

    private Future<?> guarda(long k, Hoja h) {
        if (h.r == null || !h.r.sucia) return null; h.r.sucia = false; short[] d = h.r.d.clone(); hay.add(k);
        return DISCO.submit(() -> { try { Region.guarda(dir.resolve(Region.nombre(k)), d); } catch (IOException e) { LOG.warn("Tactical map: {}", e.toString()); } });
    }

    private List<Future<?>> guarda() { List<Future<?>> l = new ArrayList<>(); for (var e : hojas.long2ObjectEntrySet()) { Future<?> f = guarda(e.getLongKey(), e.getValue()); if (f != null) l.add(f); } return l; }

    /** al salir del mundo: espera a que termine de escribir */
    void cierra() {
        long hasta = System.nanoTime() + TimeUnit.SECONDS.toNanos(5); List<Future<?>> l = guarda(); cerrado = true;
        for (Future<?> f : l) try { f.get(Math.max(1, hasta - System.nanoTime()), TimeUnit.NANOSECONDS); } catch (Exception e) { LOG.warn("Tactical map: {}", e.toString()); break; }
        Runnable r; while ((r = listo.poll()) != null) r.run();
        for (Hoja h : hojas.values()) if (h.cerca != null) h.cerca.releaseId(); for (Lejos q : lejos.values()) if (q.t != null) q.t.releaseId(); hojas.clear(); lejos.clear();
    }
}
