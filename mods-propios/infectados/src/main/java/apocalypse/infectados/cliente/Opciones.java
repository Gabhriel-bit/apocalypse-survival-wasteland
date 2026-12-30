package apocalypse.infectados.cliente;

import net.minecraftforge.common.ForgeConfigSpec;

/** config/infectados-client.toml */
public final class Opciones {
    public enum Sangre { OFF, LOW, FULL }
    public enum Detalle { HIGH, MEDIUM, LOW }
    public static final ForgeConfigSpec SPEC; public static final ForgeConfigSpec.EnumValue<Sangre> SANGRE; public static final ForgeConfigSpec.IntValue RESTOS, SEGUNDOS, MANCHAS; public static final ForgeConfigSpec.EnumValue<Detalle> DETALLE; public static final ForgeConfigSpec.BooleanValue BRILLO, ACTIVO, CUADRICULA; public static final ForgeConfigSpec.IntValue RADIO;

    static {
        ForgeConfigSpec.Builder b = new ForgeConfigSpec.Builder();
        ACTIVO = b.comment("false: the original zombies come back").define("enabled", true);
        DETALLE = b.comment("How many infected are drawn in full detail at the same time. LOW: for a modest PC").defineEnum("detail", Detalle.HIGH);
        BRILLO = b.comment("Embers, miner lamp, sparks and the eye glint of some special infected").define("glow", true);
        SANGRE = b.comment("OFF: no drops, stains or limbs on the ground").defineEnum("blood", Sangre.FULL);
        RESTOS = b.comment("Most limbs on the ground at once").defineInRange("maxLimbs", 40, 0, 200); SEGUNDOS = b.comment("Seconds they last").defineInRange("limbSeconds", 30, 1, 600); MANCHAS = b.comment("Most blood stains at once").defineInRange("maxStains", 80, 0, 400); 
        CUADRICULA = b.comment("Tactical Terminal: grid lines on both maps. The big map has a button for it").define("mapGrid", true); RADIO = b.comment("Tactical Terminal: how much ground the minimap shows. 0: 128 blocks, 1: 256, 2: 512").defineInRange("minimapRange", 1, 0, 2); SPEC = b.build();
    }
    private Opciones() {}
}
