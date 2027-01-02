package apocalypse.infectados.cliente;

import apocalypse.infectados.Datos;
import apocalypse.infectados.Miembros;
import apocalypse.infectados.Pose;
import apocalypse.infectados.Quien;
import apocalypse.infectados.Red;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.WeakHashMap;
import net.minecraft.client.Minecraft;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.renderer.LevelRenderer;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.core.BlockPos;
import net.minecraft.core.particles.BlockParticleOption;
import net.minecraft.core.particles.ParticleTypes;
import net.minecraft.util.RandomSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.phys.shapes.VoxelShape;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.client.event.RenderLevelStageEvent;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.fml.ModLoadingContext;
import net.minecraftforge.fml.config.ModConfig;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import org.joml.Quaternionf;

/** Todo lo que solo se ve: golpes, miembros que caen y manchas. Nada de esto vuelve al servidor. */
public final class Cliente {
    static final class Golpeado { Datos.Clip clip; int tick; }
    static final Map<Entity, Golpeado> GOLPES = new WeakHashMap<>();

    static final class Resto { Datos.Persona q; int pieza, falta, edad; Vec3 p, a, v; Quaternionf g, ga; int espejo; int[] tinte; Vec3 eje; float w; float cx, cy, cz; boolean quieto; }
    static final class Mancha { Vec3 p; int tipo, edad; float r, giro; }
    private static final List<Resto> RESTOS = new ArrayList<>(); private static final List<Mancha> MANCHAS = new ArrayList<>(); private static ClientLevel mundo;
    private static final int[] CENTRO = new int[Datos.PIEZAS];

    private Cliente() {}

    public static void inicia() {
        ModLoadingContext.get().registerConfig(ModConfig.Type.CLIENT, Opciones.SPEC); Especiales.inicia(); apocalypse.infectados.mapa.Terminal.inicia();
        MinecraftForge.EVENT_BUS.addListener(Cliente::tick); MinecraftForge.EVENT_BUS.addListener(Cliente::dibuja); MinecraftForge.EVENT_BUS.addListener(Vida::sonido); MinecraftForge.EVENT_BUS.addListener(Agarre::tick);
        MinecraftForge.EVENT_BUS.addListener((net.minecraftforge.event.level.LevelEvent.Unload e) -> { if (e.getLevel().isClientSide()) { Miembros.CLIENTE.clear(); Quien.CLIENTE.clear(); GOLPES.clear(); Agarre.olvida(); Vida.olvida(); } });
    }

    public static void golpe(Red.Golpe m) {
        Minecraft mc = Minecraft.getInstance(); if (mc.level == null || !(mc.level.getEntity(m.id()) instanceof LivingEntity e)) return; Golpeado g = new Golpeado(); int z = m.zona(); g.tick = e.tickCount;
        g.clip = Datos.CLIPS.get(z == Datos.CABEZA ? "golpe_cabeza" : z == 0 ? "golpe_torso" : z == Datos.BRAZO_I || z == Datos.ANTE_I ? "golpe_izq" : z == Datos.BRAZO_D || z == Datos.ANTE_D ? "golpe_der" : "golpe_pierna"); GOLPES.put(e, g);
        gotas(mc.level, zona(e, z), new Vec3(m.dx(), 0, m.dz()).normalize().scale(.12), 6);
    }

    public static void corte(Red.Corte m) {
        Minecraft mc = Minecraft.getInstance(); if (mc.level == null || !(mc.level.getEntity(m.id()) instanceof Monster e)) return; int antes = Miembros.CLIENTE.getOrDefault(e, 0);
        if (m.pieza() > 0 && Opciones.ACTIVO.get() && Opciones.SANGRE.get() != Opciones.Sangre.OFF) { suelta(mc.level, e, m, antes); gotas(mc.level, zona(e, m.pieza()), new Vec3(m.dx(), m.dy(), m.dz()).scale(.2), 26); }
        Miembros.CLIENTE.put(e, m.falta()); e.refreshDimensions();
    }

    public static void viste(Red.Viste m) { Minecraft mc = Minecraft.getInstance(); if (mc.level != null && mc.level.getEntity(m.id()) instanceof Monster e) { Quien.CLIENTE.put(e, m.persona()); Vida.de(e).preguntaYa(); } }

    private static final String[] INICIO = {"spine", "head", "uarm_l", "farm_l", "uarm_r", "farm_r", "thigh_l", "calf_l", "thigh_r", "calf_r"}, FIN = {"chest", "head", "farm_l", "hand_l", "farm_r", "hand_r", "calf_l", "foot_l", "calf_r", "foot_r"};

    private static Vec3 zona(Entity e, int z) {
        if (!(e instanceof Monster b)) return e.position().add(0, 1, 0); Pose p = RenderInfectado.calcula(b, 1); float[] j = RenderInfectado.persona(b).junta, r = new float[3], s = new float[3]; int h = Datos.h(INICIO[z]); p.punto(h, j, h, r); p.punto(h, j, Datos.h(FIN[z]), s); float k = Vida.de(b).escala / 2; return mundo(e, b.yBodyRot, k * Vida.de(b).espejo * (r[0] + s[0]), k * (r[1] + s[1]), k * (r[2] + s[2]));
    }

    private static Vec3 mundo(Entity e, float giro, float x, float y, float z) { double a = Math.toRadians(giro), c = Math.cos(a), s = Math.sin(a); return e.position().add(x * c - z * s, y, x * s + z * c); }

    private static void suelta(ClientLevel l, Monster e, Red.Corte m, int antes) {
        int max = Opciones.RESTOS.get(); if (max == 0) return; while (RESTOS.size() >= max) RESTOS.remove(0);
        Resto r = new Resto(); Vida vi = Vida.de(e); r.q = RenderInfectado.persona(e); r.espejo = vi.espejo; r.tinte = vi.tinte(r.q); r.pieza = m.pieza(); r.falta = antes; Pose p = RenderInfectado.calcula(e, 1); int h = Datos.h(INICIO[r.pieza]), f = Datos.h(FIN[r.pieza]); float[] j = r.q.junta, s = new float[3];
        r.cx = (j[h * 3] + j[f * 3]) / 2; r.cy = (j[h * 3 + 1] + j[f * 3 + 1]) / 2 + (r.pieza == 1 ? .06f : 0); r.cz = (j[h * 3 + 2] + j[f * 3 + 2]) / 2; int o = h * 12; float[] M = p.m; for (int k = 0; k < 3; k++) s[k] = M[o + k * 4] * r.cx + M[o + k * 4 + 1] * r.cy + M[o + k * 4 + 2] * r.cz + M[o + k * 4 + 3];
        r.p = r.a = mundo(e, e.yBodyRot, vi.espejo * vi.escala * s[0], vi.escala * s[1], vi.escala * s[2]); org.joml.Matrix3f R = new org.joml.Matrix3f(M[o], M[o + 4], M[o + 8], M[o + 1], M[o + 5], M[o + 9], M[o + 2], M[o + 6], M[o + 10]); r.g = new Quaternionf().rotationY((float) Math.toRadians(-e.yBodyRot)).mul(espeja(new Quaternionf().setFromNormalized(R), vi.espejo)); r.ga = new Quaternionf(r.g);
        RandomSource x = l.random; Vec3 d = new Vec3(m.dx(), 0, m.dz()); r.v = d.scale(.14 + .1 * x.nextDouble()).add(x.nextGaussian() * .035, .16 + .1 * x.nextDouble(), x.nextGaussian() * .035); r.eje = new Vec3(x.nextGaussian(), x.nextGaussian(), x.nextGaussian()).normalize(); r.w = .2f + .25f * x.nextFloat(); RESTOS.add(r);
    }

    /** La misma rotacion vista en el espejo izquierda-derecha. */
    private static Quaternionf espeja(Quaternionf q, int espejo) { if (espejo < 0) { q.y = -q.y; q.z = -q.z; } return q; }

    static void gotas(ClientLevel l, Vec3 p, Vec3 v, int n) {
        Opciones.Sangre s = Opciones.SANGRE.get(); if (s == Opciones.Sangre.OFF) return; if (s == Opciones.Sangre.LOW) n = (n + 2) / 3; RandomSource r = l.random; BlockParticleOption b = new BlockParticleOption(ParticleTypes.BLOCK, Blocks.NETHER_WART_BLOCK.defaultBlockState());
        for (int i = 0; i < n; i++) l.addParticle(b, p.x + r.nextGaussian() * .05, p.y + r.nextGaussian() * .05, p.z + r.nextGaussian() * .05, v.x + r.nextGaussian() * .08, v.y + .05 + r.nextDouble() * .1, v.z + r.nextGaussian() * .08);
        for (int i = 0; i < 1 + n / 8; i++) mancha(l, p.add(v.scale(2 + i)).add(r.nextGaussian() * .2, 0, r.nextGaussian() * .2), .18f + r.nextFloat() * (n > 10 ? .45f : .2f));
    }

    private static void mancha(ClientLevel l, Vec3 p, float t) {
        int max = Opciones.MANCHAS.get(); if (Opciones.SANGRE.get() == Opciones.Sangre.LOW) max /= 3; if (max == 0) return; double y = piso(l, p, 3); if (Double.isNaN(y)) return; while (MANCHAS.size() >= max) MANCHAS.remove(0);
        Mancha m = new Mancha(); m.p = new Vec3(p.x, y + .004 + MANCHAS.size() % 16 * .0006, p.z); m.tipo = l.random.nextInt(4); m.r = t; m.giro = l.random.nextInt(4) * 1.5708f; MANCHAS.add(m);
    }

    private static double piso(ClientLevel l, Vec3 p, int hasta) {
        BlockPos b = BlockPos.containing(p); for (int k = 0; k <= hasta; k++) { BlockPos c = b.below(k); VoxelShape s = l.getBlockState(c).getCollisionShape(l, c); if (!s.isEmpty()) { double y = c.getY() + s.max(net.minecraft.core.Direction.Axis.Y); if (y <= p.y + .3) return y; } } return Double.NaN;
    }

    private static void tick(TickEvent.ClientTickEvent ev) {
        Minecraft mc = Minecraft.getInstance(); if (ev.phase != TickEvent.Phase.END || mc.isPaused()) return; if (mc.level != mundo) { mundo = mc.level; RESTOS.clear(); MANCHAS.clear(); } if (mundo == null) return; Vida.reparte(mc.gameRenderer.getMainCamera().getPosition(), Opciones.DETALLE.get().ordinal()); int vida = Opciones.SEGUNDOS.get() * 20;
        for (Iterator<Resto> it = RESTOS.iterator(); it.hasNext(); ) {
            Resto r = it.next(); r.a = r.p; r.ga.set(r.g); if (++r.edad > vida) { it.remove(); continue; } if (r.quieto) continue; r.v = r.v.add(0, -.045, 0).scale(.98); Vec3 n = r.p.add(r.v); double y = piso(mundo, r.p.add(0, .1, 0), 1);
            if (!Double.isNaN(y) && n.y < y + .07) { n = new Vec3(n.x, y + .07, n.z); boolean dura = r.v.y < -.12; r.v = new Vec3(r.v.x * .55, dura ? -r.v.y * .28 : 0, r.v.z * .55); r.w *= .5f; if (dura) mancha(mundo, n, .2f + mundo.random.nextFloat() * .2f); acuesta(r); if (!dura && r.v.lengthSqr() < 4e-4) r.quieto = true; }
            BlockPos b = BlockPos.containing(n); if (!mundo.getBlockState(b).getCollisionShape(mundo, b).isEmpty() && n.y < b.getY() + mundo.getBlockState(b).getCollisionShape(mundo, b).max(net.minecraft.core.Direction.Axis.Y) - .2) { r.v = new Vec3(-r.v.x * .3, r.v.y, -r.v.z * .3); n = new Vec3(r.p.x, n.y, r.p.z); }
            r.p = n; r.g.premul(new Quaternionf().rotationAxis(r.w, (float) r.eje.x, (float) r.eje.y, (float) r.eje.z)).normalize(); if (r.edad < 14 && r.edad % 2 == 0) gotas(mundo, r.p, r.v.scale(.3), 2);
        }
        for (Iterator<Mancha> it = MANCHAS.iterator(); it.hasNext(); ) if (++it.next().edad > vida * 2) it.remove();
    }

    /** Un brazo o una pierna quedan acostados: el eje largo (Y de la malla) se va al plano del piso. */
    private static void acuesta(Resto r) { if (r.pieza == Datos.CABEZA) return; org.joml.Vector3f y = r.g.transform(new org.joml.Vector3f(0, 1, 0)), h = new org.joml.Vector3f(y.x, 0, y.z); if (h.lengthSquared() < 1e-4f) h.set(1, 0, 0); r.g.premul(new Quaternionf().slerp(new Quaternionf().rotationTo(y, h.normalize()), .6f)).normalize(); }

    private static void dibuja(RenderLevelStageEvent ev) {
        if (ev.getStage() == RenderLevelStageEvent.Stage.AFTER_SKY) Dibujo.enMundo = true; else if (ev.getStage() == RenderLevelStageEvent.Stage.AFTER_LEVEL) Dibujo.enMundo = false;
        if (ev.getStage() != RenderLevelStageEvent.Stage.AFTER_ENTITIES || mundo == null || RESTOS.isEmpty() && MANCHAS.isEmpty()) return; Vec3 c = ev.getCamera().getPosition(); PoseStack ps = ev.getPoseStack(); MultiBufferSource.BufferSource b = Minecraft.getInstance().renderBuffers().bufferSource(); VertexConsumer vc = b.getBuffer(Dibujo.TIPO); float pt = ev.getPartialTick(); Pose neutra = RenderInfectado.pose();
        java.util.Arrays.fill(neutra.q, 0); for (int i = 3; i < neutra.q.length; i += 4) neutra.q[i] = 1; java.util.Arrays.fill(neutra.raiz, 0);
        for (Resto r : RESTOS) {
            if (r.p.distanceToSqr(c) > 1600) continue; Vec3 p = r.a.lerp(r.p, pt).subtract(c); neutra.resuelve(r.q.junta); ps.pushPose(); ps.translate(p.x, p.y, p.z); ps.mulPose(new Quaternionf(r.ga).slerp(r.g, pt)); ps.scale(r.espejo, 1, 1); ps.translate(-r.cx, -r.cy, -r.cz); Dibujo.pieza(vc, r.q, r.pieza, r.falta, Dibujo.prepara(ps, neutra.m), LevelRenderer.getLightColor(mundo, BlockPos.containing(r.p)), r.tinte); ps.popPose();
        }
        for (Mancha m : MANCHAS) {
            if (m.p.distanceToSqr(c) > 1600) continue; float x = (float) (m.p.x - c.x), y = (float) (m.p.y - c.y), z = (float) (m.p.z - c.z), t = Datos.mt / 2, u = Datos.mu + (m.tipo & 1) * t, w = Datos.ma / 2, v = Datos.mv + (m.tipo >> 1) * w; int l = LevelRenderer.getLightColor(mundo, BlockPos.containing(m.p.x, m.p.y + .1, m.p.z)); org.joml.Matrix4f a = ps.last().pose(); org.joml.Matrix3f n = ps.last().normal();
            int[][] q = {{-1, -1}, {-1, 1}, {1, 1}, {1, -1}}; for (int k = 0; k < 4; k++) vc.vertex(a, x + q[k][0] * m.r, y, z + q[k][1] * m.r).color(255, 255, 255, 255).uv(u + (q[k][0] + 1) * t / 2, v + (q[k][1] + 1) * w / 2).overlayCoords(OverlayTexture.NO_OVERLAY).uv2(l).normal(n, 0, 1, 0).endVertex();
        }
        b.endBatch(Dibujo.TIPO);
    }
}
