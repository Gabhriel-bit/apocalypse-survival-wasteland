// Em que prédio e em que cômodo está um móvel. O saque (registro.js) usa isto para escolher a tabela.
//   global.cuartoDe(level, x, y, z) -> { lugar: 'hospital', cuarto: 'farmacia' }
// Olha os blocos em volta e vota com pesos aprendidos do gerador dos prédios, que conhece o cômodo verdadeiro (cuartos_datos.js).
// Um móvel já revistado conta como fechado (ABRE): senão, esvaziar um cômodo ia apagando as pistas dele.
// O que está em cima de uma mesa baixa (apocalypse:low_X, moveis_medida.js) e o já revistado (apocalypse:searched_X, searched_low_X) contam como o móvel do mod, mesmo que ABRE ainda não o conheça.
// Roda uma vez por móvel revistado: no máximo 260 blocos. Para o prédio lê 11 camadas de 16x16 e lembra cada uma enquanto o servidor está ligado: outro móvel do mesmo chunk, em outra altura, lê só as que faltam.
// `lugar` 'hogar' = casas e apartamentos. Dentro de funções chamadas várias vezes é var, não const/let (Rhino).
global.CUARTO_LUGAR = {}      // 'dimensão|cx,cz,y' -> prédio
global.CUARTO_CAPA = {}       // 'dimensão|cx,cz,y' -> os blocos diferentes dessa camada
const CUA_PARED = /planking|wallpaper|cement|brick|marble|tiles|door/, CUA_MIO = /^apocalypse:(searched|wrecked|stripped|debris)_/, CUA_LADO = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]]
const CUA_NOSSO = /^apocalypse:(searched_low_|searched_|low_)/, CUA_TOPE = 260, CUA_LEJOS = 7, CUA_MINIMO = 15, CUA_VENTAJA = 25

// o mais votado; se empatam, o último em ordem alfabética, igual ao gerador
function cuaGana(v) {
  var m = null, k
  for (k in v) if (m == null || v[k] > v[m] || v[k] == v[m] && k > m) m = k
  return m
}
function cuaLugar(D, ids) {
  var v = {}, i, l, m
  for (i in ids) for (l in D.LUGAR[i]) v[l] = (v[l] || 0) + D.LUGAR[i][l]
  m = cuaGana(v)
  return m != null && v[m] >= CUA_MINIMO && v[m] - (v.hogar || 0) >= CUA_VENTAJA ? m : 'hogar'      // quase empatado com uma casa é casa: um banheiro solto não é delegacia
}
// 0: parede ou porta; 1: ar; 2: móvel ou cama, vê-se e passa-se. Calculado uma vez por bloco diferente
global.CUARTO_PASA = {}
function cuaPasa(n) {
  var p = global.CUARTO_PASA[n]
  if (p === undefined) p = global.CUARTO_PASA[n] = n == 'minecraft:air' || n == 'minecraft:cave_air' ? 1 : n.endsWith('_bed') || n.indexOf('carpet') >= 0 || n.startsWith('doomsday') && !CUA_PARED.test(n.split(':')[1]) || CUA_MIO.test(n) ? 2 : 0
  return p
}
// nome(x, y, z) -> id do bloco. Percorre o cômodo sem cruzar paredes nem portas; o que está perto pesa mais
function cuaCuarto(P, x0, y0, z0, nome) {
  var visto = [], q = [[x0, y0, z0, 0]], voto = {}, i = 0, k, c, l, x, y, z, a, b, e, t, n, p
  var S = global.CUARTOS.ABRE, peso = {}                     // quanto pesa cada bloco diferente; os votos são contados uma vez no fim
  visto[7 * 105 + 7 * 7 + 3] = 1                     // a célula do móvel; CUA_LEJOS é 7 e a altura, 3
  peso[nome(x0, y0, z0)] = 1
  while (i < q.length && i < CUA_TOPE) {
    c = q[i++]
    for (k = 0; k < 6; k++) {
      l = CUA_LADO[k]; x = c[0] + l[0]; y = c[1] + l[1]; z = c[2] + l[2]; a = x - x0; b = y - y0; e = z - z0
      if (a > CUA_LEJOS || a < -CUA_LEJOS || e > CUA_LEJOS || e < -CUA_LEJOS || b > 3 || b < -3) continue
      t = (a + 7) * 105 + (e + 7) * 7 + b + 3
      if (visto[t]) continue
      visto[t] = 1; n = nome(x, y, z); p = cuaPasa(n)
      if (p != 1) peso[n] = (peso[n] || 0) + 1 / (1 + c[3])
      if (p) q.push([x, y, z, c[3] + 1])
    }
  }
  for (n in peso) { p = P[S[n] || n]; for (a in p) voto[a] = (voto[a] || 0) + peso[n] * p[a] }
  return cuaGana(voto) || 'paso'
}
global.cuartoDe = (level, x, y, z) => {
  x = Math.floor(x); y = Math.floor(y); z = Math.floor(z)
  var nome = (a, b, c) => String(level.getBlock(a, b, c).id).replace(CUA_NOSSO, 'doomsday_decoration:'), cx = Math.floor(x / 16), cz = Math.floor(z / 16), d = String(level.getDimension()) + '|' + cx + ',' + cz + ',', k = d + y
  var l = global.CUARTO_LUGAR[k], ids = {}, i, j, h, n, c
  if (!l) {
    for (h = y - 5; h < y + 6; h++) {
      c = global.CUARTO_CAPA[d + h]
      if (!c) {
        c = {}; for (i = 0; i < 16; i++) for (j = 0; j < 16; j++) { n = nome(cx * 16 + i, h, cz * 16 + j); c[global.CUARTOS.ABRE[n] || n] = 1 }
        global.CUARTO_CAPA[d + h] = c
      }
      for (n in c) ids[n] = 1
    }
    l = global.CUARTO_LUGAR[k] = cuaLugar(global.CUARTOS, ids)
  }
  return { lugar: l, cuarto: cuaCuarto(global.CUARTOS.PISTA[l], x, y, z, nome) }
}
