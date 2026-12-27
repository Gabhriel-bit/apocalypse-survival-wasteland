// priority: 20
// Põe o plano de Larkin (ciudad_datos.js) sobre a malha de ruas deste mundo. São só contas: não mexe em blocos nem roda por tick.
// O script do vale usa isto para escolher os prédios fixos; o mapa de papel desenha o mesmo com a mesma função.

// onde caem as avenidas deste mundo: depende da semente
global.ciudadAvenidas = level => {
  var p = Java.loadClass('mcjty.lostcities.setup.Registration').LOSTCITY_FEATURE.get().getDimensionInfo(level).getStreetPlanner()
  return [Number(p.primaryOffsetX()), Number(p.primaryOffsetZ())]
}

// o cruzamento de avenidas (em chunks) para o centro da cidade: dos nove mais perto de x, z (em blocos), o que tem mais peças sobre cidade; se empatam, o mais perto
// esCiudad(cx, cz): uma consulta barata, por exemplo a grade que o vale já leu
global.ciudadCruce = (x, z, av, esCiudad) => {
  var bx = Math.round((x / 16 - av[0]) / 8) * 8 + av[0], bz = Math.round((z / 16 - av[1]) / 8) * 8 + av[1], mejor = null, nota = -1e9, i, j
  for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) {
    var cx = bx + i * 8, cz = bz + j * 8, n = 0
    for (var k = 0; k < global.CIUDAD.length; k++) { var m = global.CIUDAD[k]; if (esCiudad(cx + 4 * m.a + 1 + (m.w >> 1), cz + 4 * m.b + 1 + (m.d >> 1))) n += m.zona == 'centro' ? 3 : 1 }
    var d = Math.sqrt((cx * 16 - x) * (cx * 16 - x) + (cz * 16 - z) * (cz * 16 - z)); n -= d / 1000
    if (n > nota) { nota = n; mejor = [cx, cz] }
  }
  return mejor
}

// as peças no lugar. cx, cz: canto noroeste em chunks; w, d: tamanho em chunks (quase sempre 3x3; a ferrovia 3x7, o supermercado 7x3, os bairros 7x7). Quem chama confere se todos os chunks estão livres
global.ciudadManzanas = cruce => global.CIUDAD.map(m => ({ id: m.id, uso: m.uso, zona: m.zona, ruina: m.ruina, unica: m.unica, a: m.a, b: m.b, w: m.w, d: m.d, cx: cruce[0] + 4 * m.a + 1, cz: cruce[1] + 4 * m.b + 1, x: (cruce[0] + 4 * m.a + 1) * 16 + m.w * 8, z: (cruce[1] + 4 * m.b + 1) * 16 + m.d * 8, frente: /n$/.test(m.id) ? 'north' : 'south' }))

// as casas soltas, fora da cidade: 2x2 chunks. Aqui a conferência é outra: NÃO ser cidade, sem água nem rodovia, e chão plano
global.ciudadSueltas = cruce => global.CIUDAD_SUELTAS.map(m => ({ id: m.id, uso: 'suelta', zona: 'campo', ruina: m.ruina, busca: m.busca || 7, sotano: m.sotano, unica: m.unica, w: m.w, d: m.d, cx: cruce[0] + m.x, cz: cruce[1] + m.z, x: (cruce[0] + m.x) * 16 + m.w * 8, z: (cruce[1] + m.z) * 16 + m.d * 8, frente: 'south' }))

// as ruas com nome, em blocos: eixo 'x' vai de oeste a leste com z fixo; ancha: é avenida
global.ciudadCalles = cruce => {
  var r = [], pon = (lista, eje, k) => lista.forEach((n, i) => { var j = i - 3; r.push({ nombre: n, eje: eje, en: (cruce[k] + 4 * j) * 16 + 8, ancha: j % 2 == 0, desde: (cruce[1 - k] - 16) * 16, hasta: (cruce[1 - k] + 16) * 16 + 16 }) })
  pon(global.CIUDAD_CALLES.oeste_este, 'x', 1); pon(global.CIUDAD_CALLES.norte_sur, 'z', 0); return r
}
