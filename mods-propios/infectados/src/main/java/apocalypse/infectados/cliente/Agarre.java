package apocalypse.infectados.cliente;

import apocalypse.infectados.Datos;
import apocalypse.infectados.Pose;
import apocalypse.infectados.Toma;
import java.util.Iterator;
import java.util.Map;
import java.util.WeakHashMap;
import net.minecraft.client.Minecraft;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.monster.Monster;
import net.minecraftforge.event.TickEvent;

/** El agarre visto en este cliente. Lo llama agarre_cliente.js con los avisos del servidor; aca no se decide nada. */
public final class Agarre {
    private record Par(Toma toma, LivingEntity victima) {}
    private static final Map<Entity, Par> TODOS = new WeakHashMap<>();
    private Agarre() {}

    /** Devuelve si este infectado va en espejo: la victima tiene que usar entonces la otra animacion. */
    public static boolean empieza(Entity z, Entity v) { if (!(z instanceof Monster m) || !(v instanceof LivingEntity w)) return false; TODOS.put(z, new Par(new Toma(z.tickCount), w)); return Vida.de(m).espejo < 0; }
    public static void pasa(Entity z, String como) { Par p = TODOS.get(z); if (p != null) p.toma.pasa(como, z.tickCount); }
    /** Sangre en el hombro mordido. Respeta la opcion de sangre del mod. */
    public static void sangra(Entity z, Entity v) { if (!(z instanceof Monster m) || !(v.level() instanceof net.minecraft.client.multiplayer.ClientLevel l)) return; double a = Math.toRadians(((LivingEntity) v).yBodyRot), k = .33 * Vida.de(m).espejo; Cliente.gotas(l, v.position().add(k * Math.cos(a), 1.38, k * Math.sin(a)), new net.minecraft.world.phys.Vec3(-Math.sin(a) * .06, .02, Math.cos(a) * .06), 14); }
    static Toma de(Entity z) { if (TODOS.isEmpty()) return null; Par p = TODOS.get(z); return p == null ? null : p.toma; }
    /** Si el agarrado soy yo y miro con mis ojos, que la cara no se meta en la camara. */
    static void aparta(Entity z, Pose p, Datos.Persona per, float esc, float w, float pt) {
        Par x = TODOS.get(z); Minecraft mc = Minecraft.getInstance(); if (x == null || x.victima != mc.player || mc.getCameraEntity() != mc.player || !mc.options.getCameraType().isFirstPerson()) return;
        double dx = Mth.lerp(pt, x.victima.xo, x.victima.getX()) - Mth.lerp(pt, z.xo, z.getX()), dz = Mth.lerp(pt, x.victima.zo, x.victima.getZ()) - Mth.lerp(pt, z.zo, z.getZ()); Toma.aparta(p, per, (float) (Math.sqrt(dx * dx + dz * dz) - .30) / esc, w);
    }
    static void olvida() { TODOS.clear(); }

    /** Los dos cuerpos, uno frente al otro. */
    static void tick(TickEvent.ClientTickEvent ev) {
        if (ev.phase != TickEvent.Phase.END || TODOS.isEmpty() || Minecraft.getInstance().isPaused()) return;
        for (Iterator<Map.Entry<Entity, Par>> it = TODOS.entrySet().iterator(); it.hasNext(); ) {
            Map.Entry<Entity, Par> x = it.next(); Par p = x.getValue(); if (!(x.getKey() instanceof Monster z) || z.isRemoved() || p.toma.acabo(z.tickCount)) { it.remove(); continue; }
            double dx = p.victima.getX() - z.getX(), dz = p.victima.getZ() - z.getZ(); if (p.victima.isRemoved() || p.toma.peso(z.tickCount) < .5f || z.deathTime > 0 || dx * dx + dz * dz < 1e-4 || dx * dx + dz * dz > 9) continue;
            float a = (float) Math.toDegrees(Math.atan2(-dx, dz)); z.yBodyRot = Mth.rotLerp(.5f, z.yBodyRot, a); z.yHeadRot = Mth.rotLerp(.5f, z.yHeadRot, a); p.victima.yBodyRot = Mth.rotLerp(.5f, p.victima.yBodyRot, a + 180);
        }
    }
}
