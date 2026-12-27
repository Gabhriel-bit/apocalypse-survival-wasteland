// priority: 26
// A4 · Sayre and the Order (aprobada). Los cuatro papeles, el cajón y la decisión ya son de la historia: acá solo se siguen en el libro y se ve lo que cambia en la base (sec_order.js).
// Se puede llegar al cajón sin haber leído ninguno: el último paso no pide los otros.
var OD = 'apocalypse.side.order.'
if (global.HIST) global.HIST.mision({ id: 'sec_order', tipo: 'secundaria', titulo: 'apocalypse.act.side.order', pasos: [
  { id: 'order_spill', cuando: { hecho: 'a3_aviso' }, dice: [OD + 'spill'] },
  { id: 'order_letter', cuando: { hecho: 'a4_carta' }, dice: [OD + 'letter'] },
  { id: 'order_gap', cuando: { hecho: 'a6_orden' }, dice: [OD + 'gap'] },
  { id: 'order_six', cuando: { hecho: 'a8_directiva' }, dice: [OD + 'six'] },
  { id: 'order_door', si: { mundo: 'a9_decide_sayre' }, cuando: { evento: 'order_puerta' }, segun: { dato: 'sayre', lee: [OD + 'read'], carga: [OD + 'carry'], juzga: [OD + 'judge'] } }
] })
