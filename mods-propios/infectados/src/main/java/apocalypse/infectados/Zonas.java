package apocalypse.infectados;

import net.minecraft.util.Mth;
import net.minecraft.world.phys.Vec3;

/** A que parte del cuerpo apunta un disparo o un golpe: el rayo contra las cajas del cuerpo, en la pose media de caminar o la de arrastrarse. */
public final class Zonas {
    private static final float U = .9375f / 16;
    /** pieza, hueso y esquinas en pixeles del jugador (prototipos/cajas/cuerpo.py) */
    private static final Object[][] CAJAS = {
        {0, "chest", -4, 16, -2, 4, 24, 2}, {0, "pelvis", -4, 12, -2, 4, 16, 2}, {Datos.CABEZA, "head", -4, 24, -4, 4, 32, 4},
        {Datos.BRAZO_I, "uarm_l", 4, 18, -2, 8, 24, 2}, {Datos.ANTE_I, "farm_l", 4, 12, -2, 8, 18, 2}, {Datos.BRAZO_D, "uarm_r", -8, 18, -2, -4, 24, 2}, {Datos.ANTE_D, "farm_r", -8, 12, -2, -4, 18, 2},
        {Datos.MUSLO_I, "thigh_l", 0, 6, -2, 4, 12, 2}, {Datos.PANT_I, "calf_l", 0, 0, -2, 4, 6, 2}, {Datos.MUSLO_D, "thigh_r", -4, 6, -2, 0, 12, 2}, {Datos.PANT_D, "calf_r", -4, 0, -2, 0, 6, 2}};
    private static final java.util.Map<Datos.Persona, float[][]> HECHO = new java.util.IdentityHashMap<>();

    private Zonas() {}

    private static float[] calcula(String clip, Datos.Persona q) { Pose p = new Pose(); boolean g = clip.equals("gatea"); if (g) { p.gatea(.25f, 0, 0, 0, 0, 0); p.raiz[1] += q.alza(clip, 0); } else p.pon(Datos.CLIPS.get(clip), .25f); p.resuelve(q.junta, q.rigida); if (g) p.tira(q, .25f, 0, 0, 0, 0); return p.m.clone(); }

    /** Devuelve la pieza alcanzada, o -1 si el rayo pasa lejos. Primero justo sobre las cajas; si no toca ninguna, con dos pixeles de margen. */
    public static int busca(Datos.Persona q, int espejo, Vec3 pos, float giro, float escala, int falta, Vec3 origen, Vec3 dir) {
        float[] m = HECHO.computeIfAbsent(q, x -> new float[][]{calcula("arrastra", x), calcula("gatea", x)})[Datos.sinPierna(falta) ? 1 : 0]; float s = Mth.sin(giro * Mth.DEG_TO_RAD), k = Mth.cos(giro * Mth.DEG_TO_RAD); Vec3 o = local(origen.subtract(pos), s, k, espejo).scale(1 / escala), d = local(dir, s, k, espejo).normalize();
        for (float margen : new float[]{.3f * U, 2.2f * U}) {
            int mejor = -1; double mt = 1e9;
            for (Object[] c : CAJAS) { if (Datos.falta(falta, (int) c[0])) continue; double t = rayo(m, Datos.h((String) c[1]) * 12, c, o, d, margen); if (t < mt) { mt = t; mejor = (int) c[0]; } }
            if (mejor >= 0) return mejor;
        }
        return -1;
    }

    private static Vec3 local(Vec3 v, float s, float c, int e) { return new Vec3(e * (v.x * c + v.z * s), v.y, -v.x * s + v.z * c); }

    /** Avance hasta la caja, en el espacio de su hueso, o infinito. */
    private static double rayo(float[] m, int h, Object[] c, Vec3 o, Vec3 d, float margen) {
        double x = o.x - m[h + 3], y = o.y - m[h + 7], z = o.z - m[h + 11], a = 0, b = 1e9;
        for (int i = 0; i < 3; i++) {
            double p = m[h + i] * x + m[h + 4 + i] * y + m[h + 8 + i] * z, v = m[h + i] * d.x + m[h + 4 + i] * d.y + m[h + 8 + i] * d.z, lo = (int) c[2 + i] * U - margen, hi = (int) c[5 + i] * U + margen; if (Math.abs(v) < 1e-9) { if (p < lo || p > hi) return Double.POSITIVE_INFINITY; continue; }
            double t0 = (lo - p) / v, t1 = (hi - p) / v; a = Math.max(a, Math.min(t0, t1)); b = Math.min(b, Math.max(t0, t1));
        }
        return a <= b ? a : Double.POSITIVE_INFINITY;
    }
}
