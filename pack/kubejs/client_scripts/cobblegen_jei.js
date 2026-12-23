// Apocalypse Survival - JEI da Mineração infinita (CobbleGen + Create). Tabela: docs/COBBLEGEN.md.
JEIEvents.information(event => {
  const geral = [
    'Mineração infinita: gerador de pedra comum (lava + água) + broca mecânica + crushing wheels + ventilador com água.',
    'O bloco EMBAIXO do bloco gerado muda o que sai (CobbleGen): nada = pedregulho; ferro = + andesito, diorito, granito, tufo; latão = + ardósia; aço TFMG = + calcita; aço IE = + pedra-negra; ósmio = + pedra do Fim.',
    'As pedras viram sedimento nas crushing wheels; o sedimento lavado (Bulk Washing) dá pepitas, pós e minério moído. Os geradores aparecem no JEI do CobbleGen.'
  ]
  event.addItem('#kubejs:sedimentos', geral)
  ;['minecraft:iron_block', 'create:brass_block', 'tfmg:steel_block', 'immersiveengineering:storage_steel', 'mekanism:block_osmium'].forEach(b => {
    event.addItem(b, ['Também é modificador do gerador de pedra (CobbleGen): ponha embaixo do bloco gerado. Veja a Mineração infinita no livro de quests.'])
  })
})
