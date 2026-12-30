package apocalypse.infectados;

import static org.junit.jupiter.api.Assertions.*;

import io.netty.bootstrap.Bootstrap;
import io.netty.bootstrap.ServerBootstrap;
import io.netty.buffer.ByteBuf;
import io.netty.buffer.Unpooled;
import io.netty.channel.*;
import io.netty.channel.nio.NioEventLoopGroup;
import io.netty.channel.socket.nio.NioServerSocketChannel;
import io.netty.channel.socket.nio.NioSocketChannel;
import java.net.InetAddress;
import java.util.concurrent.*;
import org.junit.jupiter.api.*;

/** El cruce que dejaba al cliente en "conectando", armado a mano y con una conexión de verdad, siempre en el mismo orden. */
class EscuchaTest {
    private final EventLoopGroup hilos = new NioEventLoopGroup(2);
    private final BlockingQueue<Channel> llegan = new LinkedBlockingQueue<>();
    private final Semaphore leidos = new Semaphore(0);
    private Channel cliente, servidor;

    @BeforeEach void conecta() throws Exception {
        Channel puerta = new ServerBootstrap().group(hilos).channel(NioServerSocketChannel.class).childHandler(new ChannelInitializer<Channel>() {
            @Override protected void initChannel(Channel c) { llegan.add(c); }
        }).bind(InetAddress.getLoopbackAddress(), 0).sync().channel();
        cliente = new Bootstrap().group(hilos).channel(NioSocketChannel.class).handler(new SimpleChannelInboundHandler<ByteBuf>() {
            @Override protected void channelRead0(ChannelHandlerContext x, ByteBuf b) { leidos.release(b.readableBytes()); }
        }).connect(puerta.localAddress()).sync().channel();
        servidor = llegan.poll(5, TimeUnit.SECONDS);
        assertNotNull(servidor);
    }
    @AfterEach void cierra() { hilos.shutdownGracefully(0, 1, TimeUnit.SECONDS); }

    private boolean llega() throws Exception {
        servidor.writeAndFlush(Unpooled.wrappedBuffer(new byte[]{1})).sync();
        return leidos.tryAcquire(700, TimeUnit.MILLISECONDS);
    }
    /** el juego apaga desde un hilo; antes de que el apagado termine, el otro prende; y el último "prender" ya no hace nada */
    private void cruza() throws Exception {
        CountDownLatch apagado = new CountDownLatch(1);
        cliente.eventLoop().execute(() -> { try { apagado.await(); } catch (InterruptedException e) { return; } cliente.config().setAutoRead(true); });
        cliente.config().setAutoRead(false);
        apagado.countDown();
        cliente.eventLoop().submit(() -> cliente.config().setAutoRead(true)).sync();
    }

    @Test void elCruceDejaSordaLaConexion() throws Exception {
        assertTrue(llega());
        cruza();
        assertTrue(cliente.config().isAutoRead());
        assertFalse(llega());
    }
    @Test void pedirUnaLecturaLaDestraba() throws Exception {
        cruza();
        Escucha.pide(cliente);
        for (int i = 0; i < 3; i++) assertTrue(llega());
    }
    @Test void enUnaConexionSanaNoCambiaNada() throws Exception {
        Escucha.pide(cliente);
        for (int i = 0; i < 3; i++) assertTrue(llega());
    }
    @Test void siLaLecturaEstaApagadaNoLaPrende() throws Exception {
        cliente.config().setAutoRead(false);
        Escucha.pide(cliente);
        assertFalse(llega());
        cliente.config().setAutoRead(true);
        assertTrue(leidos.tryAcquire(5, TimeUnit.SECONDS));
    }
}
