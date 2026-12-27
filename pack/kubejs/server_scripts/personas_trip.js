// priority: 43
// La compañía de Deegan, de The Last Trip. Viven en la isla de barcazas hasta que alguien vuelve; después, en el puerto. Mismo formato que personas_datos.js.
// Ninguno tiene lugar propio en la lista: dónde están lo pone sec_trip.js, y en un mundo sin isla no aparecen nunca.
var TD = 'apocalypse.side.trip.'
PS.persona({ id: 'nora', nombre: 'Nora Whitlock', fijo: true, lugar: [], radio: 3, tarea: ['sit', 'mano_en_cadera', 'otea'], dice: [
  { si: { mundo: 'trip_home' }, t: [TD + 'port_nora_1'] }, { t: [TD + 'wait_nora_1'] }] })
PS.persona({ id: 'abel', nombre: 'Abel Crane', fijo: true, lugar: [], radio: 3, tarea: ['work', 'sit', 'brazos_cruzados'], dice: [
  { si: { mundo: 'trip_home' }, t: [TD + 'port_abel_1'] }, { t: [TD + 'wait_abel_1'] }] })
PS.persona({ id: 'tess', nombre: 'Tess Moody', fijo: true, lugar: [], radio: 4, tarea: ['otea', 'anota', 'idle'], dice: [
  { si: { mundo: 'trip_home' }, t: [TD + 'port_tess_1'] }, { t: [TD + 'wait_tess_1'] }] })
