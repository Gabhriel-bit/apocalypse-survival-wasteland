// Apocalypse Survival - Torre de Monitoramento (26.12.6.0): desenho e animação no cliente.
// O MBD2 chama o renderizador customizado "kubejs:torre_monitoramento" (estado "base" do .sm) a cada quadro.
// Ele desenha a base, a cúpula, os 4 garfos e as armas (o modelo 3D do TaCZ da própria arma do slot) com as peças
// escondidas registradas em startup_scripts/torre_monitoramento.js. O servidor manda só o estado (customData.st:
// ligada, estado e alvo de cada face); a mira acompanha o alvo aqui, com a mesma velocidade de giro do servidor. Som, recuo
// e clarão saem só nos tiros de verdade, que o servidor avisa um a um.
// Regras do Rhino no cliente: var nas funções, estado num objeto do topo, sem getGameTime() (contador próprio).

const TORRE_PI = 3.141592653589793   // Math.PI é undefined no Rhino deste KubeJS
const TMC = global.TORRE
const $CAxis = Java.loadClass('com.mojang.math.Axis')
const $CIMachine = Java.loadClass('com.lowdragmc.mbd2.api.machine.IMachine')
const $CRL = Java.loadClass('net.minecraft.resources.ResourceLocation')
const $CDisplayCtx = Java.loadClass('net.minecraft.world.item.ItemDisplayContext')
const $COverlay = Java.loadClass('net.minecraft.client.renderer.texture.OverlayTexture')
const $CArmorStand = Java.loadClass('net.minecraft.world.entity.decoration.ArmorStand')
const $CTimeless = Java.loadClass('com.tacz.guns.api.TimelessAPI')
const $CSound = Java.loadClass('com.tacz.guns.client.sound.SoundPlayManager')
const $CPreview = Java.loadClass('com.tacz.guns.client.renderer.item.ItemPreviewRenderContext')
const $CPoseStack = Java.loadClass('com.mojang.blaze3d.vertex.PoseStack')
const $CCustom = Java.loadClass('com.lowdragmc.mbd2.client.renderer.CustomRenderer')
const $CMaquinas = Java.loadClass('com.lowdragmc.mbd2.api.registry.MBDRegistries')
const $CParticles = Java.loadClass('net.minecraft.core.particles.ParticleTypes')

// Ajuste do modelo da arma no contexto FIXED do TaCZ (moldura): girar para o cano apontar para +Z (frente do garfo)
const TMC_ARMA = { rotY: 90, escala: 0.75, dy: 0.0, dz: 0.12, recuo: 0.07 }
const TMC_LUZ_LED = 15728880
// A arma a 90° não pode entrar na torre: o garfo avança da placa o que a própria arma pede naquele ângulo (tmcTabela).
// passo: graus entre as contas; max: blocos; teto: acima disto (do eixo, em blocos) o corpo da torre acaba; atras: graus em que o
// que fica atrás do eixo (coronha, punho) começa a contar e em que conta inteiro: nivelado ele sempre ficou dentro da torre
const TMC_AFASTA = { passo: 5, max: 0.6, folga: 0.01, teto: 0.375, atras: [60, 85] }
// O Weather2 empurra toda partícula solta a céu aberto: as do tiro duram poucos ticks para não saírem voando
const TMC_CLARAO = { fogo: 4, fumaca: 6 }
const TMC_ACESSORIOS = ['SCOPE', 'MUZZLE', 'STOCK', 'GRIP', 'LASER', 'EXTENDED_MAG']

// Um objeto do script passado como VertexConsumer é chamado pelos nomes de produção (SRG), não pelos do Mojang; função que falta
// devolve null sem avisar. Na ordem: color, uv, overlayCoords, uv2, normal, endVertex (vertex é m_5483_)
const TMC_VERTICE = ['m_6122_', 'm_7421_', 'm_7122_', 'm_7120_', 'm_5601_', 'm_5752_']

const TMC_EST = { torres: {}, nivel: null, pecas: null, erro: false, medidas: {} }

// Ao sair do mundo solta tudo: o ouvinte do som guarda o mundo do cliente inteiro, e uma torre nas mesmas coordenadas
// de outro mundo herdava a mira desta
ClientEvents.loggedOut(event => {
  TMC_EST.torres = {}
  TMC_EST.nivel = null
})

function tmcPecas() {
  if (TMC_EST.pecas) return TMC_EST.pecas
  var p = {}
  ;['base', 'cupula', 'suporte', 'haste', 'led_verde', 'led_vermelho', 'led_amarelo', 'led_azul'].forEach(n => {
    p[n] = Block.getBlock('kubejs:torre_peca_' + n).defaultBlockState()
  })
  TMC_EST.pecas = p
  return p
}

function tmcWrap(a) {
  while (a > 180) a -= 360
  while (a < -180) a += 360
  return a
}

function tmcGira(atual, alvo, max) {
  var d = tmcWrap(alvo - atual)
  if (Math.abs(d) <= max) return alvo
  return atual + (d > 0 ? max : -max)
}

function tmcChave(m) {
  var p = m.getPos()
  return p.getX() + ',' + p.getY() + ',' + p.getZ()
}

function tmcTorre(m) {
  var k = tmcChave(m)
  var t = TMC_EST.torres[k]
  if (!t) {
    t = { yaw: [], pitch: [], pyaw: [], ppitch: [], recuo: [0, 0, 0, 0], precuo: [0, 0, 0, 0],
      cupula: 0, pcupula: 0, ouvinte: null, tk: 0, pilha: [null, null, null, null], medida: [null, null, null, null] }
    for (var i = 0; i < 4; i++) {
      t.yaw.push(TMC.FACES[i].yaw)
      t.pyaw.push(TMC.FACES[i].yaw)
      t.pitch.push(20)
      t.ppitch.push(20)
    }
    TMC_EST.torres[k] = t
  }
  return t
}

function tmcSt(m) {
  var cd = m.getCustomData()
  return cd.contains('st') ? cd.getCompound('st') : null
}

// Som de tiro da própria arma (o TaCZ toca pela entidade que atira; o atirador da torre não existe no cliente,
// então o som sai de uma entidade "ouvinte" parada no pivô da face). bx, by, bz: canto do bloco da torre
function tmcSom(t, i, bx, by, bz) {
  var gun = t.pilha[i]
  if (!gun || gun.isEmpty()) return
  try {
    var lvl = Client.level
    if (TMC_EST.nivel != lvl) {      // trocou de dimensão: os ouvintes são do mundo anterior
      TMC_EST.nivel = lvl
      Object.keys(TMC_EST.torres).forEach(k => { TMC_EST.torres[k].ouvinte = null })
    }
    var fc = TMC.FACES[i]
    var x = bx + 0.5 + fc.dx * TMC.PIVO, y = by + TMC.PIVO_Y, z = bz + 0.5 + fc.dz * TMC.PIVO
    if (!t.ouvinte) t.ouvinte = new $CArmorStand(lvl, x, y, z)
    t.ouvinte.setPos(x, y, z)
    var disp = $CTimeless.getGunDisplay(gun)
    if (!disp.isPresent()) return
    var som = disp.get().getSounds('shoot_3p')
    if (!som) som = disp.get().getSounds('shoot')
    // passa o ResourceLocation: com o SoundData o Rhino acha ambíguo (o KubeJS converte qualquer coisa em ResourceLocation)
    if (som) $CSound.playClientSound(t.ouvinte, som.getSound(), 0.8, 0.9 + Math.random() * 0.125, 48, true)
  } catch (err) {
    if (!TMC_EST.erroSom) { TMC_EST.erroSom = true; console.error('[Torre] som: ' + err) }
  }
}

// ---------- Medida da arma ----------
// O TaCZ esconde peças encolhendo até sumir, e elas ficam longe do corpo da arma: face sem área não conta
function tmcArea(f) {
  var a = [0, 1, 2].map(k => f[2][k] - f[0][k])
  var b = [0, 1, 2].map(k => f[3][k] - f[1][k])
  var x = a[1] * b[2] - a[2] * b[1], y = a[2] * b[0] - a[0] * b[2], z = a[0] * b[1] - a[1] * b[0]
  return Math.sqrt(x * x + y * y + z * z) / 2
}

// Desenha a arma do slot uma vez, com os acessórios dela, para uma lista de pontos em vez da tela. Os pontos ficam no referencial
// do garfo: x para o lado, y para cima, z ao longo do cano, com a origem no eixo em que a arma inclina.
function tmcPontos(gun) {
  var pts = []
  var face = []
  var vc = {}
  var nada = function () { return vc }
  TMC_VERTICE.forEach(n => { vc[n] = nada })
  vc.m_5483_ = function (x, y, z) {
    face.push([Number(x), Number(y), Number(z)])
    if (face.length == 4) {
      if (tmcArea(face) > 1e-6) face.forEach(p => { pts.push(p) })
      face = []
    }
    return vc
  }
  var pose = new $CPoseStack()
  pose.translate(0, TMC_ARMA.dy, TMC_ARMA.dz)
  pose.mulPose($CAxis.YP.rotationDegrees(TMC_ARMA.rotY))
  pose.scale(TMC_ARMA.escala, TMC_ARMA.escala, TMC_ARMA.escala)
  $CPreview.setAlpha(0.99)     // com transparência o TaCZ não usa a malha guardada na placa de vídeo, que não passa pelos pontos
  try {
    Client.getItemRenderer().renderStatic(gun, $CDisplayCtx.FIXED, TMC_LUZ_LED, $COverlay.NO_OVERLAY, pose, () => vc, Client.level, 0)
  } finally {
    $CPreview.setAlpha(1)
  }
  return pts
}

// O contorno visto de lado: para cada fatia ao longo do cano, o ponto mais baixo e o mais alto
function tmcContorno(pts) {
  var f = {}
  pts.forEach(p => {
    var k = Math.round(p[2] * 64)
    var b = f[k]
    if (!b) f[k] = [p, p]
    else {
      if (p[1] < b[0][1]) b[0] = p
      if (p[1] > b[1][1]) b[1] = p
    }
  })
  var r = []
  Object.keys(f).forEach(k => { r.push(f[k][0]); if (f[k][1] != f[k][0]) r.push(f[k][1]) })
  return r
}

// A ponta do cano (ou do silenciador): o ponto mais à frente, no meio da boca
function tmcPonta(pts) {
  var z = -99, x = 0, y = 0, n = 0
  pts.forEach(p => { if (p[2] > z) z = p[2] })
  pts.forEach(p => { if (p[2] > z - 0.03) { x += p[0]; y += p[1]; n++ } })
  return [x / n, y / n, z]
}

// Quanto afastar em cada inclinação para nada novo ficar dentro da torre. lado 1: a arma olha para fora da face; -1: o alvo está
// atrás do eixo, em cima do centro da torre, e ela olha para dentro
function tmcTabela(contorno, lado) {
  var tab = []
  var parede = TMC.PIVO - 0.5
  for (var g = -90; g <= 90; g += TMC_AFASTA.passo) {
    var c = Math.cos(g * TORRE_PI / 180), s = Math.sin(g * TORRE_PI / 180)
    var k = Math.max(0, Math.min(1, (Math.abs(g) - TMC_AFASTA.atras[0]) / (TMC_AFASTA.atras[1] - TMC_AFASTA.atras[0])))
    k = k * k * (3 - 2 * k)
    var d = 0
    contorno.forEach(p => {
      var fora = (p[2] * c + p[1] * s) * lado
      var acima = Math.max(0, p[1] * c - p[2] * s - TMC_AFASTA.teto)
      var falta = TMC_AFASTA.folga - parede - acima * 2 - fora
      if (falta > 0) d = Math.max(d, falta * (lado > 0 && p[2] > -parede ? 1 : k))
    })
    tab.push(Math.min(TMC_AFASTA.max, d))
  }
  tab[Math.round(90 / TMC_AFASTA.passo)] = 0      // nivelada fica onde sempre ficou
  return tab
}

// Mesma arma com os mesmos acessórios: a mesma medida
function tmcMedida(gun) {
  var n = gun.getNbt()
  if (!n) return null
  var k = String(n.getString('GunId')) + '|' + String(n.getString('GunDisplayId'))
  TMC_ACESSORIOS.forEach(a => { k += '|' + String(n.getCompound('Attachment' + a).getCompound('tag').getString('AttachmentId')) })
  var md = TMC_EST.medidas[k]
  if (!md) {
    md = { boca: [0, 0, TMC.CANO + 0.1], fora: null, dentro: null }
    try {
      var pts = tmcPontos(gun)
      if (!pts.length) return md            // o TaCZ ainda não tem o modelo: o tick tenta de novo
      var ct = tmcContorno(pts)
      md = { boca: tmcPonta(pts), fora: tmcTabela(ct, 1), dentro: tmcTabela(ct, -1) }
    } catch (err) {
      if (!TMC_EST.erroMedida) { TMC_EST.erroMedida = true; console.error('[Torre] medida da arma: ' + err) }
    }
    TMC_EST.medidas[k] = md
  }
  return md
}

// Blocos que o garfo avança da placa. giro: graus entre a arma e a face
function tmcAfasta(md, giro, pitch) {
  if (!md || !md.fora) return 0
  var c = Math.cos(giro * TORRE_PI / 180)
  var tab = c >= 0 ? md.fora : md.dentro
  var p = (Math.max(-90, Math.min(90, pitch)) + 90) / TMC_AFASTA.passo
  var i = Math.min(tab.length - 2, Math.floor(p))
  return (tab[i] + (tab[i + 1] - tab[i]) * (p - i)) * Math.abs(c)
}

// A boca do cano no mundo, a partir do canto do bloco
function tmcBoca(md, fc, yaw, pitch) {
  var b = md.boca
  var a = yaw * TORRE_PI / 180, q = pitch * TORRE_PI / 180
  var y = b[1] * Math.cos(q) - b[2] * Math.sin(q)
  var z = b[1] * Math.sin(q) + b[2] * Math.cos(q)
  var d = TMC.PIVO + tmcAfasta(md, yaw - fc.yaw, pitch)
  return [0.5 + fc.dx * d + b[0] * Math.cos(a) - z * Math.sin(a), TMC.PIVO_Y + y, 0.5 + fc.dz * d + b[0] * Math.sin(a) + z * Math.cos(a)]
}

// Clarão do tiro na ponta do cano. x, y, z: canto do bloco da torre
function tmcClarao(t, i, x, y, z) {
  var md = t.medida[i]
  if (!md) return
  var b = tmcBoca(md, TMC.FACES[i], t.yaw[i], t.pitch[i])
  var fogo = Client.particleEngine.createParticle($CParticles.FLAME, x + b[0], y + b[1], z + b[2], 0, 0, 0)
  if (fogo) fogo.setLifetime(TMC_CLARAO.fogo)
  var fumaca = Client.particleEngine.createParticle($CParticles.SMOKE, x + b[0], y + b[1], z + b[2], 0, 0, 0)
  if (fumaca) fumaca.setLifetime(TMC_CLARAO.fumaca)
}

// O servidor avisa cada bala que saiu (tmsAvisaTiro): um som, um recuo e um clarão por tiro
NetworkEvents.dataReceived(TMC.CANAL_TIRO, event => {
  var d = event.data
  var x = d.getInt('x'), y = d.getInt('y'), z = d.getInt('z')
  var t = TMC_EST.torres[x + ',' + y + ',' + z]
  try {
    if (!t) return
    var i = d.getInt('f')
    t.recuo[i] = 1
    tmcSom(t, i, x, y, z)
    tmcClarao(t, i, x, y, z)
  } catch (err) {
    if (!TMC_EST.erroTiro) { TMC_EST.erroTiro = true; console.error('[Torre] tiro: ' + err) }
  }
})

// Tick do cliente: atualiza a mira (girando no máximo TORRE.GIRO por tick), a patrulha e o recuo
MBDMachineEvents.onClientTick(TMC.ID, e => {
  var m = e.getEvent().machine
  try {
    var t = tmcTorre(m)
    t.tk++                                   // contador por torre (o evento roda uma vez por torre por tick)
    var tk = t.tk
    var st = tmcSt(m)
    var ativa = st && st.getInt('on') == 1
    t.pcupula = t.cupula
    if (ativa) t.cupula = (t.cupula + 4) % 360
    var p = m.getPos()
    var armas = m.getTraitByName('arma').storage
    for (var i = 0; i < 4; i++) {
      var fc = TMC.FACES[i]
      t.pyaw[i] = t.yaw[i]
      t.ppitch[i] = t.pitch[i]
      t.precuo[i] = t.recuo[i]
      t.recuo[i] = Math.max(0, t.recuo[i] - 0.34)
      var gun = armas.getStackInSlot(i)
      if (gun !== t.pilha[i] || (t.medida[i] && !t.medida[i].fora && tk % 20 == 0)) {
        t.pilha[i] = gun
        t.medida[i] = gun.isEmpty() ? null : tmcMedida(gun)
      }
      var estado = st ? st.getInt('s' + i) : 0
      var alvoId = st ? st.getInt('t' + i) : -1
      var dYaw = fc.yaw, dPitch = 0
      var vel = TMC.GIRO
      var alvo = alvoId >= 0 ? Client.level.getEntity(alvoId) : null
      if (!ativa) { dPitch = 20; vel = TMC.GIRO / 3 }                  // sem energia/desligada: arma caída
      else if (alvo) {
        var px = p.getX() + 0.5 + fc.dx * TMC.PIVO, py = p.getY() + TMC.PIVO_Y, pz = p.getZ() + 0.5 + fc.dz * TMC.PIVO
        var dx = alvo.getX() - px, dy = alvo.getY() + alvo.getBbHeight() * 0.6 - py, dz = alvo.getZ() - pz
        var hz = Math.sqrt(dx * dx + dz * dz)
        dYaw = -Math.atan2(dx, dz) * 180 / TORRE_PI
        dPitch = -Math.atan2(dy, hz) * 180 / TORRE_PI
        // quase na vertical da arma: aponta reto e não gira (tmsMira, no servidor)
        if (hz < TMC.PERTO.PRUMO && (dPitch < TMC.PITCH_MIN || dPitch > TMC.BAIXO)) {
          dYaw = t.yaw[i]
          dPitch = dPitch < 0 ? TMC.PERTO.PITCH_MIN : TMC.PITCH_MAX
        }
      } else if (estado == TMC.E.LIVRE) {                                 // patrulha lenta de ±20°
        dYaw = fc.yaw + 20 * Math.sin((tk + i * 37) / 40)
        vel = TMC.GIRO / 3
      }
      t.yaw[i] = tmcGira(t.yaw[i], dYaw, vel)
      t.pitch[i] = tmcGira(t.pitch[i], Math.max(TMC.PERTO.PITCH_MIN, Math.min(TMC.PITCH_MAX, dPitch)), vel)
    }
  } catch (err) {
    if (!TMC_EST.erroTick) { TMC_EST.erroTick = true; console.error('[Torre] tick do cliente: ' + err) }
  }
})

function tmcLerpAng(a, b, pt) {
  return a + tmcWrap(b - a) * pt
}

function tmcDesenha(be, pt, pose, buf, luz, overlay) {
  var opt = $CIMachine.ofMachine(be.getLevel(), be.getBlockPos())
  if (!opt.isPresent()) return
  var m = opt.get()
  var pc = tmcPecas()
  var br = Client.getBlockRenderer()
  var ov = $COverlay.NO_OVERLAY
  br.renderSingleBlock(pc.base, pose, buf, luz, ov)
  var t = tmcTorre(m)
  var st = tmcSt(m)
  // cúpula do sensor
  pose.pushPose()
  pose.translate(0.5, 0, 0.5)
  pose.mulPose($CAxis.YP.rotationDegrees(-tmcLerpAng(t.pcupula, t.cupula, pt)))
  pose.translate(-0.5, 0, -0.5)
  br.renderSingleBlock(pc.cupula, pose, buf, luz, ov)
  pose.popPose()
  var armas = m.getTraitByName('arma').storage
  var ir = Client.getItemRenderer()
  for (var i = 0; i < 4; i++) {
    var fc = TMC.FACES[i]
    var estado = st ? st.getInt('s' + i) : 0
    var led = (TMC.ESTADOS[estado] || [])[2]
    if (led) {
      pose.pushPose()
      pose.translate(0.5, 0, 0.5)
      pose.mulPose($CAxis.YP.rotationDegrees(180 - fc.yaw))
      pose.translate(-0.5, 0, -0.5)
      br.renderSingleBlock(pc['led_' + led], pose, buf, TMC_LUZ_LED, ov)
      pose.popPose()
    }
    var yaw = tmcLerpAng(t.pyaw[i], t.yaw[i], pt)
    var pitch = t.ppitch[i] + (t.pitch[i] - t.ppitch[i]) * pt
    var d = tmcAfasta(t.medida[i], yaw - fc.yaw, pitch)
    if (d > 0.01) {                // a haste sai da placa (meio pixel para dentro) até o cubo do garfo
      pose.pushPose()
      pose.translate(0.5, TMC.PIVO_Y, 0.5)
      pose.mulPose($CAxis.YP.rotationDegrees(-fc.yaw))
      pose.translate(-0.5, -0.5, 0.47)
      pose.scale(1, 1, TMC.PIVO + d - 0.5)
      br.renderSingleBlock(pc.haste, pose, buf, luz, ov)
      pose.popPose()
    }
    pose.pushPose()
    pose.translate(0.5 + fc.dx * (TMC.PIVO + d), TMC.PIVO_Y, 0.5 + fc.dz * (TMC.PIVO + d))
    pose.mulPose($CAxis.YP.rotationDegrees(-yaw))
    pose.pushPose()
    pose.translate(-0.5, -0.5, -0.5)
    br.renderSingleBlock(pc.suporte, pose, buf, luz, ov)
    pose.popPose()
    var gun = armas.getStackInSlot(i)
    if (!gun.isEmpty()) {
      var recuo = t.precuo[i] + (t.recuo[i] - t.precuo[i]) * pt
      pose.mulPose($CAxis.XP.rotationDegrees(pitch))
      pose.translate(0, TMC_ARMA.dy, TMC_ARMA.dz - recuo * TMC_ARMA.recuo)
      pose.mulPose($CAxis.YP.rotationDegrees(TMC_ARMA.rotY))
      pose.scale(TMC_ARMA.escala, TMC_ARMA.escala, TMC_ARMA.escala)
      ir.renderStatic(gun, $CDisplayCtx.FIXED, luz, ov, pose, buf, be.getLevel(), i)
    }
    pose.popPose()
  }
}

// Partículas de quebrar, bater, correr e cair: o jogo pergunta a textura ao renderizador da máquina, e o customizado do MBD2 não
// tem nenhuma (sai a roxa e preta). Troca o da torre por uma cópia que responde com a textura do corpo da torre
function tmcParticulas(id) {
  var lugar = $CMaquinas.MACHINE_DEFINITIONS.get(id).stateMachine().getRootState().renderer()
  var velho = lugar.getValue()
  var novo = new JavaAdapter($CCustom, {
    getParticleTexture: function () { return Client.getBlockRenderer().getBlockModelShaper().getParticleIcon(tmcPecas().base) }
  })
  novo.setRendererName(velho.getRendererName())
  novo.setData(velho.getData())
  novo.setRenderOffScreen(velho.isRenderOffScreen())
  novo.setMaxRenderDistance(velho.getMaxRenderDistance())
  lugar.setValue(novo)
}

MBDMachineEvents.onRegisterCustomRenderers(event => {
  try { tmcParticulas(new $CRL('kubejs', 'torre_monitoramento')) } catch (err) { console.error('[Torre] partículas: ' + err) }
  event.addRenderer(new $CRL('kubejs', 'torre_monitoramento'), (be, pt, pose, buf, luz, overlay, data) => {
    try {
      tmcDesenha(be, pt, pose, buf, luz, overlay)
    } catch (err) {
      if (!TMC_EST.erro) { TMC_EST.erro = true; console.error('[Torre] render: ' + err) }
    }
  })
})

// ---------- JEI: explicação da torre ----------
JEIEvents.information(event => {
  event.addItem(TMC.ID, [
    Text.translate('apocalypse.torre.monitoring_tower_defends_your_base_on'),
    Text.translate('apocalypse.torre.insert_up_to_4_tacz_guns'),
    Text.translate('apocalypse.torre.each_face_covers_120_horizontally_neighbor'),
    Text.translate('apocalypse.torre.it_never_aims_at_players_pets'),
    Text.translate('apocalypse.torre.each_ammo_slot_holds_up_to'),
    Text.translate('apocalypse.torre.jammed_guns_are_cleared_and_reloaded'),
    Text.translate('apocalypse.torre.upgrades_ai_targeting_target_priority_range')
  ])
  event.addItem('kubejs:upgrade_torre_reparo', [
    Text.translate('apocalypse.torre.auto_repair_repairs_the_guns_mounted'),
    Text.translate('apocalypse.torre.each_gun_remembers_how_much_durability'),
    Text.translate('apocalypse.torre.it_keeps_2_000_fe_in')
  ])
})
