// Apocalypse Survival - proteções com volume. Só desenho, só no cliente.
// Não muda id, proteção, receita nem encantamento: olha o item vestido e desenha as peças por cima da camada plana normal.
// Modelo e textura: proteccion_modelo.js e textures/entity/proteccion.png.
// Mesma técnica do visual da infecção: AddLayers + RenderLayer (JavaAdapter) + ModelPart que copia a pose do membro.
// Se algo falhar, o erro sai uma vez no log, o desenho desliga e fica a camada plana.
// Regras do Rhino: var nas funções, nada de const/let dentro do if do cliente, tempo por Date.now().

const PRO_MEMBROS = ['head', 'body', 'right_arm', 'left_arm', 'right_leg', 'left_leg']
const PRO_PARTES = ['helmet', 'chestplate', 'leggings', 'boots']
const PRO_ID = /^(?:minecraft|mekanismtools|tfmg|immersiveengineering):(?:armor_)?(leather|chainmail|iron|golden|diamond|netherite|steel)_(helmet|chestplate|leggings|boots)$/
const PRO_LONGE = 40 * 40      // além disso só a camada plana
const PRO_VIDRO = 20 * 20      // viseiras transparentes só de perto
const PRO_MOBS = ['zombie', 'husk', 'drowned', 'zombie_villager', 'skeleton', 'stray', 'wither_skeleton', 'armor_stand']

var PRO = { kits: {}, quem: {}, n: 0, itens: {}, j: null, erros: {} }

function proErro(onde, e) {
  if (PRO.erros[onde]) return
  PRO.erros[onde] = true
  console.error('[Apocalypse] protecao: ' + onde + ': ' + e)
}

function proClasses() {
  if (PRO.j) return PRO.j
  var RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var S = Java.loadClass('net.minecraft.world.entity.EquipmentSlot')
  var RT = Java.loadClass('net.minecraft.client.renderer.RenderType')
  var tex = new RL('kubejs', 'textures/entity/proteccion.png')
  var j = {
    mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(),
    slots: [S.HEAD, S.CHEST, S.LEGS, S.FEET],
    solido: RT.entityCutoutNoCull(tex), vidro: RT.entityTranslucent(tex), iris: null, curios: null
  }
  try { j.iris = Java.loadClass('net.irisshaders.iris.api.v0.IrisApi').getInstance() } catch (e) { j.iris = null }
  try { j.curios = Java.loadClass('top.theillusivec4.curios.api.CuriosApi') } catch (e) { j.curios = null }
  PRO.j = j
  return j
}

// Um ModelPart com as peças de um membro (jogo de roupa, parte, versão). Fica em cache: no máximo 7 x 4 x 3 x 6.
function proKit(jogo, parte, versao, membro, vidro, semCostas) {
  var chave = jogo + parte + versao + membro + (vidro ? 'v' : 's') + (semCostas ? 'c' : '')
  if (PRO.kits[chave] !== undefined) return PRO.kits[chave]
  var M = global.PROTECCION_MODELO
  var Mesh = Java.loadClass('net.minecraft.client.model.geom.builders.MeshDefinition')
  var Cubos = Java.loadClass('net.minecraft.client.model.geom.builders.CubeListBuilder')
  var Pose = Java.loadClass('net.minecraft.client.model.geom.PartPose')
  var Camada = Java.loadClass('net.minecraft.client.model.geom.builders.LayerDefinition')
  var mesh = new Mesh(), raiz = mesh.getRoot(), n = 0
  M.juegos[jogo].forEach(function (q) {
    if (q[0] != parte || q[1] != membro || q[3] != (vidro ? 1 : 0) || q[2].indexOf(String(versao)) < 0 || (semCostas && q[4] == 1)) return
    var c = q[7], r = q[8], t = q[9]
    var b = Cubos.create().texOffs(q[5], q[6]).addBox(-t[0] / 2, -t[1] / 2, -t[2] / 2, t[0], t[1], t[2])
    raiz.addOrReplaceChild('p' + n, b, Pose.offsetAndRotation(c[0], c[1], c[2], r[0], r[1], r[2]))
    n++
  })
  PRO.kits[chave] = n == 0 ? null : Camada.create(mesh, M.ancho, M.alto).bakeRoot()
  return PRO.kits[chave]
}

function proItem(id) {
  if (PRO.itens[id] !== undefined) return PRO.itens[id]
  var m = PRO_ID.exec(id)
  PRO.itens[id] = m == null ? null : { jogo: m[1] == 'golden' ? 'gold' : m[1], parte: PRO_PARTES.indexOf(m[2]) }
  return PRO.itens[id]
}

// Versão (0, 1 ou 2) por pessoa e parte: estável entre sessões, sem gravar nada no item
function proVersao(uuid, parte) {
  var h = 7 + parte * 101
  for (var i = 0; i < uuid.length; i++) h = (h * 31 + uuid.codePointAt(i)) % 1000003
  return h % 3
}

function proMochila(J, ent) {
  if (J.curios == null) return false
  try {
    var o = J.curios.getCuriosInventory(ent).resolve()
    if (!o.isPresent()) return false
    var h = o.get().getEquippedCurios()
    for (var i = 0; i < h.getSlots(); i++) {
      var s = h.getStackInSlot(i)
      if (!s.isEmpty() && String(s.getItem().id).indexOf('sophisticatedbackpacks:') == 0) return true
    }
  } catch (e) { proErro('curios', e); J.curios = null }
  return false
}

// O que cada um veste, revisto a cada meio segundo. Sem peça conhecida: null.
function proVe(J, ent) {
  var id = Number(ent.getId()), agora = Date.now(), v = PRO.quem[id]
  if (v && agora < v.ate) return v
  if (!v) { PRO.n++; if (PRO.n > 400) { PRO.quem = {}; PRO.n = 1 } }
  var chave = String(global.PROTECCION_VERSION), achados = [], jogador = ent.isPlayer()
  for (var p = 0; p < 4; p++) {
    var s = ent.getItemBySlot(J.slots[p])
    var k = s.isEmpty() ? null : proItem(String(s.getItem().id))
    if (k != null && k.parte == p) { achados.push(k); chave += p + k.jogo }
  }
  var costas = achados.length > 0 && jogador && proMochila(J, ent)
  chave += costas ? 'c' : ''
  if (v && v.chave == chave) { v.ate = agora + 500; return v }
  var solido = [], vidro = [], uuid = String(ent.getStringUuid())
  achados.forEach(function (a) {
    var ver = global.PROTECCION_VERSION == null ? proVersao(uuid, a.parte) : global.PROTECCION_VERSION
    for (var m = 0; m < 6; m++) {
      var x = proKit(a.jogo, a.parte, ver, m, false, costas), y = proKit(a.jogo, a.parte, ver, m, true, costas)
      if (x != null) solido.push([m, x])
      if (y != null) vidro.push([m, y])
    }
  })
  v = { chave: chave, ate: agora + 400 + id % 200, solido: solido, vidro: vidro }
  PRO.quem[id] = v
  return v
}

function proPassa(lista, ossos, pose, vc, luz, ov) {
  for (var i = 0; i < lista.length; i++) {
    var o = ossos[lista[i][0]]
    if (!o.visible) continue
    lista[i][1].copyFrom(o)
    lista[i][1].render(pose, vc, luz, ov)
  }
}

function proCorpo(renderizador, pose, buf, luz, ent) {
  if (ent.isInvisible() || ent.isBaby()) return
  var J = proClasses()
  if (J.iris != null && J.iris.isRenderingShadowPass()) return
  var c = J.mc.gameRenderer.getMainCamera().getEntity(), d2 = 0
  if (c != null) {
    var dx = Number(c.getX()) - Number(ent.getX()), dy = Number(c.getY()) - Number(ent.getY()), dz = Number(c.getZ()) - Number(ent.getZ())
    d2 = dx * dx + dy * dy + dz * dz
    if (d2 > PRO_LONGE) return
  }
  var v = proVe(J, ent)
  if (v.solido.length == 0) return
  var M = renderizador.getModel()
  var ossos = [M.head, M.body, M.rightArm, M.leftArm, M.rightLeg, M.leftLeg]
  var ov = Number(ent.hurtTime) > 0 ? 196608 : 655360
  proPassa(v.solido, ossos, pose, buf.getBuffer(J.solido), luz, ov)
  if (v.vidro.length > 0 && d2 < PRO_VIDRO) proPassa(v.vidro, ossos, pose, buf.getBuffer(J.vidro), luz, ov)
}

// m_6494_ = RenderLayer.render
function proCamada(renderizador) {
  var Base = Java.loadClass('net.minecraft.client.renderer.entity.layers.RenderLayer')
  renderizador.addLayer(new JavaAdapter(Base, {
    m_6494_: function (pose, buf, luz, ent, a, b, pt, idade, yaw, pitch) {
      if (PRO.erros.corpo || global.PROTECCION_OFF) return
      try { proCorpo(renderizador, pose, buf, luz, ent) } catch (e) { proErro('corpo', e) }
    }
  }, renderizador))
}

if (Platform.isClientEnvironment()) {
  ForgeModEvents.onEvent('net.minecraftforge.client.event.EntityRenderersEvent$AddLayers', event => {
    try {
      PRO.kits = {}
      PRO.quem = {}
      proCamada(event.getSkin('default'))
      proCamada(event.getSkin('slim'))
      var T = Java.loadClass('net.minecraft.world.entity.EntityType'), H = Java.loadClass('net.minecraft.client.model.HumanoidModel'), n = 0
      PRO_MOBS.forEach(function (m) {
        try {
          var r = event.getRenderer(T.byString('minecraft:' + m).get())
          if (r != null && r.getModel() instanceof H) { proCamada(r); n++ }
        } catch (e) { proErro('mob ' + m, e) }
      })
      console.info('[Apocalypse] protecao: camada pronta, 2 skins e ' + n + ' mobs')
    } catch (e) { proErro('layer', e) }
  })
}
