package apocalypse.infectados.cliente;

import apocalypse.infectados.Andar;
import apocalypse.infectados.Datos;
import apocalypse.infectados.Detalle;
import apocalypse.infectados.Quien;
import apocalypse.infectados.Tipos;
import java.util.Map;
import java.util.WeakHashMap;
import net.minecraft.client.Minecraft;
import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.sounds.SoundSource;
import net.minecraft.tags.BlockTags;
import net.minecraft.tags.FluidTags;
import net.minecraft.util.Mth;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.BlockItem;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.LightLayer;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.Vec3;
import net.minecraft.world.phys.shapes.VoxelShape;
import net.minecraftforge.client.event.sound.PlaySoundEvent;

/** Lo que cada infectado percibe y como pisa, solo para dibujarlo. No cambia su inteligencia ni su camino: eso es del servidor. */
final class Vida implements Andar.Suelo {
    private static final Map<Entity, Vida> TODAS = new WeakHashMap<>(); private static final BlockPos.MutableBlockPos B = new BlockPos.MutableBlockPos();
    final Andar andar = new Andar(); private Level mundo; private int ultimo = -99; final long semilla; final int espejo; float escala; Tipos.Tipo tipo; int nivel = -1, visto = -99, nuevo; float dist; private int persona = -1, preguntado = -999; private int[] tinte; float[] m; float mTiempo = -9e9f;
    float agua, aguaA, puerta, puertaA, yaw, yawA, pitch, pitchA, susto, sustoA; private Vec3 mira; private int miraDesde, miraHasta; private boolean hayPuerta; int golpe = -99; float carga, cargaA, sube, subeA; private boolean pegaba; private int swing; private boolean cerca; double ax, axA, az, azA; /** al caer: cuanto se corre el cuerpo y que pie lo sostiene */ final float[] corre = {0, 0, -1}; float gira, giraA, calma, calmaA;

    private Vida(Monster e) { semilla = Quien.semilla(e.getUUID()); espejo = Quien.espejo(semilla); escala = Quien.escala(e); tipo = Tipos.de(e); andar.espejo = espejo; andar.inicio = Quien.rasgo(semilla, 24, 256) / 256f; andar.zancada = .93f + Quien.rasgo(semilla, 25, 256) / 256f * .14f; }
    static Vida de(Monster e) { return TODAS.computeIfAbsent(e, k -> new Vida(e)); }

    int persona(Monster e) {
        if (e.tickCount - preguntado < 20 && e.tickCount >= preguntado) return persona; preguntado = e.tickCount; tipo = Tipos.de(e); escala = Quien.escala(e); int p = Quien.persona(e), mi = Estado.minero(e); if (mi >= 0) p = Quien.deOficio(tipo.oficio(), mi);
        if (p != persona) { persona = p; tinte = null; if (!Tipos.rastrero(tipo)) apocalypse.infectados.Tumba.prepara(Datos.personas[p]); } return p;
    }
    void preguntaYa() { preguntado = -999; }

    private static final int[] TELA = {0xFFFFFF, 0xB9C9E6, 0xE8CFA8, 0xB8D8B4, 0xE2B0A6, 0x9C9CA4, 0xD8C6E0, 0xC8B090}, PELO = {0xFFFFFF, 0xC0B4A8, 0x8E8880, 0xFFE2C0};
    private static int abgr(int rgb, float k) { int r = (int) ((rgb >> 16 & 255) * k), g = (int) ((rgb >> 8 & 255) * k), b = (int) ((rgb & 255) * k); return 0xFF000000 | b << 16 | g << 8 | r; }

    /** Color por capa: ropa de calle de otro color, uniforme mas o menos gastado, pelo y piel apenas distintos. */
    int[] tinte(Datos.Persona q) {
        if (tinte != null) return tinte; int[] t = new int[8]; java.util.Arrays.fill(t, -1); if (q.tinta > 0) { boolean calle = q.tinta == 2; t[0] = abgr(0xFFFFFF, 1 - Quien.rasgo(semilla, 10, 4) * .05f); t[1] = abgr(calle ? TELA[Quien.rasgo(semilla, 11, 8)] : 0xFFFFFF, 1 - Quien.rasgo(semilla, 12, 4) * .07f); t[2] = abgr(calle ? TELA[Quien.rasgo(semilla, 13, 8)] : 0xFFFFFF, 1 - Quien.rasgo(semilla, 14, 4) * .07f); t[3] = abgr(0xFFFFFF, 1 - Quien.rasgo(semilla, 15, 4) * .1f); t[4] = abgr(PELO[Quien.rasgo(semilla, 16, 4)], 1); }
        return tinte = t;
    }

    private static Monster[] fila = new Monster[64]; private static float[] d = new float[64]; private static int[] antes = new int[64], sale = new int[64];

    /** Una vez por tick: ordena a los que se vieron hace poco y reparte el detalle. */
    static void reparte(Vec3 camara, int calidad) {
        int n = 0; for (Map.Entry<Entity, Vida> x : TODAS.entrySet()) if (x.getKey() instanceof Monster z && !z.isRemoved() && z.tickCount - x.getValue().visto <= 3) { if (n == fila.length) { fila = java.util.Arrays.copyOf(fila, n * 2); d = new float[n * 2]; antes = new int[n * 2]; sale = new int[n * 2]; } x.getValue().dist = (float) Math.sqrt(z.distanceToSqr(camara.x, camara.y - 1, camara.z)); fila[n++] = z; }
        java.util.Arrays.sort(fila, 0, n, java.util.Comparator.comparingDouble(z -> TODAS.get(z).dist)); for (int i = 0; i < n; i++) { Vida v = TODAS.get(fila[i]); d[i] = v.dist; antes[i] = v.nivel; } Detalle.reparte(d, n, antes, calidad, sale); for (int i = 0; i < n; i++) TODAS.get(fila[i]).nivel = sale[i]; java.util.Arrays.fill(fila, 0, n, null);
    }
    static void olvida() { TODAS.clear(); }
    static String niveles() { int[] c = new int[6]; for (Vida v : TODAS.values()) c[v.nivel + 1]++; return java.util.Arrays.toString(c); }

    @Override public double altura(double x, double z, double y) {
        int bx = Mth.floor(x), bz = Mth.floor(z), top = Mth.floor(y + 1.01); double lx = x - bx, lz = z - bz;
        for (int k = top; k >= top - 3; k--) { B.set(bx, k, bz); BlockState s = mundo.getBlockState(B); if (s.isAir()) continue; VoxelShape f = s.getCollisionShape(mundo, B); if (f.isEmpty()) continue; double h = k + f.max(Direction.Axis.Y, lx, lz); if (Double.isInfinite(h)) continue; return h > y + 1.05 ? Double.NaN : h < y - 1.3 ? Double.NaN : h; }
        return Double.NaN;
    }

    void tick(Monster e, float esc, float[] junta) {
        if (e.tickCount == ultimo) return; if (e.tickCount - ultimo > 5 || e.tickCount < ultimo) andar.olvida(); ultimo = e.tickCount; mundo = e.level(); aguaA = agua; agua += ((float) Math.min(1, e.getFluidHeight(FluidTags.WATER) / .9) - agua) * .2f;
        andar.mide(Datos.personas[persona(e)], esc); andar.golpeado = e.hurtTime > 0 ? e.hurtDuration - e.hurtTime : 99; andar.muerto = e.deathTime > 0; andar.tick(e.getX() + ax, e.getY(), e.getZ() + az, e.yBodyRot + gira, e.onGround() || agua > .1f, agua, esc, junta, this); boolean lento = (e.tickCount + e.getId()) % 5 == 0;
        if (e.swinging && (!pegaba || e.swingTime < swing)) golpe = e.tickCount; pegaba = e.swinging; swing = e.swingTime;
        boolean tiene = Agarre.de(e) != null, ag = e.isAggressive() && !tiene, va = ag || !tiene && e.tickCount - golpe < 40; Player j = va && nivel < 3 ? mundo.getNearestPlayer(e.getX(), e.getY() + 1, e.getZ(), 2.6 + e.getBbWidth() / 2, false) : null; cerca = j != null && !j.isSpectator(); axA = ax; azA = az; giraA = gira; gira += Mth.clamp((Tipos.encara(Mth.wrapDegrees(e.yHeadRot - e.yBodyRot), va && !Tipos.rastrero(tipo) && e.deathTime == 0, andar.v) - gira) * .35f, -16, 16); double tx = 0, tz = 0;
        if (cerca && !tiene && !Tipos.rastrero(tipo) && !Datos.sinPierna(apocalypse.infectados.Miembros.falta(e))) { double dx = e.getX() - j.getX(), dz = e.getZ() - j.getZ(), dd = Math.sqrt(dx * dx + dz * dz); if (dd > .05) { float k = Tipos.aparta(dd - (e.getBbWidth() - .6) / 2) / (float) dd; tx = dx * k; tz = dz * k; } } ax += (tx - ax) * .3; az += (tz - az) * .3; if (Math.abs(ax) + Math.abs(az) < 1e-3) ax = az = 0;
        calmaA = calma; calma += ((va || cerca || mira != null || susto > .1f || agua > .1f || e.deathTime > 0 ? 0 : Math.max(0, 1 - andar.v * 4)) - calma) * .18f; subeA = sube; if (Tipos.rastrero(tipo)) sube += (float) Math.min(.6, Math.abs(e.getY() - e.yo));                    // por la pared tambien mueve los brazos
        cargaA = carga; carga += (Tipos.espera(cerca, ag, e.tickCount - golpe) - carga) * Tipos.afloja(e.tickCount - golpe, ag);
        if (lento) hayPuerta = e.isAggressive() && andar.v < .4f && puertaDelante(e); puertaA = puerta; puerta += ((hayPuerta ? 1 : 0) - puerta) * .25f; sustoA = susto; susto *= .82f; percibe(e);
    }

    private boolean puertaDelante(Monster e) { double a = Math.toRadians(e.yBodyRot + gira); for (double d = .4; d < 1.1; d += .3) { B.set(e.getX() - Math.sin(a) * d, e.getY() + .5, e.getZ() + Math.cos(a) * d); BlockState s = mundo.getBlockState(B); if ((s.is(BlockTags.DOORS) || s.getBlock() instanceof DoorBlock) && !s.getCollisionShape(mundo, B).isEmpty() && !(s.hasProperty(DoorBlock.OPEN) && s.getValue(DoorBlock.OPEN))) return true; } return false; }

    /** Gira la cabeza hacia lo que oyo o hacia la luz. Si ya persigue a alguien, manda la mirada del servidor. */
    private void percibe(Monster e) {
        if (mira != null && e.tickCount > miraHasta) mira = null; if (mira == null && !e.isAggressive() && (e.tickCount + e.getId() * 7) % 40 == 0) luz(e);
        float ty = 0, tp = 0; if (mira != null && e.tickCount >= miraDesde && !e.isAggressive()) { Vec3 d = mira.subtract(e.getEyePosition()); ty = Mth.clamp(Mth.wrapDegrees((float) Math.toDegrees(Math.atan2(-d.x, d.z)) - e.yBodyRot), -75, 75); tp = Mth.clamp((float) -Math.toDegrees(Math.atan2(d.y, d.horizontalDistance())), -35, 30); }
        yawA = yaw; pitchA = pitch; yaw += Mth.clamp((ty - yaw) * .22f, -14, 14); pitch += (tp - pitch) * .2f;
    }

    private void luz(Monster e) {
        BlockPos p = BlockPos.containing(e.getEyePosition()); if (mundo.getBrightness(LightLayer.SKY, p) - mundo.getSkyDarken() > 7) return; Player j = mundo.getNearestPlayer(e, 18);
        if (j != null && (j.getMainHandItem().getItem() instanceof BlockItem a && a.getBlock().defaultBlockState().getLightEmission() > 8 || j.getOffhandItem().getItem() instanceof BlockItem b && b.getBlock().defaultBlockState().getLightEmission() > 8)) { atiende(e, j.getEyePosition(), 4, 60); return; }
        int aca = mundo.getBrightness(LightLayer.BLOCK, p), mejor = aca + 2; Vec3 v = null; for (Direction d : Direction.Plane.HORIZONTAL) { B.set(p.getX() + d.getStepX() * 4, p.getY(), p.getZ() + d.getStepZ() * 4); int l = mundo.getBrightness(LightLayer.BLOCK, B); if (l > mejor) { mejor = l; v = Vec3.atCenterOf(B); } } if (v != null) atiende(e, v, 6, 50);
    }

    private void atiende(Monster e, Vec3 p, int demora, int dura) { mira = p; miraDesde = e.tickCount + demora; miraHasta = miraDesde + dura; }

    /** Cada uno tarda distinto en darse vuelta, asi la horda no gira como una sola cosa. */
    static void sonido(PlaySoundEvent ev) {
        SoundInstance s = ev.getSound(); Minecraft mc = Minecraft.getInstance(); if (s == null || mc.level == null || !mc.isSameThread() || s.isRelative()) return; SoundSource c = s.getSource(); if (c != SoundSource.PLAYERS && c != SoundSource.BLOCKS && c != SoundSource.NEUTRAL && c != SoundSource.VOICE) return; String n = s.getLocation().toString();
        double r = n.contains("explo") || n.contains("shoot") || n.contains("gun") || n.contains("tacz") || n.contains("bell") ? 48 : n.contains("step") ? 5 : 14; Vec3 p = new Vec3(s.getX(), s.getY(), s.getZ());
        for (Map.Entry<Entity, Vida> x : TODAS.entrySet()) if (x.getKey() instanceof Monster z && z.isAlive()) { double d = z.position().distanceTo(p); if (d > r || d < .8) continue; Vida v = x.getValue(); int k = Math.floorMod(z.getUUID().hashCode(), 10); v.atiende(z, p, 3 + k, 40 + k * 5); if (r > 40 && d < 20) v.susto = 1; }
    }

    static float mezcla(float a, float b, float pt) { return a + (b - a) * pt; }
}
