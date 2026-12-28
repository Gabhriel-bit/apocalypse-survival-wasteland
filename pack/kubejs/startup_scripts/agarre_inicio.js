// Agarre con mordida, parte del cliente que solo se registra al abrir el juego: quién se mueve, cámara, mano y las opciones.
// Con nadie agarrado cada evento hace una comparación y sale. Lo demás está en client_scripts/agarre_cliente.js.
// yo: null, o { z: zombi, t: ticks que lleva, muerde: tick de la mordida o -1 }
global.AGC = { yo: null, baja: false, op: { blood: true, camera: true, scene: true }, erro: false }
global.agcErro = e => { global.AGC.yo = null; if (!global.AGC.erro) { global.AGC.erro = true; console.error('[agarre] cliente: ' + e) } }
// cuánto se sacude la cámara, en grados: con el forcejeo y con el tirón de la mordida
global.agcCamara = (t, muerde) => {
  var w = Math.min(1, t / 8), m = muerde >= 0 ? Math.max(0, 1 - Math.abs(t - muerde - 7) / 7) : 0
  return { cabeceo: w * (0.7 * Math.sin(t * 1.15) + 0.4 * Math.sin(t * 1.85 + 1)) - 5 * m, vuelco: w * 1.1 * Math.sin(t * 0.9 + 2) + 7 * m }
}
function agcOuve(evento, fn) {
  ForgeEvents.onEvent(evento, event => {
    if (global.AGC.yo == null) return
    try { fn(event, global.AGC.yo) } catch (e) { global.agcErro(e) }
  })
}
if (Platform.isClientEnvironment()) {
  agcOuve('net.minecraftforge.client.event.MovementInputUpdateEvent', e => {
    var i = e.getInput()
    global.AGC.baja = i.jumping == true                 // la tecla de saltar es la de forcejear
    i.leftImpulse = 0; i.forwardImpulse = 0; i.jumping = false; i.shiftKeyDown = false; i.up = false; i.down = false; i.left = false; i.right = false
  })
  agcOuve('net.minecraftforge.client.event.ViewportEvent$ComputeCameraAngles', (e, yo) => {
    if (!global.AGC.op.camera || !global.AGC.op.scene || e.getCamera().getEntity() != Client.player) return
    var c = global.agcCamara(yo.t + Number(e.getPartialTick()), yo.muerde)
    e.setPitch(Number(e.getPitch()) + c.cabeceo); e.setRoll(Number(e.getRoll()) + c.vuelco)
  })
  agcOuve('net.minecraftforge.client.event.RenderHandEvent', e => { if (global.AGC.op.scene) e.setCanceled(true) })
  agcOuve('net.minecraftforge.client.event.InputEvent$InteractionKeyMappingTriggered', e => { e.setSwingHand(false); e.setCanceled(true) })
  // la mochila no se abre a mitad del forcejeo; la pausa y el chat sí
  agcOuve('net.minecraftforge.client.event.ScreenEvent$Opening', e => { if (e.getNewScreen() instanceof Java.loadClass('net.minecraft.client.gui.screens.inventory.AbstractContainerScreen')) e.setCanceled(true) })

  // /grab blood|camera|scene on|off : solo en este cliente; queda en kubejs/config/agarre_cliente.json
  ForgeEvents.onEvent('net.minecraftforge.client.event.RegisterClientCommandsEvent', event => {
    var Cm = Java.loadClass('net.minecraft.commands.Commands'), Cp = Java.loadClass('net.minecraft.network.chat.Component'), raiz = Cm.literal('grab')
    Object.keys(global.AGC.op).forEach(n => {
      var rama = Cm.literal(n)
      ;['on', 'off'].forEach(v => {
        rama = rama.then(Cm.literal(v).executes(c => {
          global.AGC.op[n] = v == 'on'
          JsonIO.write('kubejs/config/agarre_cliente.json', { blood: global.AGC.op.blood, camera: global.AGC.op.camera, scene: global.AGC.op.scene })
          Client.player.displayClientMessage(Cp.translatable('hud.apocalypse.grab_' + n + '_' + v), true)
          return 1
        }))
      })
      raiz = raiz.then(rama)
    })
    event.getDispatcher().register(raiz)
  })
  try {
    var agcGuardada = JsonIO.read('kubejs/config/agarre_cliente.json')
    if (agcGuardada) Object.keys(global.AGC.op).forEach(n => { if (agcGuardada[n] != null) global.AGC.op[n] = String(agcGuardada[n]) == 'true' })
  } catch (e) { console.warn('agarre: opciones ilegibles, uso las normales') }
}
// la mordida no lo empuja: sigue agarrado hasta que el zombi lo suelta
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingKnockBackEvent', event => { if (global.AGA && global.AGA.morde == true) event.setCanceled(true) })
// el agarrado no dispara ni pega con el arma, en el servidor y en su pantalla
if (Platform.isLoaded('tacz')) ['GunShootEvent', 'GunFireEvent', 'GunMeleeEvent'].forEach(n => ForgeEvents.onEvent('com.tacz.guns.api.event.common.' + n, event => {
  try {
    var p = event.getShooter()
    if (p == null || !p.isPlayer()) return
    if (p.level.isClientSide() ? global.AGC.yo != null && p == Client.player : global.agaDe && global.agaDe(p)) event.setCanceled(true)
  } catch (e) { global.agcErro(e) }
}))
