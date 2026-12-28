// O escudo comum aparece como uma de três peças improvisadas: tampa de lixo, porta de armário ou placa de rua.
// Só grava CustomModelData, uma vez; id, resistência, receita e Apotheosis ficam iguais. Sem o dado, aparece a tampa.
// event.item é uma cópia: marcar nela não muda o escudo do jogador. A marca vai nos que estão de verdade no inventário.
PlayerEvents.inventoryChanged('minecraft:shield', event => {
  let inv = event.player.getInventory(), i, s, t
  for (i = 0; i < inv.getContainerSize(); i++) {
    s = inv.getItem(i)
    if (String(s.getId()) != 'minecraft:shield') continue
    t = s.getOrCreateTag()
    if (!t.contains('CustomModelData')) t.putInt('CustomModelData', 1 + Math.floor(Math.random() * 3))
  }
})
