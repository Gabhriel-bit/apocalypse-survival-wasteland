// Teclas para abrir as estatísticas e a tela de classe e atributos sem passar pelo inventário. Só cliente.
// Mudam em Opções > Controles > Apocalypse Survival. Alt + letra: as letras sozinhas já têm dono no pack.
// global.atalhoDica(nome): o cartel do botão do inventário, com a tecla que o jogador escolheu.
const ATALHOS = {
  stats: { letra: 76, tecla: null, abre: () => { if (global.estatAbrir) global.estatAbrir() } },                      // Alt + L
  attributes: { letra: 75, tecla: null, abre: () => { if (global.clsPedeAtributos) global.clsPedeAtributos() } }      // Alt + K
}
const ATALHO_ERRO = {}

function atalhoErro(onde, e) {
  if (ATALHO_ERRO[onde]) return
  ATALHO_ERRO[onde] = true
  console.error('[Apocalypse] teclas das telas: ' + onde + ': ' + e)
}

global.atalhoDica = nome => {
  var t = Text.translate('key.apocalypse.' + nome), k = ATALHOS[nome].tecla
  try { if (k != null && !k.isUnbound()) t = t.append(Text.of('\n[' + k.getTranslatedKeyMessage().getString() + ']').gray()) } catch (e) { atalhoErro('dica', e) }
  return t
}

if (Platform.isClientEnvironment()) {
  ForgeModEvents.onEvent('net.minecraftforge.client.event.RegisterKeyMappingsEvent', event => {
    try {
      var Tecla = Java.loadClass('net.minecraft.client.KeyMapping'), Uso = Java.loadClass('net.minecraftforge.client.settings.KeyConflictContext')
      var Mod = Java.loadClass('net.minecraftforge.client.settings.KeyModifier'), Tipo = Java.loadClass('com.mojang.blaze3d.platform.InputConstants$Type')
      Object.keys(ATALHOS).forEach(n => {
        ATALHOS[n].tecla = new Tecla('key.apocalypse.' + n, Uso.IN_GAME, Mod.ALT, Tipo.KEYSYM, ATALHOS[n].letra, 'key.categories.apocalypse')
        event.register(ATALHOS[n].tecla)
      })
    } catch (e) { atalhoErro('registro', e) }
  })
  ForgeEvents.onEvent('net.minecraftforge.event.TickEvent$ClientTickEvent', event => {
    if (String(event.phase) != 'END') return
    Object.keys(ATALHOS).forEach(n => {
      var a = ATALHOS[n], foi = false
      if (a.tecla == null) return
      try {
        while (a.tecla.consumeClick()) foi = true
        if (foi && Client.player != null && Client.screen == null) a.abre()
      } catch (e) { atalhoErro(n, e) }
    })
  })
}
