package apocalypse.infectados.cliente;

import apocalypse.infectados.Datos;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import java.lang.invoke.MethodHandle;
import java.lang.invoke.MethodHandles;
import java.lang.invoke.MethodType;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.EntityModel;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.geom.ModelLayers;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.item.ItemStack;

/**
 * La mochila verdadera que lleva el mob en el lugar del pecho, con su color y su nivel. No se copia ni un dibujo: se le pide a Sophisticated Backpacks
 * que la dibuje, con el mismo metodo publico que usa para el jugador. Si el mod no esta o cambio, no se dibuja y nada mas.
 * Hace falta tambien fuera de la muerte: ese mod le pone mochila a uno de cada cien zombis y el jugador tiene que verla.
 */
final class Mochila {
    private static final float PIEL = -2 * .9375f / 16;
    private static MethodHandle pinta; private static Class<?> clase; private static HumanoidModel<?> modelo;

    static {
        try {
            clase = Class.forName("net.p3pp3rf1y.sophisticatedbackpacks.backpack.BackpackItem");
            pinta = MethodHandles.publicLookup().findStatic(Class.forName("net.p3pp3rf1y.sophisticatedbackpacks.client.render.BackpackLayerRenderer"), "renderBackpack", MethodType.methodType(void.class, EntityModel.class, LivingEntity.class, PoseStack.class, MultiBufferSource.class, int.class, ItemStack.class, boolean.class));
        } catch (ReflectiveOperationException | LinkageError x) { pinta = null; }
    }

    private Mochila() {}

    static boolean lleva(LivingEntity e) { return pinta != null && clase.isInstance(e.getItemBySlot(EquipmentSlot.CHEST).getItem()); }

    /** ps: ya con el giro y la escala del mob. m: matrices de los huesos sin la camara. */
    static void dibuja(LivingEntity e, Datos.Persona q, float[] m, int espejo, PoseStack ps, MultiBufferSource b, int luz) {
        if (modelo == null) modelo = new HumanoidModel<>(Minecraft.getInstance().getEntityModels().bakeLayer(ModelLayers.ZOMBIE));
        ps.pushPose();
        try {
            RenderInfectado.hueso(ps, m, Datos.h("chest")); ps.scale(espejo * .9375f, .9375f, .9375f); ps.translate(0, 0, (q.espalda() - PIEL) / .9375f);   // apoyada en el abrigo, no metida adentro
            ps.mulPose(Axis.XP.rotationDegrees(180)); ps.translate(0, -1.501f, 0); pinta.invoke((EntityModel<?>) modelo, e, ps, b, luz, e.getItemBySlot(EquipmentSlot.CHEST), false);
        } catch (Throwable x) { pinta = null; com.mojang.logging.LogUtils.getLogger().warn("infectados: no pude dibujar la mochila", x); }
        ps.popPose();
    }
}
