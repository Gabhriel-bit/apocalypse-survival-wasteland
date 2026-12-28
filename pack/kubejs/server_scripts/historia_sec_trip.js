// priority: 26
// A5 · The Last Trip (aprobada). Hace un año Deegan dejó a su compañía en una isla de barcazas y dijo que volvía antes de la noche. Solo datos: la isla, el cruce y la función están en sec_trip.js.
// Dos maneras de traerlos: de noche, sin luz, y ellos siguen tu bote; o de día, con tablones hasta la orilla. Deegan puede ir contigo o quedarse. Sin isla en el mundo no se ofrece.
var TP = 'apocalypse.side.trip.', TP_YA = { mundo: 'trip_home' }
if (global.HIST) {
  global.HIST.lugar({ id: 'trip_isla', persona: 'nora', radio: 24 })
  global.HIST.persona({ id: 'nora', nombre: 'Nora Whitlock', esta: [{ lugar: 'trip_isla' }] })
  global.HIST.mision({ id: 'sec_trip', tipo: 'secundaria', titulo: 'apocalypse.act.side.trip', pasos: [
    { id: 'trip_see', si: [{ hecho: 'a4_deegan' }, { no: TP_YA }], cuando: { evento: 'trip_visto' }, dice: [TP + 'see'] },
    { id: 'trip_ask', pide: 'trip_see', cuando: { habla: 'deegan' }, tarde: TP_YA, sino: 1, pregunta: TP + 'ask_deegan_1',
      elige: [{ texto: TP + 'come', pone: { trip: 'con' }, dice: [TP + 'come_deegan_1'] }, { texto: TP + 'alone', pone: { trip: 'solo' }, dice: [TP + 'alone_deegan_1'] }] },
    { id: 'trip_meet', pide: 'trip_ask', cuando: { habla: 'nora' }, tarde: TP_YA, segun: { dato: 'trip', con: [TP + 'late_nora_1', TP + 'late_deegan_1', TP + 'how_nora_1'], solo: [TP + 'walter_nora_1', TP + 'how_nora_1'] } },
    { id: 'trip_row', alterna: 'trip_planks', pide: 'trip_meet', cuando: { evento: 'trip_remo' }, tarde: TP_YA, dice: [TP + 'rowed'] },
    { id: 'trip_planks', alterna: 'trip_row', pide: 'trip_meet', cuando: { evento: 'trip_tablas' }, dice: [TP + 'planks_abel_1'] },
    { id: 'trip_home', pide: 'trip_meet', si: { alguna: [{ hecho: 'trip_row' }, { hecho: 'trip_planks' }] }, cuando: [{ evento: 'trip_casa' }, { habla: 'deegan' }], tarde: TP_YA, dice_tarde: [TP + 'someone'],
      segun: { dato: 'trip', con: [TP + 'with_deegan_1', TP + 'with_tess_1'], solo: [TP + 'without_deegan_1', TP + 'without_nora_1'] }, da: [['minecraft:oak_chest_boat', 1]] },
    { id: 'trip_show', pide: 'trip_home', cuando: { evento: 'trip_funcion' }, dice: [TP + 'show'], da: [['minecraft:cooked_cod', 8]] }
  ] })
}
