package apocalypse.infectados;

import java.util.function.Supplier;
import net.minecraft.network.FriendlyByteBuf;
import net.minecraft.resources.ResourceLocation;
import net.minecraftforge.api.distmarker.Dist;
import net.minecraftforge.fml.DistExecutor;
import net.minecraftforge.network.NetworkEvent;
import net.minecraftforge.network.NetworkRegistry;
import net.minecraftforge.network.simple.SimpleChannel;

/** Dos avisos del servidor: golpe en una zona y miembro perdido. Se puede entrar sin el mod en cualquiera de los dos lados. */
public final class Red {
    private static final String V = "2";
    public static final SimpleChannel CANAL = NetworkRegistry.newSimpleChannel(new ResourceLocation(Infectados.ID, "red"), () -> V, NetworkRegistry.acceptMissingOr(V), NetworkRegistry.acceptMissingOr(V));

    public record Golpe(int id, int zona, float dx, float dz) {}
    public record Viste(int id, int persona) {}
    public record Corte(int id, int falta, int pieza, float dx, float dy, float dz) {}

    static void registra() {
        CANAL.registerMessage(0, Golpe.class, (m, b) -> { b.writeVarInt(m.id); b.writeByte(m.zona); b.writeFloat(m.dx); b.writeFloat(m.dz); }, b -> new Golpe(b.readVarInt(), b.readByte(), b.readFloat(), b.readFloat()), (m, c) -> cliente(c, () -> () -> apocalypse.infectados.cliente.Cliente.golpe(m)));
        CANAL.registerMessage(1, Corte.class, (m, b) -> { b.writeVarInt(m.id); b.writeShort(m.falta); b.writeByte(m.pieza); b.writeFloat(m.dx); b.writeFloat(m.dy); b.writeFloat(m.dz); }, b -> new Corte(b.readVarInt(), b.readShort(), b.readByte(), b.readFloat(), b.readFloat(), b.readFloat()), (m, c) -> cliente(c, () -> () -> apocalypse.infectados.cliente.Cliente.corte(m)));
    }

    // el tercero va aparte para que el orden de los anteriores no cambie
    static void registraViste() { CANAL.registerMessage(2, Viste.class, (m, b) -> { b.writeVarInt(m.id); b.writeVarInt(m.persona); }, b -> new Viste(b.readVarInt(), b.readVarInt()), (m, c) -> cliente(c, () -> () -> apocalypse.infectados.cliente.Cliente.viste(m))); }

    private static void cliente(Supplier<NetworkEvent.Context> c, Supplier<net.minecraftforge.fml.DistExecutor.SafeRunnable> r) { c.get().enqueueWork(() -> DistExecutor.unsafeRunWhenOn(Dist.CLIENT, () -> r.get()::run)); c.get().setPacketHandled(true); }
}
