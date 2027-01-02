// priority: 39
// Las que viven en su lugar con rutina y conversación, sin misión. Van después de personas_vidas_resto.js, con el mismo formato.
// Cada una aparece solo si este mundo tiene su lugar; si no está, no se la pone en otro. Faltan Duarte (orilla minada)
// y Sloan (la aldea Kettle): el valle todavía no tiene dónde ponerlos.
var MA = global.MENTE.accion, PQ_M = '%mills/vandermark_'
PS.persona({ id: 'pell', nombre: 'Pell', lugar: ['#iglesia:0'], radio: 8, tarea: ['work', 'anota', 'sit'] })
PS.persona({ id: 'beal', nombre: 'Mrs. Beal', lugar: [PQ_M + 'manzana_1_2:36,36', PQ_M + 'manzana_3_2:36,12', PQ_M + 'manzana_7_1:12,12', PQ_M + 'manzana_5_1:12,36'], radio: 6, tarea: ['anota', 'work', 'sit'] })
PS.persona({ id: 'tran', nombre: 'Tran', lugar: [PQ_M + 'manzana_2_2:5,40', PQ_M + 'manzana_0_2:19,9', PQ_M + 'manzana_5_1:37,40', PQ_M + 'manzana_7_1:44,9'], radio: 5, tarea: ['work', 'mano_en_cadera'] })
PS.persona({ id: 'mina', nombre: 'Mina', lugar: [PQ_M + 'comercios:39,40'], radio: 6, tarea: ['work', 'otea'] })
PS.persona({ id: 'greta', nombre: 'Greta', lugar: ['%landing/cutler_motel:5,9'], radio: 6, tarea: ['sit', 'mano_en_cadera'] })
PS.persona({ id: 'voss', nombre: 'Voss', lugar: ['puerto'], radio: 9, tarea: ['mano_en_cadera', 'work'] })
PS.persona({ id: 'oakes', nombre: 'Oakes', lugar: ['%gap/cinder_correo:12,13'], radio: 6, tarea: ['work', 'anota'] })
PS.persona({ id: 'okafor', nombre: 'Dr. Okafor', lugar: ['%ridge/stonebrook_manzana_1_2:11,39', '%ridge/stonebrook_manzana_3_1:4,39'], radio: 5, tarea: ['anota', 'work'] })
PS.persona({ id: 'tull', nombre: 'Tull', lugar: ['base'], radio: 9, tarea: ['work', 'work', 'sit'] })
// la segunda silla de Renner tiene polvo: no la usa. Lou duerme y se sienta en su camión, que no tiene muebles: por eso los puntos
PS.persona({ id: 'renner', nombre: 'Renner', lugar: ['%ridge/stonebrook_lenador:10,10'], radio: 7, tarea: ['work', 'sit', 'otea'], sin: [[12, 9]], puntos: [{ t: 'tocon', de: [16, 18], mira: [17, 18] }] })
PS.persona({ id: 'lou', nombre: 'Lou', lugar: ['%campo/valle_camion:3,12'], aire: true, radio: 6, tarea: ['work', 'talk', 'mano_en_cadera'],
  puntos: [{ t: 'silla', y: ['volante'], de: [9, 12], x: 8.25, z: 14.19, alto: 0.5, lado: 90 }, { t: 'cama', de: [9, 12], x: 9.34, z: 13.5, alto: 0.07, lado: 0 }, { t: 'trompa', de: [4, 13], mira: [5, 13] }] })
PS.persona({ id: 'priya', nombre: 'Priya', lugar: ['+0', '+1', '+2'], recorre: 3, aire: true, radio: 7, tarea: ['anota', 'talk', 'mano_en_cadera'] })
PS.persona({ id: 'sam', nombre: 'Sam', con: 'priya', aire: true, radio: 6, tarea: ['idle', 'sit', 'brazos_cruzados'] })

Object.assign(global.MENTE.gente, {
  pell: { valor: 1.5, pesa: { trabajo: 1.4, compania: 0.8, cansancio: 1.1 }, ante: { esconderse: 1.6, cerrar: 1.3, huir: 0.6, paralizarse: 0.2 } },
  beal: { valor: 1.4, pesa: { trabajo: 1.5, compania: 1, curiosidad: 0.8 }, ante: { cerrar: 2.2, apagar: 1.8, avisar: 1.2, huir: 0.4 } },
  tran: { valor: 1, oido: 1.8, pesa: { curiosidad: 1.6, trabajo: 1.2, compania: 0.7 }, ante: { apagar: 1.8, esconderse: 1.7, paralizarse: 0.8 } },
  // Mina no se sienta. Greta se apoya, se ríe y se cansa enseguida
  mina: { valor: 1.3, pesa: { trabajo: 1.7, cansancio: 0.4, sueno: 0.6, compania: 0.6 }, ante: { huir: 1.8, esconderse: 1.2, paralizarse: 0.1 } },
  greta: { valor: 0.8, pesa: { cansancio: 1.8, compania: 1.5, sueno: 1.2, trabajo: 0.4 }, ante: { esconderse: 1.8, cerrar: 1.3, huir: 0.6 } },
  voss: { radio: 18, valor: 0.6, pesa: { curiosidad: 1, compania: 1.3, trabajo: 1 }, ante: { esconderse: 1.8, huir: 1.5, paralizarse: 1.3 } },
  oakes: { valor: 1.2, pesa: { trabajo: 1.8, compania: 0.8 }, ante: { cerrar: 2.2, apagar: 1.4, huir: 0.4 } },
  okafor: { valor: 1.7, oido: 1.2, pesa: { trabajo: 1.7, cansancio: 1.2, sueno: 0.8, hambre: 0.6 }, ante: { cerrar: 1.9, apagar: 1.7, avisar: 1.6, paralizarse: 0.1 } },
  tull: { valor: 1.1, pesa: { trabajo: 1.5, compania: 1.4, hambre: 1.2 }, ante: { cerrar: 1.6, avisar: 1.6, esconderse: 1.3 } },
  renner: { radio: 16, valor: 1.6, oido: 1.4, pesa: { trabajo: 1.9, compania: 0.4, cansancio: 0.9 }, ante: { esconderse: 1.7, cerrar: 1.8, huir: 0.5, paralizarse: 0.1 } },
  lou: { radio: 14, valor: 0.9, pesa: { compania: 1.9, trabajo: 1.4, curiosidad: 0.8 }, ante: { esconderse: 2, huir: 1.2, paralizarse: 0.4 } },
  priya: { radio: 18, valor: 1.2, pesa: { trabajo: 1.3, curiosidad: 1.4, compania: 1.2 }, ante: { avisar: 2, huir: 1.7, paralizarse: 0.2 } },
  sam: { radio: 18, con: 'priya', valor: 1, pesa: { compania: 1.5, cansancio: 1.3, hambre: 1.1 }, ante: { avisar: 1.8, huir: 1.2 } }
})
// lo que estas frases dan por hecho todavía no existe: un encargo, un trabajo, una llave. Vuelven con la misión de cada una
PS.CALLA = { 'greta.a8': 1, 'okafor.good': 1, 'beal.good': 1 }

// ---------- Pell ----------
MA({ id: 'cavar', de: ['pell'], dia: true, que: 'cava un poco más, sin apuro', nec: { trabajo: 1.2 }, si: (y, w) => !w.lluvia, pasos: [{ en: ['huerta', 'lejos', 'puerta', 'aca'], pose: 'work', dura: [300, 640], alivia: { trabajo: 1.4 } }, { en: ['aca'], pose: 'mano_en_cadera', dura: [60, 140] }] })
mrTarea('nombres', ['pell'], 'pasa los nombres en limpio, letra por letra', ['mesa', 'mostrador', 'silla'], 'anota', 1)
mrTarea('pala', ['pell'], 'afila la pala', ['taller', 'mesa', 'aca'], 'work', 0.7)
mrCallada('nombra', ['pell'], 'repasa nombres sin mover los labios')
// ---------- la señora Beal ----------
mrTarea('pizarra', ['beal'], 'borra la pizarra y la escribe de nuevo, derecha', ['mostrador', 'puerta', 'mesa'], 'anota', 1.1)
MA({ id: 'hacer_camas', de: ['beal'], dia: true, unavez: true, que: 'tiende las once camas', nec: { trabajo: 1.2 }, hora: [[1500, 1500, 0.3]], pasos: [{ en: ['cama', 'silla'], pose: 'work', dura: [100, 200] }, { en: ['cama', 'despensa'], pose: 'work', dura: [100, 200], alivia: { trabajo: 2 }, puede: true }] })
MA({ id: 'te', de: ['beal'], unavez: true, rito: true, que: 'deja una taza de té junto a la puerta del cuarto tres', base: 0, hora: [[10000, 600, 0.8]], si: (y, w) => !w.horda, pasos: [{ en: ['cocina', 'despensa'], pose: 'work', dura: [100, 180] }, { en: ['puerta', 'aca'], pose: 'mano_en_cadera', dura: [80, 160] }] })
mrCallada('pasillo', ['beal'], 'se sienta en el pasillo, de cara a una puerta', ['silla', 'puerta', 'aca'])
// ---------- Tran ----------
MA({ id: 'golpear', de: ['tran'], que: 'da un golpe en la pared y espera', rito: true, nec: { curiosidad: 0.7 }, hora: [[13200, 900, 0.7]], si: (y, w) => !w.horda && !y.pel.length, pasos: [{ en: ['escondite', 'aca'], pose: 'work', dura: [20, 30] }, { en: ['aca'], pose: 'silencio', dura: [40, 44] }, { en: ['aca'], pose: 'mano_en_cadera', dura: [160, 320], alivia: { curiosidad: 3 } }] })
mrTarea('reloj', ['tran'], 'abre un reloj y lo escucha', ['mesa', 'taller', 'mostrador'], 'work', 1)
mrTarea('tuberia', ['tran'], 'sigue un ruido por la tubería', ['cocina', 'puerta', 'ventana'], 'mano_en_cadera', 0.8)
mrCallada('oye_pasos', ['tran'], 'cuenta los pasos de afuera', ['aca'])
// ---------- Mina y Greta ----------
MA({ id: 'cartel', de: ['mina'], que: 'pega un cartel y aprieta las cuatro esquinas', dia: true, nec: { trabajo: 1.2 }, si: (y, w) => !w.lluvia, pasos: [{ en: ['mesa', 'mostrador', 'aca'], pose: 'anota', dura: [100, 200] }, { en: ['puerta', 'ventana'], pose: 'work', dura: [160, 300], alivia: { trabajo: 1.6 } }] })
mrTarea('fechas', ['mina'], 'mira la fecha de cada papel que encontró', ['mesa', 'despensa', 'mostrador'], 'anota', 0.9)
MA({ id: 'apoyarse', de: ['mina', 'rosa'], que: 'se apoya un momento contra la pared, sin sentarse', nec: { cansancio: 0.85 }, pasos: [{ en: ['reparo', 'escondite', 'aca'], pose: 'brazos_cruzados', dura: [160, 340], alivia: { cansancio: 2.4 } }] })
mrMira('esquina', ['mina'], 'mira la calle, para un lado y para el otro', [[900, 1200, 0.3]])
mrCallada('botas', ['mina'], 'se ata las botas otra vez', ['puerta', 'aca'])
MA({ id: 'abanico', de: ['greta'], que: 'se abanica y sonríe para nadie', nec: { cansancio: 0.8, compania: 0.4 }, si: (y, w) => !w.horda, pasos: [{ en: ['silla', 'ventana', 'aca'], pose: 'sit', dura: [260, 560], alivia: { cansancio: 1.8, compania: 0.5 } }] })
MA({ id: 'palomas', de: ['greta'], dia: true, que: 'saluda a las palomas por su nombre', nec: { compania: 0.8, curiosidad: 0.4 }, si: (y, w) => !w.lluvia, pasos: [{ en: ['ventana', 'puerta'], pose: 'talk', dura: [120, 260], alivia: { compania: 1.5, curiosidad: 2 } }] })
mrTarea('carta', ['greta'], 'escribe con letra grande', ['mesa', 'silla'], 'anota', 0.7)
mrCallada('tos', ['greta'], 'se tapa la boca con las dos manos')
// ---------- Voss ----------
mrTarea('maletin', ['voss'], 'abre el maletín, cuenta once instrumentos y lo cierra', ['mesa', 'mostrador', 'silla'], 'work', 1)
MA({ id: 'sogas', de: ['voss'], dia: true, unavez: true, que: 'pasa la ronda de la mañana: todas las sogas, estables', nec: { trabajo: 0.8 }, hora: [[1200, 1200, 0.5]], si: (y, w) => !w.lluvia, pasos: [{ en: ['lejos', 'puerta'], pose: 'mano_en_cadera', dura: [80, 160] }, { en: ['lejos', 'puerta', 'aca'], pose: 'anota', dura: [80, 160], alivia: { trabajo: 2 } }] })
mrTarea('manos', ['voss'], 'se lava las manos hasta los codos', ['cocina', 'despensa', 'mesa'], 'work', 0.8)
mrCallada('abraza_maletin', ['voss'], 'abraza el maletín')
// ---------- Oakes ----------
mrTarea('sellar', ['oakes'], 'sella un sobre con toda seriedad', ['mostrador', 'mesa'], 'work', 1.1)
mrTarea('sacas', ['oakes'], 'ordena los sobres por calle', ['caja', 'despensa', 'archivo', 'mesa'], 'work', 1)
MA({ id: 'abre', de: ['oakes'], unavez: true, rito: true, dia: true, que: 'abre la ventanilla a la hora justa', base: 0, hora: [[3000, 500, 0.9]], pasos: [{ en: ['mostrador', 'puerta', 'aca'], pose: 'brazos_cruzados', dura: [160, 300] }] })
MA({ id: 'cierra_ventanilla', de: ['oakes'], unavez: true, rito: true, que: 'cierra la ventanilla y da vuelta el aviso', base: 0, hora: [[11000, 500, 0.9]], si: (y, w) => !w.horda, pasos: [{ en: ['mostrador', 'puerta', 'aca'], pose: 'work', dura: [60, 120] }] })
mrCallada('tras_mostrador', ['oakes'], 'se agacha detrás del mostrador', ['mostrador', 'escondite', 'aca'])
// ---------- la doctora Okafor ----------
mrTarea('anotar', ['okafor'], 'anota a quién vio hoy', ['mesa', 'mostrador', 'silla'], 'anota', 1)
mrTarea('hierve', ['okafor'], 'hierve lo que tenga a mano', ['cocina', 'taller', 'mesa'], 'work', 0.9)
mrTarea('vendas', ['okafor'], 'enrolla vendas ya lavadas', ['mesa', 'silla', 'despensa'], 'work', 0.8, { dia: false })
mrCallada('pulso', ['okafor'], 'se toma el pulso y respira despacio')
// ---------- Tull ----------
MA({ id: 'servir', de: ['tull'], que: 'pone la mesa y sirve un plato de más', rito: true, nec: { trabajo: 0.7 }, hora: [[6000, 900, 0.7], [11500, 900, 0.7]], si: (y, w) => !w.horda, pasos: [{ en: ['cocina', 'despensa'], pose: 'work', dura: [160, 300] }, { en: ['mesa', 'silla', 'mostrador'], pose: 'work', dura: [160, 300], alivia: { trabajo: 2, compania: 0.4 } }] })
mrTarea('ollas', ['tull'], 'revuelve la olla y la huele', ['cocina', 'mesa'], 'work', 1.1)
mrTarea('platos', ['tull'], 'cuenta los platos: treinta y uno, y uno más', ['despensa', 'mostrador', 'mesa'], 'anota', 0.8)
mrCallada('tapas', ['tull'], 'sostiene una tapa para que no suene')
// ---------- Renner y Lou ----------
MA({ id: 'lena', de: ['renner'], dia: true, que: 'parte leña que no piensa quemar', nec: { trabajo: 1.4 }, si: (y, w) => !w.lluvia && !y.pel.length, pasos: [{ en: ['tocon', 'lejos'], pose: 'work', dura: [400, 900], alivia: { trabajo: 1.4 } }, { en: ['aca'], pose: 'mano_en_cadera', dura: [60, 140] }] })
MA({ id: 'apila', de: ['renner'], dia: true, que: 'apila la leña con la corteza hacia arriba', nec: { trabajo: 1 }, si: (y, w) => !w.lluvia && !y.pel.length, pasos: [{ en: ['lejos', 'tocon'], pose: 'work', dura: [240, 480], alivia: { trabajo: 1.3 } }] })
mrTarea('hacha', ['renner'], 'pasa la piedra por el filo, sin mirar', ['silla', 'mesa'], 'work', 0.7, { dia: false })
mrMira('camino', ['renner'], 'mira el camino por donde no viene nadie', [[700, 900, 0.3]])
mrCallada('quieto', ['renner'], 'apoya la espalda en la pared y cuenta las respiraciones', ['escondite', 'aca'])
MA({ id: 'motor', de: ['lou'], dia: true, que: 'escucha el motor, que no arranca, y le habla', nec: { trabajo: 1.4 }, si: (y, w) => !y.pel.length, pasos: [{ en: ['trompa'], pose: 'work', dura: [300, 640], alivia: { trabajo: 1.5, compania: 0.4 } }, { en: ['aca'], pose: 'mano_en_cadera', dura: [60, 140] }] })
MA({ id: 'volante', de: ['lou'], que: 'se sienta al volante y mira la ruta', nec: { cansancio: 0.9, compania: 0.4 }, hora: [[11200, 1200, 0.4]], si: (y, w) => !w.horda, pasos: [{ en: ['volante'], pose: 'sit', dura: [400, 900], alivia: { cansancio: 1.6, compania: 0.6 } }] })
MA({ id: 'vuelta', de: ['lou'], dia: true, que: 'da la vuelta al camión y le golpea las ruedas con el pie', nec: { trabajo: 0.8, curiosidad: 0.4 }, si: (y, w) => !w.lluvia && !y.pel.length, pasos: [{ en: ['caja', 'lejos'], pose: 'mano_en_cadera', dura: [80, 180] }, { en: ['trompa', 'aca'], pose: 'work', dura: [120, 260], alivia: { trabajo: 1.4, curiosidad: 1.5 } }] })
mrCallada('manos_abajo', ['lou'], 'se sienta sobre las manos, para no tocar la bocina', ['volante', 'cama', 'aca'])
// ---------- Priya y Sam ----------
MA({ id: 'mapa', de: ['priya'], dia: true, que: 'da vuelta el mapa hasta que el puerto queda arriba', nec: { trabajo: 1, curiosidad: 0.4 }, si: (y, w) => !w.lluvia, pasos: [{ en: ['mesa', 'lejos', 'aca'], pose: 'anota', dura: [200, 420], alivia: { trabajo: 1.5, curiosidad: 1.5 } }, { en: ['aca'], pose: 'mano_en_cadera', dura: [60, 140] }] })
mrTarea('equipaje', ['priya'], 'cuenta la comida, galleta por galleta', ['caja', 'aca'], 'work', 0.9)
mrMira('norte', ['priya'], 'busca el norte', [[600, 900, 0.3]])
MA({ id: 'guardia', de: ['sam'], que: 'hace guardia para que duerma la otra persona', nec: { cuidado: 0.4 }, hora: [[14500, 2500, 0.8]], si: (y, w) => !w.dia && !w.horda, pasos: [{ en: ['lejos', 'aca'], pose: 'otea', dura: [400, 900] }, { en: ['aca'], pose: 'brazos_cruzados', dura: [120, 300] }] })
mrTarea('llave', ['sam'], 'da vueltas a una llave en la mano', ['silla', 'reparo', 'aca'], 'idle', 0.9)
mrMira('arbol', ['sam'], 'mira un árbol que se parece al suyo')
mrCallada('de_acuerdo', ['priya', 'sam'], 'se queda hombro con hombro, sin discutir', ['compa', 'aca'])
