// priority: 26
// A2 · Joan and the Drones (aprobada). Quedan tres drones dando vueltas a la espera de una orden: en el puerto, en el puesto y sobre Camp Ellery. Solo datos: el vuelo está en sec_drones.js.
// Dos maneras en cada uno: de noche, cortarle la carga; de día, una valija a la vista. No depende del orden, y ninguno ataca: la historia sigue igual si se los deja volar.
var JN = 'apocalypse.side.drones.'
if (global.HIST) global.HIST.mision({ id: 'sec_drones', tipo: 'secundaria', titulo: 'apocalypse.act.side.drones', pasos: [
  { id: 'joan_see', si: { hecho: 'a4_dron' }, cuando: { evento: 'joan_visto' }, dice: [JN + 'see'] },
  { id: 'joan_ask', pide: 'joan_see', cuando: { habla: 'tully' }, papel: JN + 'howto', dice: [JN + 'joan_1', JN + 'joan_2', JN + 'joan_3'], da: [['doomsday_decoration:greenluggage', 2]] },
  { id: 'joan_harbor', pide: 'joan_ask', cuando: { evento: 'joan_d1' }, papel: JN + 'list_1', dice: [JN + 'harbor'], da: [['create:electron_tube', 4], ['minecraft:observer', 1]] },
  { id: 'joan_post', pide: 'joan_ask', cuando: { evento: 'joan_d2' }, papel: JN + 'list_2', dice: [JN + 'post'], da: [['immersiveengineering:component_electronic', 2]] },
  { id: 'joan_camp', pide: 'joan_ask', cuando: { evento: 'joan_d3' }, papel: JN + 'list_3', dice: [JN + 'camp'], da: [['immersiveengineering:component_electronic_adv', 2]] },
  { id: 'joan_tell', pide: ['joan_harbor', 'joan_post', 'joan_camp', 'a9_lista'], cuando: { habla: 'tully' }, pregunta: JN + 'ask_joan_1', da: [['kubejs:projeto_torre', 1], ['kubejs:upgrade_torre_ia', 1]],
    elige: [{ texto: JN + 'she', pone: { joan: 'ella' }, dice: [JN + 'she_joan_1', JN + 'joan_4'] }, { texto: JN + 'me', pone: { joan: 'tu' }, dice: [JN + 'me_joan_1', JN + 'joan_4'] }, { texto: JN + 'nobody', pone: { joan: 'nadie' }, dice: [JN + 'nobody_joan_1', JN + 'joan_4'] }] },
  { id: 'joan_after', pide: 'joan_tell', cuando: { habla: 'deegan' }, segun: { dato: 'joan', ella: [JN + 'she_deegan_1'], tu: [JN + 'me_deegan_1'], nadie: [JN + 'nobody_deegan_1'] } }
] })
