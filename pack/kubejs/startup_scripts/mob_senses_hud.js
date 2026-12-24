// Apocalypse Survival - painel "Caution / Noise / Light" do Mob Senses: só com o Amuleto de Alerta e 40% menor.
// 26.12.6.0: o painel NÃO aparece por padrão. Só aparece com o Amuleto de Alerta (kubejs:amuleto_alerta) num slot
// do Curios (amuleto_alerta.js, global.amuletoAlertaEquipado). O inventário do Curios do próprio jogador é
// sincronizado pelo Curios para o cliente, então funciona igual em multiplayer.
// O Mob Senses 1.9.2 não tem opção de escala (config/mobsenses-client.properties só tem posição, deslocamento,
// opacidade, estilo e modo compacto). Este script desenha o painel do próprio mod (StealthHudOverlay.drawHud, o
// mesmo código, as mesmas cores) dentro de um pose com escala 0,6 e desliga o desenho original do mod a cada quadro
// (StealthHudState.setEnabled(false); o mod continua lendo o próprio arquivo de config mesmo desligado). O liga/desliga
// do jogador continua valendo: enabled= no arquivo, /mshud on|off e a tela de configuração do mod. Âncora suportada:
// top_left (o padrão do pack); com outras âncoras o painel fica deslocado em direção ao canto superior esquerdo.
// Se o desenho em escala falhar (versão nova do mod, classe renomeada), o script passa a ligar o painel original do mod
// só enquanto o amuleto estiver equipado; se nem isso der, o painel fica desligado.
// ForgeEvents só existe no startup; o evento de renderização só existe no cliente.
// Dentro do evento é var, não const/let: o Rhino do KubeJS acusa "redeclaration of var" de const dentro de try numa
// função chamada várias vezes (aconteceu na 26.12.5.0: o painel voltava ao tamanho original no primeiro quadro).

const MS_ESCALA = 0.6

if (Platform.isClientEnvironment()) {
  let msModo = 'escala' // 'escala' -> 'nativo' (painel do mod, sem escala) -> 'off'
  let MS = null
  let msAmuletoTick = -1
  let msAmuleto = false

  // Recalcula uma vez por tick do jogador (o render roda a cada quadro).
  const msTemAmuleto = (player) => {
    var t = player.tickCount
    if (t != msAmuletoTick) {
      msAmuletoTick = t
      msAmuleto = global.amuletoAlertaEquipado != null && global.amuletoAlertaEquipado(player) == true
    }
    return msAmuleto
  }

  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Post', event => {
    if (msModo == 'off') return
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
      hud = MS.mod.hud()
      if (mc.player == null || mc.level == null) { hud.setEnabled(false); return }
      var amuleto = msTemAmuleto(mc.player)
      if (msModo == 'nativo') { hud.setEnabled(amuleto); return }
      hud.setEnabled(false) // o listener do mod para de desenhar; quem desenha agora é este script
      if (!amuleto) return
      var cfg = MS.mod.clientSettings()
      if (cfg.file() == null) return // o próprio mod ainda não leu o arquivo do cliente (lê no próximo quadro)
      if (mc.options.hideGui || mc.options.renderDebug) return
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
      if (msModo == 'escala' && hud != null) {
        msModo = 'nativo'
        console.error('Mob Senses em escala ' + MS_ESCALA + ' falhou; painel original do mod, só com o Amuleto de Alerta: ' + e)
      } else {
        msModo = 'off'
        try { if (hud != null) hud.setEnabled(false) } catch (e2) { }
        console.error('Painel do Mob Senses desligado (falha ao checar o Amuleto de Alerta): ' + e)
      }
    }
  })
}
