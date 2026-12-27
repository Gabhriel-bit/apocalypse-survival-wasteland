// O bilhete colado na cabine do trem de carga: clicar entrega o livro com o texto, se o jogador ainda não o tiver.
// O texto é traduzido no cliente (apocalypse.place.train.*, já na release).
function nmqTem(p) {
  var inv = p.getInventory(), i, s
  for (i = 0; i < inv.getContainerSize(); i++) {
    s = inv.getItem(i)
    if (String(s.getId()) == 'minecraft:written_book' && s.nbt != null && String(s.nbt.getString('apoc_nota')) == 'train') return true
  }
  return false
}

BlockEvents.rightClicked(event => {
  if (String(event.block.id).indexOf('apocalypse:engineer_note') != 0 || String(event.hand) != 'MAIN_HAND') return
  if (!nmqTem(event.player)) {
    event.player.give(Item.of('minecraft:written_book', '{apoc_nota:"train",title:"Engineer\'s Note",author:"",resolved:1b,pages:[\'{"translate":"apocalypse.place.train.note"}\'],display:{Name:\'{"translate":"apocalypse.place.train.title","italic":false}\'}}'))
  }
  event.cancel()
})
