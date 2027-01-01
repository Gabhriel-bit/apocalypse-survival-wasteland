// Apocalypse Survival - Torre de Monitoramento (26.12.6.0): desenho e animação no cliente.
// O MBD2 chama o renderizador customizado "kubejs:torre_monitoramento" (estado "base" do .sm) a cada quadro.
// Ele desenha a base, a cúpula, os 4 garfos e as armas (o modelo 3D do TaCZ da própria arma do slot) com as peças
// escondidas registradas em startup_scripts/torre_monitoramento.js. O servidor manda só o estado (customData.st:
// ligada, estado, alvo e cadência de cada face); a mira acompanha o alvo aqui, com a mesma velocidade de giro do
// servidor, e o recuo/som de tiro seguem a cadência da arma enquanto a face está "Atirando".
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

// Ajuste do modelo da arma no contexto FIXED do TaCZ (moldura): girar para o cano apontar para +Z (frente do garfo)
const TMC_ARMA = { rotY: 90, escala: 0.75, dy: 0.0, dz: 0.12, recuo: 0.07 }
const TMC_LUZ_LED = 15728880

const TMC_EST = { torres: {}, nivel: null, pecas: null, erro: false }

// Ao sair do mundo solta tudo: o ouvinte do som guarda o mundo do cliente inteiro, e uma torre nas mesmas coordenadas
// de outro mundo herdava a mira desta
ClientEvents.loggedOut(event => {
  TMC_EST.torres = {}
  TMC_EST.nivel = null
})

function tmcPecas() {
  if (TMC_EST.pecas) return TMC_EST.pecas
  var p = {}
  ;['base', 'cupula', 'suporte', 'led_verde', 'led_vermelho', 'led_amarelo', 'led_azul'].forEach(n => {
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
    t = { yaw: [], pitch: [], pyaw: [], ppitch: [], recuo: [0, 0, 0, 0], precuo: [0, 0, 0, 0], prox: [0, 0, 0, 0],
      cupula: 0, pcupula: 0, ouvinte: null, tk: 0 }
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
// então o som sai de uma entidade "ouvinte" parada no pivô da face).
function tmcSom(m, t, i, gun) {
  try {
    var lvl = Client.level
    if (TMC_EST.nivel != lvl) {      // trocou de dimensão: os ouvintes são do mundo anterior
      TMC_EST.nivel = lvl
      Object.keys(TMC_EST.torres).forEach(k => { TMC_EST.torres[k].ouvinte = null })
    }
    var p = m.getPos()
    var fc = TMC.FACES[i]
    var x = p.getX() + 0.5 + fc.dx * TMC.PIVO, y = p.getY() + TMC.PIVO_Y, z = p.getZ() + 0.5 + fc.dz * TMC.PIVO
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

// Tick do cliente: atualiza a mira (girando no máximo TORRE.GIRO por tick), a patrulha, o recuo e o som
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
        if (hz < TMC.PERTO.PRUMO && (dPitch < TMC.PITCH_MIN || dPitch > TMC.PITCH_MAX)) {
          dYaw = t.yaw[i]
          dPitch = dPitch < 0 ? TMC.PERTO.PITCH_MIN : TMC.PERTO.PITCH_MAX
        }
      } else if (estado == TMC.E.LIVRE) {                                 // patrulha lenta de ±20°
        dYaw = fc.yaw + 20 * Math.sin((tk + i * 37) / 40)
        vel = TMC.GIRO / 3
      }
      t.yaw[i] = tmcGira(t.yaw[i], dYaw, vel)
      t.pitch[i] = tmcGira(t.pitch[i], Math.max(TMC.PERTO.PITCH_MIN, Math.min(TMC.PERTO.PITCH_MAX, dPitch)), vel)
      if (estado == TMC.E.ATIRANDO && alvo) {
        var rpm = st.getInt('r' + i)
        if (rpm > 0 && tk >= t.prox[i]) {
          t.prox[i] = tk + Math.max(1, Math.round(1200 / rpm))
          t.recuo[i] = 1
          var gun = armas.getStackInSlot(i)
          if (!gun.isEmpty()) tmcSom(m, t, i, gun)
        }
      }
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
    pose.pushPose()
    pose.translate(0.5 + fc.dx * TMC.PIVO, TMC.PIVO_Y, 0.5 + fc.dz * TMC.PIVO)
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

MBDMachineEvents.onRegisterCustomRenderers(event => {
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
