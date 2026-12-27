// O cinto no corpo (todos os jogadores, pelo Curios já sincronizado) e a luz da lanterna. Só cliente.
// Cincha e aparelhos são modelos normais (models/item/cinturon), desenhados numa camada do jogador e presos ao tronco.
// Além de 24 blocos só a cincha; além de 48, nada. Usa cinLista de cinturon.js pela função global.cintoLista.

const CIC_LONGE = 48 * 48
const CIC_PERTO = 24 * 24
const CIC_ESCALA = 0.4
// lugar no corpo (pixels do modelo, y para baixo, frente em -z) e giro
const CIC_LUGAR = [[-6.1, 12.6, -0.6, 90], [-3.1, 12.4, -4.2, 0], [3.1, 12.4, -4.2, 0], [6.1, 12.6, -0.6, -90], [-3, 12.4, 4.2, 180], [3, 12.4, 4.2, 180], [-6.1, 12.6, 2.4, 90], [6.1, 12.6, 2.4, -90]]
const CIC_TOPO = { radio: 12, geiger: 12, detector: 11, reloj: 14, brujula: 9.5, linterna: 12, termo: 12 }
// Foco: até onde chega, a partir de onde vale uma segunda luz no meio, e quanto a mira tem de andar para mover a luz (cada mudança refaz pedaços do mapa)
const CIC_ALCANCE = 28
const CIC_MEIO = 10
const CIC_PASSO = 0.75
var CIC = { erro: false, j: null, quem: {}, n: 0, foco: [], mundo: null, tick: 0, semFoco: false }

function cicErro(e) {
  if (!CIC.erro) console.error('[Apocalypse] cinturao no corpo: ' + e)
  CIC.erro = true
}

function cicJ() {
  if (CIC.j) return CIC.j
  var iris = null, RL = Java.loadClass('net.minecraft.resources.ResourceLocation'), mc = Java.loadClass('net.minecraft.client.Minecraft').getInstance(), mod = {}
  try { iris = Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance() } catch (e) { iris = null }
  for (var n in CIC_TOPO) mod[n] = new RL('kubejs', 'item/cinturon/' + n)
  mod.cuerpo = new RL('kubejs', 'item/cinturon/cuerpo')
  CIC.j = { mc: mc, mod: mod, iris: iris, Eixo: Java.loadClass('com.mojang.math.Axis'), Ctx: Java.loadClass('net.minecraft.world.item.ItemDisplayContext'), pilha: Item.of('minecraft:stick') }
  return CIC.j
}

function cicVe(ent) {
  var id = Number(ent.getId()), t = Date.now(), v = CIC.quem[id]
  if (v && t < v.ate) return v
  if (!v) { CIC.n++; if (CIC.n > 200) { CIC.quem = {}; CIC.n = 1 } }
  v = global.cintoLista(ent)
  v.ate = t + 450 + id % 100
  CIC.quem[id] = v
  return v
}

// Distâncias das luzes a partir do olho, dada a distância do bloco mirado. Pura
function cicFocos(d) {
  if (!(d > 0)) return []
  var p = Math.max(0.3, d - 0.6)
  return d > CIC_MEIO ? [p, d / 2] : [p]
}

function cicApaga() {
  if (CIC.foco.length == 0) return
  var S = Java.loadClass('toni.sodiumdynamiclights.SodiumDynamicLights').get()
  for (var i = 0; i < CIC.foco.length; i++) S.removeLightSource(CIC.foco[i].m)
  CIC.foco = []
}

// Sodium Dynamic Lights só clareia 7,75 blocos em volta da fonte: sem isto o que se mira fica escuro.
// A fonte é um Marker que existe só na memória do cliente (nunca entra no mundo), "em chamas" = luz 15. Assim a conta por bloco é toda do mod, sem script.
function cicFoco() {
  if (CIC.semFoco) return
  try {
    var mc = cicJ().mc, p = mc.player
    if (mc.level == null || p == null) { CIC.mundo = null; cicApaga(); return }
    if (CIC.mundo !== mc.level) { cicApaga(); CIC.mundo = mc.level }
    if (!cicVe(p).acesa || p.isSpectator()) { cicApaga(); return }
    if (++CIC.tick % 3 != 0) return
    var S = Java.loadClass('toni.sodiumdynamiclights.SodiumDynamicLights'), T = Java.loadClass('net.minecraft.world.entity.EntityType'), M = Java.loadClass('net.minecraft.world.entity.Marker')
    var o = p.getEyePosition(), v = p.getLookAngle(), q = p.pick(CIC_ALCANCE, 1, false).getLocation(), l = cicFocos(Number(o.distanceTo(q)))
    while (CIC.foco.length > l.length) S.get().removeLightSource(CIC.foco.pop().m)
    for (var i = 0; i < l.length; i++) {
      var x = Number(o.x()) + Number(v.x()) * l[i], y = Number(o.y()) + Number(v.y()) * l[i], z = Number(o.z()) + Number(v.z()) * l[i], f = CIC.foco[i]
      if (f && Math.abs(f.x - x) + Math.abs(f.y - y) + Math.abs(f.z - z) < CIC_PASSO) continue
      if (!f) { f = { m: new M(T.MARKER, mc.level) }; f.m.setRemainingFireTicks(20); CIC.foco[i] = f }
      f.x = x; f.y = y; f.z = z
      f.m.setPos(x, y, z)
      f.m['sdl$dynamicLightTick']()
      S.updateTracking(f.m)
    }
  } catch (e) { CIC.semFoco = true; console.warn('[Apocalypse] lanterna sem foco: ' + e) }
}

function cicPeca(J, pose, buf, luz, ov, nome) {
  var m = J.mc.getModelManager()['getModel(net.minecraft.resources.ResourceLocation)'](J.mod[nome])
  J.mc.getItemRenderer().render(J.pilha, J.Ctx.NONE, false, pose, buf, luz, ov, m)
}

function cicCorpo(R, pose, buf, luz, ent) {
  if (ent.isInvisible() || ent.isSpectator()) return
  var J = cicJ()
  if (J.iris != null && J.iris.isRenderingShadowPass()) return
  var v = cicVe(ent)
  if (v.l.length == 0) return
  var c = J.mc.gameRenderer.getMainCamera().getEntity(), d2 = 0
  if (c != null) { var dx = Number(c.getX()) - Number(ent.getX()), dy = Number(c.getY()) - Number(ent.getY()), dz = Number(c.getZ()) - Number(ent.getZ()); d2 = dx * dx + dy * dy + dz * dz }
  if (d2 > CIC_LONGE) return
  var ov = Number(ent.hurtTime) > 0 ? 196608 : 655360
  pose.pushPose()
  R.getModel().body.translateAndRotate(pose)
  pose.pushPose()
  pose.translate(0, 10.85 / 16, 0)
  pose.scale(1, -1, -1)
  cicPeca(J, pose, buf, luz, ov, 'cuerpo')
  pose.popPose()
  if (d2 < CIC_PERTO) for (var i = 0; i < v.l.length && i < CIC_LUGAR.length; i++) {
    var n = v.l[i], q = CIC_LUGAR[i]
    pose.pushPose()
    pose.translate(q[0] / 16, (q[1] - 1.6) / 16, q[2] / 16)
    if (q[3] != 0) pose.mulPose(J.Eixo.YP.rotationDegrees(q[3]))
    pose.scale(CIC_ESCALA, -CIC_ESCALA, -CIC_ESCALA)
    pose.translate(0, (8 - CIC_TOPO[n]) / 16, 0)
    cicPeca(J, pose, buf, n == 'linterna' && v.acesa ? 15728880 : luz, ov, n)
    pose.popPose()
  }
  pose.popPose()
}

if (Platform.isClientEnvironment()) {
  ForgeModEvents.onEvent('net.minecraftforge.client.event.ModelEvent$RegisterAdditional', event => {
    try { var J = cicJ(); for (var n in J.mod) event.register(J.mod[n]) } catch (e) { cicErro(e) }
  })
  ForgeModEvents.onEvent('net.minecraftforge.client.event.EntityRenderersEvent$AddLayers', event => {
    try {
      var Base = Java.loadClass('net.minecraft.client.renderer.entity.layers.RenderLayer'), tipos = ['default', 'slim']
      tipos.forEach(function (t) {
        var R = event.getSkin(t)
        R.addLayer(new JavaAdapter(Base, {
          m_6494_: function (pose, buf, luz, ent, a, b, pt, idade, yaw, pitch) {   // RenderLayer.render
            if (CIC.erro || !global.CINTURON || global.CINTURON_CORPO_OFF) return
            try { cicCorpo(R, pose, buf, luz, ent) } catch (e) { cicErro(e) }
          }
        }, R))
      })
    } catch (e) { cicErro(e) }
  })
  // Luz da lanterna: Sodium Dynamic Lights, no próprio jogador. Sem o mod, só o vidro fica aceso
  ForgeModEvents.onEvent('net.minecraftforge.fml.event.lifecycle.FMLClientSetupEvent', event => {
    try {
      var H = Java.loadClass('toni.sodiumdynamiclights.api.DynamicLightHandlers'), D = Java.loadClass('toni.sodiumdynamiclights.api.DynamicLightHandler'), T = Java.loadClass('net.minecraft.world.entity.EntityType'), I = Java.loadClass('java.lang.Integer')
      H['registerDynamicLightHandler(net.minecraft.world.entity.EntityType,toni.sodiumdynamiclights.api.DynamicLightHandler)'](T.PLAYER, D.makeHandler(
        function (p) { try { return I.valueOf(global.CINTURON && cicVe(p).acesa ? '13' : '0') } catch (e) { return I.valueOf('0') } }, function (p) { return false }))
    } catch (e) { console.warn('[Apocalypse] lanterna sem luz dinamica: ' + e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ClientTickEvent', event => {
    if (String(event.phase) == 'END' && global.CINTURON) cicFoco()
  })
}
