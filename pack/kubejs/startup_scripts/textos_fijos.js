// Apocalypse Survival - textos que dois mods escrevem em inglês dentro do próprio código, sem chave de tradução: no Simple
// Hearts, a ficha dos corações e da sopa e os avisos ao usá-los; no TFMG, os combustíveis na ficha dos cilindros de motor.
// Aqui, só no cliente, cada linha é trocada pela chave do pack ou, nos combustíveis, pelo nome que o líquido já tem.
// A linha é reconhecida pelo texto inteiro, sem as cores: se o mod mudar a frase, ela volta a sair como ele a escreve.
global.TXF = {
  CHAVE: 'simple_hearts.apoc.',
  COMBUSTIVEIS: ['gasoline', 'naphtha', 'kerosene', 'diesel', 'creosote', 'furnace_gas', 'lpg'],
  FRASES: {
    'Immense power radiates from this beautifully blue heart.': 'eternal_heart.1',
    'Gives 5 hearts that persist after death.': 'eternal_heart.2',
    'Gives one heart. Persists even after death.': 'heart_container',
    'Gives one heart. Fades away upon death.': 'heart_piece',
    'A mangled and broken heart. Maybe some glowstone': 'rotten_heart.1',
    'could do the trick.': 'rotten_heart.2',
    'Takes away a Heart Container upon': 'rotten_soup.1',
    'consumption, or Eternal Hearts.': 'rotten_soup.2',
    'You have the maximum amount of Eternal Hearts!': 'max.eternal_heart',
    'You have the maximum amount of Heart Containers!': 'max.heart_container',
    'You have the maximum amount of Heart Pieces!': 'max.heart_piece',
    'Sacrificing a Heart Container.': 'drain.heart_container',
    'Sacrificing an Eternal Heart.': 'drain.eternal_heart',
    'You have no hearts left to give.': 'drain.none',
    'Do /kill for the health to go away.': 'clear',
    'Your health is lower due to the Heart Container limit being changed.': 'limit.heart_container',
    'Your health is lower due to the Eternal Heart limit being changed.': 'limit.eternal_heart'
  }
}
// a chave da frase, ou '' se não é uma das da lista
global.TXF.chave = texto => {
  var c = global.TXF.FRASES[String(texto).replace(/§./g, '').trim()]
  return typeof c == 'string' ? global.TXF.CHAVE + c : '' // "constructor" também existe em todo objeto
}
// "- Furnace Gas" -> 'fluid.tfmg.furnace_gas'; '' se não é um combustível da lista
global.TXF.combustivel = texto => {
  var t = String(texto)
  if (t.indexOf('- ') != 0) return ''
  var n = t.substring(2).toLowerCase().replace(/ /g, '_')
  return global.TXF.COMBUSTIVEIS.indexOf(n) >= 0 ? 'fluid.tfmg.' + n : ''
}

if (Platform.isClientEnvironment()) {
  ForgeEvents.onEvent('net.minecraftforge.event.entity.player.ItemTooltipEvent', e => {
    var id = String(e.getItemStack().getId()), l = e.getToolTip()
    if (id.indexOf('tfmg:') == 0 && id.indexOf('engine_cylinder') > 0) {
      for (var j = 0; j < l.size(); j++) {
        var f = global.TXF.combustivel(l.get(j).getString())
        if (f != '') l.set(j, Text.of('- ').append(Text.translate(f)).aqua())
      }
    }
    if (id.indexOf('simple_hearts:') != 0) return
    for (var i = 0; i < l.size(); i++) {
      var c = global.TXF.chave(l.get(i).getString())
      if (c != '') l.set(i, Text.translate(c))
    }
  })
  // vale para a conversa e para a linha acima da barra
  ForgeEvents.onEvent('net.minecraftforge.client.event.ClientChatReceivedEvent$System', e => {
    var c = global.TXF.chave(e.getMessage().getString())
    if (c != '') e.setMessage(Text.translate(c))
  })
}
