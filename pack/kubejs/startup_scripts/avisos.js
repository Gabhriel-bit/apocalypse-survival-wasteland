// Avisos de conquista, de missão e de arma: um por vez, menores e no canto superior esquerdo. No direito tapavam os efeitos do jogador.
// Esperam enquanto há uma cena e no primeiro minuto de uma luta. O desenho é o do próprio aviso; aqui só mudam lugar, tamanho e hora.
// Também dá nome ao botão do Create no menu principal. Só cliente. global.AVISOS_FORA = false devolve os avisos ao lugar do jogo.
global.AVISOS_FORA = true
var AVI = { fila: [], agora: null, luta: 0, golpe: 0, visto: 0, mc: null, menu: null }
const AVI_LUTA = 60000        // quanto dura o silêncio desde o primeiro golpe
const AVI_CALMA = 15000       // sem golpes por este tempo, o próximo começa outra luta
const AVI_LIMITE = 300000     // de luta em luta, ninguém espera mais do que isto
const AVI_MAX = 8
const AVI_NOSSOS = /\.(AdvancementToast|ToastQuestObject|RewardToast|CustomToast|GunLevelUpToast)$/

function aviErro(onde, e) { global.AVISOS_FORA = false; AVI.fila = []; AVI.agora = null; console.error('[Apocalypse] toasts: ' + onde + ': ' + e) }
function aviGolpe(t) { if (t - AVI.golpe > AVI_CALMA) AVI.luta = t; AVI.golpe = t }
function aviCena() { var C = global.CINE; return C != null && Boolean(C.activa || C.tapa || C.tono) }
function aviEspera(t) {      // true: agora não é hora de mostrar nada
  var v = AVI.agora != null ? AVI.agora : AVI.fila.length > 0 ? AVI.fila[0] : null
  if (aviCena()) return true
  if (AVI.luta == 0 || t - AVI.luta >= AVI_LUTA) return false
  return !(v != null && t - v.t > AVI_LIMITE && t - AVI.golpe > 5000)
}
// tamanho em que cada ponto do desenho continua inteiro na tela; com a interface em 1 ou 2 a letra menor não se lê
function aviEscala(gs) { return gs > 2 ? (gs - 1) / gs : 1 }

function aviChega(ev) {
  var a = ev.getToast(), n = String(a.getClass().getName())
  if (AVI.mc.player == null) return
  if (/\.RecipeToast$/.test(n)) { ev.setCanceled(true); return }      // fala do livro de receitas, que o pack não tem
  if (!AVI_NOSSOS.test(n)) return
  ev.setCanceled(true)
  AVI.fila.push({ a: a, t: Date.now(), ms: 0 })
  if (AVI.fila.length > AVI_MAX) AVI.fila.shift()
}

function aviDesenha(g, t, gs) {
  var mc = AVI.mc, o = AVI.agora, passou = Math.min(250, t - AVI.visto), k, w, fica
  AVI.visto = t
  if (Number(mc.player.hurtTime) > 0) aviGolpe(t)
  if (aviEspera(t)) {      // quase não se viu: volta para a fila
    if (o != null && o.ms < 2000) { o.ms = 0; AVI.fila.unshift(o) }
    AVI.agora = null
    return
  }
  if (o == null) {
    if (AVI.fila.length == 0) return
    o = AVI.agora = AVI.fila.shift(); passou = 0
    Java.loadClass('net.minecraft.client.gui.components.toasts.Toast$Visibility').SHOW.playSound(mc.getSoundManager())
  }
  o.ms += passou
  k = aviEscala(gs); w = Number(o.a.width()) * k
  g.pose().pushPose()
  try {
    g.pose().translate(-w * Math.pow(1 - Math.min(1, o.ms / 300), 2), 16, 0)
    g.pose().scale(k, k, 1)
    fica = String(o.a.render(g, mc.getToasts(), o.ms)) == 'SHOW'
  } finally { g.pose().popPose() }
  if (!fica || o.ms > 60000) AVI.agora = null
}

// o Create põe o botão no mesmo evento em que a tela abre, antes ou depois daqui: por isso só se procura no primeiro quadro
function aviMenuAbre(tela) { AVI.menu = String(tela.getClass().getName()) == 'net.minecraft.client.gui.screens.TitleScreen' ? tela : null }
function aviMenuQuadro(tela) {
  if (AVI.menu == null || tela != AVI.menu) return
  AVI.menu = null
  tela.children().forEach(b => {
    if (/\.OpenCreateMenuButton$/.test(String(b.getClass().getName()))) b.setTooltip(Java.loadClass('net.minecraft.client.gui.components.Tooltip').create(Java.loadClass('net.minecraft.network.chat.Component').translatable('menu.apocalypse.create')))
  })
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.ToastAddEvent', event => {
    if (!global.AVISOS_FORA) return
    try { if (AVI.mc == null) AVI.mc = Java.loadClass('net.minecraft.client.Minecraft').getInstance(); aviChega(event) } catch (e) { aviErro('add', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Post', event => {
    if (!global.AVISOS_FORA) return
    try {
      if (AVI.mc == null) AVI.mc = Java.loadClass('net.minecraft.client.Minecraft').getInstance()
      if (AVI.mc.player == null) return
      // com uma tela aberta o tempo não corre: o aviso continua ao fechar
      if (AVI.mc.screen != null || AVI.mc.options.hideGui || AVI.mc.options.renderDebug) { AVI.visto = Date.now(); return }
      aviDesenha(event.getGuiGraphics(), Date.now(), Number(event.getWindow().getGuiScale()))
    } catch (e) { aviErro('draw', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ClientPlayerNetworkEvent$LoggingOut', event => { AVI.fila = []; AVI.agora = null; AVI.luta = 0; AVI.golpe = 0 })
  ForgeEvents.onEvent('net.minecraftforge.event.entity.player.AttackEntityEvent', event => {
    if (event.getEntity().getLevel().isClientSide()) aviGolpe(Date.now())
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Init$Post', event => {
    try { aviMenuAbre(event.getScreen()) } catch (e) { console.warn('[Apocalypse] Create button text: ' + e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Render$Pre', event => {
    if (AVI.menu == null) return
    try { aviMenuQuadro(event.getScreen()) } catch (e) { AVI.menu = null; console.warn('[Apocalypse] Create button text: ' + e) }
  })
  if (Platform.isLoaded('tacz')) ForgeEvents.onEvent('com.tacz.guns.api.event.common.GunFireEvent', event => {
    var p = event.getShooter()
    if (AVI.mc != null && p == AVI.mc.player) aviGolpe(Date.now())
  })
}
