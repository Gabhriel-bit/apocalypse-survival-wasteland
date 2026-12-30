package apocalypse.infectados;

import io.netty.channel.Channel;

/** Deja una conexión escuchando de verdad cuando dice que lee. La usa {@code mixin/ConexionQueLee}, que cuenta el porqué. */
public final class Escucha {
    private Escucha() { }

    /** Va a la fila de la conexión, detrás de lo que el juego ya pidió. Si estaba escuchando, no cambia nada. */
    public static void pide(Channel canal) {
        canal.eventLoop().execute(() -> { if (canal.isOpen() && canal.config().isAutoRead()) canal.read(); });
    }
}
