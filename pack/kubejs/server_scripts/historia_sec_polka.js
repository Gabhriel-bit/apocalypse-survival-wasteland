// priority: 26
// A3 · Pickering and the Recording (aprobada). Lo que él hizo lo cuenta la historia en a8_pickering; acá se ve cómo llega hasta ahí. Nunca dice antes de tiempo que fue él.
var PK = 'apocalypse.side.polka.'
if (global.HIST) global.HIST.mision({ id: 'sec_polka', tipo: 'secundaria', titulo: 'apocalypse.act.side.polka', pasos: [
  { id: 'polka_hole', cuando: { hecho: 'a1_cinta_2' }, dice: [PK + 'hole'] },
  // mostrarle la cinta, o esperar a que pregunte: las dos sirven
  { id: 'polka_ask', pide: 'polka_hole', si: { hecho: 'a3_pickering' }, cuando: { habla: 'pickering' }, pregunta: PK + 'ask',
    elige: [{ texto: PK + 'play', pone: { polka: 'oye' }, dice: [PK + 'play_pickering_1', PK + 'play_pickering_2'] }, { texto: PK + 'wait', pone: { polka: 'espera' }, dice: [PK + 'wait_pickering_1'] }] },
  { id: 'polka_clicks', pide: 'polka_ask', si: { hecho: 'a2_clics' }, cuando: { habla: 'pickering' }, dice: [PK + 'clicks_pickering_1', PK + 'clicks_pickering_2'] },
  { id: 'polka_whole', pide: 'polka_ask', si: { hecho: 'a8_pickering' }, cuando: { habla: 'pickering' }, pregunta: PK + 'whole',
    elige: [{ texto: PK + 'all', pone: { polka_fin: 'entera' }, dice: [PK + 'all_after', PK + 'all_pickering_1'] }, { texto: PK + 'enough', pone: { polka_fin: 'no' }, dice: [PK + 'enough_pickering_1'] }], da: [['nolandoapocalypse:radio', 1]] }
] })
