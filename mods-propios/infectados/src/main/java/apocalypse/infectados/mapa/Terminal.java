package apocalypse.infectados.mapa;

import apocalypse.infectados.cliente.Opciones;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mojang.blaze3d.systems.RenderSystem;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.List;
import net.minecraft.client.Minecraft;
import net.minecraft.client.gui.GuiGraphics;
import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.client.player.LocalPlayer;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.effect.MobEffect;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.storage.LevelResource;
import net.minecraftforge.client.event.ClientPlayerNetworkEvent;
import net.minecraftforge.client.event.RegisterGuiOverlaysEvent;
import net.minecraftforge.client.event.RenderGuiOverlayEvent;
import net.minecraftforge.client.gui.overlay.ForgeGui;
import net.minecraftforge.client.gui.overlay.VanillaGuiOverlay;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.level.ChunkEvent;
import net.minecraftforge.eventbus.api.EventPriority;
import net.minecraftforge.fml.event.lifecycle.FMLLoadCompleteEvent;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.ForgeRegistries;
import org.slf4j.Logger;

/**
 * La terminal táctica, lado del jugador. El servidor (kubejs/server_scripts/mapa_tatico.js) dice si hay una encendida, cuánta pila le queda y qué marcas
 * tiene cada uno; acá se dibuja. Las marcas salen solo en estos dos mapas: nada de esto dibuja en el mundo, ni muestra criaturas, jugadores o cuevas.
 */
public final class Terminal {
    private static final Logger LOG = com.mojang.logging.LogUtils.getLogger();
    public record Marca(int id, int icono, int color, int x, int z, String nombre) {}
    static final int[] RADIOS = {64, 128, 256}; static final int LARGO = 24, MAX = 64;

    static boolean on, senal; static int pila, lleno = 1; static List<Marca> marcas = List.of(); static Atlas atlas; private static String mundo = "";
    private static final ArrayDeque<String> SALE = new ArrayDeque<>(); private static final Lector LECTOR = new Lector(); private static boolean corrido, fallo; private static MobEffect sinXaero; private static MobEffectInstance tapa;

    private Terminal() {}

    public static void inicia() {
        FMLJavaModLoadingContext.get().getModEventBus().addListener(Terminal::listo);
        FMLJavaModLoadingContext.get().getModEventBus().addListener((RegisterGuiOverlaysEvent e) -> e.registerAbove(VanillaGuiOverlay.POTION_ICONS.id(), "terminal", Terminal::minimapa));
        MinecraftForge.EVENT_BUS.addListener(Terminal::tic); MinecraftForge.EVENT_BUS.addListener(EventPriority.LOWEST, Terminal::antes); MinecraftForge.EVENT_BUS.addListener(EventPriority.HIGHEST, Terminal::despues);
        MinecraftForge.EVENT_BUS.addListener((ChunkEvent.Load e) -> { if (e.getLevel() instanceof ClientLevel l && l.dimension() == Level.OVERWORLD) { int x = e.getChunk().getPos().x, z = e.getChunk().getPos().z; Minecraft.getInstance().execute(() -> LECTOR.pide(x, z)); } });
        MinecraftForge.EVENT_BUS.addListener((ClientPlayerNetworkEvent.LoggingOut e) -> olvida()); MinecraftForge.EVENT_BUS.addListener((ClientPlayerNetworkEvent.LoggingIn e) -> olvida());
    }

    // ---------- con los scripts ----------
    /** lo que manda el servidor. Cada dato es optativo: el estado viaja seguido y las marcas solo cuando cambian */
    public static void recibe(String j) {
        try {
            JsonObject o = JsonParser.parseString(j).getAsJsonObject();
            if (o.has("mundo")) mundo(o.get("mundo").getAsString());
            if (o.has("on")) { on = o.get("on").getAsBoolean(); senal = o.get("senal").getAsBoolean(); pila = (int) o.get("pila").getAsDouble(); lleno = Math.max(1, (int) o.get("lleno").getAsDouble()); }
            if (o.has("marcas")) { List<Marca> l = new ArrayList<>(); for (JsonElement e : o.getAsJsonArray("marcas")) { JsonObject m = e.getAsJsonObject(); l.add(new Marca(n(m, "i"), Math.floorMod(n(m, "s"), Pluma.ICONOS), Math.floorMod(n(m, "c"), Pluma.COLORES.length), n(m, "x"), n(m, "z"), m.get("t").getAsString())); } marcas = List.copyOf(l); }
        } catch (RuntimeException e) { LOG.warn("Tactical map: {}", e.toString()); }
    }
    private static int n(JsonObject o, String k) { return (int) o.get(k).getAsDouble(); }

    /** lo próximo que hay que mandar al servidor, o null */
    public static String sale() { return SALE.poll(); }
    static void manda(String op, Marca m) { JsonObject o = new JsonObject(); o.addProperty("op", op); if (m != null) { o.addProperty("i", m.id); o.addProperty("s", m.icono); o.addProperty("c", m.color); o.addProperty("x", m.x); o.addProperty("z", m.z); o.addProperty("t", m.nombre); } SALE.add(o.toString()); }

    /** hay una terminal encendida y con pila: manda ella sobre la tecla del mapa */
    public static boolean activa() { return on && pila > 0 && !fallo; }
    public static void abre(int tecla) { Minecraft mc = Minecraft.getInstance(); if (activa() && mc.player != null) mc.setScreen(new Pantalla(tecla)); }

    /** para las pruebas dentro del juego */
    public static String mide() { return "{\"on\":" + on + ",\"senal\":" + senal + ",\"pila\":" + pila + ",\"marcas\":" + marcas.size() + ",\"regiones\":" + (atlas == null ? -1 : atlas.cuantas()) + ",\"chunks\":" + LECTOR.leidos + ",\"ms\":" + LECTOR.gastado / 1_000_000 + ",\"fallo\":" + fallo + "}"; }

    // ---------- el terreno ----------
    private static void mundo(String id) {
        if (!id.matches("[a-z0-9]{6,40}") || id.equals(mundo) && atlas != null) return; Minecraft mc = Minecraft.getInstance(); if (atlas != null) atlas.cierra(); mundo = id;
        // jugando solo queda dentro del mundo y viaja con él; en un servidor, en la carpeta del juego
        Path d = mc.getSingleplayerServer() != null ? mc.getSingleplayerServer().getWorldPath(LevelResource.ROOT).resolve("tactical_map") : mc.gameDirectory.toPath().resolve("tactical_map").resolve(id); atlas = new Atlas(d.resolve(mc.getUser().getProfileId().toString()).normalize());
    }

    private static void olvida() { on = senal = false; pila = 0; marcas = List.of(); SALE.clear(); mundo = ""; if (atlas != null) { atlas.cierra(); atlas = null; } }

    private static void tic(TickEvent.ClientTickEvent e) {
        Minecraft mc = Minecraft.getInstance(); if (e.phase != TickEvent.Phase.END) return; if (mc.player != null) otro(mc.player); if (atlas == null || mc.level == null || mc.player == null || fallo) return;
        try { atlas.tic(); if (mc.level.dimension() == Level.OVERWORLD && !mc.isPaused()) LECTOR.tic(mc.level, atlas, mc.player.chunkPosition().x, mc.player.chunkPosition().z); } catch (RuntimeException x) { falla(x); }
    }

    /** al arrancar: conectado a un servidor sin Xaero, Forge ya sacó sus efectos del registro. Pedir el nombre lo deja guardado, y así el inventario lo reconoce y no lo lista */
    private static void listo(FMLLoadCompleteEvent e) {
        ResourceLocation id = new ResourceLocation("xaerominimap", "no_minimap"); if (ForgeRegistries.MOB_EFFECTS.containsKey(id)) { sinXaero = ForgeRegistries.MOB_EFFECTS.getValue(id); sinXaero.getDescriptionId(); }
    }

    /**
     * Quien conserva el minimapa de Xaero (mundos viejos, servidores) no ve dos a la vez: mientras la terminal está encendida se lo tapa con el efecto que
     * Xaero trae para eso, puesto solo en este juego. El servidor no se entera, y al apagarla vuelve. Si el servidor puso el suyo, antes o después, ese no se toca.
     */
    private static void otro(LocalPlayer p) {
        if (sinXaero == null) return; if (activa()) { if (!p.hasEffect(sinXaero)) p.forceAddEffect(tapa = new MobEffectInstance(sinXaero, MobEffectInstance.INFINITE_DURATION, 0, true, false, false), null); }
        else if (tapa != null) { if (p.getEffect(sinXaero) == tapa) p.removeEffectNoUpdate(sinXaero); tapa = null; }
    }

    /** un error acá no puede cerrar el juego: el mapa se apaga y queda escrito una sola vez */
    static void falla(RuntimeException x) { if (!fallo) LOG.error("Tactical map", x); fallo = true; }

    // ---------- el minimapa ----------
    static int lado(int alto) { return Math.max(60, Math.min(150, Math.round(alto * .25f))); }
    private static boolean seVe() { Minecraft mc = Minecraft.getInstance(); return activa() && mc.player != null && mc.player.isAlive() && !mc.options.hideGui && !mc.options.renderDebug && !(mc.screen instanceof Pantalla); }

    // los íconos de efectos viven en la misma esquina: se corren a la izquierda mientras hay minimapa
    private static void antes(RenderGuiOverlayEvent.Pre e) {
        if (corrido) { corrido = false; e.getGuiGraphics().pose().popPose(); }
        if (e.getOverlay().id().equals(VanillaGuiOverlay.POTION_ICONS.id()) && seVe()) { corrido = true; e.getGuiGraphics().pose().pushPose(); e.getGuiGraphics().pose().translate(-(lado(e.getWindow().getGuiScaledHeight()) + 14), 0, 0); }
    }
    private static void despues(RenderGuiOverlayEvent.Post e) { if (corrido && e.getOverlay().id().equals(VanillaGuiOverlay.POTION_ICONS.id())) { corrido = false; e.getGuiGraphics().pose().popPose(); } }

    private static void minimapa(ForgeGui gui, GuiGraphics g, float pt, int W, int H) { if (seVe()) try { dibuja(g, pt, W, H); } catch (RuntimeException x) { falla(x); } }

    private static void dibuja(GuiGraphics g, float pt, int W, int H) {
        LocalPlayer p = Minecraft.getInstance().player; int l = lado(H), x = W - l - 8, y = 8; boolean aca = senal && p.level().dimension() == Level.OVERWORLD;
        double s = Pluma.gs(), px = p.getX(pt), pz = p.getZ(pt), e = l * s / (2.0 * RADIOS[Math.floorMod(Opciones.RADIO.get(), RADIOS.length)]);
        RenderSystem.enableBlend(); g.blitNineSliced(Pluma.HOJA, x - 5, y - 5, l + 10, l + 21, 8, 48, 48, 48, 0);
        if (aca) {
            Pluma.terreno(g, atlas, px, pz, e, x, y, l, l); if (Opciones.CUADRICULA.get()) Pluma.cuadricula(g, px, pz, e, x, y, l, l, Tinta.cuadro(e / s), 0x38D9D6BE);
            double m = l / 2.0 - 6;
            for (Marca q : marcas) { double dx = (q.x + .5 - px) * e / s, dz = (q.z + .5 - pz) * e / s, f = Math.max(Math.abs(dx), Math.abs(dz)) / m; if (f > 1) { dx /= f; dz /= f; } Pluma.marca(g, q.icono, q.color, x + l / 2.0 + dx, y + l / 2.0 + dz); }   // las que quedan afuera se arriman al borde
            Pluma.flecha(g, x + l / 2.0, y + l / 2.0, p.getViewYRot(pt), 12);
            Pluma.sobre(g, Pluma.c("N"), x + l / 2f - 2, y + 2, Pluma.CLARO);
        } else { g.fill(x, y, x + l, y + l, Pluma.FONDO); nieve(g, x, y, l, l); var t = Pluma.t("no_signal"); Pluma.sobre(g, t, x + (l - Pluma.ancho(t)) / 2f, y + l / 2f - 4, Pluma.AMBAR); }
        float parte = pila / (float) lleno; var c = Pluma.c(aca ? p.getBlockX() + " " + p.getBlockZ() : "--- ---"); int ay = y + l + 4;
        boolean baja = parte < .1f; if (!baja || System.currentTimeMillis() % 1000 < 650) Pluma.bateria(g, x + l - 15, ay, parte); Pluma.texto(g, c, x, ay, Pluma.CLARO);
    }

    /** estática de una pantalla sin señal: barata y quieta por momentos */
    static void nieve(GuiGraphics g, int x, int y, int w, int h) { java.util.Random r = new java.util.Random(System.currentTimeMillis() / 120); for (int i = 0; i < w * h / 60; i++) { int a = x + r.nextInt(w), b = y + r.nextInt(h); g.fill(a, b, Math.min(x + w, a + 1 + r.nextInt(3)), b + 1, 0x409A9A80); } }
}
