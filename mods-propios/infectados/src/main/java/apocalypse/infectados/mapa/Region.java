package apocalypse.infectados.mapa;

import java.io.BufferedInputStream;
import java.io.BufferedOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.zip.Deflater;
import java.util.zip.DeflaterOutputStream;
import java.util.zip.InflaterInputStream;

/** 512 x 512 bloques de terreno explorado. De cada columna se guarda qué es y a qué altura; los colores se calculan al dibujar. */
public final class Region {
    public static final int LADO = 512, SUELO = -64;
    private static final int MARCA = 0x41544D31;                    // "ATM1"
    public final int rx, rz;
    public final short[] d;
    /** hay algo que guardar */
    public boolean sucia;

    public Region(int rx, int rz, short[] d) { this.rx = rx; this.rz = rz; this.d = d; }
    public Region(int rx, int rz) { this(rx, rz, new short[LADO * LADO]); }

    public static short junta(int clase, int y, int tono) { return (short) (clase & 31 | Math.max(0, Math.min(511, y - SUELO)) << 5 | (tono & 3) << 14); }
    public static int clase(short c) { return c & 31; }
    public static int altura(short c) { return (c >> 5 & 511) + SUELO; }
    public static int tono(short c) { return c >> 14 & 3; }

    public static long clave(int rx, int rz) { return (long) rx << 32 | rz & 0xFFFFFFFFL; }
    public static int x(long k) { return (int) (k >> 32); }
    public static int z(long k) { return (int) k; }
    public static String nombre(long k) { return "r." + x(k) + "." + z(k) + ".atm"; }

    /** la clave de un archivo por su nombre, o null si no es uno de estos */
    public static Long deNombre(String n) {
        String[] p = n.split("\\."); if (p.length != 4 || !p[0].equals("r") || !p[3].equals("atm")) return null;
        try { return clave(Integer.parseInt(p[1]), Integer.parseInt(p[2])); } catch (NumberFormatException e) { return null; }
    }

    /** Se escribe al lado y después se cambia: un corte de luz no deja medio archivo. */
    public static void guarda(Path f, short[] d) throws IOException {
        int n = LADO * LADO; byte[] b = new byte[n * 3];
        for (int i = 0; i < n; i++) { int h = (d[i] >> 5 & 511) - (i % LADO == 0 ? 0 : d[i - 1] >> 5 & 511); b[i] = (byte) (d[i] & 31 | (d[i] >> 14 & 3) << 5); b[n + i] = (byte) h; b[2 * n + i] = (byte) (h >> 8); }
        Files.createDirectories(f.getParent()); Path t = f.resolveSibling(f.getFileName() + ".tmp"); Deflater z = new Deflater(4);
        try (DataOutputStream o = new DataOutputStream(new BufferedOutputStream(Files.newOutputStream(t)))) { o.writeInt(MARCA); try (DeflaterOutputStream c = new DeflaterOutputStream(o, z, 8192)) { c.write(b); } } finally { z.end(); }
        Files.move(t, f, StandardCopyOption.REPLACE_EXISTING);
    }

    public static short[] lee(Path f) throws IOException {
        int n = LADO * LADO; byte[] b;
        try (DataInputStream i = new DataInputStream(new BufferedInputStream(Files.newInputStream(f)))) { if (i.readInt() != MARCA) throw new IOException("no es un mapa: " + f.getFileName()); b = new InflaterInputStream(i).readNBytes(n * 3); }
        if (b.length != n * 3) throw new IOException("mapa cortado: " + f.getFileName());
        short[] d = new short[n]; int h = 0;
        for (int i = 0; i < n; i++) { h = (i % LADO == 0 ? 0 : h) + (b[n + i] & 255 | b[2 * n + i] << 8); d[i] = (short) (b[i] & 31 | (h & 511) << 5 | (b[i] >> 5 & 3) << 14); }
        return d;
    }
}
