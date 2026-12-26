// Apocalypse Survival - esconder itens desativados no JEI
JEIEvents.hideItems(event => {
  event.hide('legendarysurvivaloverhaul:heart_container')
  event.hide('legendarysurvivaloverhaul:heart_fragment')
  // Iron Furnaces: sem receita no pack (ver server_scripts/iron_furnaces.js)
  ;['million_furnace', 'rainbow_core', 'rainbow_plating', 'rainbow_coal', 'allthemodium_furnace', 'vibranium_furnace',
    'unobtainium_furnace', 'upgrade_allthemodium', 'upgrade_vibranium', 'upgrade_unobtainium']
    .forEach(id => event.hide('ironfurnaces:' + id))
})
