// Apocalypse Survival - painel "Caution / Noise / Light" do Mob Senses 40% menor (escala 0,6).
// O Mob Senses 1.9.2 não tem opção de escala (config/mobsenses-client.properties só tem posição, deslocamento,
// opacidade, estilo e modo compacto). Este script desenha o painel do próprio mod (StealthHudOverlay.drawHud, o
// mesmo código, as mesmas cores) dentro de um pose com escala e desliga o desenho original do mod a cada quadro
// (StealthHudState.setEnabled(false)). O liga/desliga do jogador continua valendo: enabled= no arquivo, /mshud on|off
// e a tela de configuração do mod. Âncora suportada: top_left (o padrão do pack); com outras âncoras o painel fica
// deslocado em direção ao canto superior esquerdo.
// Se algo falhar (versão nova do mod, classe renomeada), o script devolve o painel original e para.
// ForgeEvents só existe no startup; o evento de renderização só existe no cliente.
// Dentro do evento é var, não const/let: o Rhino do KubeJS acusa "redeclaration of var" de const dentro de try numa
// função chamada várias vezes (aconteceu na 26.12.5.0: o painel voltava ao tamanho original no primeiro quadro).

const MS_ESCALA = 0.6

if (Platform.isClientEnvironment()) {
  let msAtivo = true
  let MS = null

  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Post', event => {
    if (!msAtivo) return
    var hud = null
    try {
      if (MS == null) {
        MS = {
          mod: Java.loadClass('com.kasper.mobsenses.MobSenses'),
          overlay: Java.loadClass('com.kasper.mobsenses.b.forge_1_20_1.client.StealthHudOverlay'),
          canvas: Java.loadClass('com.kasper.mobsenses.b.forge_1_20_1.GuiCanvas'),
          mc: Java.loadClass('net.minecraft.client.Minecraft')
        }
      }
      var mc = MS.mc.getInstance()
      var cfg = MS.mod.clientSettings()
      if (cfg.file() == null) return // o próprio mod ainda não leu o arquivo do cliente: deixa o primeiro quadro com ele
      hud = MS.mod.hud()
      hud.setEnabled(false) // o listener do mod para de desenhar; quem desenha agora é este script
      if (mc.player == null || mc.level == null || mc.options.hideGui || mc.options.renderDebug) return
      if (!cfg.enabled() || mc.player.isSpectator()) return
      var link = MS.mod.serverLink()
      if (link.connected() && !link.allowClientHud()) return // servidor travou o HUD (fair-play)
      MS.mod.setLocalPlayerId(mc.player.getUuid())
      MS.overlay.samplePlayer(mc.player, mc.level, hud, mc.getSingleplayerServer() == null)
      var g = event.getGuiGraphics()
      g.pose().pushPose()
      try {
        g.pose().scale(MS_ESCALA, MS_ESCALA, 1)
        MS.overlay.drawHud(new MS.canvas(g, mc.font), hud, cfg)
      } finally {
        g.pose().popPose()
      }
    } catch (e) {
      msAtivo = false
      try { if (hud != null) hud.setEnabled(true) } catch (e2) { }
      console.error('Mob Senses em escala ' + MS_ESCALA + ' falhou, volta o painel original do mod: ' + e)
    }
  })
}
