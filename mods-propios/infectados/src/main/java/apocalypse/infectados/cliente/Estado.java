package apocalypse.infectados.cliente;

import apocalypse.infectados.Tipos;
import com.mojang.blaze3d.vertex.PoseStack;
import java.lang.reflect.Method;
import java.util.HashMap;
import java.util.Map;
import net.minecraft.client.Minecraft;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.level.block.Block;
import net.minecraftforge.registries.ForgeRegistries;

/** Lo que el mob avisa con su aspecto y el jugador necesita ver igual que hoy: mecha encendida, quemado enfriado o furioso, conjuro. Se pregunta por nombre; si el mod no esta o cambio, no pasa nada. */
final class Estado {
    private static final Map<String, Method> METODOS = new HashMap<>(); private static final int[] FRIO = {0xFF9A9590, 0xFF9A9590, 0xFF9A9590, 0xFF9A9590, 0xFF9A9590, 0xFF9A9590, 0xFF9A9590, 0xFF9A9590}, FURIA = {0xFFA0B4FF, 0xFFB4C4FF, 0xFFB4C4FF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFFFFFFF, 0xFFA0B4FF};
    private static Block barril;

    static final Map<Object, net.minecraft.client.renderer.entity.EntityRenderer<Monster>> SUYOS = new HashMap<>();
    /** El jugador que murio se ve con su propia piel: sin la ropa de este mod, con sus heridas y su equipo. 0 = esa capa no se dibuja. */
    static final int[] SIN_ROPA = {-1, 0, 0, -1, -1, -1, -1, -1};
    private static final int[] LIVIANO = new int[8];
    /** Los mismos colores, sin la capa de lo que lleva colgado. */
    static int[] sinCarga(int[] t) { if (t == null) java.util.Arrays.fill(LIVIANO, -1); else System.arraycopy(t, 0, LIVIANO, 0, 8); LIVIANO[6] = 0; return LIVIANO; }
    /** La piel del jugador que quedo guardada en el zombi, o null si no salio de nadie. La busca el propio mod The Hordes. */
    static ResourceLocation piel(Monster e) { if (!(pide(e, "getPlayerUUID") instanceof java.util.Optional<?> o) || o.isEmpty()) return null; var r = SUYOS.get(Minecraft.getInstance().getEntityRenderDispatcher().getRenderer(e)); return r == null ? null : r.getTextureLocation(e); }

    private Estado() {}

    private static Object pide(Monster e, String n) {
        String k = e.getClass().getName() + '.' + n; Method m = METODOS.get(k); if (m == null) { if (METODOS.containsKey(k)) return null; try { m = e.getClass().getMethod(n); } catch (ReflectiveOperationException x) { m = null; } METODOS.put(k, m); if (m == null) return null; }
        try { return m.invoke(e); } catch (ReflectiveOperationException x) { return null; }
    }
    private static boolean es(Monster e, String n) { return Boolean.TRUE.equals(pide(e, n)); }
    private static String tipo(Monster e) { var t = Vida.de(e).tipo; return t == null ? "" : t.oficio(); }

    /** Falta para que explote, en ticks; -1 si no esta encendido. */
    private static int mecha(Monster e) { return tipo(e).equals("_dead_beard") && es(e, "isIgnited") && pide(e, "getFuse") instanceof Integer i ? i : -1; }
    static float hincha(Monster e, float pt) { int m = mecha(e); if (m < 0 || m - pt + 1 >= 10) return 1; float f = Mth.clamp(1 - (m - pt + 1) / 10, 0, 1); f *= f; return 1 + f * f * .2f; }
    static float blanco(Monster e, float pt) { int m = mecha(e); return m >= 0 && m / 5 % 2 == 0 ? .6f : 0; }
    static boolean lanza(Monster e) { String t = tipo(e); return (t.equals("_mummy") || t.equals("_dead_beard") || t.equals("_immortal")) && es(e, "isCastingSpell") || mecha(e) >= 0; }
    static boolean embiste(Monster e) { return tipo(e).equals("_immortal") && es(e, "isDashing"); }
    /** El bruto avisa la embestida agachandose y despues corre: 1 agachado, 2 corriendo. Los dos estados ya llegan al cliente. */
    static int carga(Monster e) { return !tipo(e).equals("_zombie_brute") ? 0 : e.isSprinting() ? 2 : e.isCrouching() ? 1 : 0; }
    /** El que se arrastra se encoge antes de saltar y se estira en el aire: 1 encogido, 2 en el aire. */
    static int salto(Monster e, float pt) { if (e.isCrouching()) return 1; float t = e.tickCount + pt; return pideF(e, "getLeapAge", t) instanceof Float s && pideF(e, "getLandAge", t) instanceof Float c && s >= 0 && s < 30 && s < c ? 2 : 0; }
    /** Cual de los cuatro mineros es. De eso depende lo que suelta, asi que se tiene que seguir viendo. */
    static int minero(Monster e) { return tipo(e).equals("_undead_miner") && pide(e, "getVariant") instanceof Enum<?> v ? v.ordinal() : -1; }

    private static Method antes, despues; private static boolean sinTrepar;
    /** El mod awcapi gira el dibujo segun la pared por la que trepa. Se le pide a el, antes y despues, como hace el render original. */
    static boolean trepa(Monster e, float pt, PoseStack ps, MultiBufferSource b, boolean fin) {
        if (sinTrepar || !Tipos.rastrero(Vida.de(e).tipo)) return false;
        try {
            if (antes == null) { Class<?> c = Class.forName("com.nyfaria.awcapi.ClientClimberHelper"), t = Class.forName("com.nyfaria.awcapi.entity.IAdvancedClimber"); despues = c.getMethod("postRenderClimber", t, float.class, PoseStack.class, MultiBufferSource.class); antes = c.getMethod("preRenderClimber", t, float.class, PoseStack.class); }
            if (fin) despues.invoke(null, e, pt, ps, b); else antes.invoke(null, e, pt, ps); return true;
        } catch (ReflectiveOperationException | LinkageError | IllegalArgumentException x) { sinTrepar = true; com.mojang.logging.LogUtils.getLogger().warn("infectados: no pude girar al que trepa; se dibuja derecho", x); return false; }
    }
    /** El aldeano que se esta curando tiembla, igual que en el juego normal. */
    static float cura(Monster e, float pt) { return e instanceof net.minecraft.world.entity.monster.ZombieVillager z && z.isConverting() ? (float) Math.cos((e.tickCount + pt) * 3.25) * 1.26f : 0; }

    private static Object SUELO, TIRA, RUGE; private static boolean busque;
    /** Aviso del golpe en curso: {tipo 0 nada, 1 golpazo, 2 rugido, 3 escupida; peso; altura}. Los tiempos son los del mob: el daño cae cuando los brazos llegan abajo. */
    static float[] gesto(Monster e, float pt) {
        String t = tipo(e); if (t.equals("_spitter") && !(pideF(e, "getAttackProgress", pt) instanceof Float c && c >= 0)) { float x = e.tickCount + pt; if (!(pideF(e, e.isCrouching() ? "getWindupAge" : "getSpitAge", x) instanceof Float f)) return NADA; float[] g = e.isCrouching() ? Tipos.escupe(Math.max(0, f), -1) : Tipos.escupe(-1, f); return new float[]{3, g[0], g[1]}; }
        int[] k0 = Tipos.golpe(t); if (k0 != null) { if (pideF(e, "getAttackProgress", pt) instanceof Float f && f >= 0) { float[] g = Tipos.golpe(k0, f); return new float[]{k0[2], g[0], g[1]}; } return NADA; }
        if (!t.equals("_mutant_zombie") && !t.equals("_patient_zero")) return NADA; Object a = pide(e, "getAnimation"); if (a == null || !(pide(e, "getAnimationTick") instanceof Integer k)) return NADA; float x = k + pt;
        if (!busque) { busque = true; SUELO = campo(e, "SLAM_GROUND_ANIMATION"); TIRA = campo(e, "THROW_ANIMATION"); RUGE = campo(e, "ROAR_ANIMATION"); }
        if (a == SUELO) { float[] g = Tipos.golpazo(x, 8, 12, 16, 24); return new float[]{1, g[0], g[1]}; } if (a == TIRA) { float[] g = Tipos.golpazo(x, 4, 9, 11, 15); return new float[]{1, g[0], g[1]}; }
        if (a == RUGE) return new float[]{2, x < 10 ? x / 10 : x > 90 ? Math.max(0, (110 - x) / 20) : 1, 0}; return NADA;
    }
    private static final float[] NADA = {0, 0, 0};
    private static Object campo(Monster e, String n) { try { return e.getClass().getField(n).get(null); } catch (ReflectiveOperationException x) { return null; } }
    private static Object pideF(Monster e, String n, float v) { String k = e.getClass().getName() + "." + n + "F"; Method m = METODOS.get(k); if (m == null) { if (METODOS.containsKey(k)) return null; try { m = e.getClass().getMethod(n, float.class); } catch (ReflectiveOperationException x) { m = null; } METODOS.put(k, m); if (m == null) return null; } try { return m.invoke(e, v); } catch (ReflectiveOperationException x) { return null; } }
    /** El gigante cae y, si le quedan vidas, se levanta entre el tick 100 y el 140. Devuelve los segundos de la animacion de caida. */
    static float caida(Monster e, float pt, float dura) { float t = e.deathTime + pt; return tipo(e).equals("_mutant_zombie") && t > 100 && pide(e, "getLives") instanceof Integer v && v > 0 ? dura * Math.max(0, 1 - (t - 100) / 40) : t / 20; }

    static int[] tinte(Monster e, int[] t) { if (!tipo(e).equals("_burned")) return t; return es(e, "isObsidian") ? FRIO : es(e, "isCrazy") ? FURIA : t; }

    /** Color con que se suma la luz de ese mob, o 0 si ahora no da. Enfriado el quemado, y muerto cualquiera, se apaga. */
    static int brillo(Monster e, float pt) {
        String t = tipo(e); if (t.isEmpty() || !Opciones.BRILLO.get() || t.equals("_burned") && es(e, "isObsidian")) return 0; float f = Tipos.brillo(t, e.tickCount + pt, (e.getUUID().hashCode() & 1023) / 1023f, t.equals("_burned") && es(e, "isCrazy")); if (f <= 0) return 0;
        if (e.deathTime > 0) f *= Math.max(0, 1 - (e.deathTime + pt) / 12); f = Math.min(1, Tipos.ajusta(f, Dibujo.conShader(), !t.equals("_burned") && !t.equals("_undead_miner") && !t.equals("_zap"))); int k = (int) (f * 255); return k <= 0 ? 0 : 0xFF000000 | k << 16 | k << 8 | k;
    }

    /** El barril encendido que el patron levanta antes de tirarlo: el bloque del propio mod, en las manos. */
    static void lleva(Monster e, float pt, PoseStack ps, MultiBufferSource b, int luz) {
        int m = mecha(e); if (m < 0) return; if (barril == null) barril = ForgeRegistries.BLOCKS.getValue(new ResourceLocation("rottencreatures", "tnt_barrel")); if (barril == null) return;
        ps.pushPose(); ps.translate(-.5, 1.62, .1); Minecraft.getInstance().getBlockRenderer().renderSingleBlock(barril.defaultBlockState(), ps, b, luz, m / 5 % 2 == 0 ? OverlayTexture.pack(OverlayTexture.u(1), 10) : OverlayTexture.NO_OVERLAY); ps.popPose();
    }
}
