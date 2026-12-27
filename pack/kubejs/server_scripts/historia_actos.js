// priority: 50
// Los diez actos como datos (docs/HISTORIA.md). Un paso por cosa que el jugador hace o le pasa.
var HA = global.HIST, HAS = 'apocalypse.story.', HAC = 'cine.seventh_night.'

HA.mision({ id: 'acto_1', tipo: 'acto', n: 1, titulo: 'apocalypse.act.1', lugar: 'parada', pasos: [
  { id: 'a1_turno', cuando: { cine: 'bus' }, tarde: { cine: 'opening' } },
  { id: 'a1_june', pide: 'a1_turno', cuando: { habla: 'june' }, tarde: { dia: 1 }, dice: [HAC + 'five_thirty.june_1', HAC + 'five_thirty.june_2', HAS + 'june.ask'], da: [['minecraft:bread', 2]] },
  { id: 'a1_odell', cuando: { habla: 'odell' }, tarde: [{ no: { vivo: 'odell' } }], dice_tarde: [HAS + 'toby.after_1'], dice: [HAS + 'odell.day0_1', HAS + 'odell.day0_2', HAS + 'odell.long_one', HAS + 'odell.bed'], da: [['minecraft:baked_potato', 4]] },
  { id: 'a1_filas', cuando: { usa: 'fila_3' }, tarde: { mundo: 'a10_firma' }, dice: [HAS + 'row.patch', HAS + 'odell.waiting_1', HAS + 'odell.waiting_2'] },
  { id: 'a1_planilla', cuando: { usa: 'planilla' }, cartel: [HAS + 'roster.day0'], dice: [HAS + 'roster.torn'] },
  { id: 'a1_telefono', cuando: { usa: 'telefono' }, son: 'apocalypse:historia.click', dice: [HAS + 'phone.dead', HAS + 'phone.breath'] },
  { id: 'a1_guardia', pide: 'a1_turno', cuando: { cine: 'opening' }, tarde: { dia: 2 } },
  { id: 'a1_nota', cuando: [{ dia: 1 }, { usa: 'colchon' }], papel: HAS + 'june.note' },
  { id: 'a1_folleto', cuando: { usa: 'caja_folletos' }, cine: 'leaflet', dice: [HAC + 'leaflet.odell_1'], da: [['apocalypse:valley_leaflet', 1]] },
  { id: 'a1_cinta_1', pide: 'a1_odell', cuando: [{ dia: 1 }, { usa: 'grabadora' }], cinta: 1 },
  { id: 'a1_cinta_2', pide: 'a1_cinta_1', cuando: [{ dia: 2 }, { usa: 'grabadora' }], cinta: 2, dice: [HAS + 'tape.2.odell'] },
  { id: 'a1_cinta_3', pide: 'a1_cinta_2', cuando: [{ dia: 3 }, { usa: 'grabadora' }], cinta: 3 },
  { id: 'a1_cinta_4', pide: 'a1_cinta_3', cuando: [{ dia: 4 }, { usa: 'grabadora' }], cinta: 4 },
  { id: 'a1_cinta_5', pide: 'a1_cinta_4', cuando: [{ dia: 5 }, { usa: 'grabadora' }], cinta: 5 },
  { id: 'a1_cinta_6', pide: 'a1_cinta_5', cuando: [{ dia: 6 }, { usa: 'grabadora' }], cinta: 6 },
  { id: 'a1_decide', pide: 'a1_odell', cuando: [{ dia: 6 }, { habla: 'odell' }], tarde: { no: { vivo: 'odell' } }, sino: 1, dice: [HAS + 'odell.day6_1', HAS + 'odell.day6_2', HAS + 'odell.bang'], pregunta: HAS + 'odell.where',
    elige: [{ texto: HAS + 'odell.where_me', pone: { odell_noche: 'conmigo' }, dice: [HAS + 'odell.where_me_r'] }, { texto: HAS + 'odell.where_rows', pone: { odell_noche: 'filas' }, dice: [HAS + 'odell.where_rows_r'] }] },
  { id: 'a1_tono', cuando: { dia: 7, hora: 18000 }, tarde: { dia: 8 }, cine: 'tone', son: 'apocalypse:historia.tone', cartel: [HAC + 'tone.call', HAC + 'tone.repeat'] },
  { id: 'a1_puerta', pide: 'a1_tono', cuando: { dia: 7, hora: 19500 }, tarde: { dia: 8 }, efecto: 'golpes', dice: [HAS + 'door.knocks'] },
  { id: 'a1_manana', pide: ['a1_decide', 'a1_tono'], cuando: [{ jueves: 'a1_decide', amanece: true }, { habla: 'odell' }], tarde: { no: { vivo: 'odell' } }, dice: [HAS + 'odell.looking'], segun: { dato: 'odell_noche', conmigo: [HAS + 'odell.leg'], sino: [HAS + 'odell.past_1', HAS + 'odell.past_2'] } },
  { id: 'a1_cierre', pide: ['a1_manana', 'a1_nota'], cuando: { habla: 'odell' }, tarde: [{ hecho: 'a1_nota' }, { no: { vivo: 'odell' } }], dice: [HAS + 'odell.watch_1', HAS + 'odell.watch_2', HAS + 'odell.go_school'], da: [['minecraft:compass', 1]] }
] })

HA.mision({ id: 'acto_2', tipo: 'acto', n: 2, titulo: 'apocalypse.act.2', lugar: 'escuela', pasos: [
  { id: 'a2_llega', cuando: { llega: 'escuela', radio: 40 }, son: 'apocalypse:historia.bell', dice: [HAS + 'school.bell'] },
  { id: 'a2_farrow', cuando: { habla: 'farrow' }, dice: [HAS + 'farrow.rows_1', HAS + 'farrow.rows_2', HAS + 'farrow.breakfast'], da: [['minecraft:bread', 3]] },
  { id: 'a2_tazas', cuando: { usa: 'tazas' }, dice: [HAS + 'school.cups'] },
  { id: 'a2_gimnasio', cuando: { usa: 'gimnasio' }, son: 'minecraft:item.book.page_turn', dice: [HAS + 'school.gym', HAS + 'farrow.thursday'] },
  { id: 'a2_asistencia', cuando: { usa: 'asistencia' }, papel: HAS + 'note.farrow' },
  { id: 'a2_nadine', cuando: { habla: 'nadine' }, dice: [HAS + 'nadine.first_1', HAS + 'nadine.first_2', HAS + 'nadine.first_3', HAS + 'toby.price', HAS + 'nadine.first_4', HAS + 'nadine.batteries'] },
  { id: 'a2_cuidados', cuando: { usa: 'lista_cuidados' }, papel: HAS + 'note.care' },
  { id: 'a2_clics', cuando: [{ alguna: [{ etapa: 'torre_3' }, { dia: 28 }] }, { semana: 3, hora: 6000 }], son: 'apocalypse:historia.click', dice: [HAS + 'clicks.1', HAS + 'clicks.2'] },
  { id: 'a2_piano', pide: 'a2_farrow', cuando: { jueves: 'a2_farrow' }, son: 'apocalypse:historia.piano', dice: [HAS + 'school.piano'] },
  { id: 'a2_carta', pide: 'a2_piano', cuando: { jueves: 'a2_farrow', amanece: true }, papel: HAS + 'farrow.letter' },
  { id: 'a2_cierre', pide: 'a2_carta', cuando: { habla: 'farrow' }, dice: [HAS + 'farrow.chart', HAS + 'farrow.go_mill'] }
] })

HA.mision({ id: 'acto_3', tipo: 'acto', n: 3, titulo: 'apocalypse.act.3', lugar: 'aceria', pasos: [
  { id: 'a3_llega', cuando: { llega: 'aceria', radio: 48 }, son: 'apocalypse:historia.hammer', dice: [HAS + 'mill.quiet'] },
  { id: 'a3_kovalik', cuando: { habla: 'kovalik' }, dice: [HAS + 'kovalik.hi_1', HAS + 'kovalik.hi_2', HAS + 'kovalik.hi_3'] },
  { id: 'a3_fichero', cuando: { usa: 'fichero' }, dice: [HAS + 'mill.cards'] },
  { id: 'a3_oficio', pide: 'a3_kovalik', cuando: { entrega: ['minecraft:iron_ingot', 8], a: 'kovalik' }, dice: [HAS + 'kovalik.trade_1', HAS + 'kovalik.trade_2'], da: [['minecraft:coal', 16]] },
  { id: 'a3_tren', cuando: { llega: 'tren', radio: 32 }, son: 'radiotowers:siren', dice: [HAS + 'station.lights'] },
  { id: 'a3_focos', cuando: { usa: 'focos' }, son: 'apocalypse:historia.click', dice: [HAS + 'station.switch'] },
  { id: 'a3_aviso', cuando: { usa: 'aviso_derrame' }, papel: HAS + 'note.spill' },
  { id: 'a3_cordon', cuando: { mata: 'muertos', n: 12, en: 'tren' }, dice: [HAS + 'station.cordon'] },
  { id: 'a3_factura', cuando: { usa: 'factura' }, papel: HAS + 'note.invoice' },
  { id: 'a3_decide_horno', pide: 'a3_oficio', cuando: { habla: 'kovalik' }, dice: [HAS + 'kovalik.heat_1'], pregunta: HAS + 'kovalik.heat_q',
    elige: [{ texto: HAS + 'kovalik.heat_yes', pone: { horno: 'si' }, dice: [HAS + 'kovalik.heat_yes_r'] }, { texto: HAS + 'kovalik.heat_no', pone: { horno: 'no' }, dice: [HAS + 'kovalik.heat_no_r'] }] },
  { id: 'a3_horno', pide: 'a3_decide_horno', cuando: { jueves: 'a3_decide_horno', amanece: true }, son: 'apocalypse:historia.hammer', segun: { dato: 'horno', si: [HAS + 'kovalik.held'], no: [HAS + 'kovalik.moved'] }, da: [['minecraft:iron_ingot', 12]] },
  { id: 'a3_museo', cuando: { usa: 'microfonos' }, dice: [HAS + 'museum.mics'] },
  { id: 'a3_rayas', cuando: { usa: 'rayas' }, dice: [HAS + 'museum.marks_9'] },
  { id: 'a3_pickering', cuando: { habla: 'pickering' }, dice: [HAS + 'pickering.deny_1', HAS + 'pickering.deny_2'] },
  { id: 'a3_cierre', pide: ['a3_kovalik', 'a3_factura'], cuando: [{ etapa: 'cap2_ok' }, { habla: 'kovalik' }], dice: [HAS + 'kovalik.fuel'] }
] })

HA.mision({ id: 'acto_4', tipo: 'acto', n: 4, titulo: 'apocalypse.act.4', lugar: 'gasolinera', pasos: [
  { id: 'a4_llega', cuando: { llega: 'gasolinera', radio: 24 }, son: 'create:desk_bell', dice: [HAS + 'gas.hose'] },
  { id: 'a4_autos', cuando: { usa: 'tablero_precio' }, cartel: [HAS + 'gas.board'], dice: [HAS + 'gas.batteries'] },
  { id: 'a4_quemaduras', cuando: { usa: 'quemaduras' }, dice: [HAS + 'gas.burns'] },
  { id: 'a4_lista', cuando: { usa: 'lista_61' }, papel: HAS + 'note.ashe', da: [['apocalypse:road_map', 1]] },
  { id: 'a4_campanilla', pide: 'a4_llega', cuando: { usa: 'campanilla' }, son: 'create:desk_bell', dice: [HAS + 'gas.bell'] },
  { id: 'a4_omnibus', cuando: { entrega: ['minecraft:coal_block', 4], en: 'omnibus' }, son: 'car:engine_start', dice: [HAS + 'bus.start', HAS + 'odell.bus'] },
  { id: 'a4_puerto', cuando: { llega: 'puerto', radio: 40 }, dice: [HAS + 'landing.lamps'] },
  { id: 'a4_deegan', cuando: { habla: 'deegan' }, dice: [HAS + 'deegan.hi', HAS + 'deegan.kegs', HAS + 'deegan.drones'], da: [['minecraft:cooked_cod', 6]] },
  { id: 'a4_tully', cuando: { habla: 'tully' }, dice: [HAS + 'tully.hi', HAS + 'tully.machines'] },
  { id: 'a4_lancha', pide: 'a4_deegan', cuando: { usa: 'lancha' }, dice: [HAS + 'landing.ferry'] },
  { id: 'a4_dron', pide: 'a4_lancha', cuando: { hecho: 'a4_lancha' }, son: 'immersive_aircraft:propeller_small', cartel: [HAC + 'last_order.1', HAC + 'last_order.2'], dice: [HAS + 'deegan.aimed'] },
  { id: 'a4_carta', cuando: { usa: 'carta_corvane' }, papel: HAS + 'note.sayre' },
  { id: 'a4_cierre', pide: ['a4_dron', 'a4_tully'], cuando: [{ etapa: 'cap3_ok' }, { habla: 'tully' }], dice: [HAS + 'tully.plane'] }
] })

HA.mision({ id: 'acto_5', tipo: 'acto', n: 5, titulo: 'apocalypse.act.5', lugar: 'aerodromo', pasos: [
  { id: 'a5_cajon', cuando: { etapa: 'airdrop_1' }, tarde: { etapa: 'aviao' }, dice: [HAS + 'crate.number'] },
  { id: 'a5_vuelo', cuando: { etapa: 'aviao' }, son: 'radiotowers:planeflyby', cartel: [HAC + 'packed.crew'], dice: [HAC + 'packed.note'] },
  { id: 'a5_llega', cuando: { llega: 'aerodromo', radio: 60 }, son: 'minecraft:block.wood.place', dice: [HAS + 'field.empty'] },
  { id: 'a5_carita', cuando: { usa: 'carita' }, dice: [HAS + 'field.smile'] },
  { id: 'a5_cabina', cuando: { usa: 'cabina' }, papel: HAS + 'note.flight' },
  { id: 'a5_arlo', cuando: { habla: 'arlo' }, dice: [HAS + 'arlo.hi', HAS + 'arlo.crates', HAS + 'arlo.clicks'] },
  { id: 'a5_cajones', pide: 'a5_arlo', cuando: { entrega: ['minecraft:bread', 8], en: 'cajones' }, dice: [HAS + 'arlo.packed'], papel: HAS + 'crate.31' },
  { id: 'a5_ana', cuando: { habla: 'ana' }, dice: [HAS + 'ana.nineteen', HAS + 'ana.twelve'] },
  { id: 'a5_cuaderno', cuando: { usa: 'cuaderno_40' }, papel: HAS + 'note.watch_40' },
  { id: 'a5_cierre', pide: ['a5_arlo', 'a5_ana'], cuando: { hecho: 'a5_ana' }, dice: [HAS + 'ana.schedule'] }
] })

HA.mision({ id: 'acto_6', tipo: 'acto', n: 6, titulo: 'apocalypse.act.6', lugar: 'puesto', pasos: [
  { id: 'a6_llega', cuando: { llega: 'puesto', radio: 32 }, dice: [HAS + 'post.gate'] },
  { id: 'a6_orden', cuando: { usa: 'barrera' }, papel: HAS + 'note.gap', da: [['apocalypse:army_sheet', 1]] },
  { id: 'a6_lista', cuando: { usa: 'lista_412' }, dice: [HAS + 'post.names'] },
  { id: 'a6_zanja', cuando: { usa: 'zanja' }, son: 'minecraft:item.armor.equip_leather', dice: [HAS + 'post.heads'] },
  { id: 'a6_antena', cuando: { usa: 'antena' }, son: 'radiotowers:radio_tuning', dice: [HAS + 'post.antenna'], da: [['apocalypse:army_gps', 1], ['apocalypse:radio_battery', 2]] },
  { id: 'a6_prision', cuando: { llega: 'prision', radio: 40 }, dice: [HAS + 'prison.wall'] },
  { id: 'a6_llave', cuando: { usa: 'llave' }, dice: [HAS + 'prison.key'] },
  { id: 'a6_boyle', cuando: { habla: 'boyle' }, dice: [HAS + 'boyle.hi', HAS + 'boyle.log_1', HAS + 'boyle.log_2'] },
  { id: 'a6_reese', cuando: { habla: 'reese' }, tarde: { no: { vivo: 'reese' } }, dice_tarde: [HAS + 'boyle.reese_gone'], dice: [HAS + 'reese.hi', HAS + 'reese.doors'] },
  { id: 'a6_puerta', pide: 'a6_reese', cuando: { usa: 'puerta_c' }, dice: [HAS + 'prison.door'] },
  { id: 'a6_decide', pide: 'a6_boyle', cuando: { habla: 'boyle' }, pregunta: HAS + 'boyle.tell_q',
    elige: [{ texto: HAS + 'boyle.tell_yes', pone: { boyle_sabe: 'si' }, dice: [HAS + 'boyle.tell_yes_r'] }, { texto: HAS + 'boyle.tell_no', pone: { boyle_sabe: 'no' }, dice: [HAS + 'boyle.tell_no_r'] }] },
  { id: 'a6_grabacion', pide: 'a6_antena', cuando: { etapa: 'cap5_ok' }, dice: [HAC + 'bearers.1', HAC + 'bearers.2', HAC + 'bearers.3'], papel: HAS + 'key.recording' },
  { id: 'a6_reese_muere', pide: ['a6_grabacion', 'a6_decide', 'a6_reese'], cuando: { jueves: 'a6_grabacion', hora: 21000 }, son: 'minecraft:block.iron_door.close', dice: [HAS + 'reese.door_1', HAS + 'reese.door_2'], pone: { muerto_reese: 1 } },
  { id: 'a6_carta', pide: 'a6_reese_muere', cuando: { usa: 'carta_lonnie' }, papel: HAS + 'note.lonnie' },
  { id: 'a6_cierre', pide: 'a6_reese_muere', cuando: { habla: 'boyle' }, dice: [HAS + 'boyle.after', HAS + 'boyle.bed_1'] }
] })

HA.mision({ id: 'acto_7', tipo: 'acto', n: 7, titulo: 'apocalypse.act.7', lugar: 'hospital', pasos: [
  { id: 'a7_llega', cuando: { llega: 'hospital', radio: 36 }, dice: [HAS + 'hospital.stretchers'] },
  { id: 'a7_triaje', cuando: { usa: 'triaje' }, dice: [HAS + 'hospital.tape'] },
  { id: 'a7_farmacia', cuando: { usa: 'farmacia' }, dice: [HAS + 'hospital.pharmacy'], da: [['legendarysurvivaloverhaul:bandage', 2]] },
  { id: 'a7_ostrow', cuando: { usa: 'fichas_ostrow' }, papel: HAS + 'note.enough' },
  { id: 'a7_carta', cuando: { usa: 'carta_ostrow' }, papel: HAS + 'note.ostrow' },
  { id: 'a7_morgue', cuando: { usa: 'morgue' }, dice: [HAS + 'hospital.drawers'] },
  { id: 'a7_rosa', cuando: { habla: 'rosa' }, son: 'minecraft:item.book.page_turn', dice: [HAS + 'rosa.hi', HAS + 'rosa.rule_1', HAS + 'rosa.rule_2', HAS + 'rosa.bed_12'] },
  { id: 'a7_cama', pide: 'a7_rosa', cuando: { usa: 'cama_12' }, son: 'mekanism:gui.digital_beep', dice: [HAS + 'hospital.bed_12'] },
  { id: 'a7_notas', pide: 'a7_rosa', cuando: { habla: 'rosa' }, papel: HAS + 'note.night_shift', dice: [HAS + 'rosa.answered'] },
  { id: 'a7_muestra', pide: 'a7_rosa', cuando: { usa: 'microscopio' }, dice: [HAS + 'rosa.sample'] },
  { id: 'a7_fila', pide: 'a7_muestra', cuando: { etapa: 'cap7_ok' }, cartel: [HAC + 'row_three.sample', HAC + 'row_three.tag'], son: 'mekanism:gui.digital_beep' },
  { id: 'a7_rosa_vuelve', pide: 'a7_fila', cuando: { habla: 'rosa' }, dice: [HAS + 'rosa.back', HAS + 'rosa.number'] },
  { id: 'a7_verdad', pide: 'a7_fila', cuando: { habla: 'odell' }, tarde: { no: { vivo: 'odell' } }, dice_tarde: [HAS + 'toby.truth'], dice: [HAS + 'odell.truth_1', HAS + 'odell.truth_2', HAS + 'odell.truth_3'] }
] })

HA.mision({ id: 'acto_8', tipo: 'acto', n: 8, titulo: 'apocalypse.act.8', lugar: 'base', pasos: [
  // la noche de la fila 5 espera: solo cae un jueves en que el grupo anda en la historia. Quien se fue a construir la encuentra a la vuelta
  { id: 'a8_fila5', pide: 'a7_fila', cuando: [{ jueves: 'a7_fila', noche: true }, { despierta: 2 }], efecto: 'grandes', son: 'apocalypse:historia.tone', cartel: [HAS + 'row5.call'], dice: [HAS + 'row5.big'] },
  { id: 'a8_defiende', pide: 'a8_fila5', alterna: 'a8_no_fue', cuando: [{ llega: 'parada', radio: 96 }, { no: { hecho: 'a8_fila5', hace: 1 } }], tarde: [{ hecho: 'a8_fila5', hace: 1 }, { no: { vivio: 'a8_fila5' } }], dice: [HAS + 'row5.there'], dice_tarde: [HAS + 'row5.others'] },
  { id: 'a8_no_fue', pide: 'a8_fila5', alterna: 'a8_defiende', cuando: [{ hecho: 'a8_fila5', hace: 1 }, { vivio: 'a8_fila5' }], segun: { mundo: 'a8_defiende', si: [HAS + 'row5.others'], no: [HAS + 'toby.after_1', HAS + 'toby.after_2'] }, pone_si_nadie: ['a8_defiende', { muerto_odell: 1 }] },
  { id: 'a8_manana', pide: 'a8_fila5', cuando: { hecho: 'a8_fila5', hace: 1 }, dice: [HAS + 'row5.count'] },
  { id: 'a8_mira', pide: 'a8_manana', cuando: { usa: 'fila_3' }, tarde: { mundo: 'a10_firma' }, dice: [HAS + 'row.sixteen'] },
  { id: 'a8_nadine', pide: 'a8_manana', cuando: { habla: 'nadine' }, dice: [HAS + 'nadine.elias_1', HAS + 'nadine.elias_2', HAS + 'nadine.elias_3', HAS + 'nadine.elias_4', HAS + 'nadine.know', HAS + 'nadine.saturday'] },
  { id: 'a8_pickering', pide: 'a6_grabacion', cuando: { habla: 'pickering' }, dice: [HAS + 'pickering.did_1', HAS + 'pickering.voice'] },
  { id: 'a8_tully', pide: ['a4_cierre', 'a8_manana'], cuando: { habla: 'tully' }, dice: [HAS + 'tully.board'], da: [['apocalypse:drone_board', 1]] },
  { id: 'a8_llega', cuando: { llega: 'base', radio: 40 }, dice: [HAS + 'ellery.clean'] },
  { id: 'a8_comedor', cuando: { usa: 'comedor' }, dice: [HAS + 'ellery.table'] },
  { id: 'a8_sayre', cuando: { habla: 'sayre' }, dice: [HAS + 'sayre.hi_1', HAS + 'sayre.hi_2'] },
  { id: 'a8_terminal', cuando: { usa: 'terminal' }, son: 'apocalypse:historia.click', dice: [HAS + 'ellery.terminal'] },
  { id: 'a8_directiva', cuando: { usa: 'directiva' }, papel: HAS + 'key.directive' },
  { id: 'a8_nomina', pide: ['a8_terminal', 'a8_manana'], cuando: { etapa: 'cap8_ok' }, cine: 'roster', son: 'apocalypse:historia.click', cartel: [HAC + 'roster.desk', HAC + 'roster.duty', HAC + 'roster.signed', HAC + 'roster.action', HAC + 'roster.bearers'] },
  { id: 'a8_cierre', pide: ['a8_nomina', 'a8_sayre'], cuando: { usa: 'microfono' }, cartel: [HAS + 'net.rejected'], dice: [HAS + 'net.signature'] }
] })

HA.mision({ id: 'acto_9', tipo: 'acto', n: 9, titulo: 'apocalypse.act.9', lugar: 'mina', pasos: [
  { id: 'a9_lista', pide: 'a8_manana', cuando: { habla: 'rosa' }, dice: [HAS + 'rosa.fading', HAS + 'rosa.six'] },
  { id: 'a9_ashe', cuando: { etapa: 'amostra_rastejante' }, dice: [HAS + 'six.ashe'] },
  { id: 'a9_dunn_c', cuando: { etapa: 'amostra_cuspidor' }, dice: [HAS + 'six.dunn_c'] },
  { id: 'a9_osborne', cuando: { etapa: 'amostra_bolhoso' }, dice: [HAS + 'six.osborne'] },
  { id: 'a9_dunn_p', cuando: { etapa: 'amostra_cabeca_partida' }, dice: [HAS + 'six.dunn_p'] },
  { id: 'a9_cordon', cuando: { etapa: 'amostra_brutamontes' }, dice: [HAS + 'six.cordon'] },
  { id: 'a9_omnibus', cuando: { etapa: 'amostra_gigante' }, dice: [HAS + 'six.bus_6'] },
  { id: 'a9_mina', cuando: { llega: 'mina', radio: 40 }, dice: [HAS + 'mine.smoke'] },
  { id: 'a9_casco', cuando: { usa: 'casco' }, dice: [HAS + 'mine.helmet'] },
  { id: 'a9_lund', cuando: { usa: 'diario_lund' }, papel: HAS + 'note.lund' },
  { id: 'a9_telefono', cuando: { usa: 'telefono_1951' }, son: 'minecraft:block.note_block.bell', dice: [HAS + 'mine.phone'] },
  { id: 'a9_cajon', pide: ['a8_nomina', 'a8_sayre'], cuando: [{ etapa: 'cap9_ok' }, { habla: 'sayre' }], son: 'minecraft:block.barrel.open', dice: [HAS + 'sayre.drawer_1', HAS + 'sayre.drawer_2', HAS + 'sayre.drawer_3', HAS + 'sayre.drawer_4'], papel: HAS + 'key.lund' },
  { id: 'a9_decide_sayre', pide: 'a9_cajon', cuando: { habla: 'sayre' }, pregunta: HAS + 'sayre.what_q',
    elige: [{ texto: HAS + 'sayre.what_read', pone: { sayre: 'lee' }, dice: [HAS + 'sayre.what_read_r'] }, { texto: HAS + 'sayre.what_carry', pone: { sayre: 'carga' }, dice: [HAS + 'sayre.what_carry_r'] },
      { texto: HAS + 'sayre.what_judge', pone: { sayre: 'juzga' }, dice: [HAS + 'sayre.what_judge_r'] }] },
  { id: 'a9_doce', pide: 'a9_cajon', cuando: { usa: 'los_doce' }, dice: [HAS + 'mine.eleven_1', HAS + 'mine.eleven_2'] },
  { id: 'a9_cierre', pide: 'a9_cajon', cuando: { etapa: 'lab_coordenadas' }, dice: [HAS + 'net.cross', HAS + 'june.went'] }
] })

HA.mision({ id: 'acto_10', tipo: 'acto', n: 10, titulo: 'apocalypse.act.10', lugar: 'lab', pasos: [
  { id: 'a10_llega', cuando: { etapa: 'lab_chegou' }, dice: [HAS + 'lab.door'] },
  { id: 'a10_72', cuando: { usa: 'lab_72' }, dice: [HAS + 'lab.r1'] },
  { id: 'a10_frio', cuando: { usa: 'lab_frio' }, dice: [HAS + 'lab.r2'] },
  { id: 'a10_cultivos', cuando: { usa: 'lab_cultivos' }, dice: [HAS + 'lab.r3'] },
  { id: 'a10_corrales', cuando: { usa: 'lab_corrales' }, dice: [HAS + 'lab.r4'] },
  { id: 'a10_catorce', cuando: { usa: 'lab_catorce' }, dice: [HAS + 'lab.r5'] },
  { id: 'a10_cama', cuando: { usa: 'lab_cama_1' }, papel: HAS + 'note.after_rosa', dice: [HAS + 'lab.r6'] },
  { id: 'a10_maquinas', cuando: { usa: 'lab_maquinas' }, son: 'apocalypse:historia.tone', dice: [HAS + 'lab.r7'] },
  { id: 'a10_tanque', cuando: { usa: 'lab_tanque' }, dice: [HAS + 'lab.r8'] },
  { id: 'a10_monitor', cuando: { usa: 'lab_monitor' }, papel: HAS + 'key.work_order' },
  { id: 'a10_tillery', cuando: { etapa: 'lab_arena' }, son: 'apocalypse:historia.tone', cartel: [HAC + 'bed_one.name', HAC + 'bed_one.visitors'] },
  { id: 'a10_relevo', cuando: { etapa: 'paciente_zero' }, dice: [HAC + 'bed_one.relieved', HAC + 'bed_one.everybody', HAS + 'lab.quiet'] },
  { id: 'a10_silla', pide: 'a10_relevo', cuando: { usa: 'silla_june' }, papel: HAS + 'key.june_last', dice: [HAS + 'lab.prints_out'] },
  { id: 'a10_noche_1', cuando: { etapa: 'hist_noche_1' }, cartel: [HAC + 'relief.hour'] },
  // quién llega depende de lo que se hizo con Sayre (acto 9). Los que llegan se paran junto a la señal: historia_lugares.js, lugar 'muro'
  { id: 'a10_noche_2', cuando: { etapa: 'hist_noche_2' }, segun: [{ vivo: 'odell', si: [HAC + 'relief.odell'], no: [HAC + 'relief.toby_alt'] },
    { dato: 'sayre', lee: [HAS + 'wall.soldiers'], carga: [HAS + 'wall.hospital'], juzga: [HAS + 'wall.c_block', HAS + 'boyle.wall'] }],
    da_segun: { dato: 'sayre', lee: [['doomsday_decoration:sandbag', 24], ['rationcraft:ration_pack', 6]], carga: [['legendarysurvivaloverhaul:medkit', 2], ['legendarysurvivaloverhaul:bandage', 8]], juzga: [['just_barricades:oak_barricade', 24], ['minecraft:iron_bars', 16]] } },
  { id: 'a10_noche_3', cuando: { etapa: 'hist_noche_3' }, son: 'create:controller_click', dice: [HAC + 'relief.tromso', HAC + 'relief.valparaiso', HAC + 'relief.kisumu', HAC + 'relief.busan', HAC + 'relief.pickering'] },
  { id: 'a10_amanecer', pide: ['a10_noche_3', 'a8_manana'], cuando: { etapa: 'amanhecer_ok' }, son: 'apocalypse:historia.tone_back', dice: [HAC + 'dawn.casualty', HAC + 'dawn.relieved'], cartel: [HAC + 'dawn.closed'], pone: { jueves: 'off' } },
  { id: 'a10_firma', pide: 'a10_amanecer', cuando: { usa: 'planilla' }, son: 'ambientsounds:animals.bird-ambience1', cartel: [HAC + 'morning.signed_out'] },
  { id: 'a10_dosis', pide: 'a10_firma', cuando: { usa: 'lista_cuidados' }, dice: [HAS + 'dose.first', HAS + 'dose.nine'], segun: { vivo: 'odell', si: [HAC + 'morning.count_1', HAC + 'morning.count_2'], no: [HAC + 'morning.count_1_alt', HAC + 'morning.count_2_alt'] } },
  { id: 'a10_june', pide: 'a10_dosis', cuando: { habla: 'june' }, dice: [HAC + 'morning.you_1', HAC + 'morning.june', HAC + 'morning.you_2'] },
  { id: 'a10_creditos', pide: 'a10_june', cuando: { hecho: 'a10_june' }, efecto: 'creditos' },
  { id: 'a10_jueves', pide: 'a10_creditos', cuando: { usa: 'panel_jueves' }, dice: [HAS + 'drill.why'], pregunta: HAS + 'drill.q',
    elige: [{ texto: HAS + 'drill.off', pone: { jueves: 'off' } }, { texto: HAS + 'drill.on', pone: { jueves: 'on' } }] }
] })
if (typeof module !== 'undefined') module.exports = HA
