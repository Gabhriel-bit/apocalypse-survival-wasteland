package apocalypse.infectados.cliente;

import apocalypse.infectados.Andar;
import apocalypse.infectados.Datos;
import apocalypse.infectados.Detalle;
import apocalypse.infectados.Gestos;
import apocalypse.infectados.Miembros;
import apocalypse.infectados.Pose;
import apocalypse.infectados.Quien;
import apocalypse.infectados.Tipos;
import apocalypse.infectados.Tumba;
import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;
import net.minecraft.client.Minecraft;
import net.minecraft.client.model.HumanoidModel;
import net.minecraft.client.model.geom.ModelLayers;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.LivingEntityRenderer;
import net.minecraft.client.renderer.entity.ZombieRenderer;
import net.minecraft.util.Mth;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.entity.monster.Monster;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.item.ItemDisplayContext;
import net.minecraft.world.item.ItemStack;

/** Como se dibuja un infectado, sea el zombi comun o uno de los especiales. */
final class RenderInfectado {
    private static Pose pose; private static int torso, cuello, cabeza, mano, espina, pecho, brazoI, brazoD, anteI, anteD;

    private RenderInfectado() {}

    static Pose pose() { if (pose == null) { pose = new Pose(); torso = 0; for (String n : new String[]{"spine", "chest", "neck", "head", "uarm_l", "farm_l", "hand_l", "uarm_r", "farm_r", "hand_r"}) torso |= 1 << Datos.h(n); cuello = Datos.h("neck"); cabeza = Datos.h("head"); mano = Datos.h("hand_r"); espina = Datos.h("spine"); pecho = Datos.h("chest"); anteI = Datos.h("farm_l"); anteD = Datos.h("farm_r"); brazoI = Datos.h("uarm_l"); brazoD = Datos.h("uarm_r"); } return pose; }

    static Datos.Persona persona(Monster e) { return Datos.personas[Vida.de(e).persona(e)]; }
    static float escala(Monster e) { return Vida.de(e).escala; }

    /** Matrices listas para dibujar. La sombra y el cuerpo usan las mismas; de lejos se recalculan con menos frecuencia. */
    static float[] huesos(Monster e, float pt) {
        Vida v = Vida.de(e); float t = e.tickCount + pt, d = t - v.mTiempo; if (v.m != null && d >= 0 && (d == 0 || d < Detalle.espera(v.nivel))) return v.m;
        float[] m = calcula(e, pt).m; if (v.m == null) v.m = new float[m.length]; System.arraycopy(m, 0, v.m, 0, m.length); v.mTiempo = t; return v.m;
    }

    /** Pose del instante: postura segun la velocidad, pies clavados en el mundo, y encima lo que le pasa (golpe, ataque, puerta, agua, sonido). */
    static Pose calcula(Monster e, float pt) {
        Pose p = pose(); int falta = Miembros.falta(e); boolean cae = e.deathTime > 0; float des = (e.getUUID().hashCode() & 1023) / 1023f, tiempo = (e.tickCount + pt) / 20f, esc = escala(e); Vida vi = Vida.de(e); Datos.Persona per = persona(e); boolean patas = Tipos.rastrero(vi.tipo), suelo = patas || Datos.sinPierna(falta); float[] junta = per.junta; Andar a = vi.andar; vi.tick(e, esc, junta);
        Datos.Clip quieto = Datos.CLIPS.get("quieto"); float fase = Vida.mezcla(a.faseA, a.fase, pt), metros = Vida.mezcla(a.caminoA, a.camino, pt), agua = Vida.mezcla(vi.aguaA, vi.agua, pt); double cy = Mth.lerp(pt, e.yo, e.getY());
        String cual = Tumba.cual(per, des); Datos.Clip caida = Datos.CLIPS.get(cual); float tc = cae ? Estado.caida(e, pt, caida.segundos) / caida.segundos : 0; boolean viva = !cae || tc * 6 < 1;   // la caida se mezcla desde la postura entera: sin esto los brazos saltaban en un cuadro
        float faseP = 0, enc = 0, vue = 0, mue = 0; if (patas) { int sa = cae ? 0 : Estado.salto(e, pt); faseP = (metros + Vida.mezcla(vi.subeA, vi.sube, pt)) / esc / Pose.CICLO_CUATRO + des; enc = sa == 1 ? 1 : 0; vue = sa == 2 ? 1 : 0; mue = cae ? Pose.desploma(e.deathTime + pt) : 0; p.cuatro(faseP, tiempo + des * 9, enc, vue, mue); }
        else if (suelo) p.pon(Datos.CLIPS.get("gatea"), metros / esc / Datos.CLIPS.get("gatea").metros + des + .03f * Mth.sin(tiempo)); if (suelo) { if (!patas) p.raiz[1] += per.alza("gatea", 0); } else { p.marcha(a.velocidad(pt), fase); float q = 1 - a.andando(pt); p.mezcla(quieto, tiempo / quieto.segundos + des, q, -1); p.endereza(q); }
        float[] ma = Tipos.manotazo(e.tickCount + pt - vi.golpe, Vida.mezcla(vi.cargaA, vi.carga, pt)); if (vi.tipo != null && Tipos.golpe(vi.tipo.oficio()) == null) ma[0] *= 1 - Estado.gesto(e, pt)[1];   // el que tiene golpe propio (gigante, Patient Zero) no levanta ademas el brazo de los comunes: le quedaba arriba al pegar
        if (!suelo && viva) { float ac = Mth.clamp(Vida.mezcla(a.acelA, a.acel, pt), -5, 5), cu = Mth.clamp(Vida.mezcla(a.curvaA, a.curva, pt), -9, 9); if (ac < 0) ac *= 1 - .8f * ma[0]; /* frenar lo echa para atras: con el brazo cargado le metia el antebrazo en la cara */ p.gira(espina, ac * 2.6f + agua * 7, -cu * .8f * vi.espejo); p.gira(pecho, ac * 1.6f, -cu * vi.espejo); p.gira(espina, Quien.rasgo(vi.semilla, 20, 9) - 3, Quien.rasgo(vi.semilla, 21, 11) - 5); p.ladea(cuello, (Quien.rasgo(vi.semilla, 22, 21) - 10) * .9f); p.gira(cabeza, Quien.rasgo(vi.semilla, 23, 15) - 7, 0); p.raiz[1] -= Math.max(0, -ac) * .008f; if (agua > .02f) { p.gira(brazoI, -34 * agua, 0); p.gira(brazoD, -40 * agua, 0); } }
        if (vi.tipo != null && !suelo && viva) porte(p, vi, e, tiempo, des);
        if (vi.tipo == null && !suelo && viva && vi.nivel < 3) Gestos.pon(p, per.oficio, tiempo, des, Vida.mezcla(vi.calmaA, vi.calma, pt));
        if (!suelo && viva) p.caida(Vida.mezcla(a.vueloA, a.vuelo, pt), Vida.mezcla(a.agachaA, a.agacha, pt), tiempo + des);
        float pu = Vida.mezcla(vi.puertaA, vi.puerta, pt); if (pu > .02f) p.mezcla(Datos.CLIPS.get("golpea"), tiempo / Datos.CLIPS.get("golpea").segundos + des, pu, torso);
        if (pu < .5f && viva && (vi.tipo == null || Tipos.golpe(vi.tipo.oficio()) == null)) { p.manotazo(ma[0], ma[1], !Datos.falta(falta, Datos.ANTE_D)); if (!suelo) p.raiz[2] -= .10f * ma[0]; }
        if (!suelo && viva) p.nivela(17, 34, 15);
        Cliente.Golpeado h = Cliente.GOLPES.get(e); if (h != null) { float t = (e.tickCount + pt - h.tick) / 20f; if (t >= 0 && t < h.clip.segundos) p.suma(h.clip, t / h.clip.segundos, 1); }
        float su = Vida.mezcla(vi.sustoA, vi.susto, pt); if (su > .02f) { p.gira(pecho, -12 * su, 0); p.gira(cuello, -10 * su, 0); }
        if (cae) { if (!suelo) { float w = Math.min(1, tc * 6); w = w * w * (3 - 2 * w); p.mezcla(caida, tc, w, -1); Tumba.pon(p, per, cual, tc, w); } }
        else { float yaw = Mth.wrapDegrees(Mth.rotLerp(pt, e.yHeadRotO, e.yHeadRot) - Mth.rotLerp(pt, e.yBodyRotO, e.yBodyRot) - Vida.mezcla(vi.giraA, vi.gira, pt)), pitch = Mth.lerp(pt, e.xRotO, e.getXRot()), ay = Vida.mezcla(vi.yawA, vi.yaw, pt), ap = Vida.mezcla(vi.pitchA, vi.pitch, pt); if (Math.abs(ay) > Math.abs(yaw)) yaw = ay; pitch += ap; yaw = -vi.espejo * Mth.clamp(yaw, -75, 75); pitch = Mth.clamp(pitch, -40, 40); p.gira(pecho, 0, yaw * .15f); p.gira(cuello, pitch * .3f, yaw * .35f); p.gira(cabeza, pitch * .4f, yaw * .4f); }
        boolean pisa = !suelo && !cae, tumba = !suelo && cae; if (pisa || tumba) p.raiz[1] += (float) (Mth.lerp(pt, a.pisoA, a.piso) - cy) / esc; p.resuelve(junta, per.rigida); if (patas) { float[] g = cae ? null : Estado.gesto(e, pt); p.apoya(per.nivel[1], true); p.manos(per, faseP, enc, vue, mue, g == null ? 0 : g[1], g == null ? 1 : g[2]); }
        if (tumba) planta(p, vi, per, cual.equals("muere_frente"), tc - (cual.equals("muere_atras") ? .24f : .05f), Mth.lerp(pt, e.xo + vi.axA, e.getX() + vi.ax), cy, Mth.lerp(pt, e.zo + vi.azA, e.getZ() + vi.az), Mth.rotLerp(pt, e.yBodyRotO, e.yBodyRot) + Vida.mezcla(vi.giraA, vi.gira, pt), esc, pt);
        if (pisa) a.piernas(p, per, Mth.lerp(pt, e.xo + vi.axA, e.getX() + vi.ax), cy, Mth.lerp(pt, e.zo + vi.azA, e.getZ() + vi.az), Mth.rotLerp(pt, e.yBodyRotO, e.yBodyRot) + Vida.mezcla(vi.giraA, vi.gira, pt), esc, pt); return p;
    }

    /** El que cae deja los pies clavados donde los tenia y los suelta de a poco; mientras, el cuerpo se corre hasta que los de la caida quedan en el mismo lugar. t: 0 cuando empieza a soltarlos. */
    private static void planta(Pose p, Vida vi, Datos.Persona per, boolean frente, float t, double cx, double cy, double cz, float giro, float esc, float pt) {
        Andar a = vi.andar; float[] corre = vi.corre;
        float k = 1 - Math.max(0, Math.min(1, t / .22f)); k = k * k * (3 - 2 * k);
        if (k > 0) {   // cuanto hay que correr el cuerpo para que sus pies caigan donde estan los de verdad; se corre de a poco mientras los suelta
            float[] f = p.pies(per, frente); a.piernas(p, per, cx, cy, cz, giro, esc, pt); float[] g = p.pies(per, frente); if (k == 1) corre[2] = Math.hypot(g[0] - f[0], g[1] - f[1]) <= Math.hypot(g[2] - f[2], g[3] - f[3]) ? 0 : 1; int s = (int) corre[2], o = 1 - s; for (int c = 0; c < 2; c++) corre[c] = g[s * 2 + c] - f[s * 2 + c]; float le = (float) (Math.min(1, Math.hypot(g[o * 2] - f[o * 2] - corre[0], g[o * 2 + 1] - f[o * 2 + 1] - corre[1]) / .22) * Math.sin(Math.PI * k));
            float x = corre[0] * (1 - k), z = corre[1] * (1 - k); p.raiz[0] += x; p.raiz[2] += z; p.resuelve(per.junta, per.rigida); int pe = Datos.h("pelvis") * 12 + 7; float an = p.m[pe]; a.piernas(p, per, cx, cy, cz, giro, esc, pt); p.leePiernas(k); { int mu = Datos.h(o == 0 ? "thigh_l" : "thigh_r"); p.gira(mu, -24 * le, 0); p.gira(mu + 1, 40 * le, 0); } p.raiz[1] += (p.m[pe] - an) * k; p.raiz[0] -= x; p.raiz[2] -= z;
        }
        p.raiz[0] += corre[0] * (1 - k); p.raiz[2] += corre[1] * (1 - k); p.resuelve(per.junta, per.rigida); p.noHunde(per.nivel[1], (float) (Mth.lerp(pt, a.pisoA, a.piso) - cy) / esc - .01f);
    }

    /** Que lo dibuje su render de siempre: opcion apagada, bebe, o para comparar. */
    static boolean deSuMod(Monster e) { return !Opciones.ACTIVO.get() || e.isBaby(); }

    /** false: lo dibuja su render de siempre. */
    static boolean dibuja(Monster e, float pt, PoseStack ps, MultiBufferSource buf, int luz) {
        if (deSuMod(e)) return false;
        Vida v = Vida.de(e); boolean sombra = Dibujo.enSombra(); if (!sombra) v.visto = e.tickCount; if (v.nivel < 0) { double d = Minecraft.getInstance().gameRenderer.getMainCamera().getPosition().distanceTo(e.position()); v.nivel = !Dibujo.enMundo && !sombra ? 0 : d < 12 ? 1 : d < 28 ? 2 : 3; }
        int n = !Dibujo.enMundo && !sombra ? 0 : sombra ? Detalle.sombra(v.nivel) : v.nivel; Datos.Persona q = persona(e); boolean ver = !e.isInvisible(); int falta = Miembros.falta(e);
        ps.pushPose(); if (v.ax != 0 || v.az != 0 || v.axA != 0) ps.translate(Mth.lerp(pt, v.axA, v.ax), 0, Mth.lerp(pt, v.azA, v.az)); ps.mulPose(Axis.YP.rotationDegrees(-Mth.rotLerp(pt, e.yBodyRotO, e.yBodyRot) - Vida.mezcla(v.giraA, v.gira, pt) + Estado.cura(e, pt))); float esc = v.escala * Estado.hincha(e, pt); ps.scale(esc * v.espejo, esc, esc); float[] M = huesos(e, pt);
        boolean moch = ver && Mochila.lleva(e); float[] h = Dibujo.prepara(ps, M); if (ver) { ResourceLocation su = v.tipo != null && v.tipo.oficio().equals("_zombie_player") ? Estado.piel(e) : null; Dibujo.cuerpo(buf.getBuffer(Dibujo.TIPO), q, n, h, falta, luz, LivingEntityRenderer.getOverlayCoords(e, Estado.blanco(e, pt)), su != null ? Estado.SIN_ROPA : moch && q.cargado() ? Estado.sinCarga(Estado.tinte(e, v.tinte(q))) : Estado.tinte(e, v.tinte(q))); if (su != null) Armadura.piel(e, su, q, h, buf, luz); } if (n < 4) Armadura.dibuja(e, q, h, falta, buf, luz); if (moch) Mochila.dibuja(e, q, M, v.espejo, ps, buf, luz);
        if (ver && !sombra) { int br = Estado.brillo(e, pt); if (br != 0) { float[] g = Dibujo.prepara(ps, M); Dibujo.brillo(buf.getBuffer(Dibujo.BRILLO), q, n, g, falta, br); } }
        ItemStack it = e.getMainHandItem();
        if (n < 3 && !it.isEmpty() && !Datos.falta(falta, Datos.ANTE_D)) {
            float[] j = q.junta; ps.pushPose(); hueso(ps, M, mano);
            ps.translate(j[mano * 3], j[mano * 3 + 1] - .09f, j[mano * 3 + 2] + .02f); ps.scale(v.espejo, 1, 1); ps.mulPose(Axis.YP.rotationDegrees(180)); ps.mulPose(Axis.XP.rotationDegrees(-90)); float real = .9375f / esc; ps.scale(real, real, real); /* lo que tiene en la mano mide lo mismo que en la del jugador */ Minecraft.getInstance().getItemRenderer().renderStatic(e, it, ItemDisplayContext.THIRD_PERSON_RIGHT_HAND, false, ps, buf, e.level(), luz, LivingEntityRenderer.getOverlayCoords(e, 0), e.getId()); ps.popPose();
        }
        if (n < 4) Estado.lleva(e, pt, ps, buf, luz); ps.popPose(); return true;
    }

    /** Lleva el dibujo al espacio de un hueso. Tambien las normales: si no, la luz queda como si el mob estuviera derecho. */
    static void hueso(PoseStack ps, float[] m, int h) { int s = h * 12; org.joml.Matrix4f k = new org.joml.Matrix4f(m[s], m[s + 4], m[s + 8], 0, m[s + 1], m[s + 5], m[s + 9], 0, m[s + 2], m[s + 6], m[s + 10], 0, m[s + 3], m[s + 7], m[s + 11], 1); ps.last().pose().mul(k); ps.last().normal().mul(new org.joml.Matrix3f(k)); }

    /** Como se para cada especial. Va antes del golpe y del susto, que mandan sobre esto. */
    private static void porte(Pose p, Vida vi, Monster e, float tiempo, float des) {
        Tipos.Tipo t = vi.tipo; boolean lanza = Estado.lanza(e); float k = Tipos.temblor(tiempo, des, 0, t.tiembla() > 3) * t.tiembla(), j = Tipos.temblor(tiempo, des, 1, t.tiembla() > 3) * t.tiembla();
        p.gira(espina, t.espina() * .6f + k * .3f, j * .3f); p.gira(pecho, t.espina() * .4f, 0); p.gira(cuello, -t.espina() * .5f + t.cabeza(), 0); p.ladea(cabeza, k); p.gira(cabeza, j * .6f, k * .5f);
        if (t.escala() > 1.3f) { p.frena(brazoI, .6f); p.frena(brazoD, .6f); p.frena(anteI, .5f); p.frena(anteD, .5f); }   // con brazos tan anchos, el balanceo comun le tapa la cara
        p.frena(brazoD, t.tieso()); p.gira(brazoI, t.hombro() + j, 0); p.gira(brazoD, t.hombro() + k, 0); p.ladea(brazoI, t.abre()); p.ladea(brazoD, -t.abre()); p.gira(anteI, t.codo() + k, 0); p.gira(anteD, t.codo() * (t.tiembla() > 3 ? .3f : 1) + j, 0);
        float[] g = Estado.gesto(e, Minecraft.getInstance().getFrameTime()); if (g[0] == 1) { p.ladea(brazoI, 10 * g[1] * Math.max(0, .5f + .5f * g[2])); p.ladea(brazoD, -10 * g[1] * Math.max(0, .5f + .5f * g[2])); if (g[2] < -.6f && t.oficio().equals("_mutant_brute")) g[2] = -.6f; /* sus punos llegan al piso antes que los otros */ p.gira(brazoI, g[1] * (-100 - 55 * g[2]), 0); p.gira(brazoD, g[1] * (-100 - 55 * g[2]), 0); p.gira(anteI, g[1] * 14, 0); p.gira(anteD, g[1] * 14, 0); p.gira(espina, g[1] * (6 - 20 * g[2]), 0); p.gira(pecho, g[1] * (6 - 12 * g[2]), 0); }
        if (g[0] == 4) { float alto = g[2]; if (t.oficio().equals("_split_head_zombie")) { alto = Math.min(alto, -.5f); p.gira(espina, 0, 16 * g[1] * Math.max(0, g[2])); } /* la cabeza abierta ocupa el lugar del brazo levantado */ p.gira(brazoD, g[1] * (-92 - 48 * alto), g[1] * 16 * g[2]); p.gira(anteD, g[1] * 10, 0); p.gira(espina, g[1] * (4 - 9 * g[2]), g[1] * 10 * g[2]); p.gira(pecho, g[1] * (3 - 7 * g[2]), g[1] * 12 * g[2]); }
        int ca = Estado.carga(e); if (ca == 1) { p.gira(espina, 20, 0); p.gira(pecho, 14, 0); p.gira(cuello, -30, 0); p.gira(brazoI, 34, 0); p.gira(brazoD, 34, 0); p.raiz[1] -= .06f; } if (ca == 2) { p.gira(espina, 24, 0); p.gira(pecho, 10, 14); p.gira(cuello, -26, 0); p.gira(brazoI, -30, 0); p.gira(brazoD, -30, 0); }
        if (g[0] == 2) { p.gira(pecho, -20 * g[1], 0); p.gira(cuello, -26 * g[1], 0); p.gira(cabeza, -14 * g[1] + 3 * Tipos.temblor(tiempo, des, 2, false), 0); p.ladea(brazoI, 34 * g[1]); p.ladea(brazoD, -34 * g[1]); }
        if (g[0] == 3) { float h = g[1] * (g[2] > 0 ? g[2] : g[2] * .7f); p.gira(espina, -10 * h, 0); p.gira(pecho, -14 * h, 0); p.gira(cuello, -18 * h, 0); p.gira(cabeza, -12 * h, 0); p.gira(brazoI, 8 * h, 0); p.gira(brazoD, 8 * h, 0); }
        if (Estado.embiste(e)) { p.gira(espina, 22, 0); p.gira(pecho, 16, 0); p.gira(cuello, -30, 0); p.gira(brazoI, 46, 0); p.gira(brazoD, 46, 0); }
        if (lanza) { p.gira(brazoI, -96, 0); p.gira(brazoD, -96, 0); p.gira(pecho, -8, 0); }
    }

    /** Si se apaga o es un bebe, el zombi se ve como siempre. */
    static final class Comun extends ZombieRenderer {
        Comun(EntityRendererProvider.Context c) { super(c); }
        @Override public void render(Zombie e, float yaw, float pt, PoseStack ps, MultiBufferSource buf, int luz) { if (!dibuja(e, pt, ps, buf, luz)) super.render(e, yaw, pt, ps, buf, luz); else if (!Dibujo.enSombra() && shouldShowName(e)) renderNameTag(e, e.getDisplayName(), ps, buf, luz); }
    }

    /** Los especiales: guarda el render de su mod para cuando este no dibuja. */
    static final class Especial extends LivingEntityRenderer<Monster, HumanoidModel<Monster>> {
        private final EntityRenderer<Monster> suyo;
        @SuppressWarnings("unchecked") Especial(EntityRendererProvider.Context c, EntityRendererProvider<?> de, float sombra) { super(c, new HumanoidModel<>(c.bakeLayer(ModelLayers.ZOMBIE)), sombra); suyo = (EntityRenderer<Monster>) de.create(c); Estado.SUYOS.put(this, suyo); }
        @Override public ResourceLocation getTextureLocation(Monster e) { return suyo.getTextureLocation(e); }
        @Override public void render(Monster e, float yaw, float pt, PoseStack ps, MultiBufferSource buf, int luz) {
            if (deSuMod(e)) { suyo.render(e, yaw, pt, ps, buf, luz); return; }
            ps.pushPose(); boolean t = Estado.trepa(e, pt, ps, buf, false); dibuja(e, pt, ps, buf, luz); if (!Dibujo.enSombra() && shouldShowName(e)) renderNameTag(e, e.getDisplayName(), ps, buf, luz); if (t) Estado.trepa(e, pt, ps, buf, true); ps.popPose();
        }
        @Override protected boolean shouldShowName(Monster e) { return e.hasCustomName() && super.shouldShowName(e) && (e.shouldShowName() || e == entityRenderDispatcher.crosshairPickEntity); }
    }
}
