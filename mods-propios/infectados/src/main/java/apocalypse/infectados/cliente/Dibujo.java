package apocalypse.infectados.cliente;

import apocalypse.infectados.Datos;
import apocalypse.infectados.Escritor;
import apocalypse.infectados.Infectados;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.VertexConsumer;
import java.lang.invoke.MethodHandle;
import java.lang.invoke.MethodHandles;
import java.lang.invoke.MethodType;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import org.joml.Matrix4f;
import org.lwjgl.system.MemoryStack;
import org.lwjgl.system.MemoryUtil;

/** Entrega los vertices al juego. Con Embeddium van todos juntos por su API publica; sin Embeddium, uno por uno. */
final class Dibujo {
    static final ResourceLocation ATLAS = new ResourceLocation(Infectados.ID, "textures/infectados.png");
    static final RenderType TIPO = RenderType.entityCutoutNoCull(ATLAS);
    /** Suma luz sobre lo ya dibujado. Con shader cuenta como cosa que emite. */
    static final RenderType BRILLO = RenderType.eyes(ATLAS); static final int CAPA_BRILLO = 7;
    private static final float[] a = new float[64 * 12], c = new float[12];
    /** Verdadero mientras se dibuja el mundo: solo ahi la camara esta en el origen. */
    static boolean enMundo; private static float iv = 1;
    private static MethodHandle prueba, empuja, sombra, shader; private static Object formato;

    static {
        MethodHandles.Lookup l = MethodHandles.publicLookup();
        try {
            Class<?> w = Class.forName("net.caffeinemc.mods.sodium.api.vertex.buffer.VertexBufferWriter"), f = Class.forName("net.caffeinemc.mods.sodium.api.vertex.format.VertexFormatDescription"), v = Class.forName("net.caffeinemc.mods.sodium.api.vertex.format.common.ModelVertex");
            prueba = l.findStatic(w, "tryOf", MethodType.methodType(w, VertexConsumer.class)).asType(MethodType.methodType(Object.class, VertexConsumer.class)); empuja = l.findVirtual(w, "push", MethodType.methodType(void.class, MemoryStack.class, long.class, int.class, f)).asType(MethodType.methodType(void.class, Object.class, MemoryStack.class, long.class, int.class, Object.class));
            formato = v.getField("FORMAT").get(null); if (v.getField("STRIDE").getInt(null) != Escritor.BYTES) prueba = null;
        } catch (Throwable t) { prueba = null; }
        try { Class<?> i = Class.forName("net.irisshaders.iris.api.v0.IrisApi"); Object api = i.getMethod("getInstance").invoke(null); sombra = l.findVirtual(i, "isRenderingShadowPass", MethodType.methodType(boolean.class)).bindTo(api); shader = l.findVirtual(i, "isShaderPackInUse", MethodType.methodType(boolean.class)).bindTo(api); } catch (Throwable t) { sombra = null; }
    }

    private Dibujo() {}

    static boolean enSombra() { if (sombra == null) return false; try { return (boolean) sombra.invokeExact(); } catch (Throwable t) { sombra = null; return false; } }
    static boolean conShader() { if (shader == null) return false; try { return (boolean) shader.invokeExact(); } catch (Throwable t) { shader = null; return false; } }
    static boolean rapido() { return prueba != null; }
    static void rapido(boolean si) { if (!si) prueba = null; }

    /** Multiplica las matrices de los huesos por la de la camara. */
    static float[] prepara(PoseStack ps, float[] m) {
        Matrix4f q = ps.last().pose(); c[0] = q.m00(); c[1] = q.m01(); c[2] = q.m02(); c[3] = q.m10(); c[4] = q.m11(); c[5] = q.m12(); c[6] = q.m20(); c[7] = q.m21(); c[8] = q.m22(); c[9] = q.m30(); c[10] = q.m31(); c[11] = q.m32(); iv = 1 / (float) Math.sqrt(c[0] * c[0] + c[1] * c[1] + c[2] * c[2]); Escritor.porCamara(m, c, a); return a;
    }

    /** tinte: color ABGR por capa (piel, arriba, abajo, zapato, pelo, casco, chaleco, otro) o null. */
    static void cuerpo(VertexConsumer vc, Datos.Persona q, int nivel, float[] h, int falta, int luz, int over, int[] tinte) {
        boolean tapa = enMundo && !enSombra(); Escritor.vacia(); int l = Math.min(nivel, q.nivel.length - 1); for (Datos.Malla m : q.nivel[l]) if (m.capa != CAPA_BRILLO && (tinte == null || tinte[m.capa] != 0)) Escritor.malla(m, h, falta, -1, luz, over, tinte == null ? -1 : tinte[m.capa], iv, tapa);
        if (falta != 0 && nivel < 3) for (int k = 1; k < Datos.PIEZAS; k++) if ((falta >> k & 1) != 0 && !Datos.falta(falta, Datos.MADRE[k])) Escritor.malla(q.munon[k][0], h, 0, -1, luz, over, -1, iv, tapa); manda(vc);
    }

    static void brillo(VertexConsumer vc, Datos.Persona q, int nivel, float[] h, int falta, int color) { Escritor.vacia(); for (Datos.Malla m : q.nivel[Math.min(nivel, q.nivel.length - 1)]) if (m.capa == CAPA_BRILLO) Escritor.malla(m, h, falta, -1, 0xF000F0, OverlayTexture.NO_OVERLAY, color, iv, enMundo); manda(vc); }

    static void pieza(VertexConsumer vc, Datos.Persona q, int k, int falta, float[] h, int luz, int[] tinte) { Escritor.vacia(); for (Datos.Malla m : q.nivel[Math.min(1, q.nivel.length - 1)]) Escritor.malla(m, h, falta, k, luz, OverlayTexture.NO_OVERLAY, tinte == null ? -1 : tinte[m.capa], iv, enMundo); Escritor.malla(q.munon[k][1], h, 0, -1, luz, OverlayTexture.NO_OVERLAY, -1, iv, enMundo); manda(vc); }

    private static void manda(VertexConsumer vc) {
        int n = Escritor.vertices; if (n == 0) return; long o = Escritor.memoria();
        if (prueba != null) try { Object w = (Object) prueba.invokeExact(vc); if (w != null) { try (MemoryStack s = MemoryStack.stackPush()) { empuja.invokeExact(w, s, o, n, formato); } return; } } catch (Throwable t) { prueba = null; }
        for (int i = 0; i < n; i++, o += Escritor.BYTES) {
            int k = MemoryUtil.memGetInt(o + 12), r = MemoryUtil.memGetInt(o + 32); vc.vertex(MemoryUtil.memGetFloat(o), MemoryUtil.memGetFloat(o + 4), MemoryUtil.memGetFloat(o + 8), (k & 255) / 255f, (k >> 8 & 255) / 255f, (k >> 16 & 255) / 255f, 1, MemoryUtil.memGetFloat(o + 16), MemoryUtil.memGetFloat(o + 20), MemoryUtil.memGetInt(o + 24), MemoryUtil.memGetInt(o + 28), (byte) r / 127f, (byte) (r >> 8) / 127f, (byte) (r >> 16) / 127f);
        }
    }
}
