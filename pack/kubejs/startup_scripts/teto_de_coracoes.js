// Teto de corações do Simple Hearts: 5 Heart Piece (caem ao morrer, como sempre) e um Eternal Heart por pessoa (não cai).
// Não usar os limites de config/simplehearts.json: ao renascer, o mod TIRA os Eternal Heart que passam do limite. Aqui só se impede o próximo:
// quem já tinha mais num mundo antigo fica com o que tem. Roda nos dois lados, senão o cliente gasta o item e soma o coração sozinho.
global.CORACOES_TETO = { 'simple_hearts:heart_piece': ['HeartPieceCount', 5], 'simple_hearts:eternal_heart': ['EternalHeartCount', 1] }
const TC_Vars = Java.loadClass('net.yrit.simplehearts.network.SimpleHeartsModVariables')
global.coracoesTem = (p, campo) => { var v = p.getCapability(TC_Vars.PLAYER_VARIABLES_CAPABILITY).orElse(null); return v == null ? 0 : Number(v[campo]) }
global.coracaoNoTeto = event => {
  var t = global.CORACOES_TETO[String(event.getItemStack().getId())], p = event.getEntity()
  if (!t || global.coracoesTem(p, t[0]) < t[1]) return
  event.setCanceled(true)
  if (!p.level.isClientSide()) p.displayClientMessage(Text.translate('apocalypse.avisos.heart_at_its_limit', t[1].toFixed(0)), true)
}
ForgeEvents.onEvent('net.minecraftforge.event.entity.player.PlayerInteractEvent$RightClickItem', event => global.coracaoNoTeto(event))
