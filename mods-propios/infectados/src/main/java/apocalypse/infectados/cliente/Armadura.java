package apocalypse.infectados.cliente;

import apocalypse.infectados.Datos;
import com.mojang.blaze3d.vertex.VertexConsumer;
import java.util.HashMap;
import java.util.IdentityHashMap;
import java.util.Map;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ArmorItem;
import net.minecraft.world.item.ItemStack;
import net.minecraftforge.client.ForgeHooksClient;

/** Dibuja la armadura que ya lleva el zombi: placas del tamaño de cada parte del cuerpo, con la textura normal de esa armadura. */
final class Armadura {
    /** hueso, pieza, u, v, ancho, desde la fila, hasta la fila, fondo, holgura en metros */
    private record Placa(String hueso, int pieza, int u, int v, int w, float f0, float f1, int d, float aire) {}
    private static final Placa[] CASCO = {new Placa("head", 1, 0, 0, 8, 0, 8, 8, .014f)}, PECHO = {new Placa("chest", 0, 16, 16, 8, 0, 7, 4, .012f), new Placa("spine", 0, 16, 16, 8, 7, 12, 4, .012f), new Placa("uarm_l", 2, 40, 16, 4, 0, 6, 4, .010f), new Placa("uarm_r", 4, 40, 16, 4, 0, 6, 4, .010f), new Placa("farm_l", 3, 40, 16, 4, 6, 12, 4, .008f), new Placa("farm_r", 5, 40, 16, 4, 6, 12, 4, .008f)},
        PIERNAS = {new Placa("pelvis", 0, 16, 16, 8, 8, 12, 4, .010f), new Placa("thigh_l", 6, 0, 16, 4, 0, 6, 4, .008f), new Placa("thigh_r", 8, 0, 16, 4, 0, 6, 4, .008f), new Placa("calf_l", 7, 0, 16, 4, 6, 12, 4, .007f), new Placa("calf_r", 9, 0, 16, 4, 6, 12, 4, .007f)}, BOTAS = {new Placa("foot_l", 7, 0, 16, 4, 8, 12, 4, .010f), new Placa("foot_r", 9, 0, 16, 4, 8, 12, 4, .010f)};
    private static final Map<Datos.Persona, float[][]> CAJAS = new IdentityHashMap<>(); private static final Map<String, ResourceLocation> TEX = new HashMap<>();

    private static final float P = .006f; private static final Placa[] PIEL = {new Placa("head", 1, 0, 0, 8, 0, 8, 8, P), new Placa("chest", 0, 16, 16, 8, 0, 8, 4, P), new Placa("pelvis", 0, 16, 16, 8, 8, 12, 4, P), new Placa("uarm_r", 4, 40, 16, 4, 0, 6, 4, P), new Placa("farm_r", 5, 40, 16, 4, 6, 12, 4, P), new Placa("uarm_l", 2, 32, 48, 4, 0, 6, 4, P), new Placa("farm_l", 3, 32, 48, 4, 6, 12, 4, P), new Placa("thigh_r", 8, 0, 16, 4, 0, 6, 4, P), new Placa("calf_r", 9, 0, 16, 4, 6, 12, 4, P), new Placa("thigh_l", 6, 16, 48, 4, 0, 6, 4, P), new Placa("calf_l", 7, 16, 48, 4, 6, 12, 4, P)};
    private static float alto = 32; private static int sobre = OverlayTexture.NO_OVERLAY; private static final Map<Datos.Persona, float[][]> CUERPO = new IdentityHashMap<>();

    /** La piel del jugador sobre las cajas del cuerpo, apagada y verdosa. */
    static void piel(LivingEntity e, ResourceLocation t, Datos.Persona q, float[] h, MultiBufferSource b, int luz) {
        VertexConsumer vc = b.getBuffer(RenderType.entityCutoutNoCull(t)); float[][] cs = CUERPO.computeIfAbsent(q, Armadura::cuerpo); alto = 64; sobre = net.minecraft.client.renderer.entity.LivingEntityRenderer.getOverlayCoords(e, 0); for (Placa p : PIEL) { int i = Datos.h(p.hueso); if (cs[i] != null) caja(vc, h, i * 12, cs[i], p, luz, .70f, .74f, .62f); } alto = 32; sobre = OverlayTexture.NO_OVERLAY;
    }
    /** Las cajas del cuerpo desnudo, en metros. */
    private static float[][] cuerpo(Datos.Persona q) {
        float[][] c = new float[Datos.nh][]; float e = .9375f / 16; for (int l = 0; l < 2; l++) { float s = l == 0 ? 1 : -1; String n = l == 0 ? "_l" : "_r"; c[Datos.h("uarm" + n)] = lado(4 * s, 8 * s, 18, 24, e); c[Datos.h("farm" + n)] = lado(4 * s, 8 * s, 12, 18, e); c[Datos.h("thigh" + n)] = lado(0, 4 * s, 6, 12, e); c[Datos.h("calf" + n)] = lado(0, 4 * s, 0, 6, e); }
        c[Datos.h("head")] = new float[]{-4 * e, 24 * e, -4 * e, 4 * e, 32 * e, 4 * e}; c[Datos.h("chest")] = new float[]{-4 * e, 16 * e, -2 * e, 4 * e, 24 * e, 2 * e}; c[Datos.h("pelvis")] = new float[]{-4 * e, 12 * e, -2 * e, 4 * e, 16 * e, 2 * e}; return c;
    }
    private static float[] lado(float a, float b, float y0, float y1, float e) { return new float[]{Math.min(a, b) * e, y0 * e, -2 * e, Math.max(a, b) * e, y1 * e, 2 * e}; }

    private Armadura() {}

    static void dibuja(LivingEntity e, Datos.Persona q, float[] h, int falta, MultiBufferSource b, int luz) { parte(e, EquipmentSlot.LEGS, PIERNAS, q, h, falta, b, luz); parte(e, EquipmentSlot.FEET, BOTAS, q, h, falta, b, luz); parte(e, EquipmentSlot.CHEST, PECHO, q, h, falta, b, luz); parte(e, EquipmentSlot.HEAD, CASCO, q, h, falta, b, luz); }

    private static void parte(LivingEntity e, EquipmentSlot s, Placa[] ps, Datos.Persona q, float[] h, int falta, MultiBufferSource b, int luz) {
        ItemStack it = e.getItemBySlot(s); if (!(it.getItem() instanceof ArmorItem a) || a.getEquipmentSlot() != s) return; String[] n = a.getMaterial().getName().split(":", 2); String t = (n.length > 1 ? n[0] : "minecraft") + ":textures/models/armor/" + n[n.length - 1] + "_layer_" + (s == EquipmentSlot.LEGS ? 2 : 1) + ".png"; t = ForgeHooksClient.getArmorTexture(e, it, t, s, null);
        VertexConsumer vc = b.getBuffer(RenderType.armorCutoutNoCull(TEX.computeIfAbsent(t, ResourceLocation::new))); float r = 1, g = 1, z = 1; if (it.getItem() instanceof net.minecraft.world.item.DyeableLeatherItem c) { int k = c.getColor(it); r = (k >> 16 & 255) / 255f; g = (k >> 8 & 255) / 255f; z = (k & 255) / 255f; }
        float[][] cs = CAJAS.computeIfAbsent(q, Armadura::mide); for (Placa p : ps) { int i = Datos.h(p.hueso); if (!Datos.falta(falta, p.pieza) && cs[i] != null) caja(vc, h, i * 12, cs[i], p, luz, r, g, z); }
    }

    /** Caja de cada hueso en reposo, sin los vertices de la union con el vecino. */
    static float[][] mide(Datos.Persona q) {
        float[][] c = new float[Datos.nh][]; for (Datos.Malla m : q.nivel[1]) for (int i = 0; i < m.nv; i++) { if (m.peso[i] < .6f) continue; int k = m.h0[i]; if (c[k] == null) c[k] = new float[]{9, 9, 9, -9, -9, -9}; for (int a = 0; a < 3; a++) { float x = m.xyz[i * 3 + a]; c[k][a] = Math.min(c[k][a], x); c[k][a + 3] = Math.max(c[k][a + 3], x); } }
        float[] p = c[Datos.h("chest")]; if (p != null) { float x = Math.abs(q.junta[Datos.h("uarm_l") * 3]) + .02f; p[0] = Math.max(p[0], -x); p[3] = Math.min(p[3], x); } return c;
    }

    private static void caja(VertexConsumer vc, float[] h, int s, float[] c, Placa p, int luz, float r, float g, float b) {
        float a = p.aire, x0 = c[0] - a, y0 = c[1] - a, z0 = c[2] - a, x1 = c[3] + a, y1 = c[4] + a, z1 = c[5] + a, u = p.u, d = p.d, w = p.w, v = p.v + d + p.f0, V = p.v + d + p.f1;
        cara(vc, h, s, new float[]{x0, y1, z1, x0, y0, z1, x1, y0, z1, x1, y1, z1}, u + d, v, u + d + w, V, 0, 0, 1, luz, r, g, b); cara(vc, h, s, new float[]{x1, y1, z0, x1, y0, z0, x0, y0, z0, x0, y1, z0}, u + 2 * d + w, v, u + 2 * d + 2 * w, V, 0, 0, -1, luz, r, g, b);
        cara(vc, h, s, new float[]{x0, y1, z0, x0, y0, z0, x0, y0, z1, x0, y1, z1}, u, v, u + d, V, -1, 0, 0, luz, r, g, b); cara(vc, h, s, new float[]{x1, y1, z1, x1, y0, z1, x1, y0, z0, x1, y1, z0}, u + d + w, v, u + 2 * d + w, V, 1, 0, 0, luz, r, g, b);
        if (p.f0 == 0) cara(vc, h, s, new float[]{x0, y1, z0, x0, y1, z1, x1, y1, z1, x1, y1, z0}, u + d, p.v, u + d + w, p.v + d, 0, 1, 0, luz, r, g, b);
    }

    private static void cara(VertexConsumer vc, float[] h, int s, float[] q, float u0, float v0, float u1, float v1, float x, float y, float z, int luz, float r, float g, float b) {
        float nx = h[s] * x + h[s + 1] * y + h[s + 2] * z, ny = h[s + 4] * x + h[s + 5] * y + h[s + 6] * z, nz = h[s + 8] * x + h[s + 9] * y + h[s + 10] * z;
        for (int k = 0; k < 4; k++) { float X = q[k * 3], Y = q[k * 3 + 1], Z = q[k * 3 + 2]; vc.vertex(h[s] * X + h[s + 1] * Y + h[s + 2] * Z + h[s + 3], h[s + 4] * X + h[s + 5] * Y + h[s + 6] * Z + h[s + 7], h[s + 8] * X + h[s + 9] * Y + h[s + 10] * Z + h[s + 11], r, g, b, 1, (k < 2 ? u0 : u1) / 64, (k == 0 || k == 3 ? v0 : v1) / alto, sobre, luz, nx, ny, nz); }
    }
}
