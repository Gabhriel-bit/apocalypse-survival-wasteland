// O que o texto "[O] Interact" diz sobre móveis, carros e portas de ferro. O bloco não conta se já foi revistado: pergunta ao servidor
// (server_scripts/interagir.js) ao mirar e a cada meio segundo. Enquanto não há resposta, não mostra nada.
var ITG = { k: '', e: '', t: 0, pediu: 0, erro: false, J: null }
const ITG_CADA = 500, ITG_MIN = 100                                    // ms

function itgJ() {
  if (ITG.J == null) ITG.J = {
    mc: Java.loadClass('net.minecraft.client.Minecraft').getInstance(), C: Java.loadClass('net.minecraft.network.chat.Component'),
    Arma: Java.loadClass('com.tacz.guns.api.item.IGun'), Corpo: Java.loadClass('me.xjqsh.lrtactical.api.item.IMeleeWeapon'),
    Op: Java.loadClass('com.tacz.guns.config.client.RenderConfig')
  }
  return ITG.J
}
// null = não é conosco; '' = ainda sem resposta; senão a resposta do servidor
function itgOlha(J, agora) {
  var h = J.mc.hitResult, p = J.mc.player, q, k
  if (h == null || p == null || String(h.getType()) != 'BLOCK') return null
  q = h.getBlockPos()
  if (!p.level.getBlock(q.getX(), q.getY(), q.getZ()).hasTag('apocalypse:interact_ask')) return null
  k = q.getX() + ',' + q.getY() + ',' + q.getZ()
  if (k != ITG.k) { ITG.k = k; ITG.e = ''; ITG.t = 0 }
  if (agora - ITG.t >= ITG_CADA && agora - ITG.pediu >= ITG_MIN) { ITG.t = ITG.pediu = agora; p.sendData('apoc_interagir', { x: q.getX(), y: q.getY(), z: q.getZ() }) }
  return ITG.e
}
NetworkEvents.dataReceived('apoc_interagir', event => {
  var d = event.data
  if (d.getInt('x') + ',' + d.getInt('y') + ',' + d.getInt('z') == ITG.k) ITG.e = String(d.getString('e'))
})
// os dois textos (armas do TaCZ e armas brancas do LR Tactical) passam por aqui antes de aparecer
global.itgSobre = event => {
  var id = String(event.getOverlay().id()), J, e, f, t, w, m
  if (id != 'tacz:tac_interact_key_overlay' && id != 'lrtactical:lrt_interact_key_overlay') return
  try {
    J = itgJ(); m = J.mc.player == null ? null : J.mc.player.getMainHandItem().getItem()
    if (!(m instanceof J.Arma || m instanceof J.Corpo) || J.mc.player.isSpectator()) return      // sem arma na mão os mods não mostram nada
    e = itgOlha(J, Date.now())
    if (e == null || e == 'sim') return
    event.setCanceled(true)
    if (e != 'vazio' || (id.charAt(0) == 't') != (m instanceof J.Arma) || J.Op.DISABLE_INTERACT_HUD_TEXT.get()) return
    f = J.mc.font; t = J.C.translatable('apocalypse.search.hint_empty'); w = event.getWindow()
    event.getGuiGraphics().drawWordWrap(f, t, Math.floor((Number(w.getGuiScaledWidth()) - Number(f.width(t.getString()))) / 2), Math.floor(Number(w.getGuiScaledHeight()) / 2 - 25), 9999, 0xAAAAAA)      // drawString e width(Component) são ambíguos no Rhino
  } catch (x) { if (!ITG.erro) { ITG.erro = true; console.error('[interagir] ' + x) } }
}
