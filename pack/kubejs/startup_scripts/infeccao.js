// Apocalypse Survival - visual 3D da infecção no jogador (26.12.7.0). Documentação: docs/INFECCAO.md.
//   Aqui: desenho no cliente (corpo, primeira pessoa, borda da tela e partículas).
//   server_scripts/infeccao.js: manda a fase de cada jogador para todos (o vanilla só conta os efeitos ao próprio dono).
//   client_scripts/infeccao.js: recebe a lista. infeccao_modelo.js e texturas: scripts/gen_infeccao.py.
//
// Sem mod novo: o evento AddLayers do Forge põe uma RenderLayer (JavaAdapter do Rhino) nos dois renderizadores do
// jogador (clássico e slim). Cada membro tem peças em relevo (ModelPart) que copiam a pose do membro do modelo, então
// seguem qualquer animação (andar, agachar, mirar com o TaCZ). A primeira pessoa usa o RenderArmEvent, que o vanilla, o
// TaCZ e o Create disparam. Sem jogador infectado por perto o custo é uma comparação por jogador desenhado.
// Se algo falhar, o erro sai uma vez no log e o desenho desliga; o jogo segue normal.
// Regras do Rhino: var nas funções, nada de const/let dentro do if do cliente, tempo por Date.now().

const INF_LUZ = 15728880
const INF_OV_NADA = 655360          // OverlayTexture: sem efeito
const INF_OV_DANO = 196608          // vermelho de dano
const INF_LONGE = 28 * 28           // além disso (em blocos²) só a pintura da pele, sem relevo
const INF_MEMBROS = ['head', 'body', 'right_arm', 'left_arm', 'right_leg', 'left_leg']
// membro -> [u, v, x, y, z, w, h, d, folga da camada de cima da skin]; braços: x e w da skin clássica
const INF_CAIXA = {
  head: [0, 0, -4, -8, -4, 8, 8, 8, 0.5], body: [16, 16, -4, 0, -2, 8, 12, 4, 0.25],
  right_arm: [40, 16, -3, -2, -2, 4, 12, 4, 0.25], left_arm: [32, 48, -1, -2, -2, 4, 12, 4, 0.25],
  right_leg: [0, 16, -2, 0, -2, 4, 12, 4, 0.25], left_leg: [16, 48, -2, 0, -2, 4, 12, 4, 0.25]
}
// camada de cima da skin: canto do UV (as mesmas medidas do membro)
const INF_CAMADA = { head: [32, 0], body: [16, 32], right_arm: [40, 32], left_arm: [48, 48], right_leg: [0, 32], left_leg: [0, 48] }

var INF = { vivos: {}, qtd: 0, j: null, kits: {}, skins: {}, texturas: [], tick: 0, borda: 0, hora: 0, dentro: false, erros: {}, esp: { j: null, dado: null, dono: null, posta: null, real: null } }

function infErro(onde, e) {
  if (INF.erros[onde]) return
  INF.erros[onde] = true
  console.error('[Apocalypse] infeccao: ' + onde + ': ' + e)
}

function infClasses() {
  if (INF.j) return INF.j
  var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var j = {
    mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(),
    RL: RL,
    RenderType: Java.loadClass('net.minecraft.client.renderer.RenderType'),
    RS: Java.loadClass('com.mojang.blaze3d.systems.RenderSystem'),
    Slot: Java.loadClass('net.minecraft.world.entity.EquipmentSlot'),
    relevo: new RL('kubejs', 'textures/entity/infeccao/relevo.png'),
    olhos: new RL('kubejs', 'textures/entity/infeccao/olhos.png'),
    borda: new RL('kubejs', 'textures/gui/infeccao_borda.png'),
    pele: {}, iris: null
  }
  for (var f = 1; f <= 4; f++) {
    j.pele[f + 'largo'] = new RL('kubejs', 'textures/entity/infeccao/pele_' + f + '_largo.png')
    j.pele[f + 'slim'] = new RL('kubejs', 'textures/entity/infeccao/pele_' + f + '_slim.png')
  }
  // no passo de sombra do shader só o corpo do jogador conta: pular o relevo ali corta metade do custo
  try { j.iris = Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance() } catch (e) { j.iris = null }
  INF.j = j
  return j
}

// ------------------------------------------------------------------ modelo
// Um ModelPart com todas as peças do membro que passam no filtro. folga: quanto sair da pele (camada de cima da skin)
function infMonta(pecas, folga, filtro) {
  var Mesh = Java.loadClass('net.minecraft.client.model.geom.builders.MeshDefinition')
  var Cubos = Java.loadClass('net.minecraft.client.model.geom.builders.CubeListBuilder')
  var Pose = Java.loadClass('net.minecraft.client.model.geom.PartPose')
  var Camada = Java.loadClass('net.minecraft.client.model.geom.builders.LayerDefinition')
  var mesh = new Mesh()
  var raiz = mesh.getRoot()
  var n = 0
  pecas.forEach(function (p) {
    if (!filtro(p)) return
    var c = p[9]
    var b = Cubos.create().texOffs(p[8][0], p[8][1]).addBox(c[0], c[1], c[2], c[3], c[4], c[5])
    raiz.addOrReplaceChild('p' + n, b, Pose.offsetAndRotation(p[5][0] + p[7][0] * folga, p[5][1] + p[7][1] * folga,
      p[5][2] + p[7][2] * folga, p[6][0], p[6][1], p[6][2]))
    n++
  })
  if (n == 0) return null
  return Camada.create(mesh, global.INFECCAO_MODELO.atlas, global.INFECCAO_MODELO.atlas).bakeRoot()
}

// Caixa do membro com a pintura, um pouco maior que ele. A folga vem da escala da peça (com CubeDeformation o Rhino acha
// as sobrecargas de addBox ambíguas).
function infPele(membro, slim, folga) {
  var Mesh = Java.loadClass('net.minecraft.client.model.geom.builders.MeshDefinition')
  var Cubos = Java.loadClass('net.minecraft.client.model.geom.builders.CubeListBuilder')
  var Pose = Java.loadClass('net.minecraft.client.model.geom.PartPose')
  var Camada = Java.loadClass('net.minecraft.client.model.geom.builders.LayerDefinition')
  var c = INF_CAIXA[membro]
  var braco = slim && membro.indexOf('arm') > 0
  var x = braco && membro == 'right_arm' ? -2 : c[2]
  var w = braco ? 3 : c[5], h = c[6], d = c[7], f = 2 * (folga + 0.035)
  var mesh = new Mesh()
  mesh.getRoot().addOrReplaceChild('pele', Cubos.create().texOffs(c[0], c[1]).addBox(-w / 2, -h / 2, -d / 2, w, h, d),
    Pose.offset(x + w / 2, c[3] + h / 2, c[4] + d / 2))
  var raiz = Camada.create(mesh, 64, 64).bakeRoot()
  var pele = raiz.getChild('pele')
  pele.xScale = (w + f) / w
  pele.yScale = (h + f) / h
  pele.zScale = (d + f) / d
  return raiz
}

// As peças de um membro numa fase. Fica em cache: são no máximo 6 membros x 4 fases x 2 skins x 2 folgas.
function infMembro(membro, fase, slim, cheia) {
  var braco = membro.indexOf('arm') > 0
  var chave = membro + fase + (braco && slim ? 's' : 'l') + (cheia ? 'c' : '')
  if (INF.kits[chave]) return INF.kits[chave]
  var folga = cheia ? INF_CAIXA[membro][8] : 0
  var M = global.INFECCAO_MODELO
  var lista = (braco ? (slim ? M.slim : M.largo) : M.comum).filter(function (p) { return p[0] == membro && p[1] <= fase && fase <= p[2] })
  var k = {
    nome: membro,
    pele: infPele(membro, slim, 0),
    fora: cheia ? infPele(membro, slim, folga) : null,
    g0: infMonta(lista, folga, function (p) { return p[3] == 0 }),
    g1: infMonta(lista, folga, function (p) { return p[3] == 1 }),
    g2: infMonta(lista, folga, function (p) { return p[3] == 2 }),
    luz: infMonta(lista, folga, function (p) { return p[4] == 1 })
  }
  INF.kits[chave] = k
  return k
}

// Quais membros têm a camada de cima da skin desenhada (casaco, mangas, capuz): lê a textura uma vez por skin, para o
// relevo sair por cima da roupa e não ficar escondido. Devolve { membro: true/false, vazio: pixels sem roupa }.
function infCamadas(loc) {
  var chave = String(loc)
  if (INF.skins[chave]) return INF.skins[chave]
  var J = infClasses()
  var r = { vazio: null, fora: {} }
  try {
    var GL = Java.loadClass('org.lwjgl.opengl.GL11')
    var Img = Java.loadClass('com.mojang.blaze3d.platform.NativeImage')
    J.RS.bindTexture(J.mc.getTextureManager().getTexture(loc).getId())
    var w = Number(GL.glGetTexLevelParameteri(3553, 0, 4096)), h = Number(GL.glGetTexLevelParameteri(3553, 0, 4097))
    var img = new Img(w, h, false)
    img.downloadTexture(0, false)
    var e = w / 64
    var vazio = []
    INF_MEMBROS.forEach(function (m) {
      var o = INF_CAMADA[m], c = INF_CAIXA[m], cheios = 0, total = 0
      if (h < w) { r[m] = m == 'head' ; return }        // skin antiga 64x32: só o chapéu
      for (var y = 0; y < c[6]; y += 2) {
        for (var x = 0; x < 2 * (c[5] + c[7]); x += 2) {
          total++
          if (Number(img.getLuminanceOrAlpha(Math.floor((o[0] + x) * e), Math.floor((o[1] + c[7] + y) * e))) != 0) cheios++
        }
      }
      r[m] = cheios > total * 0.25
      if (!r[m]) return
      for (var v = 0; v < c[6] + c[7]; v++) {
        for (var u = 0; u < 2 * (c[5] + c[7]); u++) {
          if (Number(img.getLuminanceOrAlpha(Math.floor((o[0] + u) * e), Math.floor((o[1] + v) * e))) == 0) vazio.push([c[0] + u, c[1] + v])
        }
      }
    })
    r.vazio = vazio
    img.close()
  } catch (err) {
    infErro('skin', err)
    INF_MEMBROS.forEach(function (m) { r[m] = true })
  }
  INF.skins[chave] = r
  return r
}

// Pintura da roupa (camada de cima): a textura da fase sem os pixels em que a skin não tem roupa. Sem o recorte, uma manga
// curta deixaria uma película boiando em volta do braço. Uma textura por skin e fase, feita na primeira vez.
function infFora(camadas, fase, slim) {
  var J = infClasses()
  var nome = fase + (slim ? 'slim' : 'largo')
  if (camadas.vazio == null || camadas.vazio.length == 0) return J.pele[nome]
  if (camadas.fora[nome]) return camadas.fora[nome]
  camadas.fora[nome] = J.pele[nome]            // se algo abaixo falhar, fica a pintura sem recorte
  var Img = Java.loadClass('com.mojang.blaze3d.platform.NativeImage')
  var Din = Java.loadClass('net.minecraft.client.renderer.texture.DynamicTexture')
  var fluxo = J.mc.getResourceManager().open(J.pele[nome])
  var img = Img.read(fluxo)
  fluxo.close()
  var k = Number(img.getWidth()) / 64
  camadas.vazio.forEach(function (p) {
    for (var y = 0; y < k; y++) for (var x = 0; x < k; x++) img.setPixelRGBA(p[0] * k + x, p[1] * k + y, 0)
  })
  var loc = new J.RL('kubejs', 'infeccao/roupa_' + INF.texturas.length)
  // reset() só registra a textura com esse nome. TextureManager.register faria o mesmo, mas o Rhino acha as versões ambíguas
  new Din(img).reset(J.mc.getTextureManager(), J.mc.getResourceManager(), loc, null)
  INF.texturas.push(loc)
  camadas.fora[nome] = loc
  return loc
}

// ------------------------------------------------------------------ estado por jogador
// Lista vinda do servidor: [{ u: uuid, i: id da entidade, f: fase }]
global.apocInfeccaoRecebe = function (lista) {
  var novo = {}
  var n = 0
  lista.forEach(function (a) {
    var v = INF.vivos[a.u]
    // a lista vem inteira a cada mudança: quem não mudou fica com o mesmo objeto (peças e texturas juntas)
    novo[a.u] = v && v.fase == a.f && v.id == a.i ? v : { id: a.i, fase: a.f, partes: null, pele: null, fora: null }
    n++
  })
  INF.vivos = novo
  INF.qtd = n
}

global.apocInfeccaoFase = function (uuid) { return INF.vivos[uuid] ? INF.vivos[uuid].fase : 0 }

function infVeste(p, slot) {
  var s = p.getItemBySlot(slot)
  return !s.isEmpty() && String(s.getItem().id).indexOf('elytra') < 0
}

// A cada 4 ticks: monta as peças de quem está infectado e por perto, vê a armadura e solta as partículas
function infAtualiza(mc) {
  var J = infClasses()
  var Partes = Java.loadClass('net.minecraft.world.entity.player.PlayerModelPart')
  var cam = mc.gameRenderer.getMainCamera().getEntity()
  for (var u in INF.vivos) {
    var v = INF.vivos[u]
    var p = mc.level.getEntity(v.id)
    if (p == null || String(p.getStringUuid()) != u) { v.partes = null; continue }
    var slim = String(p.getModelName()) == 'slim'
    var cam2 = infCamadas(p.getSkinTextureLocation())
    var lig = {
      head: cam2.head && p.isModelPartShown(Partes.HAT), body: cam2.body && p.isModelPartShown(Partes.JACKET),
      right_arm: cam2.right_arm && p.isModelPartShown(Partes.RIGHT_SLEEVE), left_arm: cam2.left_arm && p.isModelPartShown(Partes.LEFT_SLEEVE),
      right_leg: cam2.right_leg && p.isModelPartShown(Partes.RIGHT_PANTS_LEG), left_leg: cam2.left_leg && p.isModelPartShown(Partes.LEFT_PANTS_LEG)
    }
    var cabeca = infVeste(p, J.Slot.HEAD), peito = infVeste(p, J.Slot.CHEST), calca = infVeste(p, J.Slot.LEGS)
    var partes = {}
    INF_MEMBROS.forEach(function (m) {
      var k = infMembro(m, v.fase, slim, lig[m])
      var coberto = m == 'head' ? cabeca : m.indexOf('leg') > 0 ? calca : peito
      partes[m] = { k: k, g1: !coberto, g2: !peito && !calca }
    })
    v.pele = J.pele[v.fase + (slim ? 'slim' : 'largo')]
    try { v.fora = infFora(cam2, v.fase, slim) } catch (e) { infErro('roupa', e); v.fora = v.pele }
    v.partes = partes
    if (v.fase >= 3 && !p.isInvisible() && !p.isSpectator()) infParticulas(mc, p, v.fase, cam)
  }
}

function infParticulas(mc, p, fase, cam) {
  if (String(p.getStringUuid()) == String(mc.player.getStringUuid()) && mc.options.getCameraType().isFirstPerson()) return
  if (fase == 3 && Math.random() > 0.28) return
  if (INF.po == null) {
    var Po = Java.loadClass('net.minecraft.core.particles.DustParticleOptions')
    var V3 = Java.loadClass('org.joml.Vector3f')
    INF.po = [new Po(new V3(0.42, 0.50, 0.20), 0.7), new Po(new V3(0.34, 0.06, 0.06), 0.6)]
    INF.mosca = Java.loadClass('net.minecraft.core.particles.ParticleTypes').MYCELIUM
  }
  var n = fase == 3 ? 1 : 2
  for (var i = 0; i < n; i++) {
    var a = Math.random() * 6.2831853, r = 0.28 + Math.random() * 0.25
    var x = Number(p.getX()) + Math.cos(a) * r, z = Number(p.getZ()) + Math.sin(a) * r
    var y = Number(p.getY()) + (p.isCrouching() ? 0.3 : 0.5) + Math.random() * 1.2
    mc.level.addParticle(INF.po[Math.random() < 0.65 ? 0 : 1], x, y, z, 0, -0.02, 0)
    if (fase == 4 && Math.random() < 0.6) mc.level.addParticle(INF.mosca, x, y + 0.4, z, 0, 0, 0)
  }
}

// ------------------------------------------------------------------ desenho
// partes: [[peças do membro, osso do modelo]]. Um passe por textura (pele, roupa, relevo): trocar de textura a cada membro
// custaria o triplo de chamadas de desenho.
function infDesenha(J, v, partes, pose, buf, luz, ov, relevo) {
  var i, k, osso
  var vc = buf.getBuffer(J.RenderType.entityTranslucent(v.pele))
  for (i = 0; i < partes.length; i++) {
    osso = partes[i][1]
    if (!osso.visible) continue
    k = partes[i][0].k
    k.pele.copyFrom(osso)
    k.pele.render(pose, vc, luz, ov)
  }
  vc = null
  for (i = 0; i < partes.length; i++) {
    osso = partes[i][1]
    k = partes[i][0].k
    if (!osso.visible || !k.fora) continue
    if (vc == null) vc = buf.getBuffer(J.RenderType.entityTranslucent(v.fora))
    k.fora.copyFrom(osso)
    k.fora.render(pose, vc, luz, ov)
  }
  if (!relevo) return
  vc = buf.getBuffer(J.RenderType.entityCutoutNoCull(J.relevo))
  for (i = 0; i < partes.length; i++) {
    osso = partes[i][1]
    if (!osso.visible) continue
    k = partes[i][0].k
    if (k.g0) { k.g0.copyFrom(osso); k.g0.render(pose, vc, luz, ov) }
    if (k.g1 && partes[i][0].g1) { k.g1.copyFrom(osso); k.g1.render(pose, vc, luz, ov) }
    if (k.g2 && partes[i][0].g2) { k.g2.copyFrom(osso); k.g2.render(pose, vc, luz, ov) }
  }
}

function infCorpo(renderizador, pose, buf, luz, ent) {
  var v = INF.vivos[String(ent.getStringUuid())]
  if (!v || !v.partes || Number(ent.getId()) != v.id || ent.isInvisible() || Number(ent.deathTime) > 0) return
  var J = infClasses()
  if (J.iris != null && J.iris.isRenderingShadowPass()) return
  var M = renderizador.getModel()
  var ov = Number(ent.hurtTime) > 0 ? INF_OV_DANO : INF_OV_NADA
  var c = J.mc.gameRenderer.getMainCamera().getEntity()
  var perto = true
  if (c != null) {
    var dx = Number(c.getX()) - Number(ent.getX()), dy = Number(c.getY()) - Number(ent.getY()), dz = Number(c.getZ()) - Number(ent.getZ())
    perto = dx * dx + dy * dy + dz * dz < INF_LONGE
  }
  var q = v.partes
  infDesenha(J, v, [[q.head, M.head], [q.body, M.body], [q.right_arm, M.rightArm], [q.left_arm, M.leftArm], [q.right_leg, M.rightLeg],
    [q.left_leg, M.leftLeg]], pose, buf, luz, ov, perto)
  var olhos = v.partes.head.k.luz
  if (olhos && M.head.visible) {
    olhos.copyFrom(M.head)
    olhos.render(pose, buf.getBuffer(J.RenderType.eyes(J.olhos)), INF_LUZ, INF_OV_NADA)
  }
}

// m_6494_ = RenderLayer.render (o JavaAdapter gera a classe com os nomes reais do jogo)
function infCamada(renderizador) {
  var Base = Java.loadClass('net.minecraft.client.renderer.entity.layers.RenderLayer')
  var camada = new JavaAdapter(Base, {
    m_6494_: function (pose, buf, luz, ent, a, b, pt, idade, yaw, pitch) {
      if (INF.qtd == 0 || INF.erros.corpo) return
      try { infCorpo(renderizador, pose, buf, luz, ent) } catch (e) { infErro('corpo', e) }
    }
  }, renderizador)
  renderizador.addLayer(camada)
}

// Primeira pessoa: desenha o braço normal (chamada de volta, que o INF.dentro deixa passar) e a infecção por cima
function infBraco(event) {
  if (INF.qtd == 0 || INF.dentro || INF.erros.braco) return
  var p = event.getPlayer()
  var v = INF.vivos[String(p.getStringUuid())]
  if (!v || !v.partes) return
  var J = infClasses()
  var direito = String(event.getArm()) == 'RIGHT'
  var pose = event.getPoseStack(), buf = event.getMultiBufferSource(), luz = event.getPackedLight()
  var r = J.mc.getEntityRenderDispatcher().getRenderer(p)
  INF.dentro = true
  try {
    if (direito) r.renderRightHand(pose, buf, luz, p)
    else r.renderLeftHand(pose, buf, luz, p)
  } finally {
    INF.dentro = false
  }
  event.setCanceled(true)
  var M = r.getModel()
  infDesenha(J, v, [direito ? [v.partes.right_arm, M.rightArm] : [v.partes.left_arm, M.leftArm]], pose, buf, luz, INF_OV_NADA, true)
}

// Borda esverdeada: só nas fases 3 e 4, com o centro da tela livre
function infBorda(event) {
  var J = infClasses()
  var agora = Date.now()
  var dt = Math.min(0.25, (agora - INF.hora) / 1000)
  INF.hora = agora
  var fase = J.mc.player == null ? 0 : global.apocInfeccaoFase(String(J.mc.player.getStringUuid()))
  var alvo = fase == 4 ? 0.70 + 0.08 * Math.sin(agora % 6283 / 1000 * 2) : fase == 3 ? 0.42 : 0
  INF.borda += (alvo - INF.borda) * Math.min(1, dt * 2)
  if (INF.borda < 0.01) return
  var g = event.getGuiGraphics()
  var w = event.getWindow().getGuiScaledWidth(), h = event.getWindow().getGuiScaledHeight()
  J.RS.enableBlend()
  J.RS.defaultBlendFunc()
  J.RS.disableDepthTest()
  J.RS.depthMask(false)
  g.setColor(1, 1, 1, INF.borda)
  g.blit(J.borda, 0, 0, w, h, 0, 0, 256, 256, 256, 256)
  g.setColor(1, 1, 1, 1)
  J.RS.depthMask(true)
  J.RS.enableDepthTest()
}

// ------------------------------------------------------------------ espirais do efeito em primeira pessoa
// O jogo solta espirais da cor dos efeitos em volta de quem os tem. Em primeira pessoa elas nascem na frente da câmera e tapam a
// vista. A cor é um dado sincronizado do jogador (0 = sem espiral): aqui, só neste cliente e só em primeira pessoa, ela fica
// sem a parte da infecção. Os outros efeitos seguem com a cor deles, e em terceira pessoa ou para os outros jogadores nada muda.
const INF_EFEITO = 'effect.hordes.infected'

function infEspClasses() {
  if (INF.esp.j) return INF.esp.j
  INF.esp.j = {
    mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(),
    Lista: Java.loadClass('java.util.ArrayList'),
    Inteiro: Java.loadClass('java.lang.Integer'),
    Dado: Java.loadClass('net.minecraft.network.syncher.EntityDataAccessor'),
    Tipos: Java.loadClass('net.minecraft.network.syncher.EntityDataSerializers')
  }
  return INF.esp.j
}

// A cor das espirais, com a conta do próprio jogo: média dos efeitos visíveis, cada um valendo o seu nível; 0 = nenhuma.
// PotionUtils.getColor não serve: existe para item, poção e lista, e o KubeJS recusa a chamada por não saber escolher
function infCorDe(efeitos) {
  var it = efeitos.iterator(), r = 0, g = 0, b = 0, n = 0
  while (it.hasNext()) {
    var e = it.next()
    if (!e.isVisible()) continue
    var c = Number(e.getEffect().getColor()), k = Number(e.getAmplifier()) + 1
    r += k * (c >> 16 & 255); g += k * (c >> 8 & 255); b += k * (c & 255); n += k
  }
  return n == 0 ? 0 : Math.floor(r / n) << 16 | Math.floor(g / n) << 8 | Math.floor(b / n)
}

// a mesma cor, com folga de 1 por canal: o servidor soma os efeitos em outra ordem e pode arredondar diferente
function infMesmaCor(a, b) {
  return Math.abs((a >> 16 & 255) - (b >> 16 & 255)) <= 1 && Math.abs((a >> 8 & 255) - (b >> 8 & 255)) <= 1 && Math.abs((a & 255) - (b & 255)) <= 1
}

// o dado da cor é privado no jogo: acha-se pelo valor, uma vez por sessão. null enquanto a cor não chega do servidor
function infDadoDaCor(J, dados, cor) {
  var l = dados.getNonDefaultValues()
  if (l == null) return null
  for (var i = 0; i < l.size(); i++) {
    var d = l.get(i)
    // typeof de um Integer do Java é 'object' no Rhino: o tipo se vê pelo serializador
    if (d.serializer() == J.Tipos.INT && infMesmaCor(Number(d.value()), cor)) return new J.Dado(d.id(), d.serializer())
  }
  return null
}

function infEspirais(J) {
  var E = INF.esp, p = J.mc.player
  if (p == null || !p.hasEffect('hordes:infected')) { E.dono = null; return }
  var primeira = J.mc.options.getCameraType().isFirstPerson() && J.mc.getCameraEntity() == p
  if (E.dono != p) { E.dono = p; E.posta = null; E.real = null }
  if (!primeira && E.posta == null) return
  var dados = p.getEntityData(), outros = new J.Lista(), it = p.getActiveEffects().iterator(), e
  while (it.hasNext()) { e = it.next(); if (String(e.getDescriptionId()) != INF_EFEITO) outros.add(e) }
  if (E.dado == null) E.dado = infDadoDaCor(J, dados, infCorDe(p.getActiveEffects()))
  if (E.dado == null) return
  var agora = dados.get(E.dado)
  if (E.posta == null || Number(agora) != E.posta) E.real = agora        // veio do servidor
  // Integer.valueOf: um número solto do Rhino chegaria como Double, e o jogo fecharia ao ler o dado.
  // Vai como texto: com um número o KubeJS escolhe a versão de texto e manda "0.0", que não é inteiro
  var sem = infCorDe(outros)
  var quer = primeira ? J.Inteiro.valueOf(String(sem)) : E.real
  E.posta = primeira ? sem : null
  if (Number(agora) != Number(quer)) dados.set(E.dado, quer)
}

function infTick() {
  if (INF.qtd == 0 || INF.erros.tick) return
  INF.tick++
  if (INF.tick % 4 != 0) return
  var J = infClasses()
  if (J.mc.level == null || J.mc.player == null) { INF.vivos = {}; INF.qtd = 0; return }
  if (J.mc.isPaused()) return
  infAtualiza(J.mc)
}

if (Platform.isClientEnvironment()) {
  ForgeModEvents.onEvent('net.minecraftforge.client.event.EntityRenderersEvent$AddLayers', event => {
    try {
      infCamada(event.getSkin('default'))
      infCamada(event.getSkin('slim'))
      INF.kits = {}
      INF.skins = {}
      INF.texturas.forEach(function (t) { INF.j.mc.getTextureManager().release(t) })
      INF.texturas = []
      console.info('[Apocalypse] infeccao: camada 3D pronta nas duas skins')
    } catch (e) { infErro('layer', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderArmEvent', event => {
    try { infBraco(event) } catch (e) { infErro('braco', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Pre', event => {
    if (INF.erros.borda || (INF.qtd == 0 && INF.borda < 0.01)) return
    try { infBorda(event) } catch (e) { infErro('borda', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ClientTickEvent', event => {
    // no começo do tick, antes de o jogo soltar as espirais. Não espera a lista do servidor, que chega até 5 ticks depois
    if (String(event.phase) == 'START' && !INF.erros.espirais) { try { infEspirais(infEspClasses()) } catch (e) { infErro('espirais', e) } }
    if (INF.qtd == 0 || String(event.phase) != 'END') return
    try { infTick() } catch (e) { infErro('tick', e) }
  })
}
