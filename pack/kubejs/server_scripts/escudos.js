// O escudo comum aparece como uma de três peças improvisadas: tampa de lixo, porta de armário ou placa de rua.
// Só grava CustomModelData, uma vez; id, resistência, receita e Apotheosis ficam iguais. Sem o dado, aparece a tampa.
PlayerEvents.inventoryChanged('minecraft:shield', event => {
  let t = event.item.getOrCreateTag()
  if (!t.contains('CustomModelData')) t.putInt('CustomModelData', 1 + Math.floor(Math.random() * 3))
})
