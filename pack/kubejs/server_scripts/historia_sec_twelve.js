// priority: 26
// A7 · Twelve Names (aprobada). Las palabras las dice la historia (a9_doce): acá se averigua a quién se las dijiste. Solo datos: el cartel lo cambia sec_twelve.js.
// Dos maneras y alcanza una: la planilla de 1951, arriba, o las chapas de los cinturones, abajo. Los nombres se dicen después de que se acostaron, así vale para quien ya pasó.
var TW = 'apocalypse.side.twelve.'
if (global.HIST) {
  global.HIST.marca({ id: 'twelve_tablero', lugar: 'mina', en: [7, 39, 17], que: 'lee', si: { mundo: 'twelve_see' } })
  global.HIST.marca({ id: 'twelve_chapas', lugar: 'mina', en: [7, 2, 17], cosa: 'minecraft:name_tag', que: 'lee', si: { mundo: 'twelve_see' } })
  global.HIST.mision({ id: 'sec_twelve', tipo: 'secundaria', titulo: 'apocalypse.act.side.twelve', pasos: [
    { id: 'twelve_see', si: { hecho: 'a9_lund' }, cuando: { evento: 'twelve_mina' }, dice: [TW + 'see'] },
    { id: 'twelve_sheet', alterna: 'twelve_tags', pide: 'twelve_see', cuando: { usa: 'twelve_tablero' }, papel: TW + 'crew', dice: [TW + 'sheet'] },
    { id: 'twelve_tags', alterna: 'twelve_sheet', pide: 'twelve_see', cuando: { usa: 'twelve_chapas' }, papel: TW + 'crew', dice: [TW + 'tags'] },
    { id: 'twelve_say', pide: ['twelve_see', 'a9_doce'], si: { alguna: [{ hecho: 'twelve_sheet' }, { hecho: 'twelve_tags' }] }, cuando: { usa: 'los_doce' }, pregunta: TW + 'where',
      elige: [{ texto: TW + 'foreman', pone: { twelve: 'lista' }, dice: [TW + 'foreman_after'] }, { texto: TW + 'seven', pone: { twelve: 'siete' }, dice: [TW + 'seven_after'] }] },
    { id: 'twelve_board', pide: 'twelve_say', cuando: { usa: 'twelve_tablero' }, papel: TW + 'lund', dice: [TW + 'board'] }
  ] })
}
