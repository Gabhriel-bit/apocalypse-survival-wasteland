package apocalypse.infectados.mixin;

import apocalypse.infectados.Escucha;
import net.minecraft.network.Connection;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;

/**
 * Al entrar a un servidor, el juego apaga la lectura de la conexión y la vuelve a prender desde dos hilos distintos. Si se cruzan, la
 * conexión dice que lee pero ya no escucha: el servidor contesta, nadie lo lee, y a los 30 segundos corta. Acá, cada vez que el juego
 * prende la lectura, se pide además una lectura de verdad. Solo en el cliente, que apaga cuando la conexión recién abierta todavía tiene
 * un "prender" en camino.
 *
 * m_129498_ es Connection.setProtocol.
 */
@Mixin(value = Connection.class, remap = false)
abstract class ConexionQueLee {
    @Inject(method = "m_129498_", at = @At("TAIL"), remap = false)
    private void infectados$escucha(CallbackInfo c) {
        Escucha.pide(((Connection) (Object) this).channel());
    }
}
