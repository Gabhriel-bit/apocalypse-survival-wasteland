// Apocalypse Survival - JEI e tooltip da recarga da Ammo Box (bancada) e do Ammo Refill Card (AE2), 26.12.5.0.
// Lógica: server_scripts/ammo_box_receita.js e server_scripts/ammo_refill.js. Documentação: docs/AMMO_REFILL.md.

// As 8 receitas de verdade (box + 1 a 8 pilhas) aparecem no JEI como "box + bala → box vazia"; fica só o exemplo.
JEIEvents.removeRecipes(event => {
  let ids = []
  for (let n = 1; n <= 8; n++) ids.push('kubejs:ammo_box_recarga_' + n)
  event.remove('minecraft:crafting', ids)
})

JEIEvents.information(event => {
  event.addItem('tacz:ammo_box', [
    Text.translate('apocalypse.jei.reloading_at_the_table_put_the'),
    Text.translate('apocalypse.jei.an_empty_box_takes_the_caliber'),
    Text.translate('apocalypse.jei.capacity_the_caliber_s_stack_size'),
    Text.translate('apocalypse.jei.you_can_also_right_click_a')
  ])
  event.addItem('kubejs:ammo_refill_card', [
    Text.translate('apocalypse.jei.ammo_refill_card_an_upgrade_for'),
    Text.translate('apocalypse.jei.with_the_terminal_in_your_inventory'),
    Text.translate('apocalypse.jei.settings_shift_right_click_with_the'),
    Text.translate('apocalypse.jei.it_uses_network_power_normal_extraction')
  ])
})

ItemEvents.tooltip(event => {
  event.add('kubejs:ammo_refill_card', [
    Text.gray(Text.translate('apocalypse.jei.refills_the_ammo_boxes_in_your')),
    Text.darkGray(Text.translate('apocalypse.jei.shift_right_click_with_the_terminal'))
  ])
})

// itens só da tela de configuração do card (botões e valores)
JEIEvents.hideItems(event => {
  event.hide('#kubejs:ammo_refill_ui')
})
