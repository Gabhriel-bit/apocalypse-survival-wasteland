// priority: 40
// Cómo es cada una de las demás personas programadas y lo que solo hace ella. Va después de personas_vidas_muestra.js, con el mismo formato.
// noct: duerme de día. fusil: lleva un arma larga y lo primero que hace es levantarla; no dispara
var MA = global.MENTE.accion, MR = global.MENTE.reaccion
Object.assign(global.MENTE.gente, {
  // June cuenta para no pensar. Está un solo día
  june: { valor: 1.2, oido: 1.3, pesa: { trabajo: 1.4, compania: 0.8, sueno: 0.5 }, ante: { apagar: 2.2, avisar: 1.6, paralizarse: 0.1 } },
  // Dace nunca se queda. Encuentra dónde sentarse y mira la ruta
  dace: { valor: 1.4, oido: 1.5, pesa: { curiosidad: 1.6, cansancio: 1.3, trabajo: 0.4, compania: 0.6 }, ante: { esconderse: 1.8, huir: 1.5, avisar: 0.8, paralizarse: 0.1 } },
  // Kovalik trabaja de noche con las mazas envueltas en trapo y duerme de mañana
  kovalik: { noct: true, valor: 1.7, oido: 0.7, pesa: { trabajo: 1.7, compania: 0.5, curiosidad: 0.4 }, ante: { cerrar: 1.8, apagar: 1.5, huir: 0.3, paralizarse: 0.1 } },
  // Pickering escucha. Un ruido lo deja duro
  pickering: { valor: 0.7, oido: 1.7, pesa: { curiosidad: 1.3, trabajo: 1.2, compania: 1.2 }, ante: { apagar: 1.7, paralizarse: 1.6, esconderse: 1.4, huir: 0.6 } },
  // Deegan actúa hasta cuando no hay nadie. Joan arregla y mira el cielo
  deegan: { radio: 18, valor: 1.2, pesa: { compania: 1.5, trabajo: 0.9, curiosidad: 0.9 }, ante: { avisar: 1.7, esconderse: 1.2 } },
  tully: { radio: 18, valor: 1.3, oido: 1.4, pesa: { trabajo: 1.7, compania: 0.4, sueno: 0.8 }, ante: { apagar: 2, cerrar: 1.4, avisar: 0.7, paralizarse: 0.2 } },
  // Arlo pregunta si estás bien antes de fijarse si él está bien
  arlo: { valor: 0.8, pesa: { trabajo: 1.4, compania: 1.4, hambre: 1.2 }, ante: { avisar: 1.8, esconderse: 1.5, cerrar: 1 } },
  // Ana cuenta gente. Nunca se sienta de espaldas a la puerta
  ana: { valor: 1.4, oido: 1.2, pesa: { cuidado: 1.3, trabajo: 1.2, sueno: 0.7 }, ante: { cubrir: 2, avisar: 2, cerrar: 1.6, paralizarse: 0.1 }, cuida: 'arlo' },
  // Boyle hace la ronda aunque no quede nadie que vigilar. Reese no confía en una puerta que no probó
  boyle: { valor: 1.8, pesa: { trabajo: 1.5, compania: 0.7, cansancio: 0.8 }, ante: { cerrar: 2.2, avisar: 1.3, huir: 0.3, paralizarse: 0 } },
  reese: { valor: 1.2, oido: 1.3, pesa: { trabajo: 1.4, curiosidad: 1.1, compania: 1.1 }, ante: { cerrar: 2.4, avisar: 1.4, huir: 0.9 } },
  // Rosa no se sienta. Hace once años que trabaja de noche
  rosa: { valor: 1.5, oido: 1.2, pesa: { trabajo: 1.7, cansancio: 0.5, sueno: 0.5, hambre: 0.7 }, ante: { apagar: 1.8, cerrar: 1.8, huir: 0.2, paralizarse: 0.1 } },
  // Sayre ordena papeles porque es lo único que todavía obedece. No duerme
  sayre: { valor: 1.5, pesa: { trabajo: 1.6, sueno: 0.4, compania: 0.6 }, ante: { avisar: 1.6, apagar: 1.8, cerrar: 1.4, paralizarse: 0.2 } },
  soldado_1: { fusil: true, valor: 1.6, pesa: { curiosidad: 1.4, trabajo: 1.2 }, ante: { apuntar: 2, avisar: 1.6, huir: 0.2, paralizarse: 0.1 } },
  soldado_2: { fusil: true, valor: 1.1, pesa: { curiosidad: 1.2, compania: 1.3 }, ante: { apuntar: 1.6, avisar: 2, huir: 0.6, paralizarse: 0.3 } },
  // los dos del techo
  pete: { valor: 0.9, pesa: { trabajo: 1.2, compania: 1.4 }, ante: { avisar: 1.8, huir: 1.2 } },
  marisol: { valor: 1.2, oido: 1.2, pesa: { trabajo: 1.3, curiosidad: 1.3, compania: 1 }, ante: { cerrar: 1.6, avisar: 1.4, huir: 1.1 } },
  // la compañía de Deegan
  nora: { radio: 18, valor: 1.4, pesa: { cuidado: 1.3, trabajo: 1.2, curiosidad: 1.1 }, ante: { cubrir: 2, apagar: 1.5, avisar: 1.6 }, cuida: 'tess' },
  abel: { radio: 18, valor: 0.9, pesa: { trabajo: 1.5, cansancio: 1.2 }, ante: { esconderse: 1.6, apagar: 1.3 } },
  tess: { radio: 18, con: 'nora', valor: 0.9, oido: 1.2, pesa: { curiosidad: 1.6, compania: 1.4 }, ante: { avisar: 1.7, huir: 1.2, paralizarse: 0.6 } }
})
var mrCalla = (y, w) => w.horda || !!y.alerta
// un rato de pie mirando afuera, de día
function mrMira(id, de, que, hora) { MA({ id: id, de: de, dia: true, que: que, nec: { curiosidad: 0.7 }, hora: hora, si: (y, w) => !w.lluvia, pasos: [{ en: ['puerta', 'lejos', 'ventana'], pose: 'otea', dura: [140, 300], alivia: { curiosidad: 3 } }] }) }
// tarea de manos en su mueble. noche: también a oscuras
function mrTarea(id, de, que, en, pose, peso, mas) { var a = { id: id, de: de, dia: true, que: que, nec: { trabajo: peso }, pasos: [{ en: en, pose: pose, dura: [260, 640], alivia: { trabajo: 1.5 } }] }, k; for (k in mas || {}) a[k] = mas[k]; MA(a) }
// lo que hace la noche de horda en lugar de dormir
function mrCallada(id, de, que, en) { MA({ id: id, de: de, que: que, horda: true, base: 0.28, si: mrCalla, pasos: [{ en: en || ['silla', 'escondite', 'aca'], pose: en ? 'sit' : 'hide', dura: [500, 1000], alivia: { cansancio: 1 } }] }) }

// ---------- quien trabaja de noche ----------
MA({ id: 'dormir', de: ['kovalik'], que: 'se acuesta cuando los demás se levantan', nec: { sueno: 1.5 }, hora: [[4500, 4500, 0.6]], sigue: true, si: (y, w) => y.n.hambre < 0.72 && w.dia && (y.n.sueno > 0.85 || w.h > 1000 && w.h < 8500 && y.n.sueno > 0.3 && !(y.despierto > w.t - 2500)), pasos: [{ en: ['cama', 'silla', 'aca'], pose: 'sleep', hace: 'apaga', hasta: (y, w) => y.n.sueno < 0.04 || w.h > 10500 && y.n.sueno < 0.6 || y.n.hambre > 0.88 }], fin: (y, w) => { y.despierto = w.t; global.MENTE.anota(y, w, 'se levanta', 'empieza su turno') } })
MA({ id: 'forja', de: ['kovalik'], que: 'golpea hierro con la maza envuelta en trapo, y para a escuchar', nec: { trabajo: 1.1 }, si: (y, w) => !w.dia && !w.horda && !y.pel.length, pasos: [{ en: ['taller', 'cocina', 'mesa'], pose: 'work', dura: [320, 700], alivia: { trabajo: 1.2, frio: 1.5 } }, { en: ['puerta', 'ventana', 'aca'], pose: 'otea', dura: [50, 110], puede: true }] })
mrTarea('envolver', ['kovalik'], 'cambia los trapos de las mazas', ['mesa', 'taller', 'despensa'], 'work', 0.7, { dia: false })
mrCallada('hierro', ['kovalik'], 'sostiene la maza sobre las rodillas, sin apoyarla', ['silla', 'aca'])

// ---------- June ----------
mrTarea('lista', ['june'], 'repasa la lista: agua, techo, fusibles', ['mesa', 'despensa', 'mostrador'], 'anota', 1)
mrTarea('papas', ['june'], 'pela papas para todos', ['cocina', 'mesa'], 'work', 0.7, { hora: [[5800, 1500, 0.3]] })
// ---------- Dace ----------
MA({ id: 'sitio', de: ['dace'], que: 'encuentra un buen lugar para sentarse y lo deja tibio', nec: { cansancio: 0.9, curiosidad: 0.3 }, pasos: [{ en: ['silla', 'reparo', 'lejos', 'aca'], pose: 'sit', dura: [500, 1100], alivia: { cansancio: 1.6 } }] })
mrMira('ruta', ['dace'], 'mira la ruta para el lado de donde vino')
mrTarea('mochila', ['dace'], 'vacía la mochila y la vuelve a armar', ['mesa', 'aca'], 'work', 0.8)
mrCallada('menos', ['dace'], 'se achica contra la pared')
// ---------- Pickering ----------
mrTarea('vitrinas', ['pickering'], 'les quita el polvo a las radios', ['radio', 'despensa', 'mesa'], 'work', 1)
MA({ id: 'escucha', de: ['pickering'], que: 'apoya la oreja en un aparato apagado', nec: { curiosidad: 0.9 }, si: (y, w) => !w.horda, pasos: [{ en: ['radio', 'mostrador', 'mesa'], pose: 'mano_en_cadera', dura: [160, 340], alivia: { curiosidad: 2.5 } }, { en: ['mesa', 'mostrador', 'silla'], pose: 'anota', dura: [120, 240], puede: true }] })
MA({ id: 'tiempo', de: ['pickering'], unavez: true, dia: true, que: 'da el pronóstico para nadie, casi sin voz', base: 0, hora: [[900, 700, 0.8]], pasos: [{ en: ['radio', 'mostrador', 'mesa', 'aca'], pose: 'talk', dura: [120, 200] }] })
mrCallada('microfono', ['pickering'], 'se tapa la boca con la mano')
// ---------- el puerto ----------
MA({ id: 'ensaya', de: ['deegan', 'tess'], dia: true, que: 'ensaya una escena sin voz', nec: { compania: 0.7, trabajo: 0.5 }, si: (y, w) => !w.lluvia, pasos: [{ en: ['fila', 'lejos', 'mesa', 'aca'], pose: 'talk', dura: [160, 320], alivia: { trabajo: 1.5, compania: 0.6 } }, { en: ['aca'], pose: 'mano_en_cadera', dura: [50, 100] }] })
mrTarea('lancha', ['deegan'], 'revisa la lancha tabla por tabla', ['omnibus', 'taller', 'caja', 'lejos'], 'work', 0.9, { si: (y, w) => !w.lluvia })
MA({ id: 'funcion', de: ['deegan'], unavez: true, rito: true, dia: true, tarde: true, que: 'saluda a una sala vacía', base: 0, hora: [[11200, 600, 0.8]], si: (y, w) => !w.horda, pasos: [{ en: ['fila', 'aca'], pose: 'talk', dura: [140, 240] }, { en: ['aca'], pose: 'mano_en_cadera', dura: [60, 100] }] })
mrTarea('desarma', ['tully'], 'desarma una bomba y ordena las piezas de menor a mayor', ['taller', 'mesa', 'caja', 'mostrador'], 'work', 1.1)
MA({ id: 'cielo', de: ['tully'], que: (y, w) => w.dia ? 'mira el cielo despejado y no le gusta' : 'cuenta las estrellas y espera que ninguna se mueva', nec: { curiosidad: 0.9 }, si: (y, w) => !w.lluvia && !w.horda, pasos: [{ en: ['ventana', 'puerta'], pose: 'otea', dura: [200, 420], alivia: { curiosidad: 3 } }] })
mrCallada('oye_motores', ['tully'], 'escucha si zumba algo', ['aca'])
mrTarea('sillas', ['abel'], 'acomoda cuatro sillas y limpia tres', ['silla', 'mesa'], 'work', 1)
mrTarea('utileria', ['abel'], 'pega una luna de cartón', ['mesa', 'taller', 'caja'], 'work', 0.8)
mrTarea('compania', ['nora'], 'repasa quién come, quién duerme y quién vigila', ['mesa', 'mostrador', 'aca'], 'anota', 0.9)
mrMira('orilla', ['nora', 'tess'], 'mide a ojo la distancia a la otra orilla', [[1500, 1500, 0.2]])
mrTarea('botes', ['tess'], 'anota los botes del día: ninguno', ['ventana', 'lejos', 'mesa'], 'anota', 0.8)
mrCallada('papel', ['nora', 'abel', 'tess', 'deegan'], 'se queda quieta, como si fuera parte del decorado')
// ---------- Tamarack ----------
mrTarea('cajones', ['arlo'], 'ordena los cajones y dibuja una sonrisa adentro de una tapa', ['caja', 'despensa', 'mesa'], 'work', 1)
mrTarea('estantes', ['arlo'], 'busca en qué estante va cada cosa', ['despensa', 'caja'], 'work', 0.8)
mrTarea('mochilas', ['ana'], 'revisa las mochilas: calcetines, agua, cuerda', ['despensa', 'caja', 'mesa'], 'work', 0.9)
MA({ id: 'cuenta', de: ['ana'], que: 'cuenta a los que llegaron. Doce', rito: true, nec: { cuidado: 1.1 }, hora: [[300, 700, 0.6], [12900, 900, 0.5]], si: (y, w) => !w.horda, pasos: [{ en: ['cuida', 'puerta', 'aca'], pose: 'anota', dura: [100, 200], alivia: { cuidado: 6 } }] })
mrCallada('dedos', ['ana', 'arlo'], 'cuenta con los dedos', ['puerta', 'silla', 'aca'])
// ---------- la prisión ----------
MA({ id: 'ronda', de: ['boyle'], que: (y, w) => w.dia ? 'hace la ronda y prueba cada puerta' : 'hace la ronda sin linterna', nec: { trabajo: 1, curiosidad: 0.3 }, si: (y, w) => !w.horda, pasos: [{ en: ['puerta', 'reparo'], pose: 'work', dura: [40, 80] }, { en: ['reparo', 'ventana'], lejos: true, pose: 'otea', dura: [60, 120], alivia: { trabajo: 2 }, puede: true }, { en: ['mostrador', 'mesa', 'reparo'], pose: 'anota', dura: [100, 220], alivia: { trabajo: 2 }, puede: true }] })
mrTarea('registro', ['boyle'], 'anota la novedad del día: sin novedad', ['mostrador', 'mesa'], 'anota', 0.9)
MA({ id: 'golpea', de: ['reese'], que: 'golpea una puerta y escucha si está hueca', nec: { curiosidad: 0.6, trabajo: 0.6 }, dia: true, pasos: [{ en: ['puerta', 'reparo'], pose: 'work', dura: [80, 160] }, { en: ['aca'], pose: 'mano_en_cadera', dura: [40, 90], alivia: { trabajo: 3, curiosidad: 2 } }] })
mrTarea('bisagras', ['reese'], 'lima una bisagra', ['taller', 'mesa', 'puerta'], 'work', 1)
mrCallada('espalda', ['reese', 'boyle'], 'apoya la espalda contra la puerta', ['puerta', 'aca'])
// ---------- el hospital ----------
MA({ id: 'camas', de: ['rosa'], que: 'toma el pulso, uno por uno. Treinta y uno', rito: true, nec: { trabajo: 1.1 }, si: (y, w) => !w.horda, pasos: [{ en: ['fila', 'cama', 'reparo'], pose: 'work', dura: [140, 260] }, { en: ['fila', 'cama', 'reparo'], pose: 'anota', dura: [140, 260], alivia: { trabajo: 1.6 } }] })
mrTarea('botiquin', ['rosa'], 'cuenta gasas', ['despensa', 'mostrador', 'mesa'], 'work', 0.9)
mrCallada('respira', ['rosa'], 'respira por la nariz, con la mano en la pared', ['aca'])
// ---------- Camp Ellery ----------
mrTarea('firma', ['sayre'], 'firma por la harina y por el jabón', ['mostrador', 'mesa', 'silla'], 'anota', 1, { dia: false })
mrTarea('archiva', ['sayre'], 'archiva lo que nadie va a leer', ['archivo', 'despensa', 'mostrador'], 'work', 0.9, { dia: false })
mrCallada('inmovil', ['sayre'], 'se queda de pie en el rincón más oscuro')
MA({ id: 'guardia', de: ['soldado_1', 'soldado_2'], que: 'cubre la entrada', base: 0.3, nec: { trabajo: 0.8 }, sigue: true, si: (y, w) => !w.horda, pasos: [{ en: ['puerta', 'ventana', 'aca'], pose: 'fusil', dura: [600, 1400], alivia: { trabajo: 1 } }, { en: ['aca'], pose: 'mano_en_cadera', dura: [60, 120] }] })
MR({ id: 'apuntar', que: 'levanta el fusil y no lo pierde de vista', calma: true, si: (y, w, c) => !!c && !!y.m.fusil && c.como == 've', nota: () => 2.2, pasos: [{ en: ['aca'], pose: 'fusil', dura: [80, 160], hace: 'avisa' }] })
// ---------- Pete y Marisol ----------
mrTarea('bache', ['pete'], 'mira un bache y piensa cuánto alquitrán llevaría', ['lejos', 'puerta', 'aca'], 'mano_en_cadera', 0.8, { si: (y, w) => !w.lluvia })
mrTarea('cartel', ['pete'], 'limpia el cartel de DESPACIO', ['mesa', 'caja', 'aca'], 'work', 0.9)
mrTarea('paquetes', ['marisol'], 'ordena los paquetes por calle', ['caja', 'despensa', 'mesa'], 'work', 1)
mrMira('reparto', ['marisol'], 'se fija qué porche le toca hoy', [[2200, 1500, 0.2]])
