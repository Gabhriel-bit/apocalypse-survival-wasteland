package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.Test;

class AdelantoTest {
    @Test void unPedidoQuedaListoCuandoTerminaTambienSiFalla() {
        CompletableFuture<Integer> a = new CompletableFuture<>(), b = new CompletableFuture<>();
        assertFalse(Adelanto.pide("a", a)); assertFalse(Adelanto.pide("b", b)); assertFalse(Adelanto.listo("a"));
        a.complete(1); b.completeExceptionally(new RuntimeException("roto")); assertTrue(Adelanto.listo("a")); assertTrue(Adelanto.listo("b"));
    }

    @Test void alcanzaConElPrimerChunkDeCiudad() {
        int[] n = {0}; assertEquals(7, Adelanto.primera(100, i -> { n[0]++; return i == 7; })); assertEquals(8, n[0]);
        assertEquals(-1, Adelanto.primera(9, i -> false));
    }
}
