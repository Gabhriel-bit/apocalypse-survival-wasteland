// priority: 44
// Quién es quién. Solo datos; las reglas están en personas.js.
// lugar: candidatos en orden; vale el primero que este mundo tenga construido ('parada' por id, '?gas' por tipo, '#suelta:1' una pieza de Larkin, '@gap' un pueblo).
// fijo: la historia lo necesita, no muere. historia: su sitio lo da historia_lugares.js. recorre: cambia de lugar cada tantos días. aire: vive afuera.
// dice: { una: true } se dice una sola vez; { si } solo cuando vale; lo demás va rotando.
var SD = 'apocalypse.side.'
PS.persona({ id: 'odell', nombre: 'Odell Pruitt', fijo: true, historia: true, lugar: ['parada'], radio: 7, tarea: ['work', 'sit', 'anota', 'mano_en_cadera'], dice: [
  { si: { horda: 1 }, t: [SD + 'odell.horde'] }, { si: { herido: 1 }, t: [SD + 'odell.hurt'] }, { si: { tras_horda: 1 }, t: [SD + 'odell.after'] }, { si: { noche: 1 }, t: [SD + 'odell.night'] }, { si: { lluvia: 1 }, t: [SD + 'odell.rain'] },
  { t: [SD + 'odell.a1'] }, { t: [SD + 'odell.a2'] }, { t: [SD + 'odell.a3'] }] })
PS.persona({ id: 'dace', nombre: 'Eli Dace', recorre: 2, aire: true, lugar: ['?gas', 'estacion', '@gap', '?store', '@landing', 'gasolinera2'], pueblo: 'haven', radio: 9, tarea: ['otea', 'brazos_cruzados', 'sit'], deja: ['minecraft:iron_nugget', SD + 'dace.item'], dice: [
  { una: true, t: [SD + 'dace.first1', SD + 'dace.first2'] }, { si: { herido: 1 }, t: [SD + 'dace.hurt'] }, { si: { vispera: 1 }, t: [SD + 'dace.eve'] }, { si: { tras_horda: 1 }, t: [SD + 'dace.after'] }, { si: { noche: 1 }, t: [SD + 'dace.night'] },
  { t: [SD + 'dace.a1'] }, { t: [SD + 'dace.a2'] }, { t: [SD + 'dace.a3'] }] })
// Toby: siempre en las filas. Lo que dice de la número 9 está en su misión; acá, lo de todos los días
PS.persona({ id: 'toby', nombre: 'Toby Pruitt', fijo: true, historia: true, lugar: ['parada'], radio: 5, tarea: ['anota', 'sit', 'idle'], dice: [
  { si: { horda: true }, t: [SD + 'toby.horde'] }, { si: { vispera: true }, t: [SD + 'toby.eve'] }, { si: { noche: true }, t: [SD + 'toby.night'] },
  { t: [SD + 'toby.a1'] }, { t: [SD + 'toby.a2'] }, { t: [SD + 'toby.a3'] }] })
