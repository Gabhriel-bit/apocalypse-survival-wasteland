// Apocalypse Survival - W.I.T.H.E.R. War Drone (26.12.6.0): o Wither como robô voador.
//   Aqui: bloco do núcleo, dano (blindagem reativa) e o desenho do robô no cliente.
//   server_scripts/drone_wither.js: invocação, receitas, escala por dia. client_scripts/drone_wither.js: JEI.
//   drone_wither_modelo.js, texturas e o modelo do bloco: scripts/gen_drone_wither.py. Documentação: docs/DRONE_WITHER.md.
//
// O modelo entra sem mod novo: o evento RegisterRenderers do Forge troca o renderizador do minecraft:wither por um
// EntityRenderer escrito aqui (JavaAdapter do Rhino). Só roda para o Wither, sem custo para os outros mobs. Se algo
// falhar na criação, volta o renderizador vanilla, que usa a textura de reserva do pack Ambiente.
// Regras do Rhino: var nas funções, nada de Math.PI (undefined), tempo por Date.now().

StartupEvents.registry('block', event => {
  event.create('war_drone_core')
    .displayName('W.I.T.H.E.R. Drone Core')
    .model('kubejs:block/war_drone_core')
    .soundType('netherite_block')
    .hardness(5)
    .resistance(1200)
    .lightLevel(0.4)
    .requiresTool(true)
    .tagBlock('minecraft:mineable/pickaxe')
    .notSolid()
    .defaultCutout()
    .item(item => {
      item.rarity('epic')
      item.maxStackSize(1)
      item.tooltip(Text.translate('apocalypse.avisos.weaponized_infantry_tracking_heavy_extermination_rig'))
      item.tooltip(Text.translate('apocalypse.avisos.launch_build_the_3x3_airframe_flat'))
      item.tooltip(Text.translate('apocalypse.avisos.center_steel_casing_mekanism'))
      item.tooltip(Text.translate('apocalypse.avisos.sides_4_blocks_of_steel_any'))
      item.tooltip(Text.translate('apocalypse.avisos.corners_4_encased_fans_create'))
      item.tooltip(Text.translate('apocalypse.avisos.it_explodes_on_startup_and_breaks'))
    })
})

// Dano depois da armadura: a blindagem reativa (teto por segundo) está em global.apocDroneDano (server_scripts)
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingDamageEvent', event => {
  try {
    if (global.apocDroneDano == null) return
    var alvo = event.getEntity()
    if (String(alvo.type) != 'minecraft:wither' || alvo.getLevel().isClientSide()) return
    global.apocDroneDano(event, alvo)
  } catch (e) {
    console.error('[Apocalypse] drone: dano: ' + e)
  }
})

// ------------------------------------------------------------------ cliente
const WD_RAD = 0.017453292
const WD_LUZ = 15728880
const WD_OV_NADA = 655360      // OverlayTexture: sem efeito (v = 10)
const WD_OV_DANO = 196608      // vermelho de dano (v = 3)
const WD_OV_BRANCO = 655370    // pisca branco (u = 10) durante a partida
var WD = { j: null, raiz: null, p: {}, erro: false, voo: {} }

function wdClasses() {
  if (WD.j) return WD.j
  var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  WD.j = {
    RenderType: Java.loadClass('net.minecraft.client.renderer.RenderType'),
    Axis: Java.loadClass('com.mojang.math.Axis'),
    cor: new RL('kubejs', 'textures/entity/war_drone.png'),
    brilho: new RL('kubejs', 'textures/entity/war_drone_glow.png'),
    escudo: new RL('kubejs', 'textures/entity/war_drone_shield.png')
  }
  return WD.j
}

// monta o ModelPart a partir de global.WAR_DRONE_MODELO (uma vez só)
function wdModelo() {
  if (WD.raiz) return WD.raiz
  var Mesh = Java.loadClass('net.minecraft.client.model.geom.builders.MeshDefinition')
  var Cubos = Java.loadClass('net.minecraft.client.model.geom.builders.CubeListBuilder')
  var Pose = Java.loadClass('net.minecraft.client.model.geom.PartPose')
  var Camada = Java.loadClass('net.minecraft.client.model.geom.builders.LayerDefinition')
  var dados = global.WAR_DRONE_MODELO
  var mesh = new Mesh()
  var defs = {}
  dados.partes.forEach(function (p) {
    var b = Cubos.create()
    p[4].forEach(function (c) { b = b.texOffs(c[0], c[1]).addBox(c[2], c[3], c[4], c[5], c[6], c[7]) })
    var pai = p[1] == null ? mesh.getRoot() : defs[p[1]]
    defs[p[0]] = pai.addOrReplaceChild(p[0], b, Pose.offsetAndRotation(p[2][0], p[2][1], p[2][2], p[3][0], p[3][1], p[3][2]))
  })
  var raiz = Camada.create(mesh, dados.atlas, dados.atlas).bakeRoot()
  dados.partes.forEach(function (p) {
    WD.p[p[0]] = (p[1] == null ? raiz : WD.p[p[1]]).getChild(p[0])
  })
  WD.raiz = raiz
  return raiz
}

// Estado de voo de cada drone, somado quadro a quadro: girar por relógio x velocidade faz o ângulo saltar quando a velocidade muda.
// rotor e luz: ângulos já andados. frente e lado: inclinação, que segue a velocidade com atraso
function wdVoo(e, agora, corpo, giro, pisca, morto) {
  var id = String(e.getId()), v = WD.voo[id], tick = Number(e.tickCount), x = Number(e.getX()), z = Number(e.getZ())
  if (!v || tick < v.tick) {
    if (Object.keys(WD.voo).length > 16) WD.voo = {}       // drones que já se foram
    v = WD.voo[id] = { t: agora, tick: tick, x: x, z: z, vx: 0, vz: 0, rotor: 0, luz: 0, frente: 0, lado: 0 }
  }
  var dt = Math.max(0, Math.min(0.1, (agora - v.t) / 1000)), n = tick - v.tick
  v.t = agora
  if (n > 0) { v.vx = (x - v.x) / n; v.vz = (z - v.z) / n; v.x = x; v.z = z; v.tick = tick }
  var a = corpo * WD_RAD, sa = Math.sin(a), ca = Math.cos(a), k = 1 - Math.exp(-dt * 4)
  var frente = morto ? 0 : wdLimita((v.vz * ca - v.vx * sa) * 0.9, 0.3), lado = morto ? 0 : wdLimita((v.vx * ca + v.vz * sa) * 0.9, 0.3)
  v.rotor = (v.rotor + giro * dt) % 6.2831853
  v.luz = (v.luz + pisca * dt) % 6.2831853
  v.frente += (frente - v.frente) * k
  v.lado += (lado - v.lado) * k
  return v
}
function wdLimita(v, m) { return v > m ? m : v < -m ? -m : v }

function wdDesenha(e, pt, pose, buf, luz) {
  var J = wdClasses()
  var raiz = wdModelo()
  var P = WD.p
  var agora = Date.now() % 3600000
  var s = agora / 1000
  var invul = Number(e.getInvulnerableTicks())
  var partida = invul > 0 ? Math.min(1, Math.max(0, 1 - (invul - pt) / 220)) : 1        // 0 -> 1 enquanto o drone liga
  var morto = Number(e.deathTime)
  var raiva = e.isPowered()
  e.noCulling = true                                     // o robô é bem mais largo que a caixa de colisão

  // mira: cabeça no alvo principal, cada torreta no seu alvo (os mesmos ângulos das 3 cabeças do Wither)
  var corpo = Number(e.getVisualRotationYInDegrees())
  P.head.yRot = (Number(e.getViewYRot(pt)) - corpo) * WD_RAD
  // rotores: aceleram na partida, param aos poucos na queda
  var giro = invul > 0 ? 26 * partida * partida : (morto > 0 ? 26 * Math.max(0.15, 1 - (morto + pt) / 20) : 26)
  var voo = wdVoo(e, agora, corpo, giro, 4 + partida * 26, morto > 0)
  // a cabeça e as torretas descontam a inclinação do casco: a mira não muda
  P.head.xRot = invul > 0 ? 0.5 * (1 - partida) : Number(e.getViewXRot(pt)) * WD_RAD - voo.frente
  P.turret_r.yRot = (Number(e.getHeadYRot(0)) - corpo) * WD_RAD
  P.turret_r.xRot = invul > 0 ? 0.6 * (1 - partida) : Number(e.getHeadXRot(0)) * WD_RAD - voo.frente
  P.turret_l.yRot = (Number(e.getHeadYRot(1)) - corpo) * WD_RAD
  P.turret_l.xRot = invul > 0 ? 0.6 * (1 - partida) : Number(e.getHeadXRot(1)) * WD_RAD - voo.frente

  // casco inclinado para onde voa, com o balanço por cima; a cauda fica para trás
  global.WAR_DRONE_MODELO.rotores.forEach(function (r, i) { P[r].yRot = (i % 2 == 0 ? 1 : -1) * voo.rotor })
  var tremor = raiva ? Math.sin(s * 31) * 0.02 : 0
  P.hull.xRot = 0.06 + voo.frente + Math.sin(s * 1.7) * 0.05 + tremor
  P.hull.zRot = voo.lado + Math.sin(s * 1.1) * 0.06 + (raiva ? Math.sin(s * 23) * 0.02 : 0)
  P.tail1.xRot = 0.2 + voo.frente * 0.5 + Math.sin(s * 1.9) * 0.12
  P.tail2.xRot = 0.24 + Math.sin(s * 1.9 - 0.7) * 0.16
  P.tail3.xRot = 0.28 + Math.sin(s * 1.9 - 1.4) * 0.2
  P.tail2.zRot = voo.lado * 0.5 + Math.sin(s * 1.3) * 0.1

  pose.pushPose()
  pose.translate(0, Math.sin(s * 2.1) * 0.08 * partida, 0)
  pose.mulPose(J.Axis.YP.rotationDegrees(180 - corpo))
  if (morto > 0) {                                       // cai girando
    var q = Math.min(1, (morto + pt) / 20)
    q = q * q                                              // começa devagar e embala
    pose.mulPose(J.Axis.YP.rotationDegrees(q * 220))
    pose.mulPose(J.Axis.ZP.rotationDegrees(q * 75))
  }
  var esc = 0.65 + 0.35 * partida
  pose.scale(-esc, -esc, esc)
  pose.translate(0, -1.501, 0)

  var ov = WD_OV_NADA
  if (Number(e.hurtTime) > 0 || morto > 0) ov = WD_OV_DANO
  else if (invul > 0 && Math.floor(invul / (invul > 80 ? 10 : 5)) % 2 == 1) ov = WD_OV_BRANCO
  raiz.render(pose, buf.getBuffer(J.RenderType.entityCutoutNoCull(J.cor)), luz, ov)
  // luzes: piscam ao ligar e falham quando está danificado
  var aceso = morto > 0 ? false : invul > 0 ? Math.sin(voo.luz) > 0 - partida : !(raiva && Math.sin(s * 17) > 0.93)
  if (aceso) raiz.render(pose, buf.getBuffer(J.RenderType.eyes(J.brilho)), WD_LUZ, WD_OV_NADA)
  if (raiva && morto == 0) {                             // escudo do Wither com menos da metade da vida
    pose.translate(0, -0.55, 0)
    pose.scale(1.07, 1.07, 1.07)
    pose.translate(0, 0.55, 0)
    raiz.render(pose, buf.getBuffer(J.RenderType.energySwirl(J.escudo, (s * 0.12) % 1, (s * 0.2) % 1)), luz, WD_OV_NADA, 0.55, 0.55, 0.55, 1)
  }
  pose.popPose()
}

// nomes SRG de EntityRenderer (o JavaAdapter gera a classe com os nomes reais do jogo): m_7392_ = render,
// m_5478_ = getTextureLocation
function wdRenderizador(ctx) {
  try {
    wdModelo()
    var Base = Java.loadClass('net.minecraft.client.renderer.entity.EntityRenderer')
    var r = new JavaAdapter(Base, {
      m_7392_: function (e, yaw, pt, pose, buf, luz) {
        try {
          wdDesenha(e, Number(pt), pose, buf, luz)
        } catch (err) {
          if (!WD.erro) { WD.erro = true; console.error('[Apocalypse] drone: desenho: ' + err) }
        }
      },
      m_5478_: function (e) { return wdClasses().cor }
    }, ctx)
    console.info('[Apocalypse] drone: renderizador do War Drone pronto')
    return r
  } catch (err) {
    console.error('[Apocalypse] drone: renderizador falhou, fica o modelo vanilla: ' + err)
    var Vanilla = Java.loadClass('net.minecraft.client.renderer.entity.WitherBossRenderer')
    return new Vanilla(ctx)
  }
}

function wdRegistra(event) {
  var Tipos = Java.loadClass('net.minecraft.world.entity.EntityType')
  event.registerEntityRenderer(Tipos.WITHER, function (ctx) { return wdRenderizador(ctx) })
}

if (Platform.isClientEnvironment()) {
  ForgeModEvents.onEvent('net.minecraftforge.client.event.EntityRenderersEvent$RegisterRenderers', event => {
    try { wdRegistra(event) } catch (err) { console.error('[Apocalypse] drone: registro do renderizador: ' + err) }
  })
}
