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
    'Reloading at the table: put the Ammo Box and 1 or more stacks of ammo of the same caliber in the 2x2 inventory grid or in a crafting table, in any position. You get the same box back with the rounds added.',
    'An empty box takes the caliber of the rounds. With a caliber different from the one in the box, or two calibers mixed, the recipe does not show up.',
    'Capacity: the caliber\'s stack size × 3 (iron), × 6 (gold), × 9 (diamond). Whatever does not fit stays in the crafting slot; no round is lost. Creative boxes do not work.',
    'You can also right-click a stack of ammo in your inventory with the box (from TaCZ itself), or use the TaCZ Ammo Storage.'
  ])
  event.addItem('kubejs:ammo_refill_card', [
    'Ammo Refill Card: an upgrade for the AE2 Wireless Terminal and Wireless Crafting Terminal (1 per terminal).',
    'With the terminal in your inventory and in range of the Wireless Access Point, it refills the Ammo Boxes in your inventory with ammo from the ME network, every 2 s.',
    'Settings: Shift + right-click with the terminal, or right-click with the card in your hand. Choose which boxes, when to refill, up to how much, the reserve that stays in the network, the calibers and the warning/autocrafting when ammo runs out.',
    'It uses network power (normal extraction) and the terminal battery: 50 AE per refill + 1 AE per round. The range is the range of the terminal: Wireless Booster, Infinity Booster Card and Dimension Card all count.'
  ])
})

ItemEvents.tooltip(event => {
  event.add('kubejs:ammo_refill_card', [
    Text.gray('Refills the Ammo Boxes in your inventory with ammo from the ME network.'),
    Text.darkGray('Shift + right-click with the terminal: settings.')
  ])
})

// itens só da tela de configuração do card (botões e valores)
JEIEvents.hideItems(event => {
  event.hide('#kubejs:ammo_refill_ui')
})
