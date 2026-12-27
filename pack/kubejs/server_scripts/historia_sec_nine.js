// priority: 26
// A1 · Toby and Number Nine. Cinco visitas a lo largo de los diez actos. Solo datos: las sillas las pone sec_nine.js.
// Nunca cambia la cuenta de los que están de pie, y nadie dice antes del acto 7 que escuchan.
var NN = 'apocalypse.side.nine.'
if (global.HIST) {
  global.HIST.mision({ id: 'sec_nine', tipo: 'secundaria', titulo: 'apocalypse.act.side.nine', pasos: [
    { id: 'nine_see', cuando: { habla: 'toby' }, dice: [NN + 'see_toby_1', NN + 'see_toby_2'] },
    // dos maneras: llevarle un libro, o sentarse con ellos un atardecer
    { id: 'nine_book', alterna: 'nine_read', pide: 'nine_see', si: { hecho: 'a2_gimnasio' }, cuando: { entrega: ['minecraft:book', 1], a: 'toby' }, dice: [NN + 'book_toby_1', NN + 'book_toby_2'] },
    { id: 'nine_read', alterna: 'nine_book', pide: 'nine_see', si: { hecho: 'a2_gimnasio' }, cuando: { evento: 'nine_leida' }, dice: [NN + 'read', NN + 'read_toby_1'] },
    { id: 'nine_ask', pide: 'nine_see', si: { hecho: 'a7_fila' }, cuando: { habla: 'toby' }, pregunta: NN + 'ask',
      elige: [{ texto: NN + 'quiet', pone: { nine: 'oye' }, dice: [NN + 'quiet_toby_1'] }, { texto: NN + 'nothing', pone: { nine: 'nada' }, dice: [NN + 'nothing_toby_1'] }] },
    { id: 'nine_lost', pide: 'nine_see', si: { hecho: 'a8_fila5' }, cuando: { habla: 'toby' }, dice: [NN + 'lost_toby_1', NN + 'lost_toby_2'] },
    { id: 'nine_truth', pide: 'nine_see', si: { hecho: 'a9_lista' }, cuando: { habla: 'toby' }, pregunta: NN + 'truth',
      elige: [{ texto: NN + 'keep', pone: { nine_fin: 'sigue' }, dice: [NN + 'keep_toby_1'] }, { texto: NN + 'maybe', pone: { nine_fin: 'quiza' }, dice: [NN + 'maybe_toby_1'] }], da: [['sophisticatedbackpacks:backpack', 1]] }
  ] })
}
