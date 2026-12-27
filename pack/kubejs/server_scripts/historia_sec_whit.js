// priority: 26
// A8 · The Order (aprobada). Qué hizo el teniente Whitlock con 412 personas, y qué hace Boyle con eso. Empieza en el acto 9, en el puesto que ya existe.
// Dos pruebas, y alcanza con una: la planilla, o alguien que cruzó esa noche. Un paso no puede pedir uno de dos que se excluyen, por eso Boyle mira `alguna`.
var WH = 'apocalypse.side.whit.'
if (global.HIST) {
  global.HIST.marca({ id: 'whit_termo', lugar: 'puesto', busca: ['doomsday_decoration:flask', 'doomsday_decoration:cup', 'doomsday_decoration:cup_2', 'doomsday_decoration:radio', 'doomsday_decoration:desk'], cosa: 'minecraft:paper', que: 'lee', si: { mundo: 'a9_lista' } })
  global.HIST.mision({ id: 'sec_whit', tipo: 'secundaria', titulo: 'apocalypse.act.side.whit', pasos: [
    { id: 'whit_paper', si: { hecho: 'a9_lista' }, cuando: { usa: 'whit_termo' }, papel: WH + 'order', dice: [WH + 'folded'] },
    { id: 'whit_list', alterna: 'whit_witness', pide: 'whit_paper', cuando: { usa: 'lista_412' }, dice: [WH + 'hand'] },
    { id: 'whit_witness', alterna: 'whit_list', pide: 'whit_paper', cuando: { habla: 'farrow' }, dice: [WH + 'saw_farrow_1', WH + 'saw_farrow_2'] },
    { id: 'whit_boyle', pide: 'whit_paper', si: { alguna: [{ hecho: 'whit_list' }, { hecho: 'whit_witness' }] }, cuando: { habla: 'boyle' }, pregunta: WH + 'ask',
      elige: [{ texto: WH + 'read', pone: { whit: 'lee' }, dice: [WH + 'read_after', WH + 'read_boyle_1'] }, { texto: WH + 'tell', pone: { whit: 'guarda' }, dice: [WH + 'tell_boyle_1', WH + 'tell_boyle_2'] }], da: [['securitycraft:keycard_lv3', 1]] }
  ] })
}
