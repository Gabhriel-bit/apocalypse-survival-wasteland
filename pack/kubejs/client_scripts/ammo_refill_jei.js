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
    'Recarga na bancada: ponha a Ammo Box e 1 ou mais pilhas de munição do mesmo calibre no 2x2 do inventário ou na mesa de trabalho, em qualquer posição. Sai a mesma box com as balas somadas.',
    'Box vazia recebe o calibre das balas. Calibre diferente do da box, ou dois calibres misturados: a receita não aparece.',
    'Capacidade: pilha do calibre × 3 (ferro), × 6 (ouro), × 9 (diamante). O que não couber fica no slot da bancada; nenhuma bala se perde. Box criativa não entra.',
    'Também funciona clicando com o botão direito da box em cima de uma pilha de munição no inventário (do próprio TaCZ), e no Ammo Storage do TaCZ.'
  ])
  event.addItem('kubejs:ammo_refill_card', [
    'Ammo Refill Card: upgrade do Wireless Terminal e do Wireless Crafting Terminal do AE2 (1 por terminal).',
    'Com o terminal no inventário e dentro do alcance do Wireless Access Point, ele recarrega as Ammo Boxes do inventário puxando munição da rede ME, a cada 2 s.',
    'Configuração: Shift + clique direito com o terminal, ou clique direito com o card na mão. Escolha quais boxes, quando recarregar, até quanto, a reserva que fica na rede, os calibres e o aviso/autocraft quando faltar munição.',
    'Gasta energia da rede (extração normal) e da bateria do terminal: 50 AE por recarga + 1 AE por bala. O alcance é o do terminal: Wireless Booster, Infinity Booster Card e Dimension Card valem.'
  ])
})

ItemEvents.tooltip(event => {
  event.add('kubejs:ammo_refill_card', [
    Text.gray('Recarrega as Ammo Boxes do inventário com munição da rede ME.'),
    Text.darkGray('Shift + clique direito com o terminal: configuração.')
  ])
})

// itens só da tela de configuração do card (botões e valores)
JEIEvents.hideItems(event => {
  event.hide('#kubejs:ammo_refill_ui')
})
