package apocalypse.infectados;

import net.minecraftforge.common.ForgeConfigSpec;

/** config/infectados-common.toml. Manda el del servidor: decide si el infectado comun pierde partes del cuerpo y cuanto aguanta la cabeza. */
public final class Reglas {
    public static final ForgeConfigSpec SPEC; public static final ForgeConfigSpec.BooleanValue PARTES; public static final ForgeConfigSpec.DoubleValue CABEZA;
    static final float DE_FABRICA = .40f;

    static {
        ForgeConfigSpec.Builder b = new ForgeConfigSpec.Builder();
        PARTES = b.comment("Common zombies can lose their head, arms and legs, which kills, weakens or slows them. false: they only flinch where they are hit").define("limbLoss", true);
        CABEZA = b.comment("Damage to the head that takes it off and kills, as a share of max health. 0.4: 40 %. 1 or more: the zombie dies of its wounds first, so head shots give no advantage").defineInRange("headDamage", .4, .05, 10.);
        SPEC = b.build();
    }
    private Reglas() {}
    /** Antes de que el archivo cargue, y en las pruebas sin juego, vale lo de fabrica. */
    static boolean partes() { return !SPEC.isLoaded() || PARTES.get(); }
    static float cabeza() { return SPEC.isLoaded() ? CABEZA.get().floatValue() : DE_FABRICA; }
}
