package apocalypse.infectados.cliente;

import apocalypse.infectados.Tipos;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.util.IdentityHashMap;
import java.util.Map;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.EntityRenderers;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.monster.Monster;
import net.minecraftforge.client.event.EntityRenderersEvent;
import net.minecraftforge.fml.event.lifecycle.FMLClientSetupEvent;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import net.minecraftforge.registries.ForgeRegistries;

/** Pone este dibujo encima del que registro cada mod, y guarda el suyo. No toca ningun archivo ajeno. */
final class Especiales {
    private static final Map<EntityType<?>, EntityRendererProvider<?>> SUYOS = new IdentityHashMap<>(), MIOS = new IdentityHashMap<>();

    private Especiales() {}

    static void inicia() {
        var bus = FMLJavaModLoadingContext.get().getModEventBus(); bus.addListener((EntityRenderersEvent.RegisterRenderers e) -> { e.registerEntityRenderer(EntityType.ZOMBIE, RenderInfectado.Comun::new); pone(); });
        bus.addListener((FMLClientSetupEvent e) -> e.enqueueWork(Especiales::pone));                 // hay mods que registran el suyo recien aca
    }

    @SuppressWarnings("unchecked")
    static void pone() {
        Map<EntityType<?>, EntityRendererProvider<?>> hoy = registrados(); if (hoy == null) { com.mojang.logging.LogUtils.getLogger().warn("infectados: no encuentro los renders registrados; los especiales quedan como los hizo su mod"); return; }
        for (Tipos.Tipo t : Tipos.todos()) {
            ResourceLocation id = new ResourceLocation(t.id()); if (!ForgeRegistries.ENTITY_TYPES.containsKey(id)) continue; EntityType<?> e = BuiltInRegistries.ENTITY_TYPE.get(id); if (Tipos.de(e) == null) continue; EntityRendererProvider<?> p = hoy.get(e); if (p == null || p == MIOS.get(e)) continue;
            SUYOS.put(e, p); EntityRendererProvider<Monster> m = c -> new RenderInfectado.Especial(c, SUYOS.get(e), .5f * t.escala()); MIOS.put(e, m); EntityRenderers.register((EntityType<Monster>) e, m);
        }
    }

    /** El mapa de Minecraft con los renders. Se busca por lo que contiene, porque su nombre cambia al compilar. */
    @SuppressWarnings("unchecked")
    private static Map<EntityType<?>, EntityRendererProvider<?>> registrados() {
        for (Field f : EntityRenderers.class.getDeclaredFields()) if (Modifier.isStatic(f.getModifiers()) && Map.class.isAssignableFrom(f.getType())) try { f.setAccessible(true); Map<?, ?> m = (Map<?, ?>) f.get(null); if (m.containsKey(EntityType.PIG)) return (Map<EntityType<?>, EntityRendererProvider<?>>) m; } catch (ReflectiveOperationException | RuntimeException x) { return null; }
        return null;
    }
}
