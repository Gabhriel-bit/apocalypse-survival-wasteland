// priority: 43
// Los demás de la historia principal: el cuerpo y la rutina son de acá; dónde están y qué dicen lo manda el motor (global.histSitio, global.histUsa).
// Todos son fijos: si alguno muere, lo decide la historia. En el muro del Último Amanecer no duermen ni se esconden.
;[
  ['june', 'June Pask', 3, ['idle', 'mano_en_cadera']], ['nadine', 'Nadine Haddad', 6, ['mano_en_cadera', 'anota', 'sit']], ['farrow', 'Imelda Farrow', 5, ['anota', 'talk', 'sit']],
  ['kovalik', 'Stan Kovalik', 5, ['work', 'work', 'brazos_cruzados']], ['pickering', 'Hal Pickering', 4, ['work', 'sit', 'anota']], ['deegan', 'Walter Deegan', 5, ['mano_en_cadera', 'work', 'otea']],
  ['tully', 'Joan', 5, ['work', 'brazos_cruzados']], ['arlo', 'Arlo Kessinger', 6, ['work', 'otea', 'sit']], ['ana', 'Ana Reyes', 6, ['anota', 'otea', 'mano_en_cadera']],
  ['boyle', 'Dot Boyle', 4, ['brazos_cruzados', 'mano_en_cadera']], ['reese', 'Lonnie Reese', 4, ['work', 'sit']], ['rosa', 'Rosa Vitale', 4, ['anota', 'work', 'talk']], ['sayre', 'Renata Sayre', 3, ['anota', 'brazos_cruzados']],
  ['soldado_1', 'Camp Ellery', 1, ['fusil'], 'fusil'], ['soldado_2', 'Camp Ellery', 1, ['fusil'], 'fusil']
].forEach(q => { PS.persona({ id: q[0], nombre: q[1], fijo: true, historia: true, lugar: [], radio: q[2], tarea: q[3], muro: q[4] }) })
