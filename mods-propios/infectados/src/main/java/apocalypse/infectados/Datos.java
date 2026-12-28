package apocalypse.infectados;

import java.io.BufferedInputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.util.HashMap;
import java.util.Map;

/** Esqueleto, animaciones y mallas. El archivo lo genera prototipos/realista/exporta.py. Lo leen cliente y servidor. */
public final class Datos {
    public static final int PIEZAS = 10;
    /** Pieza de la que cuelga cada una: torso, cabeza, brazo, antebrazo, brazo, antebrazo, muslo, pantorrilla, muslo, pantorrilla. */
    public static final int[] MADRE = {-1, 0, 0, 2, 0, 4, 0, 6, 0, 8};
    public static final int CABEZA = 1, BRAZO_I = 2, ANTE_I = 3, BRAZO_D = 4, ANTE_D = 5, MUSLO_I = 6, PANT_I = 7, MUSLO_D = 8, PANT_D = 9;

    public static final class Clip { public int cuadros; public boolean bucle; public float segundos, metros; public float[] raiz, giro; }

    public static final class Malla {
        public int nv, nc;
        public float[] xyz, peso; public byte[] h0, h1;
        public int[] ind; public float[] uv, normal; public byte[] hn, pieza; public int capa = 7;
    }

    /** tinta: 0 nada, 1 solo mas o menos gastado, 2 ropa de calle que cambia de color. etapa: 0 reciente, 1, 2 vieja. */
    public static final class Persona { public String nombre, oficio; public int tinta, etapa; /** seis cajas sin codos ni rodillas */ public boolean rigida; public final float[] punta = new float[2], talon = new float[2]; private final Map<String, float[]> alza = new HashMap<>();
        private final float[] bajos = new float[32];
        /** Lo mas atras que llega la ropa en la espalda, en metros (negativo). Sin contar lo que lleva colgado: eso es la capa 6, y la 7 es el brillo. */
        public float espalda() { if (dorso == 0) { int h = h("chest"); float z = 0; for (Malla m : nivel[1]) if (m.capa < 6) for (int i = 0; i < m.nv; i++) if (m.h0[i] == h) z = Math.min(z, m.xyz[i * 3 + 2]); dorso = z == 0 ? -.13f : z; } return dorso; }
        /** Ya tiene algo dibujado a la espalda: con una mochila de verdad, estorba. */
        public boolean cargado() { if (carga == 0) { int h = h("chest"); carga = -1; for (Malla m : nivel[1]) if (m.capa == 6) for (int i = 0; i < m.nv; i++) if (m.h0[i] == h && m.xyz[i * 3 + 2] < -.26f) carga = 1; } return carga > 0; }
        private float dorso; private int carga;
        /** Caja de la pantorrilla en reposo: x minimo y maximo, lo mas bajo, z minimo y maximo. En los grandes es mas gruesa que el pie. */
        public float[] canilla(int l) { if (canillas[l] == null) { int k = h(l == 0 ? "calf_l" : "calf_r"); float[] c = {9, -9, 9, 9, -9}; for (Malla m : nivel[1]) for (int i = 0; i < m.nv; i++) if (m.h0[i] == k && m.peso[i] > .5f) { float x = m.xyz[i * 3], y = m.xyz[i * 3 + 1], z = m.xyz[i * 3 + 2]; c[0] = Math.min(c[0], x); c[1] = Math.max(c[1], x); c[2] = Math.min(c[2], y); c[3] = Math.min(c[3], z); c[4] = Math.max(c[4], z); } canillas[l] = c; } return canillas[l]; }
        private final float[][] canillas = new float[2][];
        /** Metros que separa cada pie al andar; al caer, grados que abre cada muslo y cuanto deja de girar la cabeza, 0 a 1, para que nada se meta en otra parte. El cuarto, si esta: cuanto menos se levantan los brazos. */
        public float[] ancho() { return ANCHOS.getOrDefault(oficio, DELGADO); }
        private static final float[] DELGADO = {0, 0, .8f}; private static final Map<String, float[]> ANCHOS = Map.of("_spitter", new float[]{.05f, 8, 1}, "_zombie_brute", new float[]{.02f, 8, 1}, "_mutant_brute", new float[]{.05f, 12, 1}, "_patient_zero", new float[]{.04f, 8, 1}, "_mutant_zombie", new float[]{.03f, 8, .4f}, "_rotten_mutant", new float[]{0, 0, 1}, "_split_head_zombie", new float[]{0, 8, 1, .7f}, "_mutante", new float[]{0, 8, 1}, "_blister_zombie", new float[]{0, 8, 1});
        /** Altura de lo mas bajo de ese hueso con el cuerpo en reposo: la punta de los dedos, por ejemplo. */
        public float punta(int h) { if (bajos[h] == 0) { float b = 9; for (Malla m : nivel[1]) for (int i = 0; i < m.nv; i++) if (m.h0[i] == h || m.h0[i] == h + 1) b = Math.min(b, m.xyz[i * 3 + 1]); bajos[h] = b; } return bajos[h]; }
        /** Cuanto hay que subir a esta persona en un clip que se apoya con el cuerpo, para que no quede hundida: cada una tiene otras medidas. Al gatear es fijo; al caer cambia con la fase. */
        public float alza(String clip, float fase) {
            float[] r = alza.computeIfAbsent(clip, n -> {
                Clip c = CLIPS.get(n); Pose p = new Pose(); float[] a = new float[13]; float media = 0;
                for (int f = 0; f <= 12; f++) { p.pon(c, f / 12f); p.resuelve(junta, rigida); float min = 9; for (Malla m : nivel[1]) for (int i = 0; i < m.nv; i++) { int s = m.h0[i] * 12 + 4, t = m.h1[i] * 12 + 4, j = i * 3; float w = m.peso[i], x = m.xyz[j], y = m.xyz[j + 1], z = m.xyz[j + 2]; min = Math.min(min, w * (p.m[s] * x + p.m[s + 1] * y + p.m[s + 2] * z + p.m[s + 3]) + (1 - w) * (p.m[t] * x + p.m[t + 1] * y + p.m[t + 2] * z + p.m[t + 3])); } a[f] = Math.max(0, -.02f - min); media += Math.min(-.02f - min, .02f - min) / 13; }
                if (c.bucle) java.util.Arrays.fill(a, media); return a; });
            float u = Math.max(0, Math.min(1, fase)) * 12; int k = Math.min(11, (int) u); return r[k] + (r[k + 1] - r[k]) * (u - k);
        } public float[] junta; public Malla[][] nivel; public Malla[][] munon; }

    public static int nh; public static String[] hueso; public static int[] padre; public static float[] junta;
    public static final Map<String, Clip> CLIPS = new HashMap<>();
    public static Persona[] personas; public static float mu, mv, mt, ma;

    private Datos() {}

    public static int h(String n) { for (int i = 0; i < nh; i++) if (hueso[i].equals(n)) return i; throw new IllegalArgumentException(n); }

    public static synchronized void carga() {
        if (personas != null) return;
        try (InputStream r = Datos.class.getResourceAsStream("/assets/infectados/infectados.bin"); DataInputStream d = new DataInputStream(new BufferedInputStream(r, 1 << 16))) {
            if (d.readInt() != 0x494E4632) throw new IOException("formato");
            nh = d.readUnsignedByte(); hueso = new String[nh]; padre = new int[nh]; junta = new float[nh * 3];
            for (int i = 0; i < nh; i++) { hueso[i] = d.readUTF(); padre[i] = d.readByte(); for (int k = 0; k < 3; k++) junta[i * 3 + k] = d.readFloat(); }
            for (int n = d.readUnsignedShort(); n > 0; n--) {
                String nome = d.readUTF(); Clip c = new Clip(); c.cuadros = d.readUnsignedShort(); c.bucle = d.readBoolean(); c.segundos = d.readFloat(); c.metros = d.readFloat();
                c.raiz = new float[c.cuadros * 3]; c.giro = new float[c.cuadros * nh * 4];
                for (int f = 0; f < c.cuadros; f++) { for (int k = 0; k < 3; k++) c.raiz[f * 3 + k] = d.readFloat(); for (int k = 0; k < nh * 4; k++) c.giro[f * nh * 4 + k] = d.readFloat(); }
                CLIPS.put(nome, c);
            }
            mu = d.readFloat(); mv = d.readFloat(); mt = d.readFloat(); ma = d.readFloat();
            Persona[] ps = new Persona[d.readUnsignedShort()];
            for (int p = 0; p < ps.length; p++) {
                Persona x = ps[p] = new Persona(); x.nombre = d.readUTF(); x.oficio = d.readUTF(); x.tinta = d.readUnsignedByte(); x.rigida = (x.tinta & 4) != 0; x.tinta &= 3; x.etapa = d.readUnsignedByte(); x.junta = new float[nh * 3]; for (int k = 0; k < nh * 3; k++) x.junta[k] = d.readFloat();
                x.nivel = new Malla[d.readUnsignedByte()][];
                for (int l = 0; l < x.nivel.length; l++) { x.nivel[l] = new Malla[d.readUnsignedByte()]; for (int k = 0; k < x.nivel[l].length; k++) { int c = d.readUnsignedByte(); x.nivel[l][k] = malla(d); x.nivel[l][k].capa = c; } }
                x.munon = new Malla[PIEZAS][2]; for (int k = 1; k < PIEZAS; k++) for (int s = 0; s < 2; s++) x.munon[k][s] = malla(d);
            }
            for (Persona q : ps) for (int l = 0; l < 2; l++) { int k = h(l == 0 ? "foot_l" : "foot_r"); float a = 9, b = -9; for (Malla m : q.nivel[0]) for (int i = 0; i < m.nv; i++) if (m.h0[i] == k && m.xyz[i * 3 + 1] < .03f) { a = Math.min(a, m.xyz[i * 3 + 2]); b = Math.max(b, m.xyz[i * 3 + 2]); } if (a > b) { a = q.junta[k * 3 + 2] - .11f; b = q.junta[k * 3 + 2] + .11f; } q.punta[l] = b - q.junta[k * 3 + 2]; q.talon[l] = a - q.junta[k * 3 + 2]; }
            personas = ps;
        } catch (IOException e) { throw new RuntimeException("infectados.bin", e); }
    }

    private static Malla malla(DataInputStream d) throws IOException {
        Malla m = new Malla(); m.nv = d.readInt(); m.nc = d.readInt(); m.xyz = new float[m.nv * 3]; m.peso = new float[m.nv]; m.h0 = new byte[m.nv]; m.h1 = new byte[m.nv];
        for (int i = 0; i < m.nv; i++) { for (int k = 0; k < 3; k++) m.xyz[i * 3 + k] = d.readFloat(); m.h0[i] = d.readByte(); m.h1[i] = d.readByte(); m.peso[i] = d.readFloat(); }
        m.ind = new int[m.nc * 4]; m.uv = new float[m.nc * 8]; m.normal = new float[m.nc * 3]; m.hn = new byte[m.nc]; m.pieza = new byte[m.nc];
        for (int i = 0; i < m.nc; i++) {
            for (int k = 0; k < 4; k++) { m.ind[i * 4 + k] = d.readUnsignedShort(); m.uv[i * 8 + k * 2] = d.readFloat(); m.uv[i * 8 + k * 2 + 1] = d.readFloat(); }
            for (int k = 0; k < 3; k++) m.normal[i * 3 + k] = d.readFloat(); m.hn[i] = d.readByte(); m.pieza[i] = d.readByte();
        }
        return m;
    }

    /** Pieza ausente, contando que sin brazo tampoco hay antebrazo. */
    public static boolean falta(int mascara, int pieza) { for (int p = pieza; p > 0; p = MADRE[p]) if ((mascara >> p & 1) != 0) return true; return false; }
    public static boolean sinPierna(int m) { return falta(m, PANT_I) || falta(m, PANT_D); }
}
