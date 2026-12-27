// priority: 90
// Qué pieza va en cada manzana de una ciudad que no es Larkin, según la región y la subzona (docs/arte/mapa/zonas.md). Puro.
// Lost Cities 7.5.13 no aplica un estilo de edificios por ciudad, así que se elige una por una y se reserva como en Larkin. Por ahora solo Vandermark y con las piezas que ya existen: sirve para medir el costo.
// [id, tipo, ancho y fondo en chunks, cuántas por ciudad (0: las que hagan falta), en qué subzonas y con qué peso]
var VZ_PIEZAS = [
  ['pueblo_comercios_0_2', 'comercios', 3, 3, 0, { centro: 3, obrero: 0.5 }], ['pueblo_comercios_1_2', 'comercios', 3, 3, 0, { centro: 3, obrero: 0.5 }], ['pueblo_comercios_2_2', 'comercios', 3, 3, 0, { centro: 3, obrero: 0.5 }],
  ['pueblo_comercios_1_3', 'comercios', 3, 3, 0, { centro: 1, quemada: 4 }], ['pueblo_comercios_2_3', 'comercios', 3, 3, 0, { centro: 1, quemada: 4 }],
  ['pueblo_departamentos_0_2n', 'departamentos', 3, 3, 0, { centro: 2, obrero: 2 }], ['pueblo_departamentos_1_2', 'departamentos', 3, 3, 0, { centro: 2, obrero: 2 }],
  ['pueblo_tienda_0_3', 'tienda', 3, 3, 1, { centro: 2, quemada: 2 }], ['pueblo_comisaria_0_3n', 'comisaria', 3, 3, 1, { centro: 3 }], ['pueblo_hotel_0_3n', 'hotel', 3, 3, 1, { centro: 2 }], ['pueblo_plaza_0_3', 'plaza', 3, 3, 1, { centro: 6 }],
  ['pueblo_supermercado_0_2', 'supermercado', 7, 3, 1, { centro: 2, obrero: 1 }], ['pueblo_clinica_0_2', 'clinica', 3, 3, 1, { centro: 2, obrero: 1 }], ['pueblo_iglesia_0_2', 'iglesia', 3, 3, 1, { obrero: 2 }], ['pueblo_bomberos_0_2', 'bomberos', 3, 3, 1, { centro: 1, industrial: 3 }],
  ['pueblo_estacion_0_2n', 'estacion', 3, 3, 1, { industrial: 3, obrero: 1 }], ['pueblo_deposito', 'deposito', 2, 3, 0, { industrial: 5, ferrocarril: 5 }],
  ['pueblo_casas_1_1', 'casas', 3, 3, 0, { obrero: 3 }], ['pueblo_casas_2_1', 'casas', 3, 3, 0, { obrero: 3 }], ['pueblo_casas_4_1', 'casas', 3, 3, 0, { obrero: 3 }], ['pueblo_casas_3_2', 'casas', 3, 3, 0, { obrero: 3, quemada: 1 }], ['pueblo_casas_4_2', 'casas', 3, 3, 0, { obrero: 3, quemada: 1 }],
  ['pueblo_ralo_0_1', 'casas', 3, 3, 0, { obrero: 1 }], ['pueblo_ralo_2_1', 'casas', 3, 3, 0, { obrero: 1 }], ['pueblo_ralo_3_1', 'casas', 3, 3, 0, { obrero: 1 }],
  ['pueblo_baldio_0_2', 'baldio', 3, 3, 0, { quemada: 2, industrial: 1, ferrocarril: 2 }], ['pueblo_baldio_1_1', 'baldio', 3, 3, 0, { obrero: 0.5, industrial: 1, ferrocarril: 1 }],
  // los propios de cada ciudad, sin subzona: los reparte vzPropias. El número de cada pieza queda guardado en el mundo, así que las nuevas van siempre al final
  ['vandermark_comercios', 'propia', 3, 3, 1, {}], ['subestacion', 'propia', 2, 2, 1, {}], ['vandermark_fundicion_2', 'propia', 3, 3, 1, {}], ['vandermark_chatarra_2', 'propia', 3, 3, 1, {}], ['vandermark_gas_2', 'propia', 3, 3, 1, {}], ['vandermark_tornillos_2', 'propia', 3, 3, 1, {}], ['vandermark_escoria_2', 'propia', 3, 3, 1, {}],
  ['vandermark_manzana_0_2', 'propia', 3, 3, 1, {}], ['vandermark_manzana_1_2', 'propia', 3, 3, 1, {}], ['vandermark_manzana_2_2', 'propia', 3, 3, 1, {}], ['vandermark_manzana_3_2', 'propia', 3, 3, 1, {}], ['vandermark_manzana_4_1', 'propia', 3, 3, 1, {}], ['vandermark_manzana_5_1', 'propia', 3, 3, 1, {}], ['vandermark_manzana_6_1', 'propia', 3, 3, 1, {}], ['vandermark_manzana_7_1', 'propia', 3, 3, 1, {}],
  ['cutler_motel', 'propia', 3, 3, 1, {}], ['cutler_manzana_0_2', 'propia', 3, 3, 2, {}], ['cutler_manzana_1_2', 'propia', 3, 3, 2, {}], ['cutler_manzana_2_1', 'propia', 3, 3, 2, {}], ['cutler_manzana_3_1', 'propia', 3, 3, 2, {}],
  ['cinder_manzana_0_2', 'propia', 3, 3, 2, {}], ['cinder_manzana_1_2', 'propia', 3, 3, 2, {}], ['cinder_manzana_2_1', 'propia', 3, 3, 2, {}], ['cinder_manzana_3_1', 'propia', 3, 3, 2, {}], ['cinder_cabana', 'propia', 2, 2, 1, {}], ['cinder_rodante', 'propia', 2, 2, 1, {}], ['cinder_refugio', 'propia', 2, 2, 1, {}],
  ['stonebrook_comercios', 'propia', 3, 3, 1, {}], ['funeraria', 'propia', 3, 3, 1, {}], ['stonebrook_mansion', 'propia', 3, 3, 1, {}], ['stonebrook_viviendas_militares', 'propia', 3, 3, 1, {}], ['stonebrook_manzana_0_2', 'propia', 3, 3, 2, {}], ['stonebrook_manzana_1_2', 'propia', 3, 3, 2, {}], ['stonebrook_manzana_2_1', 'propia', 3, 3, 2, {}], ['stonebrook_manzana_3_1', 'propia', 3, 3, 2, {}],
  ['cinder_correo', 'propia', 2, 2, 1, {}], ['cinder_armeria', 'propia', 1, 1, 1, {}], ['cinder_cantera', 'propia', 3, 3, 1, {}], ['cinder_planta_agua', 'propia', 3, 3, 1, {}], ['cinder_campamento', 'propia', 3, 3, 1, {}],
  ['cutler_feria', 'propia', 2, 2, 1, {}], ['cutler_camping', 'propia', 3, 3, 1, {}],
  ['valle_parador', 'campo', 2, 2, 1, {}], ['valle_helicoptero', 'campo', 2, 2, 1, {}], ['valle_basural_0', 'campo', 2, 2, 1, {}], ['valle_basural_1', 'campo', 2, 2, 1, {}], ['valle_granero_0', 'campo', 2, 2, 1, {}], ['valle_granero_1', 'campo', 2, 2, 1, {}],
  ['stonebrook_lenador', 'propia', 2, 2, 1, {}], ['valle_camion', 'campo', 2, 1, 1, {}]
]
// Qué edificios propios lleva cada ciudad y dónde: centro (junto al cruce, mejor con el frente sur sobre la avenida), casas (alrededor del centro), borde, ruta (al lado de una calle con ruta impresa), fabrica (cerca de la acería), cuartel (cerca de la base), agua (con agua cerca), puerto (cerca del puerto), subsuelo (borde, lejos del agua y sin tren abajo), llano (borde, a un solo nivel), con (en la manzana de otra pieza) y campo (2 x 2, fuera de la ciudad; puede pedir a cuántos bloques como mínimo del centro, de una base militar y de una casa suelta).
// Una pieza más chica que su manzana puede traer además el chunk donde empieza, y 'con', la pieza que ya está ahí
// El orden importa: si faltan manzanas, se quedan afuera los últimos. Las manzanas de casas van dos veces, salvo en Vandermark, que tiene ocho distintas
var VZ_PROPIAS = {
  mills: [['vandermark_comercios', 'centro'], ['subestacion', 'fabrica'], ['vandermark_fundicion_2', 'fabrica'], ['vandermark_gas_2', 'fabrica'], ['vandermark_tornillos_2', 'fabrica'], ['vandermark_chatarra_2', 'fabrica'], ['vandermark_escoria_2', 'fabrica']].concat(['0_2', '1_2', '2_2', '3_2', '4_1', '5_1', '6_1', '7_1'].map(n => ['vandermark_manzana_' + n, 'casas'])),
  landing: [['cutler_motel', 'ruta'], ['cutler_feria', 'puerto', [0, 1]], ['cutler_camping', 'agua']], gap: [['cinder_correo', 'centro', [0, 1]], ['cinder_armeria', 'con', [2, 2], 'cinder_correo'], ['cinder_planta_agua', 'agua'], ['cinder_cantera', 'subsuelo'], ['cinder_campamento', 'llano'], ['cinder_cabana', 'campo'], ['cinder_rodante', 'campo'], ['cinder_refugio', 'campo']], ridge: [['stonebrook_comercios', 'centro'], ['funeraria', 'casas'], ['stonebrook_mansion', 'borde'], ['stonebrook_viviendas_militares', 'cuartel'], ['stonebrook_lenador', 'campo', { centro: 300, base: 400, casa: 100 }]]
}
;[['landing', 'cutler'], ['gap', 'cinder'], ['ridge', 'stonebrook']].forEach(q => { for (var v = 0; v < 2; v++) ['0_2', '1_2', '2_1', '3_1'].forEach(n => { VZ_PROPIAS[q[0]].push([q[1] + '_manzana_' + n, 'casas']) }) })
// Lo que va en el campo, fuera de los pueblos, una vez por mundo. ps: las piezas, pegadas de oeste a este; todas miran al sur. ruta: qué caminos sirven, siempre al norte de uno (0 y 1: entre pueblos; 2: de tierra; otra: los que valen en la segunda vuelta), y a cuántos bloques del borde sur queda el medio del camino;
// medio: solo en el tramo del medio; aire: a cuántos bloques de cualquier camino; pueblo y lugar: a cuántos de un pueblo y de otro lugar. Si en todo el valle no hay sitio así, se vuelve a buscar con las distancias a la mitad y el camino al doble, y después con el camino de cualquier lado; suelto: si ni así, en cualquier parte del campo. b: hasta dónde llega 'a' en la segunda vuelta; d: el fondo en chunks, 2 si no dice; nivel: a cuántos bloques de la altura del camino; recta: el camino corre de oeste a este y no se desvía más que eso frente a la pieza, que nunca va de otro lado
var VZ_CAMPO = [
  { ps: ['valle_parador'], ruta: [0, 1], de: 6, a: 16, medio: 1, aire: 5, pueblo: 500, lugar: 250 }, { ps: ['valle_basural_0', 'valle_basural_1'], ruta: [2], otra: [1], de: 9, a: 40, aire: 8, pueblo: 350, lugar: 200, suelto: 1 },
  { ps: ['valle_granero_0', 'valle_granero_1'], aire: 20, pueblo: 350, lugar: 250 }, { ps: ['valle_helicoptero'], aire: 60, pueblo: 700, lugar: 400 },
  { ps: ['valle_camion'], ruta: [0], de: 5.6, a: 8.6, b: 12.6, d: 1, recta: 3, nivel: 1, aire: 5, pueblo: 500, lugar: 250 }
]
function vzIndice(id) { for (var i = 0; i < VZ_PIEZAS.length; i++) if (VZ_PIEZAS[i][0] == id) return i; return -1 }
// li: las manzanas libres, { a, b: contadas desde el cruce; bo: 1 si da al campo; ru: 1 si pasa una ruta; fa, cu, pu: a cuántas manzanas está la acería, la base y el puerto, o null; pa: 1 si toda está a un mismo nivel; ag: a cuántos chunks está el agua, 9 si no hay cerca; tr: 1 si le pasa un tren por abajo }
// Cada edificio se queda con la mejor manzana para lo que es. Dos iguales nunca van a menos de VZ_CERCA manzanas: si no hay sitio así, la segunda no se pone. Devuelve [[índice de la pieza, a, b, dx, dz]] y deja en 'fuera' los que no entraron
function vzPropias(li, lista, hay, azar, fuera) {
  var ya = {}, o = []
  lista.forEach(q => {
    if (q[1] == 'campo' || !hay(q[0])) return
    var i = vzIndice(q[0]), mejor = null, nota = -1e9, en = q[2] || [0, 0], e; if (i < 0) return
    if (q[1] == 'con') { e = o.filter(e => e[0] == vzIndice(q[3]))[0]; if (e) o.push([i, e[1], e[2], en[0], en[1]]); else if (fuera) fuera.push(q[0]); return }
    li.forEach(m => {
      if (ya[m.a + ',' + m.b] || o.some(e => e[0] == i && Math.max(Math.abs(e[1] - m.a), Math.abs(e[2] - m.b)) < VZ_CERCA)) return
      if (q[1] == 'subsuelo' && m.tr) return
      var d = Math.max(Math.abs(m.a + 0.5), Math.abs(m.b + 0.5)), u = q[1], n = (m.pa ? 0 : -1.5) + azar() * 0.8
      if (u == 'fabrica' && m.fa !== null) n -= m.fa; else if (u == 'cuartel' && m.cu !== null) n -= m.cu * 0.7 - m.bo; else if (u == 'puerto' && m.pu != null) n -= m.pu; else if (u == 'centro') n -= d * 2 + (m.b == -1 ? 0 : 1); else if (u == 'ruta') n += m.ru * 4 + m.bo * 2 - d * 0.3; else if (u == 'agua') n += m.bo - Math.max(0, m.ag - 1) * 2; else if (u == 'subsuelo') n += m.bo * 4 + Math.min(m.ag, 6) * 0.5 - d * 0.3; else if (u == 'llano') n += m.bo * 4 + m.pa * 6 - d * 0.3; else if (u == 'casas') n -= Math.abs(d - 2.5) * 0.6; else n += m.bo * 4 - d * 0.3
      if (n > nota) { nota = n; mejor = m }
    })
    if (mejor) { ya[mejor.a + ',' + mejor.b] = 1; o.push([i, mejor.a, mejor.b, en[0], en[1]]) } else if (fuera) fuera.push(q[0])
  })
  return o
}
var VZ_VACIO = { baldio: 1, plaza: 1 }                           // manzanas sin casas: el papel no dibuja casitas ahí
var VZ_CERCA = 3                                                 // dos piezas iguales, a esta cantidad de manzanas como mínimo (192 bloques)
// un azar propio, igual en Rhino y en Node: depende de la semilla del mundo y de la ciudad
function vzAzar(s) { var n = (Math.abs(Math.floor(s)) % 2147483646) + 1; return () => { n = n * 48271 % 2147483647; return n / 2147483647 } }
// ms: [a, b] de las manzanas libres, contadas desde el cruce del centro; foco: la acería, en manzanas, o null; via: por dónde llega el tren, o null. Devuelve { 'a,b': subzona }
function vzSubzonas(ms, foco, via, azar) {
  var o = {}, ob = [], i, k, q, d = (m, p) => Math.max(Math.abs(m[0] - p[0]), Math.abs(m[1] - p[1]))
  ms.forEach(m => { var z = 'obrero'; if (foco && d(m, foco) <= 2) z = 'industrial'; else if (d(m, [-0.5, -0.5]) < 2) z = 'centro'; else if (via && d(m, via) <= 1.5) z = 'ferrocarril'; o[m[0] + ',' + m[1]] = z; if (z == 'obrero') ob.push(m) })
  // el incendio: una manzana y las que tiene pegadas, de dos a cuatro
  if (ob.length > 8) { q = [ob[Math.floor(azar() * ob.length)]]; for (i = 0; i < ob.length && q.length < 4; i++) { k = ob[i]; if (q[0] != k && Math.abs(q[0][0] - k[0]) + Math.abs(q[0][1] - k[1]) == 1) q.push(k) } if (q.length > 1) q.forEach(m => { o[m[0] + ',' + m[1]] = 'quemada' }) }
  return o
}
// una pieza por manzana. Gana la que más lejos tiene a otra igual y la que menos se usó; con sitio de sobra nunca quedan dos iguales a la vista. Devuelve [[índice, a, b]]
function vzElige(ms, sub, piezas, azar) {
  var usa = piezas.map(() => []), libre = {}, o = [], orden = ms.slice().sort((p, q) => (p[0] * p[0] + p[1] * p[1]) - (q[0] * q[0] + q[1] * q[1]) || p[0] - q[0] || p[1] - q[1]); ms.forEach(m => { libre[m[0] + ',' + m[1]] = 1 })
  orden.forEach(m => {
    var c = m[0] + ',' + m[1], z = sub[c], mejor = -1, nota = -1e9; if (!libre[c]) return
    piezas.forEach((p, i) => {
      var peso = p[5][z], cerca = 9, n; if (!peso || (p[4] && usa[i].length >= p[4])) return
      if (p[2] > 3 && ((m[0] & 1) || !libre[(m[0] + 1) + ',' + m[1]])) return   // la de dos manzanas tapa una calle chica, nunca una avenida
      usa[i].forEach(u => { cerca = Math.min(cerca, Math.max(Math.abs(u[0] - m[0]), Math.abs(u[1] - m[1]))) })
      n = Math.min(cerca, 6) - usa[i].length * 0.8 + Math.log(peso) + azar() * 1.5 - (cerca < VZ_CERCA ? 50 : 0); if (n > nota) { nota = n; mejor = i }
    })
    if (mejor < 0) return
    usa[mejor].push(m); delete libre[c]; if (piezas[mejor][2] > 3) delete libre[(m[0] + 1) + ',' + m[1]]; o.push([mejor, m[0], m[1]])
  })
  return o
}
if (typeof module !== 'undefined') module.exports = { VZ_PIEZAS: VZ_PIEZAS, VZ_VACIO: VZ_VACIO, VZ_CERCA: VZ_CERCA, VZ_PROPIAS: VZ_PROPIAS, VZ_CAMPO: VZ_CAMPO, vzPropias: vzPropias, vzIndice: vzIndice, vzAzar: vzAzar, vzSubzonas: vzSubzonas, vzElige: vzElige }
