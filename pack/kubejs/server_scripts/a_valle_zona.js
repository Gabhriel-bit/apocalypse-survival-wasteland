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
  ['pueblo_baldio_0_2', 'baldio', 3, 3, 0, { quemada: 2, industrial: 1, ferrocarril: 2 }], ['pueblo_baldio_1_1', 'baldio', 3, 3, 0, { obrero: 0.5, industrial: 1, ferrocarril: 1 }]
]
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
if (typeof module !== 'undefined') module.exports = { VZ_PIEZAS: VZ_PIEZAS, VZ_VACIO: VZ_VACIO, VZ_CERCA: VZ_CERCA, vzAzar: vzAzar, vzSubzonas: vzSubzonas, vzElige: vzElige }
