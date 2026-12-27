// priority: 26
// A6 · Seven from the Road. De los diecinueve que salieron de Larkin faltan siete; dos volvían con una carta para June.
// Los tres sitios salen de la ruta real de este mundo (sec_road.js). Si no hay ruta o sitio, no hay carta y la misión no aparece. El paso road_letter queda guardado: June la lee en el epílogo.
var RD = 'apocalypse.side.road.'
if (global.HIST) {
  global.HIST.lugar({ id: 'road_vuelta', sec: [], ruta: 'c', radio: 24 })
  global.HIST.marca({ id: 'road_carta', lugar: 'road_vuelta', busca: ['doomsday_decoration:greenluggage'], cosa: 'minecraft:paper', que: 'lee' })
  global.HIST.mision({ id: 'sec_road', tipo: 'secundaria', titulo: 'apocalypse.act.side.road', pasos: [
    { id: 'road_three', cuando: { evento: 'road_a' }, dice: [RD + 'three'] },
    { id: 'road_two', cuando: { evento: 'road_b' }, dice: [RD + 'two'] },
    { id: 'road_letter', cuando: { usa: 'road_carta' }, papel: RD + 'letter', dice: [RD + 'stones'] },
    // dos maneras de cerrarla: con quien los guio, o con Toby, que los vio salir y siempre está. Si en este mundo no se puede llegar a una, está la otra
    { id: 'road_ana', alterna: 'road_toby', pide: 'road_letter', si: { hecho: 'a5_ana' }, cuando: { habla: 'ana' }, pregunta: RD + 'ask',
      elige: [{ texto: RD + 'tell', pone: { road: 'dicho' }, dice: [RD + 'tell_ana_1', RD + 'tell_ana_2'] }, { texto: RD + 'show', pone: { road: 'carta' }, dice: [RD + 'show_ana_1', RD + 'show_ana_2'] }], da: [['minecraft:spyglass', 1]] },
    { id: 'road_toby', alterna: 'road_ana', pide: 'road_letter', si: { hecho: 'a1_cierre' }, cuando: { habla: 'toby' }, dice: [RD + 'seat_toby_1', RD + 'seat_toby_2'], da: [['immersiveengineering:lantern', 1], ['minecraft:bread', 6]] },
    // la carta es de June: se la lee ella, y solo después del final. No toca su escena del amanecer
    { id: 'road_june', pide: 'road_letter', si: { hecho: 'a10_creditos' }, cuando: { habla: 'june' }, dice: [RD + 'june_1'] }
  ] })
}
