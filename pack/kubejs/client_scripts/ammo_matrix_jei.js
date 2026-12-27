// Apocalypse Survival - páginas de informação do JEI do Round Assembler (aba "Information" ao apertar U/R no item).
// Números: base de ammo_matrix_receitas.js (333 ticks, 100 FE/t) e upgrades de ammo_matrix_maquina.js.
JEIEvents.information(event => {
  event.addItem('kubejs:ammo_matrix', [
    Text.translate('apocalypse.jei.round_assembler_makes_ammo_with_power'),
    Text.translate('apocalypse.jei.put_a_round_assembler_recipe_in'),
    Text.translate('apocalypse.jei.without_upgrades_16_65_s_per'),
    Text.translate('apocalypse.jei.hoppers_pipes_and_the_ae2_pattern')
  ])
  event.addItem('#kubejs:ammo_matrix_recipes', [
    Text.translate('apocalypse.jei.round_assembler_recipe_tells_the_round'),
    Text.translate('apocalypse.jei.made_on_the_crafting_table_with'),
    Text.translate('apocalypse.jei.the_dye_in_the_center_is')
  ])
})
