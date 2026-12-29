// O papel que alguém deixou em cada lugar (textos: apocalypse.place.<chave>.title e .note, em assets/apocalypse_story).
//
// - Sai junto com o que o móvel já dava: soma, não troca nada. Quem chama é regSaca (registro.js), ao revistar ou ao quebrar.
// - NOTAS_SITIO (notas_datos.js) diz, para cada peça do mapa, que lugar é cada pedaço e em que móveis o papel pode estar, do melhor ao pior.
//   Vale o primeiro que ainda está de pé e sem revistar. Se a ruína levou todos, sai no móvel que a pessoa está revistando.
// - Cada texto sai uma vez por mundo: a mesma carta assinada em cinco casas pareceria um erro. Os outros prédios do mesmo tipo só dão o saque.
// - server.persistentData.notas guarda chave -> "dimensão|x,y,z|quem achou", e o livro leva apoc_nota com a chave: é o que um diário precisa.
// Dentro de função chamada várias vezes é var, não const/let (Rhino).

global.NOTAS = { buscas: {}, avisou: false }
const NOTA_INSISTE = 5                                                                // móveis revistados num lugar sem achar o papel: o próximo já o traz, por se o escolhido ficou soterrado
const NOTA_REGIAO = /^(haven|mills|landing|gap|ridge)_/                               // a mesma peça com a parede de cada região

function notaGuarda(server) {
  var d = server.persistentData
  if (!d.contains('notas')) d.put('notas', {})
  return d.getCompound('notas')
}
// uma página por chave: <chave>.note.p1, p2... (startup_scripts/notas_paginas.js conta quantas). Se a conta falhar, o texto inteiro numa página só, como antes
function notaChaves(chave) {
  var k = 'apocalypse.place.' + chave + '.note', p = null
  try { p = global.notaPaginas(chave) } catch (e) { console.error('[notas] páginas de ' + chave + ': ' + e) }
  return p == null ? [k] : p.en_us.map((x, i) => k + '.p' + (i + 1))
}
function notaLivro(chave) {
  return Item.of('minecraft:written_book', '{apoc_nota:"' + chave + '",title:"Note",author:"",resolved:1b,pages:[' + notaChaves(chave).map(k => '\'{"translate":"' + k + '"}\'').join(',') + '],display:{Name:\'{"translate":"apocalypse.place.' + chave + '.title","italic":false}\'}}')
}
// só conta, testado sem o jogo: que papel sai do móvel (x, y, z), já em coordenadas da peça. dado(chave) e inteiro(x, y, z) perguntam ao mundo; conta(chave) soma um e devolve quantos já foram
function notaEscolhe(lotes, x, y, z, dado, inteiro, conta) {
  var i, j, l, c, vale = null, perto
  for (i = 0; i < lotes.length; i++) {
    l = lotes[i]
    if (x < l[1] || z < l[2] || x >= l[3] || z >= l[4] || dado(l[0])) continue
    c = l[5]; perto = null
    for (j = 0; j < c.length && perto == null; j++) {
      if (c[j][0] == x && c[j][1] == y && c[j][2] == z) return l[0]
      if (inteiro(c[j][0], c[j][1], c[j][2])) perto = c[j]
    }
    if (vale == null && (conta(l[0]) > NOTA_INSISTE || perto == null)) vale = l[0]
  }
  return vale
}
function notaDados(id) { return global.NOTAS_SITIO[id] || global.NOTAS_SITIO[id.replace(NOTA_REGIAO, 'pueblo_')] || null }

// a represa não é peça do Lost Cities: valle_datos.js guarda onde o mundo a pôs, [x, z, giro], e o giro é o de 'place template'.
// a, b: posição no mundo, contada do canto; devolve a mesma posição na peça sem girar
function notaDesgira(g, a, b) { return g == 1 ? [b, -a] : g == 2 ? [-a, -b] : g == 3 ? [-b, a] : [a, b] }
function notaGira(g, a, b) { return g == 1 ? [-b, a] : g == 2 ? [-a, -b] : g == 3 ? [b, -a] : [a, b] }
function notaRepresa(level) {
  if (String(level.getDimension()) != 'minecraft:overworld' || typeof VD == 'undefined' || VD.r == null || !VD.r.represa) return null
  var q = VD.r.represa
  return { lotes: global.NOTAS_SITIO.cutler_represa, x: Number(q[0]), y: 47, z: Number(q[1]), giro: Number(q[2]) }
}
// { lotes, x, y, z, giro }: que prédio há neste lugar e onde fica o seu canto; null se não há papel para ele
function notaPredio(level, x, z) {
  if (!Platform.isLoaded('lostcities')) return null
  var info = Java.loadClass('mcjty.lostcities.LostCities').lostCitiesImp.getLostInfo(level), cx = x >> 4, cz = z >> 4
  var ci = info == null ? null : info.getChunkInfo(cx, cz), m = ci == null ? null : ci.getMultiBuildingInfo()
  if (m == null) return null
  var lotes = notaDados(String(m.buildingType()).replace('apocalypse:', ''))
  return lotes == null ? null : { lotes: lotes, x: (cx - Number(m.offsetX())) * 16, y: Number(info.getRealHeight(ci.getCityLevel())), z: (cz - Number(m.offsetZ())) * 16, giro: 0 }
}

// o posto de controle 3 também não é peça: quem o põe é valle_ruta.js, em volta do ponto que o vale guardou. Só a guarita tem móvel, então a lista vazia basta: o papel sai do que se revista
function notaPosto(level, x, z) {
  if (String(level.getDimension()) != 'minecraft:overworld' || typeof VD == 'undefined' || VD.r == null || !VD.r.sobre || !VD.r.sobre.controles) return null
  var c = VD.r.sobre.controles[2]
  if (c == null || Math.abs(x - Number(c[0])) > 10 || Math.abs(z - Number(c[1])) > 10) return null
  return { lotes: [['checkpoint', 0, 0, 21, 21, []]], x: Number(c[0]) - 10, y: 0, z: Number(c[1]) - 10, giro: 0 }
}

// a ponte cortada (valle_ruta.js): a caixa ao lado da borda é o único móvel dali
function notaPonte(level, x, z) {
  if (String(level.getDimension()) != 'minecraft:overworld' || typeof VD == 'undefined' || VD.r == null || !VD.r.sobre || !VD.r.sobre.cortado) return null
  var c = VD.r.sobre.cortado
  if (Math.abs(x - Number(c[0])) > 12 || Math.abs(z - Number(c[1])) > 12) return null
  return { lotes: [['cut_bridge', 0, 0, 25, 25, []]], x: Number(c[0]) - 12, y: 0, z: Number(c[1]) - 12, giro: 0 }
}

// o livro do lugar deste móvel, ou null. Um erro aqui nunca corta o saque
global.notaDoLugar = function (level, x, y, z, quem) {
  try {
    var o = notaPredio(level, x, z) || notaPosto(level, x, z) || notaPonte(level, x, z) || notaRepresa(level)     // a represa não olha a posição, só os lotes: tem de ser a última
    if (o == null) return null
    var server = level.getServer(), g = notaGuarda(server), d = regGuarda(server), onde = String(level.getDimension()) + '|' + o.x + ',' + o.z + '|', aqui = notaDesgira(o.giro, x - o.x, z - o.z)
    var chave = notaEscolhe(o.lotes, aqui[0], y - o.y, aqui[1], k => g.contains(k),
      (a, b, c) => { var w = notaGira(o.giro, a, c), i = String(level.getBlock(o.x + w[0], o.y + b, o.z + w[1]).id); return !!global.REGISTRO.TIPO[i] && !d.contains('v' + regChave(level, o.x + w[0], o.y + b, o.z + w[1])) },
      k => global.NOTAS.buscas[onde + k] = (global.NOTAS.buscas[onde + k] || 0) + 1)
    if (chave == null) return null
    g.putString(chave, String(level.getDimension()) + '|' + x + ',' + y + ',' + z + '|' + (quem ? String(quem.uuid) : ''))
    return notaLivro(chave)
  } catch (e) {
    if (!global.NOTAS.avisou) { global.NOTAS.avisou = true; console.error('[notas] ' + e) }
    return null
  }
}
