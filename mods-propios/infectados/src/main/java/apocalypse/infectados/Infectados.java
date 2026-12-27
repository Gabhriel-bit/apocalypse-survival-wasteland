package apocalypse.infectados;

import com.mojang.brigadier.arguments.IntegerArgumentType;
import net.minecraft.commands.Commands;
import net.minecraft.commands.arguments.EntityArgument;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.LivingEntity;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.common.MinecraftForge;
import net.minecraftforge.event.RegisterCommandsEvent;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.fml.common.Mod;

@Mod(Infectados.ID)
public class Infectados {
    public static final String ID = "infectados";

    public Infectados() {
        net.minecraftforge.fml.ModLoadingContext.get().registerConfig(net.minecraftforge.fml.config.ModConfig.Type.COMMON, Reglas.SPEC); Datos.carga(); Red.registra(); Red.registraViste(); MinecraftForge.EVENT_BUS.register(new Miembros()); MinecraftForge.EVENT_BUS.addListener(Infectados::comandos); MinecraftForge.EVENT_BUS.addListener((net.minecraftforge.event.AddReloadListenerEvent e) -> e.addListener(new Lugares()));
        DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> apocalypse.infectados.cliente.Cliente::inicia);
    }

    /** /infectados corta ENTIDADES PIEZA y /infectados viste ENTIDADES OFICIO: para probar y para mapas. */
    private static void comandos(RegisterCommandsEvent e) {
        e.getDispatcher().register(Commands.literal(ID).requires(s -> s.hasPermission(2)).then(Commands.literal("corta").then(Commands.argument("quien", EntityArgument.entities()).then(Commands.argument("pieza", IntegerArgumentType.integer(1, 9)).executes(c -> {
            int n = 0; for (Entity x : EntityArgument.getEntities(c, "quien")) if (x instanceof LivingEntity l && Miembros.aplica(l) && Miembros.corta(l, IntegerArgumentType.getInteger(c, "pieza"), l.getLookAngle().reverse().add(0, .3, 0))) n++; return n;
        })))).then(Commands.literal("viste").then(Commands.argument("quien", EntityArgument.entities()).then(Commands.argument("oficio", com.mojang.brigadier.arguments.StringArgumentType.word()).executes(c -> {
            int n = 0; String o = com.mojang.brigadier.arguments.StringArgumentType.getString(c, "oficio"); for (Entity x : EntityArgument.getEntities(c, "quien")) if (Tipos.dibuja(x)) { int p = o.matches("\\d+") ? Integer.parseInt(o) : Quien.deOficio(o, x.getUUID().hashCode()); if (p >= 0 && p < Datos.personas.length) { Miembros.viste(x, p); n++; } } return n;
        })))));
    }
}
