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
// Também nada de const/let dentro do if (Platform.isClientEnvironment()): no cliente o Rhino acusou "redeclaration of
// var msTemAmuleto" ao carregar e o script inteiro parava (26.12.6.0 teste-1: o painel aparecia sempre). O estado
// fica no objeto MSH do topo e as funções são declarações de topo.
// Abaixo do FPS do Chloride (26.12.6.0): o contador "FPS | MIN | AVG" (config/chloride-client.toml, [overlay.fps],
// verticalMargin = 12) fica a 12 pixels REAIS do topo em qualquer escala de GUI e tem a altura de uma linha de texto da
// GUI (8 px com a sombra). O painel desce para MS_FPS_FOLGA px abaixo dele: em pixels de GUI o FPS termina em
// 12/escala + 8 (escala 3: ~12; escala 1: 20). O x e o deslocamento do arquivo do mod continuam valendo (borda esquerda).
// O cache do amuleto é pelo relógio do JavaScript (Date.now(), 100 ms): player.tickCount e level.getGameTime() não
// existem pelo Rhino no cliente (o primeiro dava sempre o mesmo valor e o painel nunca aparecia; o segundo dá
// "Cannot find function getGameTime"). Uma falha ao checar o amuleto só esconde o painel, sem desligar o modo em escala.

const MS_ESCALA = 0.6
const MS_CACHE_MS = 100
const MS_FPS_MARGEM = 12 // verticalMargin do [overlay.fps] do Chloride, em pixels reais
const MS_FPS_ALTURA = 8  // linha de texto da GUI com a sombra
const MS_FPS_FOLGA = 3   // pixels de GUI entre o FPS e o painel
const MS_TOPO = 6        // topo do painel sem o deslocamento: y=10 do mobsenses-client.properties x escala 0,6
const MSH = {
  modo: 'escala', // 'escala' -> 'nativo' (painel do mod, sem escala) -> 'off'
  MS: null,
  tempo: 0,
  amuleto: false,
  avisou: false
}

// Recalcula no máximo a cada 100 ms (o render roda a cada quadro).
function msTemAmuleto(mc) {
  var t = Date.now()
  if (t - MSH.tempo >= MS_CACHE_MS) {
    MSH.tempo = t
    try {
      MSH.amuleto = global.amuletoAlertaEquipado != null && global.amuletoAlertaEquipado(mc.player) == true
    } catch (e) {
      MSH.amuleto = false
      if (!MSH.avisou) { MSH.avisou = true; console.error('Amuleto de Alerta: falha ao checar o slot do Curios; painel escondido: ' + e) }
    }
  }
  return MSH.amuleto
}

// Quanto descer o painel (pixels de GUI) para começar logo abaixo do FPS do Chloride.
function msDesceFps(mc) {
  var esc = Number(mc.getWindow().getGuiScale())
  if (!(esc > 0)) esc = 1
  return Math.max(0, Math.ceil(MS_FPS_MARGEM / esc) + MS_FPS_ALTURA + MS_FPS_FOLGA - MS_TOPO)
}

function msRender(event) {
  if (MSH.modo == 'off') return
  var hud = null
  try {
    if (MSH.MS == null) {
      MSH.MS = {
        mod: Java.loadClass('com.kasper.mobsenses.MobSenses'),
        overlay: Java.loadClass('com.kasper.mobsenses.b.forge_1_20_1.client.StealthHudOverlay'),
        canvas: Java.loadClass('com.kasper.mobsenses.b.forge_1_20_1.GuiCanvas'),
        mc: Java.loadClass('net.minecraft.client.Minecraft')
      }
    }
    var MS = MSH.MS
    var mc = MS.mc.getInstance()
    hud = MS.mod.hud()
    if (mc.player == null || mc.level == null) { hud.setEnabled(false); MSH.tempo = 0; return }
    var amuleto = msTemAmuleto(mc)
    if (MSH.modo == 'nativo') { hud.setEnabled(amuleto); return }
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
    if (global.CINTURON) return // com o cinto (cinturon.js) a leitura aparece no próprio amuleto
    var g = event.getGuiGraphics()
    g.pose().pushPose()
    try {
      g.pose().translate(0, msDesceFps(mc), 0)
      g.pose().scale(MS_ESCALA, MS_ESCALA, 1)
      MS.overlay.drawHud(new MS.canvas(g, mc.font), hud, cfg)
    } finally {
      g.pose().popPose()
    }
  } catch (e) {
    if (MSH.modo == 'escala' && hud != null) {
      MSH.modo = 'nativo'
      console.error('Mob Senses em escala ' + MS_ESCALA + ' falhou; painel original do mod, só com o Amuleto de Alerta: ' + e)
    } else {
      MSH.modo = 'off'
      try { if (hud != null) hud.setEnabled(false) } catch (e2) { }
      console.error('Painel do Mob Senses desligado (falha ao checar o Amuleto de Alerta): ' + e)
    }
  }
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Post', event => msRender(event))
}
