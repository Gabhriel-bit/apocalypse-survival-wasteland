package apocalypse.infectados;

import java.util.Map;
import java.util.UUID;
import java.util.WeakHashMap;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityDimensions;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.ai.attributes.Attribute;
import net.minecraft.world.entity.ai.attributes.AttributeInstance;
import net.minecraft.world.entity.ai.attributes.AttributeModifier;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.phys.Vec3;
import net.minecraft.tags.DamageTypeTags;
import net.minecraftforge.event.entity.EntityEvent;
import net.minecraftforge.event.entity.EntityJoinLevelEvent;
import net.minecraftforge.event.entity.living.LivingDamageEvent;
import net.minecraftforge.event.entity.player.PlayerEvent;
import net.minecraftforge.eventbus.api.EventPriority;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.network.PacketDistributor;

/** Reglas del servidor: daño por zona, miembros que se pierden y sus consecuencias. Se guarda en el propio zombi. */
public final class Miembros {
    public static final String FALTA = "infectados_falta";
    private static final UUID VEL = UUID.fromString("5b0d7b0e-6d0f-4d0e-9a4b-0c1f7f7a1001"), ATQ = UUID.fromString("5b0d7b0e-6d0f-4d0e-9a4b-0c1f7f7a1002");
    /** Parte de la vida maxima que aguanta cada pieza antes de desprenderse. */
    private static final float[] AGUANTE = {9, Reglas.DE_FABRICA, .32f, .25f, .32f, .25f, .38f, .30f, .38f, .30f};
    private static final Map<LivingEntity, float[]> ACUM = new WeakHashMap<>();
    /** En el cliente: el estado que mando el servidor. */
    public static final Map<Entity, Integer> CLIENTE = new WeakHashMap<>();

    /** Altura de los ojos. TaCZ cuenta como tiro a la cabeza 25 cm para arriba y para abajo de ellos, y este cuerpo va encorvado: con la de fabrica (1,74) apuntar a la cara no contaba. */
    static final float DE_PIE = 1.74f, OJOS = 1.5f;

    public static boolean aplica(Entity e) { return e instanceof Zombie && e.getType() == net.minecraft.world.entity.EntityType.ZOMBIE; }   // por tipo: algun mod puede cambiar la clase

    public static int falta(Entity e) { if (e.level() != null && e.level().isClientSide) return CLIENTE.getOrDefault(e, 0); CompoundTag t = e.getPersistentData(); return t.getInt(FALTA); }

    @SubscribeEvent(priority = EventPriority.LOW)
    public void dano(LivingDamageEvent ev) {
        LivingEntity e = ev.getEntity(); if (e.level().isClientSide || !Tipos.dibuja(e) || e.isBaby() || ev.getAmount() <= 0) return; boolean comun = aplica(e) && Reglas.partes(); int falta = falta(e);
        if (ev.getSource().is(DamageTypeTags.IS_EXPLOSION)) { if (comun && ev.getAmount() > e.getMaxHealth() * .4f) { Vec3 o = ev.getSource().getSourcePosition(), d = o == null ? Vec3.ZERO : e.position().subtract(o).normalize(); for (int k = 0; k < 2; k++) corta(e, 2 + e.getRandom().nextInt(8), d.add(0, .5, 0)); } return; }
        Entity dir = ev.getSource().getDirectEntity(); if (dir == null) return; Vec3 o, d;
        if (dir instanceof LivingEntity l) { o = l.getEyePosition(); d = l.getLookAngle(); } else { d = dir.getDeltaMovement(); if (d.lengthSqr() < 1e-6) return; o = dir.position().subtract(d); }
        int toca = Zonas.busca(Datos.personas[Quien.persona(e)], Quien.espejo(Quien.semilla(e.getUUID())), e.position(), e.yBodyRot + Tipos.encara(net.minecraft.util.Mth.wrapDegrees(e.yHeadRot - e.yBodyRot), e instanceof net.minecraft.world.entity.Mob mo && mo.isAggressive() && !Tipos.rastrero(Tipos.de(e)), (float) e.getDeltaMovement().horizontalDistance() * 20), Quien.escala(e), falta, o, d); if (toca < 0) return; int z = comun ? suma(ACUM.computeIfAbsent(e, x -> new float[Datos.PIEZAS]), toca, ev.getAmount(), e.getMaxHealth(), falta, Reglas.cabeza()) : -1;   // los especiales solo reaccionan: sus reglas son las de su mod
        Red.CANAL.send(PacketDistributor.TRACKING_ENTITY.with(() -> e), new Red.Golpe(e.getId(), toca, (float) d.x, (float) d.z));
        if (z > 0) { Vec3 n = d.normalize(); if (z == Datos.CABEZA) { corta(e, z, n); ev.setAmount(Math.max(ev.getAmount(), e.getHealth() + e.getAbsorptionAmount() + 1)); } else corta(e, z, n); }
    }

    /** Suma el golpe a la pieza y la mitad a la de al lado del mismo miembro, porque las balas se reparten. Devuelve la que se desprende, o -1. */
    static int suma(float[] a, int z, float dano, float vida, int falta) { return suma(a, z, dano, vida, falta, Reglas.DE_FABRICA); }
    static int suma(float[] a, int z, float dano, float vida, int falta, float cabeza) {
        if (z <= 0) return -1; a[z] += dano; int otra = z == Datos.CABEZA ? -1 : z % 2 == 0 ? z + 1 : z - 1; if (otra > 0 && !Datos.falta(falta, otra)) a[otra] += dano * .5f;
        return a[z] >= Math.max(4, vida * (z == Datos.CABEZA ? cabeza : AGUANTE[z])) ? z : -1;
    }

    /** Quita una pieza, avisa a los que lo ven y aplica las consecuencias. */
    public static boolean corta(LivingEntity e, int z, Vec3 d) {
        int f = falta(e); if (!Reglas.partes() || z <= 0 || z >= Datos.PIEZAS || Datos.falta(f, z)) return false; f |= 1 << z; e.getPersistentData().putInt(FALTA, f); consecuencias(e, f);
        Red.CANAL.send(PacketDistributor.TRACKING_ENTITY.with(() -> e), new Red.Corte(e.getId(), f, z, (float) d.x, (float) d.y, (float) d.z)); return true;
    }

    private static void consecuencias(LivingEntity e, int f) {
        boolean suelo = Datos.sinPierna(f); int brazos = (Datos.falta(f, Datos.ANTE_I) ? 1 : 0) + (Datos.falta(f, Datos.ANTE_D) ? 1 : 0);
        modifica(e, Attributes.MOVEMENT_SPEED, VEL, suelo ? (Datos.falta(f, Datos.PANT_I) && Datos.falta(f, Datos.PANT_D) ? -.62 : -.5) : 0); modifica(e, Attributes.ATTACK_DAMAGE, ATQ, brazos == 0 ? 0 : brazos == 1 ? -.35 : -.6); e.refreshDimensions();
    }

    private static void modifica(LivingEntity e, Attribute a, UUID id, double v) { AttributeInstance i = e.getAttribute(a); if (i == null) return; i.removeModifier(id); if (v != 0) i.addTransientModifier(new AttributeModifier(id, "infectados", v, AttributeModifier.Operation.MULTIPLY_TOTAL)); }

    @SubscribeEvent
    public void entra(EntityJoinLevelEvent ev) { if (Tipos.de(ev.getEntity()) == Tipos.cero()) ev.getEntity().refreshDimensions();   // recien aca tiene su nombre
        if (!ev.loadedFromDisk() && ev.getLevel() instanceof net.minecraft.server.level.ServerLevel w && aplica(ev.getEntity())) Lugares.nace(ev.getEntity(), w); if (!ev.getLevel().isClientSide && aplica(ev.getEntity()) && !Reglas.partes()) ev.getEntity().getPersistentData().remove(FALTA); if (!ev.getLevel().isClientSide && aplica(ev.getEntity()) && falta(ev.getEntity()) != 0) consecuencias((LivingEntity) ev.getEntity(), falta(ev.getEntity())); }

    /** Elige quien es (por el lugar o a mano) y avisa a los que lo ven. */
    public static void viste(Entity e, int persona) { e.getPersistentData().putInt(Quien.GUARDADO, persona); Red.CANAL.send(PacketDistributor.TRACKING_ENTITY.with(() -> e), new Red.Viste(e.getId(), persona)); }

    @SubscribeEvent
    public void ve(PlayerEvent.StartTracking ev) { int f; if (Tipos.dibuja(ev.getTarget()) && ev.getTarget().getPersistentData().contains(Quien.GUARDADO) && ev.getEntity() instanceof ServerPlayer p) Red.CANAL.send(PacketDistributor.PLAYER.with(() -> p), new Red.Viste(ev.getTarget().getId(), Quien.persona(ev.getTarget()))); if (aplica(ev.getTarget()) && (f = falta(ev.getTarget())) != 0 && ev.getEntity() instanceof ServerPlayer p) Red.CANAL.send(PacketDistributor.PLAYER.with(() -> p), new Red.Corte(ev.getTarget().getId(), f, -1, 0, 0, 0)); }

    @SubscribeEvent
    public void tamano(EntityEvent.Size ev) {
        if (!aplica(ev.getEntity())) { ev.setNewEyeHeight(Tipos.ojos(Tipos.de(ev.getEntity()), ev.getNewEyeHeight())); return; } if (Datos.sinPierna(falta(ev.getEntity()))) { ev.setNewSize(EntityDimensions.scalable(.8f, .6f)); ev.setNewEyeHeight(.38f); }
        else if (Math.abs(ev.getNewEyeHeight() - DE_PIE) < .05f) ev.setNewEyeHeight(OJOS);   // los bebes y los que otro mod agranda quedan como estan
    }
}
