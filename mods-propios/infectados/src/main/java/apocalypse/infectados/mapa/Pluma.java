package apocalypse.infectados.mapa;

import com.mojang.blaze3d.systems.RenderSystem;
import com.mojang.blaze3d.vertex.BufferBuilder;
import com.mojang.blaze3d.vertex.BufferUploader;
import com.mojang.blaze3d.vertex.DefaultVertexFormat;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.blaze3d.vertex.Tesselator;
import com.mojang.blaze3d.vertex.VertexFormat;
import com.mojang.math.Axis;
import java.util.Locale;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.renderer.GameRenderer;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.ResourceLocation;
import org.joml.Matrix4f;

/** Lo que comparten el minimapa y el mapa grande: terreno, cuadrícula, marcas, flecha y letra. */
final class Pluma {
    static final ResourceLocation HOJA = new ResourceLocation("apocalypse", "textures/tatico/hoja.png"), LETRA = new ResourceLocation("apocalypse", "tatico");
    static final int[] COLORES = {0xE9E6D6, 0xF0AC42, 0xE0523A, 0x8FC75A, 0x62B4DC};
    static final int ICONOS = 8, CLARO = 0xFFD9D6BE, TENUE = 0xFF9A9A80, AMBAR = 0xFFF0AC42, ROJO = 0xFFE0523A, FONDO = 0xFF10140E;
    private static final Style ESTILO = Style.EMPTY.withFont(LETRA);

    private Pluma() {}

    static double gs() { return Minecraft.getInstance().getWindow().getGuiScale(); }
    static Component c(String s) { return Component.literal(s.toUpperCase(Locale.ROOT)).withStyle(ESTILO); }
    static Component t(String k, Object... a) { return c(Component.translatable("apocalypse.tac." + k, a).getString()); }
    static int ancho(Component c) { return Minecraft.getInstance().font.width(c); }
    static void texto(GuiGraphics g, Component c, float x, float y, int color) { PoseStack p = g.pose(); p.pushPose(); p.translate(x, y, 0); g.drawString(Minecraft.getInstance().font, c, 0, 0, color, false); p.popPose(); }
    /** letra con borde oscuro, para que se lea sobre el terreno */
    static void sobre(GuiGraphics g, Component c, float x, float y, int color) { int s = (color >>> 24) * 3 / 4 << 24 | 0x0B0D09; texto(g, c, x - 1, y, s); texto(g, c, x + 1, y, s); texto(g, c, x, y - 1, s); texto(g, c, x, y + 1, s); texto(g, c, x, y, color); }

    /** letra sobre una placa oscura: los nombres de las marcas se leen también encima de una calle clara */
    static void placa(GuiGraphics g, Component c, float x, float y, int color) { PoseStack p = g.pose(); p.pushPose(); p.translate(x, y, 0); g.fill(-2, -2, ancho(c) + 1, 9, 0xC010140E); p.popPose(); texto(g, c, x, y, color); }

    /** cx, cz: el bloque del centro. e: puntos de pantalla por bloque. La caja va en puntos de interfaz */
    static void terreno(GuiGraphics g, Atlas a, double cx, double cz, double e, int x, int y, int w, int h) {
        double s = gs(), mw = w * s / e / 2, mh = h * s / e / 2; int L = Region.LADO, x0 = (int) Math.floor((cx - mw) / L), x1 = (int) Math.floor((cx + mw) / L), z0 = (int) Math.floor((cz - mh) / L), z1 = (int) Math.floor((cz + mh) / L);
        boolean cerca = e >= .5 && (x1 - x0 + 1) * (z1 - z0 + 1) <= 48; g.fill(x, y, x + w, y + h, FONDO); g.flush(); if (a == null) return;
        g.enableScissor(x, y, x + w, y + h); RenderSystem.setShader(GameRenderer::getPositionTexShader); RenderSystem.setShaderColor(1, 1, 1, 1); RenderSystem.enableBlend(); RenderSystem.defaultBlendFunc(); Matrix4f m = g.pose().last().pose();
        for (int rz = z0; rz <= z1; rz++) for (int rx = x0; rx <= x1; rx++) {
            long k = Region.clave(rx, rz); Atlas.Lamina t = cerca ? a.cerca(k) : a.lejos(k); if (t == null) continue; t.suave(cerca ? e < 1 : e < .25);
            float ax = lado(rx, cx, e, x, w, s), bx = lado(rx + 1, cx, e, x, w, s), az = lado(rz, cz, e, y, h, s), bz = lado(rz + 1, cz, e, y, h, s);
            RenderSystem.setShaderTexture(0, t.getId()); BufferBuilder b = Tesselator.getInstance().getBuilder(); b.begin(VertexFormat.Mode.QUADS, DefaultVertexFormat.POSITION_TEX);
            b.vertex(m, ax, bz, 0).uv(0, 1).endVertex(); b.vertex(m, bx, bz, 0).uv(1, 1).endVertex(); b.vertex(m, bx, az, 0).uv(1, 0).endVertex(); b.vertex(m, ax, az, 0).uv(0, 0).endVertex(); BufferUploader.drawWithShader(b.end());
        }
        g.disableScissor();
    }

    /** el borde de una región cae siempre en un punto entero de la pantalla: sin rendijas entre una y otra */
    private static float lado(int r, double c, double e, int x, int w, double s) { return (float) (Math.round((r * (double) Region.LADO - c) * e + (x + w / 2.0) * s) / s); }

    static void cuadricula(GuiGraphics g, double cx, double cz, double e, int x, int y, int w, int h, int paso, int color) {
        double s = gs(), mw = w * s / e / 2, mh = h * s / e / 2; PoseStack p = g.pose(); g.enableScissor(x, y, x + w, y + h); p.pushPose(); p.scale((float) (1 / s), (float) (1 / s), 1);
        for (long v = (long) Math.ceil((cx - mw) / paso) * paso; v <= cx + mw; v += paso) { int q = (int) Math.round((v - cx) * e + (x + w / 2.0) * s); g.fill(q, (int) (y * s), q + 1, (int) ((y + h) * s), color); }
        for (long v = (long) Math.ceil((cz - mh) / paso) * paso; v <= cz + mh; v += paso) { int q = (int) Math.round((v - cz) * e + (y + h / 2.0) * s); g.fill((int) (x * s), q, (int) ((x + w) * s), q + 1, color); }
        p.popPose(); g.disableScissor();
    }

    static void pieza(GuiGraphics g, float x, float y, int u, int v, int w, int h) { PoseStack p = g.pose(); p.pushPose(); p.translate(x, y, 0); RenderSystem.enableBlend(); g.blit(HOJA, 0, 0, u, v, w, h); p.popPose(); }
    /** 11 x 11, centrada. El borde negro del dibujo no toma el color */
    static void marca(GuiGraphics g, int icono, int color, double x, double y) { int c = COLORES[color]; g.flush(); RenderSystem.setShaderColor((c >> 16 & 255) / 255f, (c >> 8 & 255) / 255f, (c & 255) / 255f, 1); double s = gs(); pieza(g, (float) (Math.round((x - 5.5) * s) / s), (float) (Math.round((y - 5.5) * s) / s), icono * 12, 64, 11, 11); g.flush(); RenderSystem.setShaderColor(1, 1, 1, 1); }
    static void flecha(GuiGraphics g, double x, double y, float giro, float lado) { PoseStack p = g.pose(); p.pushPose(); p.translate(x, y, 0); p.mulPose(Axis.ZP.rotationDegrees(giro + 180)); p.scale(lado / 32, lado / 32, 1); RenderSystem.enableBlend(); g.blit(HOJA, -16, -16, 0, 96, 32, 32); p.popPose(); }
    static void bateria(GuiGraphics g, int x, int y, float parte) { pieza(g, x, y, 32, 96, 15, 8); int n = Math.round(11 * Math.max(0, Math.min(1, parte))); if (n == 0 && parte > 0) n = 1; g.fill(x + 1, y + 1, x + 1 + n, y + 7, parte < .1f ? ROJO : parte < .3f ? AMBAR : 0xFF8FC75A); }
}
