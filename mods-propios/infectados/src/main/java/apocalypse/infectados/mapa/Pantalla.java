package apocalypse.infectados.mapa;

import apocalypse.infectados.cliente.Opciones;
import java.util.List;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.gui.components.EditBox;
import net.minecraft.client.gui.screens.Screen;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.client.resources.sounds.SimpleSoundInstance;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.util.Mth;
import net.minecraft.world.level.Level;
import org.lwjgl.glfw.GLFW;

/** El mapa grande de la terminal. No pausa: la pila corre y la posición se mueve mientras se mira. */
final class Pantalla extends Screen {
    private static final int BORDE = 9, CABEZA = 15, PIE = 15, COSTADO = 24, BOTON = 18, PW = 156, PH = 104;
    private static final double MIN = .1, MAX = 16;
    private static final String[] NOMBRES = {"center", "zoom_in", "zoom_out", "here", "grid", "range", "turn_off", "close"};
    private static double zoom = 2;                                // puntos de pantalla por bloque; queda de una vez a la otra

    private final int tecla; private double cx, cz, meta = zoom, mx, mz; private boolean sigue = true, arrastra, movio; private int x, y, w, h;
    private Terminal.Marca edita; private int icono, color; private EditBox nombre; private String borrador;

    Pantalla(int tecla) { super(Component.translatable("item.apocalypse.tactical_terminal")); this.tecla = tecla; }

    @Override public boolean isPauseScreen() { return false; }
    @Override protected void init() {
        x = BORDE; y = BORDE + CABEZA; w = width - BORDE * 2 - COSTADO; h = height - BORDE * 2 - CABEZA - PIE;
        if (sigue && minecraft.player != null) { cx = minecraft.player.getX(); cz = minecraft.player.getZ(); }
        if (edita != null) caja();                                 // cambió el tamaño de la ventana a mitad de una nota
    }
    @Override public void tick() { if (!Terminal.activa()) { onClose(); return; } if (nombre != null) { nombre.tick(); borrador = nombre.getValue(); } }

    private boolean senal() { return Terminal.senal && minecraft.player != null && minecraft.level.dimension() == Level.OVERWORLD; }
    private double bx(double px) { return cx + (px - x - w / 2.0) * Pluma.gs() / zoom; }
    private double bz(double py) { return cz + (py - y - h / 2.0) * Pluma.gs() / zoom; }
    private double px(double b) { return x + w / 2.0 + (b - cx) * zoom / Pluma.gs(); }
    private double py(double b) { return y + h / 2.0 + (b - cz) * zoom / Pluma.gs(); }
    private boolean enMapa(double a, double b) { return a >= x && a < x + w && b >= y && b < y + h; }
    private void clic(float tono) { minecraft.getSoundManager().play(SimpleSoundInstance.forUI(SoundEvents.UI_BUTTON_CLICK, tono)); }

    // ---------- dibujo ----------
    @Override public void render(GuiGraphics g, int a, int b, float pt) {
        try { dibuja(g, a, b, pt); } catch (RuntimeException e) { Terminal.falla(e); minecraft.setScreen(null); }
    }

    private void dibuja(GuiGraphics g, int a, int b, float pt) {
        LocalPlayer p = minecraft.player; if (p == null) return; double s = Pluma.gs(); boolean hay = senal();
        if (Math.abs(meta - zoom) > zoom * .002) { double bx = bx(mx), bz = bz(mz); zoom += (meta - zoom) * Math.min(1, minecraft.getDeltaFrameTime() * .55); if (Math.abs(meta - zoom) <= zoom * .002) zoom = meta; cx += bx - bx(mx); cz += bz - bz(mz); }   // el punto bajo el cursor no se mueve
        if (sigue && hay) { cx = p.getX(pt); cz = p.getZ(pt); }
        g.fill(0, 0, width, height, 0xB00A0C08); g.blitNineSliced(Pluma.HOJA, 0, 0, width, height, 14, 48, 48, 0, 0);
        Pluma.terreno(g, Terminal.atlas, cx, cz, zoom, x, y, w, h); int paso = Tinta.cuadro(zoom / s);
        if (Opciones.CUADRICULA.get()) { Pluma.cuadricula(g, cx, cz, zoom, x, y, w, h, paso, 0x46D9D6BE); numeros(g, paso); }
        g.enableScissor(x, y, x + w, y + h); Terminal.Marca sobre = edita == null ? cerca(a, b) : null;
        for (Terminal.Marca m : Terminal.marcas) if (edita == null || m.id() != edita.id()) marca(g, m, m == sobre);
        if (edita != null) marca(g, new Terminal.Marca(edita.id(), icono, color, edita.x(), edita.z(), nombre == null ? "" : nombre.getValue()), true);
        if (hay) Pluma.flecha(g, px(p.getX(pt)), py(p.getZ(pt)), p.getViewYRot(pt), 16); g.disableScissor();
        if (!hay) { var t = Pluma.t("no_signal"); int q = Pluma.ancho(t) + 12; g.fill(x + (w - q) / 2, y + 6, x + (w + q) / 2, y + 20, 0xD010140E); Pluma.texto(g, t, x + (w - q) / 2f + 6, y + 9, Pluma.AMBAR); }
        bordes(g, a, b, hay, paso, s); for (int i = 0; i < NOMBRES.length; i++) boton(g, i, a, b); if (edita != null) panel(g, a, b, pt);
    }

    private void numeros(GuiGraphics g, int paso) {
        double s = Pluma.gs(); g.enableScissor(x, y, x + w, y + h);
        for (long v = (long) Math.ceil(bx(x) / paso) * paso; v < bx(x + w); v += paso) Pluma.sobre(g, Pluma.c("" + v), (float) px(v) + 2, y + 2, 0xD0D9D6BE);
        for (long v = (long) Math.ceil(bz(y + 12) / paso) * paso; v < bz(y + h); v += paso) Pluma.sobre(g, Pluma.c("" + v), x + 2, (float) py(v) + 2, 0xD0D9D6BE);
        g.disableScissor();
    }

    private void marca(GuiGraphics g, Terminal.Marca m, boolean viva) {
        double a = px(m.x() + .5), b = py(m.z() + .5); if (!enMapa(Mth.clamp(a, x, x + w - 1), Mth.clamp(b, y, y + h - 1)) || a < x - 90 || a > x + w + 90 || b < y - 20 || b > y + h + 20) return;
        Pluma.marca(g, m.icono(), m.color(), a, b); if (m.nombre().isEmpty() || !viva && zoom < .4) return; var t = Pluma.c(m.nombre()); Pluma.placa(g, t, Math.round(a - Pluma.ancho(t) / 2.0), Math.round(b + 9), viva ? 0xFFFFFFFF : Pluma.CLARO);
    }

    private void bordes(GuiGraphics g, int a, int b, boolean hay, int paso, double s) {
        LocalPlayer p = minecraft.player; float ty = BORDE + 2, by = height - BORDE - PIE + 6; float parte = Terminal.pila / (float) Terminal.lleno; int r = x + w;
        Pluma.bateria(g, r - 15, (int) ty, parte); var c = Pluma.c(Math.round(parte * 100) + "%"); Pluma.texto(g, c, r - 19 - Pluma.ancho(c), ty, parte < .1f ? Pluma.ROJO : Pluma.CLARO); int libre = r - 24 - Pluma.ancho(c);
        c = hay ? Pluma.c("X " + p.getBlockX() + "  Z " + p.getBlockZ() + "  Y " + p.getBlockY()) : Pluma.c("X ---  Z ---"); int xc = Math.max(x, libre - Pluma.ancho(c) - 6); Pluma.texto(g, c, xc, ty, Pluma.AMBAR);
        var t = Pluma.t("title"); if (x + Pluma.ancho(t) + 6 < xc) Pluma.texto(g, t, x, ty, Pluma.CLARO);
        // la regla: un cuadro de la cuadrícula
        int l = (int) Math.round(paso * zoom / s); g.fill(r - l, (int) by + 7, r, (int) by + 8, Pluma.CLARO); g.fill(r - l, (int) by + 4, r - l + 1, (int) by + 8, Pluma.CLARO); g.fill(r - 1, (int) by + 4, r, (int) by + 8, Pluma.CLARO); c = Pluma.c(paso + " M"); Pluma.texto(g, c, r - l / 2f - Pluma.ancho(c) / 2f, by - 2, Pluma.CLARO);
        boolean en = enMapa(a, b) && edita == null; c = en ? Pluma.c("X " + Mth.floor(bx(a)) + "  Z " + Mth.floor(bz(b))) : Pluma.c(""); Pluma.texto(g, c, x, by, Pluma.CLARO); int q = x + (en ? Pluma.ancho(c) + 12 : 0); t = Pluma.t("hint"); if (q + Pluma.ancho(t) < r - l - 8) Pluma.texto(g, t, q, by, Pluma.TENUE);
    }

    private int botonY(int i) { int n = NOMBRES.length, e = Math.min(BOTON + 3, h / n); return y + i * e + (i >= n - 2 ? h - n * e : 0); }   // apagar y cerrar, abajo de todo
    private int botonEn(double a, double b) { int bx = x + w + 4; for (int i = 0; i < NOMBRES.length; i++) if (a >= bx && a < bx + BOTON && b >= botonY(i) && b < botonY(i) + BOTON) return i; return -1; }
    private void boton(GuiGraphics g, int i, int a, int b) {
        int bx = x + w + 4, by = botonY(i); boolean s = botonEn(a, b) == i, u = i == 0 && sigue && senal() || i == 4 && Opciones.CUADRICULA.get(); Pluma.pieza(g, bx, by, 144 + (u ? 36 : s ? 18 : 0), 0, BOTON, BOTON); Pluma.pieza(g, bx + 3, by + 3, i * 12, 80, 12, 12);
        if (!s) return; String k = NOMBRES[i]; var t = i == 5 ? Pluma.t(k, Terminal.RADIOS[Math.floorMod(Opciones.RADIO.get(), 3)] * 2) : Pluma.t(k); int q = Pluma.ancho(t); g.fill(bx - q - 10, by + 3, bx - 2, by + 15, 0xF010140E); g.fill(bx - 3, by + 3, bx - 2, by + 15, Pluma.AMBAR); Pluma.texto(g, t, bx - q - 6, by + 6, Pluma.CLARO);
    }

    // ---------- la ficha de una marca ----------
    private int fx() { return Mth.clamp((int) px(edita.x()) + 12, x + 2, Math.max(x + 2, x + w - PW - 2)); }
    private int fy() { return Mth.clamp((int) py(edita.z()) - PH / 2, y + 2, Math.max(y + 2, y + h - PH - 2)); }
    private void ficha(Terminal.Marca m) { edita = m; icono = m.icono(); color = m.color(); borrador = m.nombre(); sigue = false; caja(); clic(1.2f); }
    private void caja() { nombre = new EditBox(font, 0, 0, PW - 20, 10, Component.empty()); nombre.setBordered(false); nombre.setMaxLength(Terminal.LARGO); nombre.setTextColor(0xE9E6D6); nombre.setFilter(t -> t.indexOf('\u00a7') < 0); nombre.setValue(borrador); nombre.setFocused(true); }
    private void cierra() { edita = null; nombre = null; }
    private void guarda() { if (edita == null) return; Terminal.manda(edita.id() < 0 ? "pon" : "cambia", new Terminal.Marca(edita.id(), icono, color, edita.x(), edita.z(), nombre.getValue().trim())); cierra(); clic(1.5f); }

    private void panel(GuiGraphics g, int a, int b, float pt) {
        int fx = fx(), fy = fy(); g.pose().pushPose(); g.pose().translate(0, 0, 50); g.blitNineSliced(Pluma.HOJA, fx, fy, PW, PH, 6, 48, 48, 96, 0);
        Pluma.texto(g, Pluma.t(edita.id() < 0 ? "mark.new" : "mark.edit"), fx + 8, fy + 7, Pluma.AMBAR); var c = Pluma.c(edita.x() + " " + edita.z()); Pluma.texto(g, c, fx + PW - 8 - Pluma.ancho(c), fy + 7, Pluma.TENUE);
        g.fill(fx + 7, fy + 18, fx + PW - 7, fy + 32, 0xFF0B0D09); g.fill(fx + 7, fy + 31, fx + PW - 7, fy + 32, Pluma.TENUE); nombre.setPosition(fx + 10, fy + 21); nombre.render(g, a, b, pt); if (nombre.getValue().isEmpty()) Pluma.texto(g, Pluma.t("mark.name"), fx + 13, fy + 21, 0xFF66684F);
        for (int i = 0; i < Pluma.ICONOS; i++) { int q = fx + 7 + i * 18; Pluma.pieza(g, q, fy + 36, 144 + (i == icono ? 36 : en(a, b, q, fy + 36, 17, 18) ? 18 : 0), 0, 17, 18); Pluma.marca(g, i, color, q + 9, fy + 45); }
        for (int i = 0; i < Pluma.COLORES.length; i++) { int q = fx + 7 + i * 29; g.fill(q, fy + 59, q + 26, fy + 69, i == color ? 0xFFFFFFFF : 0xFF0B0D09); g.fill(q + 1, fy + 60, q + 25, fy + 68, 0xFF000000 | Pluma.COLORES[i]); }
        String[] k = {"mark.save", edita.id() < 0 ? "mark.cancel" : "mark.delete"}; for (int i = 0; i < 2; i++) { int q = fx + 7 + i * 73; g.blitNineSliced(Pluma.HOJA, q, fy + 77, 69, 18, 4, 18, 18, en(a, b, q, fy + 77, 69, 18) ? 162 : 144, 0); var t = Pluma.t(k[i]); Pluma.texto(g, t, q + (69 - Pluma.ancho(t)) / 2f, fy + 82, i == 1 && edita.id() >= 0 ? Pluma.ROJO : Pluma.CLARO); }
        g.pose().popPose();
    }
    private static boolean en(double a, double b, int x, int y, int w, int h) { return a >= x && a < x + w && b >= y && b < y + h; }

    private void enFicha(double a, double b, int que) {
        int fx = fx(), fy = fy(); if (!en(a, b, fx, fy, PW, PH)) { cierra(); return; }   // un clic afuera la cierra sin guardar
        for (int i = 0; i < Pluma.ICONOS; i++) if (en(a, b, fx + 7 + i * 18, fy + 36, 17, 18)) { icono = i; clic(1.3f); return; }
        for (int i = 0; i < Pluma.COLORES.length; i++) if (en(a, b, fx + 7 + i * 29, fy + 59, 26, 10)) { color = i; clic(1.3f); return; }
        if (en(a, b, fx + 7, fy + 77, 69, 18)) { guarda(); return; } if (en(a, b, fx + 80, fy + 77, 69, 18)) { if (edita.id() >= 0) Terminal.manda("borra", edita); cierra(); clic(.8f); return; }
        nombre.mouseClicked(a, b, que);
    }

    // ---------- mano y teclado ----------
    private Terminal.Marca cerca(double a, double b) { Terminal.Marca r = null; double d = 8; if (enMapa(a, b)) for (Terminal.Marca m : Terminal.marcas) { double q = Math.hypot(px(m.x() + .5) - a, py(m.z() + .5) - b); if (q < d) { d = q; r = m; } } return r; }
    private void acerca(double f, double a, double b) { meta = Mth.clamp(meta * f, MIN, MAX); mx = a; mz = b; if (sigue) { mx = x + w / 2.0; mz = y + h / 2.0; } }
    private void nueva(int bx, int bz) { if (Terminal.marcas.size() >= Terminal.MAX) { minecraft.gui.setOverlayMessage(Component.translatable("apocalypse.tac.full"), false); clic(.6f); return; } ficha(new Terminal.Marca(-1, 0, 1, bx, bz, "")); }

    private void toca(int i) {
        clic(1); switch (i) {
            case 0 -> { sigue = true; if (!senal()) { sigue = false; List<Terminal.Marca> l = Terminal.marcas; if (!l.isEmpty()) { cx = l.get(0).x(); cz = l.get(0).z(); } } }
            case 1 -> acerca(1.6, x + w / 2.0, y + h / 2.0); case 2 -> acerca(1 / 1.6, x + w / 2.0, y + h / 2.0);
            case 3 -> { if (senal()) nueva(minecraft.player.getBlockX(), minecraft.player.getBlockZ()); }
            case 4 -> { Opciones.CUADRICULA.set(!Opciones.CUADRICULA.get()); Opciones.CUADRICULA.save(); }
            case 5 -> { Opciones.RADIO.set(Math.floorMod(Opciones.RADIO.get() + 1, 3)); Opciones.RADIO.save(); }
            case 6 -> { Terminal.manda("apaga", null); onClose(); } default -> onClose();
        }
    }

    @Override public boolean mouseClicked(double a, double b, int que) {
        if (edita != null) { enFicha(a, b, que); return true; } int i = botonEn(a, b); if (i >= 0) { if (que == 0) toca(i); return true; } if (!enMapa(a, b)) return true;
        Terminal.Marca m = cerca(a, b); if (que == 1) { if (m != null) ficha(m); else nueva(Mth.floor(bx(a)), Mth.floor(bz(b))); return true; }
        if (que == 0) { arrastra = true; movio = false; } return true;
    }
    @Override public boolean mouseDragged(double a, double b, int que, double dx, double dy) { if (!arrastra || edita != null) return false; if (dx != 0 || dy != 0) { movio = true; sigue = false; cx -= dx * Pluma.gs() / zoom; cz -= dy * Pluma.gs() / zoom; } return true; }
    @Override public boolean mouseReleased(double a, double b, int que) { boolean toque = arrastra && !movio && que == 0; arrastra = false; if (toque && edita == null) { Terminal.Marca m = cerca(a, b); if (m != null) ficha(m); } return true; }
    @Override public boolean mouseScrolled(double a, double b, double d) { if (edita == null) acerca(d > 0 ? 1.3 : 1 / 1.3, a, b); return true; }

    @Override public boolean keyPressed(int k, int s, int m) {
        if (edita != null) { if (k == GLFW.GLFW_KEY_ESCAPE) cierra(); else if (k == GLFW.GLFW_KEY_ENTER || k == GLFW.GLFW_KEY_KP_ENTER) guarda(); else nombre.keyPressed(k, s, m); return true; }   // mientras se escribe, la tecla del mapa es una letra
        if (k == GLFW.GLFW_KEY_ESCAPE || k == tecla) { onClose(); return true; }
        double q = 60 * Pluma.gs() / zoom; switch (k) {
            case GLFW.GLFW_KEY_W, GLFW.GLFW_KEY_UP -> { sigue = false; cz -= q; } case GLFW.GLFW_KEY_S, GLFW.GLFW_KEY_DOWN -> { sigue = false; cz += q; } case GLFW.GLFW_KEY_A, GLFW.GLFW_KEY_LEFT -> { sigue = false; cx -= q; } case GLFW.GLFW_KEY_D, GLFW.GLFW_KEY_RIGHT -> { sigue = false; cx += q; }
            case GLFW.GLFW_KEY_EQUAL, GLFW.GLFW_KEY_KP_ADD -> toca(1); case GLFW.GLFW_KEY_MINUS, GLFW.GLFW_KEY_KP_SUBTRACT -> toca(2); case GLFW.GLFW_KEY_SPACE -> toca(0); default -> {}
        }
        return true;
    }
    @Override public boolean charTyped(char c, int m) { return nombre != null && nombre.charTyped(c, m); }

}
