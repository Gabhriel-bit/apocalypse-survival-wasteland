// Apocalypse Survival - contorno do erro do TFMG 1.0.2f no overlay dos óculos do Create ('create:goggle_info').
// O TFMG injeta código no começo do GoggleOverlayRenderer.renderOverlay do Create que converte mc.hitResult para
// BlockHitResult sem conferir o tipo. Com a mira numa entidade (zumbi, item no chão, avião) isso estoura a cada quadro:
// o Forge pega a exceção, escreve "Error rendering overlay 'create:goggle_info'" no log e segue. Numa sessão de meia
// hora da 26.12.5.0 foram mais de 40 mil exceções (CPU no render thread e um latest.log de vários MB).
// O Create não desenha nada com a mira numa entidade (os óculos só mostram informação de bloco), então cancelar o
// overlay nesse caso não muda o que aparece na tela. Com a mira num bloco nada muda.
// O TFMG 1.0.2f é a última versão para 1.20.1 (17/12/2025): tirar este script quando sair uma que corrija.
// ForgeEvents só existe no startup; o evento de renderização só existe no cliente.
// Dentro do evento é var, não const/let (o Rhino do KubeJS acusa "redeclaration" em função chamada várias vezes).

if (Platform.isClientEnvironment()) {
  let ocAtivo = true
  let OC = null

  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiOverlayEvent$Pre', event => {
    if (!ocAtivo) return
    try {
      if (OC == null) {
        OC = { mc: Java.loadClass('net.minecraft.client.Minecraft') }
      }
      if (String(event.getOverlay().id()) != 'create:goggle_info') return
      var hit = OC.mc.getInstance().hitResult
      if (hit != null && String(hit.getType()) == 'ENTITY') event.setCanceled(true)
    } catch (e) {
      ocAtivo = false
      console.error('Overlay dos óculos do Create: contorno do erro do TFMG desligado: ' + e)
    }
  })
}
