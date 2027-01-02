// Apocalypse Survival - Cinemáticas: peças que só podem ser registradas ao iniciar o jogo.
//   client_scripts/cine_dibujo.js: malhas, câmera e desenho. client_scripts/cine_abertura.js: roteiro e tela.
//   server_scripts/cine.js: quando começa, para quem, relógio comum e proteção. Documentação: docs/CINEMATICAS.md
//
// O jogador não se move, não muda de modo e o inventário não é tocado. A câmera é uma entidade que só existe no
// cliente dele e é usada quadro a quadro: se o jogo fechar no meio não fica nada para restaurar.
// Os eventos chamam funções de client_scripts por global, assim dá para corrigir com F3+T sem reiniciar.
// Regras do Rhino: var dentro das funções, nada de Math.PI, Date.now() como relógio.

global.CINE = { CANAL: 'apoc_cine', sh: null, post: null, cabina: null, activa: false, tela: null, muda: false, tono: false, tapa: false, n: 0, avisos: [], erro: {} }

global.cineErro = (onde, e) => {
  if (global.CINE.erro[onde]) return
  global.CINE.erro[onde] = true
  console.error('[Cine] ' + onde + ': ' + e)
}

function cineShaders(event) {
  var SI = Java.loadClass('net.minecraft.client.renderer.ShaderInstance'), RL = Java.loadClass('net.minecraft.resources.ResourceLocation')
  var F = Java.loadClass('com.mojang.blaze3d.vertex.DefaultVertexFormat'), rp = event.getResourceProvider()
  // ShaderInstance tem dois construtores que o Rhino não distingue: escolhe-se pela assinatura
  var SI2 = SI['(net.minecraft.server.packs.resources.ResourceProvider,net.minecraft.resources.ResourceLocation,com.mojang.blaze3d.vertex.VertexFormat)']
  event.registerShader(new SI2(rp, new RL('kubejs', 'cine_stage'), F.POSITION_COLOR_TEX_LIGHTMAP), s => { global.CINE.sh = s })
  event.registerShader(new SI2(rp, new RL('kubejs', 'cine_cabina'), F.POSITION_COLOR_TEX_LIGHTMAP), s => { global.CINE.cabina = s })
  event.registerShader(new SI2(rp, new RL('kubejs', 'cine_post'), F.POSITION_TEX), s => { global.CINE.post = s })
  console.info('[Cine] shaders listos')
}

// fora do if: neste Rhino uma função declarada dentro de um bloco não é vista do resto do arquivo
function cineOuve(evento, chave, fn) {
  ForgeEvents.onEvent(evento, event => {
    if (!global.CINE.activa) return
    try { fn(event) } catch (e) { global.cineErro(chave, e) }
  })
}

if (Platform.isClientEnvironment()) {
  // se um shader não compila, fica a versão mínima (texto e som sobre preto)
  ForgeModEvents.onEvent('net.minecraftforge.client.event.RegisterShadersEvent', event => {
    try { cineShaders(event) } catch (e) { global.cineErro('shaders', e) }
  })
  // com a cena aberta nenhuma outra tela a tapa
  ForgeEvents.onEvent('net.minecraftforge.client.event.ScreenEvent$Opening', event => {
    try { if (global.cineAoAbrir) global.cineAoAbrir(event) } catch (e) { global.cineErro('abrir', e) }
  })
  cineOuve('net.minecraftforge.client.event.ScreenEvent$Render$Pre', 'dibujo', e => global.cineDesenha(e))
  cineOuve('net.minecraftforge.client.event.ScreenEvent$KeyPressed$Pre', 'tecla', e => { global.cineTecla(Number(e.getKeyCode()), true); e.setCanceled(true) })
  cineOuve('net.minecraftforge.client.event.ScreenEvent$KeyReleased$Pre', 'tecla', e => { global.cineTecla(Number(e.getKeyCode()), false); e.setCanceled(true) })
  // o mouse também não: a lista do JEI continua viva embaixo da tela
  cineOuve('net.minecraftforge.client.event.ScreenEvent$MouseButtonPressed$Pre', 'mouse', e => { e.setCanceled(true); if (Number(e.getButton()) == 0) global.cineClic(Number(e.getMouseX()), Number(e.getMouseY())) })
  cineOuve('net.minecraftforge.client.event.ScreenEvent$MouseScrolled$Pre', 'mouse', e => { e.setCanceled(true); global.cineRueda(Number(e.getScrollDelta())) })
  ;['MouseButtonReleased', 'MouseDragged', 'CharacterTyped'].forEach(n => cineOuve('net.minecraftforge.client.event.ScreenEvent$' + n + '$Pre', 'mouse', e => e.setCanceled(true)))
  // a câmera sai dos olhos: posição, ângulo, FOV, mão e corpo
  cineOuve('net.minecraftforge.event.TickEvent$RenderTickEvent', 'cuadro', e => { if (String(e.phase) == 'START') global.cineAntes(Number(e.renderTickTime)) })
  cineOuve('net.minecraftforge.client.event.ViewportEvent$ComputeCameraAngles', 'angulo', e => global.cineAngulo(e))
  cineOuve('net.minecraftforge.client.event.ViewportEvent$ComputeFov', 'fov', e => global.cineFov(e))
  cineOuve('net.minecraftforge.client.event.RenderHandEvent', 'mano', e => global.cineMano(e))
  cineOuve('net.minecraftforge.client.event.RenderPlayerEvent$Pre', 'cuerpo', e => global.cineCuerpo(e))
  cineOuve('net.minecraftforge.client.event.RenderGuiEvent$Pre', 'interfaz', e => global.cineSinInterfaz(e))
  // o começo e o fim vão sem tela aberta: desenha sobre a interface e o corpo fica parado
  cineOuve('net.minecraftforge.client.event.RenderGuiEvent$Post', 'dibujo', e => global.cineSobre(e))
  cineOuve('net.minecraftforge.client.event.MovementInputUpdateEvent', 'quieto', e => global.cineQuieto(e))
  cineOuve('net.minecraftforge.client.event.InputEvent$InteractionKeyMappingTriggered', 'clic', e => { e.setSwingHand(false); e.setCanceled(true) })
  cineOuve('net.minecraftforge.client.event.InputEvent$Key', 'tecla', e => { if (Number(e.getAction()) < 2) global.cineTecla(Number(e.getKey()), Number(e.getAction()) == 1) })
  // ao entrar no mundo, preto sobre a interface até o servidor dizer se há cena: sem isto o mundo aparecia um segundo antes do ônibus
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Post', event => {
    if (!global.CINE.tapa || global.CINE.activa) return
    try { global.cineTapaPinta(event.getGuiGraphics()) } catch (e) { global.CINE.tapa = false; global.cineErro('tapa', e) }
  })
  // conquistas, missões e receitas não aparecem por cima da cena: ficam guardadas e saem depois (cAvisos)
  cineOuve('net.minecraftforge.client.event.ToastAddEvent', 'aviso', e => { e.setCanceled(true); global.CINE.avisos.push(e.getToast()) })
  // sem nomes flutuando sobre as cabeças
  cineOuve('net.minecraftforge.client.event.RenderNameTagEvent', 'nombre', e => e.setResult(Java.loadClass('net.minecraftforge.eventbus.api.Event$Result').DENY))
  // cenas que não tiram o controle: sem tela, embaixo da interface
  ForgeEvents.onEvent('net.minecraftforge.client.event.RenderGuiEvent$Pre', event => {
    if (!global.CINE.tono) return
    try { global.cineTonoPinta(event) } catch (e) { global.cineErro('tono', e) }
  })
  // enquanto o mundo está em pausa para o ouvido, só toca a cena
  ForgeEvents.onEvent('net.minecraftforge.client.event.sound.PlaySoundEvent', event => {
    // a trombeta da horda acompanha a primeira horda: é a única que passa
    if (global.CINE.muda && String(event.getName()).indexOf('cine.') != 0 && !(global.CINE.tono && String(event.getName()) == 'event.raid.horn')) event.setSound(null)
  })
}

// ---------- servidor: quem olha a cena não recebe dano nem é alvo ----------
// CINE.n = quantos estão olhando. Em zero, estes eventos não fazem nada além dessa comparação.
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingAttackEvent', event => {
  if (global.CINE.n == 0) return
  if (event.getEntity().isPlayer() && global.cineProtegido(event.getEntity())) event.setCanceled(true)
})
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingChangeTargetEvent', event => {
  if (global.CINE.n == 0) return
  var alvo = event.getNewTarget()
  if (alvo != null && alvo.isPlayer() && global.cineProtegido(alvo)) event.setCanceled(true)
})
// os primeiros minutos depois de acordar (server_scripts/parada_segura.js). CINE.parada = quantos jogadores ainda têm tempo
global.CINE.parada = 0
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.LivingChangeTargetEvent', event => {
  if (!(global.CINE.parada > 0)) return
  var alvo = event.getNewTarget()
  try { if (alvo != null && alvo.isPlayer() && global.paradaPoupa(event.getEntity(), alvo)) event.setCanceled(true) } catch (e) { global.cineErro('parada', e) }
})
// nem efeitos nocivos novos: os que ele já tinha seguem seu curso
const CineNo = Java.loadClass('net.minecraftforge.eventbus.api.Event$Result').DENY
ForgeEvents.onEvent('net.minecraftforge.event.entity.living.MobEffectEvent$Applicable', event => {
  if (global.CINE.n == 0) return
  if (event.getEntity().isPlayer() && global.cineProtegido(event.getEntity()) && !event.getEffectInstance().getEffect().isBeneficial()) event.setResult(CineNo)
})
