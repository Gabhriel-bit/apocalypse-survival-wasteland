// Apocalypse Survival - de dónde sacan balas el centinela y la Browning, en su descripción. Lógica: server_scripts/defensa_torretas.js
ItemEvents.tooltip(event => {
  event.add('securitycraft:sentry', Text.gray(Text.translate('apocalypse.defense.tip.sentry')))
  event.add('doomsday_decoration:browning_m_2', Text.gray(Text.translate('apocalypse.defense.tip.browning')))
})
