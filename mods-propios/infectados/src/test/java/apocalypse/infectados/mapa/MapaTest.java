package apocalypse.infectados.mapa;

import static org.junit.jupiter.api.Assertions.*;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Random;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

class MapaTest {
    @TempDir Path dir;

    @Test void unaColumnaGuardaQueEsYSuAltura() {
        for (int k = 0; k < 13; k++) for (int y = -64; y < 320; y += 7) for (int t = 0; t < 4; t++) { short c = Region.junta(k, y, t); assertEquals(k, Region.clase(c)); assertEquals(y, Region.altura(c)); assertEquals(t, Region.tono(c)); }
        assertEquals(-64, Region.altura(Region.junta(2, -500, 0))); assertEquals(447, Region.altura(Region.junta(2, 9999, 0)));
    }

    @Test void loGuardadoVuelveIgual() throws IOException {
        Random r = new Random(7); short[] d = new short[Region.LADO * Region.LADO]; for (int i = 0; i < d.length; i++) d[i] = i % 5 == 0 ? 0 : Region.junta(r.nextInt(13), r.nextInt(384) - 64, r.nextInt(4));
        Path f = dir.resolve("a").resolve(Region.nombre(Region.clave(-3, 12))); Region.guarda(f, d); assertArrayEquals(d, Region.lee(f)); Region.guarda(f, d); assertArrayEquals(d, Region.lee(f));
        try (var s = Files.list(f.getParent())) { assertEquals(1, s.count(), "queda un archivo temporal"); }
    }

    @Test void unArchivoRotoSeNota() throws IOException {
        Path f = dir.resolve("r.0.0.atm"); short[] d = new short[Region.LADO * Region.LADO]; java.util.Arrays.fill(d, Region.junta(3, 70, 1)); Region.guarda(f, d); byte[] b = Files.readAllBytes(f);
        Files.write(f, java.util.Arrays.copyOf(b, b.length / 2)); assertThrows(IOException.class, () -> Region.lee(f)); Files.write(f, new byte[] {1, 2, 3, 4, 5, 6}); assertThrows(IOException.class, () -> Region.lee(f)); Files.write(f, new byte[0]); assertThrows(IOException.class, () -> Region.lee(f));
    }

    @Test void elNombreDelArchivoDiceLaRegion() {
        for (int[] p : new int[][] {{0, 0}, {-1, 5}, {9, -7}, {-58594, 58593}}) { long k = Region.clave(p[0], p[1]); assertEquals(p[0], Region.x(k)); assertEquals(p[1], Region.z(k)); assertEquals(k, Region.deNombre(Region.nombre(k))); }
        assertNull(Region.deNombre("r.0.0.atm.tmp")); assertNull(Region.deNombre("r.0.0.atm.bad")); assertNull(Region.deNombre("r.a.0.atm")); assertNull(Region.deNombre("level.dat"));
    }

    @Test void loNoExploradoQuedaTransparenteYLoDemasNo() {
        assertEquals(0, Tinta.argb((short) 0, (short) 0, (short) 0));
        for (int k = 1; k < 13; k++) { short c = Region.junta(k, 70, 1); assertEquals(255, Tinta.argb(c, c, c) >>> 24); assertEquals(255, Tinta.argb(c, (short) 0, (short) 0) >>> 24); }
        assertEquals(0xFF332211, Tinta.alReves(0xFF112233));
    }

    @Test void laCurvaDeNivelSaleSoloEnElEscalon() {
        short a = Region.junta(Tinta.HIERBA, 71, 0), b = Region.junta(Tinta.HIERBA, 72, 0), c = Region.junta(Tinta.HIERBA, 73, 0); int liso = Tinta.argb(b, b, b), curva = Tinta.argb(b, a, b), loma = Tinta.argb(c, b, c);
        assertTrue((loma >> 8 & 255) > (liso >> 8 & 255), "una subida sin curva se aclara"); assertTrue((curva >> 8 & 255) < (liso >> 8 & 255), "la curva se oscurece");
        short calle = Region.junta(Tinta.CAMINO, 71, 0); assertEquals(liso, Tinta.argb(b, calle, b), "junto a una calle no hay curva");
    }

    @Test void deLejosEsElPromedio() {
        short[] d = new short[Region.LADO * Region.LADO]; assertEquals(0, Tinta.lejos(d, 5, 5)); java.util.Arrays.fill(d, Region.junta(Tinta.AGUA, 62, 0)); assertEquals(Tinta.en(d, 40, 40), Tinta.lejos(d, 10, 10));
    }

    @Test void laCuadriculaNuncaSeAmontona() { for (double p = .02; p < 20; p *= 1.3) { int c = Tinta.cuadro(p); assertTrue(c * p >= 44 || c == 10000); } assertEquals(50, Tinta.cuadro(1)); assertEquals(500, Tinta.cuadro(.1)); }
}
