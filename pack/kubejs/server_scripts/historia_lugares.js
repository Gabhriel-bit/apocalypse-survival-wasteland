// priority: 55
// Lugares, personas y marcas de la historia. Solo datos (docs/HISTORIA.md). Los usan los diez actos y las secundarias.
// lugar: `valle` es el id en a_lugares.js; `cerca_de` + dx, dz para lo que todavía no tiene sitio propio; `falta`: quién debe el arte.
// `pieza` [lugar del valle, edificio, ancho y largo en chunks]: el que el mapa puso junto a otro; si no está, vale `cerca_de`.
// `puertas`: puertas de hierro del lote que se abren con la mano cuando se cumple `si`; `cerrada` y `abre` son lo que se lee.
// cuenta: qué dice una marca cuando no hay un paso para hacer, según lo que ya pasó en el mundo. `cosa` también puede ser una lista con `si`.
// giros: 4 si el mapa puede poner la pieza hacia los cuatro lados (el puerto mira al agua). `en_obra`: el punto cuando en vez del lote hay un edificio provisorio.
// marca: `en` [x, y, z] en bloques del lote sin girar (solo la parada); `busca`: muebles donde se apoya. `que`: mira, usa, lee, cambia.

var HL = global.HIST
;[
  { id: 'parada', valle: 'parada', lote: [48, 48], ancla: ['doomsday_decoration:phone', 35, 4, 21], radio: 40 },
  { id: 'escuela', valle: 'escuela', lote: [48, 48], ancla: ['minecraft:note_block', 25, 2, 22] },
  { id: 'aceria', valle: 'aceria' },
  { id: 'tren', pieza: ['aceria', 'apocalypse:estacion_tren', 3, 3], lote: [48, 48], ancla: ['immersiveengineering:breaker_switch', 12, 4, 12], cerca_de: 'aceria', dx: 0, dz: 72, cartel: 'mill' },
  { id: 'museo', pieza: ['aceria', 'apocalypse:museo', 2, 2], lote: [32, 32], ancla: ['immersiveengineering:breaker_switch', 14, 4, 6], cerca_de: 'aceria', dx: 100, dz: 0, cartel: 'radio' },
  { id: 'gasolinera', valle: 'estacion' },
  { id: 'puerto', valle: 'puerto', lote: [112, 48], giros: 4, ancla: ['doomsday_decoration:microphone', 36, 12, 31], cartel: 'harbor', obra: [{ de: 'big_lost_city:warehouse', en: [-24, -18], mide: [48, 37] }, { de: 'big_lost_city:small_shipping_container', en: [28, -6], mide: [18, 13] }, { de: 'big_lost_city:big_shipping_container', en: [-48, -10], mide: [21, 21] }] },
  { id: 'aerodromo', valle: 'aerodromo', lote: [64, 128], ancla: ['doomsday_decoration:kettle', 26, 2, 85], cartel: 'airfield', obra: [{ de: 'nolandoapocalypse:crashed_airplane/buildings/crashed_airplane', en: [-24, -18], mide: [48, 37] }] },
  { id: 'puesto', valle: 'puesto' },
  { id: 'prision', valle: 'prision', lote: [112, 48], ancla: ['minecraft:tripwire_hook', 76, 2, 24], cartel: 'prison', obra: [{ de: 'nolandoapocalypse:prison/mainbuilding/prison', en: [-24, -24], mide: [48, 48] }] },
  { id: 'hospital', valle: 'hospital', lote: [48, 48], ancla: ['doomsday_decoration:theserver', 34, 2, 4] },
  { id: 'base', valle: 'base' },
  { id: 'mina', valle: 'mina', cartel: 'mine', lote: [32, 32], ancla: ['apocalypse:time_rack_empty', 7, 39, 17],
    puertas: [{ en: [25, 8, 19], si: { mundo: 'a9_lund' }, cerrada: 'apocalypse.story.mira.lund_door', abre: 'apocalypse.story.mira.lund_key' }] },
  { id: 'lab', lab: true, radio: 48 },
  // donde se encendió la señal del Último Amanecer: existe mientras hay gente que vino a ayudar
  { id: 'muro', muro: true, radio: 48 }
// obra: provisorio, entero y desde el mod instalado; no se toca por dentro. Las marcas y la gente van alrededor. La prisión de NoLandO tiene 18 jaulas de
// monstruos: nadie de la historia puede quedar a menos de 19 bloques de una (lo mira scripts/historia/obras.py).
].forEach(l => HL.lugar(l))

// figura: número de modelo en apocalypse:story_figure (gen/figuras.py)
;[
  { id: 'june', figura: 1, nombre: 'June Pask', esta: [{ lugar: 'parada', en: [35, 3, 24], si: { no: { dia: 1 } } }, { lugar: 'parada', en: [15, 2, 14], si: { mundo: 'a10_firma' } }] },
  { id: 'odell', figura: 2, nombre: 'Odell Pruitt', muere: true, esta: [{ lugar: 'muro', puesto: 0, si: [{ dato: 'muro', es: 'si' }, { vivo: 'odell' }] }, { lugar: 'parada', en: [25, 2, 33], si: { vivo: 'odell' } }] },
  { id: 'toby', figura: 3, nombre: 'Toby Pruitt', esta: [{ lugar: 'muro', puesto: 0, si: [{ dato: 'muro', es: 'si' }, { no: { vivo: 'odell' } }] }, { lugar: 'parada', en: [10, 2, 12] }] },
  { id: 'nadine', figura: 4, nombre: 'Nadine Haddad', esta: [{ lugar: 'parada', en: [30, 2, 41], si: { mundo: 'a8_manana' } }, { lugar: 'escuela', en: [41, 2, 5] }] },
  { id: 'farrow', figura: 5, nombre: 'Imelda Farrow', esta: [{ lugar: 'escuela', busca: ['doomsday_decoration:mat', 'doomsday_decoration:blackboard'] }] },
  { id: 'kovalik', figura: 6, nombre: 'Stan Kovalik', esta: [{ lugar: 'parada', en: [29, 2, 32], si: { dato: 'horno', es: 'no' } }, { lugar: 'aceria' }] },
  { id: 'pickering', figura: 7, nombre: 'Hal Pickering', esta: [{ lugar: 'museo', en: [18, 3, 15] }] },
  { id: 'deegan', figura: 8, nombre: 'Walter Deegan', esta: [{ lugar: 'muro', puesto: 3, si: [{ dato: 'muro', es: 'si' }, { mundo: 'a4_deegan' }] }, { lugar: 'puerto', en: [37, 12, 32], en_obra: [21, -1, 42] }] },
  { id: 'tully', figura: 9, nombre: 'Joan', esta: [{ lugar: 'puerto', en: [39, 6, 33], en_obra: [27, -1, 42] }] },
  { id: 'arlo', figura: 10, nombre: 'Arlo Kessinger', esta: [{ lugar: 'muro', puesto: 5, si: [{ dato: 'muro', es: 'si' }, { mundo: 'a5_arlo' }] }, { lugar: 'aerodromo', en: [20, 1, 76], en_obra: [20, -1, 33] }] },
  { id: 'ana', figura: 11, nombre: 'Ana Reyes', esta: [{ lugar: 'aerodromo', en: [12, 1, 76], en_obra: [25, -1, 33] }] },
  { id: 'boyle', figura: 12, nombre: 'Dot Boyle', esta: [{ lugar: 'muro', puesto: 1, si: [{ dato: 'muro', es: 'si' }, { dato: 'sayre', es: 'juzga' }] }, { lugar: 'prision', en: [75, 2, 29], en_obra: [25, -1, 62] }] },
  { id: 'reese', figura: 13, nombre: 'Lonnie Reese', muere: true, esta: [{ lugar: 'muro', puesto: 2, si: [{ dato: 'muro', es: 'si' }, { dato: 'sayre', es: 'juzga' }, { vivo: 'reese' }] }, { lugar: 'prision', en: [74, 2, 33], en_obra: [15, -1, 63], si: { vivo: 'reese' } }] },
  { id: 'rosa', figura: 14, nombre: 'Rosa Vitale', esta: [{ lugar: 'muro', puesto: 1, si: [{ dato: 'muro', es: 'si' }, { dato: 'sayre', es: 'carga' }] }, { lugar: 'hospital', en: [42, 2, 5], busca: ['doomsday_decoration:theserver', 'doomsday_decoration:medical_bed'] }] },
  { id: 'sayre', figura: 15, nombre: 'Renata Sayre', esta: [{ lugar: 'muro', puesto: 2, si: [{ dato: 'muro', es: 'si' }, { dato: 'sayre', es: 'carga' }] }, { lugar: 'base' }] },
  // dos soldados de Camp Ellery: solo vienen si Sayre leyó los nombres
  { id: 'soldado_1', figura: 16, nombre: 'Camp Ellery', esta: [{ lugar: 'muro', puesto: 1, si: [{ dato: 'muro', es: 'si' }, { dato: 'sayre', es: 'lee' }] }] },
  { id: 'soldado_2', figura: 17, nombre: 'Camp Ellery', esta: [{ lugar: 'muro', puesto: 2, si: [{ dato: 'muro', es: 'si' }, { dato: 'sayre', es: 'lee' }] }] }
].forEach(p => HL.persona(p))

;[
  // Larkin
  { id: 'planilla', lugar: 'parada', en: [33, 4, 26], que: 'usa' },
  { id: 'telefono', lugar: 'parada', en: [35, 4, 21], que: 'usa' },
  { id: 'grabadora', lugar: 'parada', en: [34, 4, 21], que: 'lee' },
  { id: 'colchon', lugar: 'parada', en: [33, 3.1, 27], cosa: 'minecraft:paper', que: 'lee', si: { dia: 1 } },
  { id: 'caja_folletos', lugar: 'parada', en: [27, 2, 37], que: 'usa' },
  { id: 'fila_3', lugar: 'parada', en: [15, 2, 14], que: 'mira', si: { no: { mundo: 'a10_firma' } } },
  { id: 'lista_cuidados', lugar: 'parada', en: [16, 2.6, 15], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'omnibus', lugar: 'parada', en: [16, 2, 39], que: 'usa' },
  { id: 'microfono', lugar: 'parada', en: [36, 4, 21], que: 'cambia', si: { mundo: 'a8_nomina' } },
  { id: 'panel_jueves', lugar: 'parada', en: [37, 4, 21], que: 'cambia', si: { mundo: 'a10_june' } },
  // escuela
  { id: 'tazas', lugar: 'escuela', busca: ['doomsday_decoration:cup_2', 'doomsday_decoration:cup'], que: 'mira' },
  { id: 'gimnasio', lugar: 'escuela', busca: ['minecraft:note_block', 'doomsday_decoration:foldingchair'], que: 'usa' },
  { id: 'asistencia', lugar: 'escuela', busca: ['doomsday_decoration:desk_3', 'doomsday_decoration:folder_1'], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'grafico', lugar: 'escuela', busca: ['doomsday_decoration:blackboard'], que: 'cambia', cosa: [{ si: { mundo: 'a2_piano' }, cosa: 'minecraft:filled_map' }], cuenta: [{ si: { mundo: 'a2_piano' }, dice: ['apocalypse.story.mira.chart_1', 'apocalypse.story.mira.chart_2'] }, { dice: ['apocalypse.story.mira.board'] }] },
  // Vandermark
  { id: 'fichero', lugar: 'aceria', busca: ['doomsday_decoration:officedrawers_1', 'doomsday_decoration:lockers'], que: 'mira' },
  { id: 'horno', lugar: 'aceria', busca: ['minecraft:blast_furnace', 'immersiveengineering:blastbrick', 'immersiveengineering:cokebrick'], que: 'cambia', cosa: [{ si: { dato: 'horno', es: 'si' }, cosa: 'minecraft:campfire' }], cuenta: [{ si: { dato: 'horno', es: 'si' }, dice: ['apocalypse.story.mira.furnace_lit'] }, { si: { dato: 'horno', es: 'no' }, dice: ['apocalypse.story.mira.furnace_left'] }, { dice: ['apocalypse.story.mira.furnace'] }] },
  { id: 'yunque', lugar: 'aceria', busca: ['minecraft:anvil', 'minecraft:chipped_anvil', 'doomsday_decoration:toolbox'], que: 'usa', cuenta: [{ si: { mundo: 'a3_oficio' }, dice: ['apocalypse.story.mira.anvil_2'] }, { dice: ['apocalypse.story.mira.anvil_1'] }] },
  { id: 'factura', lugar: 'aceria', busca: ['doomsday_decoration:desk_3', 'doomsday_decoration:desk'], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'focos', lugar: 'tren', en: [12, 4, 12], que: 'usa' },
  { id: 'reloj_tren', lugar: 'tren', en: [10, 2, 5], que: 'mira', cuenta: [{ dice: ['apocalypse.story.mira.clock'] }] },
  { id: 'anden', lugar: 'tren', en: [26, 3, 32], que: 'cambia', cosa: [{ si: { mundo: 'a3_cordon' }, cosa: 'minecraft:orange_dye' }, { cosa: 'minecraft:gray_dye' }], cuenta: [{ si: { mundo: 'a3_cordon' }, dice: ['apocalypse.story.mira.platform_2'] }, { dice: ['apocalypse.story.mira.platform_1'] }] },
  { id: 'aviso_derrame', lugar: 'tren', en: [22, 3, 14], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'rayas', lugar: 'museo', en: [12, 8, 21, 1], que: 'cambia', cuenta: [{ si: { mundo: 'a8_pickering' }, dice: ['apocalypse.story.mira.marks_31'] }] },
  { id: 'microfonos', lugar: 'museo', en: [3, 3, 16, 1], que: 'cambia', cuenta: [{ si: { mundo: 'a8_pickering' }, dice: ['apocalypse.story.mira.mics_2'] }] },
  { id: 'vitrina', lugar: 'museo', en: [15, 4, 14, 1], que: 'usa', cuenta: [{ dice: ['apocalypse.story.mira.exhibit'] }] },
  { id: 'guia_museo', lugar: 'museo', en: [12, 3, 19, 1], cosa: 'minecraft:paper', que: 'lee', cuenta: [{ dice: ['apocalypse.story.mira.guide'] }] },
  // la ruta y el puerto
  { id: 'tablero_precio', lugar: 'gasolinera', busca: ['doomsday_decoration:cashregister'], que: 'mira' },
  { id: 'campanilla', lugar: 'gasolinera', busca: ['doomsday_decoration:toolbox', 'doomsday_decoration:coffee_machine'], que: 'usa' },
  { id: 'lista_61', lugar: 'gasolinera', busca: ['doomsday_decoration:desk', 'doomsday_decoration:officedrawers_1'], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'quemaduras', lugar: 'gasolinera', que: 'mira' },
  { id: 'surtidor', lugar: 'gasolinera', que: 'cambia', cuenta: [{ si: { mundo: 'a4_omnibus' }, dice: ['apocalypse.story.mira.pump_2'] }, { dice: ['apocalypse.story.mira.pump_1'] }] },
  { id: 'lancha', lugar: 'puerto', en: [22, 5, 43], en_obra: [16, -1, 42], que: 'usa' },
  { id: 'carta_corvane', lugar: 'puerto', en: [69, 14, 9, 1], en_obra: [19, -1, 40], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'telon', lugar: 'puerto', en: [26, 16, 34], en_obra: [24, -1, 41], que: 'cambia', cuenta: [{ si: { mundo: 'a4_dron' }, dice: ['apocalypse.story.mira.curtain_2'] }, { dice: ['apocalypse.story.mira.curtain_1'] }] },
  { id: 'faroles', lugar: 'puerto', en: [12, 7, 24], en_obra: [31, -1, 40], cosa: 'apocalypse:sock_lantern', que: 'mira', cuenta: [{ dice: ['apocalypse.story.mira.lanterns'] }] },
  // Tamarack
  { id: 'carita', lugar: 'aerodromo', en: [44, 1, 71], en_obra: [16, -1, 31], que: 'mira' },
  { id: 'correo', lugar: 'aerodromo', en: [22, 1, 88, 1], en_obra: [12, -1, 32], que: 'cambia', cosa: [{ si: { mundo: 'a5_cajones' }, cosa: 'minecraft:paper' }, { cosa: 'minecraft:bowl' }], cuenta: [{ si: { mundo: 'a5_cajones' }, dice: ['apocalypse.story.mira.mail_2'] }, { dice: ['apocalypse.story.mira.mail_1'] }] },
  { id: 'cabina', lugar: 'aerodromo', en: [16, 2, 101], en_obra: [17, -1, 32], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'cajones', lugar: 'aerodromo', en: [33, 1, 63, 1], en_obra: [28, -1, 31], cosa: 'doomsday_decoration:woodencrate', que: 'usa' },
  { id: 'cuaderno_40', lugar: 'aerodromo', en: [9, 1, 77, 1], en_obra: [23, -1, 31], cosa: 'minecraft:writable_book', que: 'lee' },
  // el puesto y la prisión
  { id: 'barrera', lugar: 'puesto', busca: ['doomsday_decoration:safe', 'doomsday_decoration:corkboard'], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'lista_412', lugar: 'puesto', busca: ['doomsday_decoration:folder_1', 'doomsday_decoration:desk'], que: 'mira' },
  { id: 'antena', lugar: 'puesto', busca: ['doomsday_decoration:broadcaster', 'doomsday_decoration:microphone_2'], que: 'usa' },
  { id: 'zanja', lugar: 'puesto', que: 'cambia' },
  { id: 'llave', lugar: 'prision', en: [76, 2, 24], en_obra: [20, -1, 60], cosa: 'car:key', que: 'mira' },
  { id: 'puerta_c', lugar: 'prision', en: [75, 2, 25], en_obra: [17, -1, 60], que: 'usa' },
  { id: 'registro_boyle', lugar: 'prision', en: [79, 2, 27, 1], en_obra: [29, -1, 60], cosa: 'minecraft:writable_book', que: 'lee', cuenta: [{ si: { mundo: 'a6_reese_muere' }, dice: ['apocalypse.story.mira.log_2'] }, { dice: ['apocalypse.story.mira.log_1'] }] },
  { id: 'carta_lonnie', lugar: 'prision', en: [77, 2, 35, 1], en_obra: [14, -1, 61], cosa: 'minecraft:paper', que: 'cambia', si: { mundo: 'a6_reese_muere' } },
  // hospital
  { id: 'triaje', lugar: 'hospital', busca: ['apocalypse:waiting_chair', 'doomsday_decoration:classroomchairs', 'doomsday_decoration:bench', 'doomsday_decoration:chair'], que: 'mira' },
  { id: 'farmacia', lugar: 'hospital', busca: ['doomsday_decoration:insulationcabinet', 'doomsday_decoration:shelf'], que: 'mira' },
  { id: 'cama_12', lugar: 'hospital', busca: ['doomsday_decoration:medical_bed'], que: 'usa' },
  { id: 'fichas_ostrow', lugar: 'hospital', busca: ['minecraft:chiseled_bookshelf', 'doomsday_decoration:desk_3'], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'carta_ostrow', lugar: 'hospital', busca: ['doomsday_decoration:tablelamp_3', 'doomsday_decoration:printer'], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'morgue', lugar: 'hospital', busca: ['doomsday_decoration:trailergenerator', 'doomsday_decoration:gastank'], que: 'mira' },
  { id: 'microscopio', lugar: 'hospital', busca: ['doomsday_decoration:microscope', 'doomsday_decoration:centrifuge'], que: 'usa' },
  { id: 'silla_radiologia', lugar: 'hospital', en: [43, 2, 5, 1], busca: ['doomsday_decoration:theserver'], que: 'cambia', cuenta: [{ si: { mundo: 'a7_rosa_vuelve' }, dice: ['apocalypse.story.mira.chair_2'] }, { dice: ['apocalypse.story.mira.chair_1'] }] },
  // Camp Ellery
  { id: 'comedor', lugar: 'base', busca: ['doomsday_decoration:table', 'doomsday_decoration:chair', 'doomsday_decoration:foldingchair'], que: 'mira' },
  { id: 'terminal', lugar: 'base', busca: ['doomsday_decoration:theserver', 'doomsday_decoration:broadcaster'], que: 'usa' },
  { id: 'directiva', lugar: 'base', busca: ['doomsday_decoration:corkboard', 'doomsday_decoration:desk'], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'porton', lugar: 'base', que: 'cambia', cuenta: [{ si: { mundo: 'a9_decide_sayre' }, dice: ['apocalypse.story.mira.gate_2'] }, { dice: ['apocalypse.story.mira.gate_1'] }] },
  // la mina
  { id: 'telefono_1951', lugar: 'mina', en: [6, 3, 27, 1], que: 'usa' },
  { id: 'diario_lund', lugar: 'mina', en: [20, 8, 25, 1], cosa: 'minecraft:writable_book', que: 'lee' },
  { id: 'los_doce', lugar: 'mina', en: [7, 2, 21], que: 'cambia' },
  { id: 'casco', lugar: 'mina', en: [9, 38, 23, 1], cosa: 'minecraft:iron_helmet', que: 'mira' },
  // Laboratory Zero, en el orden de las salas
  { id: 'lab_72', lugar: 'lab', busca: ['doomsday_decoration:calendar', 'doomsday_decoration:classroomchairs'], que: 'mira' },
  { id: 'lab_frio', lugar: 'lab', busca: ['doomsday_decoration:freezer', 'doomsday_decoration:jar'], que: 'mira' },
  { id: 'lab_cultivos', lugar: 'lab', busca: ['doomsday_decoration:microscope', 'doomsday_decoration:testtuberack'], que: 'mira' },
  { id: 'lab_corrales', lugar: 'lab', busca: ['minecraft:hay_block'], que: 'mira' },
  { id: 'lab_catorce', lugar: 'lab', busca: ['doomsday_decoration:plate', 'minecraft:light_gray_bed'], que: 'mira' },
  { id: 'lab_cama_1', lugar: 'lab', busca: ['doomsday_decoration:hangingbottlerod', 'doomsday_decoration:bookpile'], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'lab_maquinas', lugar: 'lab', busca: ['doomsday_decoration:measuringbottle', 'doomsday_decoration:trailergenerator'], que: 'usa' },
  { id: 'lab_tanque', lugar: 'lab', busca: ['doomsday_decoration:glassshards_2', 'doomsday_decoration:glassshards'], que: 'mira' },
  { id: 'lab_monitor', lugar: 'lab', busca: ['doomsday_decoration:microphone_2', 'doomsday_decoration:broadcaster'], cosa: 'minecraft:paper', que: 'lee' },
  { id: 'silla_june', lugar: 'lab', en_centro: [3, 0], cosa: 'apocalypse:story_tape', que: 'cambia', si: { mundo: 'a10_relevo' } }
].forEach(m => HL.marca(m))

// La gente de pie. No pelean, no caminan y no son monstruos: cada uno es un soporte de armadura con la etiqueta apoc_standing, dibujado por historia_de_pie.js.
// `en`: dónde va cada uno en el lote sin girar, y el orden es su número. `mira`: hacia dónde miran todos; `hacia`: el punto que miran.
// `pierde`: esos números ya no están cuando se cumple `si`; `hasta`: ya no está nadie. Nadie desaparece a la vista: se espera a que no haya un jugador cerca, o a `ya`.
// `atento`: cuándo ese número mira al jugador. `echados`: desde cuándo están acostados; `echado`: el que ya lo estaba. `carbon`: negros de carbón.
HL.DE_PIE = [
  // Larkin: seis filas de ocho mirando a la torre, menos el sitio de la fila 3 que es del jugador. La fila 5 pierde cinco en el acto 8
  { id: 'larkin', lugar: 'parada', en: [], mira: [26, -5], pierde: { n: [33, 34, 36, 37, 38], si: { mundo: 'a8_fila5' }, ya: { mundo: 'a8_manana' } }, hasta: { mundo: 'a10_dosis' }, atento: { n: 19, si: { mundo: 'a8_manana' } } },
  // el gimnasio de la escuela: veintidós en dos filas, como en un simulacro, mirando al de adelante
  { id: 'gimnasio', lugar: 'escuela', en: [], mira: [-1, 0], hasta: { mundo: 'a10_dosis' } },
  // radiología: treinta y uno alrededor de la silla con el libro. El pasillo desde la puerta queda libre
  { id: 'radiologia', lugar: 'hospital', en: [], hacia: [43, 5], hasta: { mundo: 'a10_dosis' } },
  // la mina: once con el teléfono enfrente y el que Lund ya relevó, acostado
  { id: 'mina', lugar: 'mina', en: [[8, 2, 9], [5, 2, 12], [8, 2, 12], [5, 2, 14], [8, 2, 14], [5, 2, 17], [8, 2, 17], [5, 2, 19], [8, 2, 19], [5, 2, 22], [8, 2, 22], [6, 2, 9]], hacia: [6, 27], carbon: true, echados: { mundo: 'a9_doce' }, echado: 11 }
]
;[6, 10, 14, 18, 22, 26].forEach(z => { [3, 6, 9, 12, 15, 18, 21, 24].forEach(x => { HL.DE_PIE[0].en.push(x == 15 && z == 14 ? null : [x, 2, z]) }) })
;[17, 21].forEach(z => { for (var x = 27; x < 38; x++) HL.DE_PIE[1].en.push([x, 2, z]) })
;[[7, 38, 44], [8, 38, 44], [9, 39, 43], [12, 39, 44], [13, 38, 43]].forEach(q => { for (var x = q[1]; x <= q[2]; x++) HL.DE_PIE[2].en.push([x, 2, q[0]]) })
// cómo está cada uno ahora -> [{ n, en, giro, pose, se_va }]. giro: el del juego, en el lote sin girar. se_va: false; 'solo': cuando nadie lo vea; 'ya'
HL.dePie = (G, cumple) => {
  var r = [], fin = G.hasta && cumple(G.hasta), pierde = G.pierde && cumple(G.pierde.si), ya = pierde && cumple(G.pierde.ya), at = G.atento && cumple(G.atento.si), ech = G.echados && cumple(G.echados)
  G.en.forEach((q, n) => {
    if (q == null) return
    var d = G.mira || [G.hacia[0] - q[0], G.hacia[1] - q[2]], cae = pierde && G.pierde.n.indexOf(n) >= 0
    r.push({ n: n, en: q, giro: Math.round(Math.atan2(-d[0], d[1]) * 57.2958 + (n * 7 % 11 - 5) * 1.4), pose: ech || n === G.echado ? 'echado' : at && n == G.atento.n ? 'atento' : '', se_va: cae && ya ? 'ya' : cae || fin ? 'solo' : false })
  })
  return r
}
// lugares de los que la gente se fue: quien pasa y lo ve lo anota en su mapa de papel (global.mapaAnota)
HL.SE_FUERON = [{ lugar: 'aceria', si: { dato: 'horno', es: 'no' } }]
